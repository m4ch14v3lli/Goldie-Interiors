import type { LayoutId } from './catalog';
import { normalizeDoorProfileId } from './doorProfiles';

export type KitchenModuleKind =
  | 'tall-oven'
  | 'tall-pantry'
  | 'tall-fridge'
  | 'base-doors'
  | 'base-drawers'
  | 'base-sink'
  | 'base-hob'
  | 'base-dishwasher'
  | 'base-wine'
  | 'base-open-shelves';

export type WardrobeModuleKind =
  | 'hanging-glass'
  | 'hanging-solid'
  | 'sliding-mirror'
  | 'shelves-drawers'
  | 'tall-linen'
  | 'vanity-desk';

export type BlueprintModuleKind = KitchenModuleKind | WardrobeModuleKind;

export type UpperCabinetStyle = 'none' | 'cabinet' | 'glass-cabinet' | 'open-shelf';

export interface BlueprintModule {
  id: string;
  kind: BlueprintModuleKind;
  hasUpperCabinet?: boolean;
  upperStyle?: UpperCabinetStyle;
  glbUrl?: string | null;
  upperGlbUrl?: string | null;
}

export type BlueprintShape =
  | 'straight'
  | 'l-shape'
  | 'u-shape'
  | 'island'
  | 'wardrobe';

export type BlueprintReturnSide = 'right' | 'left' | 'both' | 'none';

export type WindowWallPlacement = 'none' | 'back' | 'left' | 'right';

export type WindowAlign = 'left' | 'center' | 'right';

export type HandleStyle = 'bar' | 'gola-handleless' | 'knobs';

export type BacksplashStyle =
  | 'matching-stone'
  | 'subway-tile'
  | 'herringbone-tile'
  | 'fluted-wood';

export type HoodStyle = 'chimney' | 'concealed' | 'canopy';

export type FloorStyle = 'tile' | 'wood' | 'polished-screed';

export type DoorProfileId = string;

export interface RoomShellSpec {
  wallHex: string;
  floorHex: string;
  ceilingHex: string;
  hasLeftWall: boolean;
  hasRightWall: boolean;
  windowOnWall: WindowWallPlacement;
  windowAlign?: WindowAlign;
  floorStyle?: FloorStyle;
}

export interface RoomBlueprint {
  id: string;
  source: 'photo-ai' | 'preset-custom';
  title: string;
  category: 'Kitchen' | 'Wardrobe';
  shape: BlueprintShape;
  returnSide: BlueprintReturnSide;
  mainWallMeters: number;
  returnWallMeters: number;
  leftReturnMeters: number;
  hasIsland: boolean;
  islandMeters: number;
  islandWaterfall?: boolean;
  islandHasSink?: boolean;
  islandHasHob?: boolean;
  underCabinetLed?: boolean;
  handleStyle?: HandleStyle;
  backsplashStyle?: BacksplashStyle;
  hoodStyle?: HoodStyle;
  doorProfile?: DoorProfileId;
  seatingPackId?: string;
  wardrobeOrganizerId?: string;
  kitchenStylingId?: string;
  mainModules: BlueprintModule[];
  returnModules: BlueprintModule[];
  leftReturnModules: BlueprintModule[];
  roomShell: RoomShellSpec;
  detectedSummary?: string;
  fullSceneGlbUrl?: string | null;
  fullSceneGlbYawDeg?: number;
}

export const KITCHEN_MODULE_META: Record<
  KitchenModuleKind,
  { label: string; shortLabel: string; isTall: boolean }
> = {
  'tall-oven': { label: 'Tall Oven Tower', shortLabel: 'Oven', isTall: true },
  'tall-pantry': { label: 'Tall Pantry Cupboard', shortLabel: 'Pantry', isTall: true },
  'tall-fridge': { label: 'Built-In Fridge Tower', shortLabel: 'Fridge', isTall: true },
  'base-doors': { label: 'Door Base Cabinet', shortLabel: 'Doors', isTall: false },
  'base-drawers': { label: '3-Drawer Stack', shortLabel: 'Drawers', isTall: false },
  'base-sink': { label: 'Sink & Faucet Bay', shortLabel: 'Sink', isTall: false },
  'base-hob': { label: 'Hob & Extractor', shortLabel: 'Hob', isTall: false },
  'base-dishwasher': { label: 'Dishwasher Bay', shortLabel: 'Dishwash', isTall: false },
  'base-wine': { label: 'Wine Rack Bay', shortLabel: 'Wine', isTall: false },
  'base-open-shelves': { label: 'Open Display Shelves', shortLabel: 'Shelves', isTall: false },
};

