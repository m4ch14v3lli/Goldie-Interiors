import { HardwareFinishOption } from './catalog';

export type HandleShape =
  | 'bar'
  | 'bow'
  | 'cup'
  | 'pull'
  | 'eclipse'
  | 'knob'
  | 't-bar';

export type HandleBackplate = 'none' | 'long' | 'square';

export type HandleDetail =
  | 'smooth'
  | 'ribbed'
  | 'reeded'
  | 'deco'
  | 'flared'
  | 'blade'
  | 'glass'
  | 'ceramic'
  | 'oak';

export type HandleMaterialClass =
  | 'metal'
  | 'glass'
  | 'ceramic'
  | 'wood'
  | 'cast-iron';

export interface HandleFinishSpec {
  finishName: string;
  swatchHex: string;
  secondaryHex: string;
  collarHex?: string;
  metalness: number;
  roughness: number;
  clearcoat: number;
  clearcoatRoughness: number;
  envMapIntensity: number;
  anisotropy: number;
  finishStyle: 'brushed-metal' | 'matte-anodized';
  materialClass: HandleMaterialClass;
  priceDeltaKES: number;
}

export interface ResolvedHandleSpec extends HandleFinishSpec {
  id: string;
  name: string;
  family: string;
  shape: HandleShape;
  backplate: HandleBackplate;
  detail: HandleDetail;
  silhouetteKey: string;
  isGlass: boolean;
  isCeramic: boolean;
  isWood: boolean;
}

type FinishKey =
  | 'chrome'
  | 'chrome-matt'
  | 'brushed-nickel'
  | 'dull-nickel'
  | 'polished-nickel'
  | 'nickel'
  | 'stainless-steel'
  | 'stainless-steel-effect'
  | 'gold'
  | 'brushed-gold'
  | 'rose-gold'
  | 'dark-brass'
  | 'bronze'
  | 'copper'
  | 'american-copper'
  | 'pewter'
  | 'anthracite'
  | 'cast-iron'
  | 'iron-effect'
  | 'brushed-iron-effect'
  | 'matt-black'
  | 'black-gloss'
  | 'white'
  | 'ceramic-white'
  | 'oak'
  | 'glass-chrome'
  | 'glass-black-matt';

