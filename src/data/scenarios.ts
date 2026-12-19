import {
  BlueprintModule,
  RoomBlueprint,
  makeModuleId,
  sanitizeBlueprint,
} from './blueprint';
import {
  CabinetMaterialId,
  CounterMaterialId,
  HardwareFinishId,
} from './catalog';

export interface RealLifeScenario {
  id: string;
  title: string;
  subtitle: string;
  category: 'Kitchen' | 'Wardrobe';
  neighborhoodTag: string;
  roomSpanText: string;
  imageUrl?: string;
  blueprint: RoomBlueprint;
  cabinetMaterialId: CabinetMaterialId;
  counterMaterialId: CounterMaterialId;
  hardwareFinishId: HardwareFinishId;
  isUserSaved?: boolean;
  createdAt?: string;
}

const SAVED_SCENARIOS_STORAGE_KEY = 'kazi3d.saved_scenarios.v1';
const MAX_SAVED_SCENARIOS = 12;

function mod(
  id: string,
  kind: BlueprintModule['kind'],
  upperStyle: BlueprintModule['upperStyle'] = 'cabinet'
): BlueprintModule {
  const isTall =
    kind === 'tall-oven' || kind === 'tall-pantry' || kind === 'tall-fridge';
  return {
    id,
    kind,
    hasUpperCabinet: !isTall && upperStyle !== 'none',
    upperStyle: isTall ? 'none' : upperStyle,
  };
}

