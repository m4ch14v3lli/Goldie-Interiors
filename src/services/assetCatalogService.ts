import type { DoorProfileId } from '../data/blueprint';
import { sanitizeBlueprint } from '../data/blueprint';
import { REAL_LIFE_SCENARIOS, RealLifeScenario } from '../data/scenarios';
import {
  DOOR_PROFILES_CATALOG,
  type DoorProfileOption as CatalogDoorProfileOption,
  resolveDoorProfileSpec,
} from '../data/doorProfiles';

export type SeatingSilhouette =
  | 'curved-boucle'
  | 'saddle-wood'
  | 'velvet-brass'
  | 'wire-sled'
  | 'banquette-bench'
  | 'none';

export interface SeatingPackOption {
  id: string;
  name: string;
  subtitle: string;
  silhouette: SeatingSilhouette;
  applicableTo: string[];
  seatHex: string;
  frameHex: string;
  footrestHex?: string;
  backrest: boolean;
  seatHeightM: number;
  defaultSpacingM: number;
  maxCount: number;
  glbUrl?: string | null;
  glbYawDeg?: number;
}

export interface WardrobeOrganizerOption {
  id: string;
  name: string;
  subtitle: string;
  hangingDensity: 'light' | 'medium' | 'dense';
  garmentStyle: 'tailored-coats' | 'long-dresses' | 'casual-shirts' | 'suits-jackets';
  foldedLayers: number;
  shoeDisplay: 'angled-tiers' | 'flat-neat' | 'boutique-dual';
  includeTrouserRack: boolean;
  includeBagGallery: boolean;
  includeValetDrawers: boolean;
  garmentPalette: string[];
  glbUrl?: string | null;
}

export interface KitchenStylingOption {
  id: string;
  name: string;
  subtitle: string;
  showCookingPot: boolean;
  showUtensilCrock: boolean;
  showKnifeBlock: boolean;
  showKettle: boolean;
  showEspressoBar: boolean;
  showCuttingBoard: boolean;
  showFruitBowl: boolean;
  showSpiceJars: boolean;
  extraPlantCount: number;
  potColorHex: string;
  glbUrl?: string | null;
  secondaryGlbUrl?: string | null;
}

export type DoorProfileOption = CatalogDoorProfileOption;

export interface CatalogIndexPackMeta {
  url: string;
  label: string;
  count: number;
}

export interface CatalogIndexManifest {
  version: string;
  updatedAt: string;
  packs: Record<string, CatalogIndexPackMeta>;
}

export type CatalogObjectCategory =
  | 'chairs'
  | 'fridges'
  | 'cabinets'
  | 'cookers'
  | 'sinks'
  | 'more';

export type ObjectFinishSurface =
  | 'matte'
  | 'gloss'
  | 'brushed-metal'
  | 'wood-grain'
  | 'fabric-matte';

export interface CatalogObjectDesign {
  id: string;
  category: CatalogObjectCategory;
  styleVariant: string;
  name: string;
  subtitle: string;
  widthM: number;
  heightM: number;
  depthM: number;
  primaryHex: string;
  secondaryHex: string;
  accentHex: string;
  finishSurface: ObjectFinishSurface;
  doorProfile: DoorProfileId;
  hasGlass: boolean;
  hasBackrest: boolean;
  burnerCount: number;
  glbUrl?: string | null;
  glbYawDeg?: number;
}

export interface LoadedAssetCatalogs {
  seating: SeatingPackOption[];
  wardrobeOrganizers: WardrobeOrganizerOption[];
  kitchenStyling: KitchenStylingOption[];
  doorProfiles: DoorProfileOption[];
  objects?: CatalogObjectDesign[];
}

export const FALLBACK_SEATING_PACKS: SeatingPackOption[] = [
  {
    id: 'eames-molded-chair-glb',
    name: 'Eames Molded Shell Chair (3D GLB)',
    subtitle: 'Authentic sculpted Eames shell chair on architectural timber & wire legs',
    silhouette: 'curved-boucle',
    applicableTo: ['kitchen-island', 'peninsula', 'wardrobe-vanity'],
    seatHex: '#f4efe6',
    frameHex: '#6f4e37',
    backrest: true,
    seatHeightM: 0.62,
    defaultSpacingM: 0.68,
    maxCount: 4,
    glbUrl: '/models/eames_chair.glb',
    glbYawDeg: 0,
  },
  {
    id: 'vitra-eames-plastic-glb',
    name: 'Vitra Eames Armchair (3D GLB)',
    subtitle: 'Real 3D Vitra Eiffel base molded shell armchair for dining overhangs & vanities',
    silhouette: 'curved-boucle',
    applicableTo: ['kitchen-island', 'peninsula', 'wardrobe-vanity'],
    seatHex: '#e7e2d8',
    frameHex: '#27272a',
    backrest: true,
    seatHeightM: 0.62,
    defaultSpacingM: 0.72,
    maxCount: 4,
    glbUrl: '/models/vitra_eames_plastic_chair.glb',
    glbYawDeg: 0,
  },
  {
    id: 'elegant-upholstered-chair-glb',
    name: 'Elegant Upholstered Lounge Chair (3D GLB)',
    subtitle: 'Real 3D tailored boutique chair for walk-in dressing tables & kitchen corners',
    silhouette: 'velvet-brass',
    applicableTo: ['wardrobe-vanity', 'kitchen-island'],
    seatHex: '#8c7a6b',
    frameHex: '#2b2420',
    backrest: true,
    seatHeightM: 0.64,
    defaultSpacingM: 0.76,
    maxCount: 3,
    glbUrl: '/models/elegant_chair.glb',
    glbYawDeg: 90,
  },
  {
    id: 'taburete-hydraulic-stool-glb',
    name: 'Hydraulic Pedestal Bar Stool (3D GLB)',
    subtitle: 'Real 3D adjustable swivel island bar stool with sculpted seat & chrome footrest',
    silhouette: 'wire-sled',
    applicableTo: ['kitchen-island', 'peninsula'],
    seatHex: '#1e2024',
    frameHex: '#b8bfc7',
    backrest: true,
    seatHeightM: 0.68,
    defaultSpacingM: 0.62,
    maxCount: 4,
    glbUrl: '/models/taburete_stool.glb',
    glbYawDeg: 0,
  },
  {
    id: 'boucle-bar-stools',
    name: 'Boucle Sculpted Stools',
    subtitle: 'Curved cream boucle pads on matte espresso steel frames',
    silhouette: 'curved-boucle',
    applicableTo: ['kitchen-island', 'peninsula'],
    seatHex: '#f4efe6',
    frameHex: '#201e1c',
    backrest: true,
    seatHeightM: 0.66,
    defaultSpacingM: 0.68,
    maxCount: 4,
    glbUrl: null,
  },
  {
    id: 'walnut-saddle-stools',
    name: 'Walnut Saddle Stools',
    subtitle: 'Hand-carved solid walnut seats with brass footrests',
    silhouette: 'saddle-wood',
    applicableTo: ['kitchen-island', 'peninsula'],
    seatHex: '#6f4e37',
    frameHex: '#4a3525',
    footrestHex: '#c5a059',
    backrest: false,
    seatHeightM: 0.65,
    defaultSpacingM: 0.64,
    maxCount: 4,
    glbUrl: null,
  },
  {
    id: 'brass-velvet-chairs',
    name: 'Velvet & Brushed Brass Chairs',
    subtitle: 'Low-back olive velvet dining chairs with champagne brass legs',
    silhouette: 'velvet-brass',
    applicableTo: ['kitchen-island', 'wardrobe-vanity'],
    seatHex: '#5a6650',
    frameHex: '#c5a059',
    backrest: true,
    seatHeightM: 0.63,
    defaultSpacingM: 0.72,
    maxCount: 4,
    glbUrl: null,
  },
  {
    id: 'minimalist-wire-stools',
    name: 'Matte Black Wire Stools',
    subtitle: 'Slim architectural powder-coated wire sled stools',
    silhouette: 'wire-sled',
    applicableTo: ['kitchen-island', 'peninsula'],
    seatHex: '#27272a',
    frameHex: '#18181b',
    backrest: true,
    seatHeightM: 0.66,
    defaultSpacingM: 0.62,
    maxCount: 4,
    glbUrl: null,
  },
  {
    id: 'breakfast-bench',
    name: 'Upholstered Island Banquette',
    subtitle: 'Continuous cognac leather bench along island overhang',
    silhouette: 'banquette-bench',
    applicableTo: ['kitchen-island'],
    seatHex: '#8a5a3c',
    frameHex: '#292524',
    backrest: true,
    seatHeightM: 0.56,
    defaultSpacingM: 0.85,
    maxCount: 1,
    glbUrl: null,
  },
  {
    id: 'none',
    name: 'No Island Seating',
    subtitle: 'Keep island perimeter open for circulation',
    silhouette: 'none',
    applicableTo: ['kitchen-island', 'wardrobe-vanity', 'peninsula'],
    seatHex: '#d6d3d1',
    frameHex: '#27272a',
    backrest: false,
    seatHeightM: 0,
    defaultSpacingM: 0,
    maxCount: 0,
    glbUrl: null,
  },
];