export const WARDROBE_MODULE_META: Record<
  WardrobeModuleKind,
  { label: string; shortLabel: string }
> = {
  'hanging-glass': { label: 'Glass Showcase + Rail', shortLabel: 'Glass Rail' },
  'hanging-solid': { label: 'Solid Door + Rail', shortLabel: 'Solid Rail' },
  'sliding-mirror': { label: 'Sliding Mirror Door', shortLabel: 'Mirror' },
  'shelves-drawers': { label: 'Shelves + Drawers', shortLabel: 'Shelves' },
  'tall-linen': { label: 'Full Linen Cupboard', shortLabel: 'Linen' },
  'vanity-desk': { label: 'Dresser Vanity Desk', shortLabel: 'Vanity' },
};

export const KITCHEN_MODULE_KINDS: KitchenModuleKind[] = [
  'base-doors',
  'base-drawers',
  'base-sink',
  'base-hob',
  'base-dishwasher',
  'base-wine',
  'base-open-shelves',
  'tall-oven',
  'tall-pantry',
  'tall-fridge',
];

export const WARDROBE_MODULE_KINDS: WardrobeModuleKind[] = [
  'hanging-glass',
  'shelves-drawers',
  'hanging-solid',
  'sliding-mirror',
  'tall-linen',
  'vanity-desk',
];

const MODULE_WIDTH = 0.6;

export function makeModuleId(prefix = 'mod'): string {
  return `${prefix}-${Math.random().toString(36).slice(2, 8)}`;
}

export function clampMeters(val: number, min: number, max: number): number {
  if (!Number.isFinite(val)) return min;
  return Math.min(max, Math.max(min, Number(val.toFixed(1))));
}

export function isValidHexColor(hex: string | undefined, fallback: string): string {
  if (typeof hex === 'string' && /^#[0-9a-fA-F]{6}$/.test(hex.trim())) {
    return hex.trim().toUpperCase();
  }
  return fallback;
}

export function buildMainModulesForCount(
  category: 'Kitchen' | 'Wardrobe',
  shape: BlueprintShape,
  count: number
): BlueprintModule[] {
  const safeCount = Math.max(3, Math.min(10, count));
  const mods: BlueprintModule[] = [];

  if (category === 'Wardrobe' || shape === 'wardrobe') {
    for (let i = 0; i < safeCount; i++) {
      const kind: WardrobeModuleKind =
        i % 2 === 0 ? 'hanging-glass' : 'shelves-drawers';
      mods.push({ id: makeModuleId('w'), kind });
    }
    return mods;
  }

  const hobIndex = Math.max(1, Math.floor(safeCount * 0.45));
  const sinkIndex =
    shape === 'straight' || shape === 'island'
      ? Math.min(safeCount - 1, hobIndex + 1)
      : -1;

  for (let i = 0; i < safeCount; i++) {
    const isLeftTower = i === 0 && shape !== 'u-shape';
    const isRightTower =
      shape === 'island' && i === safeCount - 1 && safeCount >= 5;

    if (isLeftTower) {
      mods.push({ id: makeModuleId('m'), kind: 'tall-oven', hasUpperCabinet: false });
    } else if (isRightTower) {
      mods.push({ id: makeModuleId('m'), kind: 'tall-pantry', hasUpperCabinet: false });
    } else if (i === hobIndex) {
      mods.push({ id: makeModuleId('m'), kind: 'base-hob', hasUpperCabinet: true });
    } else if (i === sinkIndex) {
      mods.push({ id: makeModuleId('m'), kind: 'base-sink', hasUpperCabinet: true });
    } else {
      mods.push({
        id: makeModuleId('m'),
        kind: i % 2 === 1 ? 'base-drawers' : 'base-doors',
        hasUpperCabinet: true,
      });
    }
  }
  return mods;
}

