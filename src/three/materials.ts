import * as THREE from 'three';
import {
  CABINET_MATERIALS,
  COUNTER_MATERIALS,
  HARDWARE_FINISHES,
  CabinetMaterialId,
  CounterMaterialId,
  HardwareFinishId,
} from '../data/catalog';
import { BacksplashStyle, RoomShellSpec } from '../data/blueprint';
import type { DoorSurfaceFinish } from '../data/doorProfiles';
import {
  resolveWorktopVisualSpec,
} from '../data/worktops';
import {
  disposeWorktopTextureCache,
  getWorktopPbrTextures,
} from './worktopTextures';
import { resolveHandleSpec } from '../data/handles';
import { resolveFlooringOption } from '../data/flooring';
import {
  disposeFlooringTextureCache,
  getFlooringPbrTextures,
} from './flooringTextures';

export type RoomSurfaceKey =
  | 'backWall'
  | 'floor'
  | 'leftWall'
  | 'rightWall'
  | 'ceiling';

export interface RoomSurfaceSpec {
  url: string;
  tiled?: boolean;
}

export type RoomSurfacesConfig = Partial<Record<RoomSurfaceKey, RoomSurfaceSpec>>;

interface SurfaceTextureEntry {
  url: string;
  texture: THREE.Texture | null;
  imgWidth: number;
  imgHeight: number;
}

export interface SceneMaterialBank {
  cabinetFront: THREE.MeshPhysicalMaterial;
  cabinetRecess: THREE.MeshPhysicalMaterial;
  cabinetShadowGap: THREE.MeshStandardMaterial;
  cabinetCarcass: THREE.MeshStandardMaterial;
  countertop: THREE.MeshPhysicalMaterial;
  hardware: THREE.MeshPhysicalMaterial;
  hardwareCollar: THREE.MeshPhysicalMaterial;
  hardwareGlass: THREE.MeshPhysicalMaterial;
  plinth: THREE.MeshStandardMaterial;
  applianceDark: THREE.MeshPhysicalMaterial;
  applianceSteel: THREE.MeshPhysicalMaterial;
  cooktopGlass: THREE.MeshPhysicalMaterial;
  castIron: THREE.MeshStandardMaterial;
  burnerCap: THREE.MeshStandardMaterial;
  ovenGlow: THREE.MeshStandardMaterial;
  sinkChrome: THREE.MeshPhysicalMaterial;
  sinkBasin: THREE.MeshPhysicalMaterial;
  glassFront: THREE.MeshPhysicalMaterial;
  ledStrip: THREE.MeshBasicMaterial;
  ledWash: THREE.MeshBasicMaterial;
  fabricUpholstery: THREE.MeshPhysicalMaterial;
  woodProp: THREE.MeshStandardMaterial;
  floor: THREE.MeshStandardMaterial;
  wall: THREE.MeshStandardMaterial;
  leftWall: THREE.MeshStandardMaterial;
  rightWall: THREE.MeshStandardMaterial;
  ceiling: THREE.MeshStandardMaterial;
  defaultFloorTex: THREE.CanvasTexture;
  woodFloorTex: THREE.CanvasTexture | null;
  woodBumpTex: THREE.CanvasTexture;
  tileBumpTex: THREE.CanvasTexture;
  flutedBumpTex: THREE.CanvasTexture;
  surfaceCache: Partial<Record<RoomSurfaceKey, SurfaceTextureEntry>>;
  backsplash: THREE.MeshPhysicalMaterial;
  contactShadow: THREE.MeshBasicMaterial;
  linenLight: THREE.MeshStandardMaterial;
  linenWarm: THREE.MeshStandardMaterial;
  windowFrame: THREE.MeshStandardMaterial;
  windowGlass: THREE.MeshPhysicalMaterial;
  mirrorGlass: THREE.MeshPhysicalMaterial;
  wineBottle: THREE.MeshStandardMaterial;
  foliageLeaf: THREE.MeshPhysicalMaterial;
  foliageLight: THREE.MeshPhysicalMaterial;
  terracottaPot: THREE.MeshStandardMaterial;
  pottingSoil: THREE.MeshStandardMaterial;
  ceramicWhite: THREE.MeshPhysicalMaterial;
  copperCookware: THREE.MeshPhysicalMaterial;
  garmentNavy: THREE.MeshPhysicalMaterial;
  garmentCream: THREE.MeshPhysicalMaterial;
  garmentSage: THREE.MeshPhysicalMaterial;
  garmentTerracotta: THREE.MeshPhysicalMaterial;
  leatherBag: THREE.MeshPhysicalMaterial;
  seatingSeat: THREE.MeshPhysicalMaterial;
  seatingFrame: THREE.MeshStandardMaterial;
  accentPot: THREE.MeshPhysicalMaterial;
  garmentAccents: THREE.MeshPhysicalMaterial[];
  dispose: () => void;
}

function getProceduralTexSize(): number {
  if (typeof window !== 'undefined' && window.innerWidth < 768) {
    return 256;
  }
  return 512;
}

