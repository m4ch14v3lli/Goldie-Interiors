import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  BacksplashStyle,
  BlueprintModule,
  BlueprintShape,
  DoorProfileId,
  FloorStyle,
  HandleStyle,
  HoodStyle,
  KITCHEN_MODULE_KINDS,
  KITCHEN_MODULE_META,
  RoomBlueprint,
  UpperCabinetStyle,
  WARDROBE_MODULE_KINDS,
  WARDROBE_MODULE_META,
  WindowWallPlacement,
  buildMainModulesForCount,
  buildReturnModulesForCount,
  clampMeters,
  createDefaultBlueprint,
  getBlueprintMetrics,
  makeModuleId,
  mapBlueprintToBaseLayoutId,
} from '../data/blueprint';
import {
  CabinetMaterialId,
  CabinetMaterialOption,
  CameraPresetId,
  CounterMaterialId,
  CounterMaterialOption,
  HardwareFinishId,
  HardwareFinishOption,
  LayoutId,
  WhiteLabelConfig,
  calculateQuoteBreakdown,
  formatKES,
} from '../data/catalog';
import {
  REAL_LIFE_SCENARIOS,
  RealLifeScenario,
  cloneBlueprintForStudio,
  createCompactSnapshotThumbnail,
} from '../data/scenarios';
import {
  CatalogObjectCategory,
  CatalogObjectDesign,
  DeveloperCatalogPackId,
  DoorProfileOption,
  FALLBACK_DOOR_PROFILES,
  FALLBACK_KITCHEN_STYLING,
  FALLBACK_OBJECT_CATALOG,
  FALLBACK_SEATING_PACKS,
  FALLBACK_WARDROBE_ORGANIZERS,
  KitchenStylingOption,
  LoadedAssetCatalogs,
  ObjectFinishSurface,
  SeatingPackOption,
  SeatingSilhouette,
  WardrobeOrganizerOption,
} from '../services/assetCatalogService';
import { DOOR_FAMILY_LABELS, DoorFamily } from '../data/doorProfiles';
import {
  DoorProfileVisualPreview,
  KitchenStylingVisualPreview,
  LayoutVisualArtwork,
  SeatingVisualPreview,
  WardrobeOrganizerVisualPreview,
} from './DeveloperDesignPreviews';
import { ObjectPreview3D, ObjectThumbnail3D } from './ObjectPreview3D';
import { Viewport3D } from './Viewport3D';
import {
  Camera,
  Check,
  Code2,
  Copy,
  Download,
  Eye,
  FolderLock,
  Grid2x2,
  Pencil,
  Plus,
  RefreshCw,
  RotateCw,
  Save,
  Search,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';

interface PackMeta {
  id: DeveloperCatalogPackId;
  fileName: string;
  label: string;
}

const DEV_PACK_META: PackMeta[] = [
  { id: 'objects', fileName: 'objects.json', label: '3D Objects & Appliances' },
  { id: 'layouts', fileName: 'layouts.json', label: 'Layouts & Scenarios' },
  { id: 'seating', fileName: 'seating.json', label: 'Seating & Chairs' },
  {
    id: 'wardrobe-organizers',
    fileName: 'wardrobe-organizers.json',
    label: 'Wardrobe Organization',
  },
  { id: 'kitchen-styling', fileName: 'kitchen-styling.json', label: 'Kitchen Styling' },
  { id: 'door-profiles', fileName: 'door-profiles.json', label: 'Door Profiles' },
  { id: 'index', fileName: 'index.json', label: 'Catalog Manifest' },
];

const OBJECT_CATEGORY_LABELS: Record<CatalogObjectCategory, string> = {
  chairs: 'Chairs & Stools',
  fridges: 'Fridges & Chillers',
  cabinets: 'Cabinets & Wardrobes',
  cookers: 'Cookers & Ovens',
  sinks: 'Sinks & Dishwashers',
  more: 'Hoods & More',
};

const OBJECT_VARIANTS_BY_CATEGORY: Record<
  CatalogObjectCategory,
  Array<{ id: string; label: string; defaults: Partial<CatalogObjectDesign> }>
> = {
  chairs: [
    {
      id: 'curved-boucle',
      label: 'Curved Boucle Stool',
      defaults: { widthM: 0.48, heightM: 0.92, depthM: 0.5, finishSurface: 'fabric-matte', hasBackrest: true },
    },
    {
      id: 'saddle-wood',
      label: 'Carved Timber Saddle Stool',
      defaults: { widthM: 0.46, heightM: 0.66, depthM: 0.38, finishSurface: 'wood-grain', hasBackrest: false },
    },
    {
      id: 'velvet-brass',
      label: 'Velvet & Brass Lounge Chair',
      defaults: { widthM: 0.52, heightM: 0.84, depthM: 0.52, finishSurface: 'fabric-matte', hasBackrest: true },
    },
    {
      id: 'wire-sled',
      label: 'Wire Sled Minimal Stool',
      defaults: { widthM: 0.46, heightM: 0.88, depthM: 0.48, finishSurface: 'matte', hasBackrest: true },
    },
    {
      id: 'banquette-bench',
      label: 'Upholstered Banquette Bench',
      defaults: { widthM: 1.6, heightM: 0.82, depthM: 0.58, finishSurface: 'fabric-matte', hasBackrest: true },
    },
  ],
  fridges: [
    {
      id: 'french-door-dispenser',
      label: 'French-Door Stainless Fridge',
      defaults: { widthM: 0.9, heightM: 2.1, depthM: 0.64, finishSurface: 'brushed-metal', hasGlass: true },
    },
    {
      id: 'side-by-side-matte',
      label: 'Side-by-Side Matte Fridge',
      defaults: { widthM: 0.92, heightM: 2.05, depthM: 0.64, finishSurface: 'matte', hasGlass: false },
    },
    {
      id: 'single-door-tall',
      label: 'Single-Column Larder Fridge',
      defaults: { widthM: 0.6, heightM: 2.14, depthM: 0.6, finishSurface: 'brushed-metal', hasGlass: false },
    },
    {
      id: 'glass-wine-fridge',
      label: 'Glass Wine & Beverage Column',
      defaults: { widthM: 0.6, heightM: 1.85, depthM: 0.6, finishSurface: 'gloss', hasGlass: true },
    },
  ],
  cabinets: [
    {
      id: 'base-drawers-shaker',
      label: '3-Drawer Base Cabinet + Stone Top',
      defaults: { widthM: 0.8, heightM: 0.9, depthM: 0.6, doorProfile: 'shaker-frame', finishSurface: 'matte', hasGlass: false },
    },
    {
      id: 'tall-pantry-fluted',
      label: 'Full-Height Fluted Tall Pantry',
      defaults: { widthM: 0.65, heightM: 2.2, depthM: 0.6, doorProfile: 'fluted-reed', finishSurface: 'wood-grain', hasGlass: false },
    },
    {
      id: 'wardrobe-glass',
      label: 'Illuminated Glass Wardrobe Bay',
      defaults: { widthM: 0.8, heightM: 2.24, depthM: 0.6, doorProfile: 'shaker-frame', finishSurface: 'wood-grain', hasGlass: true },
    },
    {
      id: 'open-shelf-unit',
      label: 'Open Ceramic & Herb Shelf Unit',
      defaults: { widthM: 0.7, heightM: 0.9, depthM: 0.58, doorProfile: 'slab', finishSurface: 'wood-grain', hasGlass: false },
    },
  ],
  cookers: [
    {
      id: 'oven-microwave-tower',
      label: 'Built-In Oven & Microwave Tower',
      defaults: { widthM: 0.65, heightM: 2.2, depthM: 0.6, finishSurface: 'brushed-metal', hasGlass: true, burnerCount: 0 },
    },
    {
      id: 'freestanding-range-5burner',
      label: 'Freestanding Cast-Iron Gas Range',
      defaults: { widthM: 0.9, heightM: 0.9, depthM: 0.62, finishSurface: 'brushed-metal', hasGlass: true, burnerCount: 5 },
    },
  ],
  sinks: [
    {
      id: 'undermount-swan-faucet',
      label: 'Undermount Basin & Gooseneck Mixer',
      defaults: { widthM: 0.8, heightM: 0.9, depthM: 0.6, doorProfile: 'shaker-frame', finishSurface: 'gloss' },
    },
    {
      id: 'stainless-dishwasher',
      label: 'OLED Fascia Built-In Dishwasher',
      defaults: { widthM: 0.65, heightM: 0.9, depthM: 0.6, doorProfile: 'slab', finishSurface: 'brushed-metal' },
    },
  ],
  more: [
    {
      id: 'chimney-hood',
      label: 'Architectural Chimney Extractor',
      defaults: { widthM: 0.9, heightM: 0.88, depthM: 0.5, finishSurface: 'brushed-metal', hasGlass: false },
    },
  ],
};

export interface ActiveStudioStateSummary {
  layoutId: LayoutId;
  wallLengthMeters: number;
  cabinetMaterialId: CabinetMaterialId;
  counterMaterialId: CounterMaterialId;
  hardwareFinishId: HardwareFinishId;
  customBlueprint: RoomBlueprint | null;
}

interface DeveloperCatalogStudioProps {
  developerEmail: string;
  devPacks: Partial<Record<DeveloperCatalogPackId, unknown>>;
  activeDevPack: DeveloperCatalogPackId;
  devDraftJson: string;
  devLoading: boolean;
  devSaving: boolean;
  devError: string;
  boards: CabinetMaterialOption[];
  stones: CounterMaterialOption[];
  hardwareList: HardwareFinishOption[];
  whiteLabel: WhiteLabelConfig;
  activeStudioState?: ActiveStudioStateSummary;
  onSelectPack: (packId: DeveloperCatalogPackId) => void;
  onChangeDraftJson: (json: string) => void;
  onReloadAll: (packToSelect?: DeveloperCatalogPackId) => Promise<void> | void;
  onSaveRawJson: () => Promise<void> | void;
  onSavePackData: (
    packId: DeveloperCatalogPackId,
    data: unknown,
    successMessage?: string
  ) => Promise<boolean>;
  onDownloadPack: () => void;
  onFormatJson: () => void;
  onPreviewInStudio?: (scenario: RealLifeScenario) => void;
  onToast: (msg: string) => void;
}

type LayoutCategoryFilter = 'all' | 'Kitchen' | 'Wardrobe';
type LayoutBuilderSection = 'overview' | 'bays' | 'finishes';

function readPackItems<T>(raw: unknown, fallback: T[]): T[] {
  const rec = raw as { items?: unknown } | undefined;
  if (Array.isArray(rec?.items)) return rec.items as T[];
  return fallback;
}

function slugifyId(prefix: string, title: string): string {
  const clean = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 36);
  return `${prefix}-${clean || 'design'}-${Date.now().toString(36).slice(-4)}`;
}

function formatSpanText(bp: RoomBlueprint): string {
  if (bp.category === 'Wardrobe' || bp.shape === 'wardrobe') {
    return bp.hasIsland
      ? `${bp.mainWallMeters.toFixed(1)}m + ${bp.islandMeters.toFixed(1)}m Island`
      : `${bp.mainWallMeters.toFixed(1)}m Wardrobe`;
  }
  if (bp.shape === 'u-shape') {
    return `${bp.mainWallMeters.toFixed(1)}m U-Shape`;
  }
  if (bp.shape === 'l-shape') {
    return bp.hasIsland
      ? `${bp.mainWallMeters.toFixed(1)}m L + ${bp.islandMeters.toFixed(1)}m Island`
      : `${bp.mainWallMeters.toFixed(1)}m × ${bp.returnWallMeters.toFixed(1)}m L-Shape`;
  }
  if (bp.hasIsland) {
    return `${bp.mainWallMeters.toFixed(1)}m + ${bp.islandMeters.toFixed(1)}m Island`;
  }
  return `${bp.mainWallMeters.toFixed(1)}m Straight`;
}