export const FALLBACK_WARDROBE_ORGANIZERS: WardrobeOrganizerOption[] = [
  {
    id: 'tailored-boutique',
    name: 'Tailored Boutique Mix',
    subtitle: 'Blazers & coats, crisp folded knitwear, suede bags, and angled heels',
    hangingDensity: 'medium',
    garmentStyle: 'tailored-coats',
    foldedLayers: 4,
    shoeDisplay: 'angled-tiers',
    includeTrouserRack: true,
    includeBagGallery: true,
    includeValetDrawers: true,
    garmentPalette: ['#f5f1ea', '#2a2d34', '#9e8670', '#5b6757', '#d8cec0', '#7e5a46'],
    glbUrl: null,
  },
  {
    id: 'long-dress-gala',
    name: 'Evening & Long Dress Atelier',
    subtitle: 'Full-length gowns, structured evening clutches, and illuminated shoe pedestals',
    hangingDensity: 'dense',
    garmentStyle: 'long-dresses',
    foldedLayers: 3,
    shoeDisplay: 'angled-tiers',
    includeTrouserRack: false,
    includeBagGallery: true,
    includeValetDrawers: true,
    garmentPalette: ['#1f242d', '#8c3b46', '#d8c5a3', '#495850', '#efeae2', '#6b5469'],
    glbUrl: null,
  },
  {
    id: 'folded-knitwear-grid',
    name: 'Linen & Knitwear Grid',
    subtitle: 'High-density folded sweaters, linen shirts, woven baskets, and calm neutral tones',
    hangingDensity: 'light',
    garmentStyle: 'casual-shirts',
    foldedLayers: 6,
    shoeDisplay: 'flat-neat',
    includeTrouserRack: false,
    includeBagGallery: false,
    includeValetDrawers: true,
    garmentPalette: ['#ebe5dc', '#c7b8a3', '#8b9384', '#d6ccc0', '#6c645c', '#f6f3ed'],
    glbUrl: null,
  },
  {
    id: 'suit-trouser-valet',
    name: 'Executive Suit & Trouser Valet',
    subtitle: 'Double-tiered suit jackets, pull-out trouser bars, watch valet, and Oxford racks',
    hangingDensity: 'dense',
    garmentStyle: 'suits-jackets',
    foldedLayers: 3,
    shoeDisplay: 'flat-neat',
    includeTrouserRack: true,
    includeBagGallery: false,
    includeValetDrawers: true,
    garmentPalette: ['#1c2129', '#343b46', '#595550', '#e7e9ed', '#4f3e32', '#263344'],
    glbUrl: null,
  },
  {
    id: 'shoe-bag-boutique',
    name: 'Sneaker, Heel & Handbag Gallery',
    subtitle: 'Spotlight-lit bag shelves, dual angled footwear tiers, and curated capsule hanging',
    hangingDensity: 'light',
    garmentStyle: 'tailored-coats',
    foldedLayers: 3,
    shoeDisplay: 'boutique-dual',
    includeTrouserRack: false,
    includeBagGallery: true,
    includeValetDrawers: true,
    garmentPalette: ['#f2ede5', '#242426', '#a87958', '#c8b39b', '#4c5c52', '#8e4d46'],
    glbUrl: null,
  },
];

export const FALLBACK_KITCHEN_STYLING: KitchenStylingOption[] = [
  {
    id: 'lived-in-chef',
    name: 'Lived-In Chef Prep',
    subtitle: 'Extracted 3D cookware, espresso bar, cutting board, canisters, utensils & herb planter',
    showCookingPot: true,
    showUtensilCrock: true,
    showKnifeBlock: true,
    showKettle: true,
    showEspressoBar: false,
    showCuttingBoard: true,
    showFruitBowl: true,
    showSpiceJars: true,
    extraPlantCount: 1,
    potColorHex: '#b55239',
    glbUrl: '/models/extracted/atelier-countertop-espresso-styling.glb',
    secondaryGlbUrl: '/models/extracted/atelier-utensils-spice-caddy.glb',
  },
  {
    id: 'espresso-coffee-bar',
    name: 'Morning Espresso & Prep',
    subtitle: 'Extracted 3D espresso machine, ceramic cups, olive oil bottles, cutting board & herb',
    showCookingPot: false,
    showUtensilCrock: true,
    showKnifeBlock: false,
    showKettle: true,
    showEspressoBar: true,
    showCuttingBoard: true,
    showFruitBowl: true,
    showSpiceJars: false,
    extraPlantCount: 1,
    potColorHex: '#3b4d3e',
    glbUrl: '/models/extracted/atelier-countertop-espresso-styling.glb',
    secondaryGlbUrl: '/models/extracted/atelier-utensils-spice-caddy.glb',
  },
  {
    id: 'botanical-atelier',
    name: 'Botanical Warm Kitchen',
    subtitle: 'Extracted 3D ceramic vessels, canisters, spice jars, utensil caddy & potted botanicals',
    showCookingPot: true,
    showUtensilCrock: true,
    showKnifeBlock: true,
    showKettle: true,
    showEspressoBar: false,
    showCuttingBoard: true,
    showFruitBowl: true,
    showSpiceJars: true,
    extraPlantCount: 3,
    potColorHex: '#3b4c42',
    glbUrl: '/models/extracted/atelier-utensils-spice-caddy.glb',
    secondaryGlbUrl: '/models/extracted/atelier-countertop-espresso-styling.glb',
  },
  {
    id: 'minimal-architectural',
    name: 'Minimal Architectural',
    subtitle: 'Clean uncluttered quartz planes with only a sculptural bowl and single statement pot',
    showCookingPot: false,
    showUtensilCrock: false,
    showKnifeBlock: false,
    showKettle: false,
    showEspressoBar: false,
    showCuttingBoard: false,
    showFruitBowl: true,
    showSpiceJars: false,
    extraPlantCount: 1,
    potColorHex: '#27272a',
    glbUrl: null,
    secondaryGlbUrl: null,
  },
  {
    id: 'atelier-espresso-porcelain-glb',
    name: 'Atelier Espresso & Porcelain Props (3D GLB)',
    subtitle:
      'Extracted 3D espresso bar machine, ceramic cups, olive oil bottles, cookware & botanical herbs',
    showCookingPot: true,
    showUtensilCrock: false,
    showKnifeBlock: false,
    showKettle: false,
    showEspressoBar: true,
    showCuttingBoard: true,
    showFruitBowl: false,
    showSpiceJars: true,
    extraPlantCount: 1,
    potColorHex: '#2b2d2f',
    glbUrl: '/models/extracted/atelier-countertop-espresso-styling.glb',
    secondaryGlbUrl: '/models/extracted/atelier-utensils-spice-caddy.glb',
  },
  {
    id: 'sims4-countertop-microwave-glb',
    name: 'Countertop Microwave & Utensils (Extracted GLB)',
    subtitle:
      'Extracted 3D countertop compact microwave oven paired with utensils, canisters & spice rack',
    showCookingPot: true,
    showUtensilCrock: true,
    showKnifeBlock: false,
    showKettle: false,
    showEspressoBar: false,
    showCuttingBoard: true,
    showFruitBowl: false,
    showSpiceJars: true,
    extraPlantCount: 1,
    potColorHex: '#3b3834',
    glbUrl: '/models/extracted/sims4-countertop-microwave.glb',
    secondaryGlbUrl: '/models/extracted/atelier-utensils-spice-caddy.glb',
  },
];

export const FALLBACK_DOOR_PROFILES: DoorProfileOption[] = DOOR_PROFILES_CATALOG;

