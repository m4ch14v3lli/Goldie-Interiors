import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { CatalogObjectDesign } from '../services/assetCatalogService';
import { BuiltObjectModel, buildCatalogObject3D } from '../three/objectModelBuilder';

interface ObjectPreview3DProps {
  design: CatalogObjectDesign;
  doorsOpen?: boolean;
  autoRotate?: boolean;
}

const _camGoal = new THREE.Vector3();
const _targetGoal = new THREE.Vector3();

function detectSoftwareGl(): boolean {
  const gl = document.createElement('canvas').getContext('webgl2');
  if (!gl) return true;
  const ext = gl.getExtension('WEBGL_debug_renderer_info');
  const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
  const gpu = String(gl.getParameter(param));
  gl.getExtension('WEBGL_lose_context')?.loseContext();
  return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
}

// ============================================================================
// SINGLE SHARED OFFSCREEN SNAPSHOT RENDERER + MEMORY CACHE
// Generates crisp studio-lit 3D renders for every catalog card using 1 WebGL ctx
// ============================================================================
const snapshotCache = new Map<string, string>();
const snapshotPending = new Map<string, Promise<string>>();

interface OffscreenStudio {
  renderer: THREE.WebGLRenderer;
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
}

let sharedOffscreenStudio: OffscreenStudio | null = null;
let renderQueueChain: Promise<void> = Promise.resolve();

function getOffscreenStudio(): OffscreenStudio | null {
  if (sharedOffscreenStudio) return sharedOffscreenStudio;
  try {
    const isSoftwareGl = detectSoftwareGl();
    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      alpha: false,
      preserveDrawingBuffer: true,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.setPixelRatio(1);
    renderer.setSize(420, 315, false);
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.setClearColor(0xece6dc, 1);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xece6dc);
    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environmentIntensity = 1.15;
    pmrem.dispose();

    const hemi = new THREE.HemisphereLight(0xe4ecff, 0x5c5347, 0.9);
    scene.add(hemi);

    const key = new THREE.DirectionalLight(0xfff4e2, 2.0);
    key.position.set(2.4, 3.6, 2.8);
    key.castShadow = !isSoftwareGl;
    key.shadow.mapSize.set(512, 512);
    key.shadow.bias = -0.0005;
    scene.add(key);

    const fill = new THREE.DirectionalLight(0xcbe0ff, 0.72);
    fill.position.set(-2.5, 2.2, 1.8);
    scene.add(fill);

    const plinth = new THREE.Mesh(
      new THREE.CylinderGeometry(1.15, 1.15, 0.02, 48),
      new THREE.MeshStandardMaterial({ color: 0xe0d9cc, roughness: 0.85, metalness: 0.02 })
    );
    plinth.position.y = -0.01;
    plinth.receiveShadow = true;
    scene.add(plinth);

    const camera = new THREE.PerspectiveCamera(36, 420 / 315, 0.1, 30);
    sharedOffscreenStudio = { renderer, scene, camera };
    return sharedOffscreenStudio;
  } catch {
    return null;
  }
}

export function getDesignSnapshotKey(d: CatalogObjectDesign): string {
  return [
    d.id,
    d.category,
    d.styleVariant,
    d.widthM,
    d.heightM,
    d.depthM,
    d.primaryHex,
    d.secondaryHex,
    d.accentHex,
    d.finishSurface,
    d.doorProfile,
    d.hasGlass,
    d.hasBackrest,
    d.burnerCount,
    d.glbUrl || '',
    d.glbYawDeg || 0,
  ].join('|');
}

