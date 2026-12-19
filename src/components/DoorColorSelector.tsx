import React, { useMemo, useState } from 'react';
import { Ban, Check, ChevronLeft, ChevronRight, Search, X } from 'lucide-react';
import { CabinetMaterialOption } from '../data/catalog';
import { DoorColorSheen, getDoorColorSheen } from '../data/doorColors';

interface DoorColorSelectorProps {
  boards: CabinetMaterialOption[];
  selectedCabinetMaterialId: string;
  onSelectCabinetMaterial: (id: string) => void;
  onNotify?: (msg: string) => void;
}

const SHEEN_FILTERS: DoorColorSheen[] = ['Gloss', 'Satin', 'Grain'];

const DoorColorSwatch: React.FC<{
  mat: CabinetMaterialOption;
  isActive: boolean;
  outOfStock: boolean;
}> = ({ mat, isActive, outOfStock }) => {
  const sheen = getDoorColorSheen(mat);

  return (
    <div
      className={`relative w-8 h-8 rounded-lg border border-black/20 shrink-0 overflow-hidden ${
        outOfStock ? 'opacity-45 grayscale-[70%]' : ''
      }`}
      style={{ backgroundColor: mat.swatchHex }}
    >
      <svg viewBox="0 0 32 32" className="w-full h-full block" aria-hidden="true">
        {sheen === 'Grain' && (
          <>
            <line x1="5" y1="0" x2="6" y2="32" stroke={mat.secondaryHex} strokeWidth="0.9" opacity="0.55" />
            <line x1="11" y1="0" x2="10" y2="32" stroke={mat.secondaryHex} strokeWidth="0.7" opacity="0.45" />
            <line x1="17" y1="0" x2="18" y2="32" stroke={mat.secondaryHex} strokeWidth="1.0" opacity="0.55" />
            <line x1="23" y1="0" x2="22" y2="32" stroke={mat.secondaryHex} strokeWidth="0.7" opacity="0.45" />
            <line x1="28" y1="0" x2="29" y2="32" stroke={mat.secondaryHex} strokeWidth="0.9" opacity="0.5" />
          </>
        )}
        {sheen === 'Gloss' && (
          <polygon points="0,0 18,0 0,18" fill="#FFFFFF" opacity="0.28" />
        )}
        {sheen === 'Satin' && (
          <rect
            x="0"
            y="18"
            width="32"
            height="14"
            fill={mat.secondaryHex}
            opacity="0.22"
          />
        )}
      </svg>

      {isActive && !outOfStock && (
        <span className="absolute bottom-0.5 right-0.5 w-3.5 h-3.5 rounded-full bg-white/95 shadow-xs flex items-center justify-center">
          <Check className="w-2.5 h-2.5 text-[#14532d]" />
        </span>
      )}

      {outOfStock && (
        <span className="inset-0 absolute bg-black/45 flex flex-col items-center justify-center text-white">
          <Ban className="w-3 h-3" />
        </span>
      )}
    </div>
  );
};

