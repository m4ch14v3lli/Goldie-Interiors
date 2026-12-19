import React from 'react';

export type StepNumber = 1 | 2 | 3 | 4;

interface TopHeaderProps {
  studioName: string;
  currentStep: StepNumber;
  onNavigateStep: (step: StepNumber) => void;
  onOpenStudioConsole: () => void;
}

const STEP_ITEMS: { num: StepNumber; label: string }[] = [
  { num: 1, label: '01. Pick Layout' },
  { num: 2, label: '02. Finishes & Size' },
  { num: 3, label: '03. Unlock Quote' },
  { num: 4, label: '04. Ballpark Estimate' },
];

export const TopHeader: React.FC<TopHeaderProps> = ({
  studioName,
  currentStep,
  onNavigateStep,
  onOpenStudioConsole,
}) => {
  return (
    <header className="relative z-30 flex items-center justify-between gap-8 px-5 sm:px-8 h-16 bg-[#0f1117] border-b border-[#222634] shrink-0">
      {/* Zone 1: Single text element wordmark */}
      <a
        href="#top"
        onClick={(e) => {
          e.preventDefault();
          onNavigateStep(1);
        }}
        className="text-lg font-bold tracking-tight text-white hover:text-amber-400 transition-colors whitespace-nowrap shrink-0"
      >
        {studioName}
      </a>

      {/* Zone 2: 4 clean single-line text navigation links */}
      <nav
        aria-label="Quote Engine Steps"
        className="hidden md:flex items-center gap-8 text-sm font-medium text-slate-400"
      >
        {STEP_ITEMS.map((item) => {
          const isActive = currentStep === item.num;
          return (
            <button
              key={item.num}
              type="button"
              onClick={() => onNavigateStep(item.num)}
              className={`py-2 border-b-2 transition-colors whitespace-nowrap shrink-0 ${
                isActive
                  ? 'border-amber-500 text-white font-semibold'
                  : 'border-transparent hover:text-slate-200'
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </nav>

      {/* Zone 3: 1 primary action */}
      <div className="flex items-center shrink-0">
        <button
          type="button"
          onClick={onOpenStudioConsole}
          className="min-h-[40px] px-4 py-2 text-xs font-semibold text-slate-100 bg-[#1a1e29] hover:bg-[#252a38] border border-[#2e3446] rounded-xl transition-colors whitespace-nowrap shrink-0"
        >
          Studio Console
        </button>
      </div>
    </header>
  );
};
