import React, { useState } from 'react';
import {
  BacksplashStyle,
  BlueprintModule,
  BlueprintModuleKind,
  BlueprintShape,
  DoorProfileId,
  FloorStyle,
  HandleStyle,
  HoodStyle,
  KITCHEN_MODULE_KINDS,
  KITCHEN_MODULE_META,
  KitchenModuleKind,
  RoomBlueprint,
  UpperCabinetStyle,
  WARDROBE_MODULE_KINDS,
  WARDROBE_MODULE_META,
  WardrobeModuleKind,
  WindowAlign,
  WindowWallPlacement,
  buildMainModulesForCount,
  buildReturnModulesForCount,
  makeModuleId,
  resizeBlueprintReturnWall,
} from '../data/blueprint';
import {
  FALLBACK_DOOR_PROFILES,
  FALLBACK_KITCHEN_STYLING,
  FALLBACK_SEATING_PACKS,
  FALLBACK_WARDROBE_ORGANIZERS,
  LoadedAssetCatalogs,
} from '../services/assetCatalogService';
import { DOOR_FAMILY_LABELS, DoorFamily } from '../data/doorProfiles';
import { DoorStyleSelector } from './DoorStyleSelector';
import {
  ArrowLeftRight,
  BookOpen,
  Camera,
  Columns3,
  Plus,
  RotateCcw,
  Trash2,
} from 'lucide-react';

interface BlueprintEditorTabProps {
  blueprint: RoomBlueprint;
  assetCatalogs?: LoadedAssetCatalogs;
  isAnalyzingPhoto: boolean;
  scannedPhotoUrls: string[];
  onChangeBlueprint: (next: RoomBlueprint) => void;
  onTriggerPhotoScan: () => void;
  onTriggerAddAngle: () => void;
  onOpenScenarios?: () => void;
  onResetToPreset: () => void;
}

const UPPER_STYLE_CYCLE: UpperCabinetStyle[] = [
  'cabinet',
  'glass-cabinet',
  'open-shelf',
  'none',
];

const UPPER_STYLE_LABELS: Record<UpperCabinetStyle, string> = {
  cabinet: 'Upper: Solid',
  'glass-cabinet': 'Upper: Glass',
  'open-shelf': 'Upper: Shelf',
  none: 'Upper: Off',
};

const RETURN_MODULE_KINDS: KitchenModuleKind[] = [
  'base-doors',
  'base-drawers',
  'base-sink',
  'base-hob',
  'base-dishwasher',
  'base-wine',
  'base-open-shelves',
];

