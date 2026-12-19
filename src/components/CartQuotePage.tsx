import React from 'react';
import {
  AlertTriangle,
  Box,
  Camera,
  Check,
  Copy,
  FileText,
  Lock,
  MessageSquare,
  Minus,
  Pencil,
  Plus,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Trash2,
} from 'lucide-react';
import {
  CABINET_MATERIALS,
  COUNTER_MATERIALS,
  CabinetMaterialId,
  CabinetMaterialOption,
  CounterMaterialId,
  CounterMaterialOption,
  HARDWARE_FINISHES,
  HardwareFinishId,
  HardwareFinishOption,
  KENYAN_ESTATES,
  LAYOUT_OPTIONS,
  LayoutId,
  QuoteBreakdown,
  QuoteCartItem,
  WhiteLabelConfig,
  calculateQuoteBreakdown,
  formatKES,
} from '../data/catalog';
import {
  RoomBlueprint,
  resizeBlueprintMainWall,
} from '../data/blueprint';
import {
  DOOR_FAMILY_LABELS,
  DOOR_PROFILES_CATALOG,
  DoorFamily,
  DoorProfileOption,
  resolveDoorProfileSpec,
} from '../data/doorProfiles';
import {
  WorktopCollection,
  getWorktopSwatchUrl,
  resolveWorktopVisualSpec,
} from '../data/worktops';

interface CartQuotePageProps {
  cartItems: QuoteCartItem[];
  boards: CabinetMaterialOption[];
  stones: CounterMaterialOption[];
  hardwareList: HardwareFinishOption[];
  doorProfiles?: DoorProfileOption[];
  aggregatedQuote: QuoteBreakdown;
  whiteLabel: WhiteLabelConfig;
  leadUnlocked: boolean;
  clientName: string;
  onChangeClientName: (val: string) => void;
  clientWhatsapp: string;
  onChangeClientWhatsapp: (val: string) => void;
  clientEstate: string;
  onChangeClientEstate: (val: string) => void;
  formError: string;
  onFillDemoLead: () => void;
  onSubmitUnlock: (e: React.FormEvent) => void;
  onReturnTo3DStudio: () => void;
  onOpenStudioConsole: () => void;
  onEditCartItemIn3D: (item: QuoteCartItem) => void;
  onUpdateCartItemQty: (id: string, delta: number) => void;
  onUpdateCartItemSpec: (
    id: string,
    patch: Partial<
      Pick<
        QuoteCartItem,
        | 'wallLengthMeters'
        | 'cabinetMaterialId'
        | 'counterMaterialId'
        | 'hardwareFinishId'
        | 'doorProfileId'
        | 'blueprint'
      >
    >
  ) => void;
  onRemoveCartItem: (id: string) => void;
  whatsappDeepLink: string;
  onCopySpecSummary: () => void;
  onCaptureSnapshot: () => void;
  onDownloadDossierFile?: () => void;
}

