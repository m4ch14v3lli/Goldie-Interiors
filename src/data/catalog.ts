import { RoomBlueprint, getBlueprintMetrics } from './blueprint';
import { EXTENDED_COUNTER_MATERIALS } from './worktops';
import { EXTENDED_DOOR_COLORS } from './doorColors';
import { EXTENDED_HANDLES } from './handles';

export type LayoutId = 'l-shape' | 'u-shape' | 'island' | 'wardrobe';

export type CabinetMaterialId = string;

export type CounterMaterialId = string;

export type HardwareFinishId = string;

export type CameraPresetId = 'overview' | 'detail' | 'plan';

export interface LayoutOption {
  id: LayoutId;
  name: string;
  shortLabel: string;
  category: 'Kitchen' | 'Wardrobe';
  summary: string;
  idealRoomSize: string;
  baseRatePerMeterKES: number;
  depthMeters: number;
  heightMeters: number;
  multiplier: number;
  defaultLength: number;
  features: string[];
}

export interface CabinetMaterialOption {
  id: CabinetMaterialId;
  name: string;
  shortName: string;
  brandCode: string;
  origin: string;
  finishType: 'High-Gloss UV' | 'Textured Melamine' | 'Super-Matte Acrylic';
  priceMultiplier: number;
  swatchHex: string;
  secondaryHex: string;
  roughness: number;
  metalness: number;
  clearcoat: number;
  clearcoatRoughness: number;
  description: string;
  isAvailable: boolean;
  stockNote: string;
  isCustom: boolean;
  sortOrder: number;
}

export interface CounterMaterialOption {
  id: CounterMaterialId;
  name: string;
  shortName: string;
  slabThickness: string;
  stonePattern: 'veined' | 'granite';
  pricePerMeterKES: number;
  swatchHex: string;
  veinHex: string;
  roughness: number;
  clearcoat: number;
  description: string;
  isAvailable: boolean;
  stockNote: string;
  isCustom: boolean;
  sortOrder: number;
}

export interface HardwareFinishOption {
  id: HardwareFinishId;
  name: string;
  finishStyle: 'brushed-metal' | 'matte-anodized';
  swatchHex: string;
  metalness: number;
  roughness: number;
  priceDeltaKES: number;
  isAvailable: boolean;
  stockNote: string;
  isCustom: boolean;
  sortOrder: number;
}

export interface WhiteLabelConfig {
  studioName: string;
  cityTag: string;
  whatsappNumber: string;
  baseRateFactor: number;
  rangeSpreadPercent: number;
  fabricationWeeks: string;
}

export interface StudioSecurityConfig {
  pinEnabled: boolean;
  pinHash: string;
}

export interface AdminUserRecord {
  uid: string;
  email: string;
  label: string;
  addedBy: string;
  createdAt?: string;
}

export interface CapturedLead {
  id: string;
  fullName: string;
  whatsapp: string;
  estate: string;
  timeline: string;
  layoutName: string;
  wallLengthMeters: number;
  cabinetMaterialName: string;
  counterMaterialName: string;
  hardwareName: string;
  minKES: number;
  maxKES: number;
  createdAt: string;
}

export const LAYOUT_OPTIONS: LayoutOption[] = [
  {
    id: 'l-shape',
    name: 'L-Shape Kitchen',
    shortLabel: 'L-Shape',
    category: 'Kitchen',
    summary: 'Corner return run with tall fridge/oven tower, sink zone & 4-burner hob.',
    idealRoomSize: '2.4m – 5.5m main wall + 1.8m corner return',
    baseRatePerMeterKES: 86000,
    depthMeters: 0.6,
    heightMeters: 2.35,
    multiplier: 1.24,
    defaultLength: 3.6,
    features: [
      '600mm modular base & overhead bays',
      'Tall appliance & pantry tower',
      'Corner carousel storage unit',
      'Under-cabinet warm LED task strip',
    ],
  },
  {
    id: 'u-shape',
    name: 'U-Shape Kitchen',
    shortLabel: 'U-Shape',
    category: 'Kitchen',
    summary: 'Three-wall chef wrap-around maximizing counter prep space & twin returns.',
    idealRoomSize: '3.0m – 6.0m center wall + dual 2.0m side wings',
    baseRatePerMeterKES: 92000,
    depthMeters: 0.6,
    heightMeters: 2.35,
    multiplier: 1.48,
    defaultLength: 4.0,
    features: [
      'Continuous 3-wall wrap-around worktop',
      'Twin corner blind-cabinet optimizers',
      'Dedicated sink wing & breakfast overhang',
      'Soft-close full-extension pot drawers',
    ],
  },
  {
    id: 'island',
    name: 'Island Kitchen',
    shortLabel: 'Island',
    category: 'Kitchen',
    summary: 'Full-height back wall run paired with a waterfall entertainment island.',
    idealRoomSize: '3.2m – 6.0m main wall + 2.0m center island',
    baseRatePerMeterKES: 96000,
    depthMeters: 0.65,
    heightMeters: 2.4,
    multiplier: 1.52,
    defaultLength: 4.2,
    features: [
      'Waterfall stone island with bar seating',
      'Flush floor-to-ceiling tall cabinetry wall',
      'Integrated extractor & induction hob',
      'Concealed cutlery & spice pull-outs',
    ],
  },
  {
    id: 'wardrobe',
    name: 'Walk-in Wardrobe',
    shortLabel: 'Wardrobe',
    category: 'Wardrobe',
    summary: 'Floor-to-ceiling bespoke dressing suite with hanging bays, drawers & center island.',
    idealRoomSize: '2.4m – 6.0m dressing wall + optional accessories',
    baseRatePerMeterKES: 78000,
    depthMeters: 0.6,
    heightMeters: 2.4,
    multiplier: 1.18,
    defaultLength: 3.8,
    features: [
      'Double & long-dress illuminated hanging rails',
      'Soft-close jewelry & watch drawer stack',
      'Angled shoe display & top luggage loft',
      'Tinted glass showcase doors & center chest',
    ],
  },
];