export function buildReturnModulesForCount(
  count: number,
  includeSink: boolean,
  endWithOven = false
): BlueprintModule[] {
  const safeCount = Math.max(1, Math.min(6, count));
  const mods: BlueprintModule[] = [];
  for (let i = 0; i < safeCount; i++) {
    if (endWithOven && i === safeCount - 1 && safeCount >= 2) {
      mods.push({ id: makeModuleId('r'), kind: 'tall-oven', hasUpperCabinet: false });
    } else if (includeSink && i === Math.min(1, safeCount - 1)) {
      mods.push({ id: makeModuleId('r'), kind: 'base-sink', hasUpperCabinet: false });
    } else if (i === safeCount - 1) {
      mods.push({ id: makeModuleId('r'), kind: 'base-drawers', hasUpperCabinet: false });
    } else {
      mods.push({ id: makeModuleId('r'), kind: 'base-doors', hasUpperCabinet: false });
    }
  }
  return mods;
}

export function createDefaultBlueprint(
  layoutId: LayoutId,
  wallLengthMeters: number,
  doorProfileOverride?: DoorProfileId
): RoomBlueprint {
  const normalizedOverride = doorProfileOverride
    ? normalizeDoorProfileId(doorProfileOverride)
    : undefined;
  const mainWallMeters = clampMeters(wallLengthMeters, 1.8, 6.0);
  const numBays = Math.max(3, Math.round(mainWallMeters / MODULE_WIDTH));

  if (layoutId === 'wardrobe') {
    return {
      id: `bp-${Date.now()}`,
      source: 'preset-custom',
      title: 'Custom Walk-In Wardrobe',
      category: 'Wardrobe',
      shape: 'wardrobe',
      returnSide: 'none',
      mainWallMeters,
      returnWallMeters: 0,
      leftReturnMeters: 0,
      hasIsland: mainWallMeters >= 2.8,
      islandMeters: Math.min(2.0, Number((mainWallMeters * 0.52).toFixed(1))),
      islandWaterfall: false,
      underCabinetLed: true,
      handleStyle: 'bar',
      backsplashStyle: 'matching-stone',
      hoodStyle: 'chimney',
      doorProfile: normalizedOverride || 'slab',
      seatingPackId: 'brass-velvet-chairs',
      wardrobeOrganizerId: 'tailored-boutique',
      mainModules: buildMainModulesForCount('Wardrobe', 'wardrobe', numBays),
      returnModules: [],
      leftReturnModules: [],
      roomShell: {
        wallHex: '#CFC8BC',
        floorHex: '#D6CFC2',
        ceilingHex: '#EAE4DA',
        hasLeftWall: false,
        hasRightWall: false,
        windowOnWall: 'none',
        floorStyle: 'tile',
      },
    };
  }

  if (layoutId === 'l-shape') {
    return {
      id: `bp-${Date.now()}`,
      source: 'preset-custom',
      title: 'Custom L-Shape Kitchen',
      category: 'Kitchen',
      shape: 'l-shape',
      returnSide: 'right',
      mainWallMeters,
      returnWallMeters: 1.8,
      leftReturnMeters: 0,
      hasIsland: false,
      islandMeters: 1.8,
      islandWaterfall: true,
      underCabinetLed: true,
      handleStyle: 'bar',
      backsplashStyle: 'matching-stone',
      hoodStyle: 'chimney',
      doorProfile: normalizedOverride || 'shaker-classic',
      seatingPackId: 'none',
      kitchenStylingId: 'espresso-coffee-bar',
      mainModules: buildMainModulesForCount('Kitchen', 'l-shape', numBays),
      returnModules: buildReturnModulesForCount(3, true),
      leftReturnModules: [],
      roomShell: {
        wallHex: '#CFC8BC',
        floorHex: '#D6CFC2',
        ceilingHex: '#EAE4DA',
        hasLeftWall: false,
        hasRightWall: true,
        windowOnWall: 'none',
        floorStyle: 'tile',
      },
    };
  }

  if (layoutId === 'u-shape') {
    return {
      id: `bp-${Date.now()}`,
      source: 'preset-custom',
      title: 'Custom U-Shape Kitchen',
      category: 'Kitchen',
      shape: 'u-shape',
      returnSide: 'both',
      mainWallMeters,
      returnWallMeters: 1.8,
      leftReturnMeters: 1.8,
      hasIsland: false,
      islandMeters: 1.8,
      islandWaterfall: true,
      underCabinetLed: true,
      handleStyle: 'bar',
      backsplashStyle: 'matching-stone',
      hoodStyle: 'chimney',
      doorProfile: normalizedOverride || 'shaker-classic',
      seatingPackId: 'none',
      kitchenStylingId: 'botanical-atelier',
      mainModules: buildMainModulesForCount('Kitchen', 'u-shape', numBays),
      returnModules: buildReturnModulesForCount(3, true),
      leftReturnModules: buildReturnModulesForCount(3, false, true),
      roomShell: {
        wallHex: '#CFC8BC',
        floorHex: '#D6CFC2',
        ceilingHex: '#EAE4DA',
        hasLeftWall: true,
        hasRightWall: true,
        windowOnWall: 'none',
        floorStyle: 'tile',
      },
    };
  }

  return {
    id: `bp-${Date.now()}`,
    source: 'preset-custom',
    title: 'Custom Island Kitchen',
    category: 'Kitchen',
    shape: 'island',
    returnSide: 'none',
    mainWallMeters,
    returnWallMeters: 0,
    leftReturnMeters: 0,
    hasIsland: true,
    islandMeters: Math.max(1.2, Math.min(2.4, (numBays - 1) * MODULE_WIDTH)),
    islandWaterfall: true,
    islandHasSink: true,
    islandHasHob: false,
    underCabinetLed: true,
    handleStyle: 'bar',
    backsplashStyle: 'matching-stone',
    hoodStyle: 'chimney',
    doorProfile: normalizedOverride || 'slab',
    seatingPackId: 'boucle-bar-stools',
    kitchenStylingId: 'lived-in-chef',
    mainModules: buildMainModulesForCount('Kitchen', 'island', numBays),
    returnModules: [],
    leftReturnModules: [],
    roomShell: {
      wallHex: '#CFC8BC',
      floorHex: '#D6CFC2',
      ceilingHex: '#EAE4DA',
      hasLeftWall: false,
      hasRightWall: false,
      windowOnWall: 'none',
      windowAlign: 'center',
      floorStyle: 'tile',
    },
  };
}

