import * as THREE from 'three';
import { GLTFLoader, type GLTFParser } from 'three/addons/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';
import type { SceneMaterialBank } from './materials';

// Enable global Three.js file cache so catalog GLBs are fetched at most once
THREE.Cache.enabled = true;

let sharedLoader: GLTFLoader | null = null;
const gltfCache = new Map<string, Promise<THREE.Group | null>>();
const tintedTextureCache = new Map<string, THREE.CanvasTexture>();
const preloadedUrlSet = new Set<string>();

export type GlbMaterialRole =
  | 'cabinet-front'
  | 'cabinet-carcass'
  | 'countertop'
  | 'sims-sink-cabinet'
  | 'sims-range-stove'
  | 'none';

const CABINET_FRONT_NAMES = new Set([
  'counter_body',
  'cabinets',
  'py0166',
  'pyvray_00f',
  'pyvray_00asdsd023_22',
  'pyvray_00asdsd005',
  'py0177',
]);

const CABINET_CARCASS_NAMES = new Set([
  'py0167',
  'pyvray_00asdsd023_2',
]);

const COUNTERTOP_NAMES = new Set([
  'counter_tops',
  'py0175',
  'py0169',
  'pyvray_00asdsd016',
]);

export function classifyGlbMaterialRole(materialName: string | undefined): GlbMaterialRole {
  const clean = (materialName || '').trim().toLowerCase();
  if (!clean) return 'none';
  if (CABINET_FRONT_NAMES.has(clean)) return 'cabinet-front';
  if (CABINET_CARCASS_NAMES.has(clean)) return 'cabinet-carcass';
  if (COUNTERTOP_NAMES.has(clean)) return 'countertop';
  if (clean === 'sink') return 'sims-sink-cabinet';
  if (clean === 'stove') return 'sims-range-stove';
  return 'none';
}

interface SpecularGlossinessExt {
  diffuseFactor?: [number, number, number, number?];
  diffuseTexture?: { index: number; texCoord?: number };
  specularFactor?: [number, number, number];
  glossinessFactor?: number;
}

/**
 * Converts legacy glTF 2.0 KHR_materials_pbrSpecularGlossiness extensions
 * into modern PBR MeshStandardMaterial parameters so Sketchfab/legacy GLBs render cleanly.
 */
function registerPbrSpecularGlossinessPlugin(loader: GLTFLoader): void {
  loader.register((parser: GLTFParser) => ({
    name: 'KHR_materials_pbrSpecularGlossiness',
    getMaterialType: () => THREE.MeshStandardMaterial,
    extendMaterialParams: async (
      materialIndex: number,
      materialParams: Record<string, unknown>
    ) => {
      const materialDef = parser.json.materials?.[materialIndex];
      const ext = materialDef?.extensions?.KHR_materials_pbrSpecularGlossiness as
        | SpecularGlossinessExt
        | undefined;
      if (!ext) return;

      const df = ext.diffuseFactor;
      if (Array.isArray(df) && df.length >= 3) {
        materialParams.color = new THREE.Color().setRGB(df[0], df[1], df[2]);
        if (typeof df[3] === 'number' && df[3] < 1) {
          materialParams.opacity = df[3];
          materialParams.transparent = true;
        }
      }

      const gloss = typeof ext.glossinessFactor === 'number' ? ext.glossinessFactor : 0.4;
      const specMax = Array.isArray(ext.specularFactor)
        ? Math.max(ext.specularFactor[0] ?? 0, ext.specularFactor[1] ?? 0, ext.specularFactor[2] ?? 0)
        : 0.25;

      // Balanced dielectric / satin PBR conversion
      materialParams.roughness = THREE.MathUtils.clamp(1 - gloss * 0.42, 0.35, 0.88);
      materialParams.metalness = specMax > 0.65 ? 0.45 : 0.06;

      if (ext.diffuseTexture) {
        await parser.assignTexture(
          materialParams,
          'map',
          ext.diffuseTexture,
          THREE.SRGBColorSpace
        );
      }
    },
  }));
}

function getSharedGltfLoader(): GLTFLoader {
  if (!sharedLoader) {
    const dracoLoader = new DRACOLoader();
    dracoLoader.setDecoderPath('/draco/');
    sharedLoader = new GLTFLoader();
    sharedLoader.setDRACOLoader(dracoLoader);
    registerPbrSpecularGlossinessPlugin(sharedLoader);
  }
  return sharedLoader;
}