export const DeveloperCatalogStudio: React.FC<DeveloperCatalogStudioProps> = ({
  developerEmail,
  devPacks,
  activeDevPack,
  devDraftJson,
  devLoading,
  devSaving,
  devError,
  boards,
  stones,
  hardwareList,
  whiteLabel,
  activeStudioState,
  onSelectPack,
  onChangeDraftJson,
  onReloadAll,
  onSaveRawJson,
  onSavePackData,
  onDownloadPack,
  onFormatJson,
  onPreviewInStudio,
  onToast,
}) => {
  const [viewMode, setViewMode] = useState<'visual' | 'json'>('visual');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [layoutCategoryFilter, setLayoutCategoryFilter] =
    useState<LayoutCategoryFilter>('all');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  // Interactive 3D Layout Modal State (Add / Edit / Inspect)
  const [layoutModalOpen, setLayoutModalOpen] = useState<boolean>(false);
  const [editingLayoutIndex, setEditingLayoutIndex] = useState<number | null>(null);
  const [layoutDraft, setLayoutDraft] = useState<RealLifeScenario | null>(null);
  const [builderSection, setBuilderSection] = useState<LayoutBuilderSection>('overview');
  const [previewDoorsOpen, setPreviewDoorsOpen] = useState<boolean>(false);
  const [previewCameraPreset, setPreviewCameraPreset] =
    useState<CameraPresetId>('overview');
  const [capturingThumb, setCapturingThumb] = useState<boolean>(false);
  const previewCaptureFnRef = useRef<(() => string) | null>(null);

  // Interactive 3D Object Builder Modal State (Chairs, Fridges, Cabinets, Cookers, Sinks, More)
  const [objectCategoryFilter, setObjectCategoryFilter] = useState<
    'all' | CatalogObjectCategory
  >('all');
  const [objectModalOpen, setObjectModalOpen] = useState<boolean>(false);
  const [editingObjectIndex, setEditingObjectIndex] = useState<number | null>(null);
  const [objectDraft, setObjectDraft] = useState<CatalogObjectDesign | null>(null);
  const [objDoorsOpen, setObjDoorsOpen] = useState<boolean>(false);
  const [objAutoRotate, setObjAutoRotate] = useState<boolean>(true);
  const [syncChairToSeatingPack, setSyncChairToSeatingPack] = useState<boolean>(true);

  // Add / Edit Modal State for Seating, Wardrobe, Kitchen Styling, Door Profiles
  const [assetModalOpen, setAssetModalOpen] = useState<boolean>(false);
  const [editingAssetIndex, setEditingAssetIndex] = useState<number | null>(null);
  const [seatingDraft, setSeatingDraft] = useState<SeatingPackOption | null>(null);
  const [wardrobeDraft, setWardrobeDraft] = useState<WardrobeOrganizerOption | null>(
    null
  );
  const [stylingDraft, setStylingDraft] = useState<KitchenStylingOption | null>(null);
  const [doorDraft, setDoorDraft] = useState<DoorProfileOption | null>(null);
  const [paletteInput, setPaletteInput] = useState<string>('');

  // Extract live items from private developer catalog JSON packs
  const objectItems = useMemo(
    () =>
      readPackItems<CatalogObjectDesign>(devPacks.objects, FALLBACK_OBJECT_CATALOG),
    [devPacks.objects]
  );
  const layouts = useMemo(
    () => readPackItems<RealLifeScenario>(devPacks.layouts, REAL_LIFE_SCENARIOS),
    [devPacks.layouts]
  );
  const seatingItems = useMemo(
    () => readPackItems<SeatingPackOption>(devPacks.seating, FALLBACK_SEATING_PACKS),
    [devPacks.seating]
  );
  const wardrobeItems = useMemo(
    () =>
      readPackItems<WardrobeOrganizerOption>(
        devPacks['wardrobe-organizers'],
        FALLBACK_WARDROBE_ORGANIZERS
      ),
    [devPacks['wardrobe-organizers']]
  );
  const kitchenStylingItems = useMemo(
    () =>
      readPackItems<KitchenStylingOption>(
        devPacks['kitchen-styling'],
        FALLBACK_KITCHEN_STYLING
      ),
    [devPacks['kitchen-styling']]
  );
  const doorProfileItems = useMemo(
    () =>
      readPackItems<DoorProfileOption>(
        devPacks['door-profiles'],
        FALLBACK_DOOR_PROFILES
      ),
    [devPacks['door-profiles']]
  );

  const liveDesignCatalogs: LoadedAssetCatalogs = useMemo(
    () => ({
      seating: seatingItems,
      wardrobeOrganizers: wardrobeItems,
      kitchenStyling: kitchenStylingItems,
      doorProfiles: doorProfileItems,
      objects: objectItems,
    }),
    [seatingItems, wardrobeItems, kitchenStylingItems, doorProfileItems, objectItems]
  );

  // Automatically drop back to visual mode when switching away from index.json
  useEffect(() => {
    if (activeDevPack === 'index') {
      setViewMode('json');
    }
    setConfirmDeleteId(null);
  }, [activeDevPack]);

  const queryLower = searchQuery.trim().toLowerCase();

  const filteredObjects = useMemo(() => {
    return objectItems.filter((obj) => {
      if (
        objectCategoryFilter !== 'all' &&
        obj.category !== objectCategoryFilter
      ) {
        return false;
      }
      if (!queryLower) return true;
      return (
        obj.name.toLowerCase().includes(queryLower) ||
        obj.subtitle.toLowerCase().includes(queryLower) ||
        obj.styleVariant.toLowerCase().includes(queryLower) ||
        OBJECT_CATEGORY_LABELS[obj.category].toLowerCase().includes(queryLower)
      );
    });
  }, [objectItems, objectCategoryFilter, queryLower]);

  const filteredLayouts = useMemo(() => {
    return layouts.filter((item) => {
      if (
        layoutCategoryFilter !== 'all' &&
        item.category !== layoutCategoryFilter
      ) {
        return false;
      }
      if (!queryLower) return true;
      return (
        item.title.toLowerCase().includes(queryLower) ||
        item.subtitle.toLowerCase().includes(queryLower) ||
        item.neighborhoodTag.toLowerCase().includes(queryLower)
      );
    });
  }, [layouts, layoutCategoryFilter, queryLower]);

  const filteredSeating = useMemo(
    () =>
      seatingItems.filter(
        (s) =>
          !queryLower ||
          s.name.toLowerCase().includes(queryLower) ||
          s.subtitle.toLowerCase().includes(queryLower)
      ),
    [seatingItems, queryLower]
  );

  const filteredWardrobe = useMemo(
    () =>
      wardrobeItems.filter(
        (w) =>
          !queryLower ||
          w.name.toLowerCase().includes(queryLower) ||
          w.subtitle.toLowerCase().includes(queryLower)
      ),
    [wardrobeItems, queryLower]
  );

  const filteredKitchenStyling = useMemo(
    () =>
      kitchenStylingItems.filter(
        (k) =>
          !queryLower ||
          k.name.toLowerCase().includes(queryLower) ||
          k.subtitle.toLowerCase().includes(queryLower)
      ),
    [kitchenStylingItems, queryLower]
  );

  const filteredDoorProfiles = useMemo(
    () =>
      doorProfileItems.filter(
        (d) =>
          !queryLower ||
          d.name.toLowerCase().includes(queryLower) ||
          d.subtitle.toLowerCase().includes(queryLower)
      ),
    [doorProfileItems, queryLower]
  );

  // =========================================================================
  // 3D OBJECTS CRUD (CHAIRS, FRIDGES, CABINETS, COOKERS, SINKS, MORE)
  // =========================================================================

  const openNewObjectBuilder = (defaultCategory?: CatalogObjectCategory) => {
    const cat: CatalogObjectCategory =
      defaultCategory ||
      (objectCategoryFilter !== 'all' ? objectCategoryFilter : 'chairs');
    const firstVariant = OBJECT_VARIANTS_BY_CATEGORY[cat][0];
    const baseColors: Record<
      CatalogObjectCategory,
      { p: string; s: string; a: string; name: string; sub: string }
    > = {
      chairs: {
        p: '#e8e0d3',
        s: '#201e1c',
        a: '#c5a059',
        name: 'Bespoke Counter Stool',
        sub: 'Custom upholstered island stool with sculpted frame',
      },
      fridges: {
        p: '#b8bfc7',
        s: '#272a30',
        a: '#d4d8dd',
        name: 'Architectural French Fridge',
        sub: 'Double-door brushed steel refrigerator with ice/water dispenser',
      },
      cabinets: {
        p: '#6e7f6d',
        s: '#ece8e0',
        a: '#c5a059',
        name: 'Bespoke Drawer Cabinet',
        sub: 'Soft-close joinery unit topped with engineered quartz',
      },
      cookers: {
        p: '#262523',
        s: '#c4cacf',
        a: '#ff8d3b',
        name: 'Built-In Convection Tower',
        sub: 'Illuminated stainless oven and speed-cook microwave stack',
      },
      sinks: {
        p: '#f4f1ea',
        s: '#b9c0c7',
        a: '#c5a059',
        name: 'Undermount Basin & Brass Tap',
        sub: 'Deep stainless sink basin paired with gooseneck mixer',
      },
      more: {
        p: '#bcc3ca',
        s: '#26282c',
        a: '#fff2d6',
        name: 'Architectural Chimney Hood',
        sub: 'Tapered brushed stainless range extractor with LED task bar',
      },
    };
    const preset = baseColors[cat];
    setEditingObjectIndex(null);
    setObjDoorsOpen(false);
    setObjAutoRotate(true);
    setSyncChairToSeatingPack(cat === 'chairs');
    setObjectDraft({
      id: slugifyId(`obj-${cat}`, preset.name),
      category: cat,
      styleVariant: firstVariant.id,
      name: preset.name,
      subtitle: preset.sub,
      widthM: firstVariant.defaults.widthM ?? 0.6,
      heightM: firstVariant.defaults.heightM ?? 0.9,
      depthM: firstVariant.defaults.depthM ?? 0.6,
      primaryHex: preset.p,
      secondaryHex: preset.s,
      accentHex: preset.a,
      finishSurface: firstVariant.defaults.finishSurface ?? 'matte',
      doorProfile: firstVariant.defaults.doorProfile ?? 'slab',
      hasGlass: firstVariant.defaults.hasGlass ?? false,
      hasBackrest: firstVariant.defaults.hasBackrest ?? false,
      burnerCount: firstVariant.defaults.burnerCount ?? 0,
      glbUrl: null,
    });
    setObjectModalOpen(true);
  };

  const openEditObjectBuilder = (item: CatalogObjectDesign, index: number) => {
    setEditingObjectIndex(index);
    setObjDoorsOpen(false);
    setObjAutoRotate(false);
    setSyncChairToSeatingPack(false);
    setObjectDraft({ ...item });
    setObjectModalOpen(true);
  };

  const handleDuplicateObject = async (item: CatalogObjectDesign) => {
    const copyName = `${item.name} Copy`;
    const cloned: CatalogObjectDesign = {
      ...item,
      id: slugifyId(`obj-${item.category}`, copyName),
      name: copyName,
    };
    await onSavePackData(
      'objects',
      { version: '1.0.0', items: [cloned, ...objectItems] },
      `Duplicated "${item.name}" in 3D Objects catalog`
    );
  };

  const handleSaveObjectModal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!objectDraft) return;
    const cleanName = objectDraft.name.trim();
    if (!cleanName) {
      onToast('Please enter a design name.');
      return;
    }

    const finalized: CatalogObjectDesign = {
      ...objectDraft,
      id:
        editingObjectIndex !== null
          ? objectDraft.id
          : slugifyId(`obj-${objectDraft.category}`, cleanName),
      name: cleanName,
      subtitle:
        objectDraft.subtitle.trim() ||
        `${OBJECT_CATEGORY_LABELS[objectDraft.category]} architectural 3D design.`,
      widthM: Math.max(0.32, Math.min(6.0, Number(objectDraft.widthM) || 0.6)),
      heightM: Math.max(0.4, Math.min(3.5, Number(objectDraft.heightM) || 0.9)),
      depthM: Math.max(0.3, Math.min(5.0, Number(objectDraft.depthM) || 0.55)),
    };

    const nextItems =
      editingObjectIndex !== null
        ? objectItems.map((x, idx) => (idx === editingObjectIndex ? finalized : x))
        : [finalized, ...objectItems];

    const ok = await onSavePackData(
      'objects',
      { version: '1.0.0', items: nextItems },
      editingObjectIndex !== null
        ? `Updated "${cleanName}" in 3D Objects catalog`
        : `Added "${cleanName}" to 3D Objects catalog`
    );
    if (!ok) return;

    if (
      finalized.category === 'chairs' &&
      syncChairToSeatingPack &&
      editingObjectIndex === null
    ) {
      const validSilhouettes: SeatingSilhouette[] = [
        'curved-boucle',
        'saddle-wood',
        'velvet-brass',
        'wire-sled',
        'banquette-bench',
      ];
      const sil = validSilhouettes.includes(
        finalized.styleVariant as SeatingSilhouette
      )
        ? (finalized.styleVariant as SeatingSilhouette)
        : 'curved-boucle';

      const newSeatingPack: SeatingPackOption = {
        id: finalized.id,
        name: finalized.name,
        subtitle: finalized.subtitle,
        silhouette: sil,
        applicableTo: ['kitchen-island', 'peninsula'],
        seatHex: finalized.primaryHex,
        frameHex: finalized.secondaryHex,
        footrestHex: finalized.accentHex,
        backrest: finalized.hasBackrest,
        seatHeightM: sil === 'saddle-wood' ? 0.66 : 0.65,
        defaultSpacingM: sil === 'banquette-bench' ? 1.8 : 0.68,
        maxCount: sil === 'banquette-bench' ? 1 : 4,
        glbUrl: finalized.glbUrl || null,
        glbYawDeg: finalized.glbYawDeg || 0,
      };
      await onSavePackData(
        'seating',
        { version: '1.0.0', items: [newSeatingPack, ...seatingItems] },
        `Added "${cleanName}" to 3D Objects & Studio Seating packs`
      );
    }

    setObjectModalOpen(false);
  };

  // =========================================================================
  // OPEN ADD / EDIT MODALS
  // =========================================================================

  const openNewLayoutBuilder = (fromActiveStudio = false) => {
    let baseBp: RoomBlueprint;
    let boardId = boards.find((b) => b.isAvailable)?.id || 'rustic-oak';
    let stoneId = stones.find((s) => s.isAvailable)?.id || 'white-quartz';
    let hwId = hardwareList.find((h) => h.isAvailable)?.id || 'brushed-brass';

    if (fromActiveStudio && activeStudioState) {
      baseBp = activeStudioState.customBlueprint
        ? cloneBlueprintForStudio(activeStudioState.customBlueprint, 'preset-custom')
        : createDefaultBlueprint(
            activeStudioState.layoutId,
            activeStudioState.wallLengthMeters
          );
      boardId = activeStudioState.cabinetMaterialId;
      stoneId = activeStudioState.counterMaterialId;
      hwId = activeStudioState.hardwareFinishId;
    } else {
      baseBp = createDefaultBlueprint('island', 3.6);
    }

    const title = fromActiveStudio
      ? baseBp.title || 'Studio Design Preset'
      : 'New Bespoke Design';
    const nextScenario: RealLifeScenario = {
      id: slugifyId('scenario', title),
      title,
      subtitle:
        baseBp.detectedSummary ||
        'Custom architectural cabinetry preset created in Developer Catalog Studio.',
      category: baseBp.category,
      neighborhoodTag: 'Bespoke Range',
      roomSpanText: formatSpanText(baseBp),
      imageUrl: undefined,
      cabinetMaterialId: boardId,
      counterMaterialId: stoneId,
      hardwareFinishId: hwId,
      blueprint: {
        ...baseBp,
        id: slugifyId('bp', title),
        source: 'preset-custom',
        title,
      },
    };

    setEditingLayoutIndex(null);
    setLayoutDraft(nextScenario);
    setBuilderSection('overview');
    setPreviewDoorsOpen(false);
    setPreviewCameraPreset('overview');
    setLayoutModalOpen(true);
  };

  const openEditLayoutBuilder = (item: RealLifeScenario, index: number) => {
    const clonedBp = cloneBlueprintForStudio(item.blueprint, 'preset-custom');
    setEditingLayoutIndex(index);
    setLayoutDraft({
      ...item,
      blueprint: {
        ...clonedBp,
        id: item.blueprint.id || slugifyId('bp', item.title),
        title: item.title,
      },
    });
    setBuilderSection('overview');
    setPreviewDoorsOpen(false);
    setPreviewCameraPreset('overview');
    setLayoutModalOpen(true);
  };

  const handleDuplicateLayout = async (item: RealLifeScenario) => {
    const copyTitle = `${item.title} Copy`;
    const cloned: RealLifeScenario = {
      ...item,
      id: slugifyId('scenario', copyTitle),
      title: copyTitle,
      blueprint: {
        ...cloneBlueprintForStudio(item.blueprint, 'preset-custom'),
        id: slugifyId('bp', copyTitle),
        title: copyTitle,
      },
    };
    const nextItems = [cloned, ...layouts];
    await onSavePackData(
      'layouts',
      { version: '1.0.0', items: nextItems },
      `Duplicated "${item.title}" in private layouts catalog`
    );
  };

  const handleDeletePackItem = async (
    packId: DeveloperCatalogPackId,
    index: number,
    label: string
  ) => {
    const current =
      packId === 'objects'
        ? objectItems
        : packId === 'layouts'
        ? layouts
        : packId === 'seating'
        ? seatingItems
        : packId === 'wardrobe-organizers'
        ? wardrobeItems
        : packId === 'kitchen-styling'
        ? kitchenStylingItems
        : doorProfileItems;

    if (current.length <= 1) {
      onToast('Keep at least one design item in this catalog pack.');
      return;
    }

    const nextItems = current.filter((_, idx) => idx !== index);
    await onSavePackData(
      packId,
      { version: '1.0.0', items: nextItems },
      `Removed "${label}" from private catalog`
    );
    setConfirmDeleteId(null);
  };

  const handleCapture3DThumbnail = async () => {
    if (!previewCaptureFnRef.current || !layoutDraft) return;
    setCapturingThumb(true);
    try {
      const dataUrl = previewCaptureFnRef.current();
      if (!dataUrl) {
        onToast('Could not capture 3D preview yet — wait a moment and try again.');
        return;
      }
      const thumb = await createCompactSnapshotThumbnail(dataUrl);
      setLayoutDraft((prev) => (prev ? { ...prev, imageUrl: thumb } : prev));
      onToast('Captured live 3D thumbnail onto this design');
    } catch {
      onToast('Snapshot capture failed — try saving without thumbnail');
    } finally {
      setCapturingThumb(false);
    }
  };

  const handleSaveLayoutModal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!layoutDraft) return;
    const cleanTitle = layoutDraft.title.trim();
    if (!cleanTitle) {
      onToast('Please enter a design title.');
      return;
    }

    const finalized: RealLifeScenario = {
      ...layoutDraft,
      title: cleanTitle,
      subtitle:
        layoutDraft.subtitle.trim() ||
        `${formatSpanText(layoutDraft.blueprint)} architectural design.`,
      neighborhoodTag: layoutDraft.neighborhoodTag.trim() || 'Curated Design',
      roomSpanText: formatSpanText(layoutDraft.blueprint),
      blueprint: {
        ...layoutDraft.blueprint,
        title: cleanTitle,
        source: 'preset-custom',
      },
    };

    const nextItems =
      editingLayoutIndex !== null
        ? layouts.map((entry, idx) => (idx === editingLayoutIndex ? finalized : entry))
        : [finalized, ...layouts];

    const ok = await onSavePackData(
      'layouts',
      { version: '1.0.0', items: nextItems },
      editingLayoutIndex !== null
        ? `Updated "${cleanTitle}" in Layouts catalog`
        : `Added "${cleanTitle}" to Layouts catalog`
    );
    if (ok) {
      setLayoutModalOpen(false);
    }
  };

  const openAssetEditor = (
    packId: DeveloperCatalogPackId,
    index: number | null
  ) => {
    setEditingAssetIndex(index);
    setSeatingDraft(null);
    setWardrobeDraft(null);
    setStylingDraft(null);
    setDoorDraft(null);

    if (packId === 'seating') {
      const base: SeatingPackOption =
        index !== null && seatingItems[index]
          ? { ...seatingItems[index] }
          : {
              id: slugifyId('seating', 'custom'),
              name: 'Custom Studio Bar Stools',
              subtitle: 'Sculpted seat silhouette with architectural steel frame',
              silhouette: 'curved-boucle',
              applicableTo: ['kitchen-island', 'peninsula'],
              seatHex: '#e8e0d3',
              frameHex: '#201e1c',
              footrestHex: '#c5a059',
              backrest: true,
              seatHeightM: 0.66,
              defaultSpacingM: 0.68,
              maxCount: 4,
              glbUrl: null,
            };
      setSeatingDraft(base);
    } else if (packId === 'wardrobe-organizers') {
      const base: WardrobeOrganizerOption =
        index !== null && wardrobeItems[index]
          ? { ...wardrobeItems[index], garmentPalette: [...wardrobeItems[index].garmentPalette] }
          : {
              id: slugifyId('wardrobe-org', 'custom'),
              name: 'Custom Capsule Closet Kit',
              subtitle: 'Balanced hanging rail, folded knit shelves, and shoe display',
              hangingDensity: 'medium',
              garmentStyle: 'tailored-coats',
              foldedLayers: 4,
              shoeDisplay: 'angled-tiers',
              includeTrouserRack: true,
              includeBagGallery: true,
              includeValetDrawers: true,
              garmentPalette: ['#f3eee6', '#2a2d34', '#9e8670', '#5b6757', '#d8cec0'],
              glbUrl: null,
            };
      setPaletteInput(base.garmentPalette.join(', '));
      setWardrobeDraft(base);
    } else if (packId === 'kitchen-styling') {
      const base: KitchenStylingOption =
        index !== null && kitchenStylingItems[index]
          ? { ...kitchenStylingItems[index] }
          : {
              id: slugifyId('styling', 'custom'),
              name: 'Custom Chef Counter Kit',
              subtitle: 'Curated cookware, wood boards, kettle, and indoor greenery',
              showCookingPot: true,
              showUtensilCrock: true,
              showKnifeBlock: false,
              showKettle: true,
              showEspressoBar: true,
              showCuttingBoard: true,
              showFruitBowl: true,
              showSpiceJars: true,
              extraPlantCount: 2,
              potColorHex: '#3b4d3e',
              glbUrl: null,
            };
      setStylingDraft(base);
    } else if (packId === 'door-profiles') {
      const base: DoorProfileOption =
        index !== null && doorProfileItems[index]
          ? { ...doorProfileItems[index] }
          : {
              id: slugifyId('door', 'custom'),
              name: 'Custom Joinery Door Profile',
              subtitle: 'Architectural door profile depth and slat geometry',
              family: 'Shaker',
              baseGeometry: 'shaker',
              railSystem: 'none',
              surfaceFinish: 'standard',
              frameWidthM: 0.055,
              recessDepthM: 0.008,
              reedCountPerDoor: 0,
            };
      setDoorDraft(base);
    }

    setAssetModalOpen(true);
  };

  const handleSaveAssetModal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (seatingDraft) {
      const cleanName = seatingDraft.name.trim();
      if (!cleanName) return;
      const item: SeatingPackOption = {
        ...seatingDraft,
        id:
          editingAssetIndex !== null
            ? seatingDraft.id
            : slugifyId('seating', cleanName),
        name: cleanName,
      };
      const next =
        editingAssetIndex !== null
          ? seatingItems.map((x, i) => (i === editingAssetIndex ? item : x))
          : [item, ...seatingItems];
      const ok = await onSavePackData(
        'seating',
        { version: '1.0.0', items: next },
        `Saved seating design "${cleanName}"`
      );
      if (ok) setAssetModalOpen(false);
      return;
    }

    if (wardrobeDraft) {
      const cleanName = wardrobeDraft.name.trim();
      if (!cleanName) return;
      const parsedPalette = paletteInput
        .split(',')
        .map((c) => c.trim())
        .filter((c) => /^#[0-9a-fA-F]{6}$/.test(c));
      const item: WardrobeOrganizerOption = {
        ...wardrobeDraft,
        id:
          editingAssetIndex !== null
            ? wardrobeDraft.id
            : slugifyId('wardrobe-org', cleanName),
        name: cleanName,
        garmentPalette:
          parsedPalette.length > 0 ? parsedPalette : wardrobeDraft.garmentPalette,
      };
      const next =
        editingAssetIndex !== null
          ? wardrobeItems.map((x, i) => (i === editingAssetIndex ? item : x))
          : [item, ...wardrobeItems];
      const ok = await onSavePackData(
        'wardrobe-organizers',
        { version: '1.0.0', items: next },
        `Saved wardrobe organizer "${cleanName}"`
      );
      if (ok) setAssetModalOpen(false);
      return;
    }

    if (stylingDraft) {
      const cleanName = stylingDraft.name.trim();
      if (!cleanName) return;
      const item: KitchenStylingOption = {
        ...stylingDraft,
        id:
          editingAssetIndex !== null
            ? stylingDraft.id
            : slugifyId('styling', cleanName),
        name: cleanName,
      };
      const next =
        editingAssetIndex !== null
          ? kitchenStylingItems.map((x, i) => (i === editingAssetIndex ? item : x))
          : [item, ...kitchenStylingItems];
      const ok = await onSavePackData(
        'kitchen-styling',
        { version: '1.0.0', items: next },
        `Saved kitchen styling kit "${cleanName}"`
      );
      if (ok) setAssetModalOpen(false);
      return;
    }

    if (doorDraft) {
      const cleanName = doorDraft.name.trim();
      if (!cleanName) return;
      const next =
        editingAssetIndex !== null
          ? doorProfileItems.map((x, i) => (i === editingAssetIndex ? doorDraft : x))
          : [...doorProfileItems, doorDraft];
      const ok = await onSavePackData(
        'door-profiles',
        { version: '1.0.0', items: next },
        `Saved door profile "${cleanName}"`
      );
      if (ok) setAssetModalOpen(false);
    }
  };

  // =========================================================================
  // BLUEPRINT MUTATION HELPERS INSIDE LAYOUT BUILDER
  // =========================================================================

  const updateBlueprint = (updater: (bp: RoomBlueprint) => RoomBlueprint) => {
    setLayoutDraft((prev) => {
      if (!prev) return prev;
      const nextBp = updater(prev.blueprint);
      return {
        ...prev,
        category: nextBp.category,
        roomSpanText: formatSpanText(nextBp),
        blueprint: nextBp,
      };
    });
  };

  const handleChangeShape = (nextShape: BlueprintShape) => {
    updateBlueprint((bp) => {
      const isWardrobe = nextShape === 'wardrobe';
      const category: 'Kitchen' | 'Wardrobe' = isWardrobe ? 'Wardrobe' : 'Kitchen';
      const mainCount = Math.max(3, Math.round(bp.mainWallMeters / 0.6));
      const mainModules =
        bp.category !== category
          ? buildMainModulesForCount(category, nextShape, mainCount)
          : bp.mainModules;
      const returnSide =
        nextShape === 'l-shape'
          ? 'right'
          : nextShape === 'u-shape'
          ? 'both'
          : 'none';
      const returnWallMeters =
        nextShape === 'l-shape' || nextShape === 'u-shape'
          ? Math.max(1.8, bp.returnWallMeters || 2.4)
          : 0;
      const leftReturnMeters =
        nextShape === 'u-shape' ? Math.max(1.8, bp.leftReturnMeters || 2.4) : 0;

      const returnModules =
        returnSide === 'right' || returnSide === 'both'
          ? bp.returnModules.length > 0
            ? bp.returnModules
            : buildReturnModulesForCount(
                Math.max(2, Math.round(returnWallMeters / 0.6)),
                true
              )
          : [];
      const leftReturnModules =
        returnSide === 'both'
          ? bp.leftReturnModules.length > 0
            ? bp.leftReturnModules
            : buildReturnModulesForCount(
                Math.max(2, Math.round(leftReturnMeters / 0.6)),
                false,
                true
              )
          : [];

      return {
        ...bp,
        category,
        shape: nextShape,
        returnSide,
        returnWallMeters,
        leftReturnMeters,
        hasIsland: nextShape === 'island' ? true : bp.hasIsland,
        mainModules,
        returnModules,
        leftReturnModules,
        seatingPackId:
          bp.seatingPackId ||
          (isWardrobe ? 'brass-velvet-chairs' : nextShape === 'island' ? 'boucle-bar-stools' : 'none'),
        wardrobeOrganizerId: isWardrobe
          ? bp.wardrobeOrganizerId || 'tailored-boutique'
          : bp.wardrobeOrganizerId,
        kitchenStylingId: !isWardrobe
          ? bp.kitchenStylingId || 'espresso-coffee-bar'
          : bp.kitchenStylingId,
      };
    });
  };

  const handleResizeMainWall = (meters: number) => {
    const safeM = clampMeters(meters, 1.8, 6.0);
    const targetCount = Math.max(3, Math.min(10, Math.round(safeM / 0.6)));
    updateBlueprint((bp) => {
      const nextMods = [...bp.mainModules];
      while (nextMods.length < targetCount) {
        nextMods.push({
          id: makeModuleId('m'),
          kind: bp.category === 'Wardrobe' ? 'hanging-solid' : 'base-drawers',
          hasUpperCabinet: bp.category === 'Kitchen',
          upperStyle: bp.category === 'Kitchen' ? 'cabinet' : 'none',
        });
      }
      if (nextMods.length > targetCount) {
        nextMods.length = targetCount;
      }
      return {
        ...bp,
        mainWallMeters: safeM,
        mainModules: nextMods,
      };
    });
  };

  const handleUpdateModule = (
    wing: 'mainModules' | 'returnModules' | 'leftReturnModules',
    index: number,
    patch: Partial<BlueprintModule>
  ) => {
    updateBlueprint((bp) => {
      const nextList = bp[wing].map((m, idx) => {
        if (idx !== index) return m;
        const merged = { ...m, ...patch };
        const isTall =
          bp.category === 'Wardrobe' ||
          merged.kind.startsWith('tall-');
        if (isTall) {
          merged.upperStyle = 'none';
          merged.hasUpperCabinet = false;
        } else if (patch.upperStyle !== undefined) {
          merged.hasUpperCabinet = patch.upperStyle !== 'none';
        }
        return merged;
      });
      return { ...bp, [wing]: nextList };
    });
  };

  const handleOpenAddForActivePack = () => {
    if (activeDevPack === 'objects') {
      openNewObjectBuilder();
    } else if (activeDevPack === 'layouts') {
      openNewLayoutBuilder(false);
    } else if (activeDevPack !== 'index') {
      openAssetEditor(activeDevPack, null);
    }
  };

  const liveCatalog = { boards, stones, hardware: hardwareList };

  return (
    <div className="p-4 sm:p-6 rounded-2xl sm:rounded-3xl bg-white border border-[#d6cfc2] space-y-5">
      {/* Header Row */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pb-4 border-b border-[#ebe6dc]">
        <div>
          <div className="flex items-center gap-2 text-[11px] font-mono-tabular uppercase tracking-wider text-[#14532d] font-semibold">
            <FolderLock className="w-3.5 h-3.5" />
            <span>Developer Design Studio · Private Server Catalog</span>
          </div>
          <h2 className="font-display text-lg sm:text-xl font-semibold text-[#181615] mt-0.5">
            Visual Design Library &amp; Catalog Builder
          </h2>
          <p className="text-xs text-[#5c554d] mt-0.5">
            Inspect current visual designs, test 3D layouts live, and publish new architectural presets directly to private storage ({developerEmail}).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {activeDevPack !== 'index' && (
            <div className="flex items-center p-1 rounded-xl bg-[#f4f1ea] border border-[#dcd5c7]">
              <button
                type="button"
                onClick={() => setViewMode('visual')}
                className={`min-h-[32px] px-3 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 ${
                  viewMode === 'visual'
                    ? 'bg-[#181615] text-white'
                    : 'text-[#5c554d] hover:text-[#181615]'
                }`}
              >
                <Grid2x2 className="w-3.5 h-3.5" />
                <span>Visual Designs</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode('json')}
                className={`min-h-[32px] px-3 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 ${
                  viewMode === 'json'
                    ? 'bg-[#181615] text-white'
                    : 'text-[#5c554d] hover:text-[#181615]'
                }`}
              >
                <Code2 className="w-3.5 h-3.5" />
                <span>JSON Code</span>
              </button>
            </div>
          )}

          <button
            type="button"
            disabled={devLoading}
            onClick={() => void onReloadAll(activeDevPack)}
            className="min-h-[38px] px-3 py-1.5 rounded-xl bg-[#f4f1ea] hover:bg-[#e8e2d6] border border-[#d6cfc2] text-xs font-semibold text-[#181615] flex items-center gap-1.5 whitespace-nowrap shrink-0"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${devLoading ? 'animate-spin' : ''}`} />
            <span>Reload</span>
          </button>

          {activeDevPack !== 'index' && (
            <button
              type="button"
              onClick={handleOpenAddForActivePack}
              className="min-h-[38px] px-4 py-1.5 rounded-xl bg-[#14532d] hover:bg-[#166534] text-white text-xs font-semibold flex items-center gap-1.5 shadow-xs whitespace-nowrap shrink-0"
            >
              <Plus className="w-4 h-4" />
              <span>
                {activeDevPack === 'objects'
                  ? 'Add 3D Object'
                  : activeDevPack === 'layouts'
                  ? 'Add Layout Design'
                  : activeDevPack === 'seating'
                  ? 'Add Seating Design'
                  : activeDevPack === 'wardrobe-organizers'
                  ? 'Add Wardrobe Kit'
                  : activeDevPack === 'kitchen-styling'
                  ? 'Add Styling Kit'
                  : 'Add Door Profile'}
              </span>
            </button>
          )}
        </div>
      </div>

      {/* Pack Category Navigation */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
        {DEV_PACK_META.map((pack) => {
          const raw = devPacks[pack.id] as
            | { items?: unknown[]; packs?: Record<string, unknown> }
            | undefined;
          const count = Array.isArray(raw?.items)
            ? raw.items.length
            : raw?.packs
            ? Object.keys(raw.packs).length
            : null;
          const active = activeDevPack === pack.id;
          return (
            <button
              key={pack.id}
              type="button"
              onClick={() => onSelectPack(pack.id)}
              className={`min-h-[36px] px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap shrink-0 flex items-center gap-1.5 ${
                active
                  ? 'bg-[#181615] text-white'
                  : 'bg-[#f4f1ea] text-[#5c554d] hover:text-[#181615] border border-[#dcd5c7]'
              }`}
            >
              <span>{pack.label}</span>
              {count !== null && (
                <span className="font-mono-tabular text-[11px] opacity-75">
                  ({count})
                </span>
              )}
            </button>
          );
        })}
      </div>

      {devError && (
        <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs font-medium text-rose-700">
          {devError}
        </div>
      )}

      {/* ================================================================= */}
      {/* VISUAL DESIGN GALLERY MODE                                         */}
      {/* ================================================================= */}
      {viewMode === 'visual' && activeDevPack !== 'index' ? (
        <div className="space-y-4">
          {/* Search + Category Filter Bar */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 bg-[#faf8f4] border border-[#e4ded3] rounded-2xl p-3">
            <div className="flex flex-wrap items-center gap-2">
              {activeDevPack === 'objects' && (
                <div className="flex flex-wrap items-center gap-1 p-1 rounded-xl bg-white border border-[#dcd5c7]">
                  {(
                    [
                      { id: 'all', label: `All (${objectItems.length})` },
                      {
                        id: 'chairs',
                        label: `Chairs (${objectItems.filter((o) => o.category === 'chairs').length})`,
                      },
                      {
                        id: 'fridges',
                        label: `Fridges (${objectItems.filter((o) => o.category === 'fridges').length})`,
                      },
                      {
                        id: 'cabinets',
                        label: `Cabinets (${objectItems.filter((o) => o.category === 'cabinets').length})`,
                      },
                      {
                        id: 'cookers',
                        label: `Cookers (${objectItems.filter((o) => o.category === 'cookers').length})`,
                      },
                      {
                        id: 'sinks',
                        label: `Sinks (${objectItems.filter((o) => o.category === 'sinks').length})`,
                      },
                      {
                        id: 'more',
                        label: `More (${objectItems.filter((o) => o.category === 'more').length})`,
                      },
                    ] as Array<{ id: 'all' | CatalogObjectCategory; label: string }>
                  ).map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => setObjectCategoryFilter(f.id)}
                      className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                        objectCategoryFilter === f.id
                          ? 'bg-[#181615] text-white'
                          : 'text-[#5c554d] hover:text-[#181615]'
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>
              )}

              {activeDevPack === 'layouts' && (
                <div className="flex items-center gap-1 p-1 rounded-xl bg-white border border-[#dcd5c7]">
                  {(
                    [
                      { id: 'all', label: `All (${layouts.length})` },
                      {
                        id: 'Kitchen',
                        label: `Kitchen (${layouts.filter((l) => l.category === 'Kitchen').length})`,
                      },
                      {
                        id: 'Wardrobe',
                        label: `Wardrobe (${layouts.filter((l) => l.category === 'Wardrobe').length})`,
                      },
                    ] as Array<{ id: LayoutCategoryFilter; label: string }>
                  ).map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => setLayoutCategoryFilter(f.id)}
                      className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                        layoutCategoryFilter === f.id
                          ? 'bg-[#181615] text-white'
                          : 'text-[#5c554d] hover:text-[#181615]'
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>
              )}

              {activeDevPack === 'layouts' && activeStudioState && (
                <button
                  type="button"
                  onClick={() => openNewLayoutBuilder(true)}
                  className="min-h-[34px] px-3 py-1 rounded-xl bg-white hover:bg-[#f4f1ea] border border-[#d6cfc2] text-xs font-semibold text-[#14532d] flex items-center gap-1.5 whitespace-nowrap shrink-0"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Import Active 3D Studio Design</span>
                </button>
              )}
            </div>

            <div className="relative w-full sm:w-64">
              <Search className="w-3.5 h-3.5 text-[#7a7066] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search designs…"
                className="w-full h-9 pl-8 pr-3 rounded-xl bg-white border border-[#d6cfc2] text-xs text-[#181615] focus:outline-none focus:border-[#14532d]"
              />
            </div>
          </div>

          {devLoading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {[0, 1, 2].map((skeleton) => (
                <div
                  key={skeleton}
                  className="h-80 rounded-2xl bg-[#faf8f4] border border-[#e4ded3]"
                />
              ))}
            </div>
          ) : null}

          {/* PACK 0: 3D OBJECTS & APPLIANCES GALLERY (CHAIRS, FRIDGES, CABINETS, COOKERS, SINKS, MORE) */}
          {!devLoading && activeDevPack === 'objects' && (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredObjects.map((item) => {
                const actualIndex = objectItems.findIndex((o) => o.id === item.id);
                const wCm = Math.round(item.widthM * 100);
                const hCm = Math.round(item.heightM * 100);
                const dCm = Math.round(item.depthM * 100);
                return (
                  <article
                    key={item.id}
                    className="group rounded-2xl bg-[#faf8f4] border border-[#dcd5c7] hover:border-[#14532d] overflow-hidden flex flex-col transition-all"
                  >
                    <button
                      type="button"
                      onClick={() => openEditObjectBuilder(item, actualIndex)}
                      className="aspect-[4/3] w-full text-left block focus:outline-none relative overflow-hidden bg-[#ece6dc]"
                    >
                      <ObjectThumbnail3D design={item} alt={item.name} />
                    </button>

                    <div className="p-4 flex-1 flex flex-col justify-between gap-3 bg-white">
                      <div>
                        <div className="text-[11px] font-mono-tabular text-[#6b645c]">
                          {OBJECT_CATEGORY_LABELS[item.category]} · {wCm}×{hCm}×{dCm}cm ·{' '}
                          {item.glbUrl ? 'Real .glb Mesh' : item.finishSurface}
                        </div>
                        <h3 className="font-display text-base font-semibold text-[#181615] mt-0.5 leading-snug">
                          {item.name}
                        </h3>
                        <p className="text-xs text-[#5c554d] mt-1 line-clamp-2 leading-relaxed">
                          {item.subtitle}
                        </p>
                      </div>

                      <div className="pt-3 border-t border-[#ebe6dc] space-y-2.5">
                        <div className="flex items-center justify-between text-[11px] font-mono-tabular text-[#5c554d]">
                          <div className="flex items-center gap-1.5">
                            <span
                              className="w-3.5 h-3.5 rounded border border-black/25"
                              style={{ backgroundColor: item.primaryHex }}
                              title={`Primary ${item.primaryHex}`}
                            />
                            <span
                              className="w-3.5 h-3.5 rounded border border-black/25"
                              style={{ backgroundColor: item.secondaryHex }}
                              title={`Secondary ${item.secondaryHex}`}
                            />
                            <span
                              className="w-3.5 h-3.5 rounded border border-black/25"
                              style={{ backgroundColor: item.accentHex }}
                              title={`Accent ${item.accentHex}`}
                            />
                            <span className="truncate max-w-[140px]">
                              {item.styleVariant}
                            </span>
                          </div>
                          {item.doorProfile !== 'slab' && (
                            <span>{item.doorProfile}</span>
                          )}
                        </div>

                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => openEditObjectBuilder(item, actualIndex)}
                            className="flex-1 min-h-[36px] px-2.5 rounded-xl bg-[#181615] hover:bg-[#2b2724] text-white text-xs font-semibold flex items-center justify-center gap-1.5 whitespace-nowrap"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                            <span>Inspect 3D / Edit</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => void handleDuplicateObject(item)}
                            className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-xl bg-[#f4f1ea] hover:bg-[#e8e2d6] border border-[#d6cfc2] text-[#181615]"
                            title="Duplicate 3D object"
                            aria-label={`Duplicate ${item.name}`}
                          >
                            <Copy className="w-3.5 h-3.5" />
                          </button>

                          {confirmDeleteId === item.id ? (
                            <button
                              type="button"
                              onClick={() =>
                                void handleDeletePackItem(
                                  'objects',
                                  actualIndex,
                                  item.name
                                )
                              }
                              className="min-h-[36px] px-2.5 rounded-xl bg-rose-600 text-white text-xs font-semibold whitespace-nowrap"
                            >
                              Confirm
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(item.id)}
                              className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-xl bg-[#f4f1ea] hover:bg-rose-50 border border-[#d6cfc2] text-[#5c554d] hover:text-rose-700"
                              title="Delete 3D object"
                              aria-label={`Delete ${item.name}`}
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}

          {/* PACK 1: LAYOUTS & SCENARIOS VISUAL CARDS */}
          {!devLoading && activeDevPack === 'layouts' && (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredLayouts.map((scenario, idx) => {
                const actualIndex = layouts.findIndex((l) => l.id === scenario.id);
                const metrics = getBlueprintMetrics(scenario.blueprint);
                const mappedId = mapBlueprintToBaseLayoutId(scenario.blueprint);
                const quote = calculateQuoteBreakdown(
                  mappedId,
                  scenario.blueprint.mainWallMeters,
                  scenario.cabinetMaterialId,
                  scenario.counterMaterialId,
                  scenario.hardwareFinishId,
                  whiteLabel,
                  liveCatalog,
                  scenario.blueprint
                );
                const boardName =
                  boards.find((b) => b.id === scenario.cabinetMaterialId)?.shortName ||
                  scenario.cabinetMaterialId;
                const stoneName =
                  stones.find((s) => s.id === scenario.counterMaterialId)?.shortName ||
                  scenario.counterMaterialId;

                return (
                  <article
                    key={scenario.id || idx}
                    className="group rounded-2xl bg-[#faf8f4] border border-[#dcd5c7] hover:border-[#14532d] overflow-hidden flex flex-col transition-all"
                  >
                    <button
                      type="button"
                      onClick={() => openEditLayoutBuilder(scenario, actualIndex)}
                      className="aspect-[4/3] w-full text-left block focus:outline-none"
                    >
                      <LayoutVisualArtwork
                        scenario={scenario}
                        boards={boards}
                        stones={stones}
                        hardwareList={hardwareList}
                      />
                    </button>

                    <div className="p-4 flex-1 flex flex-col justify-between gap-3 bg-white">
                      <div>
                        <div className="text-[11px] font-mono-tabular text-[#6b645c]">
                          {scenario.category} · {scenario.neighborhoodTag} ·{' '}
                          {metrics.moduleCount} Bays
                        </div>
                        <h3 className="font-display text-base font-semibold text-[#181615] mt-0.5 leading-snug">
                          {scenario.title}
                        </h3>
                        <p className="text-xs text-[#5c554d] mt-1 line-clamp-2 leading-relaxed">
                          {scenario.subtitle}
                        </p>
                        <div className="text-[11px] text-[#6b645c] mt-2 truncate">
                          {boardName} · {stoneName} ·{' '}
                          {scenario.blueprint.doorProfile || 'slab'}
                        </div>
                      </div>

                      <div className="pt-3 border-t border-[#ebe6dc] space-y-2.5">
                        <div className="flex items-center justify-between text-xs">
                          <span className="text-[#6b645c]">Est. Ballpark</span>
                          <span className="font-mono-tabular font-bold text-[#14532d]">
                            {formatKES(quote.minKES)} – {formatKES(quote.maxKES)}
                          </span>
                        </div>

                        <div className="flex flex-wrap items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => openEditLayoutBuilder(scenario, actualIndex)}
                            className="flex-1 min-h-[36px] px-2.5 rounded-xl bg-[#181615] hover:bg-[#2b2724] text-white text-xs font-semibold flex items-center justify-center gap-1.5 whitespace-nowrap"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                            <span>Edit / 3D View</span>
                          </button>

                          {onPreviewInStudio && (
                            <button
                              type="button"
                              onClick={() => onPreviewInStudio(scenario)}
                              className="min-h-[36px] px-2.5 rounded-xl bg-[#f4f1ea] hover:bg-[#e8e2d6] border border-[#d6cfc2] text-[#14532d] text-xs font-semibold flex items-center justify-center gap-1 whitespace-nowrap"
                              title="Load straight into main 3D Studio"
                            >
                              <Eye className="w-3.5 h-3.5" />
                              <span>Studio</span>
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={() => void handleDuplicateLayout(scenario)}
                            className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-xl bg-[#f4f1ea] hover:bg-[#e8e2d6] border border-[#d6cfc2] text-[#181615]"
                            title="Duplicate layout"
                            aria-label={`Duplicate ${scenario.title}`}
                          >
                            <Copy className="w-3.5 h-3.5" />
                          </button>

                          {confirmDeleteId === scenario.id ? (
                            <button
                              type="button"
                              onClick={() =>
                                void handleDeletePackItem(
                                  'layouts',
                                  actualIndex,
                                  scenario.title
                                )
                              }
                              className="min-h-[36px] px-2.5 rounded-xl bg-rose-600 text-white text-xs font-semibold whitespace-nowrap"
                            >
                              Confirm
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(scenario.id)}
                              className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-xl bg-[#f4f1ea] hover:bg-rose-50 border border-[#d6cfc2] text-[#5c554d] hover:text-rose-700"
                              title="Delete layout"
                              aria-label={`Delete ${scenario.title}`}
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}

          {/* PACK 2: SEATING & CHAIRS VISUAL CARDS */}
          {!devLoading && activeDevPack === 'seating' && (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredSeating.map((item) => {
                const actualIndex = seatingItems.findIndex((s) => s.id === item.id);
                return (
                  <article
                    key={item.id}
                    className="rounded-2xl bg-white border border-[#dcd5c7] hover:border-[#14532d] p-4 flex flex-col justify-between gap-3 transition-colors"
                  >
                    <div className="space-y-3">
                      <SeatingVisualPreview item={item} />
                      <div>
                        <div className="text-[11px] font-mono-tabular text-[#6b645c]">
                          {item.silhouette} ·{' '}
                          {item.seatHeightM > 0
                            ? `${Math.round(item.seatHeightM * 100)}cm Seat`
                            : 'No Seating'}
                          {' · '}Max {item.maxCount}
                        </div>
                        <h3 className="font-display text-base font-semibold text-[#181615] mt-0.5">
                          {item.name}
                        </h3>
                        <p className="text-xs text-[#5c554d] mt-1 leading-relaxed">
                          {item.subtitle}
                        </p>
                      </div>
                    </div>

                    <div className="pt-3 border-t border-[#ebe6dc] flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5 text-[11px] font-mono-tabular text-[#5c554d]">
                        <span
                          className="w-4 h-4 rounded-md border border-black/25"
                          style={{ backgroundColor: item.seatHex }}
                          title={`Seat ${item.seatHex}`}
                        />
                        <span
                          className="w-4 h-4 rounded-md border border-black/25"
                          style={{ backgroundColor: item.frameHex }}
                          title={`Frame ${item.frameHex}`}
                        />
                        <span>{item.applicableTo.join(' / ')}</span>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => openAssetEditor('seating', actualIndex)}
                          className="min-h-[34px] px-3 rounded-xl bg-[#181615] text-white text-xs font-semibold flex items-center gap-1.5"
                        >
                          <Pencil className="w-3 h-3" />
                          <span>Edit</span>
                        </button>
                        {confirmDeleteId === item.id ? (
                          <button
                            type="button"
                            onClick={() =>
                              void handleDeletePackItem('seating', actualIndex, item.name)
                            }
                            className="min-h-[34px] px-2.5 rounded-xl bg-rose-600 text-white text-xs font-semibold"
                          >
                            Confirm
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(item.id)}
                            className="min-h-[34px] min-w-[34px] flex items-center justify-center rounded-xl bg-[#f4f1ea] hover:bg-rose-50 border border-[#d6cfc2] text-[#5c554d] hover:text-rose-700"
                            aria-label={`Delete ${item.name}`}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}

          {/* PACK 3: WARDROBE ORGANIZATION VISUAL CARDS */}
          {!devLoading && activeDevPack === 'wardrobe-organizers' && (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredWardrobe.map((item) => {
                const actualIndex = wardrobeItems.findIndex((w) => w.id === item.id);
                return (
                  <article
                    key={item.id}
                    className="rounded-2xl bg-white border border-[#dcd5c7] hover:border-[#14532d] p-4 flex flex-col justify-between gap-3 transition-colors"
                  >
                    <div className="space-y-3">
                      <WardrobeOrganizerVisualPreview item={item} />
                      <div>
                        <div className="text-[11px] font-mono-tabular text-[#6b645c]">
                          {item.hangingDensity} hanging · {item.foldedLayers} folded layers ·{' '}
                          {item.shoeDisplay}
                        </div>
                        <h3 className="font-display text-base font-semibold text-[#181615] mt-0.5">
                          {item.name}
                        </h3>
                        <p className="text-xs text-[#5c554d] mt-1 leading-relaxed">
                          {item.subtitle}
                        </p>
                      </div>
                    </div>

                    <div className="pt-3 border-t border-[#ebe6dc] flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1">
                        {item.garmentPalette.slice(0, 6).map((hex, i) => (
                          <span
                            key={i}
                            className="w-3.5 h-3.5 rounded-full border border-black/20"
                            style={{ backgroundColor: hex }}
                          />
                        ))}
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() =>
                            openAssetEditor('wardrobe-organizers', actualIndex)
                          }
                          className="min-h-[34px] px-3 rounded-xl bg-[#181615] text-white text-xs font-semibold flex items-center gap-1.5"
                        >
                          <Pencil className="w-3 h-3" />
                          <span>Edit</span>
                        </button>
                        {confirmDeleteId === item.id ? (
                          <button
                            type="button"
                            onClick={() =>
                              void handleDeletePackItem(
                                'wardrobe-organizers',
                                actualIndex,
                                item.name
                              )
                            }
                            className="min-h-[34px] px-2.5 rounded-xl bg-rose-600 text-white text-xs font-semibold"
                          >
                            Confirm
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(item.id)}
                            className="min-h-[34px] min-w-[34px] flex items-center justify-center rounded-xl bg-[#f4f1ea] hover:bg-rose-50 border border-[#d6cfc2] text-[#5c554d] hover:text-rose-700"
                            aria-label={`Delete ${item.name}`}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}

          {/* PACK 4: KITCHEN STYLING VISUAL CARDS */}
          {!devLoading && activeDevPack === 'kitchen-styling' && (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredKitchenStyling.map((item) => {
                const actualIndex = kitchenStylingItems.findIndex((k) => k.id === item.id);
                const enabledProps = [
                  item.showCookingPot && 'Pot',
                  item.showEspressoBar && 'Espresso',
                  item.showUtensilCrock && 'Utensils',
                  item.showKnifeBlock && 'Knives',
                  item.showKettle && 'Kettle',
                  item.showCuttingBoard && 'Board',
                  item.showFruitBowl && 'Bowl',
                  item.showSpiceJars && 'Spices',
                  item.extraPlantCount > 0 && `${item.extraPlantCount} Plants`,
                ].filter(Boolean) as string[];

                return (
                  <article
                    key={item.id}
                    className="rounded-2xl bg-white border border-[#dcd5c7] hover:border-[#14532d] p-4 flex flex-col justify-between gap-3 transition-colors"
                  >
                    <div className="space-y-3">
                      <KitchenStylingVisualPreview item={item} />
                      <div>
                        <div className="text-[11px] font-mono-tabular text-[#6b645c] truncate">
                          {enabledProps.join(' · ') || 'Minimal Counter'}
                        </div>
                        <h3 className="font-display text-base font-semibold text-[#181615] mt-0.5">
                          {item.name}
                        </h3>
                        <p className="text-xs text-[#5c554d] mt-1 leading-relaxed">
                          {item.subtitle}
                        </p>
                      </div>
                    </div>

                    <div className="pt-3 border-t border-[#ebe6dc] flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5 text-[11px] font-mono-tabular text-[#5c554d]">
                        <span
                          className="w-4 h-4 rounded-md border border-black/25"
                          style={{ backgroundColor: item.potColorHex }}
                        />
                        <span>Accent {item.potColorHex}</span>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => openAssetEditor('kitchen-styling', actualIndex)}
                          className="min-h-[34px] px-3 rounded-xl bg-[#181615] text-white text-xs font-semibold flex items-center gap-1.5"
                        >
                          <Pencil className="w-3 h-3" />
                          <span>Edit</span>
                        </button>
                        {confirmDeleteId === item.id ? (
                          <button
                            type="button"
                            onClick={() =>
                              void handleDeletePackItem(
                                'kitchen-styling',
                                actualIndex,
                                item.name
                              )
                            }
                            className="min-h-[34px] px-2.5 rounded-xl bg-rose-600 text-white text-xs font-semibold"
                          >
                            Confirm
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(item.id)}
                            className="min-h-[34px] min-w-[34px] flex items-center justify-center rounded-xl bg-[#f4f1ea] hover:bg-rose-50 border border-[#d6cfc2] text-[#5c554d] hover:text-rose-700"
                            aria-label={`Delete ${item.name}`}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}

          {/* PACK 5: DOOR PROFILES VISUAL CARDS */}
          {!devLoading && activeDevPack === 'door-profiles' && (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredDoorProfiles.map((item, idx) => (
                <article
                  key={`${item.id}-${idx}`}
                  className="rounded-2xl bg-white border border-[#dcd5c7] hover:border-[#14532d] p-4 flex flex-col justify-between gap-3 transition-colors"
                >
                  <div className="space-y-3">
                    <DoorProfileVisualPreview item={item} />
                    <div>
                      <div className="text-[11px] font-mono-tabular text-[#6b645c]">
                        {item.id} · Frame {Math.round(item.frameWidthM * 1000)}mm · Recess{' '}
                        {Math.round(item.recessDepthM * 1000)}mm
                      </div>
                      <h3 className="font-display text-base font-semibold text-[#181615] mt-0.5">
                        {item.name}
                      </h3>
                      <p className="text-xs text-[#5c554d] mt-1 leading-relaxed">
                        {item.subtitle}
                      </p>
                    </div>
                  </div>

                  <div className="pt-3 border-t border-[#ebe6dc] flex items-center justify-between gap-2">
                    <span className="text-[11px] font-mono-tabular text-[#6b645c]">
                      {item.reedCountPerDoor > 0
                        ? `${item.reedCountPerDoor} Vertical Slats`
                        : item.frameWidthM > 0
                        ? 'Framed Center Panel'
                        : 'Flush Architectural'}
                    </span>
                    <button
                      type="button"
                      onClick={() => openAssetEditor('door-profiles', idx)}
                      className="min-h-[34px] px-3 rounded-xl bg-[#181615] text-white text-xs font-semibold flex items-center gap-1.5"
                    >
                      <Pencil className="w-3 h-3" />
                      <span>Edit</span>
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      ) : (
        /* ================================================================= */
        /* RAW JSON CODE EDITOR MODE                                         */
        /* ================================================================= */
        <div className="space-y-3">
          <div className="flex items-center justify-between text-[11px] font-mono-tabular text-[#6b645c]">
            <span>
              developer-catalog/
              {DEV_PACK_META.find((p) => p.id === activeDevPack)?.fileName}
            </span>
            <span>Authenticated Developer Read/Write</span>
          </div>

          <textarea
            value={devLoading ? 'Loading private catalog file…' : devDraftJson}
            onChange={(e) => onChangeDraftJson(e.target.value)}
            spellCheck={false}
            rows={16}
            disabled={devLoading}
            className="w-full p-3.5 rounded-2xl bg-[#181615] text-[#f4f1ea] font-mono-tabular text-xs leading-relaxed border border-[#3a3530] focus:outline-none focus:border-[#14532d]"
          />

          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onFormatJson}
                className="min-h-[38px] px-3.5 rounded-xl bg-[#f4f1ea] hover:bg-[#e8e2d6] border border-[#d6cfc2] text-xs font-semibold text-[#181615]"
              >
                Format JSON
              </button>
              <button
                type="button"
                disabled={!devDraftJson}
                onClick={onDownloadPack}
                className="min-h-[38px] px-3.5 rounded-xl bg-[#f4f1ea] hover:bg-[#e8e2d6] border border-[#d6cfc2] text-xs font-semibold text-[#181615] flex items-center gap-1.5"
              >
                <Download className="w-3.5 h-3.5 text-[#14532d]" />
                <span>Download</span>
              </button>
            </div>

            <button
              type="button"
              disabled={devSaving || devLoading}
              onClick={() => void onSaveRawJson()}
              className="min-h-[40px] px-5 rounded-xl bg-[#14532d] hover:bg-[#166534] disabled:opacity-60 text-xs font-semibold text-white flex items-center gap-1.5 shadow-sm"
            >
              <Save className="w-4 h-4" />
              <span>{devSaving ? 'Saving…' : 'Save to Private Catalog'}</span>
            </button>
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* INTERACTIVE 3D LAYOUT DESIGNER & VISUAL INSPECTOR MODAL             */}
      {/* =================================================================== */}
      {layoutModalOpen && layoutDraft && (
        <div
          className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-2 sm:p-5"
          role="dialog"
          aria-modal="true"
          aria-label="Developer 3D Layout Builder"
        >
          <form
            onSubmit={handleSaveLayoutModal}
            className="w-full max-w-6xl h-[92dvh] bg-white border border-[#d6cfc2] rounded-2xl sm:rounded-3xl shadow-2xl overflow-hidden flex flex-col"
          >
            {/* Modal Top Bar */}
            <div className="px-4 sm:px-6 py-3.5 bg-[#f7f4ed] border-b border-[#e4ded3] flex items-center justify-between gap-3 shrink-0">
              <div className="min-w-0">
                <div className="text-[11px] font-mono-tabular uppercase tracking-wider text-[#14532d] font-semibold">
                  {editingLayoutIndex !== null
                    ? 'Edit Private Catalog Design'
                    : 'Add New 3D Catalog Design'}
                </div>
                <h3 className="font-display text-base sm:text-lg font-semibold text-[#181615] truncate">
                  {layoutDraft.title || 'Untitled Layout Design'}
                </h3>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setLayoutModalOpen(false)}
                  className="min-h-[38px] px-3.5 rounded-xl bg-white border border-[#d6cfc2] text-xs font-semibold text-[#181615]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={devSaving}
                  className="min-h-[38px] px-4 rounded-xl bg-[#14532d] hover:bg-[#166534] disabled:opacity-60 text-white text-xs font-semibold flex items-center gap-1.5"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>
                    {devSaving
                      ? 'Saving…'
                      : editingLayoutIndex !== null
                      ? 'Update Design'
                      : 'Publish to Catalog'}
                  </span>
                </button>
              </div>
            </div>

            {/* Split Body: Left Live 3D Stage, Right Builder Controls */}
            <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12">
              {/* Left 7 Cols: Real-Time Interactive 3D Preview */}
              <div className="lg:col-span-7 relative min-h-[260px] lg:min-h-0 bg-[#e6e0d6] border-b lg:border-b-0 lg:border-r border-[#e4ded3]">
                <Viewport3D
                  layoutId={mapBlueprintToBaseLayoutId(layoutDraft.blueprint)}
                  wallLengthMeters={layoutDraft.blueprint.mainWallMeters}
                  cabinetMaterialId={layoutDraft.cabinetMaterialId}
                  counterMaterialId={layoutDraft.counterMaterialId}
                  hardwareFinishId={layoutDraft.hardwareFinishId}
                  boards={boards}
                  stones={stones}
                  hardwareList={hardwareList}
                  doorsOpen={previewDoorsOpen}
                  cameraPreset={previewCameraPreset}
                  customBlueprint={layoutDraft.blueprint}
                  assetCatalogs={liveDesignCatalogs}
                  onRegisterCapture={(fn) => {
                    previewCaptureFnRef.current = fn;
                  }}
                />

                {/* Compact Bottom Controls over 3D Preview */}
                <div className="absolute bottom-3 left-3 right-3 z-10 flex flex-wrap items-center justify-between gap-2 pointer-events-none">
                  <div className="flex items-center gap-1 p-1 rounded-xl bg-white/95 border border-[#d6cfc2] shadow-sm pointer-events-auto">
                    {(['overview', 'detail', 'plan'] as CameraPresetId[]).map((cam) => (
                      <button
                        key={cam}
                        type="button"
                        onClick={() => setPreviewCameraPreset(cam)}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold capitalize transition-colors ${
                          previewCameraPreset === cam
                            ? 'bg-[#181615] text-white'
                            : 'text-[#5c554d] hover:text-[#181615]'
                        }`}
                      >
                        {cam}
                      </button>
                    ))}
                    <button
                      type="button"
                      onClick={() => setPreviewDoorsOpen((p) => !p)}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-colors ${
                        previewDoorsOpen
                          ? 'bg-[#14532d] text-white'
                          : 'text-[#5c554d] hover:text-[#181615]'
                      }`}
                    >
                      {previewDoorsOpen ? 'Close Doors' : 'Open Doors'}
                    </button>
                  </div>

                  <button
                    type="button"
                    disabled={capturingThumb}
                    onClick={() => void handleCapture3DThumbnail()}
                    className="min-h-[34px] px-3 py-1.5 rounded-xl bg-[#181615] hover:bg-[#2b2724] text-white text-xs font-semibold flex items-center gap-1.5 shadow-sm pointer-events-auto"
                  >
                    <Camera className="w-3.5 h-3.5 text-emerald-300" />
                    <span>
                      {capturingThumb ? 'Capturing…' : 'Set 3D Snapshot as Card Cover'}
                    </span>
                  </button>
                </div>
              </div>

              {/* Right 5 Cols: Structured Design Form */}
              <div className="lg:col-span-5 flex flex-col min-h-0 bg-[#faf8f4]">
                {/* Form Sub-Tabs */}
                <div className="p-3 border-b border-[#e4ded3] bg-white grid grid-cols-3 gap-1.5 shrink-0">
                  {(
                    [
                      { id: 'overview', label: '1. Details & Shape' },
                      { id: 'bays', label: '2. Cabinet Bays' },
                      { id: 'finishes', label: '3. Finishes & Kits' },
                    ] as Array<{ id: LayoutBuilderSection; label: string }>
                  ).map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setBuilderSection(tab.id)}
                      className={`min-h-[34px] px-2 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap ${
                        builderSection === tab.id
                          ? 'bg-[#181615] text-white'
                          : 'bg-[#f4f1ea] text-[#5c554d] hover:text-[#181615]'
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>

                <div className="flex-1 overflow-y-auto p-4 space-y-4">
                  {/* SECTION 1: DETAILS & ROOM SHAPE */}
                  {builderSection === 'overview' && (
                    <div className="space-y-3.5">
                      <div>
                        <label className="block text-xs font-semibold text-[#181615] mb-1">
                          Design Title
                        </label>
                        <input
                          type="text"
                          required
                          maxLength={70}
                          value={layoutDraft.title}
                          onChange={(e) =>
                            setLayoutDraft({ ...layoutDraft, title: e.target.value })
                          }
                          placeholder="e.g. Kileleshwa Fluted Island"
                          className="w-full h-10 px-3 rounded-xl bg-white border border-[#d6cfc2] text-xs text-[#181615]"
                        />
                      </div>

                      <div className="grid grid-cols-2 gap-2.5">
                        <div>
                          <label className="block text-xs font-semibold text-[#181615] mb-1">
                            Tag / Estate Label
                          </label>
                          <input
                            type="text"
                            maxLength={40}
                            value={layoutDraft.neighborhoodTag}
                            onChange={(e) =>
                              setLayoutDraft({
                                ...layoutDraft,
                                neighborhoodTag: e.target.value,
                              })
                            }
                            placeholder="e.g. Modern Villa"
                            className="w-full h-10 px-3 rounded-xl bg-white border border-[#d6cfc2] text-xs text-[#181615]"
                          />
                        </div>

                        <div>
                          <label className="block text-xs font-semibold text-[#181615] mb-1">
                            Layout Shape
                          </label>
                          <select
                            value={layoutDraft.blueprint.shape}
                            onChange={(e) =>
                              handleChangeShape(e.target.value as BlueprintShape)
                            }
                            className="w-full h-10 px-2.5 rounded-xl bg-white border border-[#d6cfc2] text-xs text-[#181615]"
                          >
                            <option value="straight">Straight Run</option>
                            <option value="l-shape">L-Shape Corner</option>
                            <option value="u-shape">U-Shape Wrap</option>
                            <option value="island">Island Kitchen</option>
                            <option value="wardrobe">Walk-In Wardrobe</option>
                          </select>
                        </div>
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-[#181615] mb-1">
                          Architectural Summary
                        </label>
                        <textarea
                          rows={2}
                          maxLength={180}
                          value={layoutDraft.subtitle}
                          onChange={(e) =>
                            setLayoutDraft({ ...layoutDraft, subtitle: e.target.value })
                          }
                          className="w-full p-2.5 rounded-xl bg-white border border-[#d6cfc2] text-xs text-[#181615]"
                        />
                      </div>

                      {/* Wall Dimensions */}
                      <div className="space-y-2.5 pt-2 border-t border-[#e4ded3]">
                        <div>
                          <div className="flex justify-between text-xs mb-1">
                            <span className="font-semibold text-[#181615]">
                              Main Wall Run
                            </span>
                            <span className="font-mono-tabular font-bold text-[#14532d]">
                              {layoutDraft.blueprint.mainWallMeters.toFixed(1)}m (
                              {layoutDraft.blueprint.mainModules.length} bays)
                            </span>
                          </div>
                          <input
                            type="range"
                            min={1.8}
                            max={6.0}
                            step={0.6}
                            value={layoutDraft.blueprint.mainWallMeters}
                            onChange={(e) =>
                              handleResizeMainWall(parseFloat(e.target.value))
                            }
                            className="w-full touch-slider"
                          />
                        </div>

                        {(layoutDraft.blueprint.shape === 'l-shape' ||
                          layoutDraft.blueprint.shape === 'u-shape') && (
                          <div>
                            <div className="flex justify-between text-xs mb-1">
                              <span className="font-semibold text-[#181615]">
                                Right Return Wing
                              </span>
                              <span className="font-mono-tabular font-bold text-[#14532d]">
                                {layoutDraft.blueprint.returnWallMeters.toFixed(1)}m
                              </span>
                            </div>
                            <input
                              type="range"
                              min={1.2}
                              max={3.6}
                              step={0.6}
                              value={layoutDraft.blueprint.returnWallMeters}
                              onChange={(e) => {
                                const m = clampMeters(
                                  parseFloat(e.target.value),
                                  1.2,
                                  3.6
                                );
                                updateBlueprint((bp) => ({
                                  ...bp,
                                  returnWallMeters: m,
                                  returnModules: buildReturnModulesForCount(
                                    Math.max(2, Math.round(m / 0.6)),
                                    true
                                  ),
                                }));
                              }}
                              className="w-full touch-slider"
                            />
                          </div>
                        )}

                        {layoutDraft.blueprint.shape === 'u-shape' && (
                          <div>
                            <div className="flex justify-between text-xs mb-1">
                              <span className="font-semibold text-[#181615]">
                                Left Return Wing
                              </span>
                              <span className="font-mono-tabular font-bold text-[#14532d]">
                                {layoutDraft.blueprint.leftReturnMeters.toFixed(1)}m
                              </span>
                            </div>
                            <input
                              type="range"
                              min={1.2}
                              max={3.6}
                              step={0.6}
                              value={layoutDraft.blueprint.leftReturnMeters}
                              onChange={(e) => {
                                const m = clampMeters(
                                  parseFloat(e.target.value),
                                  1.2,
                                  3.6
                                );
                                updateBlueprint((bp) => ({
                                  ...bp,
                                  leftReturnMeters: m,
                                  leftReturnModules: buildReturnModulesForCount(
                                    Math.max(2, Math.round(m / 0.6)),
                                    false,
                                    true
                                  ),
                                }));
                              }}
                              className="w-full touch-slider"
                            />
                          </div>
                        )}
                      </div>

                      {/* Island Controls */}
                      <div className="pt-2 border-t border-[#e4ded3] space-y-2">
                        <label className="flex items-center justify-between text-xs font-semibold text-[#181615] cursor-pointer">
                          <span>Include Center Island</span>
                          <input
                            type="checkbox"
                            checked={layoutDraft.blueprint.hasIsland}
                            onChange={(e) =>
                              updateBlueprint((bp) => ({
                                ...bp,
                                hasIsland: e.target.checked,
                              }))
                            }
                            className="w-4 h-4 accent-[#14532d]"
                          />
                        </label>

                        {layoutDraft.blueprint.hasIsland && (
                          <div className="space-y-2 pl-1">
                            <div>
                              <div className="flex justify-between text-xs mb-1">
                                <span className="text-[#5c554d]">Island Width</span>
                                <span className="font-mono-tabular font-semibold">
                                  {layoutDraft.blueprint.islandMeters.toFixed(1)}m
                                </span>
                              </div>
                              <input
                                type="range"
                                min={1.2}
                                max={3.2}
                                step={0.2}
                                value={layoutDraft.blueprint.islandMeters}
                                onChange={(e) =>
                                  updateBlueprint((bp) => ({
                                    ...bp,
                                    islandMeters: parseFloat(e.target.value),
                                  }))
                                }
                                className="w-full touch-slider"
                              />
                            </div>

                            <div className="flex flex-wrap gap-3 text-xs">
                              <label className="flex items-center gap-1.5 cursor-pointer">
                                <input
                                  type="checkbox"
                                  checked={Boolean(layoutDraft.blueprint.islandWaterfall)}
                                  onChange={(e) =>
                                    updateBlueprint((bp) => ({
                                      ...bp,
                                      islandWaterfall: e.target.checked,
                                    }))
                                  }
                                  className="accent-[#14532d]"
                                />
                                <span>Waterfall Edge</span>
                              </label>
                              {layoutDraft.category === 'Kitchen' && (
                                <>
                                  <label className="flex items-center gap-1.5 cursor-pointer">
                                    <input
                                      type="checkbox"
                                      checked={Boolean(
                                        layoutDraft.blueprint.islandHasSink
                                      )}
                                      onChange={(e) =>
                                        updateBlueprint((bp) => ({
                                          ...bp,
                                          islandHasSink: e.target.checked,
                                        }))
                                      }
                                      className="accent-[#14532d]"
                                    />
                                    <span>Island Sink</span>
                                  </label>
                                  <label className="flex items-center gap-1.5 cursor-pointer">
                                    <input
                                      type="checkbox"
                                      checked={Boolean(
                                        layoutDraft.blueprint.islandHasHob
                                      )}
                                      onChange={(e) =>
                                        updateBlueprint((bp) => ({
                                          ...bp,
                                          islandHasHob: e.target.checked,
                                        }))
                                      }
                                      className="accent-[#14532d]"
                                    />
                                    <span>Island Hob</span>
                                  </label>
                                </>
                              )}
                            </div>
                          </div>
                        )}
                      </div>

                      {/* Cover Image preview / clear */}
                      <div className="pt-2 border-t border-[#e4ded3]">
                        <div className="flex items-center justify-between text-xs mb-1">
                          <span className="font-semibold text-[#181615]">
                            Card Cover Preview
                          </span>
                          {layoutDraft.imageUrl && (
                            <button
                              type="button"
                              onClick={() =>
                                setLayoutDraft({ ...layoutDraft, imageUrl: undefined })
                              }
                              className="text-[11px] font-semibold text-rose-700 hover:underline"
                            >
                              Use Architectural Schematic
                            </button>
                          )}
                        </div>
                        <p className="text-[11px] text-[#6b645c]">
                          {layoutDraft.imageUrl
                            ? 'Snapshot / photo attached. You can re-capture from the 3D canvas anytime.'
                            : 'Click "Set 3D Snapshot as Card Cover" on the 3D view to capture a live render thumbnail.'}
                        </p>
                      </div>
                    </div>
                  )}

                  {/* SECTION 2: CABINET BAYS */}
                  {builderSection === 'bays' && (
                    <div className="space-y-4">
                      <div className="space-y-2">
                        <div className="text-xs font-semibold text-[#181615]">
                          Main Wall Bays (Left to Right)
                        </div>
                        {layoutDraft.blueprint.mainModules.map((mod, idx) => {
                          const kinds =
                            layoutDraft.category === 'Wardrobe'
                              ? WARDROBE_MODULE_KINDS
                              : KITCHEN_MODULE_KINDS;
                          const isTall =
                            layoutDraft.category === 'Wardrobe' ||
                            mod.kind.startsWith('tall-');
                          return (
                            <div
                              key={mod.id}
                              className="p-2 rounded-xl bg-white border border-[#e4ded3] grid grid-cols-12 gap-2 items-center"
                            >
                              <span className="col-span-2 text-[11px] font-mono-tabular font-semibold text-[#6b645c]">
                                Bay {idx + 1}
                              </span>
                              <select
                                value={mod.kind}
                                onChange={(e) =>
                                  handleUpdateModule('mainModules', idx, {
                                    kind: e.target.value as BlueprintModule['kind'],
                                  })
                                }
                                className="col-span-6 h-8 px-2 rounded-lg bg-[#faf8f4] border border-[#d6cfc2] text-xs"
                              >
                                {kinds.map((k) => (
                                  <option key={k} value={k}>
                                    {layoutDraft.category === 'Wardrobe'
                                      ? WARDROBE_MODULE_META[
                                          k as keyof typeof WARDROBE_MODULE_META
                                        ]?.label
                                      : KITCHEN_MODULE_META[
                                          k as keyof typeof KITCHEN_MODULE_META
                                        ]?.label}
                                  </option>
                                ))}
                              </select>
                              {!isTall ? (
                                <select
                                  value={
                                    mod.upperStyle ||
                                    (mod.hasUpperCabinet ? 'cabinet' : 'none')
                                  }
                                  onChange={(e) =>
                                    handleUpdateModule('mainModules', idx, {
                                      upperStyle: e.target.value as UpperCabinetStyle,
                                    })
                                  }
                                  className="col-span-4 h-8 px-1.5 rounded-lg bg-[#faf8f4] border border-[#d6cfc2] text-[11px]"
                                >
                                  <option value="cabinet">Upper Door</option>
                                  <option value="glass-cabinet">Glass Upper</option>
                                  <option value="open-shelf">Open Shelf</option>
                                  <option value="none">No Upper</option>
                                </select>
                              ) : (
                                <span className="col-span-4 text-[11px] text-[#6b645c] text-right">
                                  Full Height
                                </span>
                              )}
                            </div>
                          );
                        })}
                      </div>

                      {layoutDraft.blueprint.returnModules.length > 0 && (
                        <div className="space-y-2 pt-2 border-t border-[#e4ded3]">
                          <div className="text-xs font-semibold text-[#181615]">
                            Right Return Wing Bays
                          </div>
                          {layoutDraft.blueprint.returnModules.map((mod, idx) => (
                            <div
                              key={mod.id}
                              className="p-2 rounded-xl bg-white border border-[#e4ded3] flex items-center justify-between gap-2"
                            >
                              <span className="text-[11px] font-mono-tabular text-[#6b645c]">
                                R-{idx + 1}
                              </span>
                              <select
                                value={mod.kind}
                                onChange={(e) =>
                                  handleUpdateModule('returnModules', idx, {
                                    kind: e.target.value as BlueprintModule['kind'],
                                  })
                                }
                                className="flex-1 h-8 px-2 rounded-lg bg-[#faf8f4] border border-[#d6cfc2] text-xs"
                              >
                                {KITCHEN_MODULE_KINDS.map((k) => (
                                  <option key={k} value={k}>
                                    {KITCHEN_MODULE_META[k].label}
                                  </option>
                                ))}
                              </select>
                            </div>
                          ))}
                        </div>
                      )}

                      {layoutDraft.blueprint.leftReturnModules.length > 0 && (
                        <div className="space-y-2 pt-2 border-t border-[#e4ded3]">
                          <div className="text-xs font-semibold text-[#181615]">
                            Left Return Wing Bays
                          </div>
                          {layoutDraft.blueprint.leftReturnModules.map((mod, idx) => (
                            <div
                              key={mod.id}
                              className="p-2 rounded-xl bg-white border border-[#e4ded3] flex items-center justify-between gap-2"
                            >
                              <span className="text-[11px] font-mono-tabular text-[#6b645c]">
                                L-{idx + 1}
                              </span>
                              <select
                                value={mod.kind}
                                onChange={(e) =>
                                  handleUpdateModule('leftReturnModules', idx, {
                                    kind: e.target.value as BlueprintModule['kind'],
                                  })
                                }
                                className="flex-1 h-8 px-2 rounded-lg bg-[#faf8f4] border border-[#d6cfc2] text-xs"
                              >
                                {KITCHEN_MODULE_KINDS.map((k) => (
                                  <option key={k} value={k}>
                                    {KITCHEN_MODULE_META[k].label}
                                  </option>
                                ))}
                              </select>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}

                  {/* SECTION 3: FINISHES, PACKS & ROOM SHELL */}
                  {builderSection === 'finishes' && (
                    <div className="space-y-3">
                      <div className="grid grid-cols-1 gap-2.5">
                        <div>
                          <label className="block text-xs font-semibold text-[#181615] mb-1">
                            Cabinet Board Finish
                          </label>
                          <select
                            value={layoutDraft.cabinetMaterialId}
                            onChange={(e) =>
                              setLayoutDraft({
                                ...layoutDraft,
                                cabinetMaterialId: e.target.value,
                              })
                            }
                            className="w-full h-9 px-2.5 rounded-xl bg-white border border-[#d6cfc2] text-xs"
                          >
                            {boards.map((b) => (
                              <option key={b.id} value={b.id}>
                                {b.name}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div>
                          <label className="block text-xs font-semibold text-[#181615] mb-1">
                            Countertop Stone
                          </label>
                          <select
                            value={layoutDraft.counterMaterialId}
                            onChange={(e) =>
                              setLayoutDraft({
                                ...layoutDraft,
                                counterMaterialId: e.target.value,
                              })
                            }
                            className="w-full h-9 px-2.5 rounded-xl bg-white border border-[#d6cfc2] text-xs"
                          >
                            {stones.map((s) => (
                              <option key={s.id} value={s.id}>
                                {s.name}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div className="grid grid-cols-2 gap-2">
                          <div>
                            <label className="block text-xs font-semibold text-[#181615] mb-1">
                              Hardware Finish
                            </label>
                            <select
                              value={layoutDraft.hardwareFinishId}
                              onChange={(e) =>
                                setLayoutDraft({
                                  ...layoutDraft,
                                  hardwareFinishId: e.target.value,
                                })
                              }
                              className="w-full h-9 px-2 rounded-xl bg-white border border-[#d6cfc2] text-xs"
                            >
                              {hardwareList.map((h) => (
                                <option key={h.id} value={h.id}>
                                  {h.name}
                                </option>
                              ))}
                            </select>
                          </div>

                          <div>
                            <label className="block text-xs font-semibold text-[#181615] mb-1">
                              Door Profile
                            </label>
                            <select
                              value={layoutDraft.blueprint.doorProfile || 'slab'}
                              onChange={(e) =>
                                updateBlueprint((bp) => ({
                                  ...bp,
                                  doorProfile: e.target.value as DoorProfileId,
                                }))
                              }
                              className="w-full h-9 px-2 rounded-xl bg-white border border-[#d6cfc2] text-xs"
                            >
                              {(
                                ['Shaker', 'Milano', 'Modern', 'Heritage', 'Linea'] as DoorFamily[]
                              ).map((fam) => {
                                const items = doorProfileItems.filter(
                                  (dp) => dp.family === fam
                                );
                                if (items.length === 0) return null;
                                return (
                                  <optgroup key={fam} label={DOOR_FAMILY_LABELS[fam]}>
                                    {items.map((dp) => (
                                      <option key={dp.id} value={dp.id}>
                                        {dp.name}
                                      </option>
                                    ))}
                                  </optgroup>
                                );
                              })}
                            </select>
                          </div>
                        </div>

                        <div className="grid grid-cols-2 gap-2">
                          <div>
                            <label className="block text-xs font-semibold text-[#181615] mb-1">
                              Seating Pack
                            </label>
                            <select
                              value={layoutDraft.blueprint.seatingPackId || 'none'}
                              onChange={(e) =>
                                updateBlueprint((bp) => ({
                                  ...bp,
                                  seatingPackId: e.target.value,
                                }))
                              }
                              className="w-full h-9 px-2 rounded-xl bg-white border border-[#d6cfc2] text-xs"
                            >
                              {seatingItems.map((sp) => (
                                <option key={sp.id} value={sp.id}>
                                  {sp.name}
                                </option>
                              ))}
                            </select>
                          </div>

                          {layoutDraft.category === 'Wardrobe' ? (
                            <div>
                              <label className="block text-xs font-semibold text-[#181615] mb-1">
                                Wardrobe Organizer
                              </label>
                              <select
                                value={
                                  layoutDraft.blueprint.wardrobeOrganizerId ||
                                  'tailored-boutique'
                                }
                                onChange={(e) =>
                                  updateBlueprint((bp) => ({
                                    ...bp,
                                    wardrobeOrganizerId: e.target.value,
                                  }))
                                }
                                className="w-full h-9 px-2 rounded-xl bg-white border border-[#d6cfc2] text-xs"
                              >
                                {wardrobeItems.map((wo) => (
                                  <option key={wo.id} value={wo.id}>
                                    {wo.name}
                                  </option>
                                ))}
                              </select>
                            </div>
                          ) : (
                            <div>
                              <label className="block text-xs font-semibold text-[#181615] mb-1">
                                Kitchen Styling Kit
                              </label>
                              <select
                                value={
                                  layoutDraft.blueprint.kitchenStylingId ||
                                  'minimal-architectural'
                                }
                                onChange={(e) =>
                                  updateBlueprint((bp) => ({
                                    ...bp,
                                    kitchenStylingId: e.target.value,
                                  }))
                                }
                                className="w-full h-9 px-2 rounded-xl bg-white border border-[#d6cfc2] text-xs"
                              >
                                {kitchenStylingItems.map((ks) => (
                                  <option key={ks.id} value={ks.id}>
                                    {ks.name}
                                  </option>
                                ))}
                              </select>
                            </div>
                          )}
                        </div>

                        <div className="grid grid-cols-3 gap-2">
                          <div>
                            <label className="block text-[11px] font-semibold mb-1">
                              Handle Style
                            </label>
                            <select
                              value={layoutDraft.blueprint.handleStyle || 'bar'}
                              onChange={(e) =>
                                updateBlueprint((bp) => ({
                                  ...bp,
                                  handleStyle: e.target.value as HandleStyle,
                                }))
                              }
                              className="w-full h-9 px-1.5 rounded-xl bg-white border border-[#d6cfc2] text-[11px]"
                            >
                              <option value="bar">Bar Pull</option>
                              <option value="gola-handleless">Gola Handleless</option>
                              <option value="knobs">Knobs</option>
                            </select>
                          </div>

                          <div>
                            <label className="block text-[11px] font-semibold mb-1">
                              Backsplash
                            </label>
                            <select
                              value={
                                layoutDraft.blueprint.backsplashStyle || 'matching-stone'
                              }
                              onChange={(e) =>
                                updateBlueprint((bp) => ({
                                  ...bp,
                                  backsplashStyle: e.target.value as BacksplashStyle,
                                }))
                              }
                              className="w-full h-9 px-1.5 rounded-xl bg-white border border-[#d6cfc2] text-[11px]"
                            >
                              <option value="matching-stone">Stone</option>
                              <option value="subway-tile">Subway Tile</option>
                              <option value="herringbone-tile">Herringbone</option>
                              <option value="fluted-wood">Fluted Wood</option>
                            </select>
                          </div>

                          <div>
                            <label className="block text-[11px] font-semibold mb-1">
                              Hood
                            </label>
                            <select
                              value={layoutDraft.blueprint.hoodStyle || 'chimney'}
                              onChange={(e) =>
                                updateBlueprint((bp) => ({
                                  ...bp,
                                  hoodStyle: e.target.value as HoodStyle,
                                }))
                              }
                              className="w-full h-9 px-1.5 rounded-xl bg-white border border-[#d6cfc2] text-[11px]"
                            >
                              <option value="chimney">Chimney</option>
                              <option value="concealed">Concealed</option>
                              <option value="canopy">Canopy</option>
                            </select>
                          </div>
                        </div>

                        <div className="grid grid-cols-3 gap-2 pt-2 border-t border-[#e4ded3]">
                          <div>
                            <label className="block text-[11px] font-semibold mb-1">
                              Wall Paint
                            </label>
                            <input
                              type="color"
                              value={layoutDraft.blueprint.roomShell.wallHex}
                              onChange={(e) =>
                                updateBlueprint((bp) => ({
                                  ...bp,
                                  roomShell: { ...bp.roomShell, wallHex: e.target.value },
                                }))
                              }
                              className="w-full h-9 rounded-lg border border-[#d6cfc2] cursor-pointer"
                            />
                          </div>
                          <div>
                            <label className="block text-[11px] font-semibold mb-1">
                              Floor Tint
                            </label>
                            <input
                              type="color"
                              value={layoutDraft.blueprint.roomShell.floorHex}
                              onChange={(e) =>
                                updateBlueprint((bp) => ({
                                  ...bp,
                                  roomShell: { ...bp.roomShell, floorHex: e.target.value },
                                }))
                              }
                              className="w-full h-9 rounded-lg border border-[#d6cfc2] cursor-pointer"
                            />
                          </div>
                          <div>
                            <label className="block text-[11px] font-semibold mb-1">
                              Floor Style
                            </label>
                            <select
                              value={layoutDraft.blueprint.roomShell.floorStyle || 'tile'}
                              onChange={(e) =>
                                updateBlueprint((bp) => ({
                                  ...bp,
                                  roomShell: {
                                    ...bp.roomShell,
                                    floorStyle: e.target.value as FloorStyle,
                                  },
                                }))
                              }
                              className="w-full h-9 px-1.5 rounded-xl bg-white border border-[#d6cfc2] text-[11px]"
                            >
                              <option value="tile">Tile</option>
                              <option value="wood">Oak Wood</option>
                              <option value="polished-screed">Screed</option>
                            </select>
                          </div>
                        </div>

                        <div className="flex items-center justify-between gap-2 pt-1">
                          <div className="flex items-center gap-3 text-xs">
                            <label className="flex items-center gap-1.5 cursor-pointer">
                              <input
                                type="checkbox"
                                checked={Boolean(layoutDraft.blueprint.underCabinetLed)}
                                onChange={(e) =>
                                  updateBlueprint((bp) => ({
                                    ...bp,
                                    underCabinetLed: e.target.checked,
                                  }))
                                }
                                className="accent-[#14532d]"
                              />
                              <span>Under-Cabinet LED</span>
                            </label>
                          </div>

                          <select
                            value={layoutDraft.blueprint.roomShell.windowOnWall}
                            onChange={(e) =>
                              updateBlueprint((bp) => ({
                                ...bp,
                                roomShell: {
                                  ...bp.roomShell,
                                  windowOnWall: e.target.value as WindowWallPlacement,
                                },
                              }))
                            }
                            className="h-8 px-2 rounded-lg bg-white border border-[#d6cfc2] text-xs"
                          >
                            <option value="none">No Window</option>
                            <option value="back">Window: Back</option>
                            <option value="left">Window: Left</option>
                            <option value="right">Window: Right</option>
                          </select>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </form>
        </div>
      )}

      {/* =================================================================== */}
      {/* VISUAL ASSET EDITOR MODAL (SEATING / WARDROBE / STYLING / DOORS)    */}
      {/* =================================================================== */}
      {assetModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/55 flex items-center justify-center p-3 sm:p-5"
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={handleSaveAssetModal}
            className="w-full max-w-2xl max-h-[90dvh] bg-white border border-[#d6cfc2] rounded-2xl sm:rounded-3xl shadow-2xl overflow-hidden flex flex-col"
          >
            <div className="px-5 py-4 bg-[#f7f4ed] border-b border-[#e4ded3] flex items-center justify-between">
              <div>
                <h3 className="font-display text-lg font-semibold text-[#181615]">
                  {seatingDraft
                    ? editingAssetIndex !== null
                      ? 'Edit Seating Design'
                      : 'Add New Seating Design'
                    : wardrobeDraft
                    ? editingAssetIndex !== null
                      ? 'Edit Wardrobe Organization Kit'
                      : 'Add New Wardrobe Kit'
                    : stylingDraft
                    ? editingAssetIndex !== null
                      ? 'Edit Kitchen Styling Kit'
                      : 'Add New Kitchen Styling Kit'
                    : editingAssetIndex !== null
                    ? 'Edit Door Profile'
                    : 'Add Door Profile'}
                </h3>
                <p className="text-xs text-[#5c554d]">
                  Live visual preview updates immediately as you tune parameters.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setAssetModalOpen(false)}
                className="p-2 rounded-xl text-[#5c554d] hover:bg-[#e8e2d6]"
                aria-label="Close design modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-4">
              {/* LIVE VISUAL PREVIEW */}
              {seatingDraft && <SeatingVisualPreview item={seatingDraft} />}
              {wardrobeDraft && <WardrobeOrganizerVisualPreview item={wardrobeDraft} />}
              {stylingDraft && <KitchenStylingVisualPreview item={stylingDraft} />}
              {doorDraft && <DoorProfileVisualPreview item={doorDraft} />}

              {/* SEATING FORM */}
              {seatingDraft && (
                <div className="space-y-3">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold mb-1">Name</label>
                      <input
                        type="text"
                        required
                        value={seatingDraft.name}
                        onChange={(e) =>
                          setSeatingDraft({ ...seatingDraft, name: e.target.value })
                        }
                        className="w-full h-10 px-3 rounded-xl bg-[#faf8f4] border border-[#d6cfc2] text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold mb-1">
                        3D Silhouette
                      </label>
                      <select
                        value={seatingDraft.silhouette}
                        onChange={(e) =>
                          setSeatingDraft({
                            ...seatingDraft,
                            silhouette: e.target.value as SeatingSilhouette,
                          })
                        }
                        className="w-full h-10 px-2.5 rounded-xl bg-[#faf8f4] border border-[#d6cfc2] text-xs"
                      >
                        <option value="curved-boucle">Curved Boucle Stool</option>
                        <option value="saddle-wood">Saddle Wood Stool</option>
                        <option value="velvet-brass">Velvet & Brass Chair</option>
                        <option value="wire-sled">Matte Wire Sled Stool</option>
                        <option value="banquette-bench">Upholstered Banquette</option>
                        <option value="none">No Seating</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold mb-1">Subtitle</label>
                    <input
                      type="text"
                      value={seatingDraft.subtitle}
                      onChange={(e) =>
                        setSeatingDraft({ ...seatingDraft, subtitle: e.target.value })
                      }
                      className="w-full h-10 px-3 rounded-xl bg-[#faf8f4] border border-[#d6cfc2] text-xs"
                    />
                  </div>

                  <div className="grid grid-cols-3 gap-3">
                    <div>
                      <label className="block text-xs font-semibold mb-1">
                        Seat Color
                      </label>
                      <input
                        type="color"
                        value={seatingDraft.seatHex}
                        onChange={(e) =>
                          setSeatingDraft({ ...seatingDraft, seatHex: e.target.value })
                        }
                        className="w-full h-10 rounded-lg border border-[#d6cfc2]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold mb-1">
                        Frame Color
                      </label>
                      <input
                        type="color"
                        value={seatingDraft.frameHex}
                        onChange={(e) =>
                          setSeatingDraft({ ...seatingDraft, frameHex: e.target.value })
                        }
                        className="w-full h-10 rounded-lg border border-[#d6cfc2]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold mb-1">
                        Footrest Color
                      </label>
                      <input
                        type="color"
                        value={seatingDraft.footrestHex || seatingDraft.frameHex}
                        onChange={(e) =>
                          setSeatingDraft({
                            ...seatingDraft,
                            footrestHex: e.target.value,
                          })
                        }
                        className="w-full h-10 rounded-lg border border-[#d6cfc2]"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-3 items-center">
                    <div>
                      <label className="block text-xs font-semibold mb-1">
                        Seat Height (m)
                      </label>
                      <input
                        type="number"
                        step="0.02"
                        min="0"
                        max="1.0"
                        value={seatingDraft.seatHeightM}
                        onChange={(e) =>
                          setSeatingDraft({
                            ...seatingDraft,
                            seatHeightM: Number(e.target.value) || 0.65,
                          })
                        }
                        className="w-full h-10 px-3 rounded-xl bg-[#faf8f4] border border-[#d6cfc2] text-xs font-mono-tabular"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold mb-1">
                        Max Count
                      </label>
                      <input
                        type="number"
                        min="0"
                        max="6"
                        value={seatingDraft.maxCount}
                        onChange={(e) =>
                          setSeatingDraft({
                            ...seatingDraft,
                            maxCount: Number(e.target.value) || 0,
                          })
                        }
                        className="w-full h-10 px-3 rounded-xl bg-[#faf8f4] border border-[#d6cfc2] text-xs font-mono-tabular"
                      />
                    </div>
                    <label className="flex items-center gap-2 text-xs font-semibold pt-4 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={seatingDraft.backrest}
                        onChange={(e) =>
                          setSeatingDraft({
                            ...seatingDraft,
                            backrest: e.target.checked,
                          })
                        }
                        className="w-4 h-4 accent-[#14532d]"
                      />
                      <span>Include Backrest</span>
                    </label>
                  </div>
                </div>
              )}

              {/* WARDROBE ORGANIZER FORM */}
              {wardrobeDraft && (
                <div className="space-y-3">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold mb-1">Kit Name</label>
                      <input
                        type="text"
                        required
                        value={wardrobeDraft.name}
                        onChange={(e) =>
                          setWardrobeDraft({ ...wardrobeDraft, name: e.target.value })
                        }
                        className="w-full h-10 px-3 rounded-xl bg-[#faf8f4] border border-[#d6cfc2] text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold mb-1">
                        Garment Style
                      </label>
                      <select
                        value={wardrobeDraft.garmentStyle}
                        onChange={(e) =>
                          setWardrobeDraft({
                            ...wardrobeDraft,
                            garmentStyle: e.target
                              .value as WardrobeOrganizerOption['garmentStyle'],
                          })
                        }
                        className="w-full h-10 px-2.5 rounded-xl bg-[#faf8f4] border border-[#d6cfc2] text-xs"
                      >
                        <option value="tailored-coats">Tailored Coats & Blazers</option>
                        <option value="long-dresses">Long Dresses & Gowns</option>
                        <option value="casual-shirts">Casual Shirts & Linen</option>
                        <option value="suits-jackets">Executive Suits</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold mb-1">Subtitle</label>
                    <input
                      type="text"
                      value={wardrobeDraft.subtitle}
                      onChange={(e) =>
                        setWardrobeDraft({ ...wardrobeDraft, subtitle: e.target.value })
                      }
                      className="w-full h-10 px-3 rounded-xl bg-[#faf8f4] border border-[#d6cfc2] text-xs"
                    />
                  </div>

                  <div className="grid grid-cols-3 gap-3">
                    <div>
                      <label className="block text-xs font-semibold mb-1">
                        Hanging Density
                      </label>
                      <select
                        value={wardrobeDraft.hangingDensity}
                        onChange={(e) =>
                          setWardrobeDraft({
                            ...wardrobeDraft,
                            hangingDensity: e.target
                              .value as WardrobeOrganizerOption['hangingDensity'],
                          })
                        }
                        className="w-full h-10 px-2 rounded-xl bg-[#faf8f4] border border-[#d6cfc2] text-xs"
                      >
                        <option value="light">Light</option>
                        <option value="medium">Medium</option>
                        <option value="dense">Dense</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold mb-1">
                        Folded Layers
                      </label>
                      <input
                        type="number"
                        min={1}
                        max={8}
                        value={wardrobeDraft.foldedLayers}
                        onChange={(e) =>
                          setWardrobeDraft({
                            ...wardrobeDraft,
                            foldedLayers: Number(e.target.value) || 3,
                          })
                        }
                        className="w-full h-10 px-3 rounded-xl bg-[#faf8f4] border border-[#d6cfc2] text-xs font-mono-tabular"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold mb-1">
                        Shoe Display
                      </label>
                      <select
                        value={wardrobeDraft.shoeDisplay}
                        onChange={(e) =>
                          setWardrobeDraft({
                            ...wardrobeDraft,
                            shoeDisplay: e.target
                              .value as WardrobeOrganizerOption['shoeDisplay'],
                          })
                        }
                        className="w-full h-10 px-2 rounded-xl bg-[#faf8f4] border border-[#d6cfc2] text-xs"
                      >
                        <option value="angled-tiers">Angled Tiers</option>
                        <option value="flat-neat">Flat Neat</option>
                        <option value="boutique-dual">Boutique Dual</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold mb-1">
                      Garment Palette Hexes (comma-separated)
                    </label>
                    <input
                      type="text"
                      value={paletteInput}
                      onChange={(e) => {
                        setPaletteInput(e.target.value);
                        const valid = e.target.value
                          .split(',')
                          .map((s) => s.trim())
                          .filter((s) => /^#[0-9a-fA-F]{6}$/.test(s));
                        if (valid.length > 0) {
                          setWardrobeDraft({ ...wardrobeDraft, garmentPalette: valid });
                        }
                      }}
                      className="w-full h-10 px-3 rounded-xl bg-[#faf8f4] border border-[#d6cfc2] text-xs font-mono-tabular"
                    />
                  </div>

                  <div className="flex flex-wrap gap-4 text-xs pt-1">
                    <label className="flex items-center gap-1.5 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={wardrobeDraft.includeTrouserRack}
                        onChange={(e) =>
                          setWardrobeDraft({
                            ...wardrobeDraft,
                            includeTrouserRack: e.target.checked,
                          })
                        }
                        className="accent-[#14532d]"
                      />
                      <span>Trouser Rack</span>
                    </label>
                    <label className="flex items-center gap-1.5 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={wardrobeDraft.includeBagGallery}
                        onChange={(e) =>
                          setWardrobeDraft({
                            ...wardrobeDraft,
                            includeBagGallery: e.target.checked,
                          })
                        }
                        className="accent-[#14532d]"
                      />
                      <span>Handbag Gallery</span>
                    </label>
                    <label className="flex items-center gap-1.5 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={wardrobeDraft.includeValetDrawers}
                        onChange={(e) =>
                          setWardrobeDraft({
                            ...wardrobeDraft,
                            includeValetDrawers: e.target.checked,
                          })
                        }
                        className="accent-[#14532d]"
                      />
                      <span>Valet Drawers</span>
                    </label>
                  </div>
                </div>
              )}

              {/* KITCHEN STYLING FORM */}
              {stylingDraft && (
                <div className="space-y-3">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold mb-1">
                        Styling Kit Name
                      </label>
                      <input
                        type="text"
                        required
                        value={stylingDraft.name}
                        onChange={(e) =>
                          setStylingDraft({ ...stylingDraft, name: e.target.value })
                        }
                        className="w-full h-10 px-3 rounded-xl bg-[#faf8f4] border border-[#d6cfc2] text-xs"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="block text-xs font-semibold mb-1">
                          Pot Color
                        </label>
                        <input
                          type="color"
                          value={stylingDraft.potColorHex}
                          onChange={(e) =>
                            setStylingDraft({
                              ...stylingDraft,
                              potColorHex: e.target.value,
                            })
                          }
                          className="w-full h-10 rounded-lg border border-[#d6cfc2]"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold mb-1">
                          Plants Count
                        </label>
                        <input
                          type="number"
                          min={0}
                          max={4}
                          value={stylingDraft.extraPlantCount}
                          onChange={(e) =>
                            setStylingDraft({
                              ...stylingDraft,
                              extraPlantCount: Number(e.target.value) || 0,
                            })
                          }
                          className="w-full h-10 px-3 rounded-xl bg-[#faf8f4] border border-[#d6cfc2] text-xs font-mono-tabular"
                        />
                      </div>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold mb-1">Subtitle</label>
                    <input
                      type="text"
                      value={stylingDraft.subtitle}
                      onChange={(e) =>
                        setStylingDraft({ ...stylingDraft, subtitle: e.target.value })
                      }
                      className="w-full h-10 px-3 rounded-xl bg-[#faf8f4] border border-[#d6cfc2] text-xs"
                    />
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs pt-1">
                    {(
                      [
                        ['showCookingPot', 'Dutch Oven Pot'],
                        ['showEspressoBar', 'Espresso Bar'],
                        ['showUtensilCrock', 'Utensil Crock'],
                        ['showKnifeBlock', 'Knife Block'],
                        ['showKettle', 'Kettle'],
                        ['showCuttingBoard', 'Cutting Board'],
                        ['showFruitBowl', 'Fruit Bowl'],
                        ['showSpiceJars', 'Spice Jars'],
                      ] as const
                    ).map(([field, label]) => (
                      <label
                        key={field}
                        className="flex items-center gap-1.5 cursor-pointer"
                      >
                        <input
                          type="checkbox"
                          checked={stylingDraft[field]}
                          onChange={(e) =>
                            setStylingDraft({
                              ...stylingDraft,
                              [field]: e.target.checked,
                            })
                          }
                          className="accent-[#14532d]"
                        />
                        <span>{label}</span>
                      </label>
                    ))}
                  </div>
                </div>
              )}

              {/* DOOR PROFILE FORM */}
              {doorDraft && (
                <div className="space-y-3">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold mb-1">
                        Profile Name
                      </label>
                      <input
                        type="text"
                        required
                        value={doorDraft.name}
                        onChange={(e) =>
                          setDoorDraft({ ...doorDraft, name: e.target.value })
                        }
                        className="w-full h-10 px-3 rounded-xl bg-[#faf8f4] border border-[#d6cfc2] text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold mb-1">
                        Geometry Family
                      </label>
                      <select
                        value={doorDraft.id}
                        onChange={(e) =>
                          setDoorDraft({
                            ...doorDraft,
                            id: e.target.value as DoorProfileId,
                          })
                        }
                        className="w-full h-10 px-2.5 rounded-xl bg-[#faf8f4] border border-[#d6cfc2] text-xs"
                      >
                        <option value="slab">slab</option>
                        <option value="shaker-frame">shaker-frame</option>
                        <option value="fluted-reed">fluted-reed</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold mb-1">Subtitle</label>
                    <input
                      type="text"
                      value={doorDraft.subtitle}
                      onChange={(e) =>
                        setDoorDraft({ ...doorDraft, subtitle: e.target.value })
                      }
                      className="w-full h-10 px-3 rounded-xl bg-[#faf8f4] border border-[#d6cfc2] text-xs"
                    />
                  </div>

                  <div className="grid grid-cols-3 gap-3">
                    <div>
                      <label className="block text-xs font-semibold mb-1">
                        Frame Width (m)
                      </label>
                      <input
                        type="number"
                        step="0.005"
                        min="0"
                        max="0.12"
                        value={doorDraft.frameWidthM}
                        onChange={(e) =>
                          setDoorDraft({
                            ...doorDraft,
                            frameWidthM: Number(e.target.value) || 0,
                          })
                        }
                        className="w-full h-10 px-3 rounded-xl bg-[#faf8f4] border border-[#d6cfc2] text-xs font-mono-tabular"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold mb-1">
                        Recess Depth (m)
                      </label>
                      <input
                        type="number"
                        step="0.001"
                        min="0"
                        max="0.025"
                        value={doorDraft.recessDepthM}
                        onChange={(e) =>
                          setDoorDraft({
                            ...doorDraft,
                            recessDepthM: Number(e.target.value) || 0,
                          })
                        }
                        className="w-full h-10 px-3 rounded-xl bg-[#faf8f4] border border-[#d6cfc2] text-xs font-mono-tabular"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold mb-1">
                        Reed Slats / Door
                      </label>
                      <input
                        type="number"
                        min="0"
                        max="24"
                        value={doorDraft.reedCountPerDoor}
                        onChange={(e) =>
                          setDoorDraft({
                            ...doorDraft,
                            reedCountPerDoor: Number(e.target.value) || 0,
                          })
                        }
                        className="w-full h-10 px-3 rounded-xl bg-[#faf8f4] border border-[#d6cfc2] text-xs font-mono-tabular"
                      />
                    </div>
                  </div>
                </div>
              )}
            </div>

            <div className="px-5 py-3.5 bg-[#f7f4ed] border-t border-[#e4ded3] flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setAssetModalOpen(false)}
                className="min-h-[38px] px-4 rounded-xl bg-white border border-[#d6cfc2] text-xs font-semibold text-[#181615]"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={devSaving}
                className="min-h-[38px] px-5 rounded-xl bg-[#14532d] hover:bg-[#166534] disabled:opacity-60 text-white text-xs font-semibold flex items-center gap-1.5"
              >
                <Check className="w-4 h-4" />
                <span>{devSaving ? 'Saving…' : 'Save Design to Private Catalog'}</span>
              </button>
            </div>
          </form>
        </div>
      )}
      {/* =================================================================== */}
      {/* INTERACTIVE 3D OBJECT BUILDER MODAL (CHAIRS, FRIDGES, CABINETS...)   */}
      {/* =================================================================== */}
      {objectModalOpen && objectDraft && (
        <div
          className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-2 sm:p-5"
          role="dialog"
          aria-modal="true"
          aria-label="Developer 3D Object Builder"
        >
          <form
            onSubmit={handleSaveObjectModal}
            className="w-full max-w-5xl h-[90dvh] bg-white border border-[#d6cfc2] rounded-2xl sm:rounded-3xl shadow-2xl overflow-hidden flex flex-col"
          >
            {/* Top Bar */}
            <div className="px-4 sm:px-6 py-3.5 bg-[#f7f4ed] border-b border-[#e4ded3] flex items-center justify-between gap-3 shrink-0">
              <div className="min-w-0">
                <div className="text-[11px] font-mono-tabular uppercase tracking-wider text-[#14532d] font-semibold">
                  {editingObjectIndex !== null
                    ? `Edit 3D Object · ${OBJECT_CATEGORY_LABELS[objectDraft.category]}`
                    : 'Add New 3D Catalog Object'}
                </div>
                <h3 className="font-display text-base sm:text-lg font-semibold text-[#181615] truncate">
                  {objectDraft.name || 'Untitled 3D Object'}
                </h3>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setObjectModalOpen(false)}
                  className="min-h-[38px] px-3.5 rounded-xl bg-white border border-[#d6cfc2] text-xs font-semibold text-[#181615]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={devSaving}
                  className="min-h-[38px] px-4 rounded-xl bg-[#14532d] hover:bg-[#166534] disabled:opacity-60 text-white text-xs font-semibold flex items-center gap-1.5"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>
                    {devSaving
                      ? 'Saving…'
                      : editingObjectIndex !== null
                      ? 'Update 3D Design'
                      : 'Publish 3D Design'}
                  </span>
                </button>
              </div>
            </div>

            {/* Split Body: Left Interactive 3D Turntable, Right Parameters */}
            <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12">
              <div className="lg:col-span-6 relative min-h-[260px] lg:min-h-0 bg-[#ece6dc] border-b lg:border-b-0 lg:border-r border-[#e4ded3]">
                <ObjectPreview3D
                  design={objectDraft}
                  doorsOpen={objDoorsOpen}
                  autoRotate={objAutoRotate}
                />

                <div className="absolute bottom-3 left-3 right-3 z-10 flex flex-wrap items-center justify-between gap-2 pointer-events-none">
                  <div className="flex items-center gap-1.5 p-1 rounded-xl bg-white/95 border border-[#d6cfc2] shadow-sm pointer-events-auto">
                    <button
                      type="button"
                      onClick={() => setObjAutoRotate((v) => !v)}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold flex items-center gap-1 transition-colors ${
                        objAutoRotate
                          ? 'bg-[#181615] text-white'
                          : 'text-[#5c554d] hover:text-[#181615]'
                      }`}
                    >
                      <RotateCw className="w-3 h-3" />
                      <span>{objAutoRotate ? 'Spinning' : 'Auto-Spin'}</span>
                    </button>
                    {objectDraft.category !== 'chairs' && (
                      <button
                        type="button"
                        onClick={() => setObjDoorsOpen((v) => !v)}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-colors ${
                          objDoorsOpen
                            ? 'bg-[#14532d] text-white'
                            : 'text-[#5c554d] hover:text-[#181615]'
                        }`}
                      >
                        {objDoorsOpen ? 'Close Doors' : 'Open Doors'}
                      </button>
                    )}
                  </div>

                  <span className="px-2.5 py-1 rounded-lg bg-white/90 border border-[#d6cfc2] text-[11px] font-mono-tabular text-[#5c554d]">
                    Drag to orbit · Scroll to zoom
                  </span>
                </div>
              </div>

              <div className="lg:col-span-6 overflow-y-auto p-4 sm:p-5 space-y-3.5 bg-[#faf8f4]">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-[#181615] mb-1">
                      Object Category
                    </label>
                    <select
                      value={objectDraft.category}
                      onChange={(e) => {
                        const nextCat = e.target.value as CatalogObjectCategory;
                        const firstVar = OBJECT_VARIANTS_BY_CATEGORY[nextCat][0];
                        setObjectDraft({
                          ...objectDraft,
                          category: nextCat,
                          styleVariant: firstVar.id,
                          widthM: firstVar.defaults.widthM ?? objectDraft.widthM,
                          heightM: firstVar.defaults.heightM ?? objectDraft.heightM,
                          depthM: firstVar.defaults.depthM ?? objectDraft.depthM,
                          finishSurface:
                            firstVar.defaults.finishSurface ?? objectDraft.finishSurface,
                          doorProfile:
                            firstVar.defaults.doorProfile ?? objectDraft.doorProfile,
                          hasGlass: firstVar.defaults.hasGlass ?? false,
                          hasBackrest: firstVar.defaults.hasBackrest ?? false,
                          burnerCount: firstVar.defaults.burnerCount ?? 0,
                        });
                      }}
                      className="w-full h-10 px-2.5 rounded-xl bg-white border border-[#d6cfc2] text-xs"
                    >
                      {(
                        Object.keys(OBJECT_CATEGORY_LABELS) as CatalogObjectCategory[]
                      ).map((cat) => (
                        <option key={cat} value={cat}>
                          {OBJECT_CATEGORY_LABELS[cat]}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#181615] mb-1">
                      3D Geometry Model
                    </label>
                    <select
                      value={objectDraft.styleVariant}
                      onChange={(e) => {
                        const nextId = e.target.value;
                        const preset = OBJECT_VARIANTS_BY_CATEGORY[
                          objectDraft.category
                        ].find((v) => v.id === nextId);
                        setObjectDraft({
                          ...objectDraft,
                          styleVariant: nextId,
                          ...(preset?.defaults || {}),
                        });
                      }}
                      className="w-full h-10 px-2.5 rounded-xl bg-white border border-[#d6cfc2] text-xs"
                    >
                      {OBJECT_VARIANTS_BY_CATEGORY[objectDraft.category].map((v) => (
                        <option key={v.id} value={v.id}>
                          {v.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#181615] mb-1">
                    Design Name
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={70}
                    value={objectDraft.name}
                    onChange={(e) =>
                      setObjectDraft({ ...objectDraft, name: e.target.value })
                    }
                    className="w-full h-10 px-3 rounded-xl bg-white border border-[#d6cfc2] text-xs"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#181615] mb-1">
                    Architectural Description
                  </label>
                  <textarea
                    rows={2}
                    maxLength={180}
                    value={objectDraft.subtitle}
                    onChange={(e) =>
                      setObjectDraft({ ...objectDraft, subtitle: e.target.value })
                    }
                    className="w-full p-2.5 rounded-xl bg-white border border-[#d6cfc2] text-xs"
                  />
                </div>

                {/* Dimensions */}
                <div className="grid grid-cols-3 gap-2.5 pt-1">
                  <div>
                    <label className="block text-xs font-semibold mb-1">
                      Width (m)
                    </label>
                    <input
                      type="number"
                      step="0.02"
                      min="0.32"
                      max="6.0"
                      value={objectDraft.widthM}
                      onChange={(e) =>
                        setObjectDraft({
                          ...objectDraft,
                          widthM: Number(e.target.value) || 0.6,
                        })
                      }
                      className="w-full h-10 px-3 rounded-xl bg-white border border-[#d6cfc2] text-xs font-mono-tabular"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1">
                      Height (m)
                    </label>
                    <input
                      type="number"
                      step="0.02"
                      min="0.4"
                      max="3.5"
                      value={objectDraft.heightM}
                      onChange={(e) =>
                        setObjectDraft({
                          ...objectDraft,
                          heightM: Number(e.target.value) || 0.9,
                        })
                      }
                      className="w-full h-10 px-3 rounded-xl bg-white border border-[#d6cfc2] text-xs font-mono-tabular"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1">
                      Depth (m)
                    </label>
                    <input
                      type="number"
                      step="0.02"
                      min="0.3"
                      max="5.0"
                      value={objectDraft.depthM}
                      onChange={(e) =>
                        setObjectDraft({
                          ...objectDraft,
                          depthM: Number(e.target.value) || 0.6,
                        })
                      }
                      className="w-full h-10 px-3 rounded-xl bg-white border border-[#d6cfc2] text-xs font-mono-tabular"
                    />
                  </div>
                </div>

                {/* Colors */}
                <div className="grid grid-cols-3 gap-2.5">
                  <div>
                    <label className="block text-xs font-semibold mb-1">
                      Primary Color
                    </label>
                    <input
                      type="color"
                      value={objectDraft.primaryHex}
                      onChange={(e) =>
                        setObjectDraft({ ...objectDraft, primaryHex: e.target.value })
                      }
                      className="w-full h-10 rounded-lg border border-[#d6cfc2] cursor-pointer"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1">
                      Secondary Trim
                    </label>
                    <input
                      type="color"
                      value={objectDraft.secondaryHex}
                      onChange={(e) =>
                        setObjectDraft({ ...objectDraft, secondaryHex: e.target.value })
                      }
                      className="w-full h-10 rounded-lg border border-[#d6cfc2] cursor-pointer"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1">
                      Hardware / Accent
                    </label>
                    <input
                      type="color"
                      value={objectDraft.accentHex}
                      onChange={(e) =>
                        setObjectDraft({ ...objectDraft, accentHex: e.target.value })
                      }
                      className="w-full h-10 rounded-lg border border-[#d6cfc2] cursor-pointer"
                    />
                  </div>
                </div>

                {/* Material & Profile */}
                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-xs font-semibold mb-1">
                      Surface Finish
                    </label>
                    <select
                      value={objectDraft.finishSurface}
                      onChange={(e) =>
                        setObjectDraft({
                          ...objectDraft,
                          finishSurface: e.target.value as ObjectFinishSurface,
                        })
                      }
                      className="w-full h-10 px-2.5 rounded-xl bg-white border border-[#d6cfc2] text-xs"
                    >
                      <option value="matte">Matte Lacquer</option>
                      <option value="gloss">Gloss / Quartz</option>
                      <option value="brushed-metal">Brushed Stainless</option>
                      <option value="wood-grain">Architectural Timber</option>
                      <option value="fabric-matte">Upholstered Fabric / Leather</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold mb-1">
                      Front Profile
                    </label>
                    <select
                      value={objectDraft.doorProfile}
                      onChange={(e) =>
                        setObjectDraft({
                          ...objectDraft,
                          doorProfile: e.target.value as DoorProfileId,
                        })
                      }
                      className="w-full h-10 px-2.5 rounded-xl bg-white border border-[#d6cfc2] text-xs"
                    >
                      {(
                        ['Shaker', 'Milano', 'Modern', 'Heritage', 'Linea'] as DoorFamily[]
                      ).map((fam) => {
                        const items = doorProfileItems.filter(
                          (dp) => dp.family === fam
                        );
                        if (items.length === 0) return null;
                        return (
                          <optgroup key={fam} label={DOOR_FAMILY_LABELS[fam]}>
                            {items.map((dp) => (
                              <option key={dp.id} value={dp.id}>
                                {dp.name}
                              </option>
                            ))}
                          </optgroup>
                        );
                      })}
                    </select>
                  </div>
                </div>

                {/* Feature Toggles */}
                <div className="flex flex-wrap items-center gap-4 pt-1 text-xs">
                  {objectDraft.category !== 'chairs' && (
                    <label className="flex items-center gap-1.5 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={objectDraft.hasGlass}
                        onChange={(e) =>
                          setObjectDraft({ ...objectDraft, hasGlass: e.target.checked })
                        }
                        className="accent-[#14532d]"
                      />
                      <span>Glass / Illuminated Vitrine</span>
                    </label>
                  )}

                  {objectDraft.category === 'chairs' && (
                    <label className="flex items-center gap-1.5 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={objectDraft.hasBackrest}
                        onChange={(e) =>
                          setObjectDraft({
                            ...objectDraft,
                            hasBackrest: e.target.checked,
                          })
                        }
                        className="accent-[#14532d]"
                      />
                      <span>Include Backrest</span>
                    </label>
                  )}

                  {objectDraft.category === 'cookers' &&
                    objectDraft.styleVariant === 'freestanding-range-5burner' && (
                      <div className="flex items-center gap-2">
                        <span className="font-semibold">Burners:</span>
                        <input
                          type="number"
                          min={2}
                          max={6}
                          value={objectDraft.burnerCount || 5}
                          onChange={(e) =>
                            setObjectDraft({
                              ...objectDraft,
                              burnerCount: Number(e.target.value) || 5,
                            })
                          }
                          className="w-16 h-8 px-2 rounded-lg bg-white border border-[#d6cfc2] font-mono-tabular"
                        />
                      </div>
                    )}
                </div>

                {objectDraft.category === 'chairs' && editingObjectIndex === null && (
                  <label className="flex items-center gap-2 p-2.5 rounded-xl bg-white border border-[#dcd5c7] text-xs cursor-pointer">
                    <input
                      type="checkbox"
                      checked={syncChairToSeatingPack}
                      onChange={(e) => setSyncChairToSeatingPack(e.target.checked)}
                      className="accent-[#14532d]"
                    />
                    <span>
                      Also publish this chair into Studio Island Seating packs
                    </span>
                  </label>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-semibold text-[#181615] mb-1">
                      3D .glb File Path / URL
                    </label>
                    <input
                      type="text"
                      value={objectDraft.glbUrl || ''}
                      onChange={(e) =>
                        setObjectDraft({
                          ...objectDraft,
                          glbUrl: e.target.value.trim() || null,
                        })
                      }
                      placeholder="/models/eames_chair.glb or https://…"
                      className="w-full h-9 px-3 rounded-xl bg-white border border-[#d6cfc2] text-xs font-mono-tabular"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#181615] mb-1">
                      GLB Front Angle
                    </label>
                    <select
                      value={objectDraft.glbYawDeg || 0}
                      onChange={(e) =>
                        setObjectDraft({
                          ...objectDraft,
                          glbYawDeg: Number(e.target.value) || 0,
                        })
                      }
                      className="w-full h-9 px-2 rounded-xl bg-white border border-[#d6cfc2] text-xs font-mono-tabular"
                    >
                      <option value={0}>0°</option>
                      <option value={90}>90°</option>
                      <option value={180}>180°</option>
                      <option value={-90}>-90°</option>
                    </select>
                  </div>
                </div>
              </div>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
