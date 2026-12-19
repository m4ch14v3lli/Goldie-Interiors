import React, { useMemo, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Lock,
  Search,
  Unlock,
  X,
} from 'lucide-react';
import {
  DOOR_FAMILY_LABELS,
  DOOR_PROFILES_CATALOG,
  DoorFamily,
  DoorProfileOption,
  resolveDoorProfileSpec,
} from '../data/doorProfiles';
import { DoorProfileVisualPreview } from './DeveloperDesignPreviews';

interface DoorStyleSelectorProps {
  selectedDoorProfileId: string;
  doorProfiles?: DoorProfileOption[];
  activeSwatchHex?: string;
  variant?: 'dock' | 'panel';
  lockDoorStyleOnScenario?: boolean;
  onToggleLockDoorStyleOnScenario?: () => void;
  onSelectDoorProfile: (id: string) => void;
}

const FAMILY_ORDER: DoorFamily[] = ['Shaker', 'Milano', 'Modern', 'Heritage', 'Linea'];

export const DoorStyleSelector: React.FC<DoorStyleSelectorProps> = ({
  selectedDoorProfileId,
  doorProfiles,
  activeSwatchHex,
  variant = 'dock',
  lockDoorStyleOnScenario,
  onToggleLockDoorStyleOnScenario,
  onSelectDoorProfile,
}) => {
  const catalog =
    doorProfiles && doorProfiles.length > 0 ? doorProfiles : DOOR_PROFILES_CATALOG;
  const activeProfile = resolveDoorProfileSpec(selectedDoorProfileId, catalog);

  const [familyFilter, setFamilyFilter] = useState<'all' | DoorFamily>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');

  const familyCounts = useMemo(() => {
    const counts: Record<DoorFamily, number> = {
      Shaker: 0,
      Milano: 0,
      Modern: 0,
      Heritage: 0,
      Linea: 0,
    };
    catalog.forEach((p) => {
      if (p.family && counts[p.family] !== undefined) {
        counts[p.family] += 1;
      }
    });
    return counts;
  }, [catalog]);

  const filteredProfiles = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return catalog.filter((item) => {
      if (variant !== 'dock' && familyFilter !== 'all' && item.family !== familyFilter) {
        return false;
      }
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        item.subtitle.toLowerCase().includes(q) ||
        item.family.toLowerCase().includes(q) ||
        item.surfaceFinish.toLowerCase().includes(q)
      );
    });
  }, [catalog, variant, familyFilter, searchQuery]);

  const stepDoorProfile = (dir: -1 | 1) => {
    const pool = filteredProfiles.length > 0 ? filteredProfiles : catalog;
    if (pool.length === 0) return;
    const currentIdx = pool.findIndex((p) => p.id === activeProfile.id);
    const nextIdx =
      currentIdx === -1 ? 0 : (currentIdx + dir + pool.length) % pool.length;
    onSelectDoorProfile(pool[nextIdx].id);
  };

  return (
    <div className={variant === 'dock' ? 'space-y-2' : 'space-y-2.5'}>
      {/* Top Row: Family Filter Tabs (panel only) + Search + Prev/Next Stepper + Scenario Lock */}
      <div
        className={`flex flex-wrap items-center gap-1.5 sm:gap-2 ${
          variant === 'dock' ? 'justify-end' : 'justify-between'
        }`}
      >
        {variant !== 'dock' && (
          <div
            className="flex items-center gap-1 overflow-x-auto pb-0.5 max-w-full"
            role="tablist"
            aria-label="Filter door styles by collection"
          >
            <button
              type="button"
              onClick={() => setFamilyFilter('all')}
              className={`min-h-[26px] px-2 py-0.5 rounded-lg text-[10px] sm:text-[11px] font-semibold transition-colors whitespace-nowrap shrink-0 border ${
                familyFilter === 'all'
                ? 'bg-[#14532d] border-[#14532d] text-white'
                : 'bg-[#f4f1ea] border-[#dcd5c7] text-[#4a453f] hover:text-[#181615]'
            }`}
          >
            All ({catalog.length})
          </button>
          {FAMILY_ORDER.map((fam) => {
            const count = familyCounts[fam] || 0;
            if (count === 0) return null;
            const active = familyFilter === fam;
            return (
              <button
                key={fam}
                type="button"
                onClick={() => setFamilyFilter(fam)}
                className={`min-h-[26px] px-2 py-0.5 rounded-lg text-[10px] sm:text-[11px] font-semibold transition-colors whitespace-nowrap shrink-0 border ${
                  active
                    ? 'bg-[#14532d] border-[#14532d] text-white'
                    : 'bg-[#f4f1ea] border-[#dcd5c7] text-[#4a453f] hover:text-[#181615]'
                }`}
              >
                  {DOOR_FAMILY_LABELS[fam]} ({count})
                </button>
              );
            })}
          </div>
        )}

        {/* Right Controls: Search, Prev/Next Stepper, Lock Across Scenarios */}
        <div className="flex items-center gap-1.5 flex-1 sm:flex-initial justify-end min-w-[200px]">
          <div className="relative flex-1 sm:w-44 md:w-52">
            <Search className="w-3 h-3 text-[#7a7066] absolute left-2 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search door style..."
              aria-label="Search 58 cabinet door styles"
              className="w-full h-7 pl-6 pr-6 rounded-lg bg-[#f7f4ed] border border-[#d6cfc2] text-[11px] text-[#181615] placeholder:text-[#857c71] focus:outline-none focus:border-[#14532d]"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-1.5 top-1/2 -translate-y-1/2 text-[#7a7066] hover:text-[#181615]"
                aria-label="Clear door search"
              >
                <X className="w-3 h-3" />
              </button>
            )}
          </div>

          <div className="inline-flex items-center gap-0.5 shrink-0">
            <button
              type="button"
              onClick={() => stepDoorProfile(-1)}
              className="h-7 w-7 rounded-lg bg-[#f4f1ea] hover:bg-[#e8e2d6] border border-[#d6cfc2] flex items-center justify-center text-[#181615]"
              title="Previous Door Style"
              aria-label="Previous Door Style"
            >
              <ChevronLeft className="w-3.5 h-3.5 text-[#14532d]" />
            </button>
            <button
              type="button"
              onClick={() => stepDoorProfile(1)}
              className="h-7 w-7 rounded-lg bg-[#f4f1ea] hover:bg-[#e8e2d6] border border-[#d6cfc2] flex items-center justify-center text-[#181615]"
              title="Next Door Style"
              aria-label="Next Door Style"
            >
              <ChevronRight className="w-3.5 h-3.5 text-[#14532d]" />
            </button>
          </div>

          {typeof lockDoorStyleOnScenario === 'boolean' &&
            onToggleLockDoorStyleOnScenario && (
              <button
                type="button"
                onClick={onToggleLockDoorStyleOnScenario}
                className={`h-7 px-2 rounded-lg border text-[10px] font-semibold flex items-center gap-1 whitespace-nowrap shrink-0 transition-colors ${
                  lockDoorStyleOnScenario
                    ? 'bg-[#14532d] border-[#14532d] text-white'
                    : 'bg-[#f4f1ea] border-[#d6cfc2] text-[#4a453f] hover:text-[#181615]'
                }`}
                title={
                  lockDoorStyleOnScenario
                    ? 'Door style stays active when loading Scenarios & switching layouts'
                    : 'Keep selected door style even when loading a preset Scenario'
                }
              >
                {lockDoorStyleOnScenario ? (
                  <Lock className="w-3 h-3" />
                ) : (
                  <Unlock className="w-3 h-3" />
                )}
                <span className="hidden md:inline">
                  {lockDoorStyleOnScenario ? 'Style Locked' : 'Keep on Scenarios'}
                </span>
              </button>
            )}
        </div>
      </div>

      {/* Door Style Cards Strip (Dock) or Multi-Column Grid (Panel) */}
      {filteredProfiles.length === 0 ? (
        <div className="py-4 text-center text-xs text-[#6e665e] bg-[#faf8f4] rounded-xl border border-[#e4ded3]">
          No door style matches “{searchQuery}”.{' '}
          <button
            type="button"
            onClick={() => {
              setFamilyFilter('all');
              setSearchQuery('');
            }}
            className="text-[#14532d] font-semibold hover:underline"
          >
            Show all {catalog.length}
          </button>
        </div>
      ) : (
        <div
          className={
            variant === 'dock'
              ? 'flex items-stretch gap-2 overflow-x-auto pb-1'
              : 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 max-h-[280px] overflow-y-auto pr-0.5'
          }
        >
          {filteredProfiles.map((prof) => {
            const isSelected = prof.id === activeProfile.id;

            return (
              <button
                key={prof.id}
                type="button"
                onClick={() => onSelectDoorProfile(prof.id)}
                title={`${prof.name} · ${prof.subtitle}`}
                className={`text-left rounded-lg px-2 py-1.5 transition-all flex items-center gap-2 border shrink-0 ${
                  variant === 'dock' ? 'max-w-[210px]' : 'w-full'
                } ${
                  isSelected
                    ? 'bg-[#eff7f1] border-[#14532d] ring-1 ring-[#14532d] shadow-xs'
                    : 'bg-[#faf8f4] hover:bg-[#f2ede3] border-[#e2dbd0]'
                }`}
              >
                <DoorProfileVisualPreview
                  item={prof}
                  compact
                  swatchHex={activeSwatchHex}
                />
                <span className="text-[11px] sm:text-xs font-semibold text-[#181615] leading-tight whitespace-nowrap truncate">
                  {prof.name}
                </span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};
