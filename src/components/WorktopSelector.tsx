import React, { useMemo, useState } from 'react';
import { Ban, Check, ChevronLeft, ChevronRight, Search, X } from 'lucide-react';
import { CounterMaterialOption } from '../data/catalog';
import {
  WorktopCollection,
  getWorktopSwatchUrl,
  resolveWorktopVisualSpec,
} from '../data/worktops';

interface WorktopSelectorProps {
  stones: CounterMaterialOption[];
  selectedCounterMaterialId: string;
  onSelectCounterMaterial: (id: string) => void;
  onNotify?: (msg: string) => void;
}

const WORKTOP_COLLECTIONS: WorktopCollection[] = [
  'Quartz & Sparkle',
  'Marble & Onyx',
  'Concrete & Slate',
  'Wood & Block',
  'Solid & Porcelain',
];

const WorktopSwatchThumbnail: React.FC<{
  stone: CounterMaterialOption;
  isActive: boolean;
  outOfStock: boolean;
}> = ({ stone, isActive, outOfStock }) => {
  const [imgFailed, setImgFailed] = useState(false);
  const visual = resolveWorktopVisualSpec(stone);
  const pattern = visual.surfacePattern;
  const isGloss = visual.sheenLabel === 'Gloss';
  const swatchUrl = getWorktopSwatchUrl(stone.id);

  return (
    <div
      className={`relative w-9 h-9 rounded-lg border border-black/20 shrink-0 overflow-hidden ${
        outOfStock ? 'opacity-45 grayscale-[70%]' : ''
      }`}
      style={{ backgroundColor: stone.swatchHex }}
    >
      {swatchUrl && !imgFailed ? (
        <img
          src={swatchUrl}
          alt={stone.name}
          loading="lazy"
          decoding="async"
          onError={() => setImgFailed(true)}
          className="w-full h-full object-cover block"
        />
      ) : (
        <svg
          viewBox="0 0 36 36"
          className="w-full h-full block"
          aria-hidden="true"
        >
        {(pattern === 'marble-bold' || pattern === 'veined') && (
          <>
            <path
              d="M-2 9 C9 12, 16 4, 38 14"
              fill="none"
              stroke={stone.veinHex}
              strokeWidth={pattern === 'marble-bold' ? 2.1 : 1.1}
              strokeOpacity={pattern === 'marble-bold' ? 0.8 : 0.65}
            />
            <path
              d="M2 27 C14 21, 22 30, 38 22"
              fill="none"
              stroke={stone.veinHex}
              strokeWidth={pattern === 'marble-bold' ? 1.6 : 0.9}
              strokeOpacity={pattern === 'marble-bold' ? 0.68 : 0.52}
            />
          </>
        )}

        {pattern === 'onyx' && (
          <>
            <path
              d="M-2 6 Q18 16 38 4"
              fill="none"
              stroke={stone.veinHex}
              strokeWidth="4.5"
              strokeOpacity="0.45"
            />
            <path
              d="M-2 22 Q18 32 38 18"
              fill="none"
              stroke={stone.veinHex}
              strokeWidth="3.5"
              strokeOpacity="0.55"
            />
          </>
        )}

        {pattern === 'travertine' && (
          <>
            <line x1="0" y1="8" x2="36" y2="9" stroke={stone.veinHex} strokeWidth="2.2" strokeOpacity="0.55" />
            <line x1="0" y1="18" x2="36" y2="17" stroke={stone.veinHex} strokeWidth="1.4" strokeOpacity="0.45" />
            <line x1="0" y1="28" x2="36" y2="29" stroke={stone.veinHex} strokeWidth="2.4" strokeOpacity="0.55" />
          </>
        )}

        {pattern === 'wood-stave' && (
          <>
            <rect x="0" y="9" width="36" height="0.8" fill={stone.veinHex} opacity="0.55" />
            <rect x="0" y="18" width="36" height="0.8" fill={stone.veinHex} opacity="0.55" />
            <rect x="0" y="27" width="36" height="0.8" fill={stone.veinHex} opacity="0.55" />
            <rect x="14" y="0" width="0.8" height="9" fill={stone.veinHex} opacity="0.45" />
            <rect x="24" y="9" width="0.8" height="9" fill={stone.veinHex} opacity="0.45" />
            <rect x="10" y="18" width="0.8" height="9" fill={stone.veinHex} opacity="0.45" />
            <line x1="2" y1="4" x2="34" y2="4.5" stroke={stone.veinHex} strokeWidth="0.9" strokeOpacity="0.35" />
            <line x1="2" y1="13" x2="34" y2="13.5" stroke={stone.veinHex} strokeWidth="0.9" strokeOpacity="0.35" />
            <line x1="2" y1="23" x2="34" y2="22.5" stroke={stone.veinHex} strokeWidth="0.9" strokeOpacity="0.35" />
          </>
        )}

        {pattern === 'wood-plank' && (
          <>
            <path d="M0 7 Q18 10 36 6" fill="none" stroke={stone.veinHex} strokeWidth="1.2" strokeOpacity="0.45" />
            <path d="M0 15 Q18 12 36 16" fill="none" stroke={stone.veinHex} strokeWidth="1.4" strokeOpacity="0.52" />
            <path d="M0 23 Q18 27 36 22" fill="none" stroke={stone.veinHex} strokeWidth="1.1" strokeOpacity="0.45" />
            <path d="M0 31 Q18 29 36 32" fill="none" stroke={stone.veinHex} strokeWidth="1.3" strokeOpacity="0.5" />
          </>
        )}

        {pattern === 'terrazzo' && (
          <>
            <polygon points="5,6 10,4 9,10 4,9" fill={stone.veinHex} opacity="0.8" />
            <polygon points="20,7 26,6 24,12 19,10" fill="#B58B5E" opacity="0.75" />
            <polygon points="12,18 18,16 17,23 11,21" fill={stone.veinHex} opacity="0.75" />
            <polygon points="26,22 31,20 30,27 25,25" fill="#46494E" opacity="0.72" />
            <polygon points="6,27 11,25 10,31 5,30" fill="#9A9D9E" opacity="0.8" />
          </>
        )}

        {(pattern === 'sparkle' || pattern === 'granite') && (
          <>
            <circle cx="7" cy="8" r="1.2" fill={stone.veinHex} opacity="0.8" />
            <circle cx="17" cy="6" r="1.0" fill={pattern === 'sparkle' ? '#FFFFFF' : stone.veinHex} opacity="0.85" />
            <circle cx="28" cy="11" r="1.3" fill={stone.veinHex} opacity="0.75" />
            <circle cx="11" cy="19" r="1.1" fill={pattern === 'sparkle' ? '#FFFFFF' : stone.veinHex} opacity="0.9" />
            <circle cx="23" cy="21" r="1.4" fill={stone.veinHex} opacity="0.8" />
            <circle cx="8" cy="29" r="1.0" fill={stone.veinHex} opacity="0.75" />
            <circle cx="29" cy="28" r="1.2" fill={pattern === 'sparkle' ? '#FFFFFF' : stone.veinHex} opacity="0.85" />
          </>
        )}

        {(pattern === 'concrete' || pattern === 'slate') && (
          <>
            <ellipse cx="11" cy="12" rx="10" ry="6" fill={stone.veinHex} opacity="0.32" />
            <ellipse cx="26" cy="24" rx="11" ry="7" fill={stone.veinHex} opacity="0.34" />
          </>
        )}

        {isGloss && (
          <polygon points="0,0 18,0 0,18" fill="#FFFFFF" opacity="0.22" />
        )}
      </svg>
      )}

      {isActive && !outOfStock && (
        <span className="absolute bottom-0.5 right-0.5 w-4 h-4 rounded-full bg-white/95 shadow-xs flex items-center justify-center">
          <Check className="w-2.5 h-2.5 text-[#14532d]" />
        </span>
      )}

      {outOfStock && (
        <span className="inset-0 absolute bg-black/45 flex flex-col items-center justify-center text-white">
          <Ban className="w-3 h-3" />
          <span className="text-[7px] font-mono-tabular font-bold leading-none mt-0.5">
            OUT
          </span>
        </span>
      )}
    </div>
  );
};