const FINISH_SPECS: Record<FinishKey, HandleFinishSpec> = {
  chrome: {
    finishName: 'Chrome',
    swatchHex: '#DCE0E6',
    secondaryHex: '#9DA5B0',
    metalness: 0.98,
    roughness: 0.08,
    clearcoat: 0.35,
    clearcoatRoughness: 0.05,
    envMapIntensity: 1.35,
    anisotropy: 0.05,
    finishStyle: 'brushed-metal',
    materialClass: 'metal',
    priceDeltaKES: 8000,
  },
  'chrome-matt': {
    finishName: 'Chrome Matt',
    swatchHex: '#C9CED4',
    secondaryHex: '#9298A1',
    metalness: 0.92,
    roughness: 0.36,
    clearcoat: 0.0,
    clearcoatRoughness: 0.4,
    envMapIntensity: 1.0,
    anisotropy: 0.65,
    finishStyle: 'brushed-metal',
    materialClass: 'metal',
    priceDeltaKES: 9500,
  },
  'brushed-nickel': {
    finishName: 'Brushed Nickel',
    swatchHex: '#BEB9AF',
    secondaryHex: '#8E887E',
    metalness: 0.92,
    roughness: 0.28,
    clearcoat: 0.0,
    clearcoatRoughness: 0.3,
    envMapIntensity: 1.08,
    anisotropy: 0.85,
    finishStyle: 'brushed-metal',
    materialClass: 'metal',
    priceDeltaKES: 12000,
  },
  'dull-nickel': {
    finishName: 'Dull Nickel',
    swatchHex: '#A8A59E',
    secondaryHex: '#7B7871',
    metalness: 0.88,
    roughness: 0.42,
    clearcoat: 0.0,
    clearcoatRoughness: 0.45,
    envMapIntensity: 0.95,
    anisotropy: 0.6,
    finishStyle: 'brushed-metal',
    materialClass: 'metal',
    priceDeltaKES: 13500,
  },
  'polished-nickel': {
    finishName: 'Polished Nickel',
    swatchHex: '#CFC9BE',
    secondaryHex: '#9E978B',
    metalness: 0.96,
    roughness: 0.12,
    clearcoat: 0.25,
    clearcoatRoughness: 0.08,
    envMapIntensity: 1.25,
    anisotropy: 0.1,
    finishStyle: 'brushed-metal',
    materialClass: 'metal',
    priceDeltaKES: 14500,
  },
  nickel: {
    finishName: 'Nickel',
    swatchHex: '#C7C2B8',
    secondaryHex: '#969085',
    metalness: 0.93,
    roughness: 0.2,
    clearcoat: 0.12,
    clearcoatRoughness: 0.18,
    envMapIntensity: 1.15,
    anisotropy: 0.45,
    finishStyle: 'brushed-metal',
    materialClass: 'metal',
    priceDeltaKES: 10500,
  },
  'stainless-steel': {
    finishName: 'Stainless Steel',
    swatchHex: '#C4C8CE',
    secondaryHex: '#9399A2',
    metalness: 0.94,
    roughness: 0.22,
    clearcoat: 0.0,
    clearcoatRoughness: 0.25,
    envMapIntensity: 1.1,
    anisotropy: 0.8,
    finishStyle: 'brushed-metal',
    materialClass: 'metal',
    priceDeltaKES: 6500,
  },
  'stainless-steel-effect': {
    finishName: 'Stainless Steel Effect',
    swatchHex: '#BFC4CA',
    secondaryHex: '#8E949D',
    metalness: 0.9,
    roughness: 0.26,
    clearcoat: 0.0,
    clearcoatRoughness: 0.3,
    envMapIntensity: 1.05,
    anisotropy: 0.72,
    finishStyle: 'brushed-metal',
    materialClass: 'metal',
    priceDeltaKES: 5500,
  },
  gold: {
    finishName: 'Gold',
    swatchHex: '#D9B25A',
    secondaryHex: '#A68332',
    metalness: 0.94,
    roughness: 0.16,
    clearcoat: 0.18,
    clearcoatRoughness: 0.12,
    envMapIntensity: 1.25,
    anisotropy: 0.35,
    finishStyle: 'brushed-metal',
    materialClass: 'metal',
    priceDeltaKES: 16500,
  },
  'brushed-gold': {
    finishName: 'Brushed Gold',
    swatchHex: '#C9A44F',
    secondaryHex: '#96762D',
    metalness: 0.92,
    roughness: 0.28,
    clearcoat: 0.0,
    clearcoatRoughness: 0.3,
    envMapIntensity: 1.12,
    anisotropy: 0.88,
    finishStyle: 'brushed-metal',
    materialClass: 'metal',
    priceDeltaKES: 17000,
  },
  'rose-gold': {
    finishName: 'Rose Gold',
    swatchHex: '#D49B86',
    secondaryHex: '#9E6B59',
    metalness: 0.94,
    roughness: 0.18,
    clearcoat: 0.15,
    clearcoatRoughness: 0.14,
    envMapIntensity: 1.2,
    anisotropy: 0.35,
    finishStyle: 'brushed-metal',
    materialClass: 'metal',
    priceDeltaKES: 17500,
  },
  'dark-brass': {
    finishName: 'Dark Brass',
    swatchHex: '#6F5A34',
    secondaryHex: '#4A3B20',
    metalness: 0.88,
    roughness: 0.28,
    clearcoat: 0.05,
    clearcoatRoughness: 0.25,
    envMapIntensity: 1.05,
    anisotropy: 0.65,
    finishStyle: 'brushed-metal',
    materialClass: 'metal',
    priceDeltaKES: 16000,
  },
  bronze: {
    finishName: 'Bronze',
    swatchHex: '#524234',
    secondaryHex: '#352A20',
    metalness: 0.82,
    roughness: 0.34,
    clearcoat: 0.0,
    clearcoatRoughness: 0.35,
    envMapIntensity: 0.95,
    anisotropy: 0.55,
    finishStyle: 'brushed-metal',
    materialClass: 'metal',
    priceDeltaKES: 15500,
  },
  copper: {
    finishName: 'Copper',
    swatchHex: '#B86F4B',
    secondaryHex: '#844A2D',
    metalness: 0.94,
    roughness: 0.2,
    clearcoat: 0.12,
    clearcoatRoughness: 0.16,
    envMapIntensity: 1.18,
    anisotropy: 0.48,
    finishStyle: 'brushed-metal',
    materialClass: 'metal',
    priceDeltaKES: 16000,
  },
  'american-copper': {
    finishName: 'American Copper',
    swatchHex: '#A65A38',
    secondaryHex: '#71381E',
    metalness: 0.92,
    roughness: 0.26,
    clearcoat: 0.06,
    clearcoatRoughness: 0.22,
    envMapIntensity: 1.1,
    anisotropy: 0.6,
    finishStyle: 'brushed-metal',
    materialClass: 'metal',
    priceDeltaKES: 16500,
  },
  pewter: {
    finishName: 'Pewter',
    swatchHex: '#787A7C',
    secondaryHex: '#4F5154',
    metalness: 0.82,
    roughness: 0.38,
    clearcoat: 0.0,
    clearcoatRoughness: 0.4,
    envMapIntensity: 0.94,
    anisotropy: 0.45,
    finishStyle: 'brushed-metal',
    materialClass: 'metal',
    priceDeltaKES: 13000,
  },
  anthracite: {
    finishName: 'Anthracite',
    swatchHex: '#3A3D42',
    secondaryHex: '#232529',
    metalness: 0.65,
    roughness: 0.42,
    clearcoat: 0.0,
    clearcoatRoughness: 0.45,
    envMapIntensity: 0.85,
    anisotropy: 0.25,
    finishStyle: 'matte-anodized',
    materialClass: 'metal',
    priceDeltaKES: 11500,
  },
  'cast-iron': {
    finishName: 'Cast Iron',
    swatchHex: '#2C2D30',
    secondaryHex: '#191A1C',
    metalness: 0.62,
    roughness: 0.62,
    clearcoat: 0.0,
    clearcoatRoughness: 0.65,
    envMapIntensity: 0.72,
    anisotropy: 0.1,
    finishStyle: 'matte-anodized',
    materialClass: 'cast-iron',
    priceDeltaKES: 12500,
  },
  'iron-effect': {
    finishName: 'Iron Effect',
    swatchHex: '#323438',
    secondaryHex: '#1D1E21',
    metalness: 0.68,
    roughness: 0.54,
    clearcoat: 0.0,
    clearcoatRoughness: 0.58,
    envMapIntensity: 0.8,
    anisotropy: 0.2,
    finishStyle: 'matte-anodized',
    materialClass: 'cast-iron',
    priceDeltaKES: 11500,
  },
  'brushed-iron-effect': {
    finishName: 'Brushed Iron Effect',
    swatchHex: '#3B3C40',
    secondaryHex: '#222327',
    metalness: 0.74,
    roughness: 0.46,
    clearcoat: 0.0,
    clearcoatRoughness: 0.48,
    envMapIntensity: 0.88,
    anisotropy: 0.65,
    finishStyle: 'matte-anodized',
    materialClass: 'cast-iron',
    priceDeltaKES: 12000,
  },
  'matt-black': {
    finishName: 'Matt Black',
    swatchHex: '#1B1C1E',
    secondaryHex: '#34363A',
    metalness: 0.35,
    roughness: 0.65,
    clearcoat: 0.0,
    clearcoatRoughness: 0.68,
    envMapIntensity: 0.72,
    anisotropy: 0.0,
    finishStyle: 'matte-anodized',
    materialClass: 'metal',
    priceDeltaKES: 10500,
  },
  'black-gloss': {
    finishName: 'Black Gloss',
    swatchHex: '#141517',
    secondaryHex: '#43464C',
    metalness: 0.45,
    roughness: 0.1,
    clearcoat: 0.95,
    clearcoatRoughness: 0.05,
    envMapIntensity: 1.25,
    anisotropy: 0.0,
    finishStyle: 'matte-anodized',
    materialClass: 'metal',
    priceDeltaKES: 11500,
  },
  white: {
    finishName: 'White',
    swatchHex: '#F2F2EF',
    secondaryHex: '#D0D0CB',
    metalness: 0.05,
    roughness: 0.32,
    clearcoat: 0.35,
    clearcoatRoughness: 0.22,
    envMapIntensity: 0.85,
    anisotropy: 0.0,
    finishStyle: 'matte-anodized',
    materialClass: 'metal',
    priceDeltaKES: 9500,
  },
  'ceramic-white': {
    finishName: 'Ceramic White',
    swatchHex: '#F7F6F2',
    secondaryHex: '#D4D1C8',
    collarHex: '#C8CDD4',
    metalness: 0.02,
    roughness: 0.12,
    clearcoat: 0.95,
    clearcoatRoughness: 0.06,
    envMapIntensity: 1.05,
    anisotropy: 0.0,
    finishStyle: 'matte-anodized',
    materialClass: 'ceramic',
    priceDeltaKES: 13500,
  },
  oak: {
    finishName: 'Oak',
    swatchHex: '#B99164',
    secondaryHex: '#84613B',
    metalness: 0.0,
    roughness: 0.56,
    clearcoat: 0.12,
    clearcoatRoughness: 0.42,
    envMapIntensity: 0.65,
    anisotropy: 0.0,
    finishStyle: 'matte-anodized',
    materialClass: 'wood',
    priceDeltaKES: 14000,
  },
  'glass-chrome': {
    finishName: 'Glass Chrome',
    swatchHex: '#E3EEF5',
    secondaryHex: '#B4C6D4',
    collarHex: '#DCE0E6',
    metalness: 0.08,
    roughness: 0.04,
    clearcoat: 1.0,
    clearcoatRoughness: 0.02,
    envMapIntensity: 1.4,
    anisotropy: 0.0,
    finishStyle: 'brushed-metal',
    materialClass: 'glass',
    priceDeltaKES: 15500,
  },
  'glass-black-matt': {
    finishName: 'Glass Black Matt',
    swatchHex: '#E0E8EE',
    secondaryHex: '#A6B5C2',
    collarHex: '#1B1C1E',
    metalness: 0.08,
    roughness: 0.04,
    clearcoat: 1.0,
    clearcoatRoughness: 0.02,
    envMapIntensity: 1.4,
    anisotropy: 0.0,
    finishStyle: 'matte-anodized',
    materialClass: 'glass',
    priceDeltaKES: 15500,
  },
};

// [name, family, shape, backplate, detail, finishKey]
type HandleSeed = [
  string,
  string,
  HandleShape,
  HandleBackplate,
  HandleDetail,
  FinishKey
];