export function renderCatalogObjectSnapshot(
  design: CatalogObjectDesign
): Promise<string> {
  const key = getDesignSnapshotKey(design);
  const cached = snapshotCache.get(key);
  if (cached) return Promise.resolve(cached);

  const existing = snapshotPending.get(key);
  if (existing) return existing;

  const task = new Promise<string>((resolve) => {
    renderQueueChain = renderQueueChain.then(async () => {
      const studio = getOffscreenStudio();
      if (!studio) {
        snapshotPending.delete(key);
        resolve('');
        return;
      }

      let readyResolve: (() => void) | null = null;
      const readyPromise = design.glbUrl
        ? new Promise<void>((res) => {
            readyResolve = res;
            window.setTimeout(res, 10000);
          })
        : Promise.resolve();

      const built = buildCatalogObject3D(design, () => {
        readyResolve?.();
      });
      studio.scene.add(built.root);

      await readyPromise;

      const box = new THREE.Box3().setFromObject(built.root);
      const size = new THREE.Vector3();
      const center = new THREE.Vector3();
      box.getSize(size);
      box.getCenter(center);

      const radius = Math.max(
        built.recommendedRadius,
        size.length() > 0.05 ? size.length() * 0.62 : 0.9
      );
      const centerY = size.y > 0.05 ? center.y : built.recommendedCenterY;

      const dist = radius * 1.48;
      studio.camera.position.set(dist * 0.72, centerY + dist * 0.34, dist * 0.92);
      studio.camera.lookAt(0, centerY, 0);
      studio.camera.updateMatrixWorld();

      studio.renderer.render(studio.scene, studio.camera);
      const dataUrl = studio.renderer.domElement.toDataURL('image/png');

      studio.scene.remove(built.root);
      built.dispose();

      snapshotCache.set(key, dataUrl);
      snapshotPending.delete(key);
      resolve(dataUrl);
    });
  });

  snapshotPending.set(key, task);
  return task;
}