function BlueprintPreviewSVG({
  layoutId,
  wallLengthMeters,
  blueprint,
}: {
  layoutId: LayoutId;
  wallLengthMeters: number;
  blueprint?: RoomBlueprint | null;
}) {
  const strokeColor = '#14532d';
  const fillColor = 'rgba(20, 83, 45, 0.12)';
  const gridColor = 'rgba(122, 112, 102, 0.16)';
  const shape = blueprint?.shape || layoutId;
  const isLeftL = shape === 'l-shape' && blueprint?.returnSide === 'left';

  return (
    <div className="w-full sm:w-48 h-28 sm:h-36 rounded-xl sm:rounded-2xl bg-[#f4f1ea] border border-[#dcd5c7] flex items-center justify-center p-2.5 sm:p-3 shrink-0">
      <svg
        viewBox="0 0 240 130"
        className="w-full h-full"
        aria-label={`${shape} floorplan blueprint`}
      >
        <line x1="20" y1="20" x2="220" y2="20" stroke={gridColor} strokeWidth="1" />
        <line x1="20" y1="65" x2="220" y2="65" stroke={gridColor} strokeWidth="1" />
        <line x1="20" y1="110" x2="220" y2="110" stroke={gridColor} strokeWidth="1" />
        <line x1="40" y1="10" x2="40" y2="120" stroke={gridColor} strokeWidth="1" />
        <line x1="120" y1="10" x2="120" y2="120" stroke={gridColor} strokeWidth="1" />
        <line x1="200" y1="10" x2="200" y2="120" stroke={gridColor} strokeWidth="1" />

        {shape === 'straight' && (
          <>
            <rect
              x="34"
              y="24"
              width="172"
              height="28"
              rx="3"
              fill={fillColor}
              stroke={strokeColor}
              strokeWidth="2.4"
            />
            <circle cx="130" cy="38" r="5" fill="none" stroke={strokeColor} strokeWidth="1.6" />
          </>
        )}

        {shape === 'l-shape' && !isLeftL && (
          <>
            <path
              d="M40 24 H196 V106 H162 V52 H40 Z"
              fill={fillColor}
              stroke={strokeColor}
              strokeWidth="2.4"
              strokeLinejoin="round"
            />
            <circle cx="179" cy="78" r="5" fill="none" stroke={strokeColor} strokeWidth="1.6" />
            <rect x="92" y="29" width="26" height="18" rx="2" fill="none" stroke={strokeColor} strokeWidth="1.6" />
          </>
        )}

        {shape === 'l-shape' && isLeftL && (
          <>
            <path
              d="M40 24 H196 V52 H74 V106 H40 Z"
              fill={fillColor}
              stroke={strokeColor}
              strokeWidth="2.4"
              strokeLinejoin="round"
            />
            <circle cx="57" cy="78" r="5" fill="none" stroke={strokeColor} strokeWidth="1.6" />
            <rect x="116" y="29" width="26" height="18" rx="2" fill="none" stroke={strokeColor} strokeWidth="1.6" />
          </>
        )}

        {shape === 'u-shape' && (
          <>
            <path
              d="M36 22 H204 V106 H172 V50 H68 V106 H36 Z"
              fill={fillColor}
              stroke={strokeColor}
              strokeWidth="2.4"
              strokeLinejoin="round"
            />
            <circle cx="188" cy="76" r="5" fill="none" stroke={strokeColor} strokeWidth="1.6" />
          </>
        )}

        {(shape === 'island' || (blueprint?.hasIsland && shape !== 'wardrobe')) && (
          <>
            {shape === 'island' && (
              <rect
                x="34"
                y="22"
                width="172"
                height="26"
                rx="3"
                fill={fillColor}
                stroke={strokeColor}
                strokeWidth="2.4"
              />
            )}
            <rect
              x="64"
              y="72"
              width="112"
              height="26"
              rx="3"
              fill={fillColor}
              stroke={strokeColor}
              strokeWidth="2.4"
            />
            <circle cx="88" cy="108" r="4" fill={strokeColor} />
            <circle cx="120" cy="108" r="4" fill={strokeColor} />
            <circle cx="152" cy="108" r="4" fill={strokeColor} />
          </>
        )}

        {shape === 'wardrobe' && (
          <>
            <rect
              x="34"
              y="22"
              width="172"
              height="26"
              rx="3"
              fill={fillColor}
              stroke={strokeColor}
              strokeWidth="2.4"
            />
            <line x1="76" y1="22" x2="76" y2="48" stroke={strokeColor} strokeWidth="1.5" />
            <line x1="120" y1="22" x2="120" y2="48" stroke={strokeColor} strokeWidth="1.5" />
            <line x1="164" y1="22" x2="164" y2="48" stroke={strokeColor} strokeWidth="1.5" />
            {(!blueprint || blueprint.hasIsland) && (
              <rect
                x="80"
                y="70"
                width="80"
                height="26"
                rx="3"
                fill={fillColor}
                stroke={strokeColor}
                strokeWidth="1.8"
              />
            )}
          </>
        )}

        <text
          x="120"
          y="15"
          fill="#4a453f"
          fontSize="10"
          textAnchor="middle"
          fontFamily="monospace"
        >
          {wallLengthMeters.toFixed(1)}m Primary Wall
        </text>
      </svg>
    </div>
  );
}