const HANDLE_SEEDS: HandleSeed[] = [
  // Alissa
  ['Alissa Bow Handle Brushed Nickel', 'Alissa', 'bow', 'none', 'smooth', 'brushed-nickel'],
  ['Alissa Bow Handle Chrome', 'Alissa', 'bow', 'none', 'smooth', 'chrome'],
  // Ally
  ['Ally Pull Handle Black Matt', 'Ally', 'pull', 'none', 'smooth', 'matt-black'],
  ['Ally Pull Handle White', 'Ally', 'pull', 'none', 'smooth', 'white'],
  // Anne
  ['Anne Bow Handle Pewter', 'Anne', 'bow', 'none', 'smooth', 'pewter'],
  // Antonia
  ['Antonia Bow Handle Bronze', 'Antonia', 'bow', 'none', 'smooth', 'bronze'],
  ['Antonia Bow Handle Copper', 'Antonia', 'bow', 'none', 'smooth', 'copper'],
  ['Antonia Knob Handle Bronze', 'Antonia', 'knob', 'none', 'smooth', 'bronze'],
  ['Antonia Knob Handle Copper', 'Antonia', 'knob', 'none', 'smooth', 'copper'],
  // Aria
  ['Aria Knob Handle Chrome', 'Aria', 'knob', 'none', 'smooth', 'chrome'],
  ['Aria Knob Handle Dark Brass', 'Aria', 'knob', 'none', 'smooth', 'dark-brass'],
  ['Aria Knob Handle Gold', 'Aria', 'knob', 'none', 'smooth', 'gold'],
  // Barrington Bar
  ['Barrington Bar Handle Bronze', 'Barrington', 'bar', 'none', 'ribbed', 'bronze'],
  ['Barrington Bar Handle Dark Brass', 'Barrington', 'bar', 'none', 'ribbed', 'dark-brass'],
  ['Barrington Bar Handle Dull Nickel', 'Barrington', 'bar', 'none', 'ribbed', 'dull-nickel'],
  ['Barrington Bar Handle Gold', 'Barrington', 'bar', 'none', 'ribbed', 'gold'],
  ['Barrington Bar Handle with Backplate Matt Black', 'Barrington', 'bar', 'long', 'ribbed', 'matt-black'],
  ['Barrington Bar Handle Matt Black', 'Barrington', 'bar', 'none', 'ribbed', 'matt-black'],
  ['Barrington Bar Handle Polished Nickel', 'Barrington', 'bar', 'none', 'ribbed', 'polished-nickel'],
  ['Barrington Bar Handle with Backplate Dark Brass', 'Barrington', 'bar', 'long', 'ribbed', 'dark-brass'],
  ['Barrington Bar Handle with Backplate Dull Nickel', 'Barrington', 'bar', 'long', 'ribbed', 'dull-nickel'],
  ['Barrington Bar Handle with Backplate Gold', 'Barrington', 'bar', 'long', 'ribbed', 'gold'],
  ['Barrington Bar Handle with Backplate Polished Nickel', 'Barrington', 'bar', 'long', 'ribbed', 'polished-nickel'],
  // Barrington Cup
  ['Barrington Cup Handle Bronze', 'Barrington', 'cup', 'none', 'ribbed', 'bronze'],
  ['Barrington Cup Handle Dark Brass', 'Barrington', 'cup', 'none', 'ribbed', 'dark-brass'],
  ['Barrington Cup Handle Dull Nickel', 'Barrington', 'cup', 'none', 'ribbed', 'dull-nickel'],
  ['Barrington Cup Handle Gold', 'Barrington', 'cup', 'none', 'ribbed', 'gold'],
  ['Barrington Cup Handle Matt Black', 'Barrington', 'cup', 'none', 'ribbed', 'matt-black'],
  ['Barrington Cup Handle Polished Nickel', 'Barrington', 'cup', 'none', 'ribbed', 'polished-nickel'],
  // Barrington Eclipse Ribbed
  ['Barrington Eclipse Pull Handle Ribbed Bronze', 'Barrington', 'eclipse', 'none', 'ribbed', 'bronze'],
  ['Barrington Eclipse Pull Handle Ribbed Dark Brass', 'Barrington', 'eclipse', 'none', 'ribbed', 'dark-brass'],
  ['Barrington Eclipse Pull Handle Ribbed Dull Nickel', 'Barrington', 'eclipse', 'none', 'ribbed', 'dull-nickel'],
  ['Barrington Eclipse Pull Handle Ribbed Gold', 'Barrington', 'eclipse', 'none', 'ribbed', 'gold'],
  ['Barrington Eclipse Pull Handle Ribbed Matt Black', 'Barrington', 'eclipse', 'none', 'ribbed', 'matt-black'],
  ['Barrington Eclipse Pull Handle Ribbed Polished Nickel', 'Barrington', 'eclipse', 'none', 'ribbed', 'polished-nickel'],
  // Barrington Eclipse Smooth
  ['Barrington Eclipse Pull Handle Smooth Bronze', 'Barrington', 'eclipse', 'none', 'smooth', 'bronze'],
  ['Barrington Eclipse Pull Handle Smooth Dark Brass', 'Barrington', 'eclipse', 'none', 'smooth', 'dark-brass'],
  ['Barrington Eclipse Pull Handle Smooth Dull Nickel', 'Barrington', 'eclipse', 'none', 'smooth', 'dull-nickel'],
  ['Barrington Eclipse Pull Handle Smooth Matt Black', 'Barrington', 'eclipse', 'none', 'smooth', 'matt-black'],
  ['Barrington Eclipse Pull Handle Smooth Polished Nickel', 'Barrington', 'eclipse', 'none', 'smooth', 'polished-nickel'],
  // Barrington Knob
  ['Barrington Knob Handle Bronze', 'Barrington', 'knob', 'none', 'smooth', 'bronze'],
  ['Barrington Knob Handle Dark Brass', 'Barrington', 'knob', 'none', 'smooth', 'dark-brass'],
  ['Barrington Knob Handle Gold', 'Barrington', 'knob', 'none', 'smooth', 'gold'],
  ['Barrington Knob Handle with Backplate Bronze', 'Barrington', 'knob', 'long', 'smooth', 'bronze'],
  ['Barrington Knob Handle with Backplate Dark Brass', 'Barrington', 'knob', 'long', 'smooth', 'dark-brass'],
  ['Barrington Knob Handle with Backplate Gold', 'Barrington', 'knob', 'long', 'smooth', 'gold'],
  // Barrington Reeded Knob
  ['Barrington Reeded Knob Handle Dull Nickel', 'Barrington', 'knob', 'none', 'reeded', 'dull-nickel'],
  ['Barrington Reeded Knob Handle Matt Black', 'Barrington', 'knob', 'none', 'reeded', 'matt-black'],
  ['Barrington Reeded Knob Handle Polished Nickel', 'Barrington', 'knob', 'none', 'reeded', 'polished-nickel'],
  ['Barrington Reeded Knob Handle with Backplate Dull Nickel', 'Barrington', 'knob', 'long', 'reeded', 'dull-nickel'],
  ['Barrington Reeded Knob Handle with Backplate Matt Black', 'Barrington', 'knob', 'long', 'reeded', 'matt-black'],
  ['Barrington Reeded Knob Handle with Backplate Polished Nickel', 'Barrington', 'knob', 'long', 'reeded', 'polished-nickel'],
  // Beatrice
  ['Beatrice Bow Handle Dark Brass', 'Beatrice', 'bow', 'none', 'smooth', 'dark-brass'],
  ['Beatrice Knob Handle Cast Iron', 'Beatrice', 'knob', 'none', 'smooth', 'cast-iron'],
  ['Beatrice Knob Handle Dark Brass', 'Beatrice', 'knob', 'none', 'smooth', 'dark-brass'],
  // Belgravia Bar
  ['Belgravia Bar Handle Brushed Nickel', 'Belgravia', 'bar', 'none', 'smooth', 'brushed-nickel'],
  ['Belgravia Bar Handle Dark Brass', 'Belgravia', 'bar', 'none', 'smooth', 'dark-brass'],
  ['Belgravia Bar Handle Gold', 'Belgravia', 'bar', 'none', 'smooth', 'gold'],
  ['Belgravia Bar Handle Matt Black', 'Belgravia', 'bar', 'none', 'smooth', 'matt-black'],
  ['Belgravia Bar Handle Polished Nickel', 'Belgravia', 'bar', 'none', 'smooth', 'polished-nickel'],
  // Belgravia Knob
  ['Belgravia Knob Handle Brushed Nickel', 'Belgravia', 'knob', 'none', 'smooth', 'brushed-nickel'],
  ['Belgravia Knob Handle Dark Brass', 'Belgravia', 'knob', 'none', 'smooth', 'dark-brass'],
  ['Belgravia Knob Handle Gold', 'Belgravia', 'knob', 'none', 'smooth', 'gold'],
  ['Belgravia Knob Handle Matt Black', 'Belgravia', 'knob', 'none', 'smooth', 'matt-black'],
  ['Belgravia Knob Handle Polished Nickel', 'Belgravia', 'knob', 'none', 'smooth', 'polished-nickel'],
  // Belgravia T Bar Knob
  ['Belgravia T Bar Knob Handle Brushed Nickel', 'Belgravia', 't-bar', 'none', 'smooth', 'brushed-nickel'],
  ['Belgravia T Bar Knob Handle Dark Brass', 'Belgravia', 't-bar', 'none', 'smooth', 'dark-brass'],
  ['Belgravia T Bar Knob Handle Gold', 'Belgravia', 't-bar', 'none', 'smooth', 'gold'],
  ['Belgravia T Bar Knob Handle Matt Black', 'Belgravia', 't-bar', 'none', 'smooth', 'matt-black'],
  ['Belgravia T Bar Knob Handle Polished Nickel', 'Belgravia', 't-bar', 'none', 'smooth', 'polished-nickel'],
  // Bertha & Blade
  ['Bertha Cup Handle Cast Iron', 'Bertha', 'cup', 'none', 'smooth', 'cast-iron'],
  ['Blade Bar Handle Cast Iron', 'Blade', 'bar', 'none', 'blade', 'cast-iron'],
  // Callcott Cup
  ['Callcott Cup Handle Bronze', 'Callcott', 'cup', 'none', 'smooth', 'bronze'],
  ['Callcott Cup Handle Brushed Nickel', 'Callcott', 'cup', 'none', 'smooth', 'brushed-nickel'],
  ['Callcott Cup Handle Dark Brass', 'Callcott', 'cup', 'none', 'smooth', 'dark-brass'],
  ['Callcott Cup Handle Gold', 'Callcott', 'cup', 'none', 'smooth', 'gold'],
  ['Callcott Cup Handle Matt Black', 'Callcott', 'cup', 'none', 'smooth', 'matt-black'],
  ['Callcott Cup Handle Polished Nickel', 'Callcott', 'cup', 'none', 'smooth', 'polished-nickel'],
  // Callcott Knob
  ['Callcott Knob Handle Bronze', 'Callcott', 'knob', 'none', 'smooth', 'bronze'],
  ['Callcott Knob Handle Brushed Nickel', 'Callcott', 'knob', 'none', 'smooth', 'brushed-nickel'],
  ['Callcott Knob Handle Dark Brass', 'Callcott', 'knob', 'none', 'smooth', 'dark-brass'],
  ['Callcott Knob Handle Gold', 'Callcott', 'knob', 'none', 'smooth', 'gold'],
  ['Callcott Knob Handle Matt Black', 'Callcott', 'knob', 'none', 'smooth', 'matt-black'],
  ['Callcott Knob Handle Polished Nickel', 'Callcott', 'knob', 'none', 'smooth', 'polished-nickel'],
  ['Callcott Knob Handle with Backplate Bronze', 'Callcott', 'knob', 'long', 'smooth', 'bronze'],
  ['Callcott Knob Handle with Backplate Dark Brass', 'Callcott', 'knob', 'long', 'smooth', 'dark-brass'],
  ['Callcott Knob Handle with Backplate Gold', 'Callcott', 'knob', 'long', 'smooth', 'gold'],
  ['Callcott Knob Handle with Square Backplate Brushed Nickel', 'Callcott', 'knob', 'square', 'smooth', 'brushed-nickel'],
  ['Callcott Knob Handle with Square Backplate Matt Black', 'Callcott', 'knob', 'square', 'smooth', 'matt-black'],
  ['Callcott Knob Handle with Square Backplate Polished Nickel', 'Callcott', 'knob', 'square', 'smooth', 'polished-nickel'],
  // Chloe, Cosmo, Courtney, Daisy, Darcey, Deco, Dixie, Doris, Eclipse
  ['Chloe Knob Handle Dark Brass', 'Chloe', 'knob', 'none', 'smooth', 'dark-brass'],
  ['Cosmo Knob Handle Glass Chrome', 'Cosmo', 'knob', 'none', 'glass', 'glass-chrome'],
  ['Courtney Pull Handle Black Matt', 'Courtney', 'pull', 'none', 'smooth', 'matt-black'],
  ['Courtney Pull Handle Stainless Steel Effect', 'Courtney', 'pull', 'none', 'smooth', 'stainless-steel-effect'],
  ['Daisy Bar Handle Stainless Steel', 'Daisy', 'bar', 'none', 'smooth', 'stainless-steel'],
  ['Darcey Knob Handle Glass Black Matt', 'Darcey', 'knob', 'none', 'glass', 'glass-black-matt'],
  ['Deco Cup Handle Bronze', 'Deco', 'cup', 'none', 'deco', 'bronze'],
  ['Deco Cup Handle Copper', 'Deco', 'cup', 'none', 'deco', 'copper'],
  ['Dixie Bow Handle Cast Iron', 'Dixie', 'bow', 'none', 'smooth', 'cast-iron'],
  ['Dixie Bow Handle Matt Black', 'Dixie', 'bow', 'none', 'smooth', 'matt-black'],
  ['Doris Knob Handle Pewter', 'Doris', 'knob', 'none', 'smooth', 'pewter'],
  ['Eclipse Pull Handle Smooth Gold', 'Eclipse', 'eclipse', 'none', 'smooth', 'gold'],
  // Edith, Ella, Ellie
  ['Edith Bar Handle Cast Iron', 'Edith', 'bar', 'none', 'flared', 'cast-iron'],
  ['Ella Bow Handle Copper', 'Ella', 'bow', 'none', 'smooth', 'copper'],
  ['Ella Cup Handle Chrome', 'Ella', 'cup', 'none', 'smooth', 'chrome'],
  ['Ellie Knob Handle Chrome', 'Ellie', 'knob', 'none', 'smooth', 'chrome'],
  // Eloise Knob
  ['Eloise Knob Handle American Copper', 'Eloise', 'knob', 'none', 'smooth', 'american-copper'],
  ['Eloise Knob Handle Black Gloss', 'Eloise', 'knob', 'none', 'smooth', 'black-gloss'],
  ['Eloise Knob Handle Black Matt', 'Eloise', 'knob', 'none', 'smooth', 'matt-black'],
  ['Eloise Knob Handle Brushed Gold', 'Eloise', 'knob', 'none', 'smooth', 'brushed-gold'],
  ['Eloise Knob Handle Brushed Iron Effect', 'Eloise', 'knob', 'none', 'smooth', 'brushed-iron-effect'],
  ['Eloise Knob Handle Brushed Nickel', 'Eloise', 'knob', 'none', 'smooth', 'brushed-nickel'],
  ['Eloise Knob Handle Chrome', 'Eloise', 'knob', 'none', 'smooth', 'chrome'],
  ['Eloise Knob Handle Dark Brass', 'Eloise', 'knob', 'none', 'smooth', 'dark-brass'],
  // Eloise Pull
  ['Eloise Pull Handle Black Matt', 'Eloise', 'pull', 'none', 'smooth', 'matt-black'],
  ['Eloise Pull Handle Chrome', 'Eloise', 'pull', 'none', 'smooth', 'chrome'],
  ['Eloise Pull Handle Copper', 'Eloise', 'pull', 'none', 'smooth', 'copper'],
  ['Eloise Pull Handle Dark Brass', 'Eloise', 'pull', 'none', 'smooth', 'dark-brass'],
  ['Eloise Pull Handle Gold', 'Eloise', 'pull', 'none', 'smooth', 'gold'],
  ['Eloise Pull Handle Stainless Steel', 'Eloise', 'pull', 'none', 'smooth', 'stainless-steel'],
  // Emily
  ['Emily Bar Handle Brushed Nickel', 'Emily', 'bar', 'none', 'smooth', 'brushed-nickel'],
  ['Emily Bar Handle Nickel', 'Emily', 'bar', 'none', 'smooth', 'nickel'],
  // Erin
  ['Erin Bar Handle Black Matt', 'Erin', 'bar', 'none', 'smooth', 'matt-black'],
  ['Erin Bar Handle Chrome', 'Erin', 'bar', 'none', 'smooth', 'chrome'],
  ['Erin Bar Handle Copper', 'Erin', 'bar', 'none', 'smooth', 'copper'],
  ['Erin Bar Handle Dark Brass', 'Erin', 'bar', 'none', 'smooth', 'dark-brass'],
  ['Erin Bar Handle Gold', 'Erin', 'bar', 'none', 'smooth', 'gold'],
  ['Erin Bar Handle Stainless Steel', 'Erin', 'bar', 'none', 'smooth', 'stainless-steel'],
  ['Erin Bar Handle White', 'Erin', 'bar', 'none', 'smooth', 'white'],
  // Evelyn, Evie
  ['Evelyn Bow Handle Pewter', 'Evelyn', 'bow', 'none', 'smooth', 'pewter'],
  ['Evie Bow Handle Pewter', 'Evie', 'bow', 'none', 'smooth', 'pewter'],
  // Fern
  ['Fern Knob Handle Black Matt', 'Fern', 'knob', 'none', 'smooth', 'matt-black'],
  ['Fern Knob Handle Brushed Nickel', 'Fern', 'knob', 'none', 'smooth', 'brushed-nickel'],
  ['Fern Knob Handle Chrome', 'Fern', 'knob', 'none', 'smooth', 'chrome'],
  ['Fern Knob Handle Chrome Matt', 'Fern', 'knob', 'none', 'smooth', 'chrome-matt'],
  ['Fern Knob Handle Copper', 'Fern', 'knob', 'none', 'smooth', 'copper'],
  ['Fern Knob Handle Gold', 'Fern', 'knob', 'none', 'smooth', 'gold'],
  // Grace, Harper, Humber
  ['Grace Bar Handle Stainless Steel', 'Grace', 'bar', 'none', 'smooth', 'stainless-steel'],
  ['Harper Bow Handle Pewter', 'Harper', 'bow', 'none', 'smooth', 'pewter'],
  ['Humber Cup Handle Cast Iron', 'Humber', 'cup', 'none', 'smooth', 'cast-iron'],
  // Ivy
  ['Ivy Knob Handle American Copper', 'Ivy', 'knob', 'none', 'smooth', 'american-copper'],
  ['Ivy Knob Handle Black Gloss', 'Ivy', 'knob', 'none', 'smooth', 'black-gloss'],
  ['Ivy Knob Handle Black Matt', 'Ivy', 'knob', 'none', 'smooth', 'matt-black'],
  ['Ivy Knob Handle Brushed Iron Effect', 'Ivy', 'knob', 'none', 'smooth', 'brushed-iron-effect'],
  ['Ivy Knob Handle Brushed Nickel', 'Ivy', 'knob', 'none', 'smooth', 'brushed-nickel'],
  ['Ivy Knob Handle Chrome', 'Ivy', 'knob', 'none', 'smooth', 'chrome'],
  ['Ivy Knob Handle Dark Brass', 'Ivy', 'knob', 'none', 'smooth', 'dark-brass'],
  // Jessica, Jodie, Juliet
  ['Jessica Cup Handle Dark Brass', 'Jessica', 'cup', 'none', 'smooth', 'dark-brass'],
  ['Jodie Pull Handle Black Matt', 'Jodie', 'pull', 'none', 'smooth', 'matt-black'],
  ['Jodie Pull Handle Stainless Steel Effect', 'Jodie', 'pull', 'none', 'smooth', 'stainless-steel-effect'],
  ['Juliet Knob Handle Copper', 'Juliet', 'knob', 'none', 'smooth', 'copper'],
  // Kayla
  ['Kayla Bow Handle Chrome', 'Kayla', 'bow', 'none', 'smooth', 'chrome'],
  ['Kayla Bow Handle Copper', 'Kayla', 'bow', 'none', 'smooth', 'copper'],
  ['Kayla Cup Handle Chrome', 'Kayla', 'cup', 'none', 'smooth', 'chrome'],
  ['Kayla Cup Handle Copper', 'Kayla', 'cup', 'none', 'smooth', 'copper'],
  ['Kayla Knob Handle Chrome', 'Kayla', 'knob', 'none', 'smooth', 'chrome'],
  // Kelly, Lara, Layla
  ['Kelly Bow Handle Stainless Steel', 'Kelly', 'bow', 'none', 'smooth', 'stainless-steel'],
  ['Lara Bar Handle Anthracite', 'Lara', 'bar', 'none', 'smooth', 'anthracite'],
  ['Lara Bar Handle Chrome', 'Lara', 'bar', 'none', 'smooth', 'chrome'],
  ['Layla Knob Handle Pewter', 'Layla', 'knob', 'none', 'smooth', 'pewter'],
  // Liberty Bar
  ['Liberty Bar Handle Bronze', 'Liberty', 'bar', 'none', 'smooth', 'bronze'],
  ['Liberty Bar Handle Dark Brass', 'Liberty', 'bar', 'none', 'smooth', 'dark-brass'],
  ['Liberty Bar Handle Dull Nickel', 'Liberty', 'bar', 'none', 'smooth', 'dull-nickel'],
  ['Liberty Bar Handle Gold', 'Liberty', 'bar', 'none', 'smooth', 'gold'],
  ['Liberty Bar Handle Matt Black', 'Liberty', 'bar', 'none', 'smooth', 'matt-black'],
  ['Liberty Bar Handle Polished Nickel', 'Liberty', 'bar', 'none', 'smooth', 'polished-nickel'],
  ['Liberty Bar Handle with Backplate Dark Brass', 'Liberty', 'bar', 'long', 'smooth', 'dark-brass'],
  ['Liberty Bar Handle with Backplate Dull Nickel', 'Liberty', 'bar', 'long', 'smooth', 'dull-nickel'],
  ['Liberty Bar Handle with Backplate Gold', 'Liberty', 'bar', 'long', 'smooth', 'gold'],
  ['Liberty Bar Handle with Backplate Matt Black', 'Liberty', 'bar', 'long', 'smooth', 'matt-black'],
  ['Liberty Bar Handle with Backplate Polished Nickel', 'Liberty', 'bar', 'long', 'smooth', 'polished-nickel'],
  ['Liberty Bar Handle with Square Backplates Dark Brass', 'Liberty', 'bar', 'square', 'smooth', 'dark-brass'],
  ['Liberty Bar Handle with Square Backplates Gold', 'Liberty', 'bar', 'square', 'smooth', 'gold'],
  // Lily, Lina, Lizzie, Lynn
  ['Lily Bar Handle Stainless Steel', 'Lily', 'bar', 'none', 'smooth', 'stainless-steel'],
  ['Lina Bar Handle Black Gloss', 'Lina', 'bar', 'none', 'smooth', 'black-gloss'],
  ['Lina Bar Handle Bronze', 'Lina', 'bar', 'none', 'smooth', 'bronze'],
  ['Lina Bar Handle Copper', 'Lina', 'bar', 'none', 'smooth', 'copper'],
  ['Lina Bar Handle Pewter', 'Lina', 'bar', 'none', 'smooth', 'pewter'],
  ['Lina Bar Handle Stainless Steel Effect', 'Lina', 'bar', 'none', 'smooth', 'stainless-steel-effect'],
  ['Lizzie Knob Handle Oak', 'Lizzie', 'knob', 'none', 'oak', 'oak'],
  ['Lynn Bow Handle Pewter', 'Lynn', 'bow', 'none', 'smooth', 'pewter'],
  // Maisie Bow
  ['Maisie Bow Handle American Copper', 'Maisie', 'bow', 'none', 'smooth', 'american-copper'],
  ['Maisie Bow Handle Black Matt', 'Maisie', 'bow', 'none', 'smooth', 'matt-black'],
  ['Maisie Bow Handle Chrome', 'Maisie', 'bow', 'none', 'smooth', 'chrome'],
  ['Maisie Bow Handle Copper', 'Maisie', 'bow', 'none', 'smooth', 'copper'],
  ['Maisie Bow Handle Dark Brass', 'Maisie', 'bow', 'none', 'smooth', 'dark-brass'],
  ['Maisie Bow Handle Gold', 'Maisie', 'bow', 'none', 'smooth', 'gold'],
  ['Maisie Bow Handle Pewter', 'Maisie', 'bow', 'none', 'smooth', 'pewter'],
  ['Maisie Bow Handle Stainless Steel', 'Maisie', 'bow', 'none', 'smooth', 'stainless-steel'],
  ['Maisie Bow Handle White', 'Maisie', 'bow', 'none', 'smooth', 'white'],
  // Maisie Cup
  ['Maisie Cup Handle American Copper', 'Maisie', 'cup', 'none', 'smooth', 'american-copper'],
  ['Maisie Cup Handle Black Matt', 'Maisie', 'cup', 'none', 'smooth', 'matt-black'],
  ['Maisie Cup Handle Chrome', 'Maisie', 'cup', 'none', 'smooth', 'chrome'],
  ['Maisie Cup Handle Copper', 'Maisie', 'cup', 'none', 'smooth', 'copper'],
  ['Maisie Cup Handle Dark Brass', 'Maisie', 'cup', 'none', 'smooth', 'dark-brass'],
  ['Maisie Cup Handle Gold', 'Maisie', 'cup', 'none', 'smooth', 'gold'],
  ['Maisie Cup Handle Pewter', 'Maisie', 'cup', 'none', 'smooth', 'pewter'],
  ['Maisie Cup Handle Stainless Steel', 'Maisie', 'cup', 'none', 'smooth', 'stainless-steel'],
  ['Maisie Cup Handle White', 'Maisie', 'cup', 'none', 'smooth', 'white'],
  // Maisie Knob
  ['Maisie Knob Handle American Copper', 'Maisie', 'knob', 'none', 'smooth', 'american-copper'],
  ['Maisie Knob Handle Black Matt', 'Maisie', 'knob', 'none', 'smooth', 'matt-black'],
  ['Maisie Knob Handle Chrome', 'Maisie', 'knob', 'none', 'smooth', 'chrome'],
  ['Maisie Knob Handle Copper', 'Maisie', 'knob', 'none', 'smooth', 'copper'],
  ['Maisie Knob Handle Dark Brass', 'Maisie', 'knob', 'none', 'smooth', 'dark-brass'],
  ['Maisie Knob Handle Gold', 'Maisie', 'knob', 'none', 'smooth', 'gold'],
  ['Maisie Knob Handle Pewter', 'Maisie', 'knob', 'none', 'smooth', 'pewter'],
  ['Maisie Knob Handle Stainless Steel', 'Maisie', 'knob', 'none', 'smooth', 'stainless-steel'],
  ['Maisie Knob Handle White', 'Maisie', 'knob', 'none', 'smooth', 'white'],
  // Margot
  ['Margot Bow Handle American Copper', 'Margot', 'bow', 'none', 'smooth', 'american-copper'],
  ['Margot Bow Handle Black Gloss', 'Margot', 'bow', 'none', 'smooth', 'black-gloss'],
  ['Margot Bow Handle Black Matt', 'Margot', 'bow', 'none', 'smooth', 'matt-black'],
  ['Margot Bow Handle Brushed Nickel', 'Margot', 'bow', 'none', 'smooth', 'brushed-nickel'],
  ['Margot Bow Handle Chrome', 'Margot', 'bow', 'none', 'smooth', 'chrome'],
  ['Margot Bow Handle Dark Brass', 'Margot', 'bow', 'none', 'smooth', 'dark-brass'],
  ['Margot Bow Handle Iron Effect', 'Margot', 'bow', 'none', 'smooth', 'iron-effect'],
  // Martha & Milly
  ['Martha Bow Handle Ceramic White', 'Martha', 'bow', 'none', 'ceramic', 'ceramic-white'],
  ['Martha Knob Handle Ceramic White', 'Martha', 'knob', 'none', 'ceramic', 'ceramic-white'],
  ['Milly Bow Handle Stainless Steel', 'Milly', 'bow', 'none', 'smooth', 'stainless-steel'],
  // Mira
  ['Mira Bar Handle Black Matt', 'Mira', 'bar', 'none', 'smooth', 'matt-black'],
  ['Mira Bar Handle Gold', 'Mira', 'bar', 'none', 'smooth', 'gold'],
  ['Mira Bar Handle Stainless Steel', 'Mira', 'bar', 'none', 'smooth', 'stainless-steel'],
  ['Mira Cup Handle Iron Effect', 'Mira', 'cup', 'none', 'smooth', 'iron-effect'],
  ['Mira Cup Handle Matt Black', 'Mira', 'cup', 'none', 'smooth', 'matt-black'],
  ['Mira Knob Handle Black Matt', 'Mira', 'knob', 'none', 'smooth', 'matt-black'],
  ['Mira Knob Handle Gold', 'Mira', 'knob', 'none', 'smooth', 'gold'],
  ['Mira Knob Handle Stainless Steel', 'Mira', 'knob', 'none', 'smooth', 'stainless-steel'],
  ['Mira T Bar Knob Handle Black Matt', 'Mira', 't-bar', 'none', 'smooth', 'matt-black'],
  ['Mira T Bar Knob Handle Gold', 'Mira', 't-bar', 'none', 'smooth', 'gold'],
  ['Mira T Bar Knob Handle Stainless Steel', 'Mira', 't-bar', 'none', 'smooth', 'stainless-steel'],
  // Molly, Nellie, Nora, Oakley, Pearl
  ['Molly Knob Handle Pewter', 'Molly', 'knob', 'none', 'smooth', 'pewter'],
  ['Nellie Bow Handle American Copper', 'Nellie', 'bow', 'none', 'smooth', 'american-copper'],
  ['Nellie Bow Handle Brushed Nickel', 'Nellie', 'bow', 'none', 'smooth', 'brushed-nickel'],
  ['Nellie Bow Handle Chrome', 'Nellie', 'bow', 'none', 'smooth', 'chrome'],
  ['Nellie Bow Handle Iron Effect', 'Nellie', 'bow', 'none', 'smooth', 'iron-effect'],
  ['Nora Cup Handle Pewter', 'Nora', 'cup', 'none', 'smooth', 'pewter'],
  ['Oakley Bow Handle Black Matt', 'Oakley', 'bow', 'none', 'smooth', 'matt-black'],
  ['Pearl Bar Handle Black Gloss', 'Pearl', 'bar', 'none', 'smooth', 'black-gloss'],
  ['Pearl Bar Handle Chrome', 'Pearl', 'bar', 'none', 'smooth', 'chrome'],
  // Pembrey
  ['Pembrey Bar Handle Bronze', 'Pembrey', 'bar', 'none', 'flared', 'bronze'],
  ['Pembrey Bar Handle Dark Brass', 'Pembrey', 'bar', 'none', 'flared', 'dark-brass'],
  ['Pembrey Bar Handle Gold', 'Pembrey', 'bar', 'none', 'flared', 'gold'],
  ['Pembrey Bar Handle Matt Black', 'Pembrey', 'bar', 'none', 'flared', 'matt-black'],
  ['Pembrey Bar Handle Polished Nickel', 'Pembrey', 'bar', 'none', 'flared', 'polished-nickel'],
  ['Pembrey T Bar Knob Handle Bronze', 'Pembrey', 't-bar', 'none', 'flared', 'bronze'],
  ['Pembrey T Bar Knob Handle Dark Brass', 'Pembrey', 't-bar', 'none', 'flared', 'dark-brass'],
  ['Pembrey T Bar Knob Handle Gold', 'Pembrey', 't-bar', 'none', 'flared', 'gold'],
  ['Pembrey T Bar Knob Handle Matt Black', 'Pembrey', 't-bar', 'none', 'flared', 'matt-black'],
  ['Pembrey T Bar Knob Handle Polished Nickel', 'Pembrey', 't-bar', 'none', 'flared', 'polished-nickel'],
  // Pip, Pippa, Presley, Rachel, Ruby
  ['Pip Cup Handle Cast Iron', 'Pip', 'cup', 'none', 'smooth', 'cast-iron'],
  ['Pippa Cup Handle Chrome', 'Pippa', 'cup', 'none', 'smooth', 'chrome'],
  ['Presley Knob Handle Brushed Nickel', 'Presley', 'knob', 'none', 'smooth', 'brushed-nickel'],
  ['Rachel Cup Handle Bronze', 'Rachel', 'cup', 'none', 'smooth', 'bronze'],
  ['Rachel Cup Handle Pewter', 'Rachel', 'cup', 'none', 'smooth', 'pewter'],
  ['Rachel Cup Handle Stainless Steel Effect', 'Rachel', 'cup', 'none', 'smooth', 'stainless-steel-effect'],
  ['Ruby Knob Handle Chrome', 'Ruby', 'knob', 'none', 'smooth', 'chrome'],
  // Sarah Pull
  ['Sarah Pull Handle Anthracite', 'Sarah', 'pull', 'none', 'smooth', 'anthracite'],
  ['Sarah Pull Handle Black Matt', 'Sarah', 'pull', 'none', 'smooth', 'matt-black'],
  ['Sarah Pull Handle Bronze', 'Sarah', 'pull', 'none', 'smooth', 'bronze'],
  ['Sarah Pull Handle Chrome', 'Sarah', 'pull', 'none', 'smooth', 'chrome'],
  ['Sarah Pull Handle Dark Brass', 'Sarah', 'pull', 'none', 'smooth', 'dark-brass'],
  ['Sarah Pull Handle Rose Gold', 'Sarah', 'pull', 'none', 'smooth', 'rose-gold'],
  // Sophie, Stella, Vanessa, Vivienne, Willow, Zelda, Zoey
  ['Sophie Bar Handle Stainless Steel Effect', 'Sophie', 'bar', 'none', 'smooth', 'stainless-steel-effect'],
  ['Stella Bow Handle Bronze', 'Stella', 'bow', 'none', 'smooth', 'bronze'],
  ['Stella Bow Handle Pewter', 'Stella', 'bow', 'none', 'smooth', 'pewter'],
  ['Vanessa Bar Handle Black Matt', 'Vanessa', 'bar', 'none', 'smooth', 'matt-black'],
  ['Vanessa Bar Handle Stainless Steel', 'Vanessa', 'bar', 'none', 'smooth', 'stainless-steel'],
  ['Vivienne Bar Handle Chrome', 'Vivienne', 'bar', 'none', 'smooth', 'chrome'],
  ['Vivienne Bar Handle Dark Brass', 'Vivienne', 'bar', 'none', 'smooth', 'dark-brass'],
  ['Vivienne Bar Handle Gold', 'Vivienne', 'bar', 'none', 'smooth', 'gold'],
  ['Willow Knob Handle Cast Iron', 'Willow', 'knob', 'none', 'smooth', 'cast-iron'],
  ['Zelda Bar Handle Black Matt', 'Zelda', 'bar', 'none', 'smooth', 'matt-black'],
  ['Zelda Bar Handle Chrome', 'Zelda', 'bar', 'none', 'smooth', 'chrome'],
  ['Zelda Bar Handle Copper', 'Zelda', 'bar', 'none', 'smooth', 'copper'],
  ['Zelda Bar Handle Gold', 'Zelda', 'bar', 'none', 'smooth', 'gold'],
  ['Zoey Bar Handle Anthracite', 'Zoey', 'bar', 'none', 'smooth', 'anthracite'],
  ['Zoey Bar Handle Chrome', 'Zoey', 'bar', 'none', 'smooth', 'chrome'],
];