export const FALLBACK_OBJECT_CATALOG: CatalogObjectDesign[] = [
  {
    id: 'obj-glb-kitchen-design-set-v001',
    category: 'cabinets',
    styleVariant: 'tall-pantry-fluted',
    name: 'Atelier Kitchen Design Set v001',
    subtitle:
      'Real 3D Draco-compressed multi-material kitchen showroom suite with porcelain, cookware, lighting & appliances',
    widthM: 3.77,
    heightM: 2.4,
    depthM: 3.44,
    primaryHex: '#3b3834',
    secondaryHex: '#e6e0d6',
    accentHex: '#c5a059',
    finishSurface: 'matte',
    doorProfile: 'slab',
    hasGlass: true,
    hasBackrest: false,
    burnerCount: 0,
    glbUrl: '/models/kitchen_design_set_v001.glb',
    glbYawDeg: 0,
  },
  {
    id: 'obj-glb-atelier-french-fridge',
    category: 'fridges',
    styleVariant: 'french-door-dispenser',
    name: 'Atelier French-Door Refrigerator (Extracted GLB)',
    subtitle:
      'Extracted brushed stainless French-door fridge with lower freezer & ice/water dispenser housing',
    widthM: 0.85,
    heightM: 1.82,
    depthM: 0.64,
    primaryHex: '#b6bcc4',
    secondaryHex: '#35383e',
    accentHex: '#d4d8dd',
    finishSurface: 'brushed-metal',
    doorProfile: 'slab',
    hasGlass: false,
    hasBackrest: false,
    burnerCount: 0,
    glbUrl: '/models/extracted/atelier-french-fridge.glb',
    glbYawDeg: 0,
  },
  {
    id: 'obj-glb-atelier-double-oven',
    category: 'cookers',
    styleVariant: 'oven-microwave-tower',
    name: 'Atelier Double Oven Column (Extracted GLB)',
    subtitle:
      'Extracted 650mm tall housing with stacked convection oven, built-in microwave & timber drawers',
    widthM: 0.65,
    heightM: 2.27,
    depthM: 0.64,
    primaryHex: '#383634',
    secondaryHex: '#c4cacf',
    accentHex: '#ff8d3b',
    finishSurface: 'brushed-metal',
    doorProfile: 'slab',
    hasGlass: true,
    hasBackrest: false,
    burnerCount: 0,
    glbUrl: '/models/extracted/atelier-double-oven-tower.glb',
    glbYawDeg: 0,
  },
  {
    id: 'obj-glb-atelier-cooktop-base',
    category: 'cookers',
    styleVariant: 'freestanding-range-5burner',
    name: 'Atelier Induction Cooktop & Pots Base (Extracted GLB)',
    subtitle:
      'Extracted 4-zone glass induction cooktop dressed with cast-iron pot, skillet & base drawer bank',
    widthM: 1.13,
    heightM: 1.06,
    depthM: 0.59,
    primaryHex: '#3b3834',
    secondaryHex: '#e6e0d6',
    accentHex: '#1f2022',
    finishSurface: 'gloss',
    doorProfile: 'slab',
    hasGlass: true,
    hasBackrest: false,
    burnerCount: 4,
    glbUrl: '/models/extracted/atelier-cooktop-range-base.glb',
    glbYawDeg: 0,
  },
  {
    id: 'obj-glb-atelier-sink-prep',
    category: 'sinks',
    styleVariant: 'undermount-swan-faucet',
    name: 'Atelier Undermount Sink & Gooseneck Mixer (Extracted GLB)',
    subtitle:
      'Extracted quartz sink bay with deep stainless bowl, tall pull-down mixer tap & timber base carcass',
    widthM: 0.95,
    heightM: 1.12,
    depthM: 0.6,
    primaryHex: '#e6e0d6',
    secondaryHex: '#b9c0c7',
    accentHex: '#c5a059',
    finishSurface: 'gloss',
    doorProfile: 'slab',
    hasGlass: false,
    hasBackrest: false,
    burnerCount: 0,
    glbUrl: '/models/extracted/atelier-sink-prep-base.glb',
    glbYawDeg: 0,
  },
  {
    id: 'obj-glb-atelier-drawer-basket',
    category: 'cabinets',
    styleVariant: 'base-drawers-shaker',
    name: 'Atelier Pull-Out Chrome Basket Base (Extracted GLB)',
    subtitle:
      'Extracted 630mm open-front base cabinet fitted with pull-out wire cargo racks & ceramic tableware',
    widthM: 0.63,
    heightM: 0.85,
    depthM: 0.6,
    primaryHex: '#3b3834',
    secondaryHex: '#c2c8cf',
    accentHex: '#f0ebe2',
    finishSurface: 'matte',
    doorProfile: 'slab',
    hasGlass: false,
    hasBackrest: false,
    burnerCount: 0,
    glbUrl: '/models/extracted/atelier-drawer-basket-base.glb',
    glbYawDeg: 0,
  },
  {
    id: 'obj-glb-atelier-glass-vitrine',
    category: 'cabinets',
    styleVariant: 'wardrobe-glass',
    name: 'Atelier Glazed Upper Display Vitrine (Extracted GLB)',
    subtitle:
      'Extracted illuminated glass upper cabinet stocked with stacked bowls, mugs, plates & decanters',
    widthM: 0.85,
    heightM: 0.9,
    depthM: 0.36,
    primaryHex: '#3b3834',
    secondaryHex: '#f2ece1',
    accentHex: '#d6b06b',
    finishSurface: 'gloss',
    doorProfile: 'slab',
    hasGlass: true,
    hasBackrest: false,
    burnerCount: 0,
    glbUrl: '/models/extracted/atelier-glass-vitrine-upper.glb',
    glbYawDeg: 0,
  },
  {
    id: 'obj-glb-atelier-extractor-hood',
    category: 'more',
    styleVariant: 'chimney-hood',
    name: 'Atelier Matte Range Extractor Canopy (Extracted GLB)',
    subtitle:
      'Extracted architectural overhead range hood canopy with recessed dual grease baffles & LED strip',
    widthM: 1.06,
    heightM: 0.8,
    depthM: 0.51,
    primaryHex: '#2f3135',
    secondaryHex: '#aeb5bc',
    accentHex: '#fff2d6',
    finishSurface: 'brushed-metal',
    doorProfile: 'slab',
    hasGlass: false,
    hasBackrest: false,
    burnerCount: 0,
    glbUrl: '/models/extracted/atelier-extractor-hood.glb',
    glbYawDeg: 0,
  },
  {
    id: 'obj-glb-atelier-espresso-props',
    category: 'more',
    styleVariant: 'open-shelf-unit',
    name: 'Atelier Espresso Bar & Countertop Props (Extracted GLB)',
    subtitle:
      'Extracted espresso station, olive oil bottles, spice jars, ceramic cups & botanical herb decor',
    widthM: 0.65,
    heightM: 0.28,
    depthM: 0.25,
    primaryHex: '#26282c',
    secondaryHex: '#efe9df',
    accentHex: '#5a6b52',
    finishSurface: 'brushed-metal',
    doorProfile: 'slab',
    hasGlass: false,
    hasBackrest: false,
    burnerCount: 0,
    glbUrl: '/models/extracted/atelier-countertop-espresso-styling.glb',
    glbYawDeg: 0,
  },
  {
    id: 'obj-glb-atelier-induction-cookware',
    category: 'cookers',
    styleVariant: 'freestanding-range-5burner',
    name: 'Atelier Induction Cooktop, Pot & Skillet (Extracted GLB)',
    subtitle:
      'Extracted glass induction hob topped with cast-iron Dutch oven pot & skillet for modular counters',
    widthM: 1.06,
    heightM: 0.31,
    depthM: 0.46,
    primaryHex: '#1f2022',
    secondaryHex: '#4b4e52',
    accentHex: '#c5a059',
    finishSurface: 'gloss',
    doorProfile: 'slab',
    hasGlass: true,
    hasBackrest: false,
    burnerCount: 4,
    glbUrl: '/models/extracted/atelier-induction-cookware.glb',
    glbYawDeg: 0,
  },
  {
    id: 'obj-glb-atelier-gooseneck-faucet',
    category: 'sinks',
    styleVariant: 'undermount-swan-faucet',
    name: 'Atelier Gooseneck Pull-Down Faucet (Extracted GLB)',
    subtitle:
      'Extracted brushed stainless high-arc pull-down kitchen mixer tap ready for undermount sink decks',
    widthM: 0.36,
    heightM: 0.37,
    depthM: 0.26,
    primaryHex: '#b9c0c7',
    secondaryHex: '#8d959e',
    accentHex: '#d4d8dd',
    finishSurface: 'brushed-metal',
    doorProfile: 'slab',
    hasGlass: false,
    hasBackrest: false,
    burnerCount: 0,
    glbUrl: '/models/extracted/atelier-gooseneck-faucet.glb',
    glbYawDeg: 0,
  },
  {
    id: 'obj-glb-atelier-utensils-caddy',
    category: 'more',
    styleVariant: 'open-shelf-unit',
    name: 'Atelier Utensils, Canisters & Spice Rack (Extracted GLB)',
    subtitle:
      'Extracted cutting board prep set, coffee & cookie canisters, stoneware bowls & wall spice jars',
    widthM: 0.74,
    heightM: 0.64,
    depthM: 0.56,
    primaryHex: '#d8ccb9',
    secondaryHex: '#3b3834',
    accentHex: '#c5a059',
    finishSurface: 'matte',
    doorProfile: 'slab',
    hasGlass: false,
    hasBackrest: false,
    burnerCount: 0,
    glbUrl: '/models/extracted/atelier-utensils-spice-caddy.glb',
    glbYawDeg: 0,
  },
  {
    id: 'obj-glb-sims4-smart-fridge',
    category: 'fridges',
    styleVariant: 'french-door-dispenser',
    name: 'Stylized Smart Touchscreen Fridge (Extracted GLB)',
    subtitle:
      'Extracted matte slate-blue French-door refrigerator with illuminated touch-screen door display & ice chute',
    widthM: 1.0,
    heightM: 2.33,
    depthM: 0.85,
    primaryHex: '#505763',
    secondaryHex: '#232830',
    accentHex: '#7ec8e3',
    finishSurface: 'brushed-metal',
    doorProfile: 'slab',
    hasGlass: true,
    hasBackrest: false,
    burnerCount: 0,
    glbUrl: '/models/extracted/sims4-smart-fridge.glb',
    glbYawDeg: 0,
  },
  {
    id: 'obj-glb-sims4-countertop-microwave',
    category: 'more',
    styleVariant: 'open-shelf-unit',
    name: 'Stylized Countertop Microwave Oven (Extracted GLB)',
    subtitle:
      'Extracted compact stainless & glass countertop microwave with digital keypad for 600mm prep counters',
    widthM: 0.74,
    heightM: 0.4,
    depthM: 0.5,
    primaryHex: '#d4d8dd',
    secondaryHex: '#2b2e33',
    accentHex: '#63b3ed',
    finishSurface: 'brushed-metal',
    doorProfile: 'slab',
    hasGlass: true,
    hasBackrest: false,
    burnerCount: 0,
    glbUrl: '/models/extracted/sims4-countertop-microwave.glb',
    glbYawDeg: 0,
  },
  {
    id: 'obj-glb-sims4-range-stove',
    category: 'cookers',
    styleVariant: 'freestanding-range-5burner',
    name: 'Stylized Freestanding Range Cooker (Extracted GLB)',
    subtitle:
      'Extracted 4-burner freestanding stove with control backsplash, cast-iron grates & windowed baking oven',
    widthM: 1.0,
    heightM: 1.17,
    depthM: 0.82,
    primaryHex: '#b9c0c7',
    secondaryHex: '#202226',
    accentHex: '#e08b3e',
    finishSurface: 'brushed-metal',
    doorProfile: 'slab',
    hasGlass: true,
    hasBackrest: false,
    burnerCount: 4,
    glbUrl: '/models/extracted/sims4-range-stove.glb',
    glbYawDeg: 0,
  },
  {
    id: 'obj-glb-sims4-sink-cabinet',
    category: 'sinks',
    styleVariant: 'undermount-swan-faucet',
    name: 'Stylized Sink Counter & Gooseneck Tap (Extracted GLB)',
    subtitle:
      'Extracted apron-front kitchen sink cabinet with integrated backsplash, deep basin & high-arc mixer tap',
    widthM: 1.0,
    heightM: 1.38,
    depthM: 0.77,
    primaryHex: '#d8cfc2',
    secondaryHex: '#b9c0c7',
    accentHex: '#4f5661',
    finishSurface: 'matte',
    doorProfile: 'shaker-frame',
    hasGlass: false,
    hasBackrest: false,
    burnerCount: 0,
    glbUrl: '/models/extracted/sims4-sink-cabinet.glb',
    glbYawDeg: 0,
  },
  {
    id: 'obj-glb-sims4-base-counter',
    category: 'cabinets',
    styleVariant: 'base-drawers-shaker',
    name: 'Stylized Base Counter Cabinet (Extracted GLB)',
    subtitle:
      'Extracted modular shaker base cabinet complete with beveled quartz worktop & brass hardware',
    widthM: 1.0,
    heightM: 1.0,
    depthM: 0.77,
    primaryHex: '#505763',
    secondaryHex: '#eae5dc',
    accentHex: '#c5a059',
    finishSurface: 'matte',
    doorProfile: 'shaker-frame',
    hasGlass: false,
    hasBackrest: false,
    burnerCount: 0,
    glbUrl: '/models/extracted/sims4-base-counter.glb',
    glbYawDeg: 0,
  },
  {
    id: 'obj-glb-sims4-waterfall-counter',
    category: 'cabinets',
    styleVariant: 'base-drawers-shaker',
    name: 'Stylized Waterfall Island Counter (Extracted GLB)',
    subtitle:
      'Extracted island end counter module featuring full-height mitered waterfall stone gable drop',
    widthM: 0.81,
    heightM: 1.0,
    depthM: 1.0,
    primaryHex: '#505763',
    secondaryHex: '#eae5dc',
    accentHex: '#c5a059',
    finishSurface: 'gloss',
    doorProfile: 'shaker-frame',
    hasGlass: false,
    hasBackrest: false,
    burnerCount: 0,
    glbUrl: '/models/extracted/sims4-waterfall-counter.glb',
    glbYawDeg: 0,
  },
  {
    id: 'obj-glb-sims4-wall-cabinet',
    category: 'cabinets',
    styleVariant: 'tall-pantry-fluted',
    name: 'Stylized Double-Door Wall Cabinet (Extracted GLB)',
    subtitle:
      'Extracted upper wall storage cupboard with subtle crown molding and brushed metal pulls',
    widthM: 1.0,
    heightM: 1.0,
    depthM: 0.58,
    primaryHex: '#505763',
    secondaryHex: '#d8d2c7',
    accentHex: '#c5a059',
    finishSurface: 'matte',
    doorProfile: 'shaker-frame',
    hasGlass: false,
    hasBackrest: false,
    burnerCount: 0,
    glbUrl: '/models/extracted/sims4-wall-cabinet.glb',
    glbYawDeg: 0,
  },
  {
    id: 'obj-glb-sims4-bridge-cabinet',
    category: 'cabinets',
    styleVariant: 'tall-pantry-fluted',
    name: 'Stylized Over-Range Bridge Cabinet (Extracted GLB)',
    subtitle:
      'Extracted compact upper bridge cabinet sized for mounting above ranges, sinks & refrigerators',
    widthM: 1.0,
    heightM: 0.5,
    depthM: 0.58,
    primaryHex: '#505763',
    secondaryHex: '#d8d2c7',
    accentHex: '#c5a059',
    finishSurface: 'matte',
    doorProfile: 'shaker-frame',
    hasGlass: false,
    hasBackrest: false,
    burnerCount: 0,
    glbUrl: '/models/extracted/sims4-bridge-cabinet.glb',
    glbYawDeg: 0,
  },
  {
    id: 'obj-glb-sims4-tall-hutch',
    category: 'cabinets',
    styleVariant: 'tall-pantry-fluted',
    name: 'Stylized Tall Pantry Hutch Column (Extracted GLB)',
    subtitle:
      'Extracted floor-to-ceiling counter-depth hutch stack combining lower drawers, counter ledge & tall doors',
    widthM: 1.0,
    heightM: 2.88,
    depthM: 0.78,
    primaryHex: '#505763',
    secondaryHex: '#eae5dc',
    accentHex: '#c5a059',
    finishSurface: 'matte',
    doorProfile: 'shaker-frame',
    hasGlass: false,
    hasBackrest: false,
    burnerCount: 0,
    glbUrl: '/models/extracted/sims4-tall-hutch-cabinet.glb',
    glbYawDeg: 0,
  },
  {
    id: 'obj-glb-wardrobe-hanging-shirts',
    category: 'cabinets',
    styleVariant: 'wardrobe-open',
    name: 'Hanging Shirts Rack (Extracted GLB)',
    subtitle: 'Extracted row of 20 tailored collared hanging shirts sized for 600mm wardrobe bays',
    widthM: 0.39,
    heightM: 0.82,
    depthM: 0.42,
    primaryHex: '#dcd6cd',
    secondaryHex: '#4f4a45',
    accentHex: '#b89f82',
    finishSurface: 'matte',
    doorProfile: 'slab',
    hasGlass: false,
    hasBackrest: false,
    burnerCount: 0,
    glbUrl: '/models/extracted/wardrobe-hanging-shirts.glb',
    glbYawDeg: 0,
  },
  {
    id: 'obj-glb-wardrobe-hanging-coats',
    category: 'cabinets',
    styleVariant: 'wardrobe-glass',
    name: 'Hanging Coats & Blazers Rack (Extracted GLB)',
    subtitle: 'Extracted coat rail with wooden hangers, rail bar, and layered wool outerwear',
    widthM: 0.82,
    heightM: 1.5,
    depthM: 0.54,
    primaryHex: '#3d3935',
    secondaryHex: '#7d6958',
    accentHex: '#c8bfb3',
    finishSurface: 'matte',
    doorProfile: 'slab',
    hasGlass: false,
    hasBackrest: false,
    burnerCount: 0,
    glbUrl: '/models/extracted/wardrobe-hanging-coats.glb',
    glbYawDeg: 0,
  },
  {
    id: 'obj-glb-wardrobe-hanging-suits-long',
    category: 'cabinets',
    styleVariant: 'wardrobe-glass',
    name: 'Long Suits, Dresses & Coats (Extracted GLB)',
    subtitle: 'Extracted full-length tailored garments, gowns, and dark hanging rail frame',
    widthM: 1.12,
    heightM: 2.0,
    depthM: 0.41,
    primaryHex: '#2f2d2c',
    secondaryHex: '#8d7f71',
    accentHex: '#d5cdc2',
    finishSurface: 'matte',
    doorProfile: 'slab',
    hasGlass: false,
    hasBackrest: false,
    burnerCount: 0,
    glbUrl: '/models/extracted/wardrobe-hanging-suits-long.glb',
    glbYawDeg: 0,
  },
  {
    id: 'obj-glb-wardrobe-folded-knitwear',
    category: 'cabinets',
    styleVariant: 'wardrobe-open',
    name: 'Folded Knitwear & Handbag Stack (Extracted GLB)',
    subtitle: 'Extracted shelf display of neatly folded knit sweaters and structured leather bag',
    widthM: 0.84,
    heightM: 0.28,
    depthM: 0.24,
    primaryHex: '#cbbca8',
    secondaryHex: '#635347',
    accentHex: '#efeae2',
    finishSurface: 'matte',
    doorProfile: 'slab',
    hasGlass: false,
    hasBackrest: false,
    burnerCount: 0,
    glbUrl: '/models/extracted/wardrobe-folded-knitwear.glb',
    glbYawDeg: 0,
  },
  {
    id: 'obj-glb-wardrobe-folded-drawer-stack',
    category: 'cabinets',
    styleVariant: 'wardrobe-open',
    name: 'Folded Scarves & Apparel Stack (Extracted GLB)',
    subtitle: 'Extracted low-profile folded garment stack and drawer organizer arrangement',
    widthM: 0.84,
    heightM: 0.25,
    depthM: 0.28,
    primaryHex: '#b8aa99',
    secondaryHex: '#4f4842',
    accentHex: '#e3dcd2',
    finishSurface: 'matte',
    doorProfile: 'slab',
    hasGlass: false,
    hasBackrest: false,
    burnerCount: 0,
    glbUrl: '/models/extracted/wardrobe-folded-drawer-stack.glb',
    glbYawDeg: 0,
  },
  {
    id: 'obj-glb-wardrobe-boxes-and-bags',
    category: 'cabinets',
    styleVariant: 'wardrobe-open',
    name: 'Luxury Bags & Shoe Boxes (Extracted GLB)',
    subtitle: 'Extracted lower-shelf leather totes, lidded shoeboxes, and boutique organizer tray',
    widthM: 0.83,
    heightM: 0.36,
    depthM: 0.34,
    primaryHex: '#5c402d',
    secondaryHex: '#948676',
    accentHex: '#1f1f21',
    finishSurface: 'matte',
    doorProfile: 'slab',
    hasGlass: false,
    hasBackrest: false,
    burnerCount: 0,
    glbUrl: '/models/extracted/wardrobe-boxes-and-bags.glb',
    glbYawDeg: 0,
  },
  {
    id: 'obj-glb-wardrobe-top-hatboxes',
    category: 'cabinets',
    styleVariant: 'open-shelf-unit',
    name: 'Designer Hatboxes Stack (Extracted GLB)',
    subtitle: 'Extracted stacked linen and terracotta lidded hatboxes for top shelves & islands',
    widthM: 0.36,
    heightM: 0.3,
    depthM: 0.29,
    primaryHex: '#d9d5ce',
    secondaryHex: '#d27745',
    accentHex: '#787878',
    finishSurface: 'matte',
    doorProfile: 'slab',
    hasGlass: false,
    hasBackrest: false,
    burnerCount: 0,
    glbUrl: '/models/extracted/wardrobe-top-hatboxes.glb',
    glbYawDeg: 0,
  },
  {
    id: 'obj-glb-wardrobe-woven-basket',
    category: 'cabinets',
    styleVariant: 'open-shelf-unit',
    name: 'Woven Storage Basket & Tray (Extracted GLB)',
    subtitle: 'Extracted wide woven hamper and base tray sized for overhead wardrobe shelving',
    widthM: 0.52,
    heightM: 0.2,
    depthM: 0.37,
    primaryHex: '#c7b299',
    secondaryHex: '#8d7356',
    accentHex: '#f1ece4',
    finishSurface: 'matte',
    doorProfile: 'slab',
    hasGlass: false,
    hasBackrest: false,
    burnerCount: 0,
    glbUrl: '/models/extracted/wardrobe-woven-basket.glb',
    glbYawDeg: 0,
  },
  {
    id: 'obj-glb-wardrobe-top-storage-box',
    category: 'cabinets',
    styleVariant: 'open-shelf-unit',
    name: 'Minimalist Lidded Storage Box (Extracted GLB)',
    subtitle: 'Extracted charcoal lidded wardrobe organizer box with slim dark rim trim',
    widthM: 0.7,
    heightM: 0.22,
    depthM: 0.26,
    primaryHex: '#575757',
    secondaryHex: '#1c1c1c',
    accentHex: '#8c8c8c',
    finishSurface: 'matte',
    doorProfile: 'slab',
    hasGlass: false,
    hasBackrest: false,
    burnerCount: 0,
    glbUrl: '/models/extracted/wardrobe-top-storage-box.glb',
    glbYawDeg: 0,
  },
  {
    id: 'obj-glb-wardrobe-boutique-floral',
    category: 'more',
    styleVariant: 'open-shelf-unit',
    name: 'Boutique Floral Centerpiece (Extracted GLB)',
    subtitle: 'Extracted potted floral arrangement sized for wardrobe islands and vanity desks',
    widthM: 0.23,
    heightM: 0.24,
    depthM: 0.24,
    primaryHex: '#453629',
    secondaryHex: '#1f1f21',
    accentHex: '#d9c9ba',
    finishSurface: 'matte',
    doorProfile: 'slab',
    hasGlass: false,
    hasBackrest: false,
    burnerCount: 0,
    glbUrl: '/models/extracted/wardrobe-boutique-floral.glb',
    glbYawDeg: 0,
  },
  {
    id: 'obj-glb-kfbx-stand-mixer',
    category: 'more',
    styleVariant: 'open-shelf-unit',
    name: 'Enamel Stand Mixer (Extracted FBX)',
    subtitle: 'Extracted countertop stand mixer with stainless bowl, brushed trim, and enamel housing',
    widthM: 0.21,
    heightM: 0.36,
    depthM: 0.35,
    primaryHex: '#cc2929',
    secondaryHex: '#d8dbe0',
    accentHex: '#18181c',
    finishSurface: 'gloss',
    doorProfile: 'slab',
    hasGlass: false,
    hasBackrest: false,
    burnerCount: 0,
    glbUrl: '/models/extracted/kfbx-stand-mixer.glb',
    glbYawDeg: 0,
  },
  {
    id: 'obj-glb-kfbx-tea-set',
    category: 'more',
    styleVariant: 'open-shelf-unit',
    name: 'Ceramic Tea Set (Extracted FBX)',
    subtitle: 'Extracted 10-piece porcelain teapot, sugar bowl, teacups, saucers, and serving plates',
    widthM: 0.51,
    heightM: 0.22,
    depthM: 0.51,
    primaryHex: '#f0ebe1',
    secondaryHex: '#d8cfc0',
    accentHex: '#c5a059',
    finishSurface: 'gloss',
    doorProfile: 'slab',
    hasGlass: false,
    hasBackrest: false,
    burnerCount: 0,
    glbUrl: '/models/extracted/kfbx-tea-set.glb',
    glbYawDeg: 0,
  },
  {
    id: 'obj-glb-kfbx-fruit-bowl',
    category: 'more',
    styleVariant: 'open-shelf-unit',
    name: 'Fresh Produce Fruit Bowl (Extracted FBX)',
    subtitle: 'Extracted wide ceramic centerpiece bowl filled with red/green apples and bell peppers',
    widthM: 0.54,
    heightM: 0.22,
    depthM: 0.54,
    primaryHex: '#c4342d',
    secondaryHex: '#529e2a',
    accentHex: '#eab308',
    finishSurface: 'matte',
    doorProfile: 'slab',
    hasGlass: false,
    hasBackrest: false,
    burnerCount: 0,
    glbUrl: '/models/extracted/kfbx-fruit-bowl.glb',
    glbYawDeg: 0,
  },
  {
    id: 'obj-glb-kfbx-espresso-cup-trio',
    category: 'more',
    styleVariant: 'open-shelf-unit',
    name: 'Espresso Cup & Saucer Trio (Extracted FBX)',
    subtitle: 'Extracted trio of cream ceramic espresso cups paired with matte charcoal saucers',
    widthM: 0.52,
    heightM: 0.11,
    depthM: 0.4,
    primaryHex: '#ede8de',
    secondaryHex: '#202124',
    accentHex: '#c5a059',
    finishSurface: 'gloss',
    doorProfile: 'slab',
    hasGlass: false,
    hasBackrest: false,
    burnerCount: 0,
    glbUrl: '/models/extracted/kfbx-espresso-cup-trio.glb',
    glbYawDeg: 0,
  },
  {
    id: 'obj-glb-kfbx-canister-set',
    category: 'more',
    styleVariant: 'open-shelf-unit',
    name: 'Walnut-Lid Canister & Jar Set (Extracted FBX)',
    subtitle: 'Extracted countertop trio combining white ceramic canisters and walnut-lidded glass jar',
    widthM: 0.71,
    heightM: 0.24,
    depthM: 0.24,
    primaryHex: '#f0ede6',
    secondaryHex: '#754f30',
    accentHex: '#d6e2e5',
    finishSurface: 'matte',
    doorProfile: 'slab',
    hasGlass: true,
    hasBackrest: false,
    burnerCount: 0,
    glbUrl: '/models/extracted/kfbx-canister-set.glb',
    glbYawDeg: 0,
  },
  {
    id: 'obj-glb-kfbx-plate-stack',
    category: 'more',
    styleVariant: 'open-shelf-unit',
    name: 'Ceramic Dinner Plate Stack (Extracted FBX)',
    subtitle: 'Extracted stack of 10 glazed stoneware dinner plates for open shelving or counters',
    widthM: 0.46,
    heightM: 0.18,
    depthM: 0.46,
    primaryHex: '#ebe8e0',
    secondaryHex: '#cfc9be',
    accentHex: '#948d82',
    finishSurface: 'gloss',
    doorProfile: 'slab',
    hasGlass: false,
    hasBackrest: false,
    burnerCount: 0,
    glbUrl: '/models/extracted/kfbx-plate-stack.glb',
    glbYawDeg: 0,
  },
  {
    id: 'obj-glb-kfbx-potted-plant',
    category: 'more',
    styleVariant: 'open-shelf-unit',
    name: 'Terracotta Potted Herb Plant (Extracted FBX)',
    subtitle: 'Extracted matte terracotta planter with soil and layered botanical kitchen foliage',
    widthM: 0.28,
    heightM: 0.34,
    depthM: 0.27,
    primaryHex: '#2e5c2b',
    secondaryHex: '#b07352',
    accentHex: '#3d2a1c',
    finishSurface: 'matte',
    doorProfile: 'slab',
    hasGlass: false,
    hasBackrest: false,
    burnerCount: 0,
    glbUrl: '/models/extracted/kfbx-potted-plant.glb',
    glbYawDeg: 0,
  },
  {
    id: 'obj-glb-kfbx-carafe-blender',
    category: 'more',
    styleVariant: 'open-shelf-unit',
    name: 'Countertop Carafe & Blender (Extracted FBX)',
    subtitle: 'Extracted dark brushed-metal countertop blender pitcher and base',
    widthM: 0.25,
    heightM: 0.38,
    depthM: 0.26,
    primaryHex: '#24262b',
    secondaryHex: '#8d9299',
    accentHex: '#15161a',
    finishSurface: 'brushed-metal',
    doorProfile: 'slab',
    hasGlass: false,
    hasBackrest: false,
    burnerCount: 0,
    glbUrl: '/models/extracted/kfbx-carafe-blender.glb',
    glbYawDeg: 0,
  },
  {
    id: 'obj-glb-kfbx-cooktop-pot',
    category: 'cookers',
    styleVariant: 'freestanding-range-5burner',
    name: 'Black Glass Cooktop & Stockpot (Extracted FBX)',
    subtitle: 'Extracted wide dark-glass cooktop paired with a brushed stainless steel stockpot',
    widthM: 0.99,
    heightM: 0.24,
    depthM: 0.58,
    primaryHex: '#141518',
    secondaryHex: '#c2c5ca',
    accentHex: '#2b2d30',
    finishSurface: 'gloss',
    doorProfile: 'slab',
    hasGlass: true,
    hasBackrest: false,
    burnerCount: 4,
    glbUrl: '/models/extracted/kfbx-cooktop-pot.glb',
    glbYawDeg: 0,
  },
  {
    id: 'obj-glb-eames-chair',
    category: 'chairs',
    styleVariant: 'curved-boucle',
    name: 'Eames Molded Shell Chair',
    subtitle: 'Real 3D sculpted Eames shell chair on solid wood & steel dowel legs',
    widthM: 0.52,
    heightM: 0.82,
    depthM: 0.56,
    primaryHex: '#f4efe6',
    secondaryHex: '#6f4e37',
    accentHex: '#201e1c',
    finishSurface: 'matte',
    doorProfile: 'slab',
    hasGlass: false,
    hasBackrest: true,
    burnerCount: 0,
    glbUrl: '/models/eames_chair.glb',
    glbYawDeg: 0,
  },
  {
    id: 'obj-glb-vitra-eames-chair',
    category: 'chairs',
    styleVariant: 'curved-boucle',
    name: 'Vitra Eames Plastic Armchair',
    subtitle: 'Real 3D Vitra wrap-arm molded shell with precision wire Eiffel base',
    widthM: 0.62,
    heightM: 0.84,
    depthM: 0.6,
    primaryHex: '#ebe6dc',
    secondaryHex: '#27272a',
    accentHex: '#b8bfc7',
    finishSurface: 'matte',
    doorProfile: 'slab',
    hasGlass: false,
    hasBackrest: true,
    burnerCount: 0,
    glbUrl: '/models/vitra_eames_plastic_chair.glb',
    glbYawDeg: 0,
  },
  {
    id: 'obj-glb-elegant-chair',
    category: 'chairs',
    styleVariant: 'velvet-brass',
    name: 'Elegant Upholstered Chair',
    subtitle: 'Real 3D textured showroom boutique chair for dressing islands & dining',
    widthM: 0.68,
    heightM: 0.9,
    depthM: 0.66,
    primaryHex: '#8c7a6b',
    secondaryHex: '#2b2420',
    accentHex: '#c5a059',
    finishSurface: 'fabric-matte',
    doorProfile: 'slab',
    hasGlass: false,
    hasBackrest: true,
    burnerCount: 0,
    glbUrl: '/models/elegant_chair.glb',
    glbYawDeg: 90,
  },
  {
    id: 'obj-glb-taburete-stool',
    category: 'chairs',
    styleVariant: 'wire-sled',
    name: 'Hydraulic Pedestal Bar Stool',
    subtitle: 'Real 3D swivel kitchen island bar stool with footrest ring & textured pad',
    widthM: 0.42,
    heightM: 0.92,
    depthM: 0.42,
    primaryHex: '#23262b',
    secondaryHex: '#c2c8cf',
    accentHex: '#9ea5ad',
    finishSurface: 'brushed-metal',
    doorProfile: 'slab',
    hasGlass: false,
    hasBackrest: true,
    burnerCount: 0,
    glbUrl: '/models/taburete_stool.glb',
    glbYawDeg: 0,
  },
  {
    id: 'obj-chair-boucle',
    category: 'chairs',
    styleVariant: 'curved-boucle',
    name: 'Boucle Sculpted Bar Stool',
    subtitle: 'Curved cream boucle seat & wrap backrest on matte espresso steel legs',
    widthM: 0.48,
    heightM: 0.92,
    depthM: 0.5,
    primaryHex: '#f4efe6',
    secondaryHex: '#201e1c',
    accentHex: '#c5a059',
    finishSurface: 'fabric-matte',
    doorProfile: 'slab',
    hasGlass: false,
    hasBackrest: true,
    burnerCount: 0,
    glbUrl: null,
  },
  {
    id: 'obj-chair-walnut-saddle',
    category: 'chairs',
    styleVariant: 'saddle-wood',
    name: 'Walnut Saddle Island Stool',
    subtitle: 'Hand-carved solid walnut saddle seat with brushed brass footrest bar',
    widthM: 0.46,
    heightM: 0.66,
    depthM: 0.38,
    primaryHex: '#6f4e37',
    secondaryHex: '#4a3525',
    accentHex: '#c5a059',
    finishSurface: 'wood-grain',
    doorProfile: 'slab',
    hasGlass: false,
    hasBackrest: false,
    burnerCount: 0,
    glbUrl: null,
  },
  {
    id: 'obj-chair-velvet-brass',
    category: 'chairs',
    styleVariant: 'velvet-brass',
    name: 'Olive Velvet & Brass Chair',
    subtitle: 'Plush olive velvet upholstery paired with champagne brass frame',
    widthM: 0.52,
    heightM: 0.84,
    depthM: 0.52,
    primaryHex: '#5a6650',
    secondaryHex: '#c5a059',
    accentHex: '#c5a059',
    finishSurface: 'fabric-matte',
    doorProfile: 'slab',
    hasGlass: false,
    hasBackrest: true,
    burnerCount: 0,
    glbUrl: null,
  },
  {
    id: 'obj-fridge-french-stainless',
    category: 'fridges',
    styleVariant: 'french-door-dispenser',
    name: 'French-Door Stainless Fridge',
    subtitle: 'Double-door brushed stainless refrigerator with chilled water dispenser & upper bridge',
    widthM: 0.9,
    heightM: 2.1,
    depthM: 0.64,
    primaryHex: '#b8bfc7',
    secondaryHex: '#2b2f36',
    accentHex: '#d4d8dd',
    finishSurface: 'brushed-metal',
    doorProfile: 'slab',
    hasGlass: true,
    hasBackrest: false,
    burnerCount: 0,
    glbUrl: null,
  },
  {
    id: 'obj-fridge-obsidian-side',
    category: 'fridges',
    styleVariant: 'side-by-side-matte',
    name: 'Obsidian Matte Side-by-Side Fridge',
    subtitle: 'Architectural black stainless vertical fridge-freezer with recessed brass pulls',
    widthM: 0.92,
    heightM: 2.05,
    depthM: 0.64,
    primaryHex: '#23262b',
    secondaryHex: '#16181c',
    accentHex: '#c5a059',
    finishSurface: 'matte',
    doorProfile: 'slab',
    hasGlass: false,
    hasBackrest: false,
    burnerCount: 0,
    glbUrl: null,
  },
  {
    id: 'obj-fridge-wine-tower',
    category: 'fridges',
    styleVariant: 'glass-wine-fridge',
    name: 'Glass Beverage & Wine Column',
    subtitle: 'Illuminated smoked-glass wine chiller & cold drinks display cabinet',
    widthM: 0.6,
    heightM: 1.85,
    depthM: 0.6,
    primaryHex: '#1e2024',
    secondaryHex: '#b48a5a',
    accentHex: '#d6b06b',
    finishSurface: 'gloss',
    doorProfile: 'slab',
    hasGlass: true,
    hasBackrest: false,
    burnerCount: 0,
    glbUrl: null,
  },
  {
    id: 'obj-cabinet-shaker-base',
    category: 'cabinets',
    styleVariant: 'base-drawers-shaker',
    name: 'Shaker 3-Drawer Base Cabinet',
    subtitle: 'Recessed Shaker frame drawer bank topped with veined quartz counter',
    widthM: 0.8,
    heightM: 0.9,
    depthM: 0.6,
    primaryHex: '#6e7f6d',
    secondaryHex: '#ece8e0',
    accentHex: '#c5a059',
    finishSurface: 'matte',
    doorProfile: 'shaker-frame',
    hasGlass: false,
    hasBackrest: false,
    burnerCount: 0,
    glbUrl: null,
  },
  {
    id: 'obj-cabinet-fluted-pantry',
    category: 'cabinets',
    styleVariant: 'tall-pantry-fluted',
    name: 'Fluted Oak Tall Pantry',
    subtitle: 'Full-height vertical slatted timber larder column with slim bronze bar pull',
    widthM: 0.65,
    heightM: 2.2,
    depthM: 0.6,
    primaryHex: '#b88a5a',
    secondaryHex: '#8a623c',
    accentHex: '#b58b4c',
    finishSurface: 'wood-grain',
    doorProfile: 'fluted-reed',
    hasGlass: false,
    hasBackrest: false,
    burnerCount: 0,
    glbUrl: null,
  },
  {
    id: 'obj-cabinet-glass-vitrine',
    category: 'cabinets',
    styleVariant: 'wardrobe-glass',
    name: 'Illuminated Glass Wardrobe Bay',
    subtitle: 'Tinted bronze glass showcase with brass rail, hanging coats, and lower drawers',
    widthM: 0.8,
    heightM: 2.24,
    depthM: 0.6,
    primaryHex: '#78573d',
    secondaryHex: '#e6dfd4',
    accentHex: '#c5a059',
    finishSurface: 'wood-grain',
    doorProfile: 'shaker-frame',
    hasGlass: true,
    hasBackrest: false,
    burnerCount: 0,
    glbUrl: null,
  },
  {
    id: 'obj-cooker-oven-tower',
    category: 'cookers',
    styleVariant: 'oven-microwave-tower',
    name: 'Built-In Oven & Microwave Tower',
    subtitle: '600mm stainless convection oven with glowing cavity & integrated upper microwave',
    widthM: 0.65,
    heightM: 2.2,
    depthM: 0.6,
    primaryHex: '#262523',
    secondaryHex: '#c4cacf',
    accentHex: '#ff8d3b',
    finishSurface: 'brushed-metal',
    doorProfile: 'slab',
    hasGlass: true,
    hasBackrest: false,
    burnerCount: 0,
    glbUrl: null,
  },
  {
    id: 'obj-cooker-gas-range',
    category: 'cookers',
    styleVariant: 'freestanding-range-5burner',
    name: '5-Burner Cast-Iron Gas Range',
    subtitle: 'Heavy cast-iron trivets, central wok burner, control knobs, and wide glass oven door',
    widthM: 0.9,
    heightM: 0.9,
    depthM: 0.62,
    primaryHex: '#b8bfc7',
    secondaryHex: '#1c1d20',
    accentHex: '#d97724',
    finishSurface: 'brushed-metal',
    doorProfile: 'slab',
    hasGlass: true,
    hasBackrest: false,
    burnerCount: 5,
    glbUrl: null,
  },
  {
    id: 'obj-sink-swan-undermount',
    category: 'sinks',
    styleVariant: 'undermount-swan-faucet',
    name: 'Undermount Sink & Gooseneck Mixer',
    subtitle: 'Brushed steel deep basin set in veined quartz with arched brass gooseneck tap',
    widthM: 0.8,
    heightM: 0.9,
    depthM: 0.6,
    primaryHex: '#f4f1ea',
    secondaryHex: '#b9c0c7',
    accentHex: '#c5a059',
    finishSurface: 'gloss',
    doorProfile: 'shaker-frame',
    hasGlass: false,
    hasBackrest: false,
    burnerCount: 0,
    glbUrl: null,
  },
  {
    id: 'obj-sink-dishwasher-steel',
    category: 'sinks',
    styleVariant: 'stainless-dishwasher',
    name: 'OLED Fascia Built-In Dishwasher',
    subtitle: 'Brushed stainless upper control fascia with cabinet-integrated lower door',
    widthM: 0.65,
    heightM: 0.9,
    depthM: 0.6,
    primaryHex: '#ebe6dc',
    secondaryHex: '#bdc4cb',
    accentHex: '#3b82f6',
    finishSurface: 'brushed-metal',
    doorProfile: 'slab',
    hasGlass: false,
    hasBackrest: false,
    burnerCount: 0,
    glbUrl: null,
  },
  {
    id: 'obj-more-chimney-hood',
    category: 'more',
    styleVariant: 'chimney-hood',
    name: 'Architectural Chimney Extractor',
    subtitle: 'Tapered brushed stainless range hood with concealed LED task lighting',
    widthM: 0.9,
    heightM: 0.88,
    depthM: 0.5,
    primaryHex: '#bcc3ca',
    secondaryHex: '#26282c',
    accentHex: '#fff2d6',
    finishSurface: 'brushed-metal',
    doorProfile: 'slab',
    hasGlass: false,
    hasBackrest: false,
    burnerCount: 0,
    glbUrl: null,
  },
];