/**
 * Normalizes a loaded model so its bottom center sits at local (0, 0, 0),
 * rotated by optional yawOffsetDeg, scaled to targetHeightM, and shadows enabled.
 */
function normalizeAndGroundModel(
  scene: THREE.Group,
  targetHeightM?: number,
  yawOffsetDeg = 0,
  maxWidthM?: number,
  maxDepthM?: number,
  keepHeightIfClamped = false
): THREE.Group {
  if (yawOffsetDeg) {
    scene.rotation.y += THREE.MathUtils.degToRad(yawOffsetDeg);
    scene.updateMatrixWorld(true);
  }

  const box = new THREE.Box3().setFromObject(scene);
  const size = new THREE.Vector3();
  const center = new THREE.Vector3();
  box.getSize(size);
  box.getCenter(center);

  let scaleFactor = 1;
  if (targetHeightM && size.y > 0.001) {
    scaleFactor = targetHeightM / size.y;
  }

  if (keepHeightIfClamped) {
    const scaleX =
      maxWidthM && size.x * scaleFactor > maxWidthM && size.x > 0.001
        ? maxWidthM / size.x
        : scaleFactor;
    const scaleZ =
      maxDepthM && size.z * scaleFactor > maxDepthM && size.z > 0.001
        ? maxDepthM / size.z
        : scaleFactor;
    scene.scale.set(
      scene.scale.x * scaleX,
      scene.scale.y * scaleFactor,
      scene.scale.z * scaleZ
    );
    scene.updateMatrixWorld(true);
    box.setFromObject(scene);
    box.getSize(size);
    box.getCenter(center);
  } else {
    if (maxWidthM && size.x * scaleFactor > maxWidthM && size.x > 0.001) {
      scaleFactor = maxWidthM / size.x;
    }
    if (maxDepthM && size.z * scaleFactor > maxDepthM && size.z > 0.001) {
      scaleFactor = maxDepthM / size.z;
    }
    if (Math.abs(scaleFactor - 1) > 1e-4) {
      scene.scale.multiplyScalar(scaleFactor);
      scene.updateMatrixWorld(true);
      box.setFromObject(scene);
      box.getSize(size);
      box.getCenter(center);
    }
  }

  scene.position.x -= center.x;
  scene.position.z -= center.z;
  scene.position.y -= box.min.y;

  scene.traverse((child) => {
    if (child instanceof THREE.Mesh) {
      child.castShadow = true;
      child.receiveShadow = true;
    }
  });

  const wrapper = new THREE.Group();
  wrapper.add(scene);
  return wrapper;
}

/**
 * Clones syncable materials per instance so color/finish updates never mutate
 * the shared gltfCache template while still keeping geometries shared.
 */
function cloneSyncableMaterialsForInstance(root: THREE.Group): void {
  const clonedByUuid = new Map<string, THREE.Material>();

  const cloneIfSyncable = (mat: THREE.Material): THREE.Material => {
    const role = classifyGlbMaterialRole(mat.name);
    if (role === 'none') return mat;
    const existing = clonedByUuid.get(mat.uuid);
    if (existing) return existing;

    const cloned = mat.clone();
    const std = cloned as THREE.MeshStandardMaterial;
    cloned.userData = {
      ...cloned.userData,
      syncRole: role,
      origMap: std.map || null,
      origColor: std.color ? std.color.clone() : new THREE.Color('#ffffff'),
      origRoughness: typeof std.roughness === 'number' ? std.roughness : 0.5,
      origMetalness: typeof std.metalness === 'number' ? std.metalness : 0.05,
      isSyncClonedMat: true,
    };
    clonedByUuid.set(mat.uuid, cloned);
    return cloned;
  };

  root.traverse((child) => {
    if (!(child instanceof THREE.Mesh)) return;
    if (Array.isArray(child.material)) {
      child.material = child.material.map(cloneIfSyncable);
    } else if (child.material) {
      child.material = cloneIfSyncable(child.material);
    }
  });
}