function createWoodGrainTexture(
  baseHex: string,
  grainHex: string,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const size = getProceduralTexSize();
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  if (size !== 512) {
    ctx.scale(size / 512, size / 512);
  }

  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 512, 512);

  // Subtle plank and organic wood pore lines
  ctx.strokeStyle = grainHex;
  for (let i = 0; i < 240; i++) {
    const x = (i / 240) * 512;
    ctx.globalAlpha = 0.08 + (Math.sin(i * 1.7) * 0.5 + 0.5) * 0.16;
    ctx.lineWidth = 1 + (i % 3);
    ctx.beginPath();
    ctx.moveTo(x, 0);
    for (let y = 0; y <= 512; y += 32) {
      const wave = Math.sin(y * 0.018 + i * 0.35) * 7;
      ctx.lineTo(x + wave, y);
    }
    ctx.stroke();
  }

  // Soft cathedral grain ovals
  for (let k = 0; k < 5; k++) {
    const cx = 75 + k * 95;
    const cy = 110 + ((k * 137) % 300);
    for (let r = 1; r <= 5; r++) {
      ctx.globalAlpha = 0.06;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.ellipse(cx, cy, r * 6, r * 28, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.anisotropy = maxAnisotropy;
  return texture;
}

function createArchitecturalFloorTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = getProceduralTexSize();
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  if (size !== 512) {
    ctx.scale(size / 512, size / 512);
  }

  // Large-format 600x600mm warm Kenyan travertine limestone tile grid
  ctx.fillStyle = '#d6cfc2';
  ctx.fillRect(0, 0, 512, 512);

  const step = 128;
  for (let gx = 0; gx < 512; gx += step) {
    for (let gy = 0; gy < 512; gy += step) {
      const shade = 216 + ((gx + gy) % 3) * 3;
      ctx.fillStyle = `rgb(${shade}, ${shade - 6}, ${shade - 16})`;
      ctx.fillRect(gx + 2, gy + 2, step - 4, step - 4);
    }
  }

  // Fine warm grout lines
  ctx.strokeStyle = '#bfb7a8';
  ctx.lineWidth = 2;
  for (let p = 0; p <= 512; p += step) {
    ctx.beginPath();
    ctx.moveTo(p, 0);
    ctx.lineTo(p, 512);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, p);
    ctx.lineTo(512, p);
    ctx.stroke();
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(3.5, 3.5);
  texture.anisotropy = maxAnisotropy;
  return texture;
}

function createWoodFloorTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = getProceduralTexSize();
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  if (size !== 512) {
    ctx.scale(size / 512, size / 512);
  }

  ctx.fillStyle = '#c8aa86';
  ctx.fillRect(0, 0, 512, 512);

  const plankH = 64;
  for (let row = 0; row < 8; row++) {
    const y = row * plankH;
    const shift = (row % 2) * 128;
    const toneDelta = ((row * 37) % 18) - 9;
    ctx.fillStyle = `rgb(${202 + toneDelta}, ${170 + toneDelta}, ${134 + toneDelta})`;
    ctx.fillRect(0, y + 1, 512, plankH - 2);

    ctx.strokeStyle = 'rgba(110, 78, 48, 0.25)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(512, y);
    ctx.stroke();

    for (let x = shift; x < 512; x += 256) {
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x, y + plankH);
      ctx.stroke();
    }
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(3.5, 3.5);
  texture.anisotropy = maxAnisotropy;
  return texture;
}

function createBacksplashPatternTexture(
  style: Exclude<BacksplashStyle, 'matching-stone'>,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const size = getProceduralTexSize();
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  if (size !== 512) {
    ctx.scale(size / 512, size / 512);
  }

  if (style === 'fluted-wood') {
    ctx.fillStyle = '#8b6343';
    ctx.fillRect(0, 0, 512, 512);
    for (let x = 0; x < 512; x += 16) {
      ctx.fillStyle = '#a37855';
      ctx.fillRect(x + 2, 0, 10, 512);
      ctx.fillStyle = '#5e3f28';
      ctx.fillRect(x + 12, 0, 4, 512);
    }
  } else if (style === 'herringbone-tile') {
    ctx.fillStyle = '#ece9e2';
    ctx.fillRect(0, 0, 512, 512);
    ctx.strokeStyle = '#c5bfb5';
    ctx.lineWidth = 2;
    const step = 48;
    for (let y = -512; y < 1024; y += step) {
      for (let x = -512; x < 1024; x += step * 2) {
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + step, y + step);
        ctx.lineTo(x + step * 2, y);
        ctx.stroke();
      }
    }
  } else {
    // Classic ceramic subway tile grid
    ctx.fillStyle = '#f3f2ee';
    ctx.fillRect(0, 0, 512, 512);
    const tileH = 64;
    const tileW = 128;
    ctx.strokeStyle = '#d1ccc2';
    ctx.lineWidth = 2.5;
    for (let row = 0; row < 8; row++) {
      const y = row * tileH;
      const offset = (row % 2) * (tileW / 2);
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(512, y);
      ctx.stroke();
      for (let x = -offset; x <= 512; x += tileW) {
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x, y + tileH);
        ctx.stroke();
      }
    }
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(1.8, 1.8);
  texture.anisotropy = maxAnisotropy;
  return texture;
}

function createWoodBumpTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = getProceduralTexSize();
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  if (size !== 512) ctx.scale(size / 512, size / 512);

  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, 512, 512);
  ctx.strokeStyle = '#383838';
  for (let i = 0; i < 200; i++) {
    const x = (i / 200) * 512;
    ctx.globalAlpha = 0.25 + (i % 4) * 0.12;
    ctx.lineWidth = 1 + (i % 2);
    ctx.beginPath();
    ctx.moveTo(x, 0);
    for (let y = 0; y <= 512; y += 32) {
      ctx.lineTo(x + Math.sin(y * 0.02 + i * 0.4) * 6, y);
    }
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.NoColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createTileBumpTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = getProceduralTexSize();
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  if (size !== 512) ctx.scale(size / 512, size / 512);

  ctx.fillStyle = '#dcdcdc';
  ctx.fillRect(0, 0, 512, 512);
  const tileH = 64;
  const tileW = 128;
  ctx.strokeStyle = '#303030';
  ctx.lineWidth = 4;
  for (let row = 0; row < 8; row++) {
    const y = row * tileH;
    const offset = (row % 2) * (tileW / 2);
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(512, y);
    ctx.stroke();
    for (let x = -offset; x <= 512; x += tileW) {
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x, y + tileH);
      ctx.stroke();
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.NoColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 1.2);
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createFlutedBumpTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = getProceduralTexSize();
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  if (size !== 512) ctx.scale(size / 512, size / 512);

  for (let x = 0; x < 512; x += 16) {
    const grad = ctx.createLinearGradient(x, 0, x + 16, 0);
    grad.addColorStop(0, '#3a3a3a');
    grad.addColorStop(0.35, '#e8e8e8');
    grad.addColorStop(0.7, '#d8d8d8');
    grad.addColorStop(1, '#303030');
    ctx.fillStyle = grad;
    ctx.fillRect(x, 0, 16, 512);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.NoColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 1.2);
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createLedWashTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createLinearGradient(0, 0, 0, 128);
  grad.addColorStop(0, 'rgba(255, 224, 165, 0.36)');
  grad.addColorStop(0.35, 'rgba(255, 214, 145, 0.14)');
  grad.addColorStop(1, 'rgba(255, 210, 130, 0.0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 64, 128);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createContactShadowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createRadialGradient(128, 128, 18, 128, 128, 126);
  grad.addColorStop(0, 'rgba(38, 32, 24, 0.34)');
  grad.addColorStop(0.55, 'rgba(38, 32, 24, 0.14)');
  grad.addColorStop(1, 'rgba(38, 32, 24, 0.0)');

  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

export function createSceneMaterialBank(
  renderer: THREE.WebGLRenderer,
  isSoftwareGl: boolean
): SceneMaterialBank {
  const maxAniso = renderer.capabilities.getMaxAnisotropy();

  const texturesToDispose: THREE.Texture[] = [];

  const floorTex = createArchitecturalFloorTexture(maxAniso);
  const shadowTex = createContactShadowTexture();
  const woodBumpTex = createWoodBumpTexture(maxAniso);
  const tileBumpTex = createTileBumpTexture(maxAniso);
  const flutedBumpTex = createFlutedBumpTexture(maxAniso);
  const ledWashTex = createLedWashTexture();
  texturesToDispose.push(
    floorTex,
    shadowTex,
    woodBumpTex,
    tileBumpTex,
    flutedBumpTex,
    ledWashTex
  );

  const cabinetFront = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#F5F6F8'),
    roughness: 0.08,
    metalness: 0.04,
    clearcoat: 1.0,
    clearcoatRoughness: 0.06,
  });

  const cabinetRecess = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#DCE0E6'),
    roughness: 0.24,
    metalness: 0.03,
    clearcoat: 0.45,
    clearcoatRoughness: 0.2,
  });

  const cabinetShadowGap = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#8E9299'),
    roughness: 0.78,
    metalness: 0.05,
  });

  const cabinetCarcass = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#D5D8DF'),
    roughness: 0.55,
    metalness: 0.05,
  });

  const countertop = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#F2F3F5'),
    roughness: 0.12,
    metalness: 0.02,
    clearcoat: 0.95,
    clearcoatRoughness: 0.08,
  });

  const backsplash = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#F2F3F5'),
    roughness: 0.15,
    metalness: 0.02,
    clearcoat: 0.85,
  });

  const hardware = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#D4A853'),
    metalness: 0.92,
    roughness: 0.22,
    anisotropy: 0.7,
    envMapIntensity: 1.15,
  });

  const hardwareCollar = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#DCE0E6'),
    metalness: 0.95,
    roughness: 0.14,
    clearcoat: 0.25,
    clearcoatRoughness: 0.08,
    envMapIntensity: 1.25,
  });

  const hardwareGlass = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#E8F1F7'),
    metalness: 0.05,
    roughness: 0.04,
    transmission: isSoftwareGl ? 0 : 0.88,
    transparent: true,
    opacity: isSoftwareGl ? 0.55 : 0.95,
    ior: 1.54,
    thickness: 0.06,
    clearcoat: 1.0,
    clearcoatRoughness: 0.02,
    envMapIntensity: 1.4,
  });

  const plinth = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#23211F'),
    roughness: 0.6,
    metalness: 0.3,
  });

  const applianceDark = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#18191C'),
    roughness: 0.14,
    metalness: 0.35,
    clearcoat: 0.9,
  });

  const applianceSteel = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#B5BAC2'),
    roughness: 0.24,
    metalness: 0.9,
    anisotropy: 0.8,
  });

  const cooktopGlass = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#101215'),
    roughness: 0.06,
    metalness: 0.18,
    clearcoat: 1.0,
    clearcoatRoughness: 0.04,
  });

  const castIron = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#202226'),
    roughness: 0.78,
    metalness: 0.48,
  });

  const burnerCap = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#35373C'),
    roughness: 0.38,
    metalness: 0.75,
  });

  const ovenGlow = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#3B2A1E'),
    emissive: new THREE.Color('#FF9B42'),
    emissiveIntensity: 0.42,
    roughness: 0.4,
    metalness: 0.2,
  });

  const sinkChrome = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#DCE1E8'),
    roughness: 0.12,
    metalness: 0.96,
    clearcoat: 0.4,
  });

  const sinkBasin = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#8E959E'),
    roughness: 0.28,
    metalness: 0.88,
    anisotropy: 0.6,
  });

  const glassFront = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#C8D6E5'),
    roughness: 0.08,
    metalness: 0.05,
    transmission: isSoftwareGl ? 0 : 0.86,
    transparent: true,
    opacity: isSoftwareGl ? 0.35 : 1.0,
    ior: 1.52,
    thickness: 0.4,
    clearcoat: 1.0,
    depthWrite: false,
  });

  const ledStrip = new THREE.MeshBasicMaterial({
    color: new THREE.Color('#FFE4B5'),
  });

  const ledWash = new THREE.MeshBasicMaterial({
    map: ledWashTex,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    opacity: 0.7,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });

  const fabricUpholstery = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#EBE5D9'),
    roughness: 0.9,
    metalness: 0.0,
    sheen: 0.7,
    sheenRoughness: 0.65,
    sheenColor: new THREE.Color('#FFFFFF'),
  });

  const woodProp = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#9C6E44'),
    roughness: 0.58,
    metalness: 0.02,
    bumpMap: woodBumpTex,
    bumpScale: 0.003,
  });

  const floor = new THREE.MeshStandardMaterial({
    map: floorTex,
    roughness: 0.65,
    metalness: 0.04,
  });

  const wall = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#CFC8BC'),
    roughness: 0.88,
    metalness: 0.02,
    side: THREE.FrontSide,
  });

  const leftWall = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#CFC8BC'),
    roughness: 0.88,
    metalness: 0.02,
    side: THREE.FrontSide,
  });

  const rightWall = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#CFC8BC'),
    roughness: 0.88,
    metalness: 0.02,
    side: THREE.FrontSide,
  });

  const ceiling = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#EAE4DA'),
    roughness: 0.9,
    metalness: 0.0,
    side: THREE.FrontSide,
  });

  const surfaceCache: Partial<Record<RoomSurfaceKey, SurfaceTextureEntry>> = {};

  const contactShadow = new THREE.MeshBasicMaterial({
    map: shadowTex,
    transparent: true,
    depthWrite: false,
    opacity: 0.55,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });

  const linenLight = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#E5E1DA'),
    roughness: 0.88,
    metalness: 0.0,
  });

  const linenWarm = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#C7B299'),
    roughness: 0.85,
    metalness: 0.0,
  });

  const windowFrame = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#302E2B'),
    roughness: 0.45,
    metalness: 0.35,
  });

  const windowGlass = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#DCEBFA'),
    emissive: new THREE.Color('#EEF6FF'),
    emissiveIntensity: 0.42,
    roughness: 0.08,
    metalness: 0.05,
    transparent: true,
    opacity: 0.72,
    clearcoat: 1.0,
  });

  const mirrorGlass = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#DCE3EA'),
    roughness: 0.04,
    metalness: 0.92,
    clearcoat: 1.0,
    clearcoatRoughness: 0.03,
  });

  const wineBottle = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#274E31'),
    roughness: 0.25,
    metalness: 0.15,
  });

  const foliageLeaf = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#3D6B41'),
    roughness: 0.42,
    metalness: 0.0,
    clearcoat: 0.28,
    clearcoatRoughness: 0.35,
    side: THREE.DoubleSide,
  });

  const foliageLight = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#618E55'),
    roughness: 0.46,
    metalness: 0.0,
    clearcoat: 0.22,
    clearcoatRoughness: 0.4,
    side: THREE.DoubleSide,
  });

  const terracottaPot = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#BF744E'),
    roughness: 0.84,
    metalness: 0.02,
  });

  const pottingSoil = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#2D231B'),
    roughness: 0.96,
    metalness: 0.0,
  });

  const ceramicWhite = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#F3EFE6'),
    roughness: 0.16,
    metalness: 0.02,
    clearcoat: 0.85,
    clearcoatRoughness: 0.08,
  });

  const copperCookware = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#C67950'),
    roughness: 0.2,
    metalness: 0.92,
    anisotropy: 0.65,
  });

  const garmentNavy = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#2D3B4E'),
    roughness: 0.86,
    metalness: 0.0,
    sheen: 0.65,
    sheenRoughness: 0.65,
    sheenColor: new THREE.Color('#8BA0BD'),
  });

  const garmentCream = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#ECE6DB'),
    roughness: 0.84,
    metalness: 0.0,
    sheen: 0.55,
    sheenRoughness: 0.6,
    sheenColor: new THREE.Color('#FFFFFF'),
  });

  const garmentSage = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#5E7462'),
    roughness: 0.86,
    metalness: 0.0,
    sheen: 0.6,
    sheenRoughness: 0.65,
    sheenColor: new THREE.Color('#B5C9B8'),
  });

  const garmentTerracotta = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#A75F46'),
    roughness: 0.84,
    metalness: 0.0,
    sheen: 0.6,
    sheenRoughness: 0.65,
    sheenColor: new THREE.Color('#E3B09D'),
  });

  const leatherBag = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#5B3A29'),
    roughness: 0.45,
    metalness: 0.04,
    clearcoat: 0.25,
    clearcoatRoughness: 0.4,
  });

  const seatingSeat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#F4EFE6'),
    roughness: 0.86,
    metalness: 0.0,
    sheen: 0.72,
    sheenRoughness: 0.65,
    sheenColor: new THREE.Color('#FFFFFF'),
  });

  const seatingFrame = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#201E1C'),
    roughness: 0.42,
    metalness: 0.55,
  });

  const accentPot = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#B55239'),
    roughness: 0.28,
    metalness: 0.08,
    clearcoat: 0.78,
    clearcoatRoughness: 0.14,
  });

  const defaultGarmentHexes = [
    '#F5F1EA',
    '#2A2D34',
    '#9E8670',
    '#5B6757',
    '#D8CEC0',
    '#7E5A46',
  ];
  const garmentAccents = defaultGarmentHexes.map(
    (hex) =>
      new THREE.MeshPhysicalMaterial({
        color: new THREE.Color(hex),
        roughness: 0.85,
        metalness: 0.0,
        sheen: 0.58,
        sheenRoughness: 0.65,
        sheenColor: new THREE.Color('#EAE4DC'),
      })
  );

  const bank: SceneMaterialBank = {
    cabinetFront,
    cabinetRecess,
    cabinetShadowGap,
    cabinetCarcass,
    countertop,
    hardware,
    hardwareCollar,
    hardwareGlass,
    plinth,
    applianceDark,
    applianceSteel,
    cooktopGlass,
    castIron,
    burnerCap,
    ovenGlow,
    sinkChrome,
    sinkBasin,
    glassFront,
    ledStrip,
    ledWash,
    fabricUpholstery,
    woodProp,
    floor,
    wall,
    leftWall,
    rightWall,
    ceiling,
    defaultFloorTex: floorTex,
    woodFloorTex: null as THREE.CanvasTexture | null,
    woodBumpTex,
    tileBumpTex,
    flutedBumpTex,
    surfaceCache,
    backsplash,
    contactShadow,
    linenLight,
    linenWarm,
    windowFrame,
    windowGlass,
    mirrorGlass,
    wineBottle,
    foliageLeaf,
    foliageLight,
    terracottaPot,
    pottingSoil,
    ceramicWhite,
    copperCookware,
    garmentNavy,
    garmentCream,
    garmentSage,
    garmentTerracotta,
    leatherBag,
    seatingSeat,
    seatingFrame,
    accentPot,
    garmentAccents,
    dispose: () => {
      texturesToDispose.forEach((t) => t.dispose());
      bank.woodFloorTex?.dispose();
      (Object.keys(surfaceCache) as RoomSurfaceKey[]).forEach((k) => {
        surfaceCache[k]?.texture?.dispose();
      });
      if (backsplash.map && !backsplash.userData.usesSharedWorktopCache) {
        backsplash.map.dispose();
      }
      cabinetFront.map?.dispose();
      disposeWorktopTextureCache();
      disposeFlooringTextureCache();
      cabinetFront.dispose();
      cabinetRecess.dispose();
      cabinetShadowGap.dispose();
      cabinetCarcass.dispose();
      countertop.dispose();
      hardware.dispose();
      hardwareCollar.dispose();
      hardwareGlass.dispose();
      plinth.dispose();
      applianceDark.dispose();
      applianceSteel.dispose();
      cooktopGlass.dispose();
      castIron.dispose();
      burnerCap.dispose();
      ovenGlow.dispose();
      sinkChrome.dispose();
      sinkBasin.dispose();
      glassFront.dispose();
      ledStrip.dispose();
      ledWash.dispose();
      fabricUpholstery.dispose();
      woodProp.dispose();
      floor.dispose();
      wall.dispose();
      leftWall.dispose();
      rightWall.dispose();
      ceiling.dispose();
      backsplash.dispose();
      contactShadow.dispose();
      linenLight.dispose();
      linenWarm.dispose();
      windowFrame.dispose();
      windowGlass.dispose();
      mirrorGlass.dispose();
      wineBottle.dispose();
      foliageLeaf.dispose();
      foliageLight.dispose();
      terracottaPot.dispose();
      pottingSoil.dispose();
      ceramicWhite.dispose();
      copperCookware.dispose();
      garmentNavy.dispose();
      garmentCream.dispose();
      garmentSage.dispose();
      garmentTerracotta.dispose();
      leatherBag.dispose();
      seatingSeat.dispose();
      seatingFrame.dispose();
      accentPot.dispose();
      garmentAccents.forEach((m) => m.dispose());
    },
  };
  return bank;
}

