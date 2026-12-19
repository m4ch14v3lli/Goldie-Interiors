import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RectAreaLightUniformsLib } from 'three/addons/lights/RectAreaLightUniformsLib.js';
import {
  CabinetMaterialId,
  CabinetMaterialOption,
  CameraPresetId,
  CounterMaterialId,
  CounterMaterialOption,
  HardwareFinishId,
  HardwareFinishOption,
  LayoutId,
} from '../data/catalog';
import { RoomBlueprint } from '../data/blueprint';
import {
  RoomSurfacesConfig,
  SceneMaterialBank,
  applyDesignPackColors,
  applyFlooringSelection,
  applyMaterialSelections,
  applyRoomSurfaceTextures,
  createSceneMaterialBank,
} from '../three/materials';
import {
  LoadedAssetCatalogs,
  resolveDoorProfile,
  resolveKitchenStyling,
  resolveSeatingPack,
  resolveWardrobeOrganizer,
} from '../services/assetCatalogService';
import { resolveHandleSpec } from '../data/handles';
import { BuiltLayoutScene, buildArchitecturalScene } from '../three/sceneBuilder';
import { syncGlbHierarchyMaterials } from '../three/modelLoader';

export interface PhotoFitTransform {
  offsetX: number;
  offsetY: number;
  scale: number;
  yawDeg: number;
}

export const DEFAULT_PHOTO_FIT: PhotoFitTransform = {
  offsetX: 0,
  offsetY: 0,
  scale: 1,
  yawDeg: 0,
};

export interface Viewport3DProps {
  layoutId: LayoutId;
  wallLengthMeters: number;
  cabinetMaterialId: CabinetMaterialId;
  counterMaterialId: CounterMaterialId;
  hardwareFinishId: HardwareFinishId;
  showHandles?: boolean;
  flooringId?: string;
  boards?: CabinetMaterialOption[];
  stones?: CounterMaterialOption[];
  hardwareList?: HardwareFinishOption[];
  doorsOpen: boolean;
  cameraPreset: CameraPresetId;
  roomPhotoUrl?: string | null;
  roomSurfaces?: RoomSurfacesConfig;
  customBlueprint?: RoomBlueprint | null;
  doorProfileId?: string;
  assetCatalogs?: LoadedAssetCatalogs;
  photoFit?: PhotoFitTransform;
  photoInteractionMode?: 'fit' | 'orbit';
  onChangePhotoFit?: (next: PhotoFitTransform) => void;
  onRegisterCapture?: (captureFn: () => string) => void;
}

// Pre-allocated math helpers at module scope (zero GC in render loop)
const _camRight = new THREE.Vector3();
const _camUp = new THREE.Vector3();

function getCameraPresetVectors(
  preset: CameraPresetId,
  wallLengthMeters: number,
  layoutId: LayoutId
): { pos: [number, number, number]; target: [number, number, number] } {
  const distScale = Math.max(0.88, wallLengthMeters / 3.8);
  if (preset === 'detail') {
    return {
      pos: [1.35, 1.48, 2.25],
      target: [0.1, 1.02, -0.35],
    };
  }
  if (preset === 'plan') {
    return {
      pos: [0.0, 5.4 * distScale, 1.45],
      target: [0, 0.7, 0.15],
    };
  }
  // 'overview'
  if (layoutId === 'wardrobe') {
    return {
      pos: [2.85 * distScale, 2.15, 3.85 * distScale],
      target: [0, 1.15, 0.05],
    };
  }
  return {
    pos: [3.25 * distScale, 2.35, 4.15 * distScale],
    target: [0, 0.95, 0.15],
  };
}