export const REAL_LIFE_SCENARIOS: RealLifeScenario[] = [
  {
    id: 'scenario-glb-atelier-kitchen',
    title: 'Atelier Kitchen Suite (3D GLB)',
    subtitle:
      'Full 3.8m × 3.4m 3D kitchen showroom suite with porcelain, espresso bar, cookware, and 3300K lighting.',
    category: 'Kitchen',
    neighborhoodTag: 'Showroom 3D Model',
    roomSpanText: '3.8m × 3.4m Suite',
    cabinetMaterialId: 'charcoal-slate',
    counterMaterialId: 'white-quartz',
    hardwareFinishId: 'brushed-brass',
    blueprint: {
      id: 'bp-scenario-glb-atelier-kitchen',
      source: 'preset-custom',
      title: 'Atelier Kitchen Suite (3D GLB)',
      category: 'Kitchen',
      shape: 'l-shape',
      returnSide: 'left',
      mainWallMeters: 3.6,
      returnWallMeters: 2.4,
      leftReturnMeters: 2.4,
      hasIsland: false,
      islandMeters: 1.8,
      islandWaterfall: false,
      underCabinetLed: true,
      handleStyle: 'gola-handleless',
      backsplashStyle: 'matching-stone',
      hoodStyle: 'concealed',
      doorProfile: 'slab',
      seatingPackId: 'eames-molded-chair-glb',
      kitchenStylingId: 'lived-in-chef',
      mainModules: [
        mod('ak-1', 'tall-fridge', 'none'),
        mod('ak-2', 'base-drawers', 'cabinet'),
        mod('ak-3', 'base-sink', 'cabinet'),
        mod('ak-4', 'base-hob', 'none'),
        mod('ak-5', 'base-drawers', 'open-shelf'),
        mod('ak-6', 'tall-oven', 'none'),
      ],
      returnModules: [],
      leftReturnModules: [mod('akl-1', 'base-doors', 'none'), mod('akl-2', 'base-drawers', 'none')],
      roomShell: {
        wallHex: '#EBE6DC',
        floorHex: '#C8BFB0',
        ceilingHex: '#F3EFE7',
        hasLeftWall: false,
        hasRightWall: false,
        windowOnWall: 'none',
        windowAlign: 'center',
        floorStyle: 'wood',
      },
      fullSceneGlbUrl: '/models/kitchen_design_set_v001.glb',
      fullSceneGlbYawDeg: 0,
      detectedSummary:
        '3.8m × 3.4m complete 3D kitchen showroom suite loaded from native Draco GLB.',
    },
  },
  {
    id: 'scenario-atelier-modular-ushape',
    title: 'Atelier U-Shape (Extracted Modular)',
    subtitle:
      'Editable 3-wall U-shape reconstructed from extracted 3D GLB oven tower, extractor hood, glazed vitrine, cargo basket & espresso bar.',
    category: 'Kitchen',
    neighborhoodTag: 'Extracted GLB Modular',
    roomSpanText: '3.6m + Dual 2.4m Wings',
    cabinetMaterialId: 'charcoal-slate',
    counterMaterialId: 'white-quartz',
    hardwareFinishId: 'brushed-brass',
    blueprint: {
      id: 'bp-scenario-atelier-modular-ushape',
      source: 'preset-custom',
      title: 'Atelier U-Shape (Extracted Modular)',
      category: 'Kitchen',
      shape: 'u-shape',
      returnSide: 'both',
      mainWallMeters: 3.6,
      returnWallMeters: 2.4,
      leftReturnMeters: 2.4,
      hasIsland: false,
      islandMeters: 1.8,
      islandWaterfall: false,
      underCabinetLed: true,
      handleStyle: 'gola-handleless',
      backsplashStyle: 'matching-stone',
      hoodStyle: 'canopy',
      doorProfile: 'slab',
      seatingPackId: 'eames-molded-chair-glb',
      kitchenStylingId: 'atelier-espresso-porcelain-glb',
      mainModules: [
        mod('amu-1', 'base-open-shelves', 'open-shelf'),
        mod('amu-2', 'base-drawers', 'none'),
        {
          id: 'amu-3',
          kind: 'base-hob',
          hasUpperCabinet: false,
          upperStyle: 'none',
          upperGlbUrl: '/models/extracted/atelier-extractor-hood.glb',
        },
        mod('amu-4', 'base-drawers', 'none'),
        {
          id: 'amu-5',
          kind: 'base-drawers',
          hasUpperCabinet: true,
          upperStyle: 'glass-cabinet',
          upperGlbUrl: '/models/extracted/atelier-glass-vitrine-upper.glb',
        },
        mod('amu-6', 'tall-pantry', 'none'),
      ],
      returnModules: [
        mod('amu-r1', 'base-doors', 'none'),
        {
          id: 'amu-r2',
          kind: 'tall-oven',
          hasUpperCabinet: false,
          upperStyle: 'none',
          glbUrl: '/models/extracted/atelier-double-oven-tower.glb',
        },
        {
          id: 'amu-r3',
          kind: 'tall-fridge',
          hasUpperCabinet: false,
          upperStyle: 'none',
          glbUrl: '/models/extracted/atelier-french-fridge.glb',
        },
        mod('amu-r4', 'base-doors', 'none'),
      ],
      leftReturnModules: [
        mod('amu-l1', 'base-doors', 'none'),
        mod('amu-l2', 'base-sink', 'none'),
        {
          id: 'amu-l3',
          kind: 'base-drawers',
          hasUpperCabinet: false,
          upperStyle: 'none',
          glbUrl: '/models/extracted/atelier-drawer-basket-base.glb',
        },
        mod('amu-l4', 'base-doors', 'none'),
      ],
      roomShell: {
        wallHex: '#EBE6DC',
        floorHex: '#C29D72',
        ceilingHex: '#F3EFE7',
        hasLeftWall: true,
        hasRightWall: true,
        windowOnWall: 'left',
        windowAlign: 'center',
        floorStyle: 'wood',
      },
      detectedSummary:
        'Editable 3.6m × 2.4m U-shape layout combining extracted 3D GLB oven column, range hood, glazed vitrine & wire cargo base with customizable finishes.',
    },
  },
  {
    id: 'scenario-sims4-stylized-kitchen',
    title: 'Stylized Smart Kitchen (Extracted GLB)',
    subtitle:
      'Modular L-shape built with extracted 3D touchscreen fridge, countertop microwave, 4-burner range, apron sink & waterfall island counters.',
    category: 'Kitchen',
    neighborhoodTag: 'Extracted GLB Stylized',
    roomSpanText: '3.6m × 1.8m L-Shape',
    cabinetMaterialId: 'charcoal-slate',
    counterMaterialId: 'white-quartz',
    hardwareFinishId: 'brushed-brass',
    blueprint: {
      id: 'bp-scenario-sims4-stylized-kitchen',
      source: 'preset-custom',
      title: 'Stylized Smart Kitchen (Extracted GLB)',
      category: 'Kitchen',
      shape: 'l-shape',
      returnSide: 'right',
      mainWallMeters: 3.6,
      returnWallMeters: 1.8,
      leftReturnMeters: 0,
      hasIsland: false,
      islandMeters: 1.8,
      islandWaterfall: false,
      underCabinetLed: true,
      handleStyle: 'bar',
      backsplashStyle: 'matching-stone',
      hoodStyle: 'concealed',
      doorProfile: 'shaker-frame',
      seatingPackId: 'eames-molded-chair-glb',
      kitchenStylingId: 'sims4-countertop-microwave-glb',
      mainModules: [
        {
          id: 's4-1',
          kind: 'tall-fridge',
          hasUpperCabinet: false,
          upperStyle: 'none',
          glbUrl: '/models/extracted/sims4-smart-fridge.glb',
        },
        {
          id: 's4-2',
          kind: 'base-drawers',
          hasUpperCabinet: true,
          upperStyle: 'cabinet',
          glbUrl: '/models/extracted/sims4-base-counter.glb',
          upperGlbUrl: '/models/extracted/sims4-wall-cabinet.glb',
        },
        {
          id: 's4-3',
          kind: 'base-hob',
          hasUpperCabinet: true,
          upperStyle: 'cabinet',
          glbUrl: '/models/extracted/sims4-range-stove.glb',
          upperGlbUrl: '/models/extracted/sims4-bridge-cabinet.glb',
        },
        {
          id: 's4-4',
          kind: 'base-sink',
          hasUpperCabinet: true,
          upperStyle: 'cabinet',
          glbUrl: '/models/extracted/sims4-sink-cabinet.glb',
          upperGlbUrl: '/models/extracted/sims4-bridge-cabinet.glb',
        },
        {
          id: 's4-5',
          kind: 'base-doors',
          hasUpperCabinet: true,
          upperStyle: 'cabinet',
          glbUrl: '/models/extracted/sims4-base-counter.glb',
          upperGlbUrl: '/models/extracted/sims4-wall-cabinet.glb',
        },
        {
          id: 's4-6',
          kind: 'tall-pantry',
          hasUpperCabinet: false,
          upperStyle: 'none',
          glbUrl: '/models/extracted/sims4-tall-hutch-cabinet.glb',
        },
      ],
      returnModules: [
        {
          id: 's4-r1',
          kind: 'base-doors',
          hasUpperCabinet: false,
          upperStyle: 'none',
          glbUrl: '/models/extracted/sims4-base-counter.glb',
        },
        {
          id: 's4-r2',
          kind: 'base-drawers',
          hasUpperCabinet: false,
          upperStyle: 'none',
          glbUrl: '/models/extracted/sims4-base-counter.glb',
        },
        {
          id: 's4-r3',
          kind: 'base-doors',
          hasUpperCabinet: false,
          upperStyle: 'none',
          glbUrl: '/models/extracted/sims4-waterfall-counter.glb',
        },
      ],
      leftReturnModules: [],
      roomShell: {
        wallHex: '#EBE6DC',
        floorHex: '#C29D72',
        ceilingHex: '#F3EFE7',
        hasLeftWall: false,
        hasRightWall: true,
        windowOnWall: 'right',
        windowAlign: 'center',
        floorStyle: 'wood',
      },
      detectedSummary:
        '3.6m × 1.8m L-shape layout assembled from extracted 3D touchscreen fridge, countertop microwave, 4-burner stove, sink & hutch cabinets.',
    },
  },
  {
    id: 'scenario-studio-galley',
    title: 'Studio Apartment Galley',
    subtitle:
      'Compact single-wall run with built-in fridge bay, 4-burner hob, sink, and dishwasher space.',
    category: 'Kitchen',
    neighborhoodTag: 'Bedsitter / Studio',
    roomSpanText: '2.4m Straight',
    imageUrl: '/src/assets/images/scenario_studio_galley_1797435433552.jpg',
    cabinetMaterialId: 'supagloss-white',
    counterMaterialId: 'white-quartz',
    hardwareFinishId: 'stainless-steel',
    blueprint: {
      id: 'bp-scenario-studio-galley',
      source: 'preset-custom',
      title: 'Studio Apartment Galley',
      category: 'Kitchen',
      shape: 'straight',
      returnSide: 'none',
      mainWallMeters: 2.4,
      returnWallMeters: 0,
      leftReturnMeters: 0,
      hasIsland: false,
      islandMeters: 1.4,
      islandWaterfall: false,
      underCabinetLed: true,
      handleStyle: 'gola-handleless',
      backsplashStyle: 'subway-tile',
      hoodStyle: 'chimney',
      doorProfile: 'slab',
      seatingPackId: 'none',
      kitchenStylingId: 'espresso-coffee-bar',
      mainModules: [
        {
          id: 'sg-1',
          kind: 'tall-fridge',
          hasUpperCabinet: false,
          upperStyle: 'none',
          glbUrl: '/models/extracted/atelier-french-fridge.glb',
        },
        {
          id: 'sg-2',
          kind: 'base-hob',
          hasUpperCabinet: false,
          upperStyle: 'none',
          upperGlbUrl: '/models/extracted/atelier-extractor-hood.glb',
        },
        mod('sg-3', 'base-sink', 'cabinet'),
        mod('sg-4', 'base-dishwasher', 'open-shelf'),
      ],
      returnModules: [],
      leftReturnModules: [],
      roomShell: {
        wallHex: '#EBE6DC',
        floorHex: '#B8B1A6',
        ceilingHex: '#F3EFE7',
        hasLeftWall: false,
        hasRightWall: true,
        windowOnWall: 'right',
        windowAlign: 'center',
        floorStyle: 'tile',
      },
      detectedSummary:
        'Compact 2.4m straight studio wall with chimney hood, subway tile backsplash, and right window.',
    },
  },
  {
    id: 'scenario-kilimani-lshape',
    title: 'Kilimani 2-Bed L-Shape',
    subtitle:
      'Warm oak melamine cabinetry with tall oven column, open corner shelf, and sunlit window sink.',
    category: 'Kitchen',
    neighborhoodTag: '1–2BR Apartment',
    roomSpanText: '3.0m × 2.4m L-Shape',
    imageUrl: '/src/assets/images/scenario_kilimani_lshape_1797435434875.jpg',
    cabinetMaterialId: 'rustic-oak',
    counterMaterialId: 'white-quartz',
    hardwareFinishId: 'brushed-brass',
    blueprint: {
      id: 'bp-scenario-kilimani-lshape',
      source: 'preset-custom',
      title: 'Kilimani 2-Bed L-Shape',
      category: 'Kitchen',
      shape: 'l-shape',
      returnSide: 'right',
      mainWallMeters: 3.0,
      returnWallMeters: 2.4,
      leftReturnMeters: 0,
      hasIsland: false,
      islandMeters: 1.8,
      islandWaterfall: false,
      underCabinetLed: true,
      handleStyle: 'bar',
      backsplashStyle: 'subway-tile',
      hoodStyle: 'concealed',
      doorProfile: 'shaker-frame',
      seatingPackId: 'none',
      kitchenStylingId: 'atelier-espresso-porcelain-glb',
      mainModules: [
        {
          id: 'kl-1',
          kind: 'tall-oven',
          hasUpperCabinet: false,
          upperStyle: 'none',
          glbUrl: '/models/extracted/atelier-double-oven-tower.glb',
        },
        mod('kl-2', 'base-doors', 'cabinet'),
        {
          id: 'kl-3',
          kind: 'base-hob',
          hasUpperCabinet: false,
          upperStyle: 'none',
          upperGlbUrl: '/models/extracted/atelier-extractor-hood.glb',
        },
        mod('kl-4', 'base-drawers', 'cabinet'),
        mod('kl-5', 'base-open-shelves', 'open-shelf'),
      ],
      returnModules: [
        mod('kl-r1', 'base-dishwasher', 'none'),
        mod('kl-r2', 'base-sink', 'none'),
        {
          id: 'kl-r3',
          kind: 'base-drawers',
          hasUpperCabinet: false,
          upperStyle: 'none',
          glbUrl: '/models/extracted/atelier-drawer-basket-base.glb',
        },
        mod('kl-r4', 'base-doors', 'none'),
      ],
      leftReturnModules: [],
      roomShell: {
        wallHex: '#E5DFD3',
        floorHex: '#B6895B',
        ceilingHex: '#F2EEE6',
        hasLeftWall: false,
        hasRightWall: true,
        windowOnWall: 'right',
        windowAlign: 'center',
        floorStyle: 'wood',
      },
      detectedSummary:
        '3.0m oven + hob main wall paired with a 2.4m right-return window sink wing.',
    },
  },
  {
    id: 'scenario-karen-island',
    title: 'Karen Waterfall Island',
    subtitle:
      'Open-plan family hub pairing full-height fridge & oven towers with a waterfall cooking island.',
    category: 'Kitchen',
    neighborhoodTag: 'Open-Plan Family',
    roomSpanText: '4.2m + 2.4m Island',
    imageUrl: '/src/assets/images/scenario_karen_island_1797435433232.jpg',
    cabinetMaterialId: 'matte-charcoal',
    counterMaterialId: 'white-quartz',
    hardwareFinishId: 'matte-black',
    blueprint: {
      id: 'bp-scenario-karen-island',
      source: 'preset-custom',
      title: 'Karen Waterfall Island',
      category: 'Kitchen',
      shape: 'island',
      returnSide: 'none',
      mainWallMeters: 4.2,
      returnWallMeters: 0,
      leftReturnMeters: 0,
      hasIsland: true,
      islandMeters: 2.4,
      islandWaterfall: true,
      islandHasSink: false,
      islandHasHob: true,
      underCabinetLed: true,
      handleStyle: 'bar',
      backsplashStyle: 'subway-tile',
      hoodStyle: 'concealed',
      doorProfile: 'slab',
      seatingPackId: 'taburete-hydraulic-stool-glb',
      kitchenStylingId: 'lived-in-chef',
      mainModules: [
        {
          id: 'ki-1',
          kind: 'tall-fridge',
          hasUpperCabinet: false,
          upperStyle: 'none',
          glbUrl: '/models/extracted/atelier-french-fridge.glb',
        },
        {
          id: 'ki-2',
          kind: 'tall-oven',
          hasUpperCabinet: false,
          upperStyle: 'none',
          glbUrl: '/models/extracted/atelier-double-oven-tower.glb',
        },
        {
          id: 'ki-3',
          kind: 'base-drawers',
          hasUpperCabinet: true,
          upperStyle: 'open-shelf',
          glbUrl: '/models/extracted/atelier-drawer-basket-base.glb',
        },
        mod('ki-4', 'base-sink', 'open-shelf'),
        mod('ki-5', 'base-dishwasher', 'cabinet'),
        mod('ki-6', 'base-doors', 'cabinet'),
        mod('ki-7', 'tall-pantry', 'none'),
      ],
      returnModules: [],
      leftReturnModules: [],
      roomShell: {
        wallHex: '#EBE7DF',
        floorHex: '#A97B50',
        ceilingHex: '#F5F2EC',
        hasLeftWall: false,
        hasRightWall: false,
        windowOnWall: 'none',
        floorStyle: 'wood',
      },
      detectedSummary:
        '4.2m matte charcoal feature wall with floating shelves + 2.4m waterfall quartz hob island.',
    },
  },
  {
    id: 'scenario-chef-ushape',
    title: 'Chef Wrap-Around U-Shape',
    subtitle:
      'Three-wall walnut & granite culinary suite with dishwasher, wine rack bay, and garden window.',
    category: 'Kitchen',
    neighborhoodTag: 'Chef / Villa Kitchen',
    roomSpanText: '3.6m + Dual 2.4m Wings',
    imageUrl: '/src/assets/images/scenario_chef_ushape_1797435436048.jpg',
    cabinetMaterialId: 'sahara-walnut',
    counterMaterialId: 'nairobi-granite',
    hardwareFinishId: 'stainless-steel',
    blueprint: {
      id: 'bp-scenario-chef-ushape',
      source: 'preset-custom',
      title: 'Chef Wrap-Around U-Shape',
      category: 'Kitchen',
      shape: 'u-shape',
      returnSide: 'both',
      mainWallMeters: 3.6,
      returnWallMeters: 2.4,
      leftReturnMeters: 2.4,
      hasIsland: false,
      islandMeters: 1.8,
      islandWaterfall: false,
      underCabinetLed: true,
      handleStyle: 'bar',
      backsplashStyle: 'matching-stone',
      hoodStyle: 'chimney',
      doorProfile: 'shaker-frame',
      seatingPackId: 'none',
      kitchenStylingId: 'botanical-atelier',
      mainModules: [
        mod('cu-1', 'base-doors', 'cabinet'),
        mod('cu-2', 'base-dishwasher', 'cabinet'),
        mod('cu-3', 'base-sink', 'none'),
        mod('cu-4', 'base-wine', 'cabinet'),
        mod('cu-5', 'base-drawers', 'cabinet'),
        mod('cu-6', 'base-doors', 'cabinet'),
      ],
      returnModules: [
        mod('cu-r1', 'base-doors', 'none'),
        {
          id: 'cu-r2',
          kind: 'tall-fridge',
          hasUpperCabinet: false,
          upperStyle: 'none',
          glbUrl: '/models/extracted/atelier-french-fridge.glb',
        },
        {
          id: 'cu-r3',
          kind: 'tall-oven',
          hasUpperCabinet: false,
          upperStyle: 'none',
          glbUrl: '/models/extracted/atelier-double-oven-tower.glb',
        },
        mod('cu-r4', 'base-drawers', 'none'),
      ],
      leftReturnModules: [
        mod('cu-l1', 'base-doors', 'none'),
        mod('cu-l2', 'base-hob', 'none'),
        {
          id: 'cu-l3',
          kind: 'base-drawers',
          hasUpperCabinet: false,
          upperStyle: 'none',
          glbUrl: '/models/extracted/atelier-drawer-basket-base.glb',
        },
        mod('cu-l4', 'base-doors', 'none'),
      ],
      roomShell: {
        wallHex: '#E0D9CD',
        floorHex: '#CFC7BA',
        ceilingHex: '#EFEBE2',
        hasLeftWall: true,
        hasRightWall: true,
        windowOnWall: 'back',
        windowAlign: 'center',
        floorStyle: 'tile',
      },
      detectedSummary:
        'Symmetrical U-shape layout with centered sink window, wine rack bay, and tall appliance wing.',
    },
  },
  {
    id: 'scenario-glass-straight',
    title: 'Herringbone & Glass Display',
    subtitle:
      'Handleless Gola run with illuminated glass upper cabinets, canopy hood, and breakfast bar.',
    category: 'Kitchen',
    neighborhoodTag: 'Contemporary Townhouse',
    roomSpanText: '4.2m + 2.0m Island',
    imageUrl: '/src/assets/images/scenario_glass_straight_1797435435331.jpg',
    cabinetMaterialId: 'rustic-oak',
    counterMaterialId: 'carrara-marble',
    hardwareFinishId: 'brushed-brass',
    blueprint: {
      id: 'bp-scenario-glass-straight',
      source: 'preset-custom',
      title: 'Herringbone & Glass Display',
      category: 'Kitchen',
      shape: 'island',
      returnSide: 'none',
      mainWallMeters: 4.2,
      returnWallMeters: 0,
      leftReturnMeters: 0,
      hasIsland: true,
      islandMeters: 2.0,
      islandWaterfall: true,
      islandHasSink: false,
      islandHasHob: false,
      underCabinetLed: true,
      handleStyle: 'gola-handleless',
      backsplashStyle: 'herringbone-tile',
      hoodStyle: 'canopy',
      doorProfile: 'fluted-reed',
      seatingPackId: 'vitra-eames-plastic-glb',
      kitchenStylingId: 'atelier-espresso-porcelain-glb',
      mainModules: [
        {
          id: 'gs-1',
          kind: 'tall-oven',
          hasUpperCabinet: false,
          upperStyle: 'none',
          glbUrl: '/models/extracted/atelier-double-oven-tower.glb',
        },
        mod('gs-2', 'base-drawers', 'none'),
        {
          id: 'gs-3',
          kind: 'base-hob',
          hasUpperCabinet: false,
          upperStyle: 'none',
          upperGlbUrl: '/models/extracted/atelier-extractor-hood.glb',
        },
        {
          id: 'gs-4',
          kind: 'base-doors',
          hasUpperCabinet: true,
          upperStyle: 'glass-cabinet',
          upperGlbUrl: '/models/extracted/atelier-glass-vitrine-upper.glb',
        },
        mod('gs-5', 'base-sink', 'glass-cabinet'),
        {
          id: 'gs-6',
          kind: 'base-drawers',
          hasUpperCabinet: true,
          upperStyle: 'glass-cabinet',
          upperGlbUrl: '/models/extracted/atelier-glass-vitrine-upper.glb',
        },
        mod('gs-7', 'base-open-shelves', 'open-shelf'),
      ],
      returnModules: [],
      leftReturnModules: [],
      roomShell: {
        wallHex: '#EDE8DF',
        floorHex: '#C29D72',
        ceilingHex: '#F5F2EB',
        hasLeftWall: true,
        hasRightWall: false,
        windowOnWall: 'left',
        windowAlign: 'center',
        floorStyle: 'wood',
      },
      detectedSummary:
        'Handleless run with herringbone backsplash, canopy extractor, glass display uppers, and travertine island.',
    },
  },
  {
    id: 'scenario-walkin-wardrobe',
    title: 'Master Walk-In & Vanity',
    subtitle:
      'Floor-to-ceiling tinted glass hanging bays, sliding mirror door, seated vanity desk, and island.',
    category: 'Wardrobe',
    neighborhoodTag: 'Primary Bedroom Suite',
    roomSpanText: '4.2m + Dressing Island',
    imageUrl: '/src/assets/images/scenario_walkin_wardrobe_1797435435416.jpg',
    cabinetMaterialId: 'rustic-oak',
    counterMaterialId: 'carrara-marble',
    hardwareFinishId: 'brushed-brass',
    blueprint: {
      id: 'bp-scenario-walkin-wardrobe',
      source: 'preset-custom',
      title: 'Master Walk-In & Vanity',
      category: 'Wardrobe',
      shape: 'wardrobe',
      returnSide: 'none',
      mainWallMeters: 4.2,
      returnWallMeters: 0,
      leftReturnMeters: 0,
      hasIsland: true,
      islandMeters: 2.0,
      islandWaterfall: false,
      underCabinetLed: true,
      handleStyle: 'knobs',
      backsplashStyle: 'matching-stone',
      hoodStyle: 'chimney',
      doorProfile: 'shaker-frame',
      seatingPackId: 'brass-velvet-chairs',
      wardrobeOrganizerId: 'tailored-boutique',
      mainModules: [
        { id: 'ww-1', kind: 'hanging-glass' },
        { id: 'ww-2', kind: 'hanging-glass' },
        { id: 'ww-3', kind: 'sliding-mirror' },
        { id: 'ww-4', kind: 'shelves-drawers' },
        { id: 'ww-5', kind: 'hanging-solid' },
        { id: 'ww-6', kind: 'vanity-desk' },
        { id: 'ww-7', kind: 'tall-linen' },
      ],
      returnModules: [],
      leftReturnModules: [],
      roomShell: {
        wallHex: '#E5DED2',
        floorHex: '#9C724A',
        ceilingHex: '#F3EFE7',
        hasLeftWall: true,
        hasRightWall: true,
        windowOnWall: 'none',
        floorStyle: 'wood',
      },
      detectedSummary:
        '7-bay walk-in wardrobe combining glass showcases, full mirror bay, seated vanity desk, and dresser island.',
    },
  },
];