export function resizeBlueprintMainWall(
  bp: RoomBlueprint,
  nextMeters: number
): RoomBlueprint {
  const safeMeters = clampMeters(nextMeters, 1.8, 6.0);
  const targetCount = Math.max(3, Math.min(10, Math.round(safeMeters / MODULE_WIDTH)));
  const current = [...bp.mainModules];

  if (targetCount > current.length) {
    const toAdd = targetCount - current.length;
    for (let i = 0; i < toAdd; i++) {
      if (bp.category === 'Wardrobe') {
        current.push({
          id: makeModuleId('w'),
          kind: current.length % 2 === 0 ? 'hanging-glass' : 'shelves-drawers',
        });
      } else {
        current.push({
          id: makeModuleId('m'),
          kind: current.length % 2 === 0 ? 'base-doors' : 'base-drawers',
          hasUpperCabinet: true,
        });
      }
    }
  } else if (targetCount < current.length) {
    current.length = targetCount;
  }

  return {
    ...bp,
    mainWallMeters: safeMeters,
    mainModules: current,
  };
}

export function resizeBlueprintReturnWall(
  bp: RoomBlueprint,
  side: 'mainReturn' | 'leftReturn',
  nextMeters: number
): RoomBlueprint {
  const safeMeters = clampMeters(nextMeters, 1.2, 3.6);
  const targetCount = Math.max(2, Math.min(6, Math.round(safeMeters / MODULE_WIDTH)));
  const sourceArr =
    side === 'mainReturn' ? [...bp.returnModules] : [...bp.leftReturnModules];

  if (targetCount > sourceArr.length) {
    const toAdd = targetCount - sourceArr.length;
    for (let i = 0; i < toAdd; i++) {
      sourceArr.push({
        id: makeModuleId(side === 'mainReturn' ? 'r' : 'l'),
        kind: sourceArr.length % 2 === 0 ? 'base-doors' : 'base-drawers',
        hasUpperCabinet: false,
      });
    }
  } else if (targetCount < sourceArr.length) {
    sourceArr.length = targetCount;
  }

  return side === 'mainReturn'
    ? { ...bp, returnWallMeters: safeMeters, returnModules: sourceArr }
    : { ...bp, leftReturnMeters: safeMeters, leftReturnModules: sourceArr };
}

export function mapBlueprintToBaseLayoutId(bp: RoomBlueprint): LayoutId {
  if (bp.category === 'Wardrobe' || bp.shape === 'wardrobe') return 'wardrobe';
  if (bp.shape === 'u-shape') return 'u-shape';
  if (bp.shape === 'l-shape') return 'l-shape';
  return 'island';
}