export const Viewport3D: React.FC<Viewport3DProps> = ({
  layoutId,
  wallLengthMeters,
  cabinetMaterialId,
  counterMaterialId,
  hardwareFinishId,
  showHandles = true,
  flooringId,
  boards,
  stones,
  hardwareList,
  doorsOpen,
  cameraPreset,
  roomPhotoUrl = null,
  roomSurfaces,
  customBlueprint = null,
  doorProfileId,
  assetCatalogs,
  photoFit = DEFAULT_PHOTO_FIT,
  photoInteractionMode = 'fit',
  onChangePhotoFit,
  onRegisterCapture,
}) => {
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const photoImgRef = useRef<HTMLImageElement | null>(null);

  const requestRenderRef = useRef<(() => void) | null>(null);
  const materialBankRef = useRef<SceneMaterialBank | null>(null);
  const builtSceneRef = useRef<BuiltLayoutScene | null>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const windowSunLightRef = useRef<THREE.DirectionalLight | null>(null);
  const studioBgColorRef = useRef<THREE.Color>(new THREE.Color(0xe6e0d6));
  const studioFogRef = useRef<THREE.FogExp2>(new THREE.FogExp2(0xe6e0d6, 0.045));
  const roomPhotoUrlRef = useRef<string | null>(roomPhotoUrl);
  roomPhotoUrlRef.current = roomPhotoUrl;
  const roomSurfacesRef = useRef<RoomSurfacesConfig | undefined>(roomSurfaces);
  roomSurfacesRef.current = roomSurfaces;
  const customBlueprintRef = useRef<RoomBlueprint | null | undefined>(customBlueprint);
  customBlueprintRef.current = customBlueprint;
  const photoFitRef = useRef<PhotoFitTransform>(photoFit);
  photoFitRef.current = photoFit;
  const photoInteractionModeRef = useRef<'fit' | 'orbit'>(photoInteractionMode);
  photoInteractionModeRef.current = photoInteractionMode;
  const onChangePhotoFitRef = useRef<((next: PhotoFitTransform) => void) | undefined>(
    onChangePhotoFit
  );
  onChangePhotoFitRef.current = onChangePhotoFit;

  // Mutable animation target refs
  const targetCamPosRef = useRef<THREE.Vector3>(new THREE.Vector3(3.6, 2.55, 4.4));
  const targetLookAtRef = useRef<THREE.Vector3>(new THREE.Vector3(0, 1.0, 0.15));
  const activeCamTransitionRef = useRef<boolean>(false);
  const targetOpenFactorRef = useRef<number>(0);
  const currentOpenFactorRef = useRef<number>(0);
  const prevCameraPresetRef = useRef<CameraPresetId>(cameraPreset);

  // Initialize WebGLRenderer & Scene once
  useEffect(() => {
    const container = canvasMountRef.current;
    if (!container) return;

    const isCompactMobile = window.innerWidth < 768;
    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;

    const renderer = new THREE.WebGLRenderer({
      antialias: !isCompactMobile || window.devicePixelRatio < 2,
      alpha: true,
      powerPreference: 'high-performance',
    });

    const isSoftwareGl = (() => {
      try {
        const gl = renderer.getContext();
        const ext = gl.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
        const gpu = String(gl.getParameter(param) || '');
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return false;
      }
    })();

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.setPixelRatio(
      isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, isCompactMobile ? 1.5 : 2)
    );
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.setClearColor(
      roomPhotoUrlRef.current ? 0x000000 : 0xe6e0d6,
      roomPhotoUrlRef.current ? 0 : 1
    );
    container.appendChild(renderer.domElement);
    rendererRef.current = renderer;

    const scene = new THREE.Scene();
    scene.background = roomPhotoUrlRef.current ? null : studioBgColorRef.current;
    scene.fog = roomPhotoUrlRef.current ? null : studioFogRef.current;
    sceneRef.current = scene;

    // Studio RoomEnvironment reflection map on every device
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTexture = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTexture;
    scene.environmentIntensity = 1.2;
    pmremGenerator.dispose();

    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 60);
    camera.position.set(3.4, 2.35, 4.2);
    cameraRef.current = camera;

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.08;
    controls.autoRotate = false;
    controls.minDistance = 1.6;
    controls.maxDistance = 10.5;
    controls.maxPolarAngle = Math.PI / 2 - 0.03;
    controls.target.set(0, 0.95, 0.15);
    controls.update();
    controls.enabled = !roomPhotoUrlRef.current || photoInteractionModeRef.current === 'orbit';
    controlsRef.current = controls;

    // 3-Point Warm/Cool Studio Lighting Rig + Interior Bounce Light
    const hemiLight = new THREE.HemisphereLight(0xdbe6ff, 0x4e463d, 0.85);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff3e0, 2.1);
    keyLight.position.set(3.8, 5.2, 4.2);
    keyLight.castShadow = !isSoftwareGl;
    const shadowRes = isCompactMobile ? 512 : 1024;
    keyLight.shadow.mapSize.set(shadowRes, shadowRes);
    keyLight.shadow.camera.near = 0.5;
    keyLight.shadow.camera.far = 16;
    const d = 4.2;
    keyLight.shadow.camera.left = -d;
    keyLight.shadow.camera.right = d;
    keyLight.shadow.camera.top = d;
    keyLight.shadow.camera.bottom = -d;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    keyLight.shadow.radius = 2.4;
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight(0xc7dcff, 0.75);
    fillLight.position.set(-4.2, 3.0, 2.6);
    scene.add(fillLight);

    const rimLight = new THREE.DirectionalLight(0xffe0b2, 0.65);
    rimLight.position.set(0.5, 4.0, -3.5);
    scene.add(rimLight);

    const interiorBounceLight = new THREE.PointLight(0xffe1b5, 1.35, 6.0, 1.8);
    interiorBounceLight.position.set(0, 2.05, 0.55);
    interiorBounceLight.castShadow = false;
    scene.add(interiorBounceLight);

    const windowSunLight = new THREE.DirectionalLight(0xfff8eb, 0);
    windowSunLight.castShadow = false;
    windowSunLight.position.set(0, 2.6, -2.5);
    scene.add(windowSunLight);
    windowSunLightRef.current = windowSunLight;

    if (!isSoftwareGl && !isCompactMobile) {
      RectAreaLightUniformsLib.init();
      const softbox = new THREE.RectAreaLight(0xffffff, 2.2, 3.2, 1.2);
      softbox.position.set(0, 3.3, 1.8);
      softbox.lookAt(0, 0.9, -0.4);
      scene.add(softbox);
    }

    // Create Material Bank
    const matBank = createSceneMaterialBank(renderer, isSoftwareGl);
    materialBankRef.current = matBank;

    // Coalesced On-Demand Render Loop with Software WebGL Fence Pacing
    let frameId = 0;
    let renderBusy = false;
    let renderDirty = false;
    let lastTime = performance.now();

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (!gl || typeof gl.fenceSync !== 'function') {
        frameId = window.setTimeout(cb, 80);
        return;
      }
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    function requestRender() {
      if (renderBusy) {
        renderDirty = true;
        return;
      }
      renderBusy = true;
      frameId = requestAnimationFrame((now) => {
        renderDirty = false;
        const dt = Math.min(0.1, Math.max(0.008, (now - lastTime) / 1000));
        lastTime = now;

        let needsAnotherFrame = false;

        // 1. Smoothly damp camera preset transitions
        if (activeCamTransitionRef.current) {
          const targetCamPos = targetCamPosRef.current;
          const targetLookAt = targetLookAtRef.current;
          const alpha = 1 - Math.exp(-8.5 * dt);
          camera.position.lerp(targetCamPos, alpha);
          controls.target.lerp(targetLookAt, alpha);

          if (
            camera.position.distanceToSquared(targetCamPos) < 0.0006 &&
            controls.target.distanceToSquared(targetLookAt) < 0.0006
          ) {
            camera.position.copy(targetCamPos);
            controls.target.copy(targetLookAt);
            activeCamTransitionRef.current = false;
          } else {
            needsAnotherFrame = true;
          }
        }

        // 2. Smoothly damp open/close doors and drawers
        const targetOpen = targetOpenFactorRef.current;
        const currOpen = currentOpenFactorRef.current;
        if (Math.abs(targetOpen - currOpen) > 0.002) {
          const nextOpen = THREE.MathUtils.damp(currOpen, targetOpen, 9, dt);
          currentOpenFactorRef.current = nextOpen;

          const activeScene = builtSceneRef.current;
          if (activeScene) {
            activeScene.articulatedParts.forEach((part) => {
              if (part.type === 'drawer') {
                part.object.position.z = part.baseValue + part.openDelta * nextOpen;
              } else {
                part.object.rotation.y = part.baseValue + part.openDelta * nextOpen;
              }
            });
          }
          needsAnotherFrame = true;
        }

        const controlsChanged = controls.update();
        if (controls.enableDamping && controlsChanged) {
          // OrbitControls damping
        }

        const activeRoot = builtSceneRef.current?.root;
        if (activeRoot) {
          if (roomPhotoUrlRef.current) {
            camera.updateMatrixWorld();
            _camRight.setFromMatrixColumn(camera.matrixWorld, 0).normalize();
            _camUp.setFromMatrixColumn(camera.matrixWorld, 1).normalize();
            const fit = photoFitRef.current;
            activeRoot.position
              .set(0, 0, 0)
              .addScaledVector(_camRight, fit.offsetX)
              .addScaledVector(_camUp, fit.offsetY);
            activeRoot.scale.setScalar(fit.scale);
            activeRoot.rotation.y = THREE.MathUtils.degToRad(fit.yawDeg);
          } else {
            activeRoot.position.set(0, 0, 0);
            activeRoot.scale.setScalar(1);
            activeRoot.rotation.y = 0;
          }
        }

        renderer.render(scene, camera);

        const done = () => {
          renderBusy = false;
          if (renderDirty || needsAnotherFrame) {
            requestRender();
          }
        };

        if (isSoftwareGl) {
          afterDraw(done);
        } else {
          done();
        }
      });
    }

    requestRenderRef.current = requestRender;

    // Cancel scripted camera transition when user grabs OrbitControls
    const onControlStart = () => {
      activeCamTransitionRef.current = false;
    };
    const onControlChange = () => {
      requestRender();
    };
    controls.addEventListener('start', onControlStart);
    controls.addEventListener('change', onControlChange);

    // Direct 1-finger/mouse Drag X/Y + 2-finger Pinch/Wheel Scale in Photo Fit mode
    const activePointers = new Map<number, { x: number; y: number }>();
    let lastPinchDist: number | null = null;
    let lastPinchMid: { x: number; y: number } | null = null;

    const getVisibleWorldSpan = () => {
      const rect = renderer.domElement.getBoundingClientRect();
      const dist = Math.max(0.5, camera.position.distanceTo(controls.target));
      const vFov = THREE.MathUtils.degToRad(camera.fov);
      const visibleH = 2 * Math.tan(vFov / 2) * dist;
      const visibleW = visibleH * (rect.width / Math.max(1, rect.height));
      return {
        widthPx: Math.max(1, rect.width),
        heightPx: Math.max(1, rect.height),
        visibleW,
        visibleH,
      };
    };

    const isFitDragActive = () =>
      Boolean(roomPhotoUrlRef.current) && photoInteractionModeRef.current === 'fit';

    const onPointerDown = (e: PointerEvent) => {
      if (!isFitDragActive()) return;
      activeCamTransitionRef.current = false;
      activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      lastPinchDist = null;
      lastPinchMid = null;
      renderer.domElement.style.cursor = 'grabbing';
      try {
        renderer.domElement.setPointerCapture(e.pointerId);
      } catch {
        // Ignore if pointer capture is unavailable
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      if (!isFitDragActive()) return;
      const prev = activePointers.get(e.pointerId);
      if (!prev) return;

      const span = getVisibleWorldSpan();

      if (activePointers.size === 1) {
        const dx = e.clientX - prev.x;
        const dy = e.clientY - prev.y;
        activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

        const deltaX = (dx / span.widthPx) * span.visibleW;
        const deltaY = (-dy / span.heightPx) * span.visibleH;
        const curr = photoFitRef.current;
        const next: PhotoFitTransform = {
          ...curr,
          offsetX: THREE.MathUtils.clamp(curr.offsetX + deltaX, -2.8, 2.8),
          offsetY: THREE.MathUtils.clamp(curr.offsetY + deltaY, -1.8, 1.8),
        };
        photoFitRef.current = next;
        requestRender();
        onChangePhotoFitRef.current?.(next);
      } else if (activePointers.size === 2) {
        activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
        const pts = Array.from(activePointers.values());
        const currDist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
        const currMid = {
          x: (pts[0].x + pts[1].x) / 2,
          y: (pts[0].y + pts[1].y) / 2,
        };

        if (lastPinchDist !== null && lastPinchMid !== null && lastPinchDist > 8) {
          const scaleRatio = currDist / lastPinchDist;
          const dx = currMid.x - lastPinchMid.x;
          const dy = currMid.y - lastPinchMid.y;
          const deltaX = (dx / span.widthPx) * span.visibleW;
          const deltaY = (-dy / span.heightPx) * span.visibleH;
          const curr = photoFitRef.current;
          const next: PhotoFitTransform = {
            ...curr,
            offsetX: THREE.MathUtils.clamp(curr.offsetX + deltaX, -2.8, 2.8),
            offsetY: THREE.MathUtils.clamp(curr.offsetY + deltaY, -1.8, 1.8),
            scale: THREE.MathUtils.clamp(curr.scale * scaleRatio, 0.45, 1.65),
          };
          photoFitRef.current = next;
          requestRender();
          onChangePhotoFitRef.current?.(next);
        }

        lastPinchDist = currDist;
        lastPinchMid = currMid;
      }
    };

    const onPointerUp = (e: PointerEvent) => {
      if (!activePointers.has(e.pointerId)) return;
      activePointers.delete(e.pointerId);
      lastPinchDist = null;
      lastPinchMid = null;
      renderer.domElement.style.cursor = isFitDragActive() ? 'grab' : 'default';
      try {
        if (renderer.domElement.hasPointerCapture(e.pointerId)) {
          renderer.domElement.releasePointerCapture(e.pointerId);
        }
      } catch {
        // Ignore
      }
    };

    const onWheel = (e: WheelEvent) => {
      if (!isFitDragActive()) return;
      e.preventDefault();
      const factor = e.deltaY < 0 ? 1.04 : 0.96;
      const curr = photoFitRef.current;
      const next: PhotoFitTransform = {
        ...curr,
        scale: THREE.MathUtils.clamp(Number((curr.scale * factor).toFixed(2)), 0.45, 1.65),
      };
      photoFitRef.current = next;
      requestRender();
      onChangePhotoFitRef.current?.(next);
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointermove', onPointerMove);
    renderer.domElement.addEventListener('pointerup', onPointerUp);
    renderer.domElement.addEventListener('pointercancel', onPointerUp);
    renderer.domElement.addEventListener('wheel', onWheel, { passive: false });

    // WebGL Context Loss Recovery
    const onContextLost = (e: Event) => {
      e.preventDefault();
    };
    const onContextRestored = () => {
      requestRender();
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', onContextRestored);

    // ResizeObserver for instant responsive canvas adaptation
    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      requestRender();
    };

    const resizeObserver = new ResizeObserver(handleResize);
    resizeObserver.observe(container);
    window.addEventListener('resize', handleResize);

    // Register synchronous snapshot export callback (compositing room photo if active)
    if (onRegisterCapture) {
      onRegisterCapture(() => {
        renderer.render(scene, camera);
        const activePhoto = roomPhotoUrlRef.current;
        const imgEl = photoImgRef.current;
        if (activePhoto && imgEl && imgEl.complete && imgEl.naturalWidth > 0) {
          const cw = renderer.domElement.width;
          const ch = renderer.domElement.height;
          const offscreen = document.createElement('canvas');
          offscreen.width = cw;
          offscreen.height = ch;
          const ctx = offscreen.getContext('2d');
          if (ctx) {
            ctx.fillStyle = '#1d1b19';
            ctx.fillRect(0, 0, cw, ch);
            const imgAspect = imgEl.naturalWidth / imgEl.naturalHeight;
            const canvasAspect = cw / ch;
            let drawW = cw;
            let drawH = ch;
            let offsetX = 0;
            let offsetY = 0;
            if (imgAspect > canvasAspect) {
              drawW = cw;
              drawH = cw / imgAspect;
              offsetY = (ch - drawH) / 2;
            } else {
              drawH = ch;
              drawW = ch * imgAspect;
              offsetX = (cw - drawW) / 2;
            }
            ctx.drawImage(imgEl, offsetX, offsetY, drawW, drawH);
            ctx.drawImage(renderer.domElement, 0, 0, cw, ch);
            return offscreen.toDataURL('image/png');
          }
        }
        return renderer.domElement.toDataURL('image/png');
      });
    }

    // Initial compile warmup on hardware GPUs
    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }
    requestRender();

    return () => {
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      resizeObserver.disconnect();
      window.removeEventListener('resize', handleResize);
      controls.removeEventListener('start', onControlStart);
      controls.removeEventListener('change', onControlChange);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('pointercancel', onPointerUp);
      renderer.domElement.removeEventListener('wheel', onWheel);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);
      controls.dispose();
      if (builtSceneRef.current) {
        builtSceneRef.current.disposeGeometries();
      }
      matBank.dispose();
      envTexture.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  const hardwareSilhouetteKey = resolveHandleSpec(
    hardwareFinishId,
    hardwareList
  ).silhouetteKey;

  // Rebuild modular geometry when layoutId, wallLengthMeters, or customBlueprint changes
  useEffect(() => {
    const scene = sceneRef.current;
    const matBank = materialBankRef.current;
    if (!scene || !matBank) return;

    if (builtSceneRef.current) {
      scene.remove(builtSceneRef.current.root);
      builtSceneRef.current.disposeGeometries();
    }

    const seatingPack = resolveSeatingPack(
      customBlueprint?.seatingPackId,
      assetCatalogs?.seating
    );
    const wardrobeOrg = resolveWardrobeOrganizer(
      customBlueprint?.wardrobeOrganizerId,
      assetCatalogs?.wardrobeOrganizers
    );
    const kitchenStyle = resolveKitchenStyling(
      customBlueprint?.kitchenStylingId,
      assetCatalogs?.kitchenStyling
    );

    applyDesignPackColors(matBank, {
      seatHex: seatingPack.seatHex,
      frameHex: seatingPack.frameHex,
      seatRoughness:
        seatingPack.silhouette === 'saddle-wood'
          ? 0.48
          : seatingPack.silhouette === 'banquette-bench'
          ? 0.44
          : 0.85,
      frameMetalness: seatingPack.silhouette === 'saddle-wood' ? 0.05 : 0.65,
      potColorHex: kitchenStyle.potColorHex,
      garmentPalette: wardrobeOrg.garmentPalette,
    });

    const built = buildArchitecturalScene(
      layoutId,
      wallLengthMeters,
      matBank,
      customBlueprint,
      assetCatalogs,
      () => requestRenderRef.current?.(),
      doorProfileId,
      hardwareFinishId,
      showHandles
    );
    // Preserve current open doors state across rebuilds
    const openVal = currentOpenFactorRef.current;
    if (openVal > 0.001) {
      built.articulatedParts.forEach((part) => {
        if (part.type === 'drawer') {
          part.object.position.z = part.baseValue + part.openDelta * openVal;
        } else {
          part.object.rotation.y = part.baseValue + part.openDelta * openVal;
        }
      });
    }

    // Align directional window daylight fill with roomShell.windowOnWall
    const winLight = windowSunLightRef.current;
    if (winLight) {
      const wWall = customBlueprint?.roomShell.windowOnWall || 'none';
      if (wWall === 'none' || Boolean(roomPhotoUrlRef.current)) {
        winLight.intensity = 0;
      } else {
        winLight.intensity = 0.72;
        if (wWall === 'left') winLight.position.set(-4.0, 2.4, 0.4);
        else if (wWall === 'right') winLight.position.set(4.0, 2.4, 0.4);
        else winLight.position.set(0, 2.5, -3.2);
      }
    }

    // Keep studio floor/walls hidden in Full Photo AR mode, or apply per-surface studio photos + RoomShell colors
    const hasPhoto = Boolean(roomPhotoUrlRef.current);
    const surfaces = roomSurfacesRef.current;
    built.studioBackdropMeshes.forEach((mesh) => {
      mesh.visible = !hasPhoto;
    });
    if (!hasPhoto) {
      built.optionalSurfaceMeshes.leftWall.visible =
        built.optionalSurfaceMeshes.leftWallDefaultVisible ||
        Boolean(surfaces?.leftWall?.url);
      built.optionalSurfaceMeshes.ceiling.visible = Boolean(surfaces?.ceiling?.url);
      built.optionalSurfaceMeshes.rightWall.visible =
        built.optionalSurfaceMeshes.rightWallDefaultVisible ||
        Boolean(surfaces?.rightWall?.url);

      if (rendererRef.current) {
        applyRoomSurfaceTextures(
          matBank,
          surfaces,
          built.surfaceAspects,
          rendererRef.current.capabilities.getMaxAnisotropy(),
          () => requestRenderRef.current?.(),
          customBlueprint?.roomShell ?? null
        );
        applyFlooringSelection(
          matBank,
          flooringId,
          rendererRef.current.capabilities.getMaxAnisotropy(),
          built.floorDimensions.width,
          built.floorDimensions.depth,
          customBlueprint?.roomShell ?? null
        );
      }
    }

    if (hasPhoto && cameraRef.current) {
      cameraRef.current.updateMatrixWorld();
      _camRight.setFromMatrixColumn(cameraRef.current.matrixWorld, 0).normalize();
      _camUp.setFromMatrixColumn(cameraRef.current.matrixWorld, 1).normalize();
      const fit = photoFitRef.current;
      built.root.position
        .set(0, 0, 0)
        .addScaledVector(_camRight, fit.offsetX)
        .addScaledVector(_camUp, fit.offsetY);
      built.root.scale.setScalar(fit.scale);
      built.root.rotation.y = THREE.MathUtils.degToRad(fit.yawDeg);
    }

    scene.add(built.root);
    builtSceneRef.current = built;

    requestRenderRef.current?.();
  }, [layoutId, wallLengthMeters, customBlueprint, doorProfileId, assetCatalogs, hardwareSilhouetteKey, showHandles]);

  // Toggle between studio surfaces / AR room photo backdrop + Fit/Orbit mode
  useEffect(() => {
    const scene = sceneRef.current;
    const renderer = rendererRef.current;
    const built = builtSceneRef.current;
    const matBank = materialBankRef.current;
    const controls = controlsRef.current;
    if (!scene || !renderer) return;

    const hasPhoto = Boolean(roomPhotoUrl);
    if (hasPhoto) {
      scene.background = null;
      scene.fog = null;
      renderer.setClearColor(0x000000, 0);
    } else {
      scene.background = studioBgColorRef.current;
      scene.fog = studioFogRef.current;
      renderer.setClearColor(0xe6e0d6, 1);
    }

    if (controls) {
      controls.enabled = !hasPhoto || photoInteractionMode === 'orbit';
    }
    renderer.domElement.style.cursor =
      hasPhoto && photoInteractionMode === 'fit' ? 'grab' : 'default';

    if (built) {
      built.studioBackdropMeshes.forEach((mesh) => {
        mesh.visible = !hasPhoto;
      });
      if (!hasPhoto) {
        built.optionalSurfaceMeshes.leftWall.visible =
          built.optionalSurfaceMeshes.leftWallDefaultVisible ||
          Boolean(roomSurfaces?.leftWall?.url);
        built.optionalSurfaceMeshes.ceiling.visible = Boolean(
          roomSurfaces?.ceiling?.url
        );
        built.optionalSurfaceMeshes.rightWall.visible =
          built.optionalSurfaceMeshes.rightWallDefaultVisible ||
          Boolean(roomSurfaces?.rightWall?.url);
      }
      if (matBank) {
        applyRoomSurfaceTextures(
          matBank,
          roomSurfaces,
          built.surfaceAspects,
          renderer.capabilities.getMaxAnisotropy(),
          () => requestRenderRef.current?.(),
          customBlueprint?.roomShell ?? null
        );
      }
    }
    requestRenderRef.current?.();
  }, [roomPhotoUrl, photoInteractionMode, roomSurfaces, customBlueprint]);

  // Re-render when fit transform sliders change externally
  useEffect(() => {
    requestRenderRef.current?.();
  }, [photoFit]);

  // Apply Kenyan material & hardware finishes + door surface sheen/grain in real time
  useEffect(() => {
    const matBank = materialBankRef.current;
    const renderer = rendererRef.current;
    if (!matBank || !renderer) return;

    const resolvedDoor = resolveDoorProfile(
      customBlueprint?.doorProfile ?? doorProfileId,
      assetCatalogs?.doorProfiles
    );

    applyMaterialSelections(
      matBank,
      cabinetMaterialId,
      counterMaterialId,
      hardwareFinishId,
      renderer.capabilities.getMaxAnisotropy(),
      { boards, stones, hardware: hardwareList },
      customBlueprint?.backsplashStyle ?? 'matching-stone',
      resolvedDoor.surfaceFinish,
      () => requestRenderRef.current?.()
    );
    applyFlooringSelection(
      matBank,
      flooringId,
      renderer.capabilities.getMaxAnisotropy(),
      builtSceneRef.current?.floorDimensions.width ?? 5.6,
      builtSceneRef.current?.floorDimensions.depth ?? 4.0,
      customBlueprint?.roomShell ?? null
    );
    if (builtSceneRef.current?.root) {
      syncGlbHierarchyMaterials(builtSceneRef.current.root, matBank);
    }
    requestRenderRef.current?.();
  }, [
    cabinetMaterialId,
    counterMaterialId,
    hardwareFinishId,
    flooringId,
    boards,
    stones,
    hardwareList,
    customBlueprint?.backsplashStyle,
    customBlueprint?.doorProfile,
    customBlueprint?.roomShell,
    doorProfileId,
    assetCatalogs?.doorProfiles,
  ]);

  // Trigger smooth door/drawer open animation
  useEffect(() => {
    targetOpenFactorRef.current = doorsOpen ? 1 : 0;
    requestRenderRef.current?.();
  }, [doorsOpen]);

  // Trigger smooth camera preset transition (skip automatic camera jump on layout swap in photo mode)
  useEffect(() => {
    const presetChanged = prevCameraPresetRef.current !== cameraPreset;
    prevCameraPresetRef.current = cameraPreset;
    if (roomPhotoUrlRef.current && !presetChanged) {
      return;
    }

    const { pos, target } = getCameraPresetVectors(
      cameraPreset,
      wallLengthMeters,
      layoutId
    );
    targetCamPosRef.current.set(pos[0], pos[1], pos[2]);
    targetLookAtRef.current.set(target[0], target[1], target[2]);
    activeCamTransitionRef.current = true;
    requestRenderRef.current?.();
  }, [cameraPreset, layoutId]);

  return (
    <div
      className={`w-full h-full relative select-none overflow-hidden ${
        roomPhotoUrl ? 'bg-[#1d1b19]' : 'bg-[#e6e0d6]'
      }`}
      aria-label="Interactive 3D Kitchen and Wardrobe Scene"
    >
      {roomPhotoUrl && (
        <img
          ref={photoImgRef}
          src={roomPhotoUrl}
          alt="User room space backdrop"
          onLoad={() => requestRenderRef.current?.()}
          className="absolute inset-0 w-full h-full object-contain pointer-events-none select-none z-0"
        />
      )}
      <div ref={canvasMountRef} className="relative z-[1] w-full h-full" />
    </div>
  );
};