function hexToSrgbBytes(hex: string): [number, number, number] {
  const col = new THREE.Color(hex);
  const srgb = { r: 1, g: 1, b: 1 };
  col.getRGB(srgb, THREE.SRGBColorSpace);
  return [
    Math.round(THREE.MathUtils.clamp(srgb.r, 0, 1) * 255),
    Math.round(THREE.MathUtils.clamp(srgb.g, 0, 1) * 255),
    Math.round(THREE.MathUtils.clamp(srgb.b, 0, 1) * 255),
  ];
}

function getSourceImageSize(tex: THREE.Texture): { w: number; h: number } | null {
  const img = tex.image as
    | { naturalWidth?: number; naturalHeight?: number; width?: number; height?: number }
    | undefined;
  if (!img) return null;
  const w = img.naturalWidth || img.width || 0;
  const h = img.naturalHeight || img.height || 0;
  if (!w || !h) return null;
  return { w, h };
}

function getOrCreateTintedTexture(
  origTex: THREE.Texture,
  role: Exclude<GlbMaterialRole, 'none'>,
  targetHex: string,
  accentHex: string,
  isWoodGrain: boolean,
  stonePattern: string,
  finishKey: string
): THREE.Texture {
  const cacheKey = `${origTex.uuid}|${role}|${finishKey}|${targetHex}|${accentHex}|${isWoodGrain ? 'w' : 's'}|${stonePattern}`;
  const cached = tintedTextureCache.get(cacheKey);
  if (cached) return cached;

  const dims = getSourceImageSize(origTex);
  if (!dims || typeof document === 'undefined') return origTex;

  const maxSide = 512;
  const scale = Math.min(1, maxSide / Math.max(dims.w, dims.h));
  const cw = Math.max(16, Math.round(dims.w * scale));
  const ch = Math.max(16, Math.round(dims.h * scale));

  const canvas = document.createElement('canvas');
  canvas.width = cw;
  canvas.height = ch;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return origTex;

  ctx.drawImage(origTex.image as CanvasImageSource, 0, 0, cw, ch);
  const imgData = ctx.getImageData(0, 0, cw, ch);
  const data = imgData.data;

  const [tr, tg, tb] = hexToSrgbBytes(targetHex);
  const [ar, ag, ab] = hexToSrgbBytes(accentHex);

  const isMaskHit = new Uint8Array(cw * ch);
  const lumArr = new Float32Array(cw * ch);
  let hitCount = 0;
  let lumSum = 0;
  let maxHitLum = 1;

  for (let i = 0, p = 0; i < data.length; i += 4, p++) {
    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];
    const lum = 0.299 * r + 0.587 * g + 0.114 * b;
    lumArr[p] = lum;

    let hit = false;
    if (role === 'sims-sink-cabinet') {
      // Warm wood cabinet panels vs neutral brushed stainless sink/faucet
      hit = r - b >= 12;
    } else if (role === 'sims-range-stove') {
      // Keep oven dark blue glass (b - r >= 4 & max < 60), dark cast-iron grates (lum < 21), and stainless trim (lum > 84)
      const isBlueGlass = b - r >= 4 && Math.max(r, g, b) < 62;
      const isGrateOrGap = lum < 21;
      const isSteelTrim = lum > 84;
      hit = !isBlueGlass && !isGrateOrGap && !isSteelTrim;
    } else if (role === 'cabinet-front' || role === 'cabinet-carcass') {
      // Preserve neutral bright hardware handles on textured Sims4 cabinet atlases while recoloring wood/body
      const isNeutralHardware = r - b < 8 && Math.max(r, g, b) >= 44 && Math.abs(r - g) < 8;
      hit = !isNeutralHardware;
    } else {
      // countertop
      hit = true;
    }

    if (hit) {
      isMaskHit[p] = 1;
      hitCount++;
      lumSum += lum;
      if (lum > maxHitLum) maxHitLum = lum;
    }
  }

  const avgLum = hitCount > 0 ? lumSum / hitCount : 128;
  const spanLum = Math.max(26, maxHitLum - avgLum, avgLum * 0.55);

  for (let y = 0, p = 0; y < ch; y++) {
    for (let x = 0; x < cw; x++, p++) {
      if (!isMaskHit[p]) continue;
      const i = p * 4;
      const lum = lumArr[p];

      // Normalize dark baked textures to high-key detail map preserving door bevels & panel creases
      const delta = (lum - avgLum) / spanLum;
      let detailShade =
        role === 'sims-range-stove'
          ? THREE.MathUtils.clamp(0.88 + delta * 0.14, 0.62, 1.03)
          : THREE.MathUtils.clamp(0.84 + delta * 0.24, 0.34, 1.05);

      let pr = tr;
      let pg = tg;
      let pb = tb;

      if ((role === 'cabinet-front' || role === 'cabinet-carcass' || role === 'sims-sink-cabinet') && isWoodGrain) {
        const wave = Math.sin(x * 0.26 + Math.sin(y * 0.045) * 3.2);
        const grainBlend = Math.max(0, wave * 0.35 + 0.15);
        pr = tr * (1 - grainBlend) + ar * grainBlend;
        pg = tg * (1 - grainBlend) + ag * grainBlend;
        pb = tb * (1 - grainBlend) + ab * grainBlend;
        detailShade *= 0.96 + Math.sin(x * 0.42 + y * 0.03) * 0.04;
      } else if (role === 'countertop') {
        if (stonePattern === 'wood-stave' || stonePattern === 'wood-plank') {
          const band = stonePattern === 'wood-stave' && y % 36 === 0 ? 0.25 : 0;
          const wave = Math.sin(y * 0.28 + Math.sin(x * 0.045) * 3.0);
          const grainBlend = Math.max(band, wave * 0.35 + 0.14);
          pr = tr * (1 - grainBlend) + ar * grainBlend;
          pg = tg * (1 - grainBlend) + ag * grainBlend;
          pb = tb * (1 - grainBlend) + ab * grainBlend;
        } else if (
          stonePattern === 'granite' ||
          stonePattern === 'sparkle' ||
          stonePattern === 'terrazzo'
        ) {
          const hash = ((x * 73 + y * 139 + ((x * y) % 19)) % 29) / 29;
          const thresh = stonePattern === 'terrazzo' ? 0.8 : 0.82;
          if (hash > thresh) {
            const spec = stonePattern === 'sparkle' ? 0.65 : 0.48;
            pr = tr * (1 - spec) + ar * spec;
            pg = tg * (1 - spec) + ag * spec;
            pb = tb * (1 - spec) + ab * spec;
          } else if (hash < 0.12) {
            detailShade *= 0.82;
          }
        } else if (stonePattern === 'concrete' || stonePattern === 'slate') {
          const cloud = Math.sin(x * 0.04) * Math.cos(y * 0.05) * 0.5 + 0.5;
          const mix = cloud * 0.22;
          pr = tr * (1 - mix) + ar * mix;
          pg = tg * (1 - mix) + ag * mix;
          pb = tb * (1 - mix) + ab * mix;
        } else if (stonePattern !== 'solid') {
          const thresh = stonePattern === 'marble-bold' ? 0.78 : 0.86;
          const veinWave = Math.sin(x * 0.035 + Math.sin(y * 0.025) * 2.4);
          if (veinWave > thresh) {
            const vBlend = (veinWave - thresh) / (1 - thresh);
            const mix = vBlend * (stonePattern === 'marble-bold' ? 0.52 : 0.36);
            pr = tr * (1 - mix) + ar * mix;
            pg = tg * (1 - mix) + ag * mix;
            pb = tb * (1 - mix) + ab * mix;
          }
        }
      }

      data[i] = Math.round(THREE.MathUtils.clamp(pr * detailShade, 0, 255));
      data[i + 1] = Math.round(THREE.MathUtils.clamp(pg * detailShade, 0, 255));
      data[i + 2] = Math.round(THREE.MathUtils.clamp(pb * detailShade, 0, 255));
    }
  }

  ctx.putImageData(imgData, 0, 0);

  const tinted = new THREE.CanvasTexture(canvas);
  tinted.colorSpace = THREE.SRGBColorSpace;
  tinted.flipY = origTex.flipY;
  tinted.wrapS = origTex.wrapS;
  tinted.wrapT = origTex.wrapT;
  tinted.anisotropy = Math.min(4, origTex.anisotropy || 2);
  tinted.needsUpdate = true;

  tintedTextureCache.set(cacheKey, tinted);
  return tinted;
}

