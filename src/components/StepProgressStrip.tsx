import React from 'react';
import { StepNumber } from './TopHeader';
import { Sliders } from 'lucide-react';

interface StepProgressStripProps {
  studioName: string;
  cityTag: string;
  currentStep: StepNumber;
  leadUnlocked: boolean;
  onSelectStep: (step: StepNumber) => void;
  onOpenStudioConsole: () => void;
}

const STEPS: { num: StepNumber; index: string; title: string }[] = [
  { num: 1, index: '01', title: 'Topology' },
  { num: 2, index: '02', title: 'Finishes' },
  { num: 3, index: '03', title: 'Dossier' },
  { num: 4, index: '04', title: 'Estimate' },
];

export const StepProgressStrip: React.FC<StepProgressStripProps> = ({
  studioName,
  cityTag,
  currentStep,
  leadUnlocked,
  onSelectStep,
  onOpenStudioConsole,
}) => {
  return (
    <div className="space-y-3.5">
      {/* Studio Brand Identity Row */}
      <div className="flex items-center justify-between gap-3">
        <div>
          <span className="font-display text-lg sm:text-xl font-semibold tracking-tight text-[#181615]">
            {studioName}
          </span>
          <p className="text-[11px] text-[#6b645c] leading-tight mt-0.5">
            {cityTag}
          </p>
        </div>

        <button
          type="button"
          onClick={onOpenStudioConsole}
          className="min-h-[38px] px-3 py-1.5 rounded-xl bg-[#ece7dd] hover:bg-[#e2dbce] border border-[#d6cfc2] text-xs font-semibold text-[#2b2724] transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0"
          title="Open White-Label Studio Partner Console"
        >
          <Sliders className="w-3.5 h-3.5 text-[#14532d]" />
          <span>Partner Console</span>
        </button>
      </div>

      {/* 4-Step Editorial Chapter Bar */}
      <div className="grid grid-cols-4 gap-1.5 p-1.5 rounded-2xl bg-[#ebe6dc] border border-[#dcd5c7]">
        {STEPS.map((s) => {
          const isActive = currentStep === s.num;
          const isCompleted =
            s.num < currentStep || (s.num === 4 && leadUnlocked);
          return (
            <button
              key={s.num}
              type="button"
              onClick={() => onSelectStep(s.num)}
              className={`min-h-[40px] px-2 py-1.5 rounded-xl text-xs transition-all flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 truncate ${
                isActive
                  ? 'bg-[#14532d] text-white font-semibold shadow-sm'
                  : isCompleted
                  ? 'bg-white/80 text-[#181615] font-medium hover:bg-white'
                  : 'text-[#6b645c] hover:text-[#181615] hover:bg-white/50'
              }`}
            >
              <span
                className={`font-mono-tabular text-[11px] ${
                  isActive ? 'text-emerald-200' : 'text-[#8c7b65]'
                }`}
              >
                {s.index}.
              </span>
              <span>{s.title}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
};