export const CABINET_MATERIALS: CabinetMaterialOption[] = [
  ...EXTENDED_DOOR_COLORS,
  {
    id: 'supagloss-white',
    name: 'PG Bison SupaGloss White',
    shortName: 'SupaGloss White',
    brandCode: 'PG-SG-01 Arctic',
    origin: 'PG Bison Kenya · Athi River',
    finishType: 'High-Gloss UV',
    priceMultiplier: 1.14,
    swatchHex: '#F5F6F8',
    secondaryHex: '#E2E5EC',
    roughness: 0.08,
    metalness: 0.04,
    clearcoat: 1.0,
    clearcoatRoughness: 0.06,
    description: 'Mirror-like UV-cured high-gloss MDF board with 2mm laser PVC edge-banding.',
    isAvailable: true,
    stockNote: '',
    isCustom: false,
    sortOrder: 51,
  },
  {
    id: 'rustic-oak',
    name: 'Rustic Oak Melamine',
    shortName: 'Rustic Oak',
    brandCode: 'PG-ML-42 Savannah Oak',
    origin: 'PG Bison Kenya · Athi River',
    finishType: 'Textured Melamine',
    priceMultiplier: 1.0,
    swatchHex: '#B68352',
    secondaryHex: '#8C5E34',
    roughness: 0.58,
    metalness: 0.03,
    clearcoat: 0.12,
    clearcoatRoughness: 0.5,
    description: 'Tactile timber-pore MelaWood board resistant to Nairobi humidity and scratches.',
    isAvailable: true,
    stockNote: '',
    isCustom: false,
    sortOrder: 52,
  },
  {
    id: 'matte-charcoal',
    name: 'Matte Charcoal',
    shortName: 'Matte Charcoal',
    brandCode: 'PG-SM-88 Anthracite',
    origin: 'PG Bison SupaMatt Range',
    finishType: 'Super-Matte Acrylic',
    priceMultiplier: 1.18,
    swatchHex: '#2A2D34',
    secondaryHex: '#1C1E24',
    roughness: 0.82,
    metalness: 0.08,
    clearcoat: 0.05,
    clearcoatRoughness: 0.8,
    description: 'Anti-fingerprint soft-touch dark charcoal face with matching matte ABS edging.',
    isAvailable: true,
    stockNote: '',
    isCustom: false,
    sortOrder: 53,
  },
  {
    id: 'sahara-walnut',
    name: 'Sahara Walnut Melamine',
    shortName: 'Sahara Walnut',
    brandCode: 'PG-ML-64 Rift Walnut',
    origin: 'PG Bison Architectural Series',
    finishType: 'Textured Melamine',
    priceMultiplier: 1.06,
    swatchHex: '#684731',
    secondaryHex: '#462D1D',
    roughness: 0.52,
    metalness: 0.04,
    clearcoat: 0.18,
    clearcoatRoughness: 0.4,
    description: 'Rich straight-grain East African walnut tone for warm architectural joinery.',
    isAvailable: true,
    stockNote: '',
    isCustom: false,
    sortOrder: 54,
  },
];

export const COUNTER_MATERIALS: CounterMaterialOption[] =
  EXTENDED_COUNTER_MATERIALS;

