import React, { Suspense, lazy, useEffect, useRef, useState } from 'react';
import {
  CABINET_MATERIALS,
  COUNTER_MATERIALS,
  CabinetMaterialId,
  CabinetMaterialOption,
  CameraPresetId,
  CounterMaterialId,
  CounterMaterialOption,
  HARDWARE_FINISHES,
  HardwareFinishId,
  HardwareFinishOption,
  LAYOUT_OPTIONS,
  LayoutOption,
  QuoteBreakdown,
  WhiteLabelConfig,
} from '../data/catalog';
import {
  DEFAULT_PHOTO_FIT,
  PhotoFitTransform,
  Viewport3D,
  Viewport3DProps,
} from './Viewport3D';
import { RoomBlueprint, createDefaultBlueprint } from '../data/blueprint';
const BlueprintEditorTab = lazy(() =>
  import('./BlueprintEditorTab').then((m) => ({ default: m.BlueprintEditorTab }))
);
const DoorColorSelector = lazy(() =>
  import('./DoorColorSelector').then((m) => ({ default: m.DoorColorSelector }))
);
const DoorStyleSelector = lazy(() =>
  import('./DoorStyleSelector').then((m) => ({ default: m.DoorStyleSelector }))
);
const FlooringSelector = lazy(() =>
  import('./FlooringSelector').then((m) => ({ default: m.FlooringSelector }))
);
const HandleSelector = lazy(() =>
  import('./HandleSelector').then((m) => ({ default: m.HandleSelector }))
);
const WorktopSelector = lazy(() =>
  import('./WorktopSelector').then((m) => ({ default: m.WorktopSelector }))
);
import { resolveFlooringOption } from '../data/flooring';
import { resolveDoorProfileSpec } from '../data/doorProfiles';
import { getWorktopSwatchUrl } from '../data/worktops';
import { RoomSurfaceKey } from '../three/materials';
import {
  Ban,
  BookOpen,
  Camera,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  DoorOpen,
  Download,
  Eye,
  Grid2x2,
  ImagePlus,
  Layers,
  LayoutGrid,
  Loader2,
  Move,
  PanelTop,
  Plus,
  Rotate3d,
  RotateCcw,
  ScanLine,
  ShoppingBag,
  Sliders,
  SlidersHorizontal,
  X,
} from 'lucide-react';

interface StageViewportSectionProps extends Viewport3DProps {
  boards: CabinetMaterialOption[];
  stones: CounterMaterialOption[];
  hardwareList: HardwareFinishOption[];
  currentLayout: LayoutOption;
  currentCabinetMat: CabinetMaterialOption;
  currentCounterMat: CounterMaterialOption;
  currentHardware: HardwareFinishOption;
  quote: QuoteBreakdown;
  whiteLabel: WhiteLabelConfig;
  cartCount: number;
  onChangeWallLength: (meters: number) => void;
  onSelectCabinetMaterial: (id: CabinetMaterialId) => void;
  onSelectCounterMaterial: (id: CounterMaterialId) => void;
  onSelectHardwareFinish: (id: HardwareFinishId) => void;
  onToggleHandles?: () => void;
  onSelectCameraPreset: (preset: CameraPresetId) => void;
  onToggleDoors: () => void;
  onUploadRoomPhoto: (file: File) => void;
  onClearRoomPhoto: () => void;
  onUploadRoomSurface: (slot: RoomSurfaceKey, file: File) => void;
  onToggleSurfaceTiled: (slot: RoomSurfaceKey) => void;
  onClearRoomSurface: (slot: RoomSurfaceKey) => void;
  onClearAllRoomSurfaces: () => void;
  onChangePhotoInteractionMode?: (mode: 'fit' | 'orbit') => void;
  onResetPhotoFit?: () => void;
  onCaptureSnapshot: () => void;
  onPrevLayout: () => void;
  onNextLayout: () => void;
  onOpenStudioConsole: () => void;
  onAddToCart: (andGoToCart: boolean) => void;
  onOpenCartPage: () => void;
  onNotify?: (msg: string) => void;
  customBlueprint: RoomBlueprint | null;
  isAnalyzingPhoto: boolean;
  scanError: string;
  scannedPhotoUrls: string[];
  onAnalyzeExistingPhoto: (files: File[] | File, appendAngles?: boolean) => void;
  onChangeBlueprint: (next: RoomBlueprint) => void;
  onResetBlueprint: () => void;
  onDismissScanError: () => void;
  onOpenScenarios: () => void;
  scanTriggerTick?: number;
  lockDoorStyleOnScenario?: boolean;
  onToggleLockDoorStyleOnScenario?: () => void;
  onSelectDoorProfile?: (id: string) => void;
  onSelectFlooring?: (id: string) => void;
}

const ROOM_SURFACE_SLOTS: {
  key: RoomSurfaceKey;
  label: string;
  hint: string;
}[] = [
  { key: 'backWall', label: 'Back Wall', hint: 'Behind main cabinet run' },
  { key: 'floor', label: 'Floor', hint: 'Tiles, wood, or screed under units' },
  { key: 'leftWall', label: 'Left Wall', hint: 'Left enclosure wall' },
  { key: 'rightWall', label: 'Right Wall', hint: 'Right return / side wall' },
  { key: 'ceiling', label: 'Top / Ceiling', hint: 'Ceiling paint, soffit, or beams' },
];

type StudioDockTab = 'span' | 'layout' | 'doors' | 'board' | 'stone' | 'hardware' | 'floor';

function getRoomSizeTag(meters: number): 'Compact' | 'Standard' | 'Generous' {
  if (meters <= 2.8) return 'Compact';
  if (meters <= 4.2) return 'Standard';
  return 'Generous';
}