export function cloneBlueprintForStudio(
  sourceBp: RoomBlueprint,
  sourceMode: RoomBlueprint['source'] = 'preset-custom'
): RoomBlueprint {
  const cloneMod = (m: BlueprintModule, prefix: string): BlueprintModule => ({
    ...m,
    id: makeModuleId(prefix),
  });

  return {
    ...sourceBp,
    id: `bp-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    source: sourceMode,
    mainModules: sourceBp.mainModules.map((m) => cloneMod(m, 'm')),
    returnModules: sourceBp.returnModules.map((m) => cloneMod(m, 'r')),
    leftReturnModules: sourceBp.leftReturnModules.map((m) => cloneMod(m, 'l')),
    roomShell: { ...sourceBp.roomShell },
  };
}

export function loadSavedScenarios(): RealLifeScenario[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(SAVED_SCENARIOS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const valid: RealLifeScenario[] = [];
    for (const item of parsed) {
      if (!item || typeof item !== 'object') continue;
      const sanitizedBp = sanitizeBlueprint(item.blueprint);
      if (!sanitizedBp) continue;
      valid.push({
        id: String(item.id || `saved-${Date.now()}`),
        title: String(item.title || sanitizedBp.title).slice(0, 60),
        subtitle: String(
          item.subtitle ||
            sanitizedBp.detectedSummary ||
            'Custom saved 3D studio configuration.'
        ).slice(0, 140),
        category: sanitizedBp.category,
        neighborhoodTag: 'Saved 3D Design',
        roomSpanText: String(
          item.roomSpanText || `${sanitizedBp.mainWallMeters.toFixed(1)}m ${sanitizedBp.shape}`
        ),
        imageUrl: typeof item.imageUrl === 'string' ? item.imageUrl : undefined,
        blueprint: sanitizedBp,
        cabinetMaterialId: String(item.cabinetMaterialId || 'supagloss-white'),
        counterMaterialId: String(item.counterMaterialId || 'white-quartz'),
        hardwareFinishId: String(item.hardwareFinishId || 'brushed-brass'),
        isUserSaved: true,
        createdAt: typeof item.createdAt === 'string' ? item.createdAt : undefined,
      });
    }
    return valid;
  } catch {
    return [];
  }
}

export function persistSavedScenarios(list: RealLifeScenario[]): void {
  if (typeof window === 'undefined') return;
  try {
    const trimmed = list.slice(0, MAX_SAVED_SCENARIOS);
    window.localStorage.setItem(SAVED_SCENARIOS_STORAGE_KEY, JSON.stringify(trimmed));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export async function createCompactSnapshotThumbnail(
  dataUrl: string
): Promise<string | undefined> {
  if (!dataUrl || typeof document === 'undefined') return undefined;
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      try {
        const targetW = 480;
        const targetH = 360;
        const canvas = document.createElement('canvas');
        canvas.width = targetW;
        canvas.height = targetH;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(undefined);
          return;
        }
        const srcAspect = img.width / Math.max(1, img.height);
        const dstAspect = targetW / targetH;
        let sx = 0;
        let sy = 0;
        let sw = img.width;
        let sh = img.height;
        if (srcAspect > dstAspect) {
          sw = img.height * dstAspect;
          sx = (img.width - sw) / 2;
        } else {
          sh = img.width / dstAspect;
          sy = (img.height - sh) / 2;
        }
        ctx.drawImage(img, sx, sy, sw, sh, 0, 0, targetW, targetH);
        resolve(canvas.toDataURL('image/jpeg', 0.72));
      } catch {
        resolve(undefined);
      }
    };
    img.onerror = () => resolve(undefined);
    img.src = dataUrl;
  });
}
