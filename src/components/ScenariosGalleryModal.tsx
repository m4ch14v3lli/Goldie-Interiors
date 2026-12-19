import React, { useMemo, useState } from 'react';
import {
  CabinetMaterialOption,
  CounterMaterialOption,
  HardwareFinishOption,
  WhiteLabelConfig,
  calculateQuoteBreakdown,
  formatKES,
} from '../data/catalog';
import {
  getBlueprintMetrics,
  mapBlueprintToBaseLayoutId,
} from '../data/blueprint';
import { RealLifeScenario } from '../data/scenarios';
import {
  LoadedAssetCatalogs,
  resolveDoorProfile,
  resolveKitchenStyling,
  resolveSeatingPack,
  resolveWardrobeOrganizer,
} from '../services/assetCatalogService';
import {
  ArrowRight,
  BookmarkPlus,
  Camera,
  Check,
  Trash2,
  X,
} from 'lucide-react';

interface ScenariosGalleryModalProps {
  open: boolean;
  scenarios: RealLifeScenario[];
  savedScenarios: RealLifeScenario[];
  boards: CabinetMaterialOption[];
  stones: CounterMaterialOption[];
  hardwareList: HardwareFinishOption[];
  assetCatalogs?: LoadedAssetCatalogs;
  whiteLabel: WhiteLabelConfig;
  activeBlueprintTitle?: string;
  onClose: () => void;
  onSelectScenario: (scenario: RealLifeScenario) => void;
  onSaveCurrentScenario: (customTitle: string) => Promise<void> | void;
  onDeleteSavedScenario: (id: string) => void;
  onTriggerPhotoScan: () => void;
}

type ScenarioFilter = 'all' | 'Kitchen' | 'Wardrobe' | 'saved';

