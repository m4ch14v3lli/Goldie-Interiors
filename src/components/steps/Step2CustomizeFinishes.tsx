import React, { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Lock,
  SlidersHorizontal,
} from 'lucide-react';
import {
  CABINET_MATERIALS,
  COUNTER_MATERIALS,
  CabinetMaterialId,
  CounterMaterialId,
  HARDWARE_FINISHES,
  HardwareFinishId,
  QuoteBreakdown,
  formatKES,
} from '../../data/catalog';

interface Step2CustomizeFinishesProps {
  wallLengthMeters: number;
  onChangeWallLength: (meters: number) => void;
  cabinetMaterialId: CabinetMaterialId;
  onSelectCabinetMaterial: (id: CabinetMaterialId) => void;
  counterMaterialId: CounterMaterialId;
  onSelectCounterMaterial: (id: CounterMaterialId) => void;
  hardwareFinishId: HardwareFinishId;
  onSelectHardwareFinish: (id: HardwareFinishId) => void;
  quote: QuoteBreakdown;
  leadUnlocked: boolean;
  onPrevStep: () => void;
  onNextStep: () => void;
}

type FinishTab = 'boards' | 'worktops' | 'hardware';

export const Step2CustomizeFinishes: React.FC<Step2CustomizeFinishesProps> = ({
  wallLengthMeters,
  onChangeWallLength,
  cabinetMaterialId,
  onSelectCabinetMaterial,
  counterMaterialId,
  onSelectCounterMaterial,
  hardwareFinishId,
  onSelectHardwareFinish,
  quote,
  leadUnlocked,
  onPrevStep,
  onNextStep,
}) => {
  const [activeTab, setActiveTab] = useState<FinishTab>('boards');

  const currentCab =
    CABINET_MATERIALS.find((c) => c.id === cabinetMaterialId) ||
    CABINET_MATERIALS[0];
  const currentCounter =
    COUNTER_MATERIALS.find((c) => c.id === counterMaterialId) ||
    COUNTER_MATERIALS[0];
  const currentHw =
    HARDWARE_FINISHES.find((h) => h.id === hardwareFinishId) ||
    HARDWARE_FINISHES[0];

  return (
    <div className="flex flex-col justify-between h-full">
      <div className="space-y-5">
        {/* Editorial Serif Heading */}
        <div className="pb-4 border-b border-[#dfd9cd]">
          <div className="flex items-center justify-between text-xs font-medium text-[#9a6b32]">
            <span>Chapter 02 of 04 · Material & Span Atelier</span>
            <span className="font-mono-tabular text-[#14532d] font-semibold">
              {quote.moduleCount} Units · ~{quote.boardCountSheets} Boards
            </span>
          </div>
          <h1 className="font-display text-2xl font-semibold text-[#181615] tracking-tight mt-1">
            Calibrate Span & Kenyan Finishes
          </h1>
          <p className="text-xs text-[#6b645c] mt-1 leading-relaxed">
            Slide the primary wall length and tap local Kenyan board, stone, and hardware swatches.
          </p>
        </div>

        {/* Module 1: Wall-Length Calibrator Card */}
        <div className="rounded-3xl bg-white border border-[#d8d0c3] overflow-hidden shadow-2xs">
          <div className="flex items-center justify-between px-4 py-3 bg-[#f8f5ef] border-b border-[#e4ded3]">
            <div className="flex items-center gap-2">
              <SlidersHorizontal className="w-3.5 h-3.5 text-[#14532d]" />
              <label
                htmlFor="studio-wall-slider"
                className="text-xs font-semibold text-[#181615]"
              >
                Primary Wall Span (2.0m – 6.0m)
              </label>
            </div>
            <span className="text-sm font-mono-tabular font-bold text-[#14532d]">
              {wallLengthMeters.toFixed(1)} Meters
            </span>
          </div>

          <div className="p-4 space-y-3">
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() =>
                  onChangeWallLength(
                    Math.max(2.0, Number((wallLengthMeters - 0.2).toFixed(1)))
                  )
                }
                className="min-h-[40px] px-3 rounded-xl bg-[#f4f1ea] hover:bg-[#e8e2d6] border border-[#d6cfc2] text-xs font-mono-tabular font-semibold text-[#181615] shrink-0 transition-colors"
              >
                -0.2m
              </button>

              <input
                id="studio-wall-slider"
                type="range"
                min={2.0}
                max={6.0}
                step={0.2}
                value={wallLengthMeters}
                onChange={(e) => onChangeWallLength(parseFloat(e.target.value))}
                className="w-full touch-slider"
              />

              <button
                type="button"
                onClick={() =>
                  onChangeWallLength(
                    Math.min(6.0, Number((wallLengthMeters + 0.2).toFixed(1)))
                  )
                }
                className="min-h-[40px] px-3 rounded-xl bg-[#f4f1ea] hover:bg-[#e8e2d6] border border-[#d6cfc2] text-xs font-mono-tabular font-semibold text-[#181615] shrink-0 transition-colors"
              >
                +0.2m
              </button>
            </div>

            <div className="grid grid-cols-4 gap-1.5 pt-1">
              {[2.4, 3.6, 4.8, 6.0].map((presetLen) => {
                const isCurrent = Math.abs(wallLengthMeters - presetLen) < 0.05;
                return (
                  <button
                    key={presetLen}
                    type="button"
                    onClick={() => onChangeWallLength(presetLen)}
                    className={`min-h-[32px] py-1 rounded-xl text-xs font-mono-tabular transition-colors ${
                      isCurrent
                        ? 'bg-[#14532d] text-white font-semibold'
                        : 'bg-[#f4f1ea] text-[#5c554d] hover:text-[#181615] border border-[#dcd5c7]'
                    }`}
                  >
                    {presetLen.toFixed(1)}m
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Module 2: Material Swatch Matrix Card */}
        <div className="rounded-3xl bg-white border border-[#d8d0c3] overflow-hidden shadow-2xs">
          {/* Segmented Category Selector */}
          <div className="grid grid-cols-3 bg-[#f8f5ef] border-b border-[#e4ded3] p-1.5 gap-1.5">
            <button
              type="button"
              onClick={() => setActiveTab('boards')}
              className={`min-h-[36px] px-2.5 py-1.5 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                activeTab === 'boards'
                  ? 'bg-[#181615] text-white shadow-2xs'
                  : 'text-[#6b645c] hover:text-[#181615]'
              }`}
            >
              Cabinet Board
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('worktops')}
              className={`min-h-[36px] px-2.5 py-1.5 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                activeTab === 'worktops'
                  ? 'bg-[#181615] text-white shadow-2xs'
                  : 'text-[#6b645c] hover:text-[#181615]'
              }`}
            >
              Worktop Slab
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('hardware')}
              className={`min-h-[36px] px-2.5 py-1.5 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                activeTab === 'hardware'
                  ? 'bg-[#181615] text-white shadow-2xs'
                  : 'text-[#6b645c] hover:text-[#181615]'
              }`}
            >
              Handle
            </button>
          </div>

          {/* Swatch Rows */}
          <div className="divide-y divide-[#ebe6dc]">
            {activeTab === 'boards' &&
              CABINET_MATERIALS.map((mat) => {
                const isSelected = mat.id === cabinetMaterialId;
                return (
                  <button
                    key={mat.id}
                    type="button"
                    onClick={() => onSelectCabinetMaterial(mat.id)}
                    className={`w-full text-left px-4 py-3.5 transition-colors flex items-center justify-between gap-3 ${
                      isSelected
                        ? 'bg-[#f3efe6]'
                        : 'bg-white hover:bg-[#faf8f4]'
                    }`}
                  >
                    <div className="flex items-center gap-3.5 min-w-0">
                      <span
                        className="w-10 h-10 rounded-2xl border-2 border-black/15 shrink-0 shadow-inner"
                        style={{
                          background: `linear-gradient(135deg, ${mat.swatchHex} 55%, ${mat.secondaryHex} 100%)`,
                        }}
                      />
                      <div className="min-w-0">
                        <div className="text-xs sm:text-sm font-bold text-[#181615] truncate">
                          {mat.name}
                        </div>
                        <div className="text-[11px] text-[#6b645c] mt-0.5 truncate">
                          <span>{mat.finishType}</span>
                          <span className="mx-1.5">·</span>
                          <span className="font-mono-tabular">{mat.brandCode}</span>
                        </div>
                      </div>
                    </div>

                    <div
                      className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 border ${
                        isSelected
                          ? 'bg-[#14532d] border-[#14532d] text-white'
                          : 'border-[#cfc7b8] text-transparent'
                      }`}
                    >
                      <Check className="w-3.5 h-3.5 stroke-[2.5]" />
                    </div>
                  </button>
                );
              })}

            {activeTab === 'worktops' &&
              COUNTER_MATERIALS.map((stone) => {
                const isSelected = stone.id === counterMaterialId;
                return (
                  <button
                    key={stone.id}
                    type="button"
                    onClick={() => onSelectCounterMaterial(stone.id)}
                    className={`w-full text-left px-4 py-3.5 transition-colors flex items-center justify-between gap-3 ${
                      isSelected
                        ? 'bg-[#f3efe6]'
                        : 'bg-white hover:bg-[#faf8f4]'
                    }`}
                  >
                    <div className="flex items-center gap-3.5 min-w-0">
                      <span
                        className="w-10 h-10 rounded-2xl border-2 border-black/15 shrink-0"
                        style={{
                          background: `linear-gradient(135deg, ${stone.swatchHex} 55%, ${stone.veinHex} 100%)`,
                        }}
                      />
                      <div className="min-w-0">
                        <div className="text-xs sm:text-sm font-bold text-[#181615] truncate">
                          {stone.name}
                        </div>
                        <div className="text-[11px] text-[#6b645c] mt-0.5 truncate">
                          <span>{stone.slabThickness}</span>
                          <span className="mx-1.5">·</span>
                          <span>{stone.description}</span>
                        </div>
                      </div>
                    </div>

                    <div
                      className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 border ${
                        isSelected
                          ? 'bg-[#14532d] border-[#14532d] text-white'
                          : 'border-[#cfc7b8] text-transparent'
                      }`}
                    >
                      <Check className="w-3.5 h-3.5 stroke-[2.5]" />
                    </div>
                  </button>
                );
              })}

            {activeTab === 'hardware' &&
              HARDWARE_FINISHES.map((hw) => {
                const isSelected = hw.id === hardwareFinishId;
                return (
                  <button
                    key={hw.id}
                    type="button"
                    onClick={() => onSelectHardwareFinish(hw.id)}
                    className={`w-full text-left px-4 py-3.5 transition-colors flex items-center justify-between gap-3 ${
                      isSelected
                        ? 'bg-[#f3efe6]'
                        : 'bg-white hover:bg-[#faf8f4]'
                    }`}
                  >
                    <div className="flex items-center gap-3.5 min-w-0">
                      <span
                        className="w-10 h-10 rounded-2xl border-2 border-black/15 shrink-0"
                        style={{ backgroundColor: hw.swatchHex }}
                      />
                      <div className="min-w-0">
                        <div className="text-xs sm:text-sm font-bold text-[#181615] truncate">
                          {hw.name}
                        </div>
                        <div className="text-[11px] text-[#6b645c] mt-0.5 truncate">
                          Soft-close European hinges & full-extension concealed runners
                        </div>
                      </div>
                    </div>

                    <div
                      className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 border ${
                        isSelected
                          ? 'bg-[#14532d] border-[#14532d] text-white'
                          : 'border-[#cfc7b8] text-transparent'
                      }`}
                    >
                      <Check className="w-3.5 h-3.5 stroke-[2.5]" />
                    </div>
                  </button>
                );
              })}
          </div>

          {/* Active Material Summary Bar */}
          <div className="px-4 py-2.5 bg-[#f8f5ef] border-t border-[#e4ded3] flex items-center justify-between text-[11px] text-[#6b645c]">
            <span>Specified Palette:</span>
            <span className="text-[#181615] font-semibold truncate">
              {currentCab.shortName} · {currentCounter.shortName} · {currentHw.name}
            </span>
          </div>
        </div>
      </div>

      {/* Consistent Pinned Footer */}
      <div className="pt-5 mt-6 border-t border-[#dfd9cd] flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={onPrevStep}
          className="min-h-[46px] px-4 py-2.5 rounded-2xl border border-[#cfc7b8] bg-white hover:bg-[#efeae0] text-xs font-semibold text-[#181615] transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Topology</span>
        </button>

        <button
          type="button"
          onClick={onNextStep}
          className="min-h-[46px] px-5 py-2.5 rounded-2xl bg-[#14532d] hover:bg-[#166534] active:scale-[0.99] text-xs sm:text-sm font-semibold text-white transition-all flex items-center justify-center gap-2 whitespace-nowrap shrink-0 shadow-md"
        >
          <Lock className="w-3.5 h-3.5" />
          <span>
            {leadUnlocked
              ? `View Estimate (${formatKES(quote.minKES)})`
              : 'Unlock KES Estimate'}
          </span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};
