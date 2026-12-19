import * as THREE from 'three';
import type { CounterMaterialOption } from '../data/catalog';
import {
  resolveWorktopVisualSpec,
  type WorktopFinishSheen,
  type WorktopSurfacePattern,
} from '../data/worktops';

export interface WorktopPbrTextureSet {
  key: string;
  map: THREE.CanvasTexture;
  normalMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
  metalnessMap: THREE.CanvasTexture | null;
  tileMetersU: number;
  tileMetersV: number;
  normalScale: number;
  roughnessScalar: number;
  metalnessScalar: number;
  clearcoat: number;
  clearcoatRoughness: number;
  envMapIntensity: number;
  dispose: () => void;
}

interface WorktopProfile {
  /** Override base style generator when a real-world slab has a distinct mineral structure */
  mode?:
    | 'marble-hairline'
    | 'marble-veined'
    | 'marble-bold'
    | 'marble-river'
    | 'marble-breccia'
    | 'marble-cobalt'
    | 'onyx-crackle'
    | 'granite-fine'
    | 'granite-coarse'
    | 'granite-pearl'
    | 'sparkle'
    | 'terrazzo'
    | 'concrete'
    | 'slate-riven'
    | 'slate-bronze'
    | 'travertine'
    | 'wood-stave'
    | 'wood-plank'
    | 'solid-mineral';
  /** Secondary vein or mineral accent color */
  accentHex?: string;
  /** Tertiary warm/cool cloud color */
  cloudHex?: string;
  /** Controls vein contrast (0..1.5) */
  veinStrength?: number;
  /** Controls clouding/plume intensity (0..1.5) */
  cloudStrength?: number;
  /** Controls diagonal vein sharpness (higher = crisper edges) */
  veinSharpness?: number;
  /** Number of dominant hairline veins or chips */
  density?: number;
  /** Physical repeat dimensions in meters */
  tileMetersU?: number;
  tileMetersV?: number;
  /** Tangent-space normal intensity */
  normalStrength?: number;
  /** Stave count along V for butcher-block timber */
  staveCount?: number;
  /** Show subtle knots for rustic timber */
  hasKnots?: boolean;
  /** Sparkle fleck intensity for quartz/pearl */
  sparkleAmount?: number;
  /** Subtle sheen bump override */
  sheenOverride?: WorktopFinishSheen;
}