export const DoorColorSelector: React.FC<DoorColorSelectorProps> = ({
  boards,
  selectedCabinetMaterialId,
  onSelectCabinetMaterial,
  onNotify,
}) => {
  const [sheenFilter, setSheenFilter] = useState<'all' | DoorColorSheen>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const filteredBoards = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return boards.filter((mat) => {
      const sheen = getDoorColorSheen(mat);
      if (sheenFilter !== 'all' && sheen !== sheenFilter) return false;
      if (!q) return true;
      return (
        mat.name.toLowerCase().includes(q) ||
        mat.shortName.toLowerCase().includes(q) ||
        sheen.toLowerCase().includes(q)
      );
    });
  }, [boards, sheenFilter, searchQuery]);

  const stepBoard = (dir: -1 | 1) => {
    const source = filteredBoards.length > 0 ? filteredBoards : boards;
    const pool = source.filter((m) => m.isAvailable);
    if (pool.length === 0) return;
    const idx = pool.findIndex((m) => m.id === selectedCabinetMaterialId);
    const next = idx === -1 ? 0 : (idx + dir + pool.length) % pool.length;
    onSelectCabinetMaterial(pool[next].id);
  };

  return (
    <div className="space-y-2">
      {/* Compact Header: Finish Filter + Search + Prev/Next */}
      <div className="flex flex-wrap items-center justify-between gap-1.5 sm:gap-2">
        <select
          value={sheenFilter}
          onChange={(e) => setSheenFilter(e.target.value as 'all' | DoorColorSheen)}
          aria-label="Filter door colors by finish"
          className="h-7 px-2 rounded-lg bg-[#f4f1ea] border border-[#d6cfc2] text-[11px] font-semibold text-[#181615] focus:outline-none focus:border-[#14532d]"
        >
          <option value="all">All Colors ({boards.length})</option>
          {SHEEN_FILTERS.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>

        <div className="flex items-center gap-1.5 flex-1 sm:flex-initial justify-end min-w-[190px]">
          <div className="relative flex-1 sm:w-44 md:w-52">
            <Search className="w-3 h-3 text-[#7a7066] absolute left-2 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search door color..."
              aria-label="Search door colors"
              className="w-full h-7 pl-6 pr-6 rounded-lg bg-[#f7f4ed] border border-[#d6cfc2] text-[11px] text-[#181615] placeholder:text-[#857c71] focus:outline-none focus:border-[#14532d]"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-1.5 top-1/2 -translate-y-1/2 text-[#7a7066] hover:text-[#181615]"
                aria-label="Clear door color search"
              >
                <X className="w-3 h-3" />
              </button>
            )}
          </div>

          <div className="inline-flex items-center gap-0.5 shrink-0">
            <button
              type="button"
              onClick={() => stepBoard(-1)}
              className="h-7 w-7 rounded-lg bg-[#f4f1ea] hover:bg-[#e8e2d6] border border-[#d6cfc2] flex items-center justify-center text-[#181615]"
              title="Previous Door Color"
              aria-label="Previous Available Door Color"
            >
              <ChevronLeft className="w-3.5 h-3.5 text-[#14532d]" />
            </button>
            <button
              type="button"
              onClick={() => stepBoard(1)}
              className="h-7 w-7 rounded-lg bg-[#f4f1ea] hover:bg-[#e8e2d6] border border-[#d6cfc2] flex items-center justify-center text-[#181615]"
              title="Next Door Color"
              aria-label="Next Available Door Color"
            >
              <ChevronRight className="w-3.5 h-3.5 text-[#14532d]" />
            </button>
          </div>
        </div>
      </div>

      {/* Compact Horizontal Strip: Swatch + Name Only */}
      {filteredBoards.length === 0 ? (
        <div className="py-3 text-center text-xs text-[#6e665e] bg-[#faf8f4] rounded-xl border border-[#e4ded3]">
          No door color matches “{searchQuery}”.{' '}
          <button
            type="button"
            onClick={() => {
              setSheenFilter('all');
              setSearchQuery('');
            }}
            className="text-[#14532d] font-semibold hover:underline"
          >
            Show all {boards.length}
          </button>
        </div>
      ) : (
        <div className="flex items-stretch gap-2 overflow-x-auto pb-1">
          {filteredBoards.map((mat) => {
            const isSelected = mat.id === selectedCabinetMaterialId && mat.isAvailable;
            const outOfStock = !mat.isAvailable;
            return (
              <button
                key={mat.id}
                type="button"
                aria-disabled={outOfStock}
                title={
                  outOfStock
                    ? `${mat.name} — Out of Stock${mat.stockNote ? ` (${mat.stockNote})` : ''}`
                    : `${mat.name} · ${mat.description}`
                }
                onClick={() => {
                  if (outOfStock) {
                    onNotify?.(
                      `${mat.name} is Out of Stock${mat.stockNote ? ` — ${mat.stockNote}` : ''}`
                    );
                    return;
                  }
                  onSelectCabinetMaterial(mat.id);
                }}
                className={`text-left rounded-lg px-2 py-1.5 transition-all flex items-center gap-2 border shrink-0 max-w-[210px] ${
                  outOfStock
                    ? 'bg-[#faf8f4] opacity-60 border-dashed border-[#c7bfb2] cursor-not-allowed'
                    : isSelected
                    ? 'bg-[#eff7f1] border-[#14532d] ring-1 ring-[#14532d] shadow-xs'
                    : 'bg-[#faf8f4] hover:bg-[#f2ede3] border-[#e2dbd0]'
                }`}
              >
                <DoorColorSwatch
                  mat={mat}
                  isActive={isSelected}
                  outOfStock={outOfStock}
                />
                <span className="text-[11px] sm:text-xs font-semibold text-[#181615] leading-tight whitespace-nowrap truncate">
                  {mat.name}
                </span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};