export function getBlueprintMetrics(bp: RoomBlueprint): {
  moduleCount: number;
  effectiveRunMeters: number;
  countertopLengthMeters: number;
} {
  const mainCount = bp.mainModules.length;
  const retCount =
    bp.shape === 'l-shape' || bp.shape === 'u-shape'
      ? bp.returnModules.length
      : 0;
  const leftCount = bp.shape === 'u-shape' ? bp.leftReturnModules.length : 0;
  const islandBays = bp.hasIsland
    ? Math.max(2, Math.round(bp.islandMeters / MODULE_WIDTH))
    : 0;

  const moduleCount = Math.max(3, mainCount + retCount + leftCount + islandBays);
  const effectiveRunMeters = Number((moduleCount * MODULE_WIDTH).toFixed(1));

  if (bp.category === 'Wardrobe' || bp.shape === 'wardrobe') {
    const countertopLengthMeters = bp.hasIsland
      ? clampMeters(bp.islandMeters, 1.0, 3.0)
      : 0;
    return { moduleCount, effectiveRunMeters, countertopLengthMeters };
  }

  const isTallKind = (kind: BlueprintModuleKind) =>
    kind === 'tall-oven' || kind === 'tall-pantry' || kind === 'tall-fridge';

  const nonTallMain = bp.mainModules.filter((m) => !isTallKind(m.kind)).length;
  const nonTallRight =
    bp.shape === 'l-shape' || bp.shape === 'u-shape'
      ? bp.returnModules.filter((m) => !isTallKind(m.kind)).length
      : 0;
  const nonTallLeft =
    bp.shape === 'u-shape'
      ? bp.leftReturnModules.filter((m) => !isTallKind(m.kind)).length
      : 0;
  const stoneBays = nonTallMain + nonTallRight + nonTallLeft + islandBays * 1.25;
  const countertopLengthMeters = Number(
    Math.max(1.2, stoneBays * MODULE_WIDTH).toFixed(1)
  );

  return { moduleCount, effectiveRunMeters, countertopLengthMeters };
}