// Per-worktop visual calibration matched directly to the real-world reference swatches
const WORKTOP_PROFILES: Record<string, WorktopProfile> = {
  // Core defaults
  'white-quartz': {
    mode: 'marble-veined',
    cloudHex: '#E8EAEE',
    veinStrength: 0.48,
    cloudStrength: 0.25,
    veinSharpness: 3.4,
    tileMetersU: 1.5,
    tileMetersV: 1.5,
  },
  'nairobi-granite': {
    mode: 'granite-fine',
    accentHex: '#636A75',
    cloudHex: '#15171A',
    veinStrength: 0.85,
    tileMetersU: 0.75,
    tileMetersV: 0.75,
  },
  'carrara-marble': {
    mode: 'travertine',
    cloudHex: '#DFD7CC',
    veinStrength: 0.55,
    tileMetersU: 1.4,
    tileMetersV: 1.2,
  },

  // Porcelain & Sintered Slabs
  'marmo-bianco': {
    mode: 'marble-veined',
    cloudHex: '#ECECEE',
    accentHex: '#A8ADB4',
    veinStrength: 0.62,
    cloudStrength: 0.34,
    veinSharpness: 4.0,
    tileMetersU: 1.5,
    tileMetersV: 1.5,
  },
  'marmo-noir': {
    mode: 'marble-hairline',
    accentHex: '#D8CFC2', // crisp white-ivory intersecting veins
    cloudHex: '#C8A36D', // warm gold secondary fracture lines
    veinStrength: 1.0,
    density: 11,
    tileMetersU: 1.35,
    tileMetersV: 1.35,
  },
  'oxidized-slate': {
    mode: 'slate-riven',
    accentHex: '#9A6D4E', // warm iron-oxide rust patina
    cloudHex: '#57504A',
    veinStrength: 1.0,
    normalStrength: 1.6,
    tileMetersU: 1.35,
    tileMetersV: 1.35,
  },
  travertine: {
    mode: 'travertine',
    cloudHex: '#D1C4B4',
    accentHex: '#8E7D6B',
    veinStrength: 0.82,
    normalStrength: 1.15,
    tileMetersU: 1.3,
    tileMetersV: 1.1,
  },
  'tundra-grey': {
    mode: 'marble-breccia',
    cloudHex: '#CFCBD3',
    accentHex: '#F3F2F5', // delicate white fracture veins over lavender-grey stone
    veinStrength: 0.72,
    cloudStrength: 0.9,
    tileMetersU: 1.4,
    tileMetersV: 1.4,
  },

  // Classic & Modern Laminates
  beech: {
    mode: 'wood-plank',
    cloudHex: '#E0BA8B',
    accentHex: '#BD8D5B',
    veinStrength: 0.42,
    normalStrength: 0.6,
    tileMetersU: 1.5,
    tileMetersV: 1.0,
  },
  'black-stone': {
    mode: 'granite-fine',
    accentHex: '#6F7378',
    cloudHex: '#1F2124',
    veinStrength: 0.95,
    normalStrength: 0.95,
    tileMetersU: 0.65,
    tileMetersV: 0.65,
  },
  constellation: {
    mode: 'sparkle',
    accentHex: '#D2DCE8',
    cloudHex: '#0F1114',
    sparkleAmount: 0.55,
    tileMetersU: 0.75,
    tileMetersV: 0.75,
  },
  hailstone: {
    mode: 'granite-fine',
    accentHex: '#CBC2B2',
    cloudHex: '#EDE6DA',
    veinStrength: 0.42,
    normalStrength: 0.55,
    tileMetersU: 0.65,
    tileMetersV: 0.65,
  },
  'light-oak-effect': {
    mode: 'wood-plank',
    cloudHex: '#CFA878',
    accentHex: '#8C663C',
    veinStrength: 0.78,
    hasKnots: true,
    normalStrength: 0.85,
    tileMetersU: 1.6,
    tileMetersV: 1.0,
  },
  stone: {
    mode: 'granite-coarse',
    accentHex: '#E6E1DF',
    cloudHex: '#4E4748',
    veinStrength: 1.15,
    normalStrength: 1.0,
    tileMetersU: 0.55,
    tileMetersV: 0.55,
  },
  vermont: {
    mode: 'marble-breccia',
    cloudHex: '#F3F3F0',
    accentHex: '#7A7875',
    veinStrength: 1.0,
    cloudStrength: 0.95,
    tileMetersU: 1.2,
    tileMetersV: 1.2,
  },
  'walnut-effect': {
    mode: 'wood-stave',
    cloudHex: '#BD8C58',
    accentHex: '#593A1E',
    staveCount: 7,
    veinStrength: 0.9,
    normalStrength: 0.85,
    tileMetersU: 1.45,
    tileMetersV: 0.9,
  },
  white: {
    mode: 'solid-mineral',
    veinStrength: 0.14,
    normalStrength: 0.18,
  },

  // Luxury & Compact Laminates / Solid Surfaces
  'arden-black': { mode: 'solid-mineral', veinStrength: 0.22, normalStrength: 0.3 },
  'arden-white': { mode: 'solid-mineral', veinStrength: 0.2, normalStrength: 0.28 },
  black: { mode: 'solid-mineral', veinStrength: 0.16, normalStrength: 0.25 },
  'calacatta-cloud-gloss': {
    mode: 'marble-bold',
    cloudHex: '#BFC1C4',
    accentHex: '#6F7277',
    veinStrength: 1.05,
    cloudStrength: 1.15,
    veinSharpness: 2.3,
    tileMetersU: 1.5,
    tileMetersV: 1.5,
  },
  'calacatta-cloud-matt': {
    mode: 'marble-bold',
    cloudHex: '#C2C4C6',
    accentHex: '#73767A',
    veinStrength: 1.0,
    cloudStrength: 1.1,
    veinSharpness: 2.3,
    tileMetersU: 1.5,
    tileMetersV: 1.5,
  },
  'calacatta-gold': {
    mode: 'marble-bold',
    cloudHex: '#E5DCCD',
    accentHex: '#BDA078',
    veinStrength: 0.95,
    cloudStrength: 0.92,
    veinSharpness: 2.6,
    tileMetersU: 1.6,
    tileMetersV: 1.5,
  },
  'carrara-bianco-gloss': {
    mode: 'marble-veined',
    cloudHex: '#ECECEE',
    veinStrength: 0.38,
    cloudStrength: 0.28,
    veinSharpness: 2.8,
    tileMetersU: 1.5,
    tileMetersV: 1.5,
  },
  'carrara-bianco-matt': {
    mode: 'marble-veined',
    cloudHex: '#EAEAEB',
    veinStrength: 0.38,
    cloudStrength: 0.28,
    veinSharpness: 2.8,
    tileMetersU: 1.5,
    tileMetersV: 1.5,
  },
  'crystal-black': {
    mode: 'sparkle',
    accentHex: '#CFD7E0',
    cloudHex: '#121316',
    sparkleAmount: 0.95,
    tileMetersU: 0.72,
    tileMetersV: 0.72,
  },
  'crystal-grey': {
    mode: 'sparkle',
    accentHex: '#D8DBDF',
    cloudHex: '#434241',
    sparkleAmount: 0.75,
    tileMetersU: 0.68,
    tileMetersV: 0.68,
  },
  'crystal-white': {
    mode: 'sparkle',
    accentHex: '#5D5F66',
    cloudHex: '#F3F4F6',
    sparkleAmount: 0.85,
    tileMetersU: 0.68,
    tileMetersV: 0.68,
  },
  'dark-onyx': {
    mode: 'slate-riven',
    cloudHex: '#555552',
    accentHex: '#8E8E88',
    veinStrength: 0.72,
    normalStrength: 0.45,
    tileMetersU: 1.35,
    tileMetersV: 1.35,
  },
  'grey-oak': {
    mode: 'wood-plank',
    cloudHex: '#92897E',
    accentHex: '#474038',
    veinStrength: 0.88,
    hasKnots: true,
    normalStrength: 0.95,
    tileMetersU: 1.6,
    tileMetersV: 1.0,
  },
  'highland-oak': {
    mode: 'wood-plank',
    cloudHex: '#D4B48F',
    accentHex: '#63472C',
    veinStrength: 0.95,
    hasKnots: true,
    normalStrength: 1.0,
    tileMetersU: 1.6,
    tileMetersV: 1.0,
  },
  'industrial-concrete': {
    mode: 'concrete',
    cloudHex: '#A69E95',
    accentHex: '#635C55',
    veinStrength: 0.82,
    normalStrength: 1.1,
    tileMetersU: 1.3,
    tileMetersV: 1.3,
  },
  'italian-concrete': {
    mode: 'concrete',
    cloudHex: '#736B65',
    accentHex: '#3B3632',
    veinStrength: 0.9,
    normalStrength: 1.15,
    tileMetersU: 1.3,
    tileMetersV: 1.3,
  },
  'light-oak-block': {
    mode: 'wood-stave',
    cloudHex: '#C7A275',
    accentHex: '#815F38',
    staveCount: 8,
    veinStrength: 0.78,
    normalStrength: 0.78,
    tileMetersU: 1.4,
    tileMetersV: 0.9,
  },
  'light-onyx': {
    mode: 'onyx-crackle',
    cloudHex: '#D4CBC0',
    accentHex: '#B69963', // fine golden crackle veins
    veinStrength: 0.9,
    tileMetersU: 1.25,
    tileMetersV: 1.25,
  },
  'light-walnut-block': {
    mode: 'wood-stave',
    cloudHex: '#BC8C5C',
    accentHex: '#5C3B20',
    staveCount: 8,
    veinStrength: 0.92,
    normalStrength: 0.88,
    tileMetersU: 1.4,
    tileMetersV: 0.9,
  },
  'limed-oak': {
    mode: 'wood-plank',
    cloudHex: '#C4BDB4',
    accentHex: '#817970',
    veinStrength: 0.68,
    normalStrength: 0.82,
    tileMetersU: 1.6,
    tileMetersV: 1.0,
  },
  'luna-marble': {
    mode: 'marble-breccia',
    cloudHex: '#EBEBEC',
    accentHex: '#92949B',
    veinStrength: 0.92,
    cloudStrength: 0.88,
    tileMetersU: 1.3,
    tileMetersV: 1.3,
  },
  'midnight-pearl': {
    mode: 'granite-pearl',
    accentHex: '#B8C4D0',
    cloudHex: '#15181B',
    veinStrength: 1.15,
    sparkleAmount: 0.8,
    tileMetersU: 0.62,
    tileMetersV: 0.62,
  },
  'mid-onyx': {
    mode: 'onyx-crackle',
    cloudHex: '#918B7F',
    accentHex: '#A68E62',
    veinStrength: 0.88,
    tileMetersU: 1.25,
    tileMetersV: 1.25,
  },
  'nero-luna': {
    mode: 'concrete',
    cloudHex: '#59595C',
    accentHex: '#3A3A3D',
    veinStrength: 0.55,
    normalStrength: 0.72,
    tileMetersU: 1.25,
    tileMetersV: 1.25,
  },
  'nero-marble': {
    mode: 'marble-bold',
    cloudHex: '#3A3937',
    accentHex: '#D0CEC9',
    veinStrength: 1.1,
    cloudStrength: 1.05,
    veinSharpness: 4.5,
    tileMetersU: 1.45,
    tileMetersV: 1.45,
  },
  'nero-marquina': {
    mode: 'marble-hairline',
    accentHex: '#C5C6C9',
    cloudHex: '#6E6F73',
    veinStrength: 0.8,
    density: 9,
    tileMetersU: 1.35,
    tileMetersV: 1.35,
  },
  'oak-lodge': {
    mode: 'wood-plank',
    cloudHex: '#BD9E80',
    accentHex: '#6B533C',
    veinStrength: 0.75,
    normalStrength: 0.85,
    tileMetersU: 1.55,
    tileMetersV: 1.0,
  },
  'oxidized-bronze': {
    mode: 'slate-bronze',
    cloudHex: '#2B2920',
    accentHex: '#7A5B32',
    veinStrength: 0.95,
    normalStrength: 0.85,
    tileMetersU: 1.4,
    tileMetersV: 1.4,
  },
  purbeck: {
    mode: 'slate-riven',
    cloudHex: '#5C5651',
    accentHex: '#CFC3B2',
    veinStrength: 1.1,
    normalStrength: 1.75,
    tileMetersU: 1.25,
    tileMetersV: 1.25,
  },
  'sabbia-marble': {
    mode: 'marble-bold',
    cloudHex: '#E0D5C8',
    accentHex: '#B8744E', // terracotta-rust marble ribbons
    veinStrength: 1.0,
    cloudStrength: 0.9,
    veinSharpness: 3.1,
    tileMetersU: 1.45,
    tileMetersV: 1.45,
  },
  'saddle-oak': {
    mode: 'wood-plank',
    cloudHex: '#7B5E37',
    accentHex: '#3B2B17',
    veinStrength: 0.85,
    normalStrength: 0.9,
    tileMetersU: 1.6,
    tileMetersV: 1.0,
  },
  'santorini-oak': {
    mode: 'solid-mineral',
    cloudHex: '#EFECE8',
    veinStrength: 0.25,
    normalStrength: 0.35,
  },
  'serpentine-marble': {
    mode: 'marble-cobalt',
    cloudHex: '#9BA599', // pale celadon mist
    accentHex: '#B87C4B', // copper-amber veins over green serpentine
    veinStrength: 1.12,
    cloudStrength: 1.0,
    tileMetersU: 1.35,
    tileMetersV: 1.35,
  },
  'swiss-oak': {
    mode: 'wood-plank',
    cloudHex: '#59402B',
    accentHex: '#23170D',
    veinStrength: 0.9,
    normalStrength: 0.95,
    tileMetersU: 1.6,
    tileMetersV: 1.0,
  },
  'terrazzo-white': {
    mode: 'terrazzo',
    cloudHex: '#EAE7E2',
    accentHex: '#B5A898',
    density: 240,
    normalStrength: 0.72,
    tileMetersU: 0.9,
    tileMetersV: 0.9,
  },
  'travertine-classic': {
    mode: 'travertine',
    cloudHex: '#EFE8E1',
    accentHex: '#BFAEA0',
    veinStrength: 0.65,
    normalStrength: 1.0,
    tileMetersU: 1.3,
    tileMetersV: 1.1,
  },
  'travertine-moka': {
    mode: 'travertine',
    cloudHex: '#A79B90',
    accentHex: '#63584E',
    veinStrength: 0.85,
    normalStrength: 1.15,
    tileMetersU: 1.3,
    tileMetersV: 1.1,
  },
  'washed-concrete': {
    mode: 'concrete',
    cloudHex: '#A9A7A5',
    accentHex: '#666462',
    veinStrength: 0.88,
    normalStrength: 1.12,
    tileMetersU: 1.35,
    tileMetersV: 1.35,
  },

  // Engineered Quartz Slabs
  'arctic-starburst': {
    mode: 'sparkle',
    accentHex: '#7A7A78',
    cloudHex: '#EBE8E3',
    sparkleAmount: 0.72,
    tileMetersU: 0.72,
    tileMetersV: 0.72,
  },
  'aspen-ice': {
    mode: 'solid-mineral',
    cloudHex: '#ECE8E1',
    veinStrength: 0.18,
    normalStrength: 0.15,
  },
  'atlas-white': {
    mode: 'granite-coarse',
    accentHex: '#EFECE7',
    cloudHex: '#5F5D59',
    veinStrength: 1.15,
    normalStrength: 0.42,
    tileMetersU: 0.78,
    tileMetersV: 0.78,
  },
  bellagio: {
    mode: 'marble-river',
    cloudHex: '#F7F3EE',
    accentHex: '#696663',
    veinStrength: 1.05,
    veinSharpness: 4.5,
    tileMetersU: 1.65,
    tileMetersV: 1.5,
  },
  'calacatta-goldlight': {
    mode: 'marble-river',
    cloudHex: '#FAF9F8',
    accentHex: '#C8A878',
    veinStrength: 0.72,
    veinSharpness: 3.6,
    tileMetersU: 1.65,
    tileMetersV: 1.5,
  },
  capri: {
    mode: 'marble-veined',
    cloudHex: '#E7E5E1',
    veinStrength: 0.44,
    cloudStrength: 0.25,
    veinSharpness: 3.8,
    tileMetersU: 1.55,
    tileMetersV: 1.55,
  },
  'cement-lux': {
    mode: 'concrete',
    cloudHex: '#D0CABF',
    accentHex: '#8E887D',
    veinStrength: 0.56,
    normalStrength: 0.65,
    tileMetersU: 1.35,
    tileMetersV: 1.35,
  },
  'cement-noir': {
    mode: 'concrete',
    cloudHex: '#6E6D67',
    accentHex: '#353530',
    veinStrength: 0.68,
    normalStrength: 0.72,
    tileMetersU: 1.35,
    tileMetersV: 1.35,
  },
  enzo: {
    mode: 'marble-veined',
    cloudHex: '#E1E2E3',
    veinStrength: 0.55,
    cloudStrength: 0.45,
    veinSharpness: 2.8,
    tileMetersU: 1.6,
    tileMetersV: 1.5,
  },
  'falcon-ice': {
    mode: 'solid-mineral',
    cloudHex: '#B6B3AE',
    veinStrength: 0.2,
    normalStrength: 0.16,
  },
  'graphite-ice': {
    mode: 'solid-mineral',
    cloudHex: '#4E4B43',
    veinStrength: 0.24,
    normalStrength: 0.18,
  },
  'highland-white': {
    mode: 'granite-coarse',
    accentHex: '#E7DFCE',
    cloudHex: '#474540',
    veinStrength: 1.2,
    normalStrength: 0.45,
    tileMetersU: 0.72,
    tileMetersV: 0.72,
  },
  'iron-starburst': {
    mode: 'sparkle',
    accentHex: '#D0D3D8',
    cloudHex: '#3B3A39',
    sparkleAmount: 0.85,
    tileMetersU: 0.72,
    tileMetersV: 0.72,
  },
  'midnight-starburst': {
    mode: 'sparkle',
    accentHex: '#BFC6CE',
    cloudHex: '#0F0F10',
    sparkleAmount: 0.92,
    tileMetersU: 0.7,
    tileMetersV: 0.7,
  },
  'scorpio-blue': {
    mode: 'marble-cobalt',
    cloudHex: '#E2E9F2',
    accentHex: '#2543A8', // vivid sapphire-cobalt mineral veins
    veinStrength: 1.2,
    cloudStrength: 0.95,
    tileMetersU: 1.35,
    tileMetersV: 1.35,
  },
  'scorpio-green': {
    mode: 'marble-cobalt',
    cloudHex: '#E1E7E4',
    accentHex: '#1F4B38', // deep emerald-forest veins
    veinStrength: 1.15,
    cloudStrength: 0.92,
    tileMetersU: 1.35,
    tileMetersV: 1.35,
  },
  statuario: {
    mode: 'marble-veined',
    cloudHex: '#EEEDE8',
    veinStrength: 0.4,
    cloudStrength: 0.22,
    veinSharpness: 4.0,
    tileMetersU: 1.6,
    tileMetersV: 1.5,
  },
  taurus: {
    mode: 'marble-hairline',
    accentHex: '#6F6D6B',
    cloudHex: '#504E4C',
    veinStrength: 0.48,
    density: 6,
    tileMetersU: 1.4,
    tileMetersV: 1.4,
  },
  timberwolf: {
    mode: 'concrete',
    cloudHex: '#C9C2B3',
    accentHex: '#82796B',
    veinStrength: 0.72,
    normalStrength: 0.48,
    tileMetersU: 1.25,
    tileMetersV: 1.25,
  },
  titan: {
    mode: 'marble-hairline',
    accentHex: '#D8CFC2',
    cloudHex: '#A07C4A',
    veinStrength: 0.92,
    density: 12,
    tileMetersU: 1.3,
    tileMetersV: 1.3,
  },
  treviso: {
    mode: 'marble-veined',
    cloudHex: '#EFECE4',
    veinStrength: 0.62,
    cloudStrength: 0.35,
    veinSharpness: 3.8,
    tileMetersU: 1.6,
    tileMetersV: 1.5,
  },
  'ultra-white': {
    mode: 'solid-mineral',
    cloudHex: '#EFEDE8',
    veinStrength: 0.14,
    normalStrength: 0.12,
  },
  valenza: {
    mode: 'marble-river',
    cloudHex: '#E8E5DD',
    accentHex: '#B6A888', // subtle warm halo around wide pewter veins
    veinStrength: 1.05,
    veinSharpness: 2.0,
    tileMetersU: 1.6,
    tileMetersV: 1.5,
  },

  // Solid Timber Worktops
  'african-teak': {
    mode: 'wood-stave',
    cloudHex: '#9E6E2E',
    accentHex: '#472B0C',
    staveCount: 8,
    veinStrength: 0.95,
    normalStrength: 0.85,
    tileMetersU: 1.45,
    tileMetersV: 0.9,
  },
  oak: {
    mode: 'wood-plank',
    cloudHex: '#D2B696',
    accentHex: '#8C6E50',
    veinStrength: 0.64,
    normalStrength: 0.78,
    tileMetersU: 1.6,
    tileMetersV: 1.0,
  },
  walnut: {
    mode: 'wood-stave',
    cloudHex: '#99643B',
    accentHex: '#331D0E',
    staveCount: 9,
    veinStrength: 1.02,
    normalStrength: 0.88,
    tileMetersU: 1.45,
    tileMetersV: 0.9,
  },
};