export const BlueprintEditorTab: React.FC<BlueprintEditorTabProps> = ({
  blueprint,
  assetCatalogs,
  isAnalyzingPhoto,
  scannedPhotoUrls,
  onChangeBlueprint,
  onTriggerPhotoScan,
  onTriggerAddAngle,
  onOpenScenarios,
  onResetToPreset,
}) => {
  const [selectedBayId, setSelectedBayId] = useState<string | null>(
    blueprint.mainModules[0]?.id ?? null
  );
  const [editingWing, setEditingWing] = useState<'main' | 'return' | 'leftReturn'>(
    'main'
  );
  const [mobileSection, setMobileSection] = useState<'bays' | 'shape'>('bays');
  const [showDoorGallery, setShowDoorGallery] = useState<boolean>(false);

  const isWardrobe = blueprint.category === 'Wardrobe';
  const doorProfiles =
    assetCatalogs?.doorProfiles ?? FALLBACK_DOOR_PROFILES;
  const seatingPacks = assetCatalogs?.seating ?? FALLBACK_SEATING_PACKS;
  const wardrobeOrganizers =
    assetCatalogs?.wardrobeOrganizers ?? FALLBACK_WARDROBE_ORGANIZERS;
  const kitchenStylingPacks =
    assetCatalogs?.kitchenStyling ?? FALLBACK_KITCHEN_STYLING;

  const activeList: BlueprintModule[] =
    editingWing === 'return'
      ? blueprint.returnModules
      : editingWing === 'leftReturn'
      ? blueprint.leftReturnModules
      : blueprint.mainModules;

  const selectedMod =
    activeList.find((m) => m.id === selectedBayId) || activeList[0] || null;

  const updateActiveList = (nextList: BlueprintModule[]) => {
    if (editingWing === 'return') {
      onChangeBlueprint({
        ...blueprint,
        returnWallMeters: Number((nextList.length * 0.6).toFixed(1)),
        returnModules: nextList,
      });
    } else if (editingWing === 'leftReturn') {
      onChangeBlueprint({
        ...blueprint,
        leftReturnMeters: Number((nextList.length * 0.6).toFixed(1)),
        leftReturnModules: nextList,
      });
    } else {
      onChangeBlueprint({
        ...blueprint,
        mainWallMeters: Number((nextList.length * 0.6).toFixed(1)),
        mainModules: nextList,
      });
    }
  };

  const handleChangeShape = (nextShape: BlueprintShape) => {
    if (nextShape === 'wardrobe') {
      const mods =
        blueprint.category === 'Wardrobe'
          ? blueprint.mainModules
          : buildMainModulesForCount('Wardrobe', 'wardrobe', blueprint.mainModules.length);
      setEditingWing('main');
      setSelectedBayId(mods[0]?.id ?? null);
      onChangeBlueprint({
        ...blueprint,
        category: 'Wardrobe',
        shape: 'wardrobe',
        returnSide: 'none',
        returnWallMeters: 0,
        leftReturnMeters: 0,
        returnModules: [],
        leftReturnModules: [],
        mainModules: mods,
        roomShell: {
          ...blueprint.roomShell,
          hasLeftWall: false,
          hasRightWall: false,
        },
      });
      return;
    }

    const rawMainMods =
      blueprint.category === 'Kitchen'
        ? blueprint.mainModules.map((m) => ({ ...m }))
        : buildMainModulesForCount('Kitchen', nextShape, blueprint.mainModules.length);

    const nextReturnSide =
      nextShape === 'l-shape'
        ? blueprint.returnSide === 'left'
          ? 'left'
          : 'right'
        : nextShape === 'u-shape'
        ? 'both'
        : 'none';

    const nextReturnMods =
      nextShape === 'l-shape' || nextShape === 'u-shape'
        ? blueprint.returnModules.length > 0
          ? blueprint.returnModules.map((m) => ({ ...m }))
          : buildReturnModulesForCount(3, true)
        : [];

    let nextLeftMods =
      nextShape === 'u-shape'
        ? blueprint.leftReturnModules.length > 0
          ? blueprint.leftReturnModules.map((m) => ({ ...m }))
          : buildReturnModulesForCount(3, false, true)
        : [];

    const isTallKind = (kind: BlueprintModuleKind) =>
      kind === 'tall-oven' || kind === 'tall-pantry' || kind === 'tall-fridge';

    // Avoid trapping a corner tall oven/microwave tower behind a return wing
    if (
      (nextShape === 'u-shape' || (nextShape === 'l-shape' && nextReturnSide === 'left')) &&
      rawMainMods[0] &&
      isTallKind(rawMainMods[0].kind)
    ) {
      const displacedKind = rawMainMods[0].kind;
      rawMainMods[0] = {
        ...rawMainMods[0],
        kind: 'base-doors',
        hasUpperCabinet: true,
        upperStyle: 'cabinet',
      };
      if (nextShape === 'u-shape' && nextLeftMods.length > 0) {
        const hasTallAlready = nextLeftMods.some((m) => isTallKind(m.kind));
        if (!hasTallAlready) {
          nextLeftMods = nextLeftMods.map((m, i) =>
            i === nextLeftMods.length - 1
              ? { ...m, kind: displacedKind, hasUpperCabinet: false, upperStyle: 'none' }
              : m
          );
        }
      }
    }

    if (
      (nextShape === 'u-shape' || (nextShape === 'l-shape' && nextReturnSide === 'right')) &&
      rawMainMods.length > 1 &&
      isTallKind(rawMainMods[rawMainMods.length - 1].kind)
    ) {
      rawMainMods[rawMainMods.length - 1] = {
        ...rawMainMods[rawMainMods.length - 1],
        kind: 'base-doors',
        hasUpperCabinet: true,
        upperStyle: 'cabinet',
      };
    }

    const kitchenMods = rawMainMods;

    setEditingWing('main');
    setSelectedBayId(kitchenMods[0]?.id ?? null);
    onChangeBlueprint({
      ...blueprint,
      category: 'Kitchen',
      shape: nextShape,
      returnSide: nextReturnSide,
      returnWallMeters: Number((nextReturnMods.length * 0.6).toFixed(1)),
      leftReturnMeters: Number((nextLeftMods.length * 0.6).toFixed(1)),
      hasIsland:
        nextShape === 'island'
          ? true
          : nextShape === 'u-shape'
          ? false
          : blueprint.hasIsland,
      mainModules: kitchenMods,
      returnModules: nextReturnMods,
      leftReturnModules: nextLeftMods,
      roomShell: {
        ...blueprint.roomShell,
        hasLeftWall:
          nextShape === 'u-shape' ||
          (nextShape === 'l-shape' && nextReturnSide === 'left'),
        hasRightWall:
          nextShape === 'u-shape' ||
          (nextShape === 'l-shape' && nextReturnSide === 'right'),
      },
    });
  };

  const handleFlipLSide = () => {
    if (blueprint.shape !== 'l-shape') return;
    const nextSide = blueprint.returnSide === 'left' ? 'right' : 'left';
    onChangeBlueprint({
      ...blueprint,
      returnSide: nextSide,
      roomShell: {
        ...blueprint.roomShell,
        hasLeftWall: nextSide === 'left',
        hasRightWall: nextSide === 'right',
      },
    });
  };

  const handleSwapModuleKind = (modId: string, nextKind: BlueprintModuleKind) => {
    const isTallKitchen =
      nextKind === 'tall-oven' ||
      nextKind === 'tall-pantry' ||
      nextKind === 'tall-fridge';
    const nextList = activeList.map((m) => {
      if (m.id !== modId) return m;
      const keepUpper = !isWardrobe && editingWing === 'main' && !isTallKitchen;
      const nextUpperStyle: UpperCabinetStyle = !keepUpper
        ? 'none'
        : m.upperStyle && m.upperStyle !== 'none'
        ? m.upperStyle
        : m.hasUpperCabinet === false
        ? 'none'
        : 'cabinet';
      return {
        ...m,
        kind: nextKind,
        hasUpperCabinet: keepUpper && nextUpperStyle !== 'none',
        upperStyle: nextUpperStyle,
      };
    });
    updateActiveList(nextList);
  };

  const resolveUpperStyle = (mod: BlueprintModule): UpperCabinetStyle => {
    if (mod.upperStyle) return mod.upperStyle;
    return mod.hasUpperCabinet === false ? 'none' : 'cabinet';
  };

  const handleCycleUpperStyle = (modId: string) => {
    const nextList = activeList.map((m) => {
      if (m.id !== modId) return m;
      const curr = resolveUpperStyle(m);
      const nextIdx = (UPPER_STYLE_CYCLE.indexOf(curr) + 1) % UPPER_STYLE_CYCLE.length;
      const nextStyle = UPPER_STYLE_CYCLE[nextIdx];
      return {
        ...m,
        upperStyle: nextStyle,
        hasUpperCabinet: nextStyle !== 'none',
      };
    });
    updateActiveList(nextList);
  };

  const handleAddBay = () => {
    const maxBays = editingWing === 'main' ? 10 : 6;
    if (activeList.length >= maxBays) return;
    const newMod: BlueprintModule = isWardrobe
      ? { id: makeModuleId('w'), kind: 'shelves-drawers' }
      : {
          id: makeModuleId('m'),
          kind: 'base-doors',
          hasUpperCabinet: editingWing === 'main',
          upperStyle: editingWing === 'main' ? 'cabinet' : 'none',
        };
    const nextList = [...activeList, newMod];
    setSelectedBayId(newMod.id);
    updateActiveList(nextList);
  };

  const handleRemoveBay = (modId: string) => {
    const minBays = editingWing === 'main' ? 3 : 1;
    if (activeList.length <= minBays) return;
    const nextList = activeList.filter((m) => m.id !== modId);
    setSelectedBayId(nextList[0]?.id ?? null);
    updateActiveList(nextList);
  };

  const getModShortLabel = (kind: BlueprintModuleKind) => {
    if (kind in KITCHEN_MODULE_META) {
      return KITCHEN_MODULE_META[kind as KitchenModuleKind].shortLabel;
    }
    return WARDROBE_MODULE_META[kind as WardrobeModuleKind]?.shortLabel ?? kind;
  };

  const isSelectedTallKitchen =
    selectedMod &&
    (selectedMod.kind === 'tall-oven' ||
      selectedMod.kind === 'tall-pantry' ||
      selectedMod.kind === 'tall-fridge');

  return (
    <div className="space-y-1.5 sm:space-y-2 pr-0.5">
      {/* Row 1: Multi-Angle Thumbnails + Title + Sub-Section Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-1.5 sm:gap-2 pb-1.5 border-b border-[#ece6da]">
        <div className="flex items-center gap-1.5 sm:gap-2 min-w-0">
          {scannedPhotoUrls.length > 0 && (
            <div className="flex items-center -space-x-1.5 shrink-0">
              {scannedPhotoUrls.slice(0, 3).map((url, idx) => (
                <img
                  key={url}
                  src={url}
                  alt={`Room angle ${idx + 1}`}
                  className="w-6 h-6 sm:w-7 sm:h-7 rounded-md object-cover border border-white ring-1 ring-[#d6cfc2]"
                />
              ))}
            </div>
          )}
          <div className="min-w-0">
            <div className="text-[11px] sm:text-xs font-semibold text-[#181615] truncate max-w-[135px] sm:max-w-[240px] lg:max-w-[340px]">
              {blueprint.title}
            </div>
            <div className="hidden lg:block text-[10px] text-[#6e665e] truncate max-w-[360px]">
              {blueprint.detectedSummary ||
                'Switch between Bays and Shape & Room to edit cabinets, handles & finishes.'}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
          <div className="flex items-center bg-[#f4f1ea] border border-[#dcd5c7] rounded-lg p-0.5">
            <button
              type="button"
              onClick={() => setMobileSection('bays')}
              className={`px-2 sm:px-2.5 py-0.5 rounded-md text-[10px] sm:text-[11px] font-semibold transition-colors whitespace-nowrap ${
                mobileSection === 'bays'
                  ? 'bg-[#181615] text-white'
                  : 'text-[#5c554d] hover:text-[#181615]'
              }`}
            >
              Bays
            </button>
            <button
              type="button"
              onClick={() => setMobileSection('shape')}
              className={`px-2 sm:px-2.5 py-0.5 rounded-md text-[10px] sm:text-[11px] font-semibold transition-colors whitespace-nowrap ${
                mobileSection === 'shape'
                  ? 'bg-[#181615] text-white'
                  : 'text-[#5c554d] hover:text-[#181615]'
              }`}
            >
              Shape & Room
            </button>
          </div>

          {scannedPhotoUrls.length > 0 && scannedPhotoUrls.length < 3 && (
            <button
              type="button"
              disabled={isAnalyzingPhoto}
              onClick={onTriggerAddAngle}
              className="min-h-[26px] sm:min-h-[28px] px-1.5 sm:px-2 py-0.5 rounded-lg bg-[#ebe6dc] hover:bg-[#dfd8ca] border border-[#cfc7b8] text-[10px] sm:text-[11px] font-semibold text-[#14532d] flex items-center gap-0.5 whitespace-nowrap shrink-0"
              title="Add another camera angle of this room (up to 3 photos) for finer detail"
            >
              <Plus className="w-3 h-3" />
              <span>Angle</span>
            </button>
          )}

          {onOpenScenarios && (
            <button
              type="button"
              onClick={onOpenScenarios}
              className="min-h-[26px] sm:min-h-[28px] px-2 py-0.5 rounded-lg bg-[#ebe6dc] hover:bg-[#dfd8ca] border border-[#cfc7b8] text-[10px] sm:text-[11px] font-semibold text-[#181615] flex items-center gap-1 whitespace-nowrap shrink-0 transition-colors"
              title="Browse real-life Kenyan kitchens & wardrobes or save this layout"
            >
              <BookOpen className="w-3 h-3 text-[#14532d]" />
              <span>Scenarios</span>
            </button>
          )}

          <button
            type="button"
            disabled={isAnalyzingPhoto}
            onClick={onTriggerPhotoScan}
            className="min-h-[26px] sm:min-h-[28px] px-2 sm:px-2.5 py-0.5 rounded-lg bg-[#14532d] hover:bg-[#166534] disabled:opacity-60 text-white text-[10px] sm:text-[11px] font-semibold flex items-center gap-1 whitespace-nowrap shrink-0 transition-colors"
            title="Upload 1 to 3 photos of an existing kitchen or wardrobe"
          >
            <Camera className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
            <span className="md:hidden">
              {isAnalyzingPhoto ? '...' : scannedPhotoUrls.length > 0 ? 'Rescan' : 'Scan'}
            </span>
            <span className="hidden md:inline">
              {isAnalyzingPhoto
                ? 'Scanning...'
                : scannedPhotoUrls.length > 0
                ? 'Rescan (1–3)'
                : 'Photo → 3D'}
            </span>
          </button>

          {blueprint.source === 'photo-ai' && (
            <button
              type="button"
              onClick={onResetToPreset}
              className="min-h-[26px] sm:min-h-[28px] px-1.5 sm:px-2 py-0.5 rounded-lg bg-[#f4f1ea] hover:bg-[#e8e2d6] border border-[#d6cfc2] text-[10px] sm:text-[11px] font-medium text-[#4a453f] flex items-center gap-1 whitespace-nowrap shrink-0"
              title="Revert back to standard template"
            >
              <RotateCcw className="w-3 h-3" />
              <span className="hidden sm:inline">Preset</span>
            </button>
          )}
        </div>
      </div>

      {/* Section A: Shape Switcher + Architectural Details (Handles, Backsplash, Floor, Hood, Waterfall, LED) */}
      {mobileSection === 'shape' && (
        <div className="p-1.5 sm:p-2 rounded-xl bg-[#faf8f4] border border-[#e3ddd1] space-y-1.5">
          <div className="flex items-center gap-1 overflow-x-auto pb-0.5">
            {(
              [
                { id: 'straight', label: 'Straight' },
                { id: 'l-shape', label: 'L-Shape' },
                { id: 'u-shape', label: 'U-Shape' },
                { id: 'island', label: 'Island' },
                { id: 'wardrobe', label: 'Wardrobe' },
              ] as { id: BlueprintShape; label: string }[]
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => handleChangeShape(opt.id)}
                className={`min-h-[26px] sm:min-h-[28px] px-2 sm:px-2.5 py-0.5 rounded-lg text-[10px] sm:text-[11px] font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  blueprint.shape === opt.id
                    ? 'bg-[#181615] text-white'
                    : 'bg-white text-[#5c554d] hover:text-[#181615] border border-[#dcd5c7]'
                }`}
              >
                {opt.label}
              </button>
            ))}

            {blueprint.shape === 'l-shape' && (
              <button
                type="button"
                onClick={handleFlipLSide}
                className="min-h-[26px] sm:min-h-[28px] px-2 py-0.5 rounded-lg bg-[#ebe6dc] hover:bg-[#dfd8ca] border border-[#cfc7b8] text-[10px] sm:text-[11px] font-semibold text-[#14532d] flex items-center gap-1 whitespace-nowrap shrink-0"
                title="Flip L-Shape corner return to left or right side"
              >
                <ArrowLeftRight className="w-3 h-3" />
                <span>{blueprint.returnSide === 'left' ? 'Left Return' : 'Right Return'}</span>
              </button>
            )}

            {blueprint.shape !== 'u-shape' && blueprint.shape !== 'island' && (
              <button
                type="button"
                onClick={() =>
                  onChangeBlueprint({ ...blueprint, hasIsland: !blueprint.hasIsland })
                }
                className={`min-h-[26px] sm:min-h-[28px] px-2 py-0.5 rounded-lg border text-[10px] sm:text-[11px] font-semibold whitespace-nowrap shrink-0 transition-colors ${
                  blueprint.hasIsland
                    ? 'bg-[#14532d] border-[#14532d] text-white'
                    : 'bg-white border-[#d6cfc2] text-[#4a453f] hover:text-[#181615]'
                }`}
              >
                {blueprint.hasIsland ? 'Island: On' : '+ Island'}
              </button>
            )}

            {blueprint.hasIsland && !isWardrobe && (
              <>
                <button
                  type="button"
                  onClick={() =>
                    onChangeBlueprint({
                      ...blueprint,
                      islandWaterfall: blueprint.islandWaterfall === false,
                    })
                  }
                  className={`min-h-[26px] sm:min-h-[28px] px-2 py-0.5 rounded-lg border text-[10px] sm:text-[11px] font-semibold whitespace-nowrap shrink-0 transition-colors ${
                    blueprint.islandWaterfall !== false
                      ? 'bg-[#ebe6dc] border-[#cfc7b8] text-[#14532d]'
                      : 'bg-white border-[#d6cfc2] text-[#6e665e]'
                  }`}
                >
                  {blueprint.islandWaterfall !== false ? 'Waterfall: On' : 'Waterfall: Off'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const hasSink = Boolean(blueprint.islandHasSink);
                    const hasHob = Boolean(blueprint.islandHasHob);
                    if (!hasSink && !hasHob) {
                      onChangeBlueprint({
                        ...blueprint,
                        islandHasSink: true,
                        islandHasHob: false,
                      });
                    } else if (hasSink) {
                      onChangeBlueprint({
                        ...blueprint,
                        islandHasSink: false,
                        islandHasHob: true,
                      });
                    } else {
                      onChangeBlueprint({
                        ...blueprint,
                        islandHasSink: false,
                        islandHasHob: false,
                      });
                    }
                  }}
                  className="min-h-[26px] sm:min-h-[28px] px-2 py-0.5 rounded-lg border border-[#d6cfc2] bg-white hover:bg-[#efeae0] text-[10px] sm:text-[11px] font-semibold text-[#181615] whitespace-nowrap shrink-0"
                  title="Cycle island surface fixture: Plain Prep → Sink → Hob"
                >
                  {blueprint.islandHasSink
                    ? 'Island: Sink'
                    : blueprint.islandHasHob
                    ? 'Island: Hob'
                    : 'Island: Plain'}
                </button>
              </>
            )}
          </div>

          {/* Room Shell Colors + Finer Detail Selectors */}
          <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 text-[10px] sm:text-[11px] pt-1 border-t border-[#e5dfd4]">
            <label className="flex items-center gap-1 text-[#5c554d] cursor-pointer">
              <span>Wall</span>
              <input
                type="color"
                value={blueprint.roomShell.wallHex}
                onChange={(e) =>
                  onChangeBlueprint({
                    ...blueprint,
                    roomShell: { ...blueprint.roomShell, wallHex: e.target.value },
                  })
                }
                className="w-5 h-5 rounded border border-[#d6cfc2] cursor-pointer bg-transparent p-0"
                aria-label="Room Wall Paint Color"
              />
            </label>

            <label className="flex items-center gap-1 text-[#5c554d] cursor-pointer">
              <span>Floor</span>
              <input
                type="color"
                value={blueprint.roomShell.floorHex}
                onChange={(e) =>
                  onChangeBlueprint({
                    ...blueprint,
                    roomShell: { ...blueprint.roomShell, floorHex: e.target.value },
                  })
                }
                className="w-5 h-5 rounded border border-[#d6cfc2] cursor-pointer bg-transparent p-0"
                aria-label="Room Floor Color"
              />
            </label>

            <select
              value={blueprint.roomShell.floorStyle || 'tile'}
              onChange={(e) =>
                onChangeBlueprint({
                  ...blueprint,
                  roomShell: {
                    ...blueprint.roomShell,
                    floorStyle: e.target.value as FloorStyle,
                  },
                })
              }
              className="h-6 sm:h-7 px-1.5 rounded-lg bg-white border border-[#d6cfc2] text-[10px] sm:text-[11px] font-medium text-[#181615]"
              aria-label="Floor Surface Style"
            >
              <option value="tile">Floor: Tile</option>
              <option value="wood">Floor: Wood</option>
              <option value="polished-screed">Floor: Screed</option>
            </select>

            <select
              value={
                blueprint.roomShell.windowOnWall === 'back'
                  ? `back-${blueprint.roomShell.windowAlign || 'center'}`
                  : blueprint.roomShell.windowOnWall
              }
              onChange={(e) => {
                const val = e.target.value;
                let windowOnWall: WindowWallPlacement = 'none';
                let windowAlign: WindowAlign = 'center';
                if (val.startsWith('back-')) {
                  windowOnWall = 'back';
                  windowAlign = val.replace('back-', '') as WindowAlign;
                } else {
                  windowOnWall = val as WindowWallPlacement;
                }
                onChangeBlueprint({
                  ...blueprint,
                  roomShell: {
                    ...blueprint.roomShell,
                    windowOnWall,
                    windowAlign,
                    hasLeftWall:
                      blueprint.roomShell.hasLeftWall || windowOnWall === 'left',
                    hasRightWall:
                      blueprint.roomShell.hasRightWall || windowOnWall === 'right',
                  },
                });
              }}
              className="h-6 sm:h-7 px-1.5 rounded-lg bg-white border border-[#d6cfc2] text-[10px] sm:text-[11px] font-medium text-[#181615]"
              aria-label="Window Wall Placement"
            >
              <option value="none">No Window</option>
              <option value="back-left">Window: Back L</option>
              <option value="back-center">Window: Back C</option>
              <option value="back-right">Window: Back R</option>
              <option value="left">Window: Left</option>
              <option value="right">Window: Right</option>
            </select>

            <select
              value={blueprint.handleStyle || 'bar'}
              onChange={(e) =>
                onChangeBlueprint({
                  ...blueprint,
                  handleStyle: e.target.value as HandleStyle,
                })
              }
              className="h-6 sm:h-7 px-1.5 rounded-lg bg-white border border-[#d6cfc2] text-[10px] sm:text-[11px] font-medium text-[#181615]"
              aria-label="Cabinet Handle Profile"
            >
              <option value="bar">Handles: Bar</option>
              <option value="gola-handleless">Handles: Handleless</option>
              <option value="knobs">Handles: Knobs</option>
            </select>

            {!isWardrobe && (
              <>
                <select
                  value={blueprint.backsplashStyle || 'matching-stone'}
                  onChange={(e) =>
                    onChangeBlueprint({
                      ...blueprint,
                      backsplashStyle: e.target.value as BacksplashStyle,
                    })
                  }
                  className="h-6 sm:h-7 px-1.5 rounded-lg bg-white border border-[#d6cfc2] text-[10px] sm:text-[11px] font-medium text-[#181615]"
                  aria-label="Backsplash Style"
                >
                  <option value="matching-stone">Splash: Stone</option>
                  <option value="subway-tile">Splash: Subway Tile</option>
                  <option value="herringbone-tile">Splash: Herringbone</option>
                  <option value="fluted-wood">Splash: Fluted Wood</option>
                </select>

                <select
                  value={blueprint.hoodStyle || 'chimney'}
                  onChange={(e) =>
                    onChangeBlueprint({
                      ...blueprint,
                      hoodStyle: e.target.value as HoodStyle,
                    })
                  }
                  className="h-6 sm:h-7 px-1.5 rounded-lg bg-white border border-[#d6cfc2] text-[10px] sm:text-[11px] font-medium text-[#181615]"
                  aria-label="Extractor Hood Profile"
                >
                  <option value="chimney">Hood: Chimney</option>
                  <option value="concealed">Hood: Concealed</option>
                  <option value="canopy">Hood: Glass Canopy</option>
                </select>
              </>
            )}

            <div className="inline-flex items-center gap-1">
              <select
                value={blueprint.doorProfile || 'slab'}
                onChange={(e) =>
                  onChangeBlueprint({
                    ...blueprint,
                    doorProfile: e.target.value as DoorProfileId,
                  })
                }
                className="h-6 sm:h-7 px-1.5 rounded-lg bg-white border border-[#d6cfc2] text-[10px] sm:text-[11px] font-medium text-[#181615] max-w-[175px]"
                aria-label="Cabinet Door Joinery Profile"
              >
                {(
                  ['Shaker', 'Milano', 'Modern', 'Heritage', 'Linea'] as DoorFamily[]
                ).map((fam) => {
                  const famItems = doorProfiles.filter((d) => d.family === fam);
                  if (famItems.length === 0) return null;
                  return (
                    <optgroup key={fam} label={DOOR_FAMILY_LABELS[fam]}>
                      {famItems.map((prof) => (
                        <option key={prof.id} value={prof.id}>
                          Doors: {prof.name}
                        </option>
                      ))}
                    </optgroup>
                  );
                })}
              </select>
              <button
                type="button"
                onClick={() => setShowDoorGallery((prev) => !prev)}
                className={`h-6 sm:h-7 px-2 rounded-lg border text-[10px] font-semibold transition-colors whitespace-nowrap ${
                  showDoorGallery
                    ? 'bg-[#14532d] border-[#14532d] text-white'
                    : 'bg-white hover:bg-[#ebe5da] border-[#d6cfc2] text-[#14532d]'
                }`}
              >
                {showDoorGallery ? 'Close Doors' : `Browse ${doorProfiles.length}`}
              </button>
            </div>

            {(blueprint.hasIsland || isWardrobe) && (
              <select
                value={
                  blueprint.seatingPackId ||
                  (isWardrobe ? 'brass-velvet-chairs' : 'boucle-bar-stools')
                }
                onChange={(e) =>
                  onChangeBlueprint({
                    ...blueprint,
                    seatingPackId: e.target.value,
                  })
                }
                className="h-6 sm:h-7 px-1.5 rounded-lg bg-white border border-[#d6cfc2] text-[10px] sm:text-[11px] font-medium text-[#181615]"
                aria-label="Island or Vanity Seating Style"
              >
                {seatingPacks.map((pack) => (
                  <option key={pack.id} value={pack.id}>
                    Seating: {pack.name}
                  </option>
                ))}
              </select>
            )}

            {isWardrobe ? (
              <select
                value={blueprint.wardrobeOrganizerId || 'tailored-boutique'}
                onChange={(e) =>
                  onChangeBlueprint({
                    ...blueprint,
                    wardrobeOrganizerId: e.target.value,
                  })
                }
                className="h-6 sm:h-7 px-1.5 rounded-lg bg-white border border-[#d6cfc2] text-[10px] sm:text-[11px] font-medium text-[#181615]"
                aria-label="Wardrobe Clothes and Organization Pack"
              >
                {wardrobeOrganizers.map((org) => (
                  <option key={org.id} value={org.id}>
                    Wardrobe Kit: {org.name}
                  </option>
                ))}
              </select>
            ) : (
              <select
                value={blueprint.kitchenStylingId || 'lived-in-chef'}
                onChange={(e) =>
                  onChangeBlueprint({
                    ...blueprint,
                    kitchenStylingId: e.target.value,
                  })
                }
                className="h-6 sm:h-7 px-1.5 rounded-lg bg-white border border-[#d6cfc2] text-[10px] sm:text-[11px] font-medium text-[#181615]"
                aria-label="Kitchen Styling and Counter Accessories"
              >
                {kitchenStylingPacks.map((kit) => (
                  <option key={kit.id} value={kit.id}>
                    Styling: {kit.name}
                  </option>
                ))}
              </select>
            )}

            <button
              type="button"
              onClick={() =>
                onChangeBlueprint({
                  ...blueprint,
                  underCabinetLed: blueprint.underCabinetLed === false,
                })
              }
              className={`h-6 sm:h-7 px-2 rounded-lg border text-[10px] sm:text-[11px] font-semibold whitespace-nowrap ${
                blueprint.underCabinetLed !== false
                  ? 'bg-[#14532d] border-[#14532d] text-white'
                  : 'bg-white border-[#d6cfc2] text-[#5c554d]'
              }`}
            >
              {blueprint.underCabinetLed !== false ? 'LED: On' : 'LED: Off'}
            </button>
          </div>

          {showDoorGallery && (
            <div className="pt-2 mt-1 border-t border-[#e3ddd1]">
              <DoorStyleSelector
                selectedDoorProfileId={blueprint.doorProfile || 'slab'}
                doorProfiles={doorProfiles}
                variant="panel"
                onSelectDoorProfile={(nextId) => {
                  onChangeBlueprint({
                    ...blueprint,
                    doorProfile: nextId as DoorProfileId,
                  });
                }}
              />
            </div>
          )}
        </div>
      )}

      {/* Section B: Wing Selector (when L or U shape) + Bay Module Strip */}
      {mobileSection === 'bays' && (
        <div className="p-1.5 sm:p-2 rounded-xl bg-[#faf8f4] border border-[#e3ddd1] space-y-1.5">
          <div className="flex flex-wrap items-center justify-between gap-1.5 sm:gap-2">
            <div className="flex items-center gap-1 overflow-x-auto">
              <Columns3 className="w-3.5 h-3.5 text-[#14532d] shrink-0" />
              <button
                type="button"
                onClick={() => {
                  setEditingWing('main');
                  setSelectedBayId(blueprint.mainModules[0]?.id ?? null);
                }}
                className={`px-2 py-0.5 rounded-md text-[10px] sm:text-[11px] font-semibold whitespace-nowrap shrink-0 transition-colors ${
                  editingWing === 'main'
                    ? 'bg-[#14532d] text-white'
                    : 'text-[#5c554d] hover:text-[#181615]'
                }`}
              >
                Main ({blueprint.mainModules.length})
              </button>

              {(blueprint.shape === 'l-shape' || blueprint.shape === 'u-shape') && (
                <button
                  type="button"
                  onClick={() => {
                    setEditingWing('return');
                    setSelectedBayId(blueprint.returnModules[0]?.id ?? null);
                  }}
                  className={`px-2 py-0.5 rounded-md text-[10px] sm:text-[11px] font-semibold whitespace-nowrap shrink-0 transition-colors ${
                    editingWing === 'return'
                      ? 'bg-[#14532d] text-white'
                      : 'text-[#5c554d] hover:text-[#181615]'
                  }`}
                >
                  {blueprint.shape === 'l-shape' && blueprint.returnSide === 'left'
                    ? 'Left'
                    : 'Right'}{' '}
                  ({blueprint.returnModules.length})
                </button>
              )}

              {blueprint.shape === 'u-shape' && (
                <button
                  type="button"
                  onClick={() => {
                    setEditingWing('leftReturn');
                    setSelectedBayId(blueprint.leftReturnModules[0]?.id ?? null);
                  }}
                  className={`px-2 py-0.5 rounded-md text-[10px] sm:text-[11px] font-semibold whitespace-nowrap shrink-0 transition-colors ${
                    editingWing === 'leftReturn'
                      ? 'bg-[#14532d] text-white'
                      : 'text-[#5c554d] hover:text-[#181615]'
                  }`}
                >
                  Left ({blueprint.leftReturnModules.length})
                </button>
              )}
            </div>

            <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
              {editingWing !== 'main' && (
                <div className="flex items-center gap-1 text-[10px] font-mono-tabular text-[#5c554d]">
                  <button
                    type="button"
                    onClick={() =>
                      onChangeBlueprint(
                        resizeBlueprintReturnWall(
                          blueprint,
                          editingWing === 'return' ? 'mainReturn' : 'leftReturn',
                          (editingWing === 'return'
                            ? blueprint.returnWallMeters
                            : blueprint.leftReturnMeters) - 0.6
                        )
                      )
                    }
                    className="px-1.5 py-0.5 rounded bg-white border border-[#d6cfc2] hover:bg-[#efeae0]"
                  >
                    -0.6m
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onChangeBlueprint(
                        resizeBlueprintReturnWall(
                          blueprint,
                          editingWing === 'return' ? 'mainReturn' : 'leftReturn',
                          (editingWing === 'return'
                            ? blueprint.returnWallMeters
                            : blueprint.leftReturnMeters) + 0.6
                        )
                      )
                    }
                    className="px-1.5 py-0.5 rounded bg-white border border-[#d6cfc2] hover:bg-[#efeae0]"
                  >
                    +0.6m
                  </button>
                </div>
              )}

              <button
                type="button"
                onClick={handleAddBay}
                disabled={activeList.length >= (editingWing === 'main' ? 10 : 6)}
                className="px-2 py-0.5 rounded-md bg-white hover:bg-[#efeae0] disabled:opacity-45 border border-[#d6cfc2] text-[10px] sm:text-[11px] font-semibold text-[#14532d] flex items-center gap-1 whitespace-nowrap shrink-0"
              >
                <Plus className="w-3 h-3" />
                <span>Add Bay</span>
              </button>
            </div>
          </div>

          {/* Clickable Module Sequence */}
          <div className="flex items-center gap-1 sm:gap-1.5 overflow-x-auto pb-0.5">
            {activeList.map((mod, idx) => {
              const isSelected = selectedMod?.id === mod.id;
              return (
                <button
                  key={mod.id}
                  type="button"
                  onClick={() => setSelectedBayId(mod.id)}
                  className={`px-2 sm:px-2.5 py-1 rounded-lg border text-left transition-all shrink-0 ${
                    isSelected
                      ? 'bg-[#181615] border-[#181615] text-white shadow-xs'
                      : 'bg-white border-[#d6cfc2] text-[#181615] hover:border-[#14532d]'
                  }`}
                >
                  <div
                    className={`text-[8px] sm:text-[9px] font-mono-tabular leading-none ${
                      isSelected ? 'text-emerald-300' : 'text-[#7a7066]'
                    }`}
                  >
                    0{idx + 1}
                  </div>
                  <div className="text-[10px] sm:text-[11px] font-semibold whitespace-nowrap mt-0.5">
                    {getModShortLabel(mod.kind)}
                  </div>
                </button>
              );
            })}
          </div>

          {/* Selected Bay Editor Controls */}
          {selectedMod && (
            <div className="flex items-center justify-between gap-1.5 sm:gap-2 pt-1 border-t border-[#e5dfd4]">
              <div className="flex items-center gap-1 overflow-x-auto">
                {(isWardrobe
                  ? WARDROBE_MODULE_KINDS
                  : editingWing === 'main'
                  ? KITCHEN_MODULE_KINDS
                  : RETURN_MODULE_KINDS
                ).map((kind) => {
                  const active = selectedMod.kind === kind;
                  return (
                    <button
                      key={kind}
                      type="button"
                      onClick={() => handleSwapModuleKind(selectedMod.id, kind)}
                      className={`px-2 py-0.5 sm:py-1 rounded-md text-[10px] font-semibold transition-colors whitespace-nowrap shrink-0 ${
                        active
                          ? 'bg-[#14532d] text-white'
                          : 'bg-white border border-[#d6cfc2] text-[#4a453f] hover:text-[#181615]'
                      }`}
                    >
                      {getModShortLabel(kind)}
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
                {!isWardrobe &&
                  editingWing === 'main' &&
                  !isSelectedTallKitchen && (
                    <button
                      type="button"
                      onClick={() => handleCycleUpperStyle(selectedMod.id)}
                      className={`px-2 py-0.5 sm:py-1 rounded-md border text-[10px] font-semibold whitespace-nowrap shrink-0 ${
                        resolveUpperStyle(selectedMod) !== 'none'
                          ? 'bg-[#ebe6dc] border-[#cfc7b8] text-[#14532d]'
                          : 'bg-white border-[#d6cfc2] text-[#6e665e]'
                      }`}
                      title="Cycle overhead bay: Solid Door → Glass Display → Floating Shelf → Off"
                    >
                      {UPPER_STYLE_LABELS[resolveUpperStyle(selectedMod)]}
                    </button>
                  )}

                <button
                  type="button"
                  onClick={() => handleRemoveBay(selectedMod.id)}
                  disabled={activeList.length <= (editingWing === 'main' ? 3 : 1)}
                  className="p-1 rounded-md bg-white hover:bg-red-50 disabled:opacity-40 border border-[#d6cfc2] text-[#5c554d] hover:text-red-700"
                  title="Remove selected bay"
                  aria-label="Remove selected bay"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