export const ObjectThumbnail3D: React.FC<{
  design: CatalogObjectDesign;
  alt: string;
}> = ({ design, alt }) => {
  const key = getDesignSnapshotKey(design);
  const [src, setSrc] = useState<string>(() => snapshotCache.get(key) || '');

  useEffect(() => {
    let active = true;
    const hit = snapshotCache.get(key);
    if (hit) {
      setSrc(hit);
      return;
    }
    void renderCatalogObjectSnapshot(design).then((url) => {
      if (active && url) setSrc(url);
    });
    return () => {
      active = false;
    };
  }, [key, design]);

  if (!src) {
    return (
      <div className="w-full h-full bg-[#ece6dc] flex items-center justify-center text-[11px] font-mono-tabular text-[#6b645c]">
        Rendering 3D…
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
    />
  );
};

// ============================================================================
// LIVE INTERACTIVE 3D TURNTABLE CANVAS FOR OBJECT INSPECTOR & DESIGN BUILDER
// ============================================================================
export const ObjectPreview3D: React.FC<ObjectPreview3DProps> = ({
  design,
  doorsOpen = false,
  autoRotate = true,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const builtRef = useRef<BuiltObjectModel | null>(null);
  const requestRenderRef = useRef<(() => void) | null>(null);
  const targetOpenRef = useRef<number>(doorsOpen ? 1 : 0);
  const currentOpenRef = useRef<number>(0);
  const autoRotateRef = useRef<boolean>(autoRotate);
  autoRotateRef.current = autoRotate;

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareGl();
    const width = container.clientWidth || 480;
    const height = container.clientHeight || 360;

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.setClearColor(0xeae4da, 1);
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xeae4da);
    sceneRef.current = scene;

    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environmentIntensity = 1.18;
    pmrem.dispose();

    const hemi = new THREE.HemisphereLight(0xe4ecff, 0x5c5347, 0.9);
    scene.add(hemi);

    const key = new THREE.DirectionalLight(0xfff4e2, 2.05);
    key.position.set(2.6, 3.8, 3.0);
    key.castShadow = !isSoftwareGl;
    key.shadow.mapSize.set(512, 512);
    key.shadow.bias = -0.0005;
    scene.add(key);

    const fill = new THREE.DirectionalLight(0xcbe0ff, 0.75);
    fill.position.set(-2.8, 2.4, 1.8);
    scene.add(fill);

    const plinth = new THREE.Mesh(
      new THREE.CylinderGeometry(1.35, 1.35, 0.025, 48),
      new THREE.MeshStandardMaterial({ color: 0xded6c8, roughness: 0.82, metalness: 0.03 })
    );
    plinth.position.y = -0.0125;
    plinth.receiveShadow = true;
    scene.add(plinth);

    const camera = new THREE.PerspectiveCamera(36, width / height, 0.1, 40);
    camera.position.set(1.5, 1.25, 1.9);
    cameraRef.current = camera;

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.08;
    controls.minDistance = 0.7;
    controls.maxDistance = 12.0;
    controls.maxPolarAngle = Math.PI / 2 - 0.04;
    controls.autoRotate = !isSoftwareGl && autoRotateRef.current;
    controls.autoRotateSpeed = 1.2;
    controls.target.set(0, 0.55, 0);
    controls.update();
    controlsRef.current = controls;

    let frameId = 0;
    let renderBusy = false;
    let renderDirty = false;
    let lastTime = performance.now();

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

        let needsMore = false;
        const targetOpen = targetOpenRef.current;
        const currOpen = currentOpenRef.current;
        if (Math.abs(targetOpen - currOpen) > 0.002) {
          const next = THREE.MathUtils.damp(currOpen, targetOpen, 9, dt);
          currentOpenRef.current = next;
          builtRef.current?.articulatedParts.forEach((p) => {
            if (p.type === 'drawer') {
              p.object.position.z = p.baseValue + p.openDelta * next;
            } else {
              p.object.rotation.y = p.baseValue + p.openDelta * next;
            }
          });
          needsMore = true;
        }

        controls.autoRotate = !isSoftwareGl && autoRotateRef.current;
        if (controls.autoRotate) needsMore = true;

        controls.update();
        renderer.render(scene, camera);

        renderBusy = false;
        if (renderDirty || needsMore) requestRender();
      });
    }

    requestRenderRef.current = requestRender;
    const onControlChange = () => requestRender();
    controls.addEventListener('change', onControlChange);

    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth || 480;
      const h = container.clientHeight || 360;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      requestRender();
    };
    const ro = new ResizeObserver(handleResize);
    ro.observe(container);

    return () => {
      cancelAnimationFrame(frameId);
      ro.disconnect();
      controls.removeEventListener('change', onControlChange);
      controls.dispose();
      if (builtRef.current) {
        scene.remove(builtRef.current.root);
        builtRef.current.dispose();
      }
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  // Rebuild 3D object whenever design properties change
  useEffect(() => {
    const scene = sceneRef.current;
    const camera = cameraRef.current;
    const controls = controlsRef.current;
    if (!scene || !camera || !controls) return;

    if (builtRef.current) {
      scene.remove(builtRef.current.root);
      builtRef.current.dispose();
    }

    const built = buildCatalogObject3D(design, () => {
      if (builtRef.current === built && cameraRef.current && controlsRef.current) {
        const box = new THREE.Box3().setFromObject(built.root);
        const sz = new THREE.Vector3();
        const ctr = new THREE.Vector3();
        box.getSize(sz);
        box.getCenter(ctr);
        if (sz.length() > 0.05) {
          const rad = Math.max(0.85, sz.length() * 0.62);
          const dist = rad * 1.45;
          _camGoal.set(dist * 0.72, ctr.y + dist * 0.34, dist * 0.92);
          _targetGoal.set(0, ctr.y, 0);
          cameraRef.current.position.copy(_camGoal);
          controlsRef.current.target.copy(_targetGoal);
          controlsRef.current.update();
        }
      }
      requestRenderRef.current?.();
    });
    scene.add(built.root);
    builtRef.current = built;

    // Apply current open door factor cleanly
    const currOpen = currentOpenRef.current;
    built.articulatedParts.forEach((p) => {
      if (p.type === 'drawer') {
        p.object.position.z = p.baseValue + p.openDelta * currOpen;
      } else {
        p.object.rotation.y = p.baseValue + p.openDelta * currOpen;
      }
    });

    const dist = built.recommendedRadius * 1.45;
    _camGoal.set(dist * 0.72, built.recommendedCenterY + dist * 0.34, dist * 0.92);
    _targetGoal.set(0, built.recommendedCenterY, 0);
    camera.position.copy(_camGoal);
    controls.target.copy(_targetGoal);
    controls.update();

    requestRenderRef.current?.();
  }, [design]);

  useEffect(() => {
    targetOpenRef.current = doorsOpen ? 1 : 0;
    requestRenderRef.current?.();
  }, [doorsOpen]);

  useEffect(() => {
    requestRenderRef.current?.();
  }, [autoRotate]);

  return (
    <div
      ref={mountRef}
      className="w-full h-full bg-[#eae4da] select-none overflow-hidden"
      aria-label={`Interactive 3D view of ${design.name}`}
    />
  );
};
