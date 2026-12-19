import React, { useMemo, useState } from 'react';
import { Check, ChevronLeft, ChevronRight, Search, X } from 'lucide-react';
import { FLOORING_OPTIONS, FlooringOption } from '../data/flooring';

interface FlooringSelectorProps {
  selectedFlooringId: string;
  onSelectFlooring: (id: string) => void;
}

type FlooringFilter = 'all' | 'block' | 'herringbone' | 'wood' | 'stone';

const FlooringSwatch: React.FC<{
  opt: FlooringOption;
  isActive: boolean;
}> = ({ opt, isActive }) => {
  const isMineral =
    opt.materialType === 'stone' ||
    opt.materialType === 'slate' ||
    opt.materialType === 'concrete';

  return (
    <div
      className={`relative w-9 h-9 rounded-lg border shrink-0 overflow-hidden ${
        isActive ? 'border-[#14532d]' : 'border-black/20'
      }`}
      style={{ backgroundColor: opt.baseHex }}
    >
      <svg viewBox="0 0 36 36" className="w-full h-full block" aria-hidden="true">
        {isMineral ? (
          <>
            <rect x="0" y="0" width="18" height="18" fill={opt.baseHex} />
            <rect x="18" y="0" width="18" height="18" fill={opt.secondaryHex} opacity="0.6" />
            <rect x="0" y="18" width="18" height="18" fill={opt.secondaryHex} opacity="0.45" />
            <rect x="18" y="18" width="18" height="18" fill={opt.baseHex} />
            <path d="M 0 11 Q 12 8 24 14 T 36 9" fill="none" stroke={opt.grainHex} strokeWidth="0.9" opacity="0.45" />
            <path d="M 2 28 Q 16 24 28 31 T 36 25" fill="none" stroke={opt.grainHex} strokeWidth="0.8" opacity="0.38" />
            <line x1="0" y1="18" x2="36" y2="18" stroke={opt.groutHex} strokeWidth="1.0" />
            <line x1="18" y1="0" x2="18" y2="18" stroke={opt.groutHex} strokeWidth="1.0" />
            <line x1="9" y1="18" x2="9" y2="36" stroke={opt.groutHex} strokeWidth="1.0" />
          </>
        ) : opt.pattern === 'herringbone' ? (
          <g transform="rotate(-45 18 18)">
            <rect x="-12" y="-6" width="24" height="8" fill={opt.baseHex} stroke={opt.groutHex} strokeWidth="0.7" />
            <rect x="12" y="-6" width="8" height="24" fill={opt.secondaryHex} stroke={opt.groutHex} strokeWidth="0.7" />
            <rect x="-4" y="2" width="16" height="8" fill={opt.secondaryHex} stroke={opt.groutHex} strokeWidth="0.7" opacity="0.88" />
            <rect x="-12" y="2" width="8" height="24" fill={opt.baseHex} stroke={opt.groutHex} strokeWidth="0.7" />
            <rect x="-4" y="10" width="24" height="8" fill={opt.baseHex} stroke={opt.groutHex} strokeWidth="0.7" />
            <rect x="20" y="10" width="8" height="24" fill={opt.secondaryHex} stroke={opt.groutHex} strokeWidth="0.7" />
            <rect x="-4" y="18" width="24" height="8" fill={opt.secondaryHex} stroke={opt.groutHex} strokeWidth="0.7" opacity="0.82" />
            <rect x="-12" y="26" width="24" height="8" fill={opt.baseHex} stroke={opt.groutHex} strokeWidth="0.7" />
            <rect x="12" y="26" width="24" height="8" fill={opt.secondaryHex} stroke={opt.groutHex} strokeWidth="0.7" />
            <rect x="4" y="34" width="24" height="8" fill={opt.baseHex} stroke={opt.groutHex} strokeWidth="0.7" />
            {/* Subtle wood grain lines */}
            <line x1="-8" y1="-2" x2="10" y2="-2" stroke={opt.grainHex} strokeWidth="0.55" opacity="0.45" />
            <line x1="-2" y1="14" x2="18" y2="14" stroke={opt.grainHex} strokeWidth="0.55" opacity="0.45" />
            <line x1="16" y1="0" x2="16" y2="15" stroke={opt.grainHex} strokeWidth="0.55" opacity="0.45" />
            <line x1="-8" y1="7" x2="-8" y2="23" stroke={opt.grainHex} strokeWidth="0.55" opacity="0.45" />
          </g>
        ) : (
          <>
            <rect x="0" y="0" width="36" height="9" fill={opt.baseHex} />
            <rect x="0" y="9" width="36" height="9" fill={opt.secondaryHex} opacity="0.55" />
            <rect x="0" y="18" width="36" height="9" fill={opt.baseHex} />
            <rect x="0" y="27" width="36" height="9" fill={opt.secondaryHex} opacity="0.65" />
            {/* Fine wood grain streaks */}
            <line x1="0" y1="4" x2="36" y2="4.5" stroke={opt.grainHex} strokeWidth="0.65" opacity="0.48" />
            <line x1="0" y1="13" x2="36" y2="12.5" stroke={opt.grainHex} strokeWidth="0.6" opacity="0.42" />
            <line x1="0" y1="22" x2="36" y2="22.8" stroke={opt.grainHex} strokeWidth="0.65" opacity="0.48" />
            <line x1="0" y1="31" x2="36" y2="30.5" stroke={opt.grainHex} strokeWidth="0.6" opacity="0.42" />
            {/* Plank seams */}
            <line x1="0" y1="9" x2="36" y2="9" stroke={opt.groutHex} strokeWidth="0.8" />
            <line x1="0" y1="18" x2="36" y2="18" stroke={opt.groutHex} strokeWidth="0.8" />
            <line x1="0" y1="27" x2="36" y2="27" stroke={opt.groutHex} strokeWidth="0.8" />
            <line x1="22" y1="0" x2="22" y2="9" stroke={opt.groutHex} strokeWidth="0.8" />
            <line x1="10" y1="9" x2="10" y2="18" stroke={opt.groutHex} strokeWidth="0.8" />
            <line x1="26" y1="18" x2="26" y2="27" stroke={opt.groutHex} strokeWidth="0.8" />
            <line x1="14" y1="27" x2="14" y2="36" stroke={opt.groutHex} strokeWidth="0.8" />
          </>
        )}
      </svg>

      {isActive && (
        <span className="absolute bottom-0.5 right-0.5 w-3.5 h-3.5 rounded-full bg-white/95 shadow-xs flex items-center justify-center">
          <Check className="w-2.5 h-2.5 text-[#14532d]" />
        </span>
      )}
    </div>
  );
};

