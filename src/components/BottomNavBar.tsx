import React from 'react';
import {
  Box,
  Calculator,
  Lock,
  ShoppingBag,
} from 'lucide-react';

export type ActivePageMode = 'studio' | 'cart';

interface BottomNavBarProps {
  activePage: ActivePageMode;
  cartCount: number;
  leadUnlocked: boolean;
  onSelectStudioPage: () => void;
  onSelectCartPage: () => void;
}

export const BottomNavBar: React.FC<BottomNavBarProps> = ({
  activePage,
  cartCount,
  leadUnlocked,
  onSelectStudioPage,
  onSelectCartPage,
}) => {
  return (
    <nav
      aria-label="Primary Bottom Navigation"
      className="fixed bottom-3 left-1/2 -translate-x-1/2 z-40 w-[94vw] max-w-[540px]"
    >
      <div className="grid grid-cols-3 gap-1.5 p-1.5 rounded-2xl bg-[#181615] border border-[#332f2c] shadow-2xl text-white">
        {/* Tab 1: Full 3D Studio Page (Pick Layout, Wall Span, Board/Stone/Hardware Swatches) */}
        <button
          type="button"
          onClick={onSelectStudioPage}
          className={`min-h-[48px] px-3 py-1.5 rounded-xl transition-all flex items-center justify-center gap-2 whitespace-nowrap shrink-0 ${
            activePage === 'studio'
              ? 'bg-[#14532d] text-white font-semibold shadow-sm'
              : 'text-[#b8b0a4] hover:text-white hover:bg-[#262320]'
          }`}
        >
          <Box className="w-4 h-4 shrink-0" />
          <span className="text-xs tracking-tight">1. 3D Studio</span>
        </button>

        {/* Tab 2: Quote Cart & Layout Blueprint Review */}
        <button
          type="button"
          onClick={onSelectCartPage}
          className={`min-h-[48px] px-3 py-1.5 rounded-xl transition-all flex items-center justify-center gap-2 whitespace-nowrap shrink-0 ${
            activePage === 'cart' && !leadUnlocked
              ? 'bg-[#14532d] text-white font-semibold shadow-sm'
              : 'text-[#b8b0a4] hover:text-white hover:bg-[#262320]'
          }`}
        >
          <ShoppingBag className="w-4 h-4 shrink-0" />
          <span className="text-xs tracking-tight">
            2. Quote Cart ({cartCount})
          </span>
        </button>

        {/* Tab 3: Unlock / View KES Estimate */}
        <button
          type="button"
          onClick={onSelectCartPage}
          className={`min-h-[48px] px-3 py-1.5 rounded-xl transition-all flex items-center justify-center gap-2 whitespace-nowrap shrink-0 ${
            activePage === 'cart' && leadUnlocked
              ? 'bg-[#14532d] text-white font-semibold shadow-sm'
              : leadUnlocked
              ? 'bg-[#25221f] text-emerald-300 hover:bg-[#2f2b27]'
              : 'text-[#b8b0a4] hover:text-white hover:bg-[#262320]'
          }`}
        >
          {leadUnlocked ? (
            <Calculator className="w-4 h-4 shrink-0" />
          ) : (
            <Lock className="w-4 h-4 shrink-0" />
          )}
          <span className="text-xs tracking-tight">
            {leadUnlocked ? '3. KES Estimate' : '3. Unlock KES'}
          </span>
        </button>
      </div>
    </nav>
  );
};