export function applyDesignPackColors(
  bank: SceneMaterialBank,
  opts: {
    seatHex?: string;
    frameHex?: string;
    seatRoughness?: number;
    frameMetalness?: number;
    potColorHex?: string;
    garmentPalette?: string[];
  }
): void {
  if (opts.seatHex) {
    bank.seatingSeat.color.set(opts.seatHex);
    bank.seatingSeat.roughness = opts.seatRoughness ?? 0.85;
    bank.seatingSeat.needsUpdate = true;
  }
  if (opts.frameHex) {
    bank.seatingFrame.color.set(opts.frameHex);
    bank.seatingFrame.metalness = opts.frameMetalness ?? 0.55;
    bank.seatingFrame.needsUpdate = true;
  }
  if (opts.potColorHex) {
    bank.accentPot.color.set(opts.potColorHex);
    bank.accentPot.needsUpdate = true;
  }
  if (opts.garmentPalette && opts.garmentPalette.length > 0) {
    bank.garmentAccents.forEach((mat, idx) => {
      const hex = opts.garmentPalette![idx % opts.garmentPalette!.length];
      mat.color.set(hex);
      mat.needsUpdate = true;
    });
  }
}

export interface LiveMaterialCatalog {
  boards?: typeof CABINET_MATERIALS;
  stones?: typeof COUNTER_MATERIALS;
  hardware?: typeof HARDWARE_FINISHES;
}