/**
 * Syncs all extracted/catalog GLB cabinetry, countertop, sink-cabinet, and cooker-block
 * materials inside `root` to match the user's active Cabinet Board & Countertop Stone finishes.
 */
export function syncGlbHierarchyMaterials(
  root: THREE.Object3D | null | undefined,
  matBank: SceneMaterialBank | null | undefined
): void {
  if (!root || !matBank) return;

  const cabHex = (matBank.cabinetFront.userData.swatchHex as string) || '#F5F6F8';
  const cabSecondaryHex = (matBank.cabinetFront.userData.secondaryHex as string) || '#D5D8DF';
  const isWoodGrain = Boolean(matBank.cabinetFront.userData.isWoodGrain);
  const cabFinishKey = (matBank.cabinetFront.userData.finishId as string) || cabHex;

  const counterHex = (matBank.countertop.userData.swatchHex as string) || '#F2F3F5';
  const counterVeinHex = (matBank.countertop.userData.veinHex as string) || '#C7CBD1';
  const stonePattern = (matBank.countertop.userData.stonePattern as string) || 'quartz';
  const counterFinishKey = (matBank.countertop.userData.finishId as string) || counterHex;

  const processed = new Set<string>();

  root.traverse((child) => {
    if (!(child instanceof THREE.Mesh)) return;
    const matList = Array.isArray(child.material) ? child.material : [child.material];

    for (const mat of matList) {
      if (!mat || processed.has(mat.uuid)) continue;
      const role =
        (mat.userData?.syncRole as GlbMaterialRole | undefined) ||
        classifyGlbMaterialRole(mat.name);
      if (role === 'none') continue;
      processed.add(mat.uuid);

      const std = mat as THREE.MeshStandardMaterial;
      const origMap = (mat.userData?.origMap as THREE.Texture | null | undefined) ?? std.map;
      if (mat.userData && mat.userData.origMap === undefined) {
        mat.userData.origMap = origMap || null;
      }

      const targetIsCounter = role === 'countertop';
      const targetHex =
        role === 'cabinet-carcass'
          ? isWoodGrain
            ? cabHex
            : cabSecondaryHex
          : targetIsCounter
          ? counterHex
          : cabHex;
      const accentHex = targetIsCounter ? counterVeinHex : cabSecondaryHex;
      const finishKey = targetIsCounter ? counterFinishKey : cabFinishKey;

      if (targetIsCounter && matBank.countertop.map) {
        std.map = matBank.countertop.map;
        std.normalMap = matBank.countertop.normalMap;
        if (std.normalScale && matBank.countertop.normalScale) {
          std.normalScale.copy(matBank.countertop.normalScale);
        }
        std.roughnessMap = matBank.countertop.roughnessMap;
        std.metalnessMap = matBank.countertop.metalnessMap;
        std.color.set('#ffffff');
        std.roughness = matBank.countertop.roughness;
        std.metalness = matBank.countertop.metalness;
        std.envMapIntensity = matBank.countertop.envMapIntensity;
        if ('clearcoat' in std) {
          const phys = std as THREE.MeshPhysicalMaterial;
          phys.clearcoat = matBank.countertop.clearcoat;
          phys.clearcoatRoughness = matBank.countertop.clearcoatRoughness;
        }
        std.needsUpdate = true;
        continue;
      }

      if (origMap) {
        std.map = getOrCreateTintedTexture(
          origMap,
          role,
          targetHex,
          accentHex,
          isWoodGrain,
          stonePattern,
          finishKey
        );
        std.color.set('#ffffff');
      } else {
        std.color.set(targetHex);
      }

      if (role === 'cabinet-front') {
        std.roughness = matBank.cabinetFront.roughness;
        std.metalness = matBank.cabinetFront.metalness;
      } else if (role === 'countertop') {
        std.roughness = matBank.countertop.roughness;
        std.metalness = matBank.countertop.metalness;
      } else if (role === 'sims-range-stove') {
        std.roughness = THREE.MathUtils.clamp(matBank.cabinetFront.roughness * 0.9 + 0.14, 0.18, 0.58);
        std.metalness = 0.08;
      } else if (role === 'sims-sink-cabinet') {
        std.roughness = THREE.MathUtils.clamp(matBank.cabinetFront.roughness * 0.8 + 0.15, 0.2, 0.62);
        std.metalness = 0.14;
      } else if (role === 'cabinet-carcass') {
        std.roughness = matBank.cabinetCarcass.roughness;
        std.metalness = matBank.cabinetCarcass.metalness;
      }

      std.needsUpdate = true;
    }
  });
}