export const HARDWARE_FINISHES: HardwareFinishOption[] = [
  ...EXTENDED_HANDLES,
  {
    id: 'brushed-brass',
    name: 'Brushed Brass',
    finishStyle: 'brushed-metal',
    swatchHex: '#D4A853',
    metalness: 0.92,
    roughness: 0.22,
    priceDeltaKES: 14000,
    isAvailable: true,
    stockNote: '',
    isCustom: false,
    sortOrder: 277,
  },
  {
    id: 'matte-black',
    name: 'Matte Black Anodized',
    finishStyle: 'matte-anodized',
    swatchHex: '#1B1D21',
    metalness: 0.55,
    roughness: 0.65,
    priceDeltaKES: 9000,
    isAvailable: true,
    stockNote: '',
    isCustom: false,
    sortOrder: 278,
  },
  {
    id: 'stainless-steel',
    name: 'Brushed Stainless',
    finishStyle: 'brushed-metal',
    swatchHex: '#C4C9D0',
    metalness: 0.94,
    roughness: 0.2,
    priceDeltaKES: 0,
    isAvailable: true,
    stockNote: '',
    isCustom: false,
    sortOrder: 279,
  },
];

export const KENYAN_ESTATES = [
  'Kilimani / Kileleshwa',
  'Westlands / Parklands',
  'Karen / Langata',
  'Runda / Gigiri / Muthaiga',
  'Lavington / Riverside',
  'Kiambu Road / Ridgeways',
  'Syokimau / Athi River',
  'Ruaka / Lower Kabete',
  'Mombasa / Nyali',
  'Other Kenya Location',
];

export const DEFAULT_WHITE_LABEL: WhiteLabelConfig = {
  studioName: 'KaziSpace Joinery',
  cityTag: 'Nairobi · Industrial Area & Westlands Showroom',
  whatsappNumber: '254712345678',
  baseRateFactor: 1.0,
  rangeSpreadPercent: 15,
  fabricationWeeks: '3–4 Weeks',
};

export interface LiveCatalogLookup {
  boards?: CabinetMaterialOption[];
  stones?: CounterMaterialOption[];
  hardware?: HardwareFinishOption[];
}

export interface QuoteBreakdown {
  minKES: number;
  maxKES: number;
  midpointKES: number;
  boardCountSheets: number;
  moduleCount: number;
  effectiveRunMeters: number;
  countertopLengthMeters: number;
  carcassAndFrontsKES: number;
  countertopSlabKES: number;
  hardwarePackageKES: number;
  installationAndDeliveryKES: number;
}

export function calculateQuoteBreakdown(
  layoutId: LayoutId,
  wallLengthMeters: number,
  cabinetMatId: CabinetMaterialId,
  counterMatId: CounterMaterialId,
  hardwareId: HardwareFinishId,
  whiteLabel: WhiteLabelConfig,
  catalog?: LiveCatalogLookup,
  customBlueprint?: RoomBlueprint | null
): QuoteBreakdown {
  const boards =
    catalog?.boards && catalog.boards.length > 0 ? catalog.boards : CABINET_MATERIALS;
  const stones =
    catalog?.stones && catalog.stones.length > 0 ? catalog.stones : COUNTER_MATERIALS;
  const hardwareList =
    catalog?.hardware && catalog.hardware.length > 0
      ? catalog.hardware
      : HARDWARE_FINISHES;

  const layout = LAYOUT_OPTIONS.find((l) => l.id === layoutId) || LAYOUT_OPTIONS[0];
  const cabMat = boards.find((m) => m.id === cabinetMatId) || boards[0];
  const counterMat = stones.find((c) => c.id === counterMatId) || stones[0];
  const hardware = hardwareList.find((h) => h.id === hardwareId) || hardwareList[0];

  const bpMetrics = customBlueprint ? getBlueprintMetrics(customBlueprint) : null;
  const effectiveRunMeters = bpMetrics
    ? bpMetrics.effectiveRunMeters
    : Number((wallLengthMeters * layout.multiplier).toFixed(1));
  const moduleCount = bpMetrics
    ? bpMetrics.moduleCount
    : Math.max(4, Math.round(effectiveRunMeters / 0.6));
  const boardCountSheets = Math.max(6, Math.round(moduleCount * 1.65));

  const rawCarcassKES = bpMetrics
    ? effectiveRunMeters *
      layout.baseRatePerMeterKES *
      cabMat.priceMultiplier *
      whiteLabel.baseRateFactor
    : wallLengthMeters *
      layout.baseRatePerMeterKES *
      layout.multiplier *
      cabMat.priceMultiplier *
      whiteLabel.baseRateFactor;

  const countertopLengthMeters = bpMetrics
    ? bpMetrics.countertopLengthMeters
    : layoutId === 'wardrobe'
    ? Number(Math.max(1.2, wallLengthMeters * 0.45).toFixed(1))
    : Number((effectiveRunMeters * 0.85).toFixed(1));

  const rawCountertopKES =
    countertopLengthMeters * counterMat.pricePerMeterKES * whiteLabel.baseRateFactor;

  const rawHardwareKES =
    (moduleCount * 4400 + hardware.priceDeltaKES) * whiteLabel.baseRateFactor;

  const rawInstallKES = Math.round((rawCarcassKES + rawCountertopKES) * 0.11);

  const midpointKES = Math.round(
    rawCarcassKES + rawCountertopKES + rawHardwareKES + rawInstallKES
  );

  const halfSpread = whiteLabel.rangeSpreadPercent / 200;
  const minKES = Math.round((midpointKES * (1 - halfSpread)) / 5000) * 5000;
  const maxKES = Math.round((midpointKES * (1 + halfSpread)) / 5000) * 5000;

  return {
    minKES,
    maxKES,
    midpointKES,
    boardCountSheets,
    moduleCount,
    effectiveRunMeters,
    countertopLengthMeters,
    carcassAndFrontsKES: Math.round(rawCarcassKES / 1000) * 1000,
    countertopSlabKES: Math.round(rawCountertopKES / 1000) * 1000,
    hardwarePackageKES: Math.round(rawHardwareKES / 1000) * 1000,
    installationAndDeliveryKES: Math.round(rawInstallKES / 1000) * 1000,
  };
}