export function applyMaterialSelections(
  bank: SceneMaterialBank,
  cabinetMatId: CabinetMaterialId,
  counterMatId: CounterMaterialId,
  hardwareId: HardwareFinishId,
  maxAnisotropy: number,
  catalog?: LiveMaterialCatalog,
  backsplashStyle: BacksplashStyle = 'matching-stone',
  doorSurfaceFinish: DoorSurfaceFinish = 'standard',
  onTextureReady?: () => void
): void {
  const boards =
    catalog?.boards && catalog.boards.length > 0 ? catalog.boards : CABINET_MATERIALS;
  const stones =
    catalog?.stones && catalog.stones.length > 0 ? catalog.stones : COUNTER_MATERIALS;
  const hardwareList =
    catalog?.hardware && catalog.hardware.length > 0
      ? catalog.hardware
      : HARDWARE_FINISHES;

  const cabSpec = boards.find((c) => c.id === cabinetMatId) || boards[0];
  const counterSpec = stones.find((c) => c.id === counterMatId) || stones[0];
  const hardSpec = hardwareList.find((h) => h.id === hardwareId) || hardwareList[0];

  const wantsWoodGrainBump =
    cabSpec.finishType === 'Textured Melamine' ||
    doorSurfaceFinish === 'hd' ||
    doorSurfaceFinish === 'timber';

  // Update Cabinet Front & Carcass
  if (bank.cabinetFront.map) {
    bank.cabinetFront.map.dispose();
    bank.cabinetFront.map = null;
  }

  if (cabSpec.finishType === 'Textured Melamine' || doorSurfaceFinish === 'timber') {
    const woodTex = createWoodGrainTexture(
      cabSpec.swatchHex,
      cabSpec.secondaryHex,
      maxAnisotropy
    );
    bank.cabinetFront.map = woodTex;
    bank.cabinetFront.bumpMap = bank.woodBumpTex;
    bank.cabinetFront.bumpScale = doorSurfaceFinish === 'timber' ? 0.0055 : 0.0045;
    bank.cabinetFront.color.set('#ffffff');
  } else if (wantsWoodGrainBump) {
    // HD embossed wood-pore grain while preserving exact swatch color
    bank.cabinetFront.bumpMap = bank.woodBumpTex;
    bank.cabinetFront.bumpScale = 0.005;
    bank.cabinetFront.color.set(cabSpec.swatchHex);
  } else {
    bank.cabinetFront.bumpMap = null;
    bank.cabinetFront.bumpScale = 0;
    bank.cabinetFront.color.set(cabSpec.swatchHex);
  }

  let effectiveRoughness = cabSpec.roughness;
  let effectiveClearcoat = cabSpec.clearcoat;
  let effectiveClearcoatRoughness = cabSpec.clearcoatRoughness;

  if (doorSurfaceFinish === 'ermine') {
    effectiveRoughness = 0.68;
    effectiveClearcoat = 0.08;
    effectiveClearcoatRoughness = 0.45;
  } else if (doorSurfaceFinish === 'hd') {
    effectiveRoughness = 0.52;
    effectiveClearcoat = 0.14;
    effectiveClearcoatRoughness = 0.38;
  } else if (doorSurfaceFinish === 'painted') {
    effectiveRoughness = 0.42;
    effectiveClearcoat = 0.2;
    effectiveClearcoatRoughness = 0.28;
  } else if (doorSurfaceFinish === 'pacrylic') {
    effectiveRoughness = 0.04;
    effectiveClearcoat = 1.0;
    effectiveClearcoatRoughness = 0.025;
  } else if (doorSurfaceFinish === 'timber') {
    effectiveRoughness = 0.56;
    effectiveClearcoat = 0.12;
    effectiveClearcoatRoughness = 0.4;
  } else if (doorSurfaceFinish === 'elements') {
    effectiveRoughness = 0.74;
    effectiveClearcoat = 0.04;
    effectiveClearcoatRoughness = 0.55;
  }

  bank.cabinetFront.userData.finishId = cabSpec.id;
  bank.cabinetFront.userData.swatchHex = cabSpec.swatchHex;
  bank.cabinetFront.userData.secondaryHex = cabSpec.secondaryHex;
  bank.cabinetFront.userData.isWoodGrain =
    cabSpec.finishType === 'Textured Melamine' || doorSurfaceFinish === 'timber';
  bank.cabinetFront.userData.doorSurfaceFinish = doorSurfaceFinish;
  bank.cabinetFront.roughness = effectiveRoughness;
  bank.cabinetFront.metalness = cabSpec.metalness;
  bank.cabinetFront.clearcoat = effectiveClearcoat;
  bank.cabinetFront.clearcoatRoughness = effectiveClearcoatRoughness;
  bank.cabinetFront.needsUpdate = true;

  // Derived depth-recess & shadow-kerf materials so Shaker frames, grooves,
  // Contour bevels, Country planks, and Georgian panels stay sharply legible on all colors
  const baseCabColor = new THREE.Color(cabSpec.swatchHex);
  const hsl = { h: 0, s: 0, l: 0 };
  baseCabColor.getHSL(hsl);
  const isVeryDarkCab = hsl.l < 0.24;

  const recessColor = baseCabColor.clone();
  if (isVeryDarkCab) {
    recessColor.lerp(new THREE.Color('#4d525c'), 0.28);
  } else {
    recessColor.lerp(new THREE.Color('#181614'), 0.18);
  }
  bank.cabinetRecess.color.copy(recessColor);
  bank.cabinetRecess.bumpMap = wantsWoodGrainBump ? bank.woodBumpTex : null;
  bank.cabinetRecess.bumpScale = wantsWoodGrainBump ? 0.004 : 0;
  bank.cabinetRecess.roughness = Math.min(0.92, effectiveRoughness + 0.18);
  bank.cabinetRecess.metalness = cabSpec.metalness;
  bank.cabinetRecess.clearcoat = Math.max(0.04, effectiveClearcoat * 0.35);
  bank.cabinetRecess.clearcoatRoughness = Math.min(0.9, effectiveClearcoatRoughness + 0.2);
  bank.cabinetRecess.needsUpdate = true;

  const shadowColor = baseCabColor.clone();
  if (isVeryDarkCab) {
    shadowColor.lerp(new THREE.Color('#07080a'), 0.78);
  } else {
    shadowColor.lerp(new THREE.Color('#1c1916'), 0.52);
  }
  bank.cabinetShadowGap.color.copy(shadowColor);
  bank.cabinetShadowGap.roughness = 0.85;
  bank.cabinetShadowGap.metalness = 0.04;
  bank.cabinetShadowGap.needsUpdate = true;

  bank.cabinetCarcass.userData.swatchHex = cabSpec.secondaryHex;
  bank.cabinetCarcass.color.set(cabSpec.secondaryHex);
  bank.cabinetCarcass.roughness = Math.min(0.85, cabSpec.roughness + 0.25);
  bank.cabinetCarcass.needsUpdate = true;

  // Update Countertop & Backsplash using seamless periodic multi-channel PBR maps
  if (bank.backsplash.map && !bank.backsplash.userData.usesSharedWorktopCache) {
    bank.backsplash.map.dispose();
  }

  const worktopVisual = resolveWorktopVisualSpec(counterSpec);
  const pbr = getWorktopPbrTextures(
    counterSpec,
    maxAnisotropy,
    typeof window !== 'undefined' && window.innerWidth < 768
  );

  bank.countertop.userData.finishId = counterSpec.id;
  bank.countertop.userData.swatchHex = counterSpec.swatchHex;
  bank.countertop.userData.veinHex = counterSpec.veinHex;
  bank.countertop.userData.stonePattern = worktopVisual.surfacePattern;
  bank.countertop.userData.backsplashStyle = backsplashStyle;
  bank.countertop.userData.usesSharedWorktopCache = true;
  bank.countertop.map = pbr.map;
  bank.countertop.normalMap = pbr.normalMap;
  bank.countertop.normalScale.set(pbr.normalScale, pbr.normalScale);
  bank.countertop.bumpMap = null;
  bank.countertop.bumpScale = 0;
  bank.countertop.roughnessMap = pbr.roughnessMap;
  bank.countertop.metalnessMap = pbr.metalnessMap;
  bank.countertop.color.set('#ffffff');
  bank.countertop.roughness = pbr.roughnessScalar;
  bank.countertop.metalness = pbr.metalnessScalar;
  bank.countertop.clearcoat = pbr.clearcoat;
  bank.countertop.clearcoatRoughness = pbr.clearcoatRoughness;
  bank.countertop.envMapIntensity = pbr.envMapIntensity;
  bank.countertop.needsUpdate = true;

  if (backsplashStyle === 'matching-stone') {
    bank.backsplash.userData.usesSharedWorktopCache = true;
    bank.backsplash.map = pbr.map;
    bank.backsplash.normalMap = pbr.normalMap;
    bank.backsplash.normalScale.set(pbr.normalScale * 0.85, pbr.normalScale * 0.85);
    bank.backsplash.bumpMap = null;
    bank.backsplash.bumpScale = 0;
    bank.backsplash.roughnessMap = pbr.roughnessMap;
    bank.backsplash.metalnessMap = pbr.metalnessMap;
    bank.backsplash.color.set('#ffffff');
    bank.backsplash.roughness = Math.min(1.0, pbr.roughnessScalar);
    bank.backsplash.metalness = pbr.metalnessScalar * 0.9;
    bank.backsplash.clearcoat = pbr.clearcoat * 0.85;
    bank.backsplash.clearcoatRoughness = Math.min(0.8, pbr.clearcoatRoughness + 0.06);
    bank.backsplash.envMapIntensity = pbr.envMapIntensity * 0.82;
  } else {
    bank.backsplash.userData.usesSharedWorktopCache = false;
    bank.backsplash.map = createBacksplashPatternTexture(backsplashStyle, maxAnisotropy);
    bank.backsplash.normalMap = null;
    bank.backsplash.roughnessMap = null;
    bank.backsplash.metalnessMap = null;
    bank.backsplash.bumpMap =
      backsplashStyle === 'fluted-wood' ? bank.flutedBumpTex : bank.tileBumpTex;
    bank.backsplash.bumpScale = backsplashStyle === 'fluted-wood' ? 0.009 : 0.005;
    bank.backsplash.color.set('#ffffff');
    bank.backsplash.metalness = 0.02;
    bank.backsplash.roughness = backsplashStyle === 'fluted-wood' ? 0.55 : 0.18;
    bank.backsplash.clearcoat = backsplashStyle === 'fluted-wood' ? 0.15 : 0.88;
    bank.backsplash.clearcoatRoughness = backsplashStyle === 'fluted-wood' ? 0.5 : 0.12;
    bank.backsplash.envMapIntensity = backsplashStyle === 'fluted-wood' ? 0.6 : 1.0;
  }
  bank.backsplash.needsUpdate = true;
  void onTextureReady;


  // Update Hardware (real-world PBR calibration across all 276 handles)
  const resolvedHw = resolveHandleSpec(hardwareId, hardwareList);
  bank.hardware.color.set(hardSpec.swatchHex || resolvedHw.swatchHex);
  bank.hardware.metalness = resolvedHw.isCeramic || resolvedHw.isWood ? resolvedHw.metalness : hardSpec.metalness;
  bank.hardware.roughness = resolvedHw.roughness;
  bank.hardware.clearcoat = resolvedHw.clearcoat;
  bank.hardware.clearcoatRoughness = resolvedHw.clearcoatRoughness;
  bank.hardware.envMapIntensity = resolvedHw.envMapIntensity;
  bank.hardware.anisotropy = resolvedHw.anisotropy;
  if (resolvedHw.isWood) {
    bank.hardware.bumpMap = bank.woodBumpTex;
    bank.hardware.bumpScale = 0.0022;
  } else {
    bank.hardware.bumpMap = null;
    bank.hardware.bumpScale = 0;
  }
  bank.hardware.needsUpdate = true;

  // Collar / mounting base for glass & ceramic knobs (falls back to matching hardware finish)
  const collarHex = resolvedHw.collarHex || hardSpec.swatchHex || resolvedHw.swatchHex;
  const collarIsBlackMatt =
    resolvedHw.collarHex?.toLowerCase() === '#1b1c1e';
  bank.hardwareCollar.color.set(collarHex);
  bank.hardwareCollar.metalness = collarIsBlackMatt
    ? 0.35
    : resolvedHw.collarHex
    ? 0.96
    : resolvedHw.metalness;
  bank.hardwareCollar.roughness = collarIsBlackMatt
    ? 0.62
    : resolvedHw.collarHex
    ? 0.1
    : resolvedHw.roughness;
  bank.hardwareCollar.clearcoat = collarIsBlackMatt ? 0.0 : 0.3;
  bank.hardwareCollar.envMapIntensity = collarIsBlackMatt ? 0.72 : 1.3;
  bank.hardwareCollar.needsUpdate = true;

  // Faceted crystal glass material for Cosmo/Darcey glass knobs
  bank.hardwareGlass.color.set(resolvedHw.isGlass ? resolvedHw.swatchHex : '#E8F1F7');
  bank.hardwareGlass.needsUpdate = true;
}