/**
 * Fetches and caches a GLB asset from a catalog entry's `glbUrl`.
 * Returns a fresh cloned, grounded Three.js Group on success or null on failure.
 */
export async function loadCatalogGlbInstance(
  glbUrl: string | null | undefined,
  targetHeightM?: number,
  yawOffsetDeg = 0,
  maxWidthM?: number,
  maxDepthM?: number,
  keepHeightIfClamped = false
): Promise<THREE.Group | null> {
  if (!glbUrl || typeof window === 'undefined') return null;

  const cacheKey = `${glbUrl}|${targetHeightM ?? 'auto'}|${yawOffsetDeg}|${maxWidthM ?? 'auto'}|${maxDepthM ?? 'auto'}|${keepHeightIfClamped ? '1' : '0'}`;
  if (!gltfCache.has(cacheKey)) {
    const loader = getSharedGltfLoader();
    const promise = loader
      .loadAsync(glbUrl)
      .then((gltf) =>
        normalizeAndGroundModel(
          gltf.scene,
          targetHeightM,
          yawOffsetDeg,
          maxWidthM,
          maxDepthM,
          keepHeightIfClamped
        )
      )
      .catch((err) => {
        console.warn('[modelLoader] Could not load GLB:', glbUrl, err);
        return null;
      });
    gltfCache.set(cacheKey, promise);
  }

  const master = await gltfCache.get(cacheKey);
  if (!master) return null;
  const clone = master.clone(true);
  cloneSyncableMaterialsForInstance(clone);
  return clone;
}