function slugifyHandleId(name: string): string {
  return (
    'hw-' +
    name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
  );
}

const BACKPLATE_DELTA: Record<HandleBackplate, number> = {
  none: 0,
  long: 3500,
  square: 3000,
};

const HANDLE_SPECS_BY_ID = new Map<string, ResolvedHandleSpec>();

export const EXTENDED_HANDLES: HardwareFinishOption[] = HANDLE_SEEDS.map(
  ([name, family, shape, backplate, detail, finishKey], idx) => {
    const id = slugifyHandleId(name);
    const fin = FINISH_SPECS[finishKey];
    const resolved: ResolvedHandleSpec = {
      id,
      name,
      family,
      shape,
      backplate,
      detail,
      ...fin,
      priceDeltaKES: fin.priceDeltaKES + BACKPLATE_DELTA[backplate],
      silhouetteKey: `${shape}|${backplate}|${detail}`,
      isGlass: fin.materialClass === 'glass',
      isCeramic: fin.materialClass === 'ceramic',
      isWood: fin.materialClass === 'wood',
    };
    HANDLE_SPECS_BY_ID.set(id, resolved);

    return {
      id,
      name,
      finishStyle: fin.finishStyle,
      swatchHex: fin.swatchHex,
      metalness: fin.metalness,
      roughness: fin.roughness,
      priceDeltaKES: resolved.priceDeltaKES,
      isAvailable: true,
      stockNote: '',
      isCustom: false,
      sortOrder: idx + 1,
    };
  }
);