export type DeveloperCatalogPackId =
  | 'index'
  | 'objects'
  | 'layouts'
  | 'seating'
  | 'wardrobe-organizers'
  | 'kitchen-styling'
  | 'door-profiles';

export interface DeveloperCatalogBundle {
  storage: string;
  developerEmail: string;
  packs: Record<DeveloperCatalogPackId, unknown>;
  designCatalogs: LoadedAssetCatalogs;
  layouts: RealLifeScenario[];
}

function parseLayoutsArray(raw: unknown): RealLifeScenario[] | null {
  const items = (raw as { items?: unknown })?.items;
  if (!Array.isArray(items) || items.length === 0) return null;

  const parsed: RealLifeScenario[] = [];
  for (const entry of items) {
    if (!entry || typeof entry !== 'object') continue;
    const rec = entry as Record<string, unknown>;
    const sanitizedBp = sanitizeBlueprint(rec.blueprint);
    if (!sanitizedBp) continue;

    parsed.push({
      id: String(rec.id || sanitizedBp.id),
      title: String(rec.title || sanitizedBp.title),
      subtitle: String(rec.subtitle || sanitizedBp.detectedSummary || ''),
      category: sanitizedBp.category,
      neighborhoodTag: String(rec.neighborhoodTag || 'Curated Layout'),
      roomSpanText: String(
        rec.roomSpanText || `${sanitizedBp.mainWallMeters.toFixed(1)}m ${sanitizedBp.shape}`
      ),
      imageUrl: typeof rec.imageUrl === 'string' ? rec.imageUrl : undefined,
      blueprint: {
        ...sanitizedBp,
        source: 'preset-custom',
      },
      cabinetMaterialId: String(rec.cabinetMaterialId || 'supagloss-white'),
      counterMaterialId: String(rec.counterMaterialId || 'white-quartz'),
      hardwareFinishId: String(rec.hardwareFinishId || 'brushed-brass'),
    });
  }

  return parsed.length > 0 ? parsed : null;
}