function updateTextureProjection(
  texture: THREE.Texture,
  imgWidth: number,
  imgHeight: number,
  planeAspect: number,
  tiled: boolean
): void {
  const safePlaneAspect = Math.max(0.2, planeAspect);
  const imgAspect = imgWidth / Math.max(1, imgHeight);

  if (tiled) {
    texture.wrapS = THREE.RepeatWrapping;
    texture.wrapT = THREE.RepeatWrapping;
    const rx = 2.5;
    const ry = Math.max(1, Number(((rx / safePlaneAspect) * imgAspect).toFixed(2)));
    texture.repeat.set(rx, ry);
    texture.offset.set(0, 0);
  } else {
    texture.wrapS = THREE.ClampToEdgeWrapping;
    texture.wrapT = THREE.ClampToEdgeWrapping;
    if (imgAspect > safePlaneAspect) {
      const scaleX = safePlaneAspect / imgAspect;
      texture.repeat.set(scaleX, 1);
      texture.offset.set((1 - scaleX) / 2, 0);
    } else {
      const scaleY = imgAspect / safePlaneAspect;
      texture.repeat.set(1, scaleY);
      texture.offset.set(0, (1 - scaleY) / 2);
    }
  }
  texture.needsUpdate = true;
}

function getMaterialForSurface(
  bank: SceneMaterialBank,
  key: RoomSurfaceKey
): THREE.MeshStandardMaterial {
  switch (key) {
    case 'floor':
      return bank.floor;
    case 'backWall':
      return bank.wall;
    case 'leftWall':
      return bank.leftWall;
    case 'rightWall':
      return bank.rightWall;
    case 'ceiling':
      return bank.ceiling;
  }
}