export const CartQuotePage: React.FC<CartQuotePageProps> = ({
  cartItems,
  boards,
  stones,
  hardwareList,
  doorProfiles,
  aggregatedQuote,
  whiteLabel,
  leadUnlocked,
  clientName,
  onChangeClientName,
  clientWhatsapp,
  onChangeClientWhatsapp,
  clientEstate,
  onChangeClientEstate,
  formError,
  onFillDemoLead,
  onSubmitUnlock,
  onReturnTo3DStudio,
  onOpenStudioConsole,
  onEditCartItemIn3D,
  onUpdateCartItemQty,
  onUpdateCartItemSpec,
  onRemoveCartItem,
  whatsappDeepLink,
  onCopySpecSummary,
  onCaptureSnapshot,
  onDownloadDossierFile,
}) => {
  const liveBoards = boards.length > 0 ? boards : CABINET_MATERIALS;
  const liveStones = stones.length > 0 ? stones : COUNTER_MATERIALS;
  const liveHardware =
    hardwareList.length > 0 ? hardwareList : HARDWARE_FINISHES;

  return (
    <div className="min-h-screen w-full bg-[#f4f1ea] text-[#181615] py-3.5 sm:py-6 px-2.5 sm:px-6 pb-12 sm:pb-16 overflow-y-auto">
      <div className="max-w-6xl mx-auto space-y-4 sm:space-y-6">
        {/* Top Page Bar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4 p-3.5 sm:p-5 rounded-2xl sm:rounded-3xl bg-white border border-[#d6cfc2] shadow-2xs">
          <div className="min-w-0">
            <div className="text-[11px] sm:text-xs font-medium text-[#9a6b32] truncate">
              {whiteLabel.studioName} · {whiteLabel.cityTag}
            </div>
            <h1 className="font-display text-base sm:text-2xl font-semibold text-[#181615] tracking-tight mt-0.5 leading-snug">
              Project Quote Cart & KES Budget Dossier
            </h1>
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto">
            <button
              type="button"
              onClick={onOpenStudioConsole}
              className="min-h-[36px] sm:min-h-[42px] px-3 sm:px-3.5 py-1.5 sm:py-2 rounded-xl sm:rounded-2xl bg-[#f4f1ea] hover:bg-[#e8e2d6] border border-[#d6cfc2] text-[11px] sm:text-xs font-semibold text-[#181615] transition-colors whitespace-nowrap shrink-0"
            >
              Admin Console
            </button>

            <button
              type="button"
              onClick={onReturnTo3DStudio}
              className="flex-1 sm:flex-initial min-h-[36px] sm:min-h-[42px] px-3.5 sm:px-4 py-1.5 sm:py-2 rounded-xl sm:rounded-2xl bg-[#14532d] hover:bg-[#166534] text-[11px] sm:text-xs font-semibold text-white transition-colors flex items-center justify-center gap-1.5 sm:gap-2 whitespace-nowrap shrink-0 shadow-sm"
            >
              <Box className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              <span>Back to 3D Studio</span>
            </button>
          </div>
        </div>

        {/* Main 12-Column Grid: Left 7 Cols = Added Layouts & Blueprints | Right 5 Cols = Quote Unlock & KES BOQ */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-6 items-start">
          {/* ============================================================== */}
          {/* LEFT 7 COLUMNS: CART LAYOUTS & ARCHITECTURAL BLUEPRINTS        */}
          {/* ============================================================== */}
          <div className="lg:col-span-7 space-y-3 sm:space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-0.5 px-1">
              <div className="flex items-center gap-1.5 sm:gap-2">
                <ShoppingBag className="w-4 h-4 text-[#14532d] shrink-0" />
                <h2 className="font-display text-base sm:text-lg font-semibold text-[#181615]">
                  Configured 3D Layouts in Cart ({cartItems.length})
                </h2>
              </div>
              <span className="text-[11px] sm:text-xs font-mono-tabular text-[#6b645c]">
                {aggregatedQuote.moduleCount} Total Modules · ~{aggregatedQuote.boardCountSheets} PG Bison Boards
              </span>
            </div>

            {cartItems.map((item, index) => {
              const layout =
                LAYOUT_OPTIONS.find((l) => l.id === item.layoutId) ||
                LAYOUT_OPTIONS[0];
              const cabMat =
                liveBoards.find((c) => c.id === item.cabinetMaterialId) ||
                liveBoards[0];
              const stoneMat =
                liveStones.find((c) => c.id === item.counterMaterialId) ||
                liveStones[0];
              const hwMat =
                liveHardware.find((h) => h.id === item.hardwareFinishId) ||
                liveHardware[0];
              const itemQuote = calculateQuoteBreakdown(
                item.layoutId,
                item.wallLengthMeters,
                item.cabinetMaterialId,
                item.counterMaterialId,
                item.hardwareFinishId,
                whiteLabel,
                { boards: liveBoards, stones: liveStones, hardware: liveHardware },
                item.blueprint
              );
              const unavailableParts: string[] = [];
              if (!cabMat.isAvailable) unavailableParts.push(cabMat.name);
              if (!stoneMat.isAvailable) unavailableParts.push(stoneMat.name);
              if (!hwMat.isAvailable) unavailableParts.push(hwMat.name);

              return (
                <div
                  key={item.id}
                  className="p-3.5 sm:p-5 rounded-2xl sm:rounded-3xl bg-white border border-[#d6cfc2] shadow-2xs space-y-3 sm:space-y-4"
                >
                  <div className="flex flex-col sm:flex-row gap-3 sm:gap-4">
                    {/* Left: Architectural Floor-Plan Blueprint SVG */}
                    <BlueprintPreviewSVG
                      layoutId={item.layoutId}
                      wallLengthMeters={item.wallLengthMeters}
                      blueprint={item.blueprint}
                    />

                    {/* Right: Layout & Swatch Specifications */}
                    <div className="flex-1 flex flex-col justify-between space-y-2.5 sm:space-y-3 min-w-0">
                      <div>
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <span className="text-[10px] sm:text-[11px] font-mono-tabular text-[#9a6b32] font-semibold">
                              ITEM 0{index + 1} ·{' '}
                              {(item.blueprint?.category || layout.category).toUpperCase()}
                              {item.blueprint?.source === 'photo-ai' ? ' · PHOTO SCAN' : ''}
                            </span>
                            <h3 className="font-display text-base sm:text-lg font-semibold text-[#181615] leading-snug truncate">
                              {item.blueprint?.title || layout.name}
                            </h3>
                          </div>

                          {/* Item Price Badge (Locked vs Unlocked) */}
                          <div className="text-right shrink-0">
                            <div className="text-[9px] sm:text-[10px] text-[#7a7066]">
                              Unit Ballpark
                            </div>
                            <div className="text-[11px] sm:text-sm font-mono-tabular font-bold text-[#14532d]">
                              {leadUnlocked
                                ? `${formatKES(itemQuote.minKES * item.quantity)} – ${formatKES(
                                    itemQuote.maxKES * item.quantity
                                  )}`
                                : 'KES •••,000 (Locked)'}
                            </div>
                          </div>
                        </div>

                        {/* Dimension & Material Specification List */}
                        <div className="mt-2 sm:mt-2.5 space-y-2 text-[11px] sm:text-xs text-[#4f4943]">
                          <div className="flex flex-wrap items-center justify-between gap-1.5 sm:gap-2">
                            <div>
                              <span className="text-[#7a7066]">Wall Span:</span>{' '}
                              <span className="font-mono-tabular font-semibold text-[#181615]">
                                {item.wallLengthMeters.toFixed(1)}m
                              </span>
                              <span className="mx-1">·</span>
                              <span className="font-mono-tabular">
                                {itemQuote.moduleCount} Bays (~{itemQuote.boardCountSheets} Boards)
                              </span>
                            </div>

                            {/* Quick In-Cart Wall Span Tweaker */}
                            <div className="inline-flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => {
                                  const nextLen = Math.max(
                                    2.0,
                                    Number((item.wallLengthMeters - 0.2).toFixed(1))
                                  );
                                  onUpdateCartItemSpec(item.id, {
                                    wallLengthMeters: nextLen,
                                    ...(item.blueprint
                                      ? {
                                          blueprint: resizeBlueprintMainWall(
                                            item.blueprint,
                                            nextLen
                                          ),
                                        }
                                      : {}),
                                  });
                                }}
                                className="px-2 py-0.5 rounded-lg bg-[#f4f1ea] hover:bg-[#e8e2d6] border border-[#d6cfc2] font-mono-tabular text-[10px] sm:text-[11px] font-semibold text-[#181615]"
                              >
                                -0.2m
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  const nextLen = Math.min(
                                    6.0,
                                    Number((item.wallLengthMeters + 0.2).toFixed(1))
                                  );
                                  onUpdateCartItemSpec(item.id, {
                                    wallLengthMeters: nextLen,
                                    ...(item.blueprint
                                      ? {
                                          blueprint: resizeBlueprintMainWall(
                                            item.blueprint,
                                            nextLen
                                          ),
                                        }
                                      : {}),
                                  });
                                }}
                                className="px-2 py-0.5 rounded-lg bg-[#f4f1ea] hover:bg-[#e8e2d6] border border-[#d6cfc2] font-mono-tabular text-[10px] sm:text-[11px] font-semibold text-[#181615]"
                              >
                                +0.2m
                              </button>
                            </div>
                          </div>

                          {/* Saved Color Names & Swatch Specification Badges */}
                          <div className="p-2 sm:p-2.5 rounded-xl sm:rounded-2xl bg-[#f7f4ed] border border-[#e3ddd1] space-y-1.5">
                            <div className="text-[9px] sm:text-[10px] font-mono-tabular uppercase tracking-wider text-[#7a7066] font-semibold">
                              Saved Color & Material Specification
                            </div>
                            <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                              <span
                                className={`inline-flex items-center gap-1.5 px-2 sm:px-2.5 py-0.5 sm:py-1 rounded-lg sm:rounded-xl border text-[11px] sm:text-xs font-semibold ${
                                  cabMat.isAvailable
                                    ? 'bg-white border-[#dcd5c7] text-[#181615]'
                                    : 'bg-amber-50 border-amber-300 text-amber-900'
                                }`}
                              >
                                <span
                                  className={`w-3 h-3 sm:w-3.5 sm:h-3.5 rounded-full border border-black/25 shrink-0 ${
                                    !cabMat.isAvailable ? 'opacity-50 grayscale' : ''
                                  }`}
                                  style={{
                                    background: `linear-gradient(135deg, ${cabMat.swatchHex} 55%, ${cabMat.secondaryHex} 100%)`,
                                  }}
                                />
                                <span>
                                  Board: {cabMat.name} ({cabMat.brandCode})
                                  {!cabMat.isAvailable ? ' · Out of Stock' : ''}
                                </span>
                              </span>

                              <span
                                className={`inline-flex items-center gap-1.5 px-2 sm:px-2.5 py-0.5 sm:py-1 rounded-lg sm:rounded-xl border text-[11px] sm:text-xs font-semibold ${
                                  stoneMat.isAvailable
                                    ? 'bg-white border-[#dcd5c7] text-[#181615]'
                                    : 'bg-amber-50 border-amber-300 text-amber-900'
                                }`}
                              >
                                {getWorktopSwatchUrl(stoneMat.id) ? (
                                  <img
                                    src={getWorktopSwatchUrl(stoneMat.id)!}
                                    alt={stoneMat.name}
                                    className={`w-3 h-3 sm:w-3.5 sm:h-3.5 rounded-full border border-black/25 object-cover shrink-0 ${
                                      !stoneMat.isAvailable ? 'opacity-50 grayscale' : ''
                                    }`}
                                  />
                                ) : (
                                  <span
                                    className={`w-3 h-3 sm:w-3.5 sm:h-3.5 rounded-full border border-black/25 shrink-0 ${
                                      !stoneMat.isAvailable ? 'opacity-50 grayscale' : ''
                                    }`}
                                    style={{
                                      background: `linear-gradient(135deg, ${stoneMat.swatchHex} 55%, ${stoneMat.veinHex} 100%)`,
                                    }}
                                  />
                                )}
                                <span>
                                  Stone: {stoneMat.name}
                                  {!stoneMat.isAvailable ? ' · Out of Stock' : ''}
                                </span>
                              </span>

                              <span
                                className={`inline-flex items-center gap-1.5 px-2 sm:px-2.5 py-0.5 sm:py-1 rounded-lg sm:rounded-xl border text-[11px] sm:text-xs font-semibold ${
                                  hwMat.isAvailable
                                    ? 'bg-white border-[#dcd5c7] text-[#181615]'
                                    : 'bg-amber-50 border-amber-300 text-amber-900'
                                }`}
                              >
                                <span
                                  className={`w-3 h-3 sm:w-3.5 sm:h-3.5 rounded-full border border-black/25 shrink-0 ${
                                    !hwMat.isAvailable ? 'opacity-50 grayscale' : ''
                                  }`}
                                  style={{ backgroundColor: hwMat.swatchHex }}
                                />
                                <span>
                                  Hardware: {hwMat.name}
                                  {!hwMat.isAvailable ? ' · Out of Stock' : ''}
                                </span>
                              </span>

                              <span className="inline-flex items-center gap-1.5 px-2 sm:px-2.5 py-0.5 sm:py-1 rounded-lg sm:rounded-xl border border-[#dcd5c7] bg-white text-[#181615] text-[11px] sm:text-xs font-semibold">
                                <span>
                                  Door Style:{' '}
                                  {
                                    resolveDoorProfileSpec(
                                      item.blueprint?.doorProfile ?? item.doorProfileId,
                                      doorProfiles || DOOR_PROFILES_CATALOG
                                    ).name
                                  }
                                </span>
                              </span>
                            </div>
                          </div>

                          {unavailableParts.length > 0 && (
                            <div className="p-2 rounded-xl bg-amber-50 border border-amber-300 text-[11px] text-amber-900 flex items-start gap-1.5">
                              <AlertTriangle className="w-3.5 h-3.5 text-amber-700 shrink-0 mt-0.5" />
                              <span>
                                Currently Out of Stock: {unavailableParts.join(', ')}. Switch to an available finish below.
                              </span>
                            </div>
                          )}

                          {/* Quick In-Cart Finish Selector */}
                          <div className="grid grid-cols-1 sm:grid-cols-3 gap-1.5 sm:gap-2 pt-0.5 sm:pt-1">
                            <div>
                              <label className="block text-[10px] text-[#7a7066] mb-0.5">
                                Board Color ({cabMat.brandCode})
                              </label>
                              <select
                                value={item.cabinetMaterialId}
                                onChange={(e) =>
                                  onUpdateCartItemSpec(item.id, {
                                    cabinetMaterialId: e.target
                                      .value as CabinetMaterialId,
                                  })
                                }
                                className="w-full h-8 px-2 rounded-lg sm:rounded-xl bg-[#faf8f4] border border-[#d6cfc2] text-[11px] sm:text-xs font-medium text-[#181615] focus:outline-none focus:border-[#14532d]"
                              >
                                {liveBoards.map((m) => (
                                  <option
                                    key={m.id}
                                    value={m.id}
                                    disabled={!m.isAvailable}
                                  >
                                    {m.isAvailable
                                      ? m.name
                                      : `${m.name} (Out of Stock)`}
                                  </option>
                                ))}
                              </select>
                            </div>

                            <div>
                              <label className="block text-[10px] text-[#7a7066] mb-0.5">
                                Worktop Finish ({liveStones.length} Options)
                              </label>
                              <select
                                value={item.counterMaterialId}
                                onChange={(e) =>
                                  onUpdateCartItemSpec(item.id, {
                                    counterMaterialId: e.target
                                      .value as CounterMaterialId,
                                  })
                                }
                                className="w-full h-8 px-2 rounded-lg sm:rounded-xl bg-[#faf8f4] border border-[#d6cfc2] text-[11px] sm:text-xs font-medium text-[#181615] focus:outline-none focus:border-[#14532d]"
                              >
                                {(
                                  [
                                    'Quartz & Sparkle',
                                    'Marble & Onyx',
                                    'Concrete & Slate',
                                    'Wood & Block',
                                    'Solid & Porcelain',
                                  ] as WorktopCollection[]
                                ).map((col) => {
                                  const groupItems = liveStones.filter(
                                    (s) => resolveWorktopVisualSpec(s).collection === col
                                  );
                                  if (groupItems.length === 0) return null;
                                  return (
                                    <optgroup key={col} label={col}>
                                      {groupItems.map((s) => (
                                        <option
                                          key={s.id}
                                          value={s.id}
                                          disabled={!s.isAvailable}
                                        >
                                          {s.isAvailable
                                            ? s.name
                                            : `${s.name} (Out of Stock)`}
                                        </option>
                                      ))}
                                    </optgroup>
                                  );
                                })}
                              </select>
                            </div>

                            <div>
                              <label className="block text-[10px] text-[#7a7066] mb-0.5">
                                Hardware Color
                              </label>
                              <select
                                value={item.hardwareFinishId}
                                onChange={(e) =>
                                  onUpdateCartItemSpec(item.id, {
                                    hardwareFinishId: e.target
                                      .value as HardwareFinishId,
                                  })
                                }
                                className="w-full h-8 px-2 rounded-lg sm:rounded-xl bg-[#faf8f4] border border-[#d6cfc2] text-[11px] sm:text-xs font-medium text-[#181615] focus:outline-none focus:border-[#14532d]"
                              >
                                {liveHardware.map((h) => (
                                  <option
                                    key={h.id}
                                    value={h.id}
                                    disabled={!h.isAvailable}
                                  >
                                    {h.isAvailable
                                      ? h.name
                                      : `${h.name} (Out of Stock)`}
                                  </option>
                                ))}
                              </select>
                            </div>

                            <div className="sm:col-span-3">
                              <label className="block text-[10px] text-[#7a7066] mb-0.5">
                                Door Front Style (58 Profiles)
                              </label>
                              <select
                                value={
                                  resolveDoorProfileSpec(
                                    item.blueprint?.doorProfile ?? item.doorProfileId,
                                    doorProfiles || DOOR_PROFILES_CATALOG
                                  ).id
                                }
                                onChange={(e) => {
                                  const nextDoor = e.target.value;
                                  onUpdateCartItemSpec(item.id, {
                                    doorProfileId: nextDoor,
                                    ...(item.blueprint
                                      ? {
                                          blueprint: {
                                            ...item.blueprint,
                                            doorProfile: nextDoor,
                                          },
                                        }
                                      : {}),
                                  });
                                }}
                                className="w-full h-8 px-2 rounded-lg sm:rounded-xl bg-[#faf8f4] border border-[#d6cfc2] text-[11px] sm:text-xs font-medium text-[#181615] focus:outline-none focus:border-[#14532d]"
                              >
                                {(
                                  ['Shaker', 'Milano', 'Modern', 'Heritage', 'Linea'] as DoorFamily[]
                                ).map((fam) => {
                                  const itemsInFam = (
                                    doorProfiles || DOOR_PROFILES_CATALOG
                                  ).filter((d) => d.family === fam);
                                  if (itemsInFam.length === 0) return null;
                                  return (
                                    <optgroup key={fam} label={DOOR_FAMILY_LABELS[fam]}>
                                      {itemsInFam.map((dp) => (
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
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Card Footer: Quantity Stepper, Edit in 3D Studio, Remove */}
                  <div className="pt-2.5 sm:pt-3 border-t border-[#ebe6dc] flex flex-wrap items-center justify-between gap-2 sm:gap-3">
                    <div className="flex items-center gap-1.5 sm:gap-2">
                      <span className="text-[11px] sm:text-xs text-[#6b645c]">Qty:</span>
                      <div className="inline-flex items-center rounded-xl bg-[#f4f1ea] border border-[#d6cfc2] p-0.5">
                        <button
                          type="button"
                          onClick={() => onUpdateCartItemQty(item.id, -1)}
                          className="min-h-[28px] min-w-[28px] sm:min-h-[30px] sm:min-w-[30px] flex items-center justify-center rounded-lg hover:bg-white text-[#181615] transition-colors"
                          aria-label="Decrease quantity"
                        >
                          <Minus className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
                        </button>
                        <span className="px-2.5 sm:px-3 text-xs font-mono-tabular font-bold text-[#181615]">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => onUpdateCartItemQty(item.id, 1)}
                          className="min-h-[28px] min-w-[28px] sm:min-h-[30px] sm:min-w-[30px] flex items-center justify-center rounded-lg hover:bg-white text-[#181615] transition-colors"
                          aria-label="Increase quantity"
                        >
                          <Plus className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
                        </button>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 sm:gap-2">
                      <button
                        type="button"
                        onClick={() => onEditCartItemIn3D(item)}
                        className="min-h-[32px] sm:min-h-[36px] px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-lg sm:rounded-xl bg-[#f4f1ea] hover:bg-[#e8e2d6] border border-[#d6cfc2] text-[11px] sm:text-xs font-semibold text-[#181615] transition-colors flex items-center gap-1.5"
                      >
                        <Pencil className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-[#14532d]" />
                        <span>View / Edit in 3D</span>
                      </button>

                      {cartItems.length > 1 && (
                        <button
                          type="button"
                          onClick={() => onRemoveCartItem(item.id)}
                          className="min-h-[32px] sm:min-h-[36px] px-2 sm:px-2.5 py-1 sm:py-1.5 rounded-lg sm:rounded-xl bg-rose-50 hover:bg-rose-100 border border-rose-200 text-[11px] sm:text-xs font-semibold text-rose-700 transition-colors flex items-center gap-1"
                          title="Remove Item"
                        >
                          <Trash2 className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* ============================================================== */}
          {/* RIGHT 5 COLUMNS: UNLOCK KES ESTIMATE & BILL OF QUANTITIES      */}
          {/* ============================================================== */}
          <div className="lg:col-span-5 space-y-4 sm:space-y-5">
            {!leadUnlocked ? (
              /* STATE A: COMPETITOR-PROTECTED LEAD CAPTURE TO UNLOCK KES ESTIMATE */
              <form
                onSubmit={onSubmitUnlock}
                className="rounded-2xl sm:rounded-3xl bg-white border-2 border-[#14532d]/30 shadow-md overflow-hidden"
              >
                <div className="p-3.5 sm:p-5 bg-[#f3efe6] border-b border-[#dfd9cd]">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] sm:text-xs font-semibold text-[#9a6b32]">
                      Protected Manufacturer Quote Gate
                    </span>
                    <button
                      type="button"
                      onClick={onFillDemoLead}
                      className="min-h-[28px] sm:min-h-[30px] px-2.5 sm:px-3 py-0.5 sm:py-1 rounded-lg sm:rounded-xl bg-white hover:bg-[#efeae0] border border-[#d6cfc2] text-[10px] sm:text-[11px] font-semibold text-[#14532d] transition-colors shrink-0"
                    >
                      Auto-Fill Demo
                    </button>
                  </div>
                  <h2 className="font-display text-lg sm:text-xl font-semibold text-[#181615] mt-1">
                    Unlock Your KES Budget Estimate
                  </h2>
                  <p className="text-[11px] sm:text-xs text-[#5c554d] mt-1 leading-relaxed">
                    Enter your Name and WhatsApp number to reveal the tailored KES ballpark range and itemized Bill of Quantities for your cart.
                  </p>

                  <div className="mt-2.5 sm:mt-3 p-2.5 sm:p-3 rounded-xl sm:rounded-2xl bg-white border border-[#dcd5c7] flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 sm:gap-2">
                      <Lock className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#14532d] shrink-0" />
                      <span className="text-[11px] sm:text-xs font-semibold text-[#181615]">
                        Cart Total ({cartItems.length}{' '}
                        {cartItems.length === 1 ? 'Layout' : 'Layouts'})
                      </span>
                    </div>
                    <span className="text-xs sm:text-sm font-mono-tabular font-bold text-[#14532d]">
                      KES •••,000 – KES •••,000
                    </span>
                  </div>
                </div>

                <div className="p-3.5 sm:p-5 space-y-3 sm:space-y-4">
                  <div>
                    <label
                      htmlFor="cart-client-name"
                      className="block text-[11px] sm:text-xs font-semibold text-[#181615] mb-1"
                    >
                      Your Full Name
                    </label>
                    <input
                      id="cart-client-name"
                      type="text"
                      required
                      value={clientName}
                      onChange={(e) => onChangeClientName(e.target.value)}
                      placeholder="e.g. Wanjiku Mwangi"
                      className="w-full h-10 sm:h-11 px-3 sm:px-3.5 rounded-xl bg-[#faf8f4] border border-[#d6cfc2] text-xs sm:text-sm text-[#181615] placeholder:text-[#9c9488] focus:outline-none focus:border-[#14532d]"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="cart-client-whatsapp"
                      className="block text-[11px] sm:text-xs font-semibold text-[#181615] mb-1"
                    >
                      WhatsApp Number (Kenya)
                    </label>
                    <input
                      id="cart-client-whatsapp"
                      type="tel"
                      required
                      value={clientWhatsapp}
                      onChange={(e) => onChangeClientWhatsapp(e.target.value)}
                      placeholder="+254 712 345 678"
                      className="w-full h-10 sm:h-11 px-3 sm:px-3.5 rounded-xl bg-[#faf8f4] border border-[#d6cfc2] text-xs sm:text-sm text-[#181615] font-mono-tabular placeholder:text-[#9c9488] focus:outline-none focus:border-[#14532d]"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="cart-client-estate"
                      className="block text-[11px] sm:text-xs font-semibold text-[#181615] mb-1"
                    >
                      Project Neighborhood / Site
                    </label>
                    <select
                      id="cart-client-estate"
                      value={clientEstate}
                      onChange={(e) => onChangeClientEstate(e.target.value)}
                      className="w-full h-10 sm:h-11 px-3 rounded-xl bg-[#faf8f4] border border-[#d6cfc2] text-xs sm:text-sm text-[#181615] focus:outline-none focus:border-[#14532d]"
                    >
                      {KENYAN_ESTATES.map((estate) => (
                        <option key={estate} value={estate}>
                          {estate}
                        </option>
                      ))}
                    </select>
                  </div>

                  {formError && (
                    <p className="text-xs font-semibold text-rose-600">
                      {formError}
                    </p>
                  )}

                  <button
                    type="submit"
                    className="w-full min-h-[44px] sm:min-h-[48px] px-4 sm:px-5 py-2.5 sm:py-3 rounded-xl sm:rounded-2xl bg-[#14532d] hover:bg-[#166534] active:scale-[0.99] text-xs sm:text-sm font-semibold text-white shadow-md transition-all flex items-center justify-center gap-2"
                  >
                    <Sparkles className="w-4 h-4" />
                    <span>Unlock Instant KES Estimate</span>
                  </button>

                  <div className="flex items-center gap-2 text-[10px] sm:text-[11px] text-[#6b645c]">
                    <ShieldCheck className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#14532d] shrink-0" />
                    <span>
                      Instant unlock in browser. Protects trade rates from competitor scraping.
                    </span>
                  </div>
                </div>
              </form>
            ) : (
              /* STATE B: UNLOCKED KES BALLPARK ESTIMATE & BILL OF QUANTITIES */
              <div className="rounded-2xl sm:rounded-3xl bg-white border-2 border-[#14532d] shadow-md overflow-hidden">
                <div className="p-3.5 sm:p-5 bg-[#f3efe6] border-b border-[#dfd9cd]">
                  <div className="flex items-center justify-between text-[11px] sm:text-xs font-semibold text-[#14532d]">
                    <span>Unlocked Project Budget Dossier</span>
                    <span className="font-mono-tabular">
                      Lead Time: {whiteLabel.fabricationWeeks}
                    </span>
                  </div>
                  <div className="text-lg sm:text-3xl font-bold text-[#14532d] font-mono-tabular tracking-tight mt-1">
                    {formatKES(aggregatedQuote.minKES)} –{' '}
                    {formatKES(aggregatedQuote.maxKES)}
                  </div>
                  <div className="text-[11px] sm:text-xs text-[#5c554d] mt-1">
                    <span>Prepared for {clientName || 'Valued Client'}</span>
                    <span className="mx-1.5">·</span>
                    <span>{clientEstate}</span>
                    <span className="mx-1.5">·</span>
                    <span>
                      {cartItems.length}{' '}
                      {cartItems.length === 1 ? 'Configured Layout' : 'Configured Layouts'}
                    </span>
                  </div>
                </div>

                {/* 4-Line Itemized Bill of Quantities */}
                <div className="divide-y divide-[#ebe6dc] text-[11px] sm:text-xs">
                  <div className="px-3.5 sm:px-5 py-2.5 sm:py-3 flex items-center justify-between gap-2.5 sm:gap-3">
                    <div className="min-w-0">
                      <div className="font-semibold text-[#181615]">
                        01. PG Bison Carcass & Front Doors
                      </div>
                      <div className="text-[10px] sm:text-[11px] text-[#6b645c]">
                        ~{aggregatedQuote.boardCountSheets} sheets (18mm board) + 2mm laser PVC edging
                      </div>
                    </div>
                    <span className="font-mono-tabular font-semibold text-[#181615] shrink-0">
                      {formatKES(aggregatedQuote.carcassAndFrontsKES)}
                    </span>
                  </div>

                  <div className="px-3.5 sm:px-5 py-2.5 sm:py-3 flex items-center justify-between gap-2.5 sm:gap-3">
                    <div className="min-w-0">
                      <div className="font-semibold text-[#181615]">
                        02. Engineered Stone Worktop Slabs
                      </div>
                      <div className="text-[10px] sm:text-[11px] text-[#6b645c]">
                        {aggregatedQuote.countertopLengthMeters}m total linear slab + cutouts
                      </div>
                    </div>
                    <span className="font-mono-tabular font-semibold text-[#181615] shrink-0">
                      {formatKES(aggregatedQuote.countertopSlabKES)}
                    </span>
                  </div>

                  <div className="px-3.5 sm:px-5 py-2.5 sm:py-3 flex items-center justify-between gap-2.5 sm:gap-3">
                    <div className="min-w-0">
                      <div className="font-semibold text-[#181615]">
                        03. Soft-Close Hardware & Handles
                      </div>
                      <div className="text-[10px] sm:text-[11px] text-[#6b645c]">
                        European soft-close hinges & concealed runners ({aggregatedQuote.moduleCount} units)
                      </div>
                    </div>
                    <span className="font-mono-tabular font-semibold text-[#181615] shrink-0">
                      {formatKES(aggregatedQuote.hardwarePackageKES)}
                    </span>
                  </div>

                  <div className="px-3.5 sm:px-5 py-2.5 sm:py-3 flex items-center justify-between gap-2.5 sm:gap-3">
                    <div className="min-w-0">
                      <div className="font-semibold text-[#181615]">
                        04. CNC Cutting, Delivery & Site Fitting
                      </div>
                      <div className="text-[10px] sm:text-[11px] text-[#6b645c]">
                        Workshop fabrication & site installation in {clientEstate}
                      </div>
                    </div>
                    <span className="font-mono-tabular font-semibold text-[#181615] shrink-0">
                      {formatKES(aggregatedQuote.installationAndDeliveryKES)}
                    </span>
                  </div>
                </div>

                {/* WhatsApp Booking & Export Actions */}
                <div className="p-3.5 sm:p-5 bg-[#faf8f4] border-t border-[#e4ded3] space-y-2.5 sm:space-y-3">
                  <a
                    href={whatsappDeepLink}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full min-h-[44px] sm:min-h-[48px] px-4 sm:px-5 py-2.5 sm:py-3 rounded-xl sm:rounded-2xl bg-[#14532d] hover:bg-[#166534] text-xs sm:text-sm font-semibold text-white shadow-md transition-colors flex items-center justify-center gap-2"
                  >
                    <MessageSquare className="w-4 h-4" />
                    <span>Book Site Visit on WhatsApp</span>
                    <Check className="w-4 h-4" />
                  </a>

                  <div className="grid grid-cols-3 gap-1.5 sm:gap-2">
                    <button
                      type="button"
                      onClick={onCopySpecSummary}
                      className="min-h-[36px] sm:min-h-[40px] px-2 sm:px-2.5 py-1.5 sm:py-2 rounded-lg sm:rounded-xl bg-white hover:bg-[#efeae0] border border-[#d6cfc2] text-[11px] sm:text-xs font-semibold text-[#181615] transition-colors flex items-center justify-center gap-1"
                    >
                      <Copy className="w-3.5 h-3.5 text-[#14532d] shrink-0" />
                      <span>Copy Spec</span>
                    </button>

                    <button
                      type="button"
                      onClick={onDownloadDossierFile}
                      className="min-h-[36px] sm:min-h-[40px] px-2 sm:px-2.5 py-1.5 sm:py-2 rounded-lg sm:rounded-xl bg-white hover:bg-[#efeae0] border border-[#d6cfc2] text-[11px] sm:text-xs font-semibold text-[#181615] transition-colors flex items-center justify-center gap-1"
                    >
                      <FileText className="w-3.5 h-3.5 text-[#14532d] shrink-0" />
                      <span>Save BOQ</span>
                    </button>

                    <button
                      type="button"
                      onClick={onCaptureSnapshot}
                      className="min-h-[36px] sm:min-h-[40px] px-2 sm:px-2.5 py-1.5 sm:py-2 rounded-lg sm:rounded-xl bg-white hover:bg-[#efeae0] border border-[#d6cfc2] text-[11px] sm:text-xs font-semibold text-[#181615] transition-colors flex items-center justify-center gap-1"
                    >
                      <Camera className="w-3.5 h-3.5 text-[#14532d] shrink-0" />
                      <span>3D PNG</span>
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