// Bounded LRU cache so switching back and forth between finishes is instant
const MAX_CACHED_SETS = 8;
const pbrCache = new Map<string, WorktopPbrTextureSet>();

export function disposeWorktopTextureCache(): void {
  pbrCache.forEach((set) => set.dispose());
  pbrCache.clear();
}

function hashString(str: string): number {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h;
}

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function clamp01(v: number): number {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

function clampByte(v: number): number {
  return v < 0 ? 0 : v > 255 ? 255 : Math.round(v);
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp01((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
}

interface RGB {
  r: number;
  g: number;
  b: number;
}

function hexToRgb(hex: string): RGB {
  const clean = hex.replace('#', '');
  const n = parseInt(clean.length === 3 ? clean.replace(/(.)/g, '$1$1') : clean, 16);
  if (Number.isNaN(n)) return { r: 220, g: 220, b: 220 };
  return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
}

function mixRgb(a: RGB, b: RGB, t: number): RGB {
  const c = clamp01(t);
  return {
    r: a.r + (b.r - a.r) * c,
    g: a.g + (b.g - a.g) * c,
    b: a.b + (b.b - a.b) * c,
  };
}

/**
 * Fast torus-seamless (perfectly tileable!) 2D value noise field.
 * Pre-generates a power-of-2 grid lattice so sampling is pure array lookups with zero seams.
 */
class PeriodicNoise2D {
  private readonly grid: Float32Array;
  private readonly size: number;
  private readonly mask: number;

  constructor(seed: number, size = 256) {
    this.size = size;
    this.mask = size - 1;
    this.grid = new Float32Array(size * size);
    const rng = mulberry32(seed);
    for (let i = 0; i < this.grid.length; i++) {
      this.grid[i] = rng();
    }
  }

  sample(x: number, y: number, period: number): number {
    // Map normalized [0,1) coordinates into integer lattice period wrapped seamlessly
    const sx = ((x % 1) + 1) % 1;
    const sy = ((y % 1) + 1) % 1;
    const fx = sx * period;
    const fy = sy * period;
    const ix = Math.floor(fx);
    const iy = Math.floor(fy);
    const tx = fx - ix;
    const ty = fy - iy;
    const ux = tx * tx * (3 - 2 * tx);
    const uy = ty * ty * (3 - 2 * ty);

    const p = period;
    const x0 = ix % p;
    const x1 = (x0 + 1) % p;
    const y0 = iy % p;
    const y1 = (y0 + 1) % p;

    const m = this.mask;
    const g = this.grid;
    const s = this.size;
    const v00 = g[(y0 & m) * s + (x0 & m)];
    const v10 = g[(y0 & m) * s + (x1 & m)];
    const v01 = g[(y1 & m) * s + (x0 & m)];
    const v11 = g[(y1 & m) * s + (x1 & m)];

    const a = v00 + (v10 - v00) * ux;
    const b = v01 + (v11 - v01) * ux;
    return a + (b - a) * uy;
  }

  fbm(x: number, y: number, basePeriod: number, octaves = 5): number {
    let sum = 0;
    let amp = 0.5;
    let norm = 0;
    let period = basePeriod;
    for (let o = 0; o < octaves; o++) {
      sum += amp * this.sample(x, y, period);
      norm += amp;
      amp *= 0.5;
      period *= 2;
    }
    return sum / norm;
  }

  ridgedFbm(x: number, y: number, basePeriod: number, octaves = 5): number {
    let sum = 0;
    let amp = 0.52;
    let norm = 0;
    let period = basePeriod;
    for (let o = 0; o < octaves; o++) {
      const n = this.sample(x, y, period) * 2 - 1;
      const ridge = 1 - Math.abs(n);
      sum += amp * ridge * ridge;
      norm += amp;
      amp *= 0.5;
      period *= 2;
    }
    return sum / norm;
  }
}

/**
 * Periodic Worley (Voronoi) edge distance for natural crackle onyx & breccia veins.
 */
class PeriodicWorley2D {
  private readonly ptsX: Float32Array;
  private readonly ptsY: Float32Array;
  private readonly cells: number;

  constructor(seed: number, cells: number) {
    this.cells = cells;
    this.ptsX = new Float32Array(cells * cells);
    this.ptsY = new Float32Array(cells * cells);
    const rng = mulberry32(seed);
    for (let i = 0; i < cells * cells; i++) {
      this.ptsX[i] = 0.14 + rng() * 0.72;
      this.ptsY[i] = 0.14 + rng() * 0.72;
    }
  }

  /** Returns (f2 - f1), small near cell boundaries (crackle veins) */
  edgeDistance(x: number, y: number): number {
    const c = this.cells;
    const gx = (((x % 1) + 1) % 1) * c;
    const gy = (((y % 1) + 1) % 1) * c;
    const ix = Math.floor(gx);
    const iy = Math.floor(gy);
    let f1 = 10;
    let f2 = 10;
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        const nx = (ix + dx + c) % c;
        const ny = (iy + dy + c) % c;
        const idx = ny * c + nx;
        const px = ix + dx + this.ptsX[idx] - gx;
        const py = iy + dy + this.ptsY[idx] - gy;
        const d = Math.sqrt(px * px + py * py);
        if (d < f1) {
          f2 = f1;
          f1 = d;
        } else if (d < f2) {
          f2 = d;
        }
      }
    }
    return f2 - f1;
  }
}

function resolveMode(
  id: string,
  surfacePattern: WorktopSurfacePattern,
  profile: WorktopProfile
): NonNullable<WorktopProfile['mode']> {
  if (profile.mode) return profile.mode;
  switch (surfacePattern) {
    case 'marble-bold':
      return 'marble-bold';
    case 'veined':
      return 'marble-veined';
    case 'onyx':
      return 'onyx-crackle';
    case 'granite':
      return 'granite-fine';
    case 'sparkle':
      return 'sparkle';
    case 'terrazzo':
      return 'terrazzo';
    case 'concrete':
      return 'concrete';
    case 'slate':
      return id.includes('bronze') ? 'slate-bronze' : 'slate-riven';
    case 'travertine':
      return 'travertine';
    case 'wood-stave':
      return 'wood-stave';
    case 'wood-plank':
      return 'wood-plank';
    case 'solid':
    default:
      return 'solid-mineral';
  }
}

function buildNormalCanvasFromHeight(
  height: Float32Array,
  size: number,
  strength: number
): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const img = ctx.createImageData(size, size);
  const out = img.data;
  const mask = size - 1;

  for (let y = 0; y < size; y++) {
    const ym = ((y - 1) & mask) * size;
    const yc = y * size;
    const yp = ((y + 1) & mask) * size;
    for (let x = 0; x < size; x++) {
      const xm = (x - 1) & mask;
      const xp = (x + 1) & mask;

      // Seamless Sobel filter across torus edges
      const tl = height[ym + xm];
      const t = height[ym + x];
      const tr = height[ym + xp];
      const l = height[yc + xm];
      const r = height[yc + xp];
      const bl = height[yp + xm];
      const b = height[yp + x];
      const br = height[yp + xp];

      const dX = (tr + 2 * r + br - (tl + 2 * l + bl)) * strength;
      const dY = (bl + 2 * b + br - (tl + 2 * t + tr)) * strength;
      const nx = -dX;
      const ny = dY; // OpenGL Y+ up convention
      const nz = 1.0;
      const invLen = 1 / Math.sqrt(nx * nx + ny * ny + nz * nz);

      const idx = (yc + x) * 4;
      out[idx] = clampByte((nx * invLen * 0.5 + 0.5) * 255);
      out[idx + 1] = clampByte((ny * invLen * 0.5 + 0.5) * 255);
      out[idx + 2] = clampByte((nz * invLen * 0.5 + 0.5) * 255);
      out[idx + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  return canvas;
}

function finalizeTexture(
  canvas: HTMLCanvasElement,
  isColor: boolean,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = Math.min(8, Math.max(1, maxAnisotropy));
  tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.needsUpdate = true;
  return tex;
}

function generateTerrazzoPixels(
  size: number,
  baseRgb: RGB,
  veinRgb: RGB,
  cloudRgb: RGB,
  accentRgb: RGB,
  density: number,
  baseRough: number,
  seed: number,
  colorData: Uint8ClampedArray,
  roughData: Uint8ClampedArray,
  height: Float32Array
): void {
  const noiseA = new PeriodicNoise2D(seed + 3);
  // 1. Matte mineral cementitious matrix
  for (let y = 0; y < size; y++) {
    const v = y / size;
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const idx = y * size + x;
      const p = idx * 4;
      const grain = noiseA.fbm(u, v, 8, 4);
      const fine = noiseA.sample(u, v, 64);
      const col = mixRgb(baseRgb, cloudRgb, (grain - 0.5) * 0.55 + (fine - 0.5) * 0.25);
      colorData[p] = clampByte(col.r);
      colorData[p + 1] = clampByte(col.g);
      colorData[p + 2] = clampByte(col.b);
      colorData[p + 3] = 255;

      const rv = clamp01(baseRough + 0.08 + (fine - 0.5) * 0.14);
      const rb = clampByte(rv * 255);
      roughData[p] = rb;
      roughData[p + 1] = rb;
      roughData[p + 2] = rb;
      roughData[p + 3] = 255;
      height[idx] = 0.45 + (fine - 0.5) * 0.18;
    }
  }

  // 2. Render crisp polygonal marble chips on an offscreen canvas with toroidal wrapping
  const chipCanvas = document.createElement('canvas');
  chipCanvas.width = size;
  chipCanvas.height = size;
  const ctx = chipCanvas.getContext('2d')!;
  const chipImg = ctx.createImageData(size, size);
  chipImg.data.set(colorData);
  ctx.putImageData(chipImg, 0, 0);

  const maskCanvas = document.createElement('canvas');
  maskCanvas.width = size;
  maskCanvas.height = size;
  const mctx = maskCanvas.getContext('2d')!;
  mctx.fillStyle = '#000';
  mctx.fillRect(0, 0, size, size);

  const rng = mulberry32(seed + 911);
  const darkChip = mixRgb(veinRgb, { r: 35, g: 35, b: 36 }, 0.45);
  const palette = [
    `rgb(${clampByte(darkChip.r)},${clampByte(darkChip.g)},${clampByte(darkChip.b)})`,
    `rgb(${clampByte(veinRgb.r)},${clampByte(veinRgb.g)},${clampByte(veinRgb.b)})`,
    `rgb(${clampByte(accentRgb.r)},${clampByte(accentRgb.g)},${clampByte(accentRgb.b)})`,
    `rgb(${clampByte(cloudRgb.r)},${clampByte(cloudRgb.g)},${clampByte(cloudRgb.b)})`,
  ];
  const scale = size / 512;

  for (let i = 0; i < density; i++) {
    const cx = rng() * size;
    const cy = rng() * size;
    const baseR = (2.2 + Math.pow(rng(), 1.8) * 10.5) * scale;
    const sides = 4 + Math.floor(rng() * 3);
    const angle0 = rng() * Math.PI * 2;
    const colIdx = rng() < 0.28 ? 0 : rng() < 0.58 ? 1 : rng() < 0.82 ? 2 : 3;
    const pts: [number, number][] = [];
    for (let s = 0; s < sides; s++) {
      const ang = angle0 + (s / sides) * Math.PI * 2 + (rng() - 0.5) * 0.45;
      const rad = baseR * (0.55 + rng() * 0.65);
      pts.push([Math.cos(ang) * rad, Math.sin(ang) * rad]);
    }

    // Wrap across all 9 torus offsets so chips never clip at tile seams
    ctx.fillStyle = palette[colIdx];
    mctx.fillStyle = '#fff';
    for (let oy = -1; oy <= 1; oy++) {
      for (let ox = -1; ox <= 1; ox++) {
        const px = cx + ox * size;
        const py = cy + oy * size;
        if (px < -24 * scale || px > size + 24 * scale || py < -24 * scale || py > size + 24 * scale) {
          continue;
        }
        ctx.beginPath();
        mctx.beginPath();
        pts.forEach(([dx, dy], idx) => {
          if (idx === 0) {
            ctx.moveTo(px + dx, py + dy);
            mctx.moveTo(px + dx, py + dy);
          } else {
            ctx.lineTo(px + dx, py + dy);
            mctx.lineTo(px + dx, py + dy);
          }
        });
        ctx.closePath();
        ctx.fill();
        mctx.closePath();
        mctx.fill();
      }
    }
  }

  const finalColor = ctx.getImageData(0, 0, size, size).data;
  const finalMask = mctx.getImageData(0, 0, size, size).data;
  for (let i = 0; i < size * size; i++) {
    const p = i * 4;
    const isChip = finalMask[p] / 255;
    colorData[p] = finalColor[p];
    colorData[p + 1] = finalColor[p + 1];
    colorData[p + 2] = finalColor[p + 2];
    if (isChip > 0.1) {
      height[i] = lerp(height[i], 0.66, isChip);
      const chipRough = clampByte(lerp(roughData[p] / 255, Math.max(0.16, baseRough - 0.18), isChip) * 255);
      roughData[p] = chipRough;
      roughData[p + 1] = chipRough;
      roughData[p + 2] = chipRough;
    }
  }
}

export function getWorktopPbrTextures(
  stone: CounterMaterialOption,
  maxAnisotropy: number,
  isLowPower: boolean
): WorktopPbrTextureSet {
  const visual = resolveWorktopVisualSpec(stone);
  const size = isLowPower ? 256 : 512;
  const cacheKey = `${stone.id}|${stone.swatchHex}|${stone.veinHex}|${stone.roughness.toFixed(2)}|${stone.clearcoat.toFixed(2)}|${visual.surfacePattern}|${size}`;

  const existing = pbrCache.get(cacheKey);
  if (existing) {
    // Refresh LRU position
    pbrCache.delete(cacheKey);
    pbrCache.set(cacheKey, existing);
    return existing;
  }

  const profile = WORKTOP_PROFILES[stone.id] ?? {};
  const mode = resolveMode(stone.id, visual.surfacePattern, profile);
  const seed = hashString(stone.id + '|' + stone.swatchHex);

  const baseRgb = hexToRgb(stone.swatchHex);
  const veinRgb = hexToRgb(stone.veinHex);
  const cloudRgb = hexToRgb(profile.cloudHex ?? stone.swatchHex);
  const accentRgb = hexToRgb(profile.accentHex ?? stone.veinHex);

  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = size;
  colorCanvas.height = size;
  const cCtx = colorCanvas.getContext('2d')!;
  const colorImg = cCtx.createImageData(size, size);
  const colorData = colorImg.data;

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = size;
  roughCanvas.height = size;
  const rCtx = roughCanvas.getContext('2d')!;
  const roughImg = rCtx.createImageData(size, size);
  const roughData = roughImg.data;

  const usesMetalMap =
    mode === 'sparkle' || mode === 'granite-pearl' || mode === 'slate-bronze' || mode === 'slate-riven';
  let metalCanvas: HTMLCanvasElement | null = null;
  let metalCtx: CanvasRenderingContext2D | null = null;
  let metalImg: ImageData | null = null;
  let metalData: Uint8ClampedArray | null = null;

  if (usesMetalMap) {
    metalCanvas = document.createElement('canvas');
    metalCanvas.width = size;
    metalCanvas.height = size;
    metalCtx = metalCanvas.getContext('2d')!;
    metalImg = metalCtx.createImageData(size, size);
    metalData = metalImg.data;
  }

  const height = new Float32Array(size * size);

  const n1 = new PeriodicNoise2D(seed + 11, 256);
  const n2 = new PeriodicNoise2D(seed + 37, 256);
  const n3 = new PeriodicNoise2D(seed + 71, 256);
  const sheen = profile.sheenOverride ?? visual.sheenLabel;
  const baseRough =
    sheen === 'Gloss'
      ? Math.min(0.16, Math.max(0.05, stone.roughness))
      : sheen === 'Matt'
      ? Math.max(0.48, Math.min(0.84, stone.roughness))
      : sheen === 'Natural Timber'
      ? Math.max(0.38, Math.min(0.68, stone.roughness))
      : Math.max(0.24, Math.min(0.52, stone.roughness));

  const veinStr = profile.veinStrength ?? 0.78;
  const cloudStr = profile.cloudStrength ?? 0.55;
  const veinSharp = profile.veinSharpness ?? 3.2;

  if (mode === 'terrazzo') {
    generateTerrazzoPixels(
      size,
      baseRgb,
      veinRgb,
      cloudRgb,
      accentRgb,
      profile.density ?? 220,
      baseRough,
      seed,
      colorData,
      roughData,
      height
    );
  } else if (mode === 'marble-hairline') {
    // Crisp architectural intersecting stone veins (e.g. Marmo Noir, Titan, Nero Marquina, Taurus)
    const density = profile.density ?? 10;
    const rng = mulberry32(seed + 503);
    const lines: {
      angle: number;
      offset: number;
      width: number;
      isGold: boolean;
      alpha: number;
      freq: number;
      phase: number;
    }[] = [];
    for (let i = 0; i < density; i++) {
      const ang = (i % 3 === 0 ? -0.58 : i % 3 === 1 ? 0.62 : 0.14) + (rng() - 0.5) * 0.28;
      lines.push({
        angle: ang,
        offset: rng(),
        width: (0.0018 + Math.pow(rng(), 2) * 0.0046) * (i % 3 === 0 ? 1.35 : 0.85),
        isGold: i % 4 === 1,
        alpha: 0.45 + rng() * 0.48,
        freq: 2 + Math.floor(rng() * 3),
        phase: rng() * Math.PI * 2,
      });
    }

    const whiteVein = accentRgb;
    const goldVein = cloudRgb;

    for (let y = 0; y < size; y++) {
      const v = y / size;
      for (let x = 0; x < size; x++) {
        const u = x / size;
        const idx = y * size + x;
        const p = idx * 4;

        const baseCloud = n1.fbm(u, v, 4, 4);
        const micro = n2.sample(u, v, 32);
        const warpX = (n2.fbm(u, v, 4, 3) - 0.5) * 0.12;
        const warpY = (n3.fbm(u + 0.3, v + 0.2, 4, 3) - 0.5) * 0.12;

        // Subtle stone cloud tone variation
        let col = mixRgb(baseRgb, mixRgb(baseRgb, whiteVein, 0.08), (baseCloud - 0.35) * 0.7);
        let h = 0.5 + (baseCloud - 0.5) * 0.06 + (micro - 0.5) * 0.04;
        let rVal = baseRough + (micro - 0.5) * 0.05;

        // Branching mineral fractures projected toroidally (using periodic sin/cos wrap distance)
        for (let l = 0; l < lines.length; l++) {
          const ln = lines[l];
          const pnx = Math.round(Math.cos(ln.angle) * 2) || 1;
          const pny = Math.round(Math.sin(ln.angle) * 2);
          const coord =
            (u + warpX * 0.5) * pnx +
            (v + warpY * 0.5) * pny -
            ln.offset;
          const frac = coord - Math.floor(coord);
          const dist = Math.min(frac, 1 - frac);
          const feather = ln.width * (1.2 + 0.65 * Math.sin(u * Math.PI * 2 * ln.freq + ln.phase));
          if (dist < feather * 2.4) {
            const lineCore = 1 - smoothstep(0, feather, dist);
            const halo = (1 - smoothstep(0, feather * 2.3, dist)) * 0.22;
            const amt = clamp01((lineCore * 0.92 + halo) * ln.alpha * veinStr);
            col = mixRgb(col, ln.isGold ? goldVein : whiteVein, amt);
            h -= lineCore * 0.18;
            rVal = lerp(rVal, Math.max(0.06, baseRough - 0.08), lineCore * 0.6);
          }
        }

        // Fine organic background crackle veins
        const ridge = n3.ridgedFbm(u + warpX * 0.7, v + warpY * 0.7, 6, 4);
        const fineCrack = Math.pow(clamp01(ridge), 9.5) * 0.55 * veinStr;
        if (fineCrack > 0.02) {
          col = mixRgb(col, whiteVein, fineCrack);
          rVal = lerp(rVal, Math.min(0.85, baseRough + 0.08), fineCrack * 0.5);
        }

        colorData[p] = clampByte(col.r);
        colorData[p + 1] = clampByte(col.g);
        colorData[p + 2] = clampByte(col.b);
        colorData[p + 3] = 255;
        const rb = clampByte(clamp01(rVal) * 255);
        roughData[p] = rb;
        roughData[p + 1] = rb;
        roughData[p + 2] = rb;
        roughData[p + 3] = 255;
        height[idx] = h;
      }
    }
  } else if (mode === 'marble-river') {
    // Clean bold flowing diagonal marble rivers (Bellagio, Valenza, Calacatta Goldlight)
    const isGold = stone.id.includes('gold');
    const isValenza = stone.id === 'valenza';
    for (let y = 0; y < size; y++) {
      const v = y / size;
      for (let x = 0; x < size; x++) {
        const u = x / size;
        const idx = y * size + x;
        const p = idx * 4;

        const w1 = n1.fbm(u, v, 2, 5) - 0.5;
        const w2 = n2.fbm(u + 0.4, v + 0.15, 4, 4) - 0.5;
        const diag = u * 1.0 + v * 1.0 + w1 * 0.58 + w2 * 0.22;
        const wrapped = ((diag % 1) + 1) % 1;
        const dMain = Math.abs(wrapped - 0.48);

        const riverW = isValenza ? 0.055 : isGold ? 0.022 : 0.024;
        const mainCore = Math.pow(clamp01(1 - dMain / riverW), isValenza ? 1.5 : 2.3);
        const mainHalo = clamp01(1 - dMain / (riverW * 3.1)) * (isValenza ? 0.35 : 0.24);

        // Secondary diagonal branch
        const diag2 = u * 1.0 - v * 1.0 + w2 * 0.45 + w1 * 0.22;
        const w2r = ((diag2 % 1) + 1) % 1;
        const dSub = Math.abs(w2r - 0.24);
        const subW = isValenza ? 0.028 : 0.015;
        const subCore = Math.pow(clamp01(1 - dSub / subW), 2.8) * 0.72;

        // Soft wispy mineral grain inside slab
        const cloud = n3.fbm(u + w1 * 0.3, v + w2 * 0.3, 4, 4);
        let col = mixRgb(baseRgb, cloudRgb, (cloud - 0.5) * 0.45);
        if (isValenza) {
          // Warm metallic-gold rim border flanking wide soft pewter rivers
          const rim = clamp01(1 - Math.abs(dMain - riverW * 0.88) / 0.014) * 0.42;
          col = mixRgb(col, accentRgb, rim);
          col = mixRgb(col, veinRgb, clamp01((mainCore * 0.82 + subCore * 0.65 + mainHalo * 0.28) * veinStr));
        } else {
          const haloCol = mixRgb(cloudRgb, accentRgb, 0.35);
          col = mixRgb(col, haloCol, clamp01(mainHalo * veinStr));
          col = mixRgb(col, accentRgb, clamp01((mainCore * 0.92 + subCore * 0.68) * veinStr));
        }

        const micro = n2.sample(u, v, 32);
        const veinAmt = Math.max(mainCore, subCore * 0.7);
        colorData[p] = clampByte(col.r);
        colorData[p + 1] = clampByte(col.g);
        colorData[p + 2] = clampByte(col.b);
        colorData[p + 3] = 255;

        const rVal = clamp01(baseRough + veinAmt * 0.06 + (micro - 0.5) * 0.03);
        const rb = clampByte(rVal * 255);
        roughData[p] = rb;
        roughData[p + 1] = rb;
        roughData[p + 2] = rb;
        roughData[p + 3] = 255;
        height[idx] = 0.5 - veinAmt * 0.14 + (micro - 0.5) * 0.05;
      }
    }
  } else if (mode === 'marble-cobalt') {
    // Rich crystalline mottled marble with dramatic mineral rivers (Scorpio Blue, Scorpio Green, Serpentine)
    const isSerpentine = stone.id === 'serpentine-marble';
    const darkMineral = mixRgb(baseRgb, accentRgb, isSerpentine ? 0.62 : 0.75);
    const brightHighlight = mixRgb(cloudRgb, { r: 245, g: 247, b: 250 }, 0.35);
    const worley = new PeriodicWorley2D(seed + 19, 6);

    for (let y = 0; y < size; y++) {
      const v = y / size;
      for (let x = 0; x < size; x++) {
        const u = x / size;
        const idx = y * size + x;
        const p = idx * 4;

        const w1 = n1.fbm(u, v, 4, 5) - 0.5;
        const w2 = n2.fbm(u + 0.37, v + 0.61, 4, 4) - 0.5;
        const crystal = n3.fbm(u + w1 * 0.25, v + w2 * 0.25, 16, 4);
        const fine = n2.sample(u, v, 64);

        const edge = worley.edgeDistance(u + w1 * 0.22, v + w2 * 0.22);
        const crackVein = Math.pow(clamp01(1 - edge / 0.085), 2.4);
        const riverNoise = n1.ridgedFbm(u + w1 * 0.45, v + w2 * 0.45, 4, 5);
        const pool = smoothstep(0.56, 0.88, crystal + riverNoise * 0.32 - 0.22);

        let col = mixRgb(baseRgb, brightHighlight, smoothstep(0.35, 0.75, crystal) * 0.55);
        if (isSerpentine) {
          // Sage-forest stone base with pale celadon mist & copper-amber mineral veins
          const deepGreen = { r: 58, g: 72, b: 58 };
          col = mixRgb(deepGreen, cloudRgb, smoothstep(0.28, 0.82, crystal + w1 * 0.4));
          col = mixRgb(col, accentRgb, clamp01(crackVein * 0.92 * veinStr));
          col = mixRgb(col, mixRgb(cloudRgb, { r: 242, g: 244, b: 238 }, 0.5), smoothstep(0.7, 0.92, riverNoise) * 0.45);
        } else {
          // Icy mottled marble with saturated cobalt or emerald veins + mineral pools
          col = mixRgb(col, darkMineral, clamp01(pool * 0.65 * cloudStr));
          col = mixRgb(col, accentRgb, clamp01(crackVein * 0.95 * veinStr));
          col = mixRgb(col, veinRgb, Math.pow(clamp01(riverNoise), 6.2) * 0.85 * veinStr);
        }

        const grainShift = (fine - 0.5) * 14;
        colorData[p] = clampByte(col.r + grainShift);
        colorData[p + 1] = clampByte(col.g + grainShift);
        colorData[p + 2] = clampByte(col.b + grainShift);
        colorData[p + 3] = 255;

        const rVal = clamp01(baseRough + crackVein * 0.08 + (fine - 0.5) * 0.06);
        const rb = clampByte(rVal * 255);
        roughData[p] = rb;
        roughData[p + 1] = rb;
        roughData[p + 2] = rb;
        roughData[p + 3] = 255;
        height[idx] = 0.5 - crackVein * 0.16 + (crystal - 0.5) * 0.14;
      }
    }
  } else if (mode === 'marble-breccia') {
    // Organic interlocking breccia marble cells (Vermont, Tundra Grey, Luna Marble)
    const worley = new PeriodicWorley2D(seed + 109, 5);
    const worleyFine = new PeriodicWorley2D(seed + 211, 11);
    for (let y = 0; y < size; y++) {
      const v = y / size;
      for (let x = 0; x < size; x++) {
        const u = x / size;
        const idx = y * size + x;
        const p = idx * 4;

        const w1 = (n1.fbm(u, v, 4, 4) - 0.5) * 0.24;
        const w2 = (n2.fbm(u + 0.2, v + 0.5, 4, 4) - 0.5) * 0.24;
        const e1 = worley.edgeDistance(u + w1, v + w2);
        const e2 = worleyFine.edgeDistance(u + w1 * 0.6, v + w2 * 0.6);
        const cloud = n3.fbm(u + w1 * 0.8, v + w2 * 0.8, 4, 5);

        const primaryVein = 1 - smoothstep(0.0, 0.11, e1);
        const secondaryVein = (1 - smoothstep(0.0, 0.055, e2)) * 0.55;
        const totalVein = clamp01(Math.max(primaryVein, secondaryVein) * veinStr);

        let col = mixRgb(baseRgb, cloudRgb, clamp01(cloud * cloudStr * 0.72));
        col = mixRgb(col, accentRgb, totalVein * 0.82);

        const fine = n2.sample(u, v, 48);
        colorData[p] = clampByte(col.r + (fine - 0.5) * 7);
        colorData[p + 1] = clampByte(col.g + (fine - 0.5) * 7);
        colorData[p + 2] = clampByte(col.b + (fine - 0.5) * 7);
        colorData[p + 3] = 255;

        const rVal = clamp01(baseRough + totalVein * 0.07 + (fine - 0.5) * 0.04);
        const rb = clampByte(rVal * 255);
        roughData[p] = rb;
        roughData[p + 1] = rb;
        roughData[p + 2] = rb;
        roughData[p + 3] = 255;
        height[idx] = 0.5 - totalVein * 0.14 + (cloud - 0.5) * 0.08;
      }
    }
  } else if (mode === 'marble-bold' || mode === 'marble-veined') {
    // Domain-warped periodic FBM marble (Calacatta Gold, Calacatta Cloud, Sabbia, Nero Marble, Marmo Bianco, Carrara, Enzo, Treviso)
    const isBold = mode === 'marble-bold';
    for (let y = 0; y < size; y++) {
      const v = y / size;
      for (let x = 0; x < size; x++) {
        const u = x / size;
        const idx = y * size + x;
        const p = idx * 4;

        const qx = n1.fbm(u, v, 2, 5) - 0.5;
        const qy = n2.fbm(u + 0.43, v + 0.21, 2, 5) - 0.5;
        const rx = n2.fbm(u + qx * 0.72, v + qy * 0.72, 4, 4) - 0.5;
        const ry = n3.fbm(u + qy * 0.72 + 0.17, v + qx * 0.72 + 0.63, 4, 4) - 0.5;

        const ridge1 = n1.ridgedFbm(u + rx * 0.55, v + ry * 0.55, isBold ? 2 : 3, 5);
        const ridge2 = n3.ridgedFbm(u * 1.0 + qx * 0.4, v * 1.0 + qy * 0.4, 4, 4);
        const cloud = n2.fbm(u + rx * 0.35, v + ry * 0.35, 3, 5);

        const mainVein = Math.pow(clamp01(ridge1), veinSharp) * veinStr;
        const secVein = Math.pow(clamp01(ridge2), veinSharp * 1.45) * (isBold ? 0.55 : 0.35) * veinStr;

        // Soft drifting background mineral plumes
        let col = mixRgb(baseRgb, cloudRgb, clamp01(smoothstep(0.32, 0.78, cloud) * cloudStr));
        // Broad hazy vein halo
        col = mixRgb(col, mixRgb(cloudRgb, accentRgb, 0.45), clamp01(Math.pow(clamp01(ridge1), 1.9) * cloudStr * 0.48));
        // Primary & delicate secondary mineral veins
        col = mixRgb(col, accentRgb, clamp01(mainVein * 0.92 + secVein * 0.62));

        const micro = n3.sample(u, v, 64);
        colorData[p] = clampByte(col.r + (micro - 0.5) * 4);
        colorData[p + 1] = clampByte(col.g + (micro - 0.5) * 4);
        colorData[p + 2] = clampByte(col.b + (micro - 0.5) * 4);
        colorData[p + 3] = 255;

        const rVal = clamp01(baseRough + mainVein * 0.06 + (micro - 0.5) * 0.03);
        const rb = clampByte(rVal * 255);
        roughData[p] = rb;
        roughData[p + 1] = rb;
        roughData[p + 2] = rb;
        roughData[p + 3] = 255;
        height[idx] = 0.5 - (mainVein * 0.14 + secVein * 0.06) + (cloud - 0.5) * 0.05;
      }
    }
  } else if (mode === 'onyx-crackle') {
    // Cloudy translucent-feeling onyx with delicate golden crackle fractures (Light Onyx, Mid Onyx)
    const worley = new PeriodicWorley2D(seed + 41, 6);
    const worleySub = new PeriodicWorley2D(seed + 83, 12);
    for (let y = 0; y < size; y++) {
      const v = y / size;
      for (let x = 0; x < size; x++) {
        const u = x / size;
        const idx = y * size + x;
        const p = idx * 4;

        const w1 = (n1.fbm(u, v, 4, 4) - 0.5) * 0.18;
        const w2 = (n2.fbm(u + 0.5, v + 0.3, 4, 4) - 0.5) * 0.18;
        const e1 = worley.edgeDistance(u + w1, v + w2);
        const e2 = worleySub.edgeDistance(u + w2 * 0.7, v + w1 * 0.7);
        const cloud = n3.fbm(u + w1, v + w2, 4, 5);

        const fineCrack = 1 - smoothstep(0.0, 0.032, e1);
        const subCrack = (1 - smoothstep(0.0, 0.022, e2)) * 0.5;
        const crackAmt = clamp01(Math.max(fineCrack, subCrack) * veinStr);

        let col = mixRgb(baseRgb, cloudRgb, (cloud - 0.45) * 0.85);
        col = mixRgb(col, accentRgb, crackAmt * 0.88);

        const micro = n2.sample(u, v, 64);
        colorData[p] = clampByte(col.r + (micro - 0.5) * 6);
        colorData[p + 1] = clampByte(col.g + (micro - 0.5) * 6);
        colorData[p + 2] = clampByte(col.b + (micro - 0.5) * 6);
        colorData[p + 3] = 255;

        const rVal = clamp01(baseRough + crackAmt * 0.09 + (micro - 0.5) * 0.03);
        const rb = clampByte(rVal * 255);
        roughData[p] = rb;
        roughData[p + 1] = rb;
        roughData[p + 2] = rb;
        roughData[p + 3] = 255;
        height[idx] = 0.5 - crackAmt * 0.18 + (cloud - 0.5) * 0.05;
      }
    }
  } else if (mode === 'granite-fine' || mode === 'granite-coarse' || mode === 'granite-pearl') {
    const isCoarse = mode === 'granite-coarse';
    const isPearl = mode === 'granite-pearl';
    const rng = mulberry32(seed + 131);
    const freq = isCoarse ? 18 : isPearl ? 28 : 48;
    const wGrain = new PeriodicWorley2D(seed + 61, freq);
    const wMacro = new PeriodicWorley2D(seed + 97, Math.max(8, Math.round(freq * 0.45)));
    const darkTone = mixRgb(baseRgb, cloudRgb, 0.72);
    const midTone = mixRgb(baseRgb, veinRgb, 0.65);
    const lightTone = accentRgb;

    for (let y = 0; y < size; y++) {
      const v = y / size;
      for (let x = 0; x < size; x++) {
        const u = x / size;
        const idx = y * size + x;
        const p = idx * 4;

        const wShift = (n1.fbm(u, v, 8, 3) - 0.5) * (isCoarse ? 0.06 : 0.025);
        const cellA = wGrain.edgeDistance(u + wShift, v - wShift);
        const cellB = wMacro.edgeDistance(u - wShift, v + wShift);
        const grit = n2.fbm(u, v, isCoarse ? 24 : 48, 3);
        const spark = n3.sample(u, v, 128);

        let col = baseRgb;
        let metal = 0.04;
        let rVal = baseRough + (grit - 0.5) * 0.09;
        let h = 0.5 + (grit - 0.5) * 0.18;

        if (isCoarse) {
          // Multi-tone chunky mineral breccia (Atlas White, Highland White, Stone)
          const t = grit * 0.6 + (1 - clamp01(cellB * 4.5)) * 0.4;
          col =
            t < 0.34
              ? mixRgb(darkTone, midTone, t / 0.34)
              : t < 0.68
              ? mixRgb(midTone, baseRgb, (t - 0.34) / 0.34)
              : mixRgb(baseRgb, lightTone, (t - 0.68) / 0.32);
          if (cellA < 0.08) col = mixRgb(col, darkTone, 0.38 * veinStr);
          if (spark > 0.94) {
            col = mixRgb(col, { r: 245, g: 246, b: 248 }, 0.65);
            rVal = Math.max(0.06, baseRough - 0.1);
          }
          h = 0.35 + t * 0.4;
        } else if (isPearl) {
          // Midnight Pearl labradorite/mica glints
          col = mixRgb(darkTone, baseRgb, grit * 0.7);
          const crystal = smoothstep(0.62, 0.88, grit + (1 - cellA) * 0.35 - 0.32);
          col = mixRgb(col, lightTone, crystal * 0.72);
          if (spark > 0.91) {
            col = mixRgb(col, { r: 225, g: 235, b: 248 }, 0.88);
            metal = 0.85;
            rVal = 0.05;
            h = 0.65;
          }
        } else {
          // Fine dense speckled granite (Black Stone, Nairobi Granite, Hailstone)
          const speckle = (grit - 0.5) * 1.4 + (1 - clamp01(cellA * 6)) * 0.35 - 0.15;
          col = speckle > 0 ? mixRgb(baseRgb, lightTone, speckle * veinStr * 0.68) : mixRgb(baseRgb, darkTone, -speckle * veinStr * 0.7);
          if (rng() > 0.996) {
            col = mixRgb(col, lightTone, 0.55);
          }
        }

        colorData[p] = clampByte(col.r);
        colorData[p + 1] = clampByte(col.g);
        colorData[p + 2] = clampByte(col.b);
        colorData[p + 3] = 255;
        const rb = clampByte(clamp01(rVal) * 255);
        roughData[p] = rb;
        roughData[p + 1] = rb;
        roughData[p + 2] = rb;
        roughData[p + 3] = 255;
        if (metalData) {
          const mb = clampByte(metal * 255);
          metalData[p] = mb;
          metalData[p + 1] = mb;
          metalData[p + 2] = mb;
          metalData[p + 3] = 255;
        }
        height[idx] = h;
      }
    }
  } else if (mode === 'sparkle') {
    // Engineered quartz with crisp metallic mirror flecks (Constellation, Crystal*, *Starburst)
    const sparkleAmt = profile.sparkleAmount ?? 0.8;
    const rng = mulberry32(seed + 773);
    const baseDark = mixRgb(baseRgb, cloudRgb, 0.35);

    for (let y = 0; y < size; y++) {
      const v = y / size;
      for (let x = 0; x < size; x++) {
        const u = x / size;
        const idx = y * size + x;
        const p = idx * 4;
        const quartz = n1.fbm(u, v, 32, 3);
        const micro = n2.sample(u, v, 128);
        const col = mixRgb(baseDark, baseRgb, 0.55 + (quartz - 0.5) * 0.35 + (micro - 0.5) * 0.25);

        colorData[p] = clampByte(col.r);
        colorData[p + 1] = clampByte(col.g);
        colorData[p + 2] = clampByte(col.b);
        colorData[p + 3] = 255;

        const rv = clamp01(baseRough + (micro - 0.5) * 0.04);
        const rb = clampByte(rv * 255);
        roughData[p] = rb;
        roughData[p + 1] = rb;
        roughData[p + 2] = rb;
        roughData[p + 3] = 255;
        if (metalData) {
          metalData[p] = 10;
          metalData[p + 1] = 10;
          metalData[p + 2] = 10;
          metalData[p + 3] = 255;
        }
        height[idx] = 0.5 + (micro - 0.5) * 0.04;
      }
    }

    // Stamp crisp fine mineral specks & mirror flecks (metallic + mirror smooth)
    const totalSpecs = Math.round(3200 * sparkleAmt);
    for (let i = 0; i < totalSpecs; i++) {
      const cx = Math.floor(rng() * size);
      const cy = Math.floor(rng() * size);
      const isMirror = rng() < 0.26;
      const specSize = rng() < 0.22 ? 2 : 1;
      const brightness = isMirror ? 235 + rng() * 20 : 0;
      const specRgb = isMirror
        ? { r: brightness, g: brightness, b: Math.min(255, brightness + 4) }
        : accentRgb;
      const mixAmt = isMirror ? 0.85 : 0.45 + rng() * 0.42;

      for (let oy = 0; oy < specSize; oy++) {
        for (let ox = 0; ox < specSize; ox++) {
          const px = (cx + ox) % size;
          const py = (cy + oy) % size;
          const idx = py * size + px;
          const p = idx * 4;
          colorData[p] = clampByte(lerp(colorData[p], specRgb.r, mixAmt));
          colorData[p + 1] = clampByte(lerp(colorData[p + 1], specRgb.g, mixAmt));
          colorData[p + 2] = clampByte(lerp(colorData[p + 2], specRgb.b, mixAmt));
          if (isMirror) {
            roughData[p] = 8;
            roughData[p + 1] = 8;
            roughData[p + 2] = 8;
            if (metalData) {
              metalData[p] = 230;
              metalData[p + 1] = 230;
              metalData[p + 2] = 230;
            }
            height[idx] = 0.55;
          }
        }
      }
    }
  } else if (mode === 'concrete') {
    // Troweled architectural concrete with lime clouds, fine mineral aggregate & air pinholes
    const rng = mulberry32(seed + 409);
    for (let y = 0; y < size; y++) {
      const v = y / size;
      for (let x = 0; x < size; x++) {
        const u = x / size;
        const idx = y * size + x;
        const p = idx * 4;

        const trowel = n1.fbm(u, v, 3, 5);
        const lime = n2.fbm(u + 0.31, v + 0.19, 8, 4);
        const fine = n3.sample(u, v, 64);

        let col = mixRgb(baseRgb, cloudRgb, (trowel - 0.35) * 0.75 * veinStr);
        col = mixRgb(col, accentRgb, smoothstep(0.55, 0.9, lime) * 0.42 * veinStr);
        const grain = (fine - 0.5) * 14;

        colorData[p] = clampByte(col.r + grain);
        colorData[p + 1] = clampByte(col.g + grain);
        colorData[p + 2] = clampByte(col.b + grain);
        colorData[p + 3] = 255;

        const rVal = clamp01(baseRough + (trowel - 0.5) * 0.18 + (fine - 0.5) * 0.14);
        const rb = clampByte(rVal * 255);
        roughData[p] = rb;
        roughData[p + 1] = rb;
        roughData[p + 2] = rb;
        roughData[p + 3] = 255;
        height[idx] = 0.5 + (trowel - 0.5) * 0.25 + (fine - 0.5) * 0.18;
      }
    }
    // Authentic tiny air-void pinholes
    for (let i = 0; i < 180; i++) {
      const px = Math.floor(rng() * size);
      const py = Math.floor(rng() * size);
      const idx = py * size + px;
      const p = idx * 4;
      colorData[p] = clampByte(colorData[p] * 0.8);
      colorData[p + 1] = clampByte(colorData[p + 1] * 0.8);
      colorData[p + 2] = clampByte(colorData[p + 2] * 0.8);
      height[idx] = 0.15;
    }
  } else if (mode === 'slate-riven' || mode === 'slate-bronze') {
    const isBronze = mode === 'slate-bronze';
    for (let y = 0; y < size; y++) {
      const v = y / size;
      for (let x = 0; x < size; x++) {
        const u = x / size;
        const idx = y * size + x;
        const p = idx * 4;

        const warp = (n1.fbm(u, v, 3, 4) - 0.5) * 0.16;
        const strata = n2.fbm(u * 1.0, (v + warp) * 1.0, isBronze ? 4 : 6, 5);
        const ridge = n3.ridgedFbm(u + warp * 0.4, v + warp * 0.2, 4, 4);
        const fine = n2.sample(u, v, 64);

        let col = mixRgb(baseRgb, cloudRgb, smoothstep(0.28, 0.72, strata) * 0.72);
        col = mixRgb(col, accentRgb, smoothstep(0.56, 0.92, ridge + (strata - 0.5) * 0.4) * 0.65 * veinStr);
        const grain = (fine - 0.5) * 12;

        colorData[p] = clampByte(col.r + grain);
        colorData[p + 1] = clampByte(col.g + grain);
        colorData[p + 2] = clampByte(col.b + grain);
        colorData[p + 3] = 255;

        const rVal = clamp01(baseRough + (0.5 - strata) * 0.22 + (fine - 0.5) * 0.12);
        const rb = clampByte(rVal * 255);
        roughData[p] = rb;
        roughData[p + 1] = rb;
        roughData[p + 2] = rb;
        roughData[p + 3] = 255;
        if (metalData) {
          const patinaMetal = isBronze
            ? clamp01(0.32 + (strata - 0.35) * 0.65)
            : stone.id === 'oxidized-slate'
            ? clamp01(0.08 + smoothstep(0.62, 0.9, ridge) * 0.24)
            : 0.04;
          const mb = clampByte(patinaMetal * 255);
          metalData[p] = mb;
          metalData[p + 1] = mb;
          metalData[p + 2] = mb;
          metalData[p + 3] = 255;
        }
        height[idx] = 0.3 + strata * 0.45 + ridge * 0.18 + (fine - 0.5) * 0.08;
      }
    }
  } else if (mode === 'travertine') {
    // Authentic vein-cut sedimentary travertine with fine elongated limestone pores
    const rng = mulberry32(seed + 307);
    for (let y = 0; y < size; y++) {
      const v = y / size;
      for (let x = 0; x < size; x++) {
        const u = x / size;
        const idx = y * size + x;
        const p = idx * 4;

        const w = (n1.fbm(u, v, 2, 3) - 0.5) * 0.035;
        const band = n2.fbm(u * 0.25, v + w, 12, 4);
        const fineBand = n3.sample(u * 0.5, v + w * 0.7, 48);
        const micro = n1.sample(u, v, 64);

        let col = mixRgb(baseRgb, cloudRgb, smoothstep(0.3, 0.78, band) * 0.65);
        col = mixRgb(col, accentRgb, smoothstep(0.62, 0.92, fineBand * 0.6 + band * 0.4) * 0.55 * veinStr);

        // Subtle sedimentary pore lines
        const poreNoise = n3.fbm(u * 1.0, v * 1.0, 32, 3);
        const isPore = poreNoise > 0.78 && Math.abs(band - 0.5) < 0.28;
        if (isPore) {
          col = mixRgb(col, accentRgb, 0.45);
        }

        const shift = (micro - 0.5) * 6;
        colorData[p] = clampByte(col.r + shift);
        colorData[p + 1] = clampByte(col.g + shift);
        colorData[p + 2] = clampByte(col.b + shift);
        colorData[p + 3] = 255;

        const rVal = clamp01(baseRough + (isPore ? 0.22 : (band - 0.5) * 0.14));
        const rb = clampByte(rVal * 255);
        roughData[p] = rb;
        roughData[p + 1] = rb;
        roughData[p + 2] = rb;
        roughData[p + 3] = 255;
        height[idx] = isPore ? 0.2 : 0.48 + (band - 0.5) * 0.2 + (micro - 0.5) * 0.08;
      }
    }
    // Delicate elongated horizontal pore grooves
    for (let i = 0; i < 65; i++) {
      const py = Math.floor(rng() * size);
      const px0 = Math.floor(rng() * size);
      const len = 6 + Math.floor(rng() * 18);
      for (let dx = 0; dx < len; dx++) {
        const px = (px0 + dx) % size;
        const idx = py * size + px;
        const p = idx * 4;
        colorData[p] = clampByte(lerp(colorData[p], accentRgb.r, 0.35));
        colorData[p + 1] = clampByte(lerp(colorData[p + 1], accentRgb.g, 0.35));
        colorData[p + 2] = clampByte(lerp(colorData[p + 2], accentRgb.b, 0.35));
        roughData[p] = clampByte(Math.min(255, roughData[p] + 35));
        roughData[p + 1] = roughData[p];
        roughData[p + 2] = roughData[p];
        height[idx] = 0.18;
      }
    }
  } else if (mode === 'wood-stave' || mode === 'wood-plank') {
    const isStave = mode === 'wood-stave';
    const staveCount = isStave ? profile.staveCount ?? 8 : 3;
    const rng = mulberry32(seed + 557);
    const staves: {
      tint: RGB;
      joinU: number;
      grainOffU: number;
      grainOffV: number;
      grainScale: number;
      cathedral: boolean;
    }[] = [];

    for (let s = 0; s < staveCount; s++) {
      const toneRand = rng();
      const tint =
        toneRand < 0.33
          ? mixRgb(baseRgb, accentRgb, 0.14 + rng() * 0.24)
          : toneRand < 0.68
          ? mixRgb(baseRgb, cloudRgb, 0.2 + rng() * 0.3)
          : baseRgb;
      staves.push({
        tint,
        joinU: isStave ? 0.14 + rng() * 0.72 : -1,
        grainOffU: rng(),
        grainOffV: rng(),
        grainScale: 0.75 + rng() * 0.55,
        cathedral: rng() < 0.55,
      });
    }

    const knotList: { u: number; v: number; ru: number; rv: number }[] = [];
    if (profile.hasKnots) {
      const kCount = 4;
      for (let k = 0; k < kCount; k++) {
        knotList.push({
          u: 0.12 + rng() * 0.76,
          v: 0.1 + rng() * 0.8,
          ru: 0.025 + rng() * 0.02,
          rv: 0.012 + rng() * 0.01,
        });
      }
    }

    for (let y = 0; y < size; y++) {
      const v = y / size;
      const sf = v * staveCount;
      const staveIdx = Math.min(staveCount - 1, Math.floor(sf));
      const staveV = sf - staveIdx;
      const st = staves[staveIdx];
      const distEdgeV = Math.min(staveV, 1 - staveV);

      for (let x = 0; x < size; x++) {
        const u = x / size;
        const idx = y * size + x;
        const p = idx * 4;

        // End-butt joint variance for authentic staggered butcher block staves
        let localTint = st.tint;
        let seam = 0;
        if (isStave) {
          if (u > st.joinU) {
            localTint = mixRgb(localTint, cloudRgb, 0.16);
          }
          const distJoin = Math.min(Math.abs(u - st.joinU), Math.min(u, 1 - u));
          if (distJoin < 0.0038) seam = Math.max(seam, 1 - distJoin / 0.0038);
          if (distEdgeV < 0.018) seam = Math.max(seam, 1 - distEdgeV / 0.018);
        } else if (distEdgeV < 0.006) {
          seam = 0.55 * (1 - distEdgeV / 0.006);
        }

        // Authentic wood grain (longitudinal pores + subtle cathedral growth rings)
        const gu = (u + st.grainOffU) % 1;
        const gv = (staveV + st.grainOffV) % 1;
        const warp = (n1.fbm(gu, gv, 4, 4) - 0.5) * 0.28;
        const finePore = n2.fbm(gu, (gv + warp * 0.25) * 1.0, 24, 3);
        let ringCoord = (gv + warp * 0.4) * (isStave ? 14 : 22) * st.grainScale;
        if (st.cathedral) {
          const dCenter = Math.abs(staveV - 0.5) * 2;
          ringCoord += Math.sin(gu * Math.PI * 2 * 1.0) * 1.6 * dCenter;
        }
        const rings = Math.sin(ringCoord * Math.PI * 2) * 0.5 + 0.5;
        const grainVal = clamp01(rings * 0.6 + finePore * 0.4);

        let col = mixRgb(localTint, accentRgb, grainVal * 0.52 * veinStr);
        // Very fine elongated dark wood pores
        const pore = n3.sample(gu, gv, 64);
        if (pore > 0.78 && grainVal > 0.45) {
          col = mixRgb(col, accentRgb, 0.38 * veinStr);
        }

        // Optional rustic knots (Highland Oak, Light Oak, Grey Oak)
        let knotAmt = 0;
        for (let k = 0; k < knotList.length; k++) {
          const kn = knotList[k];
          const du = (u - kn.u) / kn.ru;
          const dv = (v - kn.v) / kn.rv;
          const d2 = du * du + dv * dv;
          if (d2 < 1.2) {
            knotAmt = Math.max(knotAmt, clamp01(1 - d2 / 1.2));
          }
        }
        if (knotAmt > 0) {
          col = mixRgb(col, mixRgb(accentRgb, { r: 28, g: 20, b: 14 }, 0.55), knotAmt * 0.85);
        }

        // Subtle recessed stave seam darkening
        if (seam > 0) {
          col = mixRgb(col, mixRgb(accentRgb, { r: 25, g: 18, b: 12 }, 0.45), seam * 0.52);
        }

        colorData[p] = clampByte(col.r);
        colorData[p + 1] = clampByte(col.g);
        colorData[p + 2] = clampByte(col.b);
        colorData[p + 3] = 255;

        const rVal = clamp01(baseRough + (grainVal - 0.5) * 0.14 + (pore > 0.78 ? 0.1 : 0) + seam * 0.25);
        const rb = clampByte(rVal * 255);
        roughData[p] = rb;
        roughData[p + 1] = rb;
        roughData[p + 2] = rb;
        roughData[p + 3] = 255;
        height[idx] = 0.55 - grainVal * 0.12 - (pore > 0.78 ? 0.12 : 0) - seam * 0.36;
      }
    }
  } else {
    // Ultra-refined architectural solid mineral / anti-fingerprint matte / optical quartz
    for (let y = 0; y < size; y++) {
      const v = y / size;
      for (let x = 0; x < size; x++) {
        const u = x / size;
        const idx = y * size + x;
        const p = idx * 4;
        const soft = n1.fbm(u, v, 4, 4);
        const micro = n2.sample(u, v, 64);
        const col = mixRgb(baseRgb, veinRgb, (soft - 0.5) * 0.35 * veinStr + (micro - 0.5) * 0.12 * veinStr);
        colorData[p] = clampByte(col.r);
        colorData[p + 1] = clampByte(col.g);
        colorData[p + 2] = clampByte(col.b);
        colorData[p + 3] = 255;
        const rVal = clamp01(baseRough + (micro - 0.5) * 0.05);
        const rb = clampByte(rVal * 255);
        roughData[p] = rb;
        roughData[p + 1] = rb;
        roughData[p + 2] = rb;
        roughData[p + 3] = 255;
        height[idx] = 0.5 + (micro - 0.5) * 0.06;
      }
    }
  }

  cCtx.putImageData(colorImg, 0, 0);
  rCtx.putImageData(roughImg, 0, 0);
  if (metalCanvas && metalCtx && metalImg) {
    metalCtx.putImageData(metalImg, 0, 0);
  }

  const normalStrength =
    profile.normalStrength ??
    (mode === 'concrete'
      ? 1.05
      : mode === 'slate-riven'
      ? 1.5
      : mode === 'travertine'
      ? 1.1
      : mode === 'wood-stave' || mode === 'wood-plank'
      ? 0.85
      : mode === 'terrazzo'
      ? 0.72
      : mode === 'solid-mineral'
      ? 0.18
      : 0.34);

  const normalCanvas = buildNormalCanvasFromHeight(height, size, normalStrength);

  const map = finalizeTexture(colorCanvas, true, maxAnisotropy);
  const normalMap = finalizeTexture(normalCanvas, false, maxAnisotropy);
  const roughnessMap = finalizeTexture(roughCanvas, false, maxAnisotropy);
  const metalnessMap = metalCanvas ? finalizeTexture(metalCanvas, false, maxAnisotropy) : null;

  const isGloss = sheen === 'Gloss';
  const isWood = mode === 'wood-stave' || mode === 'wood-plank';
  const isMatteStone = mode === 'concrete' || mode === 'slate-riven' || mode === 'travertine';

  const tileMetersU = profile.tileMetersU ?? (isWood ? 1.5 : 1.4);
  const tileMetersV = profile.tileMetersV ?? (isWood ? 0.95 : 1.4);
  // Scene world-space UVs use a 1.4m reference tile, so repeat adapts each finish to real-world scale without rebuilding geometry
  const repX = 1.4 / Math.max(0.2, tileMetersU);
  const repY = 1.4 / Math.max(0.2, tileMetersV);
  map.repeat.set(repX, repY);
  normalMap.repeat.set(repX, repY);
  roughnessMap.repeat.set(repX, repY);
  metalnessMap?.repeat.set(repX, repY);

  const set: WorktopPbrTextureSet = {
    key: cacheKey,
    map,
    normalMap,
    roughnessMap,
    metalnessMap,
    tileMetersU,
    tileMetersV,
    normalScale: isWood ? 0.55 : isMatteStone ? 0.65 : mode === 'solid-mineral' ? 0.12 : 0.24,
    // roughnessMap holds exact calibrated roughness values so scalar stays 1.0
    roughnessScalar: 1.0,
    metalnessScalar: usesMetalMap ? 1.0 : visual.metalness,
    clearcoat: isGloss ? Math.max(0.88, stone.clearcoat) : isWood ? 0.18 : stone.clearcoat,
    clearcoatRoughness: isGloss ? 0.05 : isWood ? 0.45 : isMatteStone ? 0.62 : 0.28,
    envMapIntensity: isGloss ? 1.25 : isWood ? 0.65 : isMatteStone ? 0.48 : 0.85,
    dispose: () => {
      map.dispose();
      normalMap.dispose();
      roughnessMap.dispose();
      metalnessMap?.dispose();
    },
  };

  pbrCache.set(cacheKey, set);
  if (pbrCache.size > MAX_CACHED_SETS) {
    const oldestKey = pbrCache.keys().next().value;
    if (oldestKey) {
      const oldest = pbrCache.get(oldestKey);
      oldest?.dispose();
      pbrCache.delete(oldestKey);
    }
  }

  return set;
}

export interface WorldBoxUvOptions {
  /** Rotate top-face U/V axis so wood grain & travertine run along the Z depth wing */
  alignGrainAlongZ?: boolean;
  /** Physical tile repeat dimensions in meters */
  tileMetersU?: number;
  tileMetersV?: number;
}

/**
 * Remaps BoxGeometry / RoundedBoxGeometry UVs into true physical world-space meters
 * using dominant per-vertex normal triplanar projection. Prevents stretching across
 * narrow bevels, wide 4.8m countertops, return wings, backsplashes, and waterfall legs.
 */
export function applyWorldSpaceBoxUVs(
  geometry: THREE.BufferGeometry,
  options: WorldBoxUvOptions = {}
): THREE.BufferGeometry {
  const pos = geometry.attributes.position;
  const norm = geometry.attributes.normal;
  if (!pos || !norm) return geometry;

  const tileU = Math.max(0.2, options.tileMetersU ?? 1.4);
  const tileV = Math.max(0.2, options.tileMetersV ?? 1.4);
  const alignZ = Boolean(options.alignGrainAlongZ);

  const uvArray = new Float32Array(pos.count * 2);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const ax = Math.abs(norm.getX(i));
    const ay = Math.abs(norm.getY(i));
    const az = Math.abs(norm.getZ(i));

    let u = 0;
    let v = 0;
    if (ay >= ax && ay >= az) {
      // Top / bottom horizontal slab face
      if (alignZ) {
        u = z / tileU;
        v = x / tileV;
      } else {
        u = x / tileU;
        v = z / tileV;
      }
    } else if (ax >= az) {
      // Left / right side face (e.g. waterfall panel)
      u = z / tileU;
      v = y / tileV;
    } else {
      // Front / back face (edge thickness bevels & backsplash wall)
      u = x / tileU;
      v = y / tileV;
    }

    uvArray[i * 2] = u;
    uvArray[i * 2 + 1] = v;
  }

  geometry.setAttribute('uv', new THREE.BufferAttribute(uvArray, 2));
  return geometry;
}