/**
 * Warms HTTP + Three.js GLTFLoader cache in the background with capped concurrency
 * so switching presets or hydrating modular GLB kitchens renders nearly instantaneously.
 */
export function preloadGlbModels(
  urls: Array<string | null | undefined>,
  concurrency = 3
): void {
  if (typeof window === 'undefined') return;
  const unique = Array.from(
    new Set(
      urls.filter((u): u is string => Boolean(u && typeof u === 'string' && !preloadedUrlSet.has(u)))
    )
  );
  if (unique.length === 0) return;

  const loader = getSharedGltfLoader();
  let cursor = 0;

  const runWorker = async () => {
    while (cursor < unique.length) {
      const url = unique[cursor++];
      if (preloadedUrlSet.has(url)) continue;
      preloadedUrlSet.add(url);
      // Warm THREE.Cache fileLoader buffer so loadCatalogGlbInstance parses immediately without extra network wait
      await new Promise<void>((resolve) => {
        const fileLoader = new THREE.FileLoader(loader.manager);
        fileLoader.setResponseType('arraybuffer');
        fileLoader.load(
          url,
          () => resolve(),
          undefined,
          () => resolve()
        );
      });
    }
  };

  const workerCount = Math.min(concurrency, unique.length);
  for (let i = 0; i < workerCount; i++) {
    void runWorker();
  }
}

/**
 * Hydrates a placeholder procedural mount group with an optional catalog GLB
 * asynchronously without blocking initial 3D viewport render.
 */
export function hydrateMountWithOptionalGlb(
  mountGroup: THREE.Group,
  glbUrl: string | null | undefined,
  targetHeightM: number,
  onReady?: () => void,
  yawOffsetDeg = 0,
  maxWidthM?: number,
  maxDepthM?: number,
  keepHeightIfClamped = false,
  matBank?: SceneMaterialBank
): void {
  if (!glbUrl) return;

  let cancelled = false;
  mountGroup.userData.cancelHydrate = () => {
    cancelled = true;
  };

  void loadCatalogGlbInstance(
    glbUrl,
    targetHeightM,
    yawOffsetDeg,
    maxWidthM,
    maxDepthM,
    keepHeightIfClamped
  ).then((instance) => {
    if (cancelled || !instance || !mountGroup.parent) {
      onReady?.();
      return;
    }
    if (matBank) {
      syncGlbHierarchyMaterials(instance, matBank);
    }
    while (mountGroup.children.length > 0) {
      mountGroup.remove(mountGroup.children[0]);
    }
    mountGroup.add(instance);
    onReady?.();
  });
}