export const WorktopSelector: React.FC<WorktopSelectorProps> = ({
  stones,
  selectedCounterMaterialId,
  onSelectCounterMaterial,
  onNotify,
}) => {
  const [collectionFilter, setCollectionFilter] = useState<'all' | WorktopCollection>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');

  const filteredStones = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return stones.filter((stone) => {
      const visual = resolveWorktopVisualSpec(stone);
      if (collectionFilter !== 'all' && visual.collection !== collectionFilter) {
        return false;
      }
      if (!q) return true;
      return (
        stone.name.toLowerCase().includes(q) ||
        stone.slabThickness.toLowerCase().includes(q) ||
        stone.description.toLowerCase().includes(q) ||
        visual.collection.toLowerCase().includes(q) ||
        visual.sheenLabel.toLowerCase().includes(q)
      );
    });
  }, [stones, collectionFilter, searchQuery]);

  const stepWorktop = (dir: -1 | 1) => {
    const source = filteredStones.length > 0 ? filteredStones : stones;
    const pool = source.filter((s) => s.isAvailable);
    if (pool.length === 0) return;
    const idx = pool.findIndex((s) => s.id === selectedCounterMaterialId);
    const next = idx === -1 ? 0 : (idx + dir + pool.length) % pool.length;
    onSelectCounterMaterial(pool[next].id);
  };

  return (
    <div className="space-y-2">
      {/* Top Bar: Collection Filter Select + Search + Prev/Next Steppers */}
      <div className="flex flex-wrap items-center justify-between gap-1.5 sm:gap-2">
        <div className="flex items-center gap-1.5 min-w-0">
          <select
            value={collectionFilter}
            onChange={(e) =>
              setCollectionFilter(e.target.value as 'all' | WorktopCollection)
            }
            aria-label="Filter worktops by collection"
            className="h-7 px-2 rounded-lg bg-[#f4f1ea] border border-[#d6cfc2] text-[11px] font-semibold text-[#181615] focus:outline-none focus:border-[#14532d]"
          >
            <option value="all">All Worktops ({stones.length})</option>
            {WORKTOP_COLLECTIONS.map((col) => (
              <option key={col} value={col}>
                {col}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-1.5 flex-1 sm:flex-initial justify-end min-w-[190px]">
          <div className="relative flex-1 sm:w-44 md:w-52">
            <Search className="w-3 h-3 text-[#7a7066] absolute left-2 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search marble, oak, quartz..."
              aria-label="Search worktops"
              className="w-full h-7 pl-6 pr-6 rounded-lg bg-[#f7f4ed] border border-[#d6cfc2] text-[11px] text-[#181615] placeholder:text-[#857c71] focus:outline-none focus:border-[#14532d]"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-1.5 top-1/2 -translate-y-1/2 text-[#7a7066] hover:text-[#181615]"
                aria-label="Clear worktop search"
              >
                <X className="w-3 h-3" />
              </button>
            )}
          </div>

          <div className="inline-flex items-center gap-0.5 shrink-0">
            <button
              type="button"
              onClick={() => stepWorktop(-1)}
              className="h-7 w-7 rounded-lg bg-[#f4f1ea] hover:bg-[#e8e2d6] border border-[#d6cfc2] flex items-center justify-center text-[#181615]"
              title="Previous Worktop Finish"
              aria-label="Previous Available Worktop"
            >
              <ChevronLeft className="w-3.5 h-3.5 text-[#14532d]" />
            </button>
            <button
              type="button"
              onClick={() => stepWorktop(1)}
              className="h-7 w-7 rounded-lg bg-[#f4f1ea] hover:bg-[#e8e2d6] border border-[#d6cfc2] flex items-center justify-center text-[#181615]"
              title="Next Worktop Finish"
              aria-label="Next Available Worktop"
            >
              <ChevronRight className="w-3.5 h-3.5 text-[#14532d]" />
            </button>
          </div>
        </div>
      </div>

      {/* Horizontal Scrollable Worktop Swatch Cards */}
      {filteredStones.length === 0 ? (
        <div className="py-4 text-center text-xs text-[#6e665e] bg-[#faf8f4] rounded-xl border border-[#e4ded3]">
          No worktop matches “{searchQuery}”.{' '}
          <button
            type="button"
            onClick={() => {
              setCollectionFilter('all');
              setSearchQuery('');
            }}
            className="text-[#14532d] font-semibold hover:underline"
          >
            Show all {stones.length}
          </button>
        </div>
      ) : (
        <div className="flex items-stretch gap-2 overflow-x-auto pb-1">
          {filteredStones.map((stone) => {
            const isSelected =
              stone.id === selectedCounterMaterialId && stone.isAvailable;
            const outOfStock = !stone.isAvailable;

            return (
              <button
                key={stone.id}
                type="button"
                aria-disabled={outOfStock}
                title={
                  outOfStock
                    ? `${stone.name} — Out of Stock${
                        stone.stockNote ? ` (${stone.stockNote})` : ''
                      }`
                    : `${stone.name} · ${stone.description}`
                }
                onClick={() => {
                  if (outOfStock) {
                    onNotify?.(
                      `${stone.name} is Out of Stock${
                        stone.stockNote ? ` — ${stone.stockNote}` : ''
                      }`
                    );
                    return;
                  }
                  onSelectCounterMaterial(stone.id);
                }}
                className={`text-left rounded-lg px-2 py-1.5 transition-all flex items-center gap-2 border shrink-0 max-w-[196px] ${
                  outOfStock
                    ? 'bg-[#faf8f4] opacity-60 border-dashed border-[#c7bfb2] cursor-not-allowed'
                    : isSelected
                    ? 'bg-[#eff7f1] border-[#14532d] ring-1 ring-[#14532d] shadow-xs'
                    : 'bg-[#faf8f4] hover:bg-[#f2ede3] border-[#e2dbd0]'
                }`}
              >
                <WorktopSwatchThumbnail
                  stone={stone}
                  isActive={isSelected}
                  outOfStock={outOfStock}
                />
                <span className="text-[11px] sm:text-xs font-semibold text-[#181615] leading-tight whitespace-nowrap truncate">
                  {stone.name}
                </span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};