const LEGACY_SPECS: Record<string, ResolvedHandleSpec> = {
  'brushed-brass': {
    id: 'brushed-brass',
    name: 'Brushed Brass',
    family: 'Studio',
    shape: 'bar',
    backplate: 'none',
    detail: 'smooth',
    finishName: 'Brushed Brass',
    swatchHex: '#D4A853',
    secondaryHex: '#9A742B',
    metalness: 0.92,
    roughness: 0.22,
    clearcoat: 0.05,
    clearcoatRoughness: 0.22,
    envMapIntensity: 1.15,
    anisotropy: 0.75,
    finishStyle: 'brushed-metal',
    materialClass: 'metal',
    priceDeltaKES: 14000,
    silhouetteKey: 'bar|none|smooth',
    isGlass: false,
    isCeramic: false,
    isWood: false,
  },
  'matte-black': {
    id: 'matte-black',
    name: 'Matte Black Anodized',
    family: 'Studio',
    shape: 'bar',
    backplate: 'none',
    detail: 'smooth',
    finishName: 'Matte Black',
    swatchHex: '#1B1D21',
    secondaryHex: '#35383E',
    metalness: 0.55,
    roughness: 0.65,
    clearcoat: 0.0,
    clearcoatRoughness: 0.65,
    envMapIntensity: 0.75,
    anisotropy: 0.0,
    finishStyle: 'matte-anodized',
    materialClass: 'metal',
    priceDeltaKES: 9000,
    silhouetteKey: 'bar|none|smooth',
    isGlass: false,
    isCeramic: false,
    isWood: false,
  },
  'stainless-steel': {
    id: 'stainless-steel',
    name: 'Brushed Stainless',
    family: 'Studio',
    shape: 'bar',
    backplate: 'none',
    detail: 'smooth',
    finishName: 'Stainless Steel',
    swatchHex: '#C4C9D0',
    secondaryHex: '#8F959E',
    metalness: 0.94,
    roughness: 0.2,
    clearcoat: 0.0,
    clearcoatRoughness: 0.2,
    envMapIntensity: 1.12,
    anisotropy: 0.8,
    finishStyle: 'brushed-metal',
    materialClass: 'metal',
    priceDeltaKES: 0,
    silhouetteKey: 'bar|none|smooth',
    isGlass: false,
    isCeramic: false,
    isWood: false,
  },
};