export function applyRoomSurfaceTextures(
  bank: SceneMaterialBank,
  surfaces: RoomSurfacesConfig | undefined,
  surfaceAspects: Record<RoomSurfaceKey, number>,
  maxAnisotropy: number,
  onTextureReady: () => void,
  roomShell?: RoomShellSpec | null
): void {
  const keys: RoomSurfaceKey[] = [
    'backWall',
    'floor',
    'leftWall',
    'rightWall',
    'ceiling',
  ];

  keys.forEach((key) => {
    const spec = surfaces?.[key];
    const mat = getMaterialForSurface(bank, key);
    const cached = bank.surfaceCache[key];

    if (!spec?.url) {
      // Revert back to architectural studio material (or detected RoomShell color)
      if (cached) {
        cached.texture?.dispose();
        delete bank.surfaceCache[key];
      }
      if (key === 'floor') {
        const activeFloorId = bank.floor.userData.activeFlooringId as string | undefined;
        if (activeFloorId) {
          const flW = Number(bank.floor.userData.floorW) || 5.6;
          const flD = Number(bank.floor.userData.floorD) || 4.0;
          applyFlooringSelection(bank, activeFloorId, maxAnisotropy, flW, flD);
          return;
        }
        const fStyle = roomShell?.floorStyle || 'tile';
        if (fStyle === 'wood' && !bank.woodFloorTex) {
          bank.woodFloorTex = createWoodFloorTexture(maxAnisotropy);
        }
        mat.map =
          fStyle === 'wood'
            ? bank.woodFloorTex
            : fStyle === 'polished-screed'
            ? null
            : bank.defaultFloorTex;
        mat.normalMap = null;
        mat.roughnessMap = null;
        mat.color.set(roomShell?.floorHex || '#ffffff');
        mat.emissive.set('#000000');
        mat.emissiveMap = null;
        mat.emissiveIntensity = 0;
        mat.roughness = fStyle === 'polished-screed' ? 0.35 : 0.65;
        mat.metalness = 0.04;
      } else if (key === 'ceiling') {
        mat.map = null;
        mat.emissive.set('#000000');
        mat.emissiveMap = null;
        mat.emissiveIntensity = 0;
        mat.color.set(roomShell?.ceilingHex || '#EAE4DA');
        mat.roughness = 0.9;
      } else {
        mat.map = null;
        mat.emissive.set('#000000');
        mat.emissiveMap = null;
        mat.emissiveIntensity = 0;
        mat.color.set(roomShell?.wallHex || '#CFC8BC');
        mat.roughness = 0.88;
      }
      mat.needsUpdate = true;
      return;
    }

    const aspect = surfaceAspects[key] ?? 1.5;
    const isTiled = Boolean(spec.tiled);

    // Cache hit with decoded texture: update projection immediately
    if (cached && cached.url === spec.url) {
      if (cached.texture) {
        updateTextureProjection(
          cached.texture,
          cached.imgWidth,
          cached.imgHeight,
          aspect,
          isTiled
        );
        mat.map = cached.texture;
        mat.color.set('#ffffff');
        if (key === 'ceiling') {
          mat.emissive.set('#ffffff');
          mat.emissiveMap = cached.texture;
          mat.emissiveIntensity = 0.38;
        } else {
          mat.emissive.set('#ffffff');
          mat.emissiveMap = cached.texture;
          mat.emissiveIntensity = 0.12;
        }
        mat.needsUpdate = true;
      }
      return;
    }

    // New image URL for this surface slot
    if (cached?.texture) {
      cached.texture.dispose();
    }
    const entry: SurfaceTextureEntry = {
      url: spec.url,
      texture: null,
      imgWidth: 1,
      imgHeight: 1,
    };
    bank.surfaceCache[key] = entry;

    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      // Guard against stale async completion if slot changed or was cleared
      if (bank.surfaceCache[key] !== entry) return;
      const tex = new THREE.Texture(img);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = maxAnisotropy;
      entry.texture = tex;
      entry.imgWidth = img.naturalWidth || 1;
      entry.imgHeight = img.naturalHeight || 1;

      updateTextureProjection(
        tex,
        entry.imgWidth,
        entry.imgHeight,
        surfaceAspects[key] ?? aspect,
        Boolean(surfaces?.[key]?.tiled)
      );

      mat.map = tex;
      mat.color.set('#ffffff');
      mat.roughness = key === 'floor' ? 0.55 : 0.85;
      // Subtle bounce emissive keeps interior photos crisp & readable at every angle
      mat.emissive.set('#ffffff');
      mat.emissiveMap = tex;
      mat.emissiveIntensity = key === 'ceiling' ? 0.38 : 0.12;
      mat.needsUpdate = true;
      onTextureReady();
    };
    img.src = spec.url;
  });
}