export const StageViewportSection: React.FC<StageViewportSectionProps> = ({
  layoutId,
  wallLengthMeters,
  cabinetMaterialId,
  counterMaterialId,
  hardwareFinishId,
  showHandles = true,
  boards,
  stones,
  hardwareList,
  doorsOpen,
  cameraPreset,
  roomPhotoUrl,
  roomSurfaces,
  photoFit = DEFAULT_PHOTO_FIT,
  photoInteractionMode = 'fit',
  onChangePhotoFit,
  onChangePhotoInteractionMode,
  onResetPhotoFit,
  onRegisterCapture,
  currentLayout,
  currentCabinetMat,
  currentCounterMat,
  currentHardware,
  quote,
  whiteLabel,
  cartCount,
  onChangeWallLength,
  onSelectCabinetMaterial,
  onSelectCounterMaterial,
  onSelectHardwareFinish,
  onToggleHandles,
  onSelectCameraPreset,
  onToggleDoors,
  onUploadRoomPhoto,
  onClearRoomPhoto,
  onUploadRoomSurface,
  onToggleSurfaceTiled,
  onClearRoomSurface,
  onClearAllRoomSurfaces,
  onCaptureSnapshot,
  onPrevLayout,
  onNextLayout,
  onOpenStudioConsole,
  onAddToCart,
  onOpenCartPage,
  onNotify,
  customBlueprint,
  assetCatalogs,
  isAnalyzingPhoto,
  scanError,
  scannedPhotoUrls,
  onAnalyzeExistingPhoto,
  onChangeBlueprint,
  onResetBlueprint,
  onDismissScanError,
  onOpenScenarios,
  scanTriggerTick = 0,
  doorProfileId,
  lockDoorStyleOnScenario,
  onToggleLockDoorStyleOnScenario,
  onSelectDoorProfile,
  flooringId,
  onSelectFlooring,
}) => {
  const [activeDockTab, setActiveDockTab] = useState<StudioDockTab>('span');
  const [dockMinimized, setDockMinimized] = useState<boolean>(true);
  const handleSelectDockTab = (tab: StudioDockTab) => {
    if (!dockMinimized && activeDockTab === tab) {
      setDockMinimized(true);
    } else {
      setActiveDockTab(tab);
      setDockMinimized(false);
    }
  };
  const [roomPanelOpen, setRoomPanelOpen] = useState<boolean>(false);
  const [roomPanelMode, setRoomPanelMode] = useState<'scan' | 'surfaces' | 'ar'>('scan');
  const roomPhotoInputRef = useRef<HTMLInputElement | null>(null);
  const surfaceInputRef = useRef<HTMLInputElement | null>(null);
  const scanPhotoInputRef = useRef<HTMLInputElement | null>(null);
  const appendAngleModeRef = useRef<boolean>(false);
  const pendingSurfaceSlotRef = useRef<RoomSurfaceKey>('backWall');
  const prevPhotoRef = useRef<string | null | undefined>(null);
  const prevBlueprintIdRef = useRef<string | null>(null);

  // Automatically open Fit & Span tab whenever user snaps/uploads a new AR photo
  useEffect(() => {
    if (roomPhotoUrl && roomPhotoUrl !== prevPhotoRef.current) {
      setActiveDockTab('span');
      setDockMinimized(false);
    }
    prevPhotoRef.current = roomPhotoUrl;
  }, [roomPhotoUrl]);

  // Automatically open Layout editor tab when a new AI photo-to-3D blueprint is generated
  useEffect(() => {
    if (
      customBlueprint &&
      customBlueprint.source === 'photo-ai' &&
      customBlueprint.id !== prevBlueprintIdRef.current
    ) {
      prevBlueprintIdRef.current = customBlueprint.id;
      setActiveDockTab('layout');
      setDockMinimized(false);
    }
  }, [customBlueprint]);

  // Allow external modals (e.g. Scenarios Gallery) to open the Photo -> 3D picker directly
  useEffect(() => {
    if (scanTriggerTick > 0) {
      appendAngleModeRef.current = false;
      scanPhotoInputRef.current?.click();
    }
  }, [scanTriggerTick]);

  const activeSurfaceCount = ROOM_SURFACE_SLOTS.filter(
    (s) => Boolean(roomSurfaces?.[s.key]?.url)
  ).length;
  const roomSizeTag = getRoomSizeTag(wallLengthMeters);
  const hasFitEdits =
    Math.abs(photoFit.offsetX) > 0.01 ||
    Math.abs(photoFit.offsetY) > 0.01 ||
    Math.abs(photoFit.scale - 1) > 0.01 ||
    Math.abs(photoFit.yawDeg) > 0.5;

  const liveBoards = boards.length > 0 ? boards : CABINET_MATERIALS;
  const liveStones = stones.length > 0 ? stones : COUNTER_MATERIALS;
  const liveHardware =
    hardwareList.length > 0 ? hardwareList : HARDWARE_FINISHES;
  const activeDoorProfile = resolveDoorProfileSpec(
    customBlueprint?.doorProfile ?? doorProfileId,
    assetCatalogs?.doorProfiles
  );

  const activeSelectionUnavailable =
    !currentCabinetMat.isAvailable ||
    !currentCounterMat.isAvailable ||
    !currentHardware.isAvailable;

  const stepAvailableItem = <T extends { id: string; isAvailable: boolean; name: string }>(
    list: T[],
    currentId: string,
    dir: -1 | 1,
    onSelect: (id: string) => void
  ) => {
    const available = list.filter((item) => item.isAvailable);
    if (available.length === 0) {
      onNotify?.('All finishes in this category are currently Out of Stock.');
      return;
    }
    const idx = available.findIndex((item) => item.id === currentId);
    const nextIdx =
      idx === -1
        ? 0
        : (idx + dir + available.length) % available.length;
    onSelect(available[nextIdx].id);
  };

  const layoutIndex = LAYOUT_OPTIONS.findIndex((l) => l.id === layoutId);
  const totalLayouts = LAYOUT_OPTIONS.length;
  const prevLayout =
    LAYOUT_OPTIONS[(layoutIndex - 1 + totalLayouts) % totalLayouts];
  const nextLayout = LAYOUT_OPTIONS[(layoutIndex + 1) % totalLayouts];

  return (
    <section
      aria-label="Interactive 3D Architectural Showroom Stage"
      className="relative w-full h-full bg-[#e6e0d6] rounded-2xl sm:rounded-3xl border border-[#d6cfc2] shadow-sm overflow-hidden flex flex-col justify-between select-none"
    >
      {/* Main 3D WebGL Canvas Area */}
      <div className="relative flex-1 w-full h-full overflow-hidden">
        <Viewport3D
          layoutId={layoutId}
          wallLengthMeters={wallLengthMeters}
          cabinetMaterialId={cabinetMaterialId}
          counterMaterialId={counterMaterialId}
          hardwareFinishId={hardwareFinishId}
          showHandles={showHandles}
          flooringId={flooringId}
          boards={liveBoards}
          stones={liveStones}
          hardwareList={liveHardware}
          doorsOpen={doorsOpen}
          cameraPreset={cameraPreset}
          roomPhotoUrl={roomPhotoUrl}
          roomSurfaces={roomSurfaces}
          customBlueprint={customBlueprint}
          doorProfileId={activeDoorProfile.id}
          assetCatalogs={assetCatalogs}
          photoFit={photoFit}
          photoInteractionMode={photoInteractionMode}
          onChangePhotoFit={onChangePhotoFit}
          onRegisterCapture={onRegisterCapture}
        />

        {/* Hidden Camera / Gallery Capture Inputs */}
        <input
          ref={scanPhotoInputRef}
          type="file"
          accept="image/*"
          multiple
          onChange={(e) => {
            const files = e.target.files ? Array.from(e.target.files).slice(0, 3) : [];
            if (files.length > 0) {
              onAnalyzeExistingPhoto(files, appendAngleModeRef.current);
              setRoomPanelOpen(false);
            }
            appendAngleModeRef.current = false;
            e.target.value = '';
          }}
          className="hidden"
          aria-label="Scan 1 to 3 Kitchen or Wardrobe Photos into 3D"
        />

        <input
          ref={roomPhotoInputRef}
          type="file"
          accept="image/*"
          capture="environment"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) {
              onUploadRoomPhoto(file);
              setRoomPanelOpen(false);
            }
            e.target.value = '';
          }}
          className="hidden"
          aria-label="Snap or Upload Full Room Photo"
        />

        <input
          ref={surfaceInputRef}
          type="file"
          accept="image/*"
          capture="environment"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) {
              onUploadRoomSurface(pendingSurfaceSlotRef.current, file);
            }
            e.target.value = '';
          }}
          className="hidden"
          aria-label="Snap or Upload Studio Surface Photo"
        />

        {/* Unified Top Bar: Prevents Left/Right Overlap on Mobile while keeping desktop positions */}
        <div className="absolute top-2.5 inset-x-2.5 sm:top-4 sm:inset-x-4 z-10 flex items-center justify-between gap-1.5 pointer-events-none">
          {/* Top-Left Floating Showroom Topology Pill & Arrow Switcher */}
          <div className="pointer-events-auto flex items-center gap-1 sm:gap-1.5 bg-white/95 border border-[#d8d0c3] rounded-xl sm:rounded-2xl p-1 sm:p-1.5 shadow-md min-w-0">
            <button
              type="button"
              onClick={onPrevLayout}
              className="min-h-[30px] min-w-[30px] sm:min-h-[38px] sm:min-w-[38px] flex items-center justify-center rounded-lg sm:rounded-xl bg-[#f4f1ea] hover:bg-[#e8e2d6] text-[#181615] transition-colors shrink-0"
              title={`Previous Layout: ${prevLayout.name}`}
              aria-label="Previous 3D Layout"
            >
              <ChevronLeft className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#14532d]" />
            </button>

            <button
              type="button"
              onClick={onOpenScenarios}
              className="px-1.5 sm:px-2.5 py-0.5 rounded-lg hover:bg-[#f4f1ea] transition-colors text-left min-w-0"
              title="Browse real-life Kenyan kitchen & wardrobe scenarios"
              aria-label="Open Real-Life Scenarios Gallery"
            >
              <div className="text-[9px] sm:text-[10px] font-mono-tabular uppercase tracking-wider text-[#7a7066] truncate flex items-center gap-1">
                <span className="hidden sm:inline">{whiteLabel.studioName} · </span>
                <span>
                  {customBlueprint ? 'Scenario 3D' : `0${layoutIndex + 1} / 0${totalLayouts}`}
                </span>
                <span className="text-[#14532d] font-semibold sm:hidden">· Scenarios</span>
              </div>
              <div className="font-display text-xs sm:text-base font-semibold text-[#181615] leading-tight truncate max-w-[115px] sm:max-w-[220px] flex items-center gap-1">
                <span className="truncate">
                  {customBlueprint ? customBlueprint.title : currentLayout.name}
                </span>
                <ChevronDown className="w-3 h-3 text-[#14532d] shrink-0" />
              </div>
            </button>

            <button
              type="button"
              onClick={onNextLayout}
              className="min-h-[30px] min-w-[30px] sm:min-h-[38px] sm:min-w-[38px] flex items-center justify-center rounded-lg sm:rounded-xl bg-[#f4f1ea] hover:bg-[#e8e2d6] text-[#181615] transition-colors shrink-0"
              title={`Next Layout: ${nextLayout.name}`}
              aria-label="Next 3D Layout"
            >
              <ChevronRight className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#14532d]" />
            </button>
          </div>

          {/* Top-Right Studio Actions (Camera Angle, Doors, Snap/Upload Space, Export PNG, Admin Console, Cart Badge) */}
          <div className="pointer-events-auto flex items-center gap-1 sm:gap-2 shrink-0">
            <div className="hidden lg:inline-flex items-center gap-1 p-1 rounded-2xl bg-white/95 border border-[#d8d0c3] shadow-md">
              {(
                [
                  { id: 'overview', label: '3D Orbit' },
                  { id: 'detail', label: 'Close-Up' },
                  { id: 'plan', label: 'Top Plan' },
                ] as { id: CameraPresetId; label: string }[]
              ).map((cam) => (
                <button
                  key={cam.id}
                  type="button"
                  onClick={() => onSelectCameraPreset(cam.id)}
                  className={`min-h-[34px] px-3 py-1 rounded-xl text-xs font-medium transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
                    cameraPreset === cam.id
                      ? 'bg-[#14532d] text-white font-semibold'
                      : 'text-[#4a453f] hover:text-[#181615] hover:bg-[#f2eee6]'
                  }`}
                >
                  <Eye className="w-3.5 h-3.5" />
                  <span>{cam.label}</span>
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={onToggleDoors}
              className={`min-h-[32px] min-w-[32px] sm:min-h-[42px] sm:min-w-[42px] p-1 sm:p-2.5 rounded-xl sm:rounded-2xl border shadow-md transition-colors flex items-center justify-center shrink-0 ${
                doorsOpen
                  ? 'bg-[#9a6b32] border-[#825826] text-white'
                  : 'bg-white/95 hover:bg-white border-[#d8d0c3] text-[#181615]'
              }`}
              title={
                doorsOpen
                  ? 'Close Doors & Drawers'
                  : 'Open Doors & Drawers (Check Clearance)'
              }
              aria-label={
                doorsOpen
                  ? 'Close Doors & Drawers'
                  : 'Open Doors & Drawers to Check Clearance'
              }
            >
              <DoorOpen className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            </button>

            <button
              type="button"
              onClick={onOpenScenarios}
              className={`hidden sm:flex min-h-[42px] px-2.5 md:px-3 py-2 rounded-2xl border shadow-md transition-colors items-center justify-center gap-1.5 shrink-0 ${
                customBlueprint?.source === 'preset-custom'
                  ? 'bg-[#14532d] border-[#14532d] text-white'
                  : 'bg-white/95 hover:bg-white border-[#d8d0c3] text-[#181615]'
              }`}
              title="Browse real-life Kenyan kitchen & wardrobe scenarios to load and customize in 3D"
              aria-label="Real-Life Scenarios"
            >
              <BookOpen className="w-4 h-4 text-current" />
              <span className="hidden md:inline text-xs font-semibold whitespace-nowrap">
                Scenarios
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                appendAngleModeRef.current = false;
                scanPhotoInputRef.current?.click();
              }}
              disabled={isAnalyzingPhoto}
              className={`min-h-[32px] sm:min-h-[42px] px-2 sm:px-3 py-1 sm:py-2 rounded-xl sm:rounded-2xl border shadow-md transition-colors flex items-center justify-center gap-1.5 shrink-0 ${
                customBlueprint?.source === 'photo-ai'
                  ? 'bg-[#14532d] border-[#14532d] text-white'
                  : 'bg-white/95 hover:bg-white border-[#d8d0c3] text-[#181615]'
              }`}
              title="Upload 1 to 3 photos of an existing kitchen or wardrobe to reconstruct it in editable 3D"
              aria-label="Photo to 3D Layout"
            >
              {isAnalyzingPhoto ? (
                <Loader2 className="w-3.5 h-3.5 sm:w-4 sm:h-4 animate-spin" />
              ) : (
                <ScanLine className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-current" />
              )}
              <span className="hidden md:inline text-xs font-semibold whitespace-nowrap">
                {isAnalyzingPhoto ? 'Scanning...' : 'Photo → 3D'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                setRoomPanelMode(roomPhotoUrl ? 'ar' : customBlueprint?.source === 'photo-ai' ? 'scan' : 'surfaces');
                setRoomPanelOpen((prev) => !prev);
              }}
              className={`relative min-h-[32px] min-w-[32px] sm:min-h-[42px] sm:min-w-[42px] p-1 sm:p-2.5 rounded-xl sm:rounded-2xl border shadow-md transition-colors flex items-center justify-center shrink-0 ${
                roomPhotoUrl || activeSurfaceCount > 0 || roomPanelOpen
                  ? 'bg-[#14532d] border-[#14532d] text-white'
                  : 'bg-white/95 hover:bg-white border-[#d8d0c3] text-[#181615]'
              }`}
              title="Customize Studio Walls, Floor & Ceiling with Your Photos"
              aria-label="Snap or Upload My Space Surfaces"
            >
              <Camera className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              {activeSurfaceCount > 0 && !roomPhotoUrl && (
                <span className="absolute -top-1 -right-1 sm:-top-1.5 sm:-right-1.5 min-w-[16px] h-[16px] sm:min-w-[18px] sm:h-[18px] px-1 rounded-full bg-[#9a6b32] border border-white text-[9px] sm:text-[10px] font-mono-tabular font-bold text-white flex items-center justify-center">
                  {activeSurfaceCount}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={onCaptureSnapshot}
              className="min-h-[32px] min-w-[32px] sm:min-h-[42px] sm:min-w-[42px] p-1 sm:p-2.5 rounded-xl sm:rounded-2xl bg-white/95 hover:bg-white border border-[#d8d0c3] text-[#181615] shadow-md transition-colors flex items-center justify-center shrink-0"
              title="Download 3D PNG Render"
              aria-label="Download 3D PNG Render"
            >
              <Download className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#14532d]" />
            </button>

            <button
              type="button"
              onClick={onOpenStudioConsole}
              className="min-h-[32px] min-w-[32px] sm:min-h-[42px] sm:min-w-[42px] p-1 sm:p-2.5 rounded-xl sm:rounded-2xl bg-white/95 hover:bg-white border border-[#d8d0c3] text-[#181615] shadow-md transition-colors flex items-center justify-center shrink-0"
              title="Open Admin Inventory & Studio Console"
              aria-label="Open Admin Inventory & Studio Console"
            >
              <Sliders className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#14532d]" />
            </button>

            <button
              type="button"
              onClick={onOpenCartPage}
              className="relative min-h-[32px] min-w-[32px] sm:min-h-[42px] sm:min-w-[42px] p-1 sm:p-2.5 rounded-xl sm:rounded-2xl bg-[#181615] hover:bg-[#2b2724] text-white shadow-md transition-colors flex items-center justify-center shrink-0"
              title={`View Quote Cart (${cartCount})`}
              aria-label={`View Quote Cart (${cartCount} items)`}
            >
              <ShoppingBag className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-emerald-400" />
              {cartCount > 0 && (
                <span className="absolute -top-1 -right-1 sm:-top-1.5 sm:-right-1.5 min-w-[16px] h-[16px] sm:min-w-[18px] sm:h-[18px] px-1 rounded-full bg-[#14532d] border border-white text-[9px] sm:text-[10px] font-mono-tabular font-bold text-white flex items-center justify-center">
                  {cartCount}
                </span>
              )}
            </button>
          </div>
        </div>

        {/* ==================================================================== */}
        {/* MY ROOM SPACE PANEL: Upload Photos Directly to Studio Floor, Walls & Top */}
        {/* ==================================================================== */}
        {roomPanelOpen && (
          <div className="absolute top-14 right-2.5 sm:top-16 sm:right-4 z-30 w-[calc(100vw-20px)] max-w-[360px] bg-white border border-[#d6cfc2] rounded-2xl shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between gap-2 px-3.5 py-2.5 bg-[#f7f4ed] border-b border-[#e4ded3]">
              <div className="flex items-center gap-1.5 min-w-0">
                <Layers className="w-4 h-4 text-[#14532d] shrink-0" />
                <h3 className="text-xs sm:text-sm font-semibold text-[#181615] truncate">
                  Apply Photos to 3D Studio
                </h3>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                {(activeSurfaceCount > 0 || roomPhotoUrl) && (
                  <button
                    type="button"
                    onClick={() => {
                      if (roomPhotoUrl) onClearRoomPhoto();
                      if (activeSurfaceCount > 0) onClearAllRoomSurfaces();
                    }}
                    className="text-[11px] font-semibold text-red-700 hover:underline px-1.5 py-0.5"
                  >
                    Reset All
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setRoomPanelOpen(false)}
                  className="p-1 rounded-lg hover:bg-[#e8e2d6] text-[#5c554d]"
                  aria-label="Close Room Photo Panel"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Mode Switcher: Photo-to-3D Scan vs 3D Room Surfaces vs Full Photo AR */}
            <div className="grid grid-cols-3 gap-1 p-1.5 bg-[#f4f1ea] border-b border-[#e4ded3]">
              <button
                type="button"
                onClick={() => setRoomPanelMode('scan')}
                className={`py-1.5 px-1.5 rounded-lg text-[10px] sm:text-[11px] font-semibold transition-colors whitespace-nowrap ${
                  roomPanelMode === 'scan'
                    ? 'bg-[#181615] text-white shadow-xs'
                    : 'text-[#5c554d] hover:text-[#181615]'
                }`}
              >
                Photo → 3D
              </button>
              <button
                type="button"
                onClick={() => {
                  setRoomPanelMode('surfaces');
                  if (roomPhotoUrl) onClearRoomPhoto();
                }}
                className={`py-1.5 px-1.5 rounded-lg text-[10px] sm:text-[11px] font-semibold transition-colors whitespace-nowrap ${
                  roomPanelMode === 'surfaces'
                    ? 'bg-[#181615] text-white shadow-xs'
                    : 'text-[#5c554d] hover:text-[#181615]'
                }`}
              >
                Walls & Floor
              </button>
              <button
                type="button"
                onClick={() => setRoomPanelMode('ar')}
                className={`py-1.5 px-1.5 rounded-lg text-[10px] sm:text-[11px] font-semibold transition-colors whitespace-nowrap ${
                  roomPanelMode === 'ar'
                    ? 'bg-[#181615] text-white shadow-xs'
                    : 'text-[#5c554d] hover:text-[#181615]'
                }`}
              >
                AR Overlay
              </button>
            </div>

            {roomPanelMode === 'scan' ? (
              <div className="p-3.5 space-y-2.5">
                <p className="text-xs text-[#4a453f] leading-relaxed">
                  Select 1 to 3 photos of the same room (front run + side corner or island). We detect cabinet bays, appliances, backsplash, handles, flooring, and windows into editable 3D.
                </p>

                {scannedPhotoUrls.length > 0 && (
                  <div className="flex items-center gap-2 pt-0.5">
                    {scannedPhotoUrls.map((url, idx) => (
                      <img
                        key={url}
                        src={url}
                        alt={`Scanned angle ${idx + 1}`}
                        className="w-12 h-12 rounded-lg object-cover border border-[#d6cfc2]"
                      />
                    ))}
                    {scannedPhotoUrls.length < 3 && (
                      <button
                        type="button"
                        disabled={isAnalyzingPhoto}
                        onClick={() => {
                          appendAngleModeRef.current = true;
                          scanPhotoInputRef.current?.click();
                        }}
                        className="h-12 px-2.5 rounded-lg border border-dashed border-[#14532d] bg-[#f4f1ea] hover:bg-[#e8e2d6] text-[11px] font-semibold text-[#14532d] flex items-center gap-1"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Angle</span>
                      </button>
                    )}
                  </div>
                )}

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={isAnalyzingPhoto}
                    onClick={() => {
                      appendAngleModeRef.current = false;
                      scanPhotoInputRef.current?.click();
                    }}
                    className="flex-1 min-h-[38px] px-3 py-2 rounded-xl bg-[#14532d] hover:bg-[#166534] disabled:opacity-60 text-white text-xs font-semibold flex items-center justify-center gap-1.5"
                  >
                    {isAnalyzingPhoto ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <ScanLine className="w-4 h-4" />
                    )}
                    <span>
                      {isAnalyzingPhoto
                        ? 'Analyzing Angles...'
                        : 'Scan 1–3 Room Photos'}
                    </span>
                  </button>
                  {customBlueprint && (
                    <button
                      type="button"
                      onClick={() => {
                        onResetBlueprint();
                        setRoomPanelOpen(false);
                      }}
                      className="min-h-[38px] px-3 py-2 rounded-xl bg-[#f4f1ea] hover:bg-[#e8e2d6] border border-[#d6cfc2] text-xs font-semibold text-[#181615]"
                    >
                      Reset
                    </button>
                  )}
                </div>
              </div>
            ) : roomPanelMode === 'surfaces' ? (
              <div className="p-2.5 sm:p-3 space-y-2 max-h-[55dvh] overflow-y-auto">
                {ROOM_SURFACE_SLOTS.map((slot) => {
                  const spec = roomSurfaces?.[slot.key];
                  const hasImg = Boolean(spec?.url);
                  return (
                    <div
                      key={slot.key}
                      className="flex items-center justify-between gap-2 p-2 rounded-xl bg-[#faf8f4] border border-[#e5dfd4]"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        {hasImg && spec?.url ? (
                          <img
                            src={spec.url}
                            alt={slot.label}
                            className="w-10 h-10 rounded-lg object-cover border border-[#d6cfc2] shrink-0"
                          />
                        ) : (
                          <div className="w-10 h-10 rounded-lg bg-[#ebe6dc] border border-dashed border-[#c9c0b1] flex items-center justify-center text-[9px] font-mono-tabular uppercase text-[#6e665e] shrink-0">
                            {slot.key === 'ceiling'
                              ? 'TOP'
                              : slot.key === 'floor'
                              ? 'FLR'
                              : 'WALL'}
                          </div>
                        )}
                        <div className="min-w-0">
                          <div className="text-xs font-semibold text-[#181615] truncate">
                            {slot.label}
                          </div>
                          <div className="text-[10px] text-[#7a7066] truncate">
                            {hasImg ? (spec?.tiled ? 'Tiled 2× pattern' : 'Fitted to surface') : slot.hint}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        {hasImg ? (
                          <>
                            <button
                              type="button"
                              onClick={() => onToggleSurfaceTiled(slot.key)}
                              className={`min-h-[28px] px-2 py-1 rounded-lg border text-[10px] font-semibold flex items-center gap-1 transition-colors ${
                                spec?.tiled
                                  ? 'bg-[#14532d] border-[#14532d] text-white'
                                  : 'bg-white border-[#d6cfc2] text-[#4a453f] hover:text-[#181615]'
                              }`}
                              title="Toggle between Fit and Tile 2× repeat"
                            >
                              <Grid2x2 className="w-3 h-3" />
                              <span>{spec?.tiled ? 'Tiled' : 'Fit'}</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                pendingSurfaceSlotRef.current = slot.key;
                                surfaceInputRef.current?.click();
                              }}
                              className="min-h-[28px] px-2 py-1 rounded-lg bg-white hover:bg-[#efeae0] border border-[#d6cfc2] text-[10px] font-semibold text-[#181615]"
                              title={`Replace ${slot.label} photo`}
                            >
                              Swap
                            </button>
                            <button
                              type="button"
                              onClick={() => onClearRoomSurface(slot.key)}
                              className="min-h-[28px] min-w-[28px] flex items-center justify-center rounded-lg bg-white hover:bg-red-50 border border-[#d6cfc2] text-[#5c554d] hover:text-red-700"
                              title={`Reset ${slot.label}`}
                              aria-label={`Remove ${slot.label} photo`}
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </>
                        ) : (
                          <button
                            type="button"
                            onClick={() => {
                              pendingSurfaceSlotRef.current = slot.key;
                              surfaceInputRef.current?.click();
                            }}
                            className="min-h-[30px] px-2.5 py-1 rounded-lg bg-[#14532d] hover:bg-[#166534] text-white text-[11px] font-semibold flex items-center gap-1 transition-colors"
                          >
                            <ImagePlus className="w-3.5 h-3.5" />
                            <span>Upload</span>
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}

                <p className="text-[10px] text-[#6e665e] leading-snug pt-0.5">
                  Photos map directly onto the 3D studio surfaces so perspective and shadows stay locked as you orbit.
                </p>
              </div>
            ) : (
              <div className="p-3.5 space-y-2.5">
                <p className="text-xs text-[#4a453f] leading-relaxed">
                  Float the 3D cabinets directly over a single wide room photo, then drag X/Y, pinch to scale, and tilt to match your corner angle.
                </p>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => roomPhotoInputRef.current?.click()}
                    className="flex-1 min-h-[38px] px-3 py-2 rounded-xl bg-[#14532d] hover:bg-[#166534] text-white text-xs font-semibold flex items-center justify-center gap-1.5"
                  >
                    <Camera className="w-4 h-4" />
                    <span>{roomPhotoUrl ? 'Replace Room Photo' : 'Snap / Upload Room Photo'}</span>
                  </button>
                  {roomPhotoUrl && (
                    <button
                      type="button"
                      onClick={() => {
                        onClearRoomPhoto();
                        setRoomPanelOpen(false);
                      }}
                      className="min-h-[38px] px-3 py-2 rounded-xl bg-[#f4f1ea] hover:bg-[#e8e2d6] border border-[#d6cfc2] text-xs font-semibold text-[#181615]"
                    >
                      Clear
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Analyzing Photo / Scan Error Notice */}
        {(isAnalyzingPhoto || scanError) && (
          <div className="absolute top-14 left-1/2 -translate-x-1/2 z-30 w-[92vw] max-w-[440px]">
            {isAnalyzingPhoto ? (
              <div className="flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl bg-[#181615]/95 border border-white/15 text-white text-xs font-medium shadow-xl">
                <Loader2 className="w-4 h-4 text-emerald-400 animate-spin shrink-0" />
                <span>Reconstructing your kitchen/wardrobe into an editable 3D layout...</span>
              </div>
            ) : (
              <div className="flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl bg-red-950/95 border border-red-400/30 text-white text-xs shadow-xl">
                <span>{scanError}</span>
                <button
                  type="button"
                  onClick={onDismissScanError}
                  className="p-1 rounded-md hover:bg-white/10 shrink-0"
                  aria-label="Dismiss scan error"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
          </div>
        )}

        {/* Active 3D Room Surfaces Indicator Chip (when custom walls/floor/top applied) */}
        {!roomPhotoUrl && activeSurfaceCount > 0 && !roomPanelOpen && (
          <div className="absolute top-14 left-2.5 sm:top-20 sm:left-4 z-10 flex items-center gap-1.5 bg-[#181615]/95 border border-white/20 text-white rounded-xl px-2.5 py-1.5 shadow-lg">
            <Layers className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
            <span className="text-[10px] sm:text-xs font-medium">
              {activeSurfaceCount} Studio {activeSurfaceCount === 1 ? 'Surface' : 'Surfaces'} Active
            </span>
            <button
              type="button"
              onClick={() => {
                setRoomPanelMode('surfaces');
                setRoomPanelOpen(true);
              }}
              className="text-[10px] sm:text-xs font-semibold text-emerald-300 hover:underline ml-1"
            >
              Edit
            </button>
            <button
              type="button"
              onClick={onClearAllRoomSurfaces}
              className="ml-0.5 p-0.5 rounded-md hover:bg-white/15 text-white/80 hover:text-white transition-colors"
              title="Reset all room surface photos"
              aria-label="Reset room surfaces"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* Active Full-Photo AR Fit Mode Bar: Drag X/Y + Pinch vs 3D Orbit + Reset/Replace/Clear */}
        {roomPhotoUrl && (
          <div className="absolute top-14 left-2.5 sm:top-20 sm:left-4 z-10 flex flex-wrap items-center gap-1 bg-[#181615]/95 border border-white/20 text-white rounded-xl p-1 shadow-lg max-w-[calc(100vw-28px)]">
            <button
              type="button"
              onClick={() => onChangePhotoInteractionMode?.('fit')}
              className={`min-h-[28px] px-2 py-1 rounded-lg text-[10px] sm:text-xs font-semibold flex items-center gap-1 transition-colors ${
                photoInteractionMode === 'fit'
                  ? 'bg-[#14532d] text-white'
                  : 'text-white/75 hover:text-white hover:bg-white/10'
              }`}
              title="Drag X/Y & pinch directly to fit cabinets to your wall"
            >
              <Move className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
              <span>Drag & Fit</span>
            </button>

            <button
              type="button"
              onClick={() => onChangePhotoInteractionMode?.('orbit')}
              className={`min-h-[28px] px-2 py-1 rounded-lg text-[10px] sm:text-xs font-semibold flex items-center gap-1 transition-colors ${
                photoInteractionMode === 'orbit'
                  ? 'bg-[#9a6b32] text-white'
                  : 'text-white/75 hover:text-white hover:bg-white/10'
              }`}
              title="Orbit camera angle around cabinets"
            >
              <Rotate3d className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
              <span>3D Orbit</span>
            </button>

            {hasFitEdits && (
              <button
                type="button"
                onClick={onResetPhotoFit}
                className="min-h-[28px] px-2 py-1 rounded-lg text-[10px] sm:text-xs font-medium text-amber-200 hover:bg-white/10 flex items-center gap-1 transition-colors"
                title="Reset cabinet position, scale, and tilt"
              >
                <RotateCcw className="w-3 h-3" />
                <span>Reset</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => roomPhotoInputRef.current?.click()}
              className="min-h-[28px] px-2 py-1 rounded-lg text-[10px] sm:text-xs font-semibold text-emerald-300 hover:bg-white/10 transition-colors"
            >
              Replace
            </button>

            <button
              type="button"
              onClick={onClearRoomPhoto}
              className="min-h-[28px] min-w-[28px] flex items-center justify-center rounded-lg hover:bg-white/15 text-white/80 hover:text-white transition-colors"
              title="Clear room photo and restore studio walls"
              aria-label="Clear room photo"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* Left Arrow Paddle on 3D Stage (Hidden on small mobile screens to keep 3D model unobstructed) */}
        <button
          type="button"
          onClick={onPrevLayout}
          className="hidden sm:flex group absolute left-4 top-[42%] -translate-y-1/2 z-10 min-h-[46px] px-3 py-2 rounded-2xl bg-white/95 hover:bg-white border border-[#d8d0c3] hover:border-[#14532d] text-[#181615] shadow-lg transition-all items-center gap-2"
          aria-label={`Previous layout: ${prevLayout.name}`}
        >
          <ChevronLeft className="w-5 h-5 text-[#14532d] group-hover:-translate-x-0.5 transition-transform" />
          <div className="hidden md:block text-left pr-1">
            <div className="text-[10px] text-[#7a7066] leading-none">Prev Layout</div>
            <div className="text-xs font-semibold text-[#181615] mt-0.5 whitespace-nowrap">
              {prevLayout.shortLabel}
            </div>
          </div>
        </button>

        {/* Right Arrow Paddle on 3D Stage (Hidden on small mobile screens to keep 3D model unobstructed) */}
        <button
          type="button"
          onClick={onNextLayout}
          className="hidden sm:flex group absolute right-4 top-[42%] -translate-y-1/2 z-10 min-h-[46px] px-3 py-2 rounded-2xl bg-white/95 hover:bg-white border border-[#d8d0c3] hover:border-[#14532d] text-[#181615] shadow-lg transition-all items-center gap-2"
          aria-label={`Next layout: ${nextLayout.name}`}
        >
          <div className="hidden md:block text-right pl-1">
            <div className="text-[10px] text-[#7a7066] leading-none">Next Layout</div>
            <div className="text-xs font-semibold text-[#181615] mt-0.5 whitespace-nowrap">
              {nextLayout.shortLabel}
            </div>
          </div>
          <ChevronRight className="w-5 h-5 text-[#14532d] group-hover:translate-x-0.5 transition-transform" />
        </button>

        {/* ==================================================================== */}
        {/* LIVE 3D STUDIO CUSTOMIZATION DOCK (Wall Span, Board, Stone, Hardware */}
        {/* + Add to Cart Button right inside the 3D Studio!)                    */}
        {/* ==================================================================== */}
        <div className="absolute bottom-2.5 sm:bottom-3.5 left-1/2 -translate-x-1/2 z-20 w-[95vw] sm:w-[94vw] max-w-[900px]">
          <div className="rounded-2xl bg-white/95 border border-[#d5cdc0] shadow-2xl overflow-hidden">
            {/* Top Bar of 3D Studio Dock: 5 Live Tabs + Add to Cart CTA */}
            <div className="flex flex-wrap md:flex-nowrap items-center justify-between gap-1 md:gap-2 px-2 md:px-3 py-1.5 md:py-2 bg-[#f7f4ed] border-b border-[#e4ded3]">
              {/* 6 Customization Tabs — Single-row on tablet & desktop (tap active tab to minimize) */}
              <div className="grid grid-cols-3 sm:grid-cols-6 md:flex items-center gap-1 w-full md:w-auto min-w-0">
                <button
                  type="button"
                  onClick={() => handleSelectDockTab('span')}
                  className={`min-h-[28px] md:min-h-[32px] px-1 md:px-2 lg:px-2.5 py-0.5 rounded-lg text-[10px] md:text-[11px] lg:text-xs font-semibold transition-colors flex items-center justify-center md:justify-start gap-1 whitespace-nowrap shrink-0 ${
                    activeDockTab === 'span' && !dockMinimized
                      ? 'bg-[#181615] text-white'
                      : 'text-[#5c554d] hover:text-[#181615] hover:bg-[#ebe5da]'
                  }`}
                >
                  <SlidersHorizontal className="w-3 h-3 md:w-3.5 md:h-3.5 text-[#14532d] shrink-0" />
                  <span className="lg:hidden">
                    {roomPhotoUrl ? `Fit` : `${wallLengthMeters.toFixed(1)}m`}
                  </span>
                  <span className="hidden lg:inline">
                    {roomPhotoUrl
                      ? `1. Fit & Span (${wallLengthMeters.toFixed(1)}m)`
                      : `1. Span (${wallLengthMeters.toFixed(1)}m)`}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => handleSelectDockTab('layout')}
                  className={`min-h-[28px] md:min-h-[32px] px-1 md:px-2 lg:px-2.5 py-0.5 rounded-lg text-[10px] md:text-[11px] lg:text-xs font-semibold transition-colors flex items-center justify-center md:justify-start gap-1 whitespace-nowrap shrink-0 ${
                    activeDockTab === 'layout' && !dockMinimized
                      ? 'bg-[#181615] text-white'
                      : 'text-[#5c554d] hover:text-[#181615] hover:bg-[#ebe5da]'
                  }`}
                >
                  <LayoutGrid className="w-3 h-3 md:w-3.5 md:h-3.5 text-[#14532d] shrink-0" />
                  <span className="lg:hidden">Layout</span>
                  <span className="hidden lg:inline">2. Layout</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleSelectDockTab('doors')}
                  title={`Active Door Style: ${activeDoorProfile.name}`}
                  className={`min-h-[28px] md:min-h-[32px] px-1 md:px-2 lg:px-2.5 py-0.5 rounded-lg text-[10px] md:text-[11px] lg:text-xs font-semibold transition-colors flex items-center justify-center md:justify-start gap-1 whitespace-nowrap shrink-0 ${
                    activeDockTab === 'doors' && !dockMinimized
                      ? 'bg-[#181615] text-white'
                      : 'text-[#5c554d] hover:text-[#181615] hover:bg-[#ebe5da]'
                  }`}
                >
                  <PanelTop className="w-3 h-3 md:w-3.5 md:h-3.5 text-[#14532d] shrink-0" />
                  <span className="lg:hidden">Doors</span>
                  <span className="hidden lg:inline max-w-[140px] truncate">
                    3. Doors · {activeDoorProfile.name}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => handleSelectDockTab('board')}
                  className={`min-h-[28px] md:min-h-[32px] px-1 md:px-2 lg:px-2.5 py-0.5 rounded-lg text-[10px] md:text-[11px] lg:text-xs font-semibold transition-colors flex items-center justify-center md:justify-start gap-1 whitespace-nowrap shrink-0 ${
                    activeDockTab === 'board' && !dockMinimized
                      ? 'bg-[#181615] text-white'
                      : 'text-[#5c554d] hover:text-[#181615] hover:bg-[#ebe5da]'
                  }`}
                >
                  <span
                    className="w-3 h-3 md:w-3.5 md:h-3.5 rounded-full border border-black/25 shrink-0"
                    style={{
                      background: `linear-gradient(135deg, ${currentCabinetMat.swatchHex} 55%, ${currentCabinetMat.secondaryHex} 100%)`,
                    }}
                  />
                  <span className="lg:hidden">Board</span>
                  <span className="hidden lg:inline">4. Board</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleSelectDockTab('stone')}
                  className={`min-h-[28px] md:min-h-[32px] px-1 md:px-2 lg:px-2.5 py-0.5 rounded-lg text-[10px] md:text-[11px] lg:text-xs font-semibold transition-colors flex items-center justify-center md:justify-start gap-1 whitespace-nowrap shrink-0 ${
                    activeDockTab === 'stone' && !dockMinimized
                      ? 'bg-[#181615] text-white'
                      : 'text-[#5c554d] hover:text-[#181615] hover:bg-[#ebe5da]'
                  }`}
                >
                  {getWorktopSwatchUrl(currentCounterMat.id) ? (
                    <img
                      src={getWorktopSwatchUrl(currentCounterMat.id)!}
                      alt=""
                      className="w-3 h-3 md:w-3.5 md:h-3.5 rounded-full border border-black/25 object-cover shrink-0"
                    />
                  ) : (
                    <span
                      className="w-3 h-3 md:w-3.5 md:h-3.5 rounded-full border border-black/25 shrink-0"
                      style={{
                        background: `linear-gradient(135deg, ${currentCounterMat.swatchHex} 55%, ${currentCounterMat.veinHex} 100%)`,
                      }}
                    />
                  )}
                  <span className="lg:hidden">Worktop</span>
                  <span className="hidden lg:inline">5. Worktop</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleSelectDockTab('hardware')}
                  className={`min-h-[28px] md:min-h-[32px] px-1 md:px-2 lg:px-2.5 py-0.5 rounded-lg text-[10px] md:text-[11px] lg:text-xs font-semibold transition-colors flex items-center justify-center md:justify-start gap-1 whitespace-nowrap shrink-0 ${
                    activeDockTab === 'hardware' && !dockMinimized
                      ? 'bg-[#181615] text-white'
                      : 'text-[#5c554d] hover:text-[#181615] hover:bg-[#ebe5da]'
                  }`}
                >
                  <span
                    className="w-3 h-3 md:w-3.5 md:h-3.5 rounded-full border border-black/25 shrink-0"
                    style={{ backgroundColor: currentHardware.swatchHex }}
                  />
                  <span className="lg:hidden">Handle</span>
                  <span className="hidden lg:inline">6. Handle</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleSelectDockTab('floor')}
                  className={`min-h-[28px] md:min-h-[32px] px-1 md:px-2 lg:px-2.5 py-0.5 rounded-lg text-[10px] md:text-[11px] lg:text-xs font-semibold transition-colors flex items-center justify-center md:justify-start gap-1 whitespace-nowrap shrink-0 ${
                    activeDockTab === 'floor' && !dockMinimized
                      ? 'bg-[#181615] text-white'
                      : 'text-[#5c554d] hover:text-[#181615] hover:bg-[#ebe5da]'
                  }`}
                >
                  <span
                    className="w-3 h-3 md:w-3.5 md:h-3.5 rounded-full border border-black/25 shrink-0"
                    style={{
                      background: (() => {
                        const fl = resolveFlooringOption(flooringId);
                        return fl
                          ? `linear-gradient(135deg, ${fl.baseHex} 55%, ${fl.secondaryHex} 100%)`
                          : 'linear-gradient(135deg, #dcd6cb 55%, #b8b0a2 100%)';
                      })(),
                    }}
                  />
                  <span className="lg:hidden">Floor</span>
                  <span className="hidden lg:inline">7. Floor</span>
                </button>
              </div>

              {/* Right Side: Add to Quote Cart + Collapse Dock Toggle */}
              <div className="flex items-center justify-between md:justify-end gap-1 md:gap-1.5 w-full md:w-auto md:ml-auto shrink-0 pt-1 md:pt-0 border-t border-[#e4ded3]/70 md:border-t-0">
                <button
                  type="button"
                  disabled={activeSelectionUnavailable}
                  onClick={() => onAddToCart(false)}
                  className="min-h-[30px] md:min-h-[32px] px-2 md:px-2.5 py-0.5 rounded-lg bg-[#ebe6dc] hover:bg-[#dfd8ca] disabled:opacity-50 disabled:cursor-not-allowed border border-[#cfc7b8] text-[10px] md:text-[11px] lg:text-xs font-semibold text-[#181615] transition-colors flex items-center justify-center gap-1 whitespace-nowrap shrink-0"
                  title={
                    activeSelectionUnavailable
                      ? 'Select available finishes before adding to cart'
                      : 'Add current 3D configuration to cart and stay in 3D Studio'
                  }
                >
                  <Plus className="w-3 h-3 md:w-3.5 md:h-3.5 text-[#14532d]" />
                  <span>Add Item</span>
                </button>

                <button
                  type="button"
                  onClick={() => setDockMinimized((prev) => !prev)}
                  className="min-h-[30px] md:min-h-[32px] min-w-[30px] md:min-w-[32px] px-1.5 rounded-lg bg-white hover:bg-[#efeae0] border border-[#d6cfc2] text-xs text-[#5c554d] flex items-center justify-center shrink-0"
                  title={dockMinimized ? 'Expand Studio Controls' : 'Minimize Studio Controls'}
                  aria-label="Toggle Studio Customization Dock"
                >
                  {dockMinimized ? (
                    <ChevronUp className="w-4 h-4" />
                  ) : (
                    <ChevronDown className="w-4 h-4" />
                  )}
                </button>
              </div>
            </div>

            {/* Active Customization Tray Body */}
            {!dockMinimized && (
              <div className="px-2.5 py-2 sm:px-3.5 sm:py-2.5 bg-white max-h-[28dvh] sm:max-h-[26dvh] overflow-y-auto">
                <Suspense
                  fallback={
                    <div className="h-14 flex items-center justify-center text-xs text-[#7a7066]">
                      Loading options…
                    </div>
                  }
                >
                {/* TAB 2: INTERACTIVE LAYOUT & PHOTO-TO-3D BLUEPRINT EDITOR */}
                {activeDockTab === 'layout' && (
                  <BlueprintEditorTab
                    blueprint={
                      customBlueprint ||
                      createDefaultBlueprint(
                        layoutId,
                        wallLengthMeters,
                        activeDoorProfile.id
                      )
                    }
                    assetCatalogs={assetCatalogs}
                    isAnalyzingPhoto={isAnalyzingPhoto}
                    scannedPhotoUrls={scannedPhotoUrls}
                    onChangeBlueprint={onChangeBlueprint}
                    onTriggerPhotoScan={() => {
                      appendAngleModeRef.current = false;
                      scanPhotoInputRef.current?.click();
                    }}
                    onTriggerAddAngle={() => {
                      appendAngleModeRef.current = true;
                      scanPhotoInputRef.current?.click();
                    }}
                    onOpenScenarios={onOpenScenarios}
                    onResetToPreset={onResetBlueprint}
                  />
                )}

                {/* TAB 3: DOOR STYLES (58 PROFILES ACROSS SHAKER, MILANO, MODERN, HERITAGE & LINEA) */}
                {activeDockTab === 'doors' && (
                  <DoorStyleSelector
                    selectedDoorProfileId={activeDoorProfile.id}
                    doorProfiles={assetCatalogs?.doorProfiles}
                    activeSwatchHex={currentCabinetMat.swatchHex}
                    variant="dock"
                    lockDoorStyleOnScenario={lockDoorStyleOnScenario}
                    onToggleLockDoorStyleOnScenario={onToggleLockDoorStyleOnScenario}
                    onSelectDoorProfile={(nextDoorId) =>
                      onSelectDoorProfile?.(nextDoorId)
                    }
                  />
                )}

                {/* TAB 1: VISUAL FIT (WHEN PHOTO LOADED) + CONFIRM REAL WALL LENGTH */}
                {activeDockTab === 'span' && (
                  <div
                    className={
                      roomPhotoUrl
                        ? 'grid grid-cols-1 sm:grid-cols-2 gap-2.5 sm:gap-5 items-start max-h-[40dvh] sm:max-h-none overflow-y-auto'
                        : 'flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-4'
                    }
                  >
                    {/* Visual Fit to Photo Controls (Only shown when a room photo is loaded) */}
                    {roomPhotoUrl && (
                      <div className="rounded-xl bg-[#f7f4ed] border border-[#e2dbd0] p-2 sm:p-3 space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[11px] sm:text-xs font-semibold text-[#181615] flex items-center gap-1.5">
                            <Move className="w-3.5 h-3.5 text-[#14532d]" />
                            <span>Fit to Wall</span>
                            <span className="text-[10px] font-normal text-[#6e665e] hidden md:inline">
                              (Drag photo to move X/Y)
                            </span>
                          </span>
                          <button
                            type="button"
                            onClick={onResetPhotoFit}
                            disabled={!hasFitEdits}
                            className="text-[10px] sm:text-[11px] font-semibold text-[#14532d] disabled:text-[#a69e92] hover:underline"
                          >
                            Reset Fit
                          </button>
                        </div>

                        <div className="grid grid-cols-2 gap-2.5 sm:gap-3">
                          {/* Scale / Fit Slider */}
                          <div className="space-y-1">
                            <div className="flex items-center justify-between text-[10px] sm:text-[11px]">
                              <span className="font-medium text-[#4a453f]">Scale / Fit</span>
                              <span className="font-mono-tabular font-bold text-[#14532d]">
                                {Math.round(photoFit.scale * 100)}%
                              </span>
                            </div>
                            <input
                              type="range"
                              min={0.45}
                              max={1.65}
                              step={0.02}
                              value={photoFit.scale}
                              onChange={(e) =>
                                onChangePhotoFit?.({
                                  ...photoFit,
                                  scale: parseFloat(e.target.value),
                                })
                              }
                              className="w-full touch-slider"
                              aria-label="Scale Cabinets to Photo Wall"
                            />
                          </div>

                          {/* Perspective / Yaw Tilt Slider (-25° to +25°) */}
                          <div className="space-y-1">
                            <div className="flex items-center justify-between text-[10px] sm:text-[11px]">
                              <span className="font-medium text-[#4a453f]">Yaw Tilt</span>
                              <span className="font-mono-tabular font-bold text-[#14532d]">
                                {photoFit.yawDeg > 0
                                  ? `+${photoFit.yawDeg}°`
                                  : `${photoFit.yawDeg}°`}
                              </span>
                            </div>
                            <input
                              type="range"
                              min={-25}
                              max={25}
                              step={1}
                              value={photoFit.yawDeg}
                              onChange={(e) =>
                                onChangePhotoFit?.({
                                  ...photoFit,
                                  yawDeg: parseInt(e.target.value, 10),
                                })
                              }
                              className="w-full touch-slider"
                              aria-label="Perspective Yaw Tilt Match"
                            />
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Confirm Real Wall Length (2.0m - 6.0m) + Quick Room-Size Tags */}
                    <div className="flex-1 space-y-1 sm:space-y-1.5 w-full">
                      <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5 text-[10px] sm:text-xs">
                        <div className="flex items-center gap-1.5 min-w-0">
                          <span className="font-semibold text-[#181615] truncate">
                            {roomPhotoUrl
                              ? 'Confirm Wall Span'
                              : 'Wall Span'}
                            <span className="hidden md:inline"> (2.0m – 6.0m)</span>
                          </span>
                          <span className="px-1.5 py-0.5 rounded-md bg-[#ebe6dc] border border-[#d6cfc2] text-[9px] sm:text-[10px] font-semibold text-[#14532d] shrink-0">
                            {roomSizeTag}
                          </span>
                        </div>
                        <span className="font-mono-tabular font-bold text-[#14532d] shrink-0">
                          <span className="md:hidden">
                            {wallLengthMeters.toFixed(1)}m · {quote.moduleCount} bays
                          </span>
                          <span className="hidden md:inline">
                            {wallLengthMeters.toFixed(1)}m · {quote.moduleCount}×600mm Bays · ~{quote.boardCountSheets} PG Bison Sheets
                          </span>
                        </span>
                      </div>

                      <div className="flex items-center gap-1.5 sm:gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            onChangeWallLength(
                              Math.max(2.0, Number((wallLengthMeters - 0.2).toFixed(1)))
                            )
                          }
                          className="min-h-[26px] sm:min-h-[30px] px-2 sm:px-2.5 rounded-lg bg-[#f4f1ea] hover:bg-[#e8e2d6] border border-[#d6cfc2] text-[10px] sm:text-xs font-mono-tabular font-semibold text-[#181615] shrink-0"
                        >
                          -0.2m
                        </button>

                        <input
                          type="range"
                          min={2.0}
                          max={6.0}
                          step={0.2}
                          value={wallLengthMeters}
                          onChange={(e) =>
                            onChangeWallLength(parseFloat(e.target.value))
                          }
                          className="w-full touch-slider"
                          aria-label="Confirm Real Wall Length Slider"
                        />

                        <button
                          type="button"
                          onClick={() =>
                            onChangeWallLength(
                              Math.min(6.0, Number((wallLengthMeters + 0.2).toFixed(1)))
                            )
                          }
                          className="min-h-[26px] sm:min-h-[30px] px-2 sm:px-2.5 rounded-lg bg-[#f4f1ea] hover:bg-[#e8e2d6] border border-[#d6cfc2] text-[10px] sm:text-xs font-mono-tabular font-semibold text-[#181615] shrink-0"
                        >
                          +0.2m
                        </button>
                      </div>

                      {/* Quick Room-Size Presets */}
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 pt-0.5">
                        <div className="grid grid-cols-4 gap-1 sm:gap-1.5 w-full sm:w-auto">
                          {(
                            [
                              { len: 2.4, tag: 'Compact' },
                              { len: 3.6, tag: 'Standard' },
                              { len: 4.8, tag: 'Generous' },
                              { len: 6.0, tag: 'Grand' },
                            ] as const
                          ).map((preset) => {
                            const isCurrent =
                              Math.abs(wallLengthMeters - preset.len) < 0.05;
                            return (
                              <button
                                key={preset.len}
                                type="button"
                                onClick={() => onChangeWallLength(preset.len)}
                                className={`min-h-[26px] sm:min-h-[28px] px-1.5 sm:px-2.5 py-0.5 rounded-lg transition-colors flex items-center justify-center gap-1 leading-tight ${
                                  isCurrent
                                    ? 'bg-[#14532d] text-white font-semibold'
                                    : 'bg-[#f4f1ea] text-[#5c554d] hover:text-[#181615] border border-[#dcd5c7]'
                                }`}
                              >
                                <span className="text-[10px] sm:text-[11px] font-mono-tabular">
                                  {preset.len.toFixed(1)}m
                                </span>
                                <span
                                  className={`hidden md:inline text-[9px] ${
                                    isCurrent ? 'text-emerald-100' : 'text-[#7a7066]'
                                  }`}
                                >
                                  {preset.tag}
                                </span>
                              </button>
                            );
                          })}
                        </div>

                        <p className="hidden lg:block text-[10px] text-[#6e665e] leading-snug">
                          Quote updates live with wall span & layout.
                        </p>
                      </div>
                    </div>
                  </div>
                )}

                {/* TAB 2: DOOR COLORS (50 RESEARCHED FINISHES — SWATCH + NAME ONLY) */}
                {activeDockTab === 'board' && (
                  <DoorColorSelector
                    boards={liveBoards}
                    selectedCabinetMaterialId={cabinetMaterialId}
                    onSelectCabinetMaterial={onSelectCabinetMaterial}
                    onNotify={onNotify}
                  />
                )}

                {/* TAB 5: SEARCHABLE WORKTOP FINISHES (81 RESEARCHED WORKTOPS) */}
                {activeDockTab === 'stone' && (
                  <WorktopSelector
                    stones={liveStones}
                    selectedCounterMaterialId={counterMaterialId}
                    onSelectCounterMaterial={onSelectCounterMaterial}
                    onNotify={onNotify}
                  />
                )}

                {/* TAB 4: HANDLES (COMPACT SILHOUETTE PREVIEW + NAME + FILTER & SEARCH) */}
                {activeDockTab === 'hardware' && (
                  <HandleSelector
                    hardwareList={liveHardware}
                    selectedHardwareFinishId={hardwareFinishId}
                    onSelectHardwareFinish={onSelectHardwareFinish}
                    showHandles={showHandles}
                    onToggleHandles={onToggleHandles}
                    onNotify={onNotify}
                  />
                )}

                {/* TAB 7: FLOORING (48 RESEARCHED BLOCK & HERRINGBONE DECORS) */}
                {activeDockTab === 'floor' && (
                  <FlooringSelector
                    selectedFlooringId={flooringId || ''}
                    onSelectFlooring={(nextFloorId) =>
                      onSelectFlooring?.(nextFloorId)
                    }
                  />
                )}
                </Suspense>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
};