export const FlooringSelector: React.FC<FlooringSelectorProps> = ({
  selectedFlooringId,
  onSelectFlooring,
}) => {
  const [filter, setFilter] = useState<FlooringFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return FLOORING_OPTIONS.filter((opt) => {
      const isMineral =
        opt.materialType === 'stone' ||
        opt.materialType === 'slate' ||
        opt.materialType === 'concrete';
      if (filter === 'block' && opt.pattern !== 'block') return false;
      if (filter === 'herringbone' && opt.pattern !== 'herringbone') return false;
      if (filter === 'wood' && isMineral) return false;
      if (filter === 'stone' && !isMineral) return false;
      if (!q) return true;
      return (
        opt.name.toLowerCase().includes(q) ||
        opt.decorCode.toLowerCase().includes(q) ||
        opt.materialType.toLowerCase().includes(q)
      );
    });
  }, [filter, searchQuery]);

  const stepFlooring = (dir: -1 | 1) => {
    const pool = filtered.length > 0 ? filtered : FLOORING_OPTIONS;
    const idx = pool.findIndex((o) => o.id === selectedFlooringId);
    const next = idx === -1 ? 0 : (idx + dir + pool.length) % pool.length;
    onSelectFlooring(pool[next].id);
  };

  return (
    <div className="space-y-2">
      {/* Compact Header: Filter + Search + Prev/Next */}
      <div className="flex flex-wrap items-center justify-between gap-1.5 sm:gap-2">
        <div className="flex items-center gap-1.5">
          <select
            value={filter}
            onChange={(e) => setFilter(e.target.value as FlooringFilter)}
            aria-label="Filter flooring options"
            className="h-7 px-2 rounded-lg bg-[#f4f1ea] border border-[#d6cfc2] text-[11px] font-semibold text-[#181615] focus:outline-none focus:border-[#14532d]"
          >
            <option value="all">All Flooring ({FLOORING_OPTIONS.length})</option>
            <option value="block">Block / Plank</option>
            <option value="herringbone">Herringbone</option>
            <option value="wood">Oak &amp; Wood</option>
            <option value="stone">Stone &amp; Slate</option>
          </select>

          {selectedFlooringId && (
            <button
              type="button"
              onClick={() => onSelectFlooring('')}
              className="h-7 px-2 rounded-lg bg-[#faf8f4] hover:bg-[#efeae0] border border-[#d6cfc2] text-[11px] font-semibold text-[#5c554d]"
              title="Reset to default studio floor"
            >
              Reset
            </button>
          )}
        </div>

        <div className="flex items-center gap-1.5 flex-1 sm:flex-initial justify-end min-w-[190px]">
          <div className="relative flex-1 sm:w-44 md:w-52">
            <Search className="w-3 h-3 text-[#7a7066] absolute left-2 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search flooring..."
              aria-label="Search flooring"
              className="w-full h-7 pl-6 pr-6 rounded-lg bg-[#f7f4ed] border border-[#d6cfc2] text-[11px] text-[#181615] placeholder:text-[#857c71] focus:outline-none focus:border-[#14532d]"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-1.5 top-1/2 -translate-y-1/2 text-[#7a7066] hover:text-[#181615]"
                aria-label="Clear flooring search"
              >
                <X className="w-3 h-3" />
              </button>
            )}
          </div>

          <div className="inline-flex items-center gap-0.5 shrink-0">
            <button
              type="button"
              onClick={() => stepFlooring(-1)}
              className="h-7 w-7 rounded-lg bg-[#f4f1ea] hover:bg-[#e8e2d6] border border-[#d6cfc2] flex items-center justify-center text-[#181615]"
              title="Previous Flooring"
              aria-label="Previous Flooring"
            >
              <ChevronLeft className="w-3.5 h-3.5 text-[#14532d]" />
            </button>
            <button
              type="button"
              onClick={() => stepFlooring(1)}
              className="h-7 w-7 rounded-lg bg-[#f4f1ea] hover:bg-[#e8e2d6] border border-[#d6cfc2] flex items-center justify-center text-[#181615]"
              title="Next Flooring"
              aria-label="Next Flooring"
            >
              <ChevronRight className="w-3.5 h-3.5 text-[#14532d]" />
            </button>
          </div>
        </div>
      </div>

      {/* Compact Horizontal Strip: Swatch Preview + Name Only */}
      {filtered.length === 0 ? (
        <div className="py-3 text-center text-xs text-[#6e665e] bg-[#faf8f4] rounded-xl border border-[#e4ded3]">
          No flooring matches “{searchQuery}”.{' '}
          <button
            type="button"
            onClick={() => {
              setFilter('all');
              setSearchQuery('');
            }}
            className="text-[#14532d] font-semibold hover:underline"
          >
            Show all {FLOORING_OPTIONS.length}
          </button>
        </div>
      ) : (
        <div className="flex items-stretch gap-2 overflow-x-auto pb-1">
          {filtered.map((opt) => {
            const isSelected = opt.id === selectedFlooringId;
            return (
              <button
                key={opt.id}
                type="button"
                title={opt.name}
                onClick={() => onSelectFlooring(opt.id)}
                className={`text-left rounded-lg px-2 py-1.5 transition-all flex items-center gap-2 border shrink-0 max-w-[270px] ${
                  isSelected
                    ? 'bg-[#eff7f1] border-[#14532d] ring-1 ring-[#14532d] shadow-xs'
                    : 'bg-[#faf8f4] hover:bg-[#f2ede3] border-[#e2dbd0]'
                }`}
              >
                <FlooringSwatch opt={opt} isActive={isSelected} />
                <span className="text-[11px] sm:text-xs font-semibold text-[#181615] leading-tight whitespace-nowrap truncate">
                  {opt.name}
                </span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};