function extractPackItems<T>(raw: unknown, fallback: T[]): T[] {
  const items = (raw as { items?: unknown })?.items;
  return Array.isArray(items) && items.length > 0 ? (items as T[]) : fallback;
}

export function getDefaultDesignAssetCatalogs(): LoadedAssetCatalogs {
  return {
    seating: FALLBACK_SEATING_PACKS,
    wardrobeOrganizers: FALLBACK_WARDROBE_ORGANIZERS,
    kitchenStyling: FALLBACK_KITCHEN_STYLING,
    doorProfiles: FALLBACK_DOOR_PROFILES,
    objects: FALLBACK_OBJECT_CATALOG,
  };
}

export async function fetchAllDesignAssetCatalogs(): Promise<LoadedAssetCatalogs> {
  return getDefaultDesignAssetCatalogs();
}

export async function fetchLayoutScenariosCatalog(): Promise<RealLifeScenario[]> {
  return REAL_LIFE_SCENARIOS;
}

export async function fetchDeveloperCatalogBundle(
  idToken: string
): Promise<DeveloperCatalogBundle> {
  const res = await fetch('/api/dev/catalog', {
    method: 'GET',
    headers: {
      Authorization: `Bearer ${idToken}`,
    },
    cache: 'no-store',
  });

  const body = (await res.json().catch(() => ({}))) as {
    error?: string;
    storage?: string;
    developerEmail?: string;
    packs?: Record<string, unknown>;
  };

  if (!res.ok) {
    throw new Error(body.error || `Failed to load developer catalog (HTTP ${res.status})`);
  }

  const rawPacks = body.packs || {};
  const packs: Record<DeveloperCatalogPackId, unknown> = {
    index: rawPacks.index ?? {},
    objects: rawPacks.objects ?? { version: '1.0.0', items: FALLBACK_OBJECT_CATALOG },
    layouts: rawPacks.layouts ?? { version: '1.0.0', items: [] },
    seating: rawPacks.seating ?? { version: '1.0.0', items: FALLBACK_SEATING_PACKS },
    'wardrobe-organizers':
      rawPacks['wardrobe-organizers'] ?? {
        version: '1.0.0',
        items: FALLBACK_WARDROBE_ORGANIZERS,
      },
    'kitchen-styling':
      rawPacks['kitchen-styling'] ?? {
        version: '1.0.0',
        items: FALLBACK_KITCHEN_STYLING,
      },
    'door-profiles':
      rawPacks['door-profiles'] ?? {
        version: '1.0.0',
        items: FALLBACK_DOOR_PROFILES,
      },
  };

  return {
    storage: body.storage || 'developer-catalog/',
    developerEmail: body.developerEmail || '',
    packs,
    designCatalogs: {
      seating: extractPackItems(packs.seating, FALLBACK_SEATING_PACKS),
      wardrobeOrganizers: extractPackItems(
        packs['wardrobe-organizers'],
        FALLBACK_WARDROBE_ORGANIZERS
      ),
      kitchenStyling: extractPackItems(
        packs['kitchen-styling'],
        FALLBACK_KITCHEN_STYLING
      ),
      doorProfiles: extractPackItems(packs['door-profiles'], FALLBACK_DOOR_PROFILES),
      objects: extractPackItems(packs.objects, FALLBACK_OBJECT_CATALOG),
    },
    layouts: parseLayoutsArray(packs.layouts) ?? REAL_LIFE_SCENARIOS,
  };
}