export function applyFlooringSelection(
  bank: SceneMaterialBank,
  flooringId: string | undefined,
  maxAnisotropy: number,
  floorWidthMeters = 5.6,
  floorDepthMeters = 4.0,
  fallbackShell?: RoomShellSpec | null
): void {
  const mat = bank.floor;
  mat.userData.floorW = floorWidthMeters;
  mat.userData.floorD = floorDepthMeters;

  const opt = resolveFlooringOption(flooringId);
  if (!opt) {
    delete mat.userData.activeFlooringId;
    const fStyle = fallbackShell?.floorStyle || 'tile';
    if (fStyle === 'wood' && !bank.woodFloorTex) {
      bank.woodFloorTex = createWoodFloorTexture(maxAnisotropy);
    }
    mat.map =
      fStyle === 'wood'
        ? bank.woodFloorTex
        : fStyle === 'polished-screed'
        ? null
        : bank.defaultFloorTex;
    mat.normalMap = null;
    mat.roughnessMap = null;
    mat.color.set(fallbackShell?.floorHex || '#ffffff');
    mat.roughness = fStyle === 'polished-screed' ? 0.35 : 0.65;
    mat.metalness = 0.04;
    mat.needsUpdate = true;
    return;
  }

  // If user explicitly uploaded a custom photo floor texture, keep it visible until cleared
  if (bank.surfaceCache.floor?.texture) {
    mat.userData.activeFlooringId = opt.id;
    return;
  }

  mat.userData.activeFlooringId = opt.id;
  const bundle = getFlooringPbrTextures(opt, maxAnisotropy);
  const rx = Math.max(1, floorWidthMeters / bundle.tileWorldMeters);
  const ry = Math.max(1, floorDepthMeters / bundle.tileWorldMeters);

  bundle.map.repeat.set(rx, ry);
  bundle.normalMap.repeat.set(rx, ry);
  bundle.roughnessMap.repeat.set(rx, ry);

  mat.map = bundle.map;
  mat.normalMap = bundle.normalMap;
  mat.normalScale.set(bundle.normalScale, bundle.normalScale);
  mat.roughnessMap = bundle.roughnessMap;
  mat.color.set('#ffffff');
  mat.emissive.set('#000000');
  mat.emissiveMap = null;
  mat.emissiveIntensity = 0;
  mat.roughness = 1.0; // Driven linearly by roughnessMap
  mat.metalness = opt.materialType === 'slate' ? 0.08 : 0.02;
  mat.needsUpdate = true;
}