export interface QuoteCartItem {
  id: string;
  layoutId: LayoutId;
  wallLengthMeters: number;
  cabinetMaterialId: CabinetMaterialId;
  counterMaterialId: CounterMaterialId;
  hardwareFinishId: HardwareFinishId;
  doorProfileId?: string;
  quantity: number;
  addedAt: string;
  blueprint?: RoomBlueprint | null;
}

export function aggregateCartQuote(
  items: QuoteCartItem[],
  whiteLabel: WhiteLabelConfig,
  catalog?: LiveCatalogLookup
): QuoteBreakdown {
  if (items.length === 0) {
    return {
      minKES: 0,
      maxKES: 0,
      midpointKES: 0,
      boardCountSheets: 0,
      moduleCount: 0,
      effectiveRunMeters: 0,
      countertopLengthMeters: 0,
      carcassAndFrontsKES: 0,
      countertopSlabKES: 0,
      hardwarePackageKES: 0,
      installationAndDeliveryKES: 0,
    };
  }

  return items.reduce(
    (acc, item) => {
      const q = calculateQuoteBreakdown(
        item.layoutId,
        item.wallLengthMeters,
        item.cabinetMaterialId,
        item.counterMaterialId,
        item.hardwareFinishId,
        whiteLabel,
        catalog,
        item.blueprint
      );
      const qty = item.quantity;
      return {
        minKES: acc.minKES + q.minKES * qty,
        maxKES: acc.maxKES + q.maxKES * qty,
        midpointKES: acc.midpointKES + q.midpointKES * qty,
        boardCountSheets: acc.boardCountSheets + q.boardCountSheets * qty,
        moduleCount: acc.moduleCount + q.moduleCount * qty,
        effectiveRunMeters: Number(
          (acc.effectiveRunMeters + q.effectiveRunMeters * qty).toFixed(1)
        ),
        countertopLengthMeters: Number(
          (acc.countertopLengthMeters + q.countertopLengthMeters * qty).toFixed(1)
        ),
        carcassAndFrontsKES: acc.carcassAndFrontsKES + q.carcassAndFrontsKES * qty,
        countertopSlabKES: acc.countertopSlabKES + q.countertopSlabKES * qty,
        hardwarePackageKES: acc.hardwarePackageKES + q.hardwarePackageKES * qty,
        installationAndDeliveryKES:
          acc.installationAndDeliveryKES + q.installationAndDeliveryKES * qty,
      };
    },
    {
      minKES: 0,
      maxKES: 0,
      midpointKES: 0,
      boardCountSheets: 0,
      moduleCount: 0,
      effectiveRunMeters: 0,
      countertopLengthMeters: 0,
      carcassAndFrontsKES: 0,
      countertopSlabKES: 0,
      hardwarePackageKES: 0,
      installationAndDeliveryKES: 0,
    }
  );
}

export function formatKES(amount: number): string {
  return `KES ${amount.toLocaleString('en-KE')}`;
}