export async function saveDeveloperCatalogPack(
  idToken: string,
  packId: DeveloperCatalogPackId,
  data: unknown
): Promise<unknown> {
  const res = await fetch(`/api/dev/catalog/${encodeURIComponent(packId)}`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${idToken}`,
    },
    body: JSON.stringify(data),
  });

  const body = (await res.json().catch(() => ({}))) as {
    error?: string;
    data?: unknown;
  };
  if (!res.ok) {
    throw new Error(body.error || `Failed to save catalog pack (HTTP ${res.status})`);
  }
  return body.data ?? data;
}

export function resolveSeatingPack(
  id: string | undefined,
  catalog: SeatingPackOption[] = FALLBACK_SEATING_PACKS
): SeatingPackOption {
  return (
    catalog.find((p) => p.id === id) ||
    FALLBACK_SEATING_PACKS.find((p) => p.id === id) ||
    catalog[0] ||
    FALLBACK_SEATING_PACKS[0]
  );
}

export function resolveWardrobeOrganizer(
  id: string | undefined,
  catalog: WardrobeOrganizerOption[] = FALLBACK_WARDROBE_ORGANIZERS
): WardrobeOrganizerOption {
  return (
    catalog.find((p) => p.id === id) ||
    FALLBACK_WARDROBE_ORGANIZERS.find((p) => p.id === id) ||
    catalog[0] ||
    FALLBACK_WARDROBE_ORGANIZERS[0]
  );
}

export function resolveKitchenStyling(
  id: string | undefined,
  catalog: KitchenStylingOption[] = FALLBACK_KITCHEN_STYLING
): KitchenStylingOption {
  return (
    catalog.find((p) => p.id === id) ||
    FALLBACK_KITCHEN_STYLING.find((p) => p.id === id) ||
    catalog[0] ||
    FALLBACK_KITCHEN_STYLING[0]
  );
}

export function resolveDoorProfile(
  id: string | undefined,
  catalog: DoorProfileOption[] = FALLBACK_DOOR_PROFILES
): DoorProfileOption {
  return resolveDoorProfileSpec(id, catalog);
}