export const HANDLE_TYPE_LABELS: Record<HandleShape, string> = {
  bar: 'Bar',
  bow: 'Bow',
  cup: 'Cup',
  pull: 'Pull',
  eclipse: 'Eclipse',
  knob: 'Knob',
  't-bar': 'T-Bar',
};

export function inferHandleSpecFromText(
  id: string,
  name: string,
  fallback?: HardwareFinishOption
): ResolvedHandleSpec {
  const lower = `${id} ${name}`.toLowerCase();

  let shape: HandleShape = 'bar';
  if (lower.includes('t bar') || lower.includes('t-bar')) shape = 't-bar';
  else if (lower.includes('eclipse')) shape = 'eclipse';
  else if (lower.includes('cup')) shape = 'cup';
  else if (lower.includes('bow')) shape = 'bow';
  else if (lower.includes('pull')) shape = 'pull';
  else if (lower.includes('knob')) shape = 'knob';

  let backplate: HandleBackplate = 'none';
  if (lower.includes('square backplate')) backplate = 'square';
  else if (lower.includes('backplate')) backplate = 'long';

  let detail: HandleDetail = 'smooth';
  if (lower.includes('glass')) detail = 'glass';
  else if (lower.includes('ceramic')) detail = 'ceramic';
  else if (lower.includes('oak')) detail = 'oak';
  else if (lower.includes('reeded')) detail = 'reeded';
  else if (lower.includes('deco')) detail = 'deco';
  else if (lower.includes('blade')) detail = 'blade';
  else if (lower.includes('pembrey') || lower.includes('edith')) detail = 'flared';
  else if (lower.includes('barrington') && shape !== 'knob' && !lower.includes('smooth')) {
    detail = 'ribbed';
  }

  let finKey: FinishKey = 'brushed-nickel';
  if (lower.includes('glass black')) finKey = 'glass-black-matt';
  else if (lower.includes('glass')) finKey = 'glass-chrome';
  else if (lower.includes('ceramic')) finKey = 'ceramic-white';
  else if (lower.includes('oak')) finKey = 'oak';
  else if (lower.includes('american copper')) finKey = 'american-copper';
  else if (lower.includes('rose gold')) finKey = 'rose-gold';
  else if (lower.includes('brushed gold')) finKey = 'brushed-gold';
  else if (lower.includes('gold')) finKey = 'gold';
  else if (lower.includes('dark brass')) finKey = 'dark-brass';
  else if (lower.includes('bronze')) finKey = 'bronze';
  else if (lower.includes('copper')) finKey = 'copper';
  else if (lower.includes('chrome matt')) finKey = 'chrome-matt';
  else if (lower.includes('chrome')) finKey = 'chrome';
  else if (lower.includes('polished nickel')) finKey = 'polished-nickel';
  else if (lower.includes('dull nickel')) finKey = 'dull-nickel';
  else if (lower.includes('brushed nickel')) finKey = 'brushed-nickel';
  else if (lower.includes('nickel')) finKey = 'nickel';
  else if (lower.includes('stainless steel effect')) finKey = 'stainless-steel-effect';
  else if (lower.includes('stainless')) finKey = 'stainless-steel';
  else if (lower.includes('pewter')) finKey = 'pewter';
  else if (lower.includes('anthracite')) finKey = 'anthracite';
  else if (lower.includes('cast iron')) finKey = 'cast-iron';
  else if (lower.includes('brushed iron')) finKey = 'brushed-iron-effect';
  else if (lower.includes('iron effect')) finKey = 'iron-effect';
  else if (lower.includes('black gloss')) finKey = 'black-gloss';
  else if (lower.includes('black')) finKey = 'matt-black';
  else if (lower.includes('white')) finKey = 'white';

  const fin = FINISH_SPECS[finKey];
  const swatchHex = fallback?.swatchHex || fin.swatchHex;
  const family = name.split(' ')[0] || 'Studio';

  return {
    id,
    name,
    family,
    shape,
    backplate,
    detail,
    ...fin,
    swatchHex,
    metalness: fallback?.metalness ?? fin.metalness,
    roughness: fallback?.roughness ?? fin.roughness,
    priceDeltaKES: fallback?.priceDeltaKES ?? fin.priceDeltaKES,
    silhouetteKey: `${shape}|${backplate}|${detail}`,
    isGlass: fin.materialClass === 'glass',
    isCeramic: fin.materialClass === 'ceramic',
    isWood: fin.materialClass === 'wood',
  };
}

export function resolveHandleSpec(
  idOrName?: string | null,
  hardwareList?: HardwareFinishOption[]
): ResolvedHandleSpec {
  if (idOrName) {
    const direct = HANDLE_SPECS_BY_ID.get(idOrName);
    if (direct) return direct;
    const legacy = LEGACY_SPECS[idOrName];
    if (legacy) return legacy;
    // Normalize accidental double "handle handle" or matching custom name
    const normalized = slugifyHandleId(
      idOrName.replace(/handle\s+handle/i, 'handle')
    );
    const normMatch = HANDLE_SPECS_BY_ID.get(normalized);
    if (normMatch) return normMatch;
    const customItem = hardwareList?.find((h) => h.id === idOrName);
    if (customItem) {
      return inferHandleSpecFromText(customItem.id, customItem.name, customItem);
    }
    return inferHandleSpecFromText(idOrName, idOrName);
  }
  return LEGACY_SPECS['brushed-brass'];
}
