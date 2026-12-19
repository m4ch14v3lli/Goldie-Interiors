import * as THREE from 'three';
import { FlooringOption } from '../data/flooring';

export interface FlooringPbrBundle {
  map: THREE.DataTexture;
  normalMap: THREE.DataTexture;
  roughnessMap: THREE.DataTexture;
  normalScale: number;
  baseRoughness: number;
  tileWorldMeters: number;
  dispose: () => void;
}

const TEX_SIZE = 512;
const MAX_CACHE = 8;
const cache = new Map<string, FlooringPbrBundle>();
const lruOrder: string[] = [];

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const n = parseInt(clean.length === 3 ? clean.replace(/(.)/g, '$1$1') : clean, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function hash2D(ix: number, iy: number, seed: number): number {
  let n = Math.imul(ix, 374761393) + Math.imul(iy, 668265263) + Math.imul(seed, 1442695041);
  n = (n ^ (n >>> 13)) >>> 0;
  n = Math.imul(n, 1274126177) >>> 0;
  return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
}

function hashString(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function smoothstep(t: number): number {
  return t * t * (3 - 2 * t);
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function clamp01(v: number): number {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

function clampByte(v: number): number {
  return v < 0 ? 0 : v > 255 ? 255 : Math.round(v);
}

function mod(a: number, m: number): number {
  return ((a % m) + m) % m;
}

// Seamless periodic value noise on a lattice of period `period`
function periodicNoise(x: number, y: number, period: number, seed: number): number {
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  const xf = smoothstep(x - xi);
  const yf = smoothstep(y - yi);
  const x0 = mod(xi, period);
  const y0 = mod(yi, period);
  const x1 = mod(xi + 1, period);
  const y1 = mod(yi + 1, period);
  const v00 = hash2D(x0, y0, seed);
  const v10 = hash2D(x1, y0, seed);
  const v01 = hash2D(x0, y1, seed);
  const v11 = hash2D(x1, y1, seed);
  return lerp(lerp(v00, v10, xf), lerp(v01, v11, xf), yf);
}

function periodicFbm(u: number, v: number, baseFreq: number, octaves: number, seed: number): number {
  let sum = 0;
  let amp = 0.5;
  let norm = 0;
  let freq = baseFreq;
  for (let i = 0; i < octaves; i++) {
    sum += amp * periodicNoise(u * freq, v * freq, freq, seed + i * 31);
    norm += amp;
    amp *= 0.5;
    freq *= 2;
  }
  return sum / norm;
}

// Non-periodic smooth wood noise inside an individual plank coordinate space
function plankNoise(x: number, y: number, seed: number): number {
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  const xf = smoothstep(x - xi);
  const yf = smoothstep(y - yi);
  const v00 = hash2D(xi, yi, seed);
  const v10 = hash2D(xi + 1, yi, seed);
  const v01 = hash2D(xi, yi + 1, seed);
  const v11 = hash2D(xi + 1, yi + 1, seed);
  return lerp(lerp(v00, v10, xf), lerp(v01, v11, xf), yf);
}

function sampleWoodGrain(
  along: number,
  across: number,
  plankSeed: number,
  knotDensity: number
): { grain: number; pore: number; height: number } {
  const warp =
    (plankNoise(along * 0.9, across * 2.2, plankSeed + 7) - 0.5) * 0.85 +
    (plankNoise(along * 2.1, across * 5.0, plankSeed + 19) - 0.5) * 0.35;

  // Cathedral / quarter-sawn rings running along the plank length
  const ringFreq = 6.5 + hash2D(plankSeed, 3, 91) * 4.5;
  const phase = hash2D(plankSeed, 5, 13) * Math.PI * 2;
  const cathedral = Math.sin((across * ringFreq + warp * 1.4) * Math.PI + phase) * 0.5 + 0.5;
  const ringFine = Math.pow(cathedral, 1.8);

  // Fine pore streaks running strictly along the plank
  const streak = plankNoise(along * 2.8, across * 42.0, plankSeed + 41);
  const pore = clamp01((streak - 0.42) * 1.8);

  // Occasional subtle organic wood knot
  let knot = 0;
  if (knotDensity > 0.05 && hash2D(plankSeed, 11, 29) < knotDensity * 0.72) {
    const ku = 0.2 + hash2D(plankSeed, 17, 7) * 0.6;
    const kv = 0.22 + hash2D(plankSeed, 23, 19) * 0.56;
    const dx = (along - ku) * 1.9;
    const dy = (across - kv) * 6.5;
    const d2 = dx * dx + dy * dy;
    if (d2 < 0.22) {
      knot = Math.pow(1 - d2 / 0.22, 2.2);
    }
  }

  const grain = clamp01(ringFine * 0.62 + pore * 0.28 + knot * 0.55);
  const height = clamp01(0.55 - ringFine * 0.14 - pore * 0.18 - knot * 0.22);
  return { grain, pore, height };
}

function buildNormalFromHeight(height: Float32Array, size: number, strength: number): Uint8Array {
  const out = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) {
    const ym = mod(y - 1, size) * size;
    const y0 = y * size;
    const yp = mod(y + 1, size) * size;
    for (let x = 0; x < size; x++) {
      const xm = mod(x - 1, size);
      const xp = mod(x + 1, size);

      const tl = height[ym + xm];
      const t = height[ym + x];
      const tr = height[ym + xp];
      const l = height[y0 + xm];
      const r = height[y0 + xp];
      const bl = height[yp + xm];
      const b = height[yp + x];
      const br = height[yp + xp];

      const dX = (tr + 2 * r + br - (tl + 2 * l + bl)) * strength;
      const dY = (bl + 2 * b + br - (tl + 2 * t + tr)) * strength;
      const dZ = 1.0;
      const invLen = 1 / Math.sqrt(dX * dX + dY * dY + dZ * dZ);

      const idx = (y0 + x) * 4;
      out[idx] = clampByte((-dX * invLen * 0.5 + 0.5) * 255);
      out[idx + 1] = clampByte((-dY * invLen * 0.5 + 0.5) * 255);
      out[idx + 2] = clampByte((dZ * invLen * 0.5 + 0.5) * 255);
      out[idx + 3] = 255;
    }
  }
  return out;
}

function generateFlooringBundle(opt: FlooringOption, maxAnisotropy: number): FlooringPbrBundle {
  const size =
    typeof window !== 'undefined' && window.innerWidth < 768 ? 256 : TEX_SIZE;
  const seed = hashString(opt.id);
  const baseRgb = hexToRgb(opt.baseHex);
  const secRgb = hexToRgb(opt.secondaryHex);
  const grainRgb = hexToRgb(opt.grainHex);
  const groutRgb = hexToRgb(opt.groutHex);

  const albedoData = new Uint8Array(size * size * 4);
  const roughData = new Uint8Array(size * size * 4);
  const heightField = new Float32Array(size * size);

  const isMineral =
    opt.materialType === 'stone' ||
    opt.materialType === 'slate' ||
    opt.materialType === 'concrete';

  if (isMineral) {
    // Seamless rectified stone / slate / concrete architectural floor tiles (2 x 2 staggered)
    const cols = 2;
    const rows = 2;
    for (let y = 0; y < size; y++) {
      const v = y / size;
      for (let x = 0; x < size; x++) {
        const u = x / size;
        const row = Math.floor(v * rows);
        const rowV = v * rows - row;
        const offsetU = mod(u + (row % 2) * 0.5, 1);
        const col = Math.floor(offsetU * cols);
        const colU = offsetU * cols - col;

        const tileSeed = seed + row * 17 + col * 53;
        const toneShift = (hash2D(col, row, seed) - 0.5) * 0.14;

        // Grout mask with soft bevel edge
        const edgeDist = Math.min(colU, 1 - colU, rowV, 1 - rowV);
        const groutW = 0.0085;
        const groutFactor = edgeDist < groutW ? 1 : edgeDist < groutW * 1.9 ? 1 - (edgeDist - groutW) / (groutW * 0.9) : 0;

        const fbmBroad = periodicFbm(u, v, 4, 4, seed + 5);
        const fbmFine = periodicFbm(u, v, 16, 3, seed + 97);
        const veinRaw = Math.sin((u * 4 + v * 2.5 + fbmBroad * 2.6) * Math.PI * 2);
        const vein = opt.materialType === 'slate'
          ? Math.pow(Math.max(0, 1 - Math.abs(veinRaw)), 3.2) * 0.6
          : opt.materialType === 'stone'
          ? Math.pow(Math.max(0, 1 - Math.abs(veinRaw)), 5.0) * 0.5
          : Math.abs(fbmBroad - 0.5) * 0.35;

        const cleft = opt.materialType === 'slate' ? (fbmBroad * 0.65 + fbmFine * 0.35) : (fbmBroad * 0.55 + fbmFine * 0.45);
        const mixT = clamp01(cleft * 0.72 + toneShift);

        let r = lerp(baseRgb[0], secRgb[0], mixT);
        let g = lerp(baseRgb[1], secRgb[1], mixT);
        let b = lerp(baseRgb[2], secRgb[2], mixT);

        // Apply mineral vein / aggregate depth
        const vMix = clamp01(vein + (fbmFine - 0.5) * 0.22);
        r = lerp(r, grainRgb[0], vMix * (opt.materialType === 'stone' ? 0.55 : 0.4));
        g = lerp(g, grainRgb[1], vMix * (opt.materialType === 'stone' ? 0.55 : 0.4));
        b = lerp(b, grainRgb[2], vMix * (opt.materialType === 'stone' ? 0.55 : 0.4));

        // Tile grout
        r = lerp(r, groutRgb[0], groutFactor * 0.92);
        g = lerp(g, groutRgb[1], groutFactor * 0.92);
        b = lerp(b, groutRgb[2], groutFactor * 0.92);

        const idx = (y * size + x) * 4;
        albedoData[idx] = clampByte(r);
        albedoData[idx + 1] = clampByte(g);
        albedoData[idx + 2] = clampByte(b);
        albedoData[idx + 3] = 255;

        const h = (1 - groutFactor * 0.85) * (0.45 + cleft * 0.45 - vein * 0.15) + (tileSeed % 3) * 0.002;
        heightField[y * size + x] = clamp01(h);

        const roughVal = clamp01(opt.roughness + (fbmFine - 0.5) * 0.18 + groutFactor * 0.26);
        const rb = clampByte(roughVal * 255);
        roughData[idx] = rb;
        roughData[idx + 1] = rb;
        roughData[idx + 2] = rb;
        roughData[idx + 3] = 255;
      }
    }
  } else if (opt.pattern === 'herringbone') {
    // Exact mathematically seamless 45° interlocking herringbone parquet (k = 3, period = 6)
    const period = 6;
    const k = 3;
    for (let y = 0; y < size; y++) {
      const v = y / size;
      for (let x = 0; x < size; x++) {
        const u = x / size;
        // 45° rotated coordinates scaled so period 6 tiles seamlessly in [0,1]^2
        const gxRaw = (u + v) * period;
        const gyRaw = (u - v + 2) * period;
        const ix = Math.floor(gxRaw);
        const iy = Math.floor(gyRaw);
        const fx = gxRaw - ix;
        const fy = gyRaw - iy;

        const r = mod(ix + iy, period);
        const isHoriz = r < k;
        const pIdX = isHoriz ? mod(ix - r, period) : mod(ix, period);
        const pIdY = isHoriz ? mod(iy, period) : mod(iy - (r - k), period);

        // Local coordinates inside the 3x1 block: along in [0, 1], across in [0, 1]
        const along = isHoriz ? (r + fx) / k : (r - k + fy) / k;
        const across = isHoriz ? fy : fx;

        const pSeed = (seed + Math.imul(pIdX + 11, 73856093) + Math.imul(pIdY + 23, 19349663)) >>> 0;
        const tone = hash2D(pIdX, pIdY, seed + 5);
        const warmShift = (hash2D(pIdX, pIdY, seed + 17) - 0.5) * 0.14;

        // Micro-bevelled V-groove seams along all 4 sides of each block
        const bevelAlong = Math.min(along, 1 - along) * k;
        const bevelAcross = Math.min(across, 1 - across);
        const seamDist = Math.min(bevelAlong, bevelAcross);
        const seamW = 0.032;
        const seam = seamDist < seamW ? 1 - seamDist / seamW : 0;

        const wg = sampleWoodGrain(along, across, pSeed, opt.knotDensity);
        const mixBase = clamp01(tone * 0.72 + warmShift);

        let cr = lerp(baseRgb[0], secRgb[0], mixBase);
        let cg = lerp(baseRgb[1], secRgb[1], mixBase);
        let cb = lerp(baseRgb[2], secRgb[2], mixBase);

        // Subtle directional reflectance difference between alternating herringbone strips
        const stripLight = isHoriz ? 1.035 : 0.96;
        cr *= stripLight;
        cg *= stripLight;
        cb *= stripLight;

        // Blend wood grain rings & pores
        cr = lerp(cr, grainRgb[0], wg.grain * 0.48);
        cg = lerp(cg, grainRgb[1], wg.grain * 0.48);
        cb = lerp(cb, grainRgb[2], wg.grain * 0.48);

        // Apply crisp bevelled V-groove darkening
        cr = lerp(cr, groutRgb[0], seam * 0.85);
        cg = lerp(cg, groutRgb[1], seam * 0.85);
        cb = lerp(cb, groutRgb[2], seam * 0.85);

        const idx = (y * size + x) * 4;
        albedoData[idx] = clampByte(cr);
        albedoData[idx + 1] = clampByte(cg);
        albedoData[idx + 2] = clampByte(cb);
        albedoData[idx + 3] = 255;

        heightField[y * size + x] = clamp01(wg.height * (1 - seam * 0.72));

        const rVal = clamp01(opt.roughness + (wg.pore - 0.5) * 0.14 + seam * 0.24 + (isHoriz ? -0.02 : 0.02));
        const rb = clampByte(rVal * 255);
        roughData[idx] = rb;
        roughData[idx + 1] = rb;
        roughData[idx + 2] = rb;
        roughData[idx + 3] = 255;
      }
    }
  } else {
    // Classic staggered Block Wood Planks (10 rows x 2 long planks across seamless 2m tile)
    const rows = 10;
    const cols = 2;
    for (let y = 0; y < size; y++) {
      const v = y / size;
      const row = Math.floor(v * rows);
      const across = v * rows - row;
      const rowOffset = hash2D(row, 13, seed) * 0.78 + (row % 2) * 0.37;

      for (let x = 0; x < size; x++) {
        const u = x / size;
        const shiftedU = mod(u + rowOffset, 1);
        const col = Math.floor(shiftedU * cols);
        const along = shiftedU * cols - col;

        const pSeed = (seed + Math.imul(row + 7, 73856093) + Math.imul(col + 19, 19349663)) >>> 0;
        const tone = hash2D(col, row, seed + 11);
        const warmShift = (hash2D(col, row, seed + 29) - 0.5) * 0.14;

        // Crisp bevelled long seams & end joints
        const edgeLong = Math.min(across, 1 - across);
        const edgeEnd = Math.min(along, 1 - along) * 3.8;
        const seamDist = Math.min(edgeLong, edgeEnd);
        const seamW = 0.036;
        const seam = seamDist < seamW ? 1 - seamDist / seamW : 0;

        const wg = sampleWoodGrain(along * 1.4, across, pSeed, opt.knotDensity);
        const mixBase = clamp01(tone * 0.78 + warmShift);

        let cr = lerp(baseRgb[0], secRgb[0], mixBase);
        let cg = lerp(baseRgb[1], secRgb[1], mixBase);
        let cb = lerp(baseRgb[2], secRgb[2], mixBase);

        cr = lerp(cr, grainRgb[0], wg.grain * 0.5);
        cg = lerp(cg, grainRgb[1], wg.grain * 0.5);
        cb = lerp(cb, grainRgb[2], wg.grain * 0.5);

        cr = lerp(cr, groutRgb[0], seam * 0.88);
        cg = lerp(cg, groutRgb[1], seam * 0.88);
        cb = lerp(cb, groutRgb[2], seam * 0.88);

        const idx = (y * size + x) * 4;
        albedoData[idx] = clampByte(cr);
        albedoData[idx + 1] = clampByte(cg);
        albedoData[idx + 2] = clampByte(cb);
        albedoData[idx + 3] = 255;

        heightField[y * size + x] = clamp01(wg.height * (1 - seam * 0.76));

        const rVal = clamp01(opt.roughness + (wg.pore - 0.5) * 0.15 + seam * 0.25);
        const rb = clampByte(rVal * 255);
        roughData[idx] = rb;
        roughData[idx + 1] = rb;
        roughData[idx + 2] = rb;
        roughData[idx + 3] = 255;
      }
    }
  }

  const normalData = buildNormalFromHeight(heightField, size, opt.bumpStrength * 2.4);

  const makeTex = (data: Uint8Array, isColor: boolean): THREE.DataTexture => {
    const tex = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
    tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.generateMipmaps = true;
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.magFilter = THREE.LinearFilter;
    tex.anisotropy = Math.min(8, maxAnisotropy || 4);
    tex.needsUpdate = true;
    return tex;
  };

  const map = makeTex(albedoData, true);
  const normalMap = makeTex(normalData, false);
  const roughnessMap = makeTex(roughData, false);

  return {
    map,
    normalMap,
    roughnessMap,
    normalScale: opt.bumpStrength * 0.9,
    baseRoughness: opt.roughness,
    tileWorldMeters: opt.tileWorldMeters,
    dispose: () => {
      map.dispose();
      normalMap.dispose();
      roughnessMap.dispose();
    },
  };
}

export function getFlooringPbrTextures(
  opt: FlooringOption,
  maxAnisotropy: number
): FlooringPbrBundle {
  const existing = cache.get(opt.id);
  if (existing) {
    const pos = lruOrder.indexOf(opt.id);
    if (pos !== -1) lruOrder.splice(pos, 1);
    lruOrder.push(opt.id);
    return existing;
  }

  const created = generateFlooringBundle(opt, maxAnisotropy);
  cache.set(opt.id, created);
  lruOrder.push(opt.id);

  while (lruOrder.length > MAX_CACHE) {
    const oldest = lruOrder.shift();
    if (oldest) {
      cache.get(oldest)?.dispose();
      cache.delete(oldest);
    }
  }
  return created;
}

export function disposeFlooringTextureCache(): void {
  cache.forEach((entry) => entry.dispose());
  cache.clear();
  lruOrder.length = 0;
}