export function sanitizeBlueprint(raw: unknown): RoomBlueprint | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;

  const category: 'Kitchen' | 'Wardrobe' =
    obj.category === 'Wardrobe' ? 'Wardrobe' : 'Kitchen';

  const validShapes: BlueprintShape[] = [
    'straight',
    'l-shape',
    'u-shape',
    'island',
    'wardrobe',
  ];
  const rawShape = validShapes.includes(obj.shape as BlueprintShape)
    ? (obj.shape as BlueprintShape)
    : category === 'Wardrobe'
    ? 'wardrobe'
    : 'l-shape';

  const shape: BlueprintShape = category === 'Wardrobe' ? 'wardrobe' : rawShape;

  let returnSide: BlueprintReturnSide = 'none';
  if (shape === 'l-shape') {
    returnSide = obj.returnSide === 'left' ? 'left' : 'right';
  } else if (shape === 'u-shape') {
    returnSide = 'both';
  }

  const mainWallMeters = clampMeters(Number(obj.mainWallMeters ?? 3.6), 1.8, 6.0);
  const returnWallMeters =
    shape === 'l-shape' || shape === 'u-shape'
      ? clampMeters(Number(obj.returnWallMeters ?? 1.8), 1.2, 3.6)
      : 0;
  const leftReturnMeters =
    shape === 'u-shape'
      ? clampMeters(Number(obj.leftReturnMeters ?? 1.8), 1.2, 3.6)
      : 0;

  const hasIsland =
    shape === 'island' ? true : Boolean(obj.hasIsland) && shape !== 'u-shape';
  const islandMeters = hasIsland
    ? clampMeters(Number(obj.islandMeters ?? 1.8), 1.2, 3.0)
    : 1.8;

  const validUpperStyles: UpperCabinetStyle[] = [
    'none',
    'cabinet',
    'glass-cabinet',
    'open-shelf',
  ];

  const normalizeModules = (
    list: unknown,
    fallbackCount: number,
    isReturn: boolean
  ): BlueprintModule[] => {
    if (!Array.isArray(list) || list.length === 0) {
      return isReturn
        ? buildReturnModulesForCount(fallbackCount, false)
        : buildMainModulesForCount(category, shape, fallbackCount);
    }

    const allowedSet = new Set<string>(
      category === 'Wardrobe' ? WARDROBE_MODULE_KINDS : KITCHEN_MODULE_KINDS
    );

    const parsed: BlueprintModule[] = list.slice(0, 10).map((entry, idx) => {
      const rec = (entry && typeof entry === 'object' ? entry : {}) as Record<
        string,
        unknown
      >;
      const rawKind = String(rec.kind || '');
      const kind: BlueprintModuleKind = allowedSet.has(rawKind)
        ? (rawKind as BlueprintModuleKind)
        : category === 'Wardrobe'
        ? idx % 2 === 0
          ? 'hanging-glass'
          : 'shelves-drawers'
        : isReturn
        ? 'base-doors'
        : idx % 2 === 0
        ? 'base-doors'
        : 'base-drawers';

      const isTall =
        kind === 'tall-oven' || kind === 'tall-pantry' || kind === 'tall-fridge';

      const rawUpperStyle = String(rec.upperStyle || '');
      const hasUpper =
        category === 'Kitchen' && !isReturn && !isTall
          ? rec.hasUpperCabinet !== false && rawUpperStyle !== 'none'
          : false;

      const upperStyle: UpperCabinetStyle = !hasUpper
        ? 'none'
        : validUpperStyles.includes(rawUpperStyle as UpperCabinetStyle)
        ? (rawUpperStyle as UpperCabinetStyle)
        : 'cabinet';

      const safeGlb =
        typeof rec.glbUrl === 'string' &&
        /^(\/models\/|https:\/\/)/.test(rec.glbUrl.trim())
          ? rec.glbUrl.trim()
          : undefined;
      const safeUpperGlb =
        typeof rec.upperGlbUrl === 'string' &&
        /^(\/models\/|https:\/\/)/.test(rec.upperGlbUrl.trim())
          ? rec.upperGlbUrl.trim()
          : undefined;

      return {
        id: makeModuleId(isReturn ? 'ret' : 'mod'),
        kind,
        hasUpperCabinet: hasUpper,
        upperStyle,
        ...(safeGlb ? { glbUrl: safeGlb } : {}),
        ...(safeUpperGlb ? { upperGlbUrl: safeUpperGlb } : {}),
      };
    });

    if (parsed.length < (isReturn ? 1 : 3)) {
      return isReturn
        ? buildReturnModulesForCount(fallbackCount, false)
        : buildMainModulesForCount(category, shape, fallbackCount);
    }
    return parsed;
  };

  const mainCount = Math.max(3, Math.round(mainWallMeters / MODULE_WIDTH));
  const mainModules = normalizeModules(obj.mainModules, mainCount, false);
  const returnModules =
    shape === 'l-shape' || shape === 'u-shape'
      ? normalizeModules(
          obj.returnModules,
          Math.max(2, Math.round(returnWallMeters / MODULE_WIDTH)),
          true
        )
      : [];
  const leftReturnModules =
    shape === 'u-shape'
      ? normalizeModules(
          obj.leftReturnModules,
          Math.max(2, Math.round(leftReturnMeters / MODULE_WIDTH)),
          true
        )
      : [];

  const rawShell = (
    obj.roomShell && typeof obj.roomShell === 'object' ? obj.roomShell : {}
  ) as Record<string, unknown>;

  const validWin: WindowWallPlacement[] = ['none', 'back', 'left', 'right'];
  const windowOnWall: WindowWallPlacement = validWin.includes(
    rawShell.windowOnWall as WindowWallPlacement
  )
    ? (rawShell.windowOnWall as WindowWallPlacement)
    : 'none';

  const validWinAlign: WindowAlign[] = ['left', 'center', 'right'];
  const windowAlign: WindowAlign = validWinAlign.includes(
    rawShell.windowAlign as WindowAlign
  )
    ? (rawShell.windowAlign as WindowAlign)
    : 'center';

  const validFloorStyles: FloorStyle[] = ['tile', 'wood', 'polished-screed'];
  const floorStyle: FloorStyle = validFloorStyles.includes(
    rawShell.floorStyle as FloorStyle
  )
    ? (rawShell.floorStyle as FloorStyle)
    : 'tile';

  const validHandleStyles: HandleStyle[] = ['bar', 'gola-handleless', 'knobs'];
  const handleStyle: HandleStyle = validHandleStyles.includes(
    obj.handleStyle as HandleStyle
  )
    ? (obj.handleStyle as HandleStyle)
    : 'bar';

  const validBacksplashStyles: BacksplashStyle[] = [
    'matching-stone',
    'subway-tile',
    'herringbone-tile',
    'fluted-wood',
  ];
  const backsplashStyle: BacksplashStyle = validBacksplashStyles.includes(
    obj.backsplashStyle as BacksplashStyle
  )
    ? (obj.backsplashStyle as BacksplashStyle)
    : 'matching-stone';

  const validHoodStyles: HoodStyle[] = ['chimney', 'concealed', 'canopy'];
  const hoodStyle: HoodStyle = validHoodStyles.includes(
    obj.hoodStyle as HoodStyle
  )
    ? (obj.hoodStyle as HoodStyle)
    : 'chimney';

  const doorProfile: DoorProfileId = normalizeDoorProfileId(obj.doorProfile);

  const cleanPackId = (val: unknown, fallback: string) =>
    typeof val === 'string' && /^[a-z0-9-]{2,48}$/i.test(val.trim())
      ? val.trim().toLowerCase()
      : fallback;

  const seatingPackId = cleanPackId(
    obj.seatingPackId,
    category === 'Wardrobe' ? 'brass-velvet-chairs' : 'boucle-bar-stools'
  );
  const wardrobeOrganizerId = cleanPackId(
    obj.wardrobeOrganizerId,
    'tailored-boutique'
  );
  const kitchenStylingId = cleanPackId(obj.kitchenStylingId, 'lived-in-chef');

  const hasLeftWall =
    shape === 'u-shape' ||
    (shape === 'l-shape' && returnSide === 'left') ||
    Boolean(rawShell.hasLeftWall);
  const hasRightWall =
    shape === 'u-shape' ||
    (shape === 'l-shape' && returnSide === 'right') ||
    Boolean(rawShell.hasRightWall);

  const isPreset = obj.source === 'preset-custom';
  const islandWaterfall = isPreset
    ? obj.islandWaterfall !== false
    : Boolean(obj.islandWaterfall);
  const underCabinetLed = isPreset
    ? obj.underCabinetLed !== false
    : Boolean(obj.underCabinetLed);

  const title =
    typeof obj.title === 'string' && obj.title.trim().length > 0
      ? obj.title.trim().slice(0, 60)
      : category === 'Wardrobe'
      ? 'Scanned Wardrobe Layout'
      : 'Scanned Kitchen Layout';

  const detectedSummary =
    typeof obj.detectedSummary === 'string'
      ? obj.detectedSummary.trim().slice(0, 220)
      : undefined;

  return {
    id: `bp-${Date.now()}`,
    source: isPreset ? 'preset-custom' : 'photo-ai',
    title,
    category,
    shape,
    returnSide,
    mainWallMeters: Number((mainModules.length * MODULE_WIDTH).toFixed(1)),
    returnWallMeters: Number((returnModules.length * MODULE_WIDTH).toFixed(1)),
    leftReturnMeters: Number((leftReturnModules.length * MODULE_WIDTH).toFixed(1)),
    hasIsland,
    islandMeters,
    islandWaterfall,
    islandHasSink: Boolean(obj.islandHasSink),
    islandHasHob: Boolean(obj.islandHasHob),
    underCabinetLed,
    handleStyle,
    backsplashStyle,
    hoodStyle,
    doorProfile,
    seatingPackId,
    wardrobeOrganizerId,
    kitchenStylingId,
    mainModules,
    returnModules,
    leftReturnModules,
    roomShell: {
      wallHex: isValidHexColor(rawShell.wallHex as string, '#CFC8BC'),
      floorHex: isValidHexColor(rawShell.floorHex as string, '#D6CFC2'),
      ceilingHex: isValidHexColor(rawShell.ceilingHex as string, '#EAE4DA'),
      hasLeftWall,
      hasRightWall,
      windowOnWall,
      windowAlign,
      floorStyle,
    },
    detectedSummary,
    ...(typeof obj.fullSceneGlbUrl === 'string' &&
    /^(\/models\/|https:\/\/)/.test(obj.fullSceneGlbUrl.trim())
      ? {
          fullSceneGlbUrl: obj.fullSceneGlbUrl.trim(),
          fullSceneGlbYawDeg:
            typeof obj.fullSceneGlbYawDeg === 'number' ? obj.fullSceneGlbYawDeg : 0,
        }
      : {}),
  };
}