export const ScenariosGalleryModal: React.FC<ScenariosGalleryModalProps> = ({
  open,
  scenarios,
  savedScenarios,
  boards,
  stones,
  hardwareList,
  assetCatalogs,
  whiteLabel,
  activeBlueprintTitle,
  onClose,
  onSelectScenario,
  onSaveCurrentScenario,
  onDeleteSavedScenario,
  onTriggerPhotoScan,
}) => {
  const [filter, setFilter] = useState<ScenarioFilter>('all');
  const [saveFormOpen, setSaveFormOpen] = useState<boolean>(false);
  const [draftTitle, setDraftTitle] = useState<string>('');
  const [isSaving, setIsSaving] = useState<boolean>(false);
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});

  const allEntries = useMemo(
    () => [...savedScenarios, ...scenarios],
    [savedScenarios, scenarios]
  );

  const visibleEntries = useMemo(() => {
    if (filter === 'saved') return savedScenarios;
    if (filter === 'Kitchen' || filter === 'Wardrobe') {
      return allEntries.filter((s) => s.category === filter);
    }
    return allEntries;
  }, [allEntries, savedScenarios, filter]);

  if (!open) return null;

  const liveCatalog = { boards, stones, hardware: hardwareList };

  const handleOpenSaveForm = () => {
    setDraftTitle(activeBlueprintTitle ? `${activeBlueprintTitle} Copy` : 'My Custom 3D Room');
    setSaveFormOpen((prev) => !prev);
  };

  const handleSubmitSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = draftTitle.trim();
    if (!trimmed) return;
    setIsSaving(true);
    try {
      await onSaveCurrentScenario(trimmed);
      setSaveFormOpen(false);
      setFilter('saved');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Real-Life Kitchen and Wardrobe Scenarios"
      className="fixed inset-0 z-40 bg-black/55 backdrop-blur-[2px] flex items-end sm:items-center justify-center p-0 sm:p-4 lg:p-6"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-5xl max-h-[92dvh] sm:max-h-[88dvh] bg-[#f7f4ed] border border-[#d6cfc2] rounded-t-3xl sm:rounded-3xl shadow-2xl flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-4 sm:px-6 py-4 bg-white border-b border-[#e5dfd3] flex flex-wrap items-start justify-between gap-3 shrink-0">
          <div className="min-w-0">
            <div className="text-[11px] font-mono-tabular uppercase tracking-wider text-[#6e665e]">
              {whiteLabel.studioName} · Real-Life Blueprint Library
            </div>
            <h2 className="font-display text-lg sm:text-2xl font-semibold text-[#181615] tracking-tight mt-0.5">
              Choose a Real-Life Layout & Customize in 3D
            </h2>
            <p className="text-xs sm:text-sm text-[#5c554d] mt-1 max-w-2xl">
              Load any Kenyan apartment, villa, or walk-in suite straight into the 3D studio. Swap cabinet bays, resize walls, or change board and stone finishes live.
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleOpenSaveForm}
              className="min-h-[38px] px-3 py-1.5 rounded-xl bg-[#f4f1ea] hover:bg-[#e8e2d6] border border-[#d6cfc2] text-xs font-semibold text-[#181615] flex items-center gap-1.5 transition-colors"
            >
              <BookmarkPlus className="w-4 h-4 text-[#14532d]" />
              <span>Save Current 3D</span>
            </button>

            <button
              type="button"
              onClick={() => {
                onClose();
                onTriggerPhotoScan();
              }}
              className="hidden sm:flex min-h-[38px] px-3 py-1.5 rounded-xl bg-[#14532d] hover:bg-[#166534] text-white text-xs font-semibold items-center gap-1.5 transition-colors"
            >
              <Camera className="w-4 h-4" />
              <span>Scan My Room</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-xl bg-[#f4f1ea] hover:bg-[#e8e2d6] border border-[#d6cfc2] text-[#181615]"
              aria-label="Close Scenarios Gallery"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Save Current 3D Design Inline Bar */}
        {saveFormOpen && (
          <form
            onSubmit={handleSubmitSave}
            className="px-4 sm:px-6 py-3 bg-[#efeae0] border-b border-[#dcd4c6] flex flex-col sm:flex-row sm:items-center gap-2.5 shrink-0"
          >
            <label
              htmlFor="scenario-save-name"
              className="text-xs font-semibold text-[#181615] shrink-0"
            >
              Name this 3D preset:
            </label>
            <input
              id="scenario-save-name"
              type="text"
              value={draftTitle}
              onChange={(e) => setDraftTitle(e.target.value)}
              maxLength={55}
              placeholder="e.g. Kileleshwa Oak Island"
              className="flex-1 min-h-[36px] px-3 rounded-xl bg-white border border-[#cfc7b8] text-xs sm:text-sm text-[#181615] focus:outline-none focus:border-[#14532d]"
            />
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="submit"
                disabled={isSaving || draftTitle.trim().length < 2}
                className="min-h-[36px] px-3.5 rounded-xl bg-[#14532d] hover:bg-[#166534] disabled:opacity-50 text-white text-xs font-semibold flex items-center gap-1.5"
              >
                <Check className="w-3.5 h-3.5" />
                <span>{isSaving ? 'Saving...' : 'Save Preset'}</span>
              </button>
              <button
                type="button"
                onClick={() => setSaveFormOpen(false)}
                className="min-h-[36px] px-3 rounded-xl bg-white border border-[#d6cfc2] text-xs font-medium text-[#5c554d]"
              >
                Cancel
              </button>
            </div>
          </form>
        )}

        {/* Filter Bar */}
        <div className="px-4 sm:px-6 py-2.5 bg-[#faf8f4] border-b border-[#e5dfd3] flex items-center justify-between gap-3 shrink-0 overflow-x-auto">
          <div className="flex items-center gap-1.5">
            {(
              [
                { id: 'all', label: `All Spaces (${allEntries.length})` },
                {
                  id: 'Kitchen',
                  label: `Kitchens (${allEntries.filter((s) => s.category === 'Kitchen').length})`,
                },
                {
                  id: 'Wardrobe',
                  label: `Wardrobes (${allEntries.filter((s) => s.category === 'Wardrobe').length})`,
                },
                { id: 'saved', label: `Saved (${savedScenarios.length})` },
              ] as { id: ScenarioFilter; label: string }[]
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilter(tab.id)}
                className={`min-h-[34px] px-3 py-1 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  filter === tab.id
                    ? 'bg-[#181615] text-white'
                    : 'bg-white border border-[#dcd5c7] text-[#5c554d] hover:text-[#181615]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <span className="hidden md:inline text-[11px] font-mono-tabular text-[#7a7066] whitespace-nowrap">
            KES Ballpark Updates Live
          </span>
        </div>

        {/* Scenarios Grid */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6">
          {visibleEntries.length === 0 ? (
            <div className="py-12 px-4 text-center bg-white border border-[#e3ddd1] rounded-2xl max-w-md mx-auto">
              <p className="font-display text-base font-semibold text-[#181615]">
                No saved presets yet
              </p>
              <p className="text-xs text-[#5c554d] mt-1.5 leading-relaxed">
                Customize any kitchen or wardrobe in 3D, or scan your room photos, then tap Save Current 3D to store it here for instant reuse.
              </p>
              <button
                type="button"
                onClick={handleOpenSaveForm}
                className="mt-4 min-h-[38px] px-4 py-2 rounded-xl bg-[#14532d] text-white text-xs font-semibold inline-flex items-center gap-1.5"
              >
                <BookmarkPlus className="w-4 h-4" />
                <span>Save Active 3D Design</span>
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {visibleEntries.map((scenario) => {
                const metrics = getBlueprintMetrics(scenario.blueprint);
                const mappedLayoutId = mapBlueprintToBaseLayoutId(scenario.blueprint);
                const quote = calculateQuoteBreakdown(
                  mappedLayoutId,
                  scenario.blueprint.mainWallMeters,
                  scenario.cabinetMaterialId,
                  scenario.counterMaterialId,
                  scenario.hardwareFinishId,
                  whiteLabel,
                  liveCatalog,
                  scenario.blueprint
                );
                const boardEntry = boards.find(
                  (b) => b.id === scenario.cabinetMaterialId
                );
                const stoneEntry = stones.find(
                  (s) => s.id === scenario.counterMaterialId
                );
                const boardName = boardEntry?.shortName || scenario.cabinetMaterialId;
                const stoneName = stoneEntry?.shortName || scenario.counterMaterialId;
                const doorProfileName = resolveDoorProfile(
                  scenario.blueprint.doorProfile,
                  assetCatalogs?.doorProfiles
                ).name;
                const detailKitName =
                  scenario.category === 'Wardrobe'
                    ? resolveWardrobeOrganizer(
                        scenario.blueprint.wardrobeOrganizerId,
                        assetCatalogs?.wardrobeOrganizers
                      ).name
                    : scenario.blueprint.hasIsland &&
                      scenario.blueprint.seatingPackId &&
                      scenario.blueprint.seatingPackId !== 'none'
                    ? resolveSeatingPack(
                        scenario.blueprint.seatingPackId,
                        assetCatalogs?.seating
                      ).name
                    : resolveKitchenStyling(
                        scenario.blueprint.kitchenStylingId,
                        assetCatalogs?.kitchenStyling
                      ).name;
                const showFallback =
                  !scenario.imageUrl || Boolean(failedImages[scenario.id]);

                return (
                  <article
                    key={scenario.id}
                    className="group bg-white border border-[#dfd8cc] hover:border-[#14532d] rounded-2xl overflow-hidden flex flex-col transition-all hover:-translate-y-0.5 hover:shadow-lg"
                  >
                    {/* 4:3 Architectural Preview */}
                    <button
                      type="button"
                      onClick={() => onSelectScenario(scenario)}
                      className="relative aspect-[4/3] w-full bg-[#e6e0d6] overflow-hidden text-left block focus:outline-none"
                    >
                      {!showFallback && scenario.imageUrl ? (
                        <img
                          src={scenario.imageUrl}
                          alt={scenario.title}
                          referrerPolicy="no-referrer"
                          onError={() =>
                            setFailedImages((prev) => ({
                              ...prev,
                              [scenario.id]: true,
                            }))
                          }
                          className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                        />
                      ) : (
                        <div
                          className="w-full h-full flex flex-col justify-between p-4 text-[#3a3530]"
                          style={{
                            backgroundColor:
                              scenario.blueprint.roomShell.wallHex || '#e8e2d7',
                          }}
                        >
                          <div className="flex items-center justify-between text-[10px] font-mono-tabular uppercase tracking-wider text-[#5c554d]">
                            <span>
                              {scenario.category} · {scenario.blueprint.shape}
                            </span>
                            <span>{doorProfileName}</span>
                          </div>
                          <div className="space-y-2 my-auto pt-2">
                            <div className="flex items-end gap-1.5 h-20">
                              {scenario.blueprint.mainModules.slice(0, 8).map((m) => (
                                <div
                                  key={m.id}
                                  className="flex-1 rounded-t-sm border border-black/25 shadow-xs"
                                  style={{
                                    backgroundColor:
                                      boardEntry?.swatchHex || '#d7cfc2',
                                    height:
                                      m.kind.startsWith('tall-') ||
                                      scenario.category === 'Wardrobe'
                                        ? '100%'
                                        : '52%',
                                  }}
                                />
                              ))}
                            </div>
                            {scenario.blueprint.hasIsland && (
                              <div
                                className="mx-auto w-2/3 h-4 rounded-sm border border-black/25 shadow-xs"
                                style={{
                                  backgroundColor:
                                    stoneEntry?.swatchHex || '#ebe6dc',
                                }}
                              />
                            )}
                          </div>
                        </div>
                      )}

                      <div className="absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-black/75 via-black/30 to-transparent pointer-events-none" />
                      <div className="absolute inset-x-3 bottom-2.5 flex items-end justify-between gap-2 text-white">
                        <span className="text-[11px] font-mono-tabular font-semibold tracking-tight drop-shadow-xs">
                          {scenario.roomSpanText} · {metrics.moduleCount} Bays
                        </span>
                        <span className="text-[11px] text-white/90 truncate max-w-[140px]">
                          {boardName}
                        </span>
                      </div>
                    </button>

                    {/* Card Details */}
                    <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                      <div>
                        <div className="text-[11px] font-mono-tabular uppercase tracking-wider text-[#7a7066]">
                          {scenario.neighborhoodTag} · {scenario.category}
                        </div>
                        <h3 className="font-display text-base font-semibold text-[#181615] leading-snug mt-0.5">
                          {scenario.title}
                        </h3>
                        <p className="text-xs text-[#5c554d] leading-relaxed mt-1 line-clamp-2">
                          {scenario.subtitle}
                        </p>
                        <div className="text-[11px] text-[#6e665e] mt-2 truncate">
                          {boardName} · {stoneName}
                        </div>
                        <div className="text-[11px] text-[#14532d] font-medium mt-0.5 truncate">
                          {doorProfileName} · {detailKitName}
                        </div>
                      </div>

                      <div className="pt-3 border-t border-[#ece6db] flex items-center justify-between gap-2">
                        <div>
                          <div className="text-[10px] uppercase tracking-wider text-[#7a7066]">
                            Est. Ballpark
                          </div>
                          <div className="text-sm font-mono-tabular font-bold text-[#181615]">
                            From {formatKES(quote.minKES)}
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          {scenario.isUserSaved && (
                            <button
                              type="button"
                              onClick={() => onDeleteSavedScenario(scenario.id)}
                              className="min-h-[34px] min-w-[34px] flex items-center justify-center rounded-xl bg-[#f4f1ea] hover:bg-red-50 border border-[#d6cfc2] text-[#5c554d] hover:text-red-700 transition-colors"
                              title="Delete saved preset"
                              aria-label={`Delete ${scenario.title}`}
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={() => onSelectScenario(scenario)}
                            className="min-h-[36px] px-3 py-1.5 rounded-xl bg-[#14532d] hover:bg-[#166534] text-white text-xs font-semibold flex items-center gap-1.5 transition-colors"
                          >
                            <span>Load in 3D</span>
                            <ArrowRight className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
