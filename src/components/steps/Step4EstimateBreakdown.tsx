import React from 'react';
import {
  ArrowLeft,
  Camera,
  Check,
  Copy,
  MessageSquare,
} from 'lucide-react';
import {
  CABINET_MATERIALS,
  CabinetMaterialId,
  CabinetMaterialOption,
  CounterMaterialOption,
  HardwareFinishOption,
  LayoutOption,
  QuoteBreakdown,
  WhiteLabelConfig,
  formatKES,
} from '../../data/catalog';

interface Step4EstimateBreakdownProps {
  clientName: string;
  clientEstate: string;
  currentLayout: LayoutOption;
  wallLengthMeters: number;
  cabinetMaterialId: CabinetMaterialId;
  onSelectCabinetMaterial: (id: CabinetMaterialId) => void;
  currentCabinetMat: CabinetMaterialOption;
  currentCounterMat: CounterMaterialOption;
  currentHardware: HardwareFinishOption;
  quote: QuoteBreakdown;
  whiteLabel: WhiteLabelConfig;
  whatsappDeepLink: string;
  onCopySpecSummary: () => void;
  onCaptureSnapshot: () => void;
  onBackToCustomize: () => void;
}

export const Step4EstimateBreakdown: React.FC<Step4EstimateBreakdownProps> = ({
  clientName,
  clientEstate,
  currentLayout,
  wallLengthMeters,
  cabinetMaterialId,
  onSelectCabinetMaterial,
  currentCabinetMat,
  currentCounterMat,
  currentHardware,
  quote,
  whiteLabel,
  whatsappDeepLink,
  onCopySpecSummary,
  onCaptureSnapshot,
  onBackToCustomize,
}) => {
  return (
    <div className="flex flex-col justify-between h-full">
      <div className="space-y-5">
        {/* Editorial Serif Heading */}
        <div className="pb-4 border-b border-[#dfd9cd]">
          <div className="flex items-center justify-between text-xs font-medium text-[#14532d]">
            <span>Chapter 04 of 04 · Project Bill of Quantities</span>
            <span className="font-mono-tabular font-semibold">
              Lead Time: {whiteLabel.fabricationWeeks}
            </span>
          </div>
          <h1 className="font-display text-2xl font-semibold text-[#181615] tracking-tight mt-1">
            Tailored Ballpark Budget
          </h1>
          <p className="text-xs text-[#6b645c] mt-1">
            <span>Prepared for {clientName || 'Valued Client'}</span>
            <span className="mx-1.5">·</span>
            <span>{clientEstate}</span>
          </p>
        </div>

        {/* Module 1: Unlocked KES Range & Live Board Comparison */}
        <div className="rounded-3xl bg-white border-2 border-[#14532d]/30 overflow-hidden shadow-sm">
          <div className="p-5 bg-[#f3efe6] border-b border-[#dfd9cd]">
            <div className="text-[11px] font-medium text-[#6b645c]">
              Estimated Project Budget (Supply, CNC Cutting & Nairobi Fitting)
            </div>
            <div className="text-2xl font-bold text-[#14532d] font-mono-tabular tracking-tight mt-1">
              {formatKES(quote.minKES)} – {formatKES(quote.maxKES)}
            </div>
            <div className="text-xs text-[#4f4943] mt-1.5">
              <span>{currentLayout.name}</span>
              <span className="mx-1.5 text-[#8c8275]">·</span>
              <span className="font-mono-tabular">
                {wallLengthMeters.toFixed(1)}m Wall ({quote.moduleCount} Units)
              </span>
              <span className="mx-1.5 text-[#8c8275]">·</span>
              <span>{currentCabinetMat.shortName}</span>
            </div>
          </div>

          <div className="p-4 bg-white space-y-2">
            <div className="text-[11px] font-medium text-[#6b645c]">
              Switch Board Finish to Compare Live KES Impact:
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              {CABINET_MATERIALS.map((mat) => {
                const active = mat.id === cabinetMaterialId;
                return (
                  <button
                    key={mat.id}
                    type="button"
                    onClick={() => onSelectCabinetMaterial(mat.id)}
                    className={`min-h-[36px] px-2.5 py-1.5 rounded-xl border text-xs transition-colors flex items-center gap-2 whitespace-nowrap shrink-0 ${
                      active
                        ? 'bg-[#14532d] border-[#14532d] text-white font-semibold'
                        : 'bg-[#faf8f4] border-[#dcd5c7] text-[#4f4943] hover:text-[#181615]'
                    }`}
                  >
                    <span
                      className="w-3 h-3 rounded-full border border-black/20 shrink-0"
                      style={{ backgroundColor: mat.swatchHex }}
                    />
                    <span className="truncate">{mat.shortName}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Module 2: Aligned 4-Line Bill of Quantities Table */}
        <div className="rounded-3xl bg-white border border-[#d8d0c3] overflow-hidden shadow-2xs">
          <div className="flex items-center justify-between px-4 py-3 bg-[#f8f5ef] border-b border-[#e4ded3] text-xs">
            <span className="font-semibold text-[#181615]">
              Bill of Quantities Breakdown
            </span>
            <span className="font-mono-tabular text-[#6b645c]">
              Midpoint: {formatKES(quote.midpointKES)}
            </span>
          </div>

          <div className="divide-y divide-[#ebe6dc] text-xs">
            <div className="px-4 py-3 flex items-center justify-between gap-3">
              <div>
                <div className="font-semibold text-[#181615]">
                  01. PG Bison Carcass & Fronts
                </div>
                <div className="text-[11px] text-[#6b645c]">
                  ~{quote.boardCountSheets} sheets (18mm) + 2mm laser PVC edging
                </div>
              </div>
              <span className="font-mono-tabular font-semibold text-[#181615] shrink-0">
                {formatKES(quote.carcassAndFrontsKES)}
              </span>
            </div>

            <div className="px-4 py-3 flex items-center justify-between gap-3">
              <div>
                <div className="font-semibold text-[#181615]">
                  02. {currentCounterMat.name}
                </div>
                <div className="text-[11px] text-[#6b645c]">
                  {quote.countertopLengthMeters}m slab · {currentCounterMat.slabThickness}
                </div>
              </div>
              <span className="font-mono-tabular font-semibold text-[#181615] shrink-0">
                {formatKES(quote.countertopSlabKES)}
              </span>
            </div>

            <div className="px-4 py-3 flex items-center justify-between gap-3">
              <div>
                <div className="font-semibold text-[#181615]">
                  03. Soft-Close Hardware Package
                </div>
                <div className="text-[11px] text-[#6b645c]">
                  {currentHardware.name} + concealed runners & hinges
                </div>
              </div>
              <span className="font-mono-tabular font-semibold text-[#181615] shrink-0">
                {formatKES(quote.hardwarePackageKES)}
              </span>
            </div>

            <div className="px-4 py-3 flex items-center justify-between gap-3">
              <div>
                <div className="font-semibold text-[#181615]">
                  04. CNC Cutting, Delivery & Site Fitting
                </div>
                <div className="text-[11px] text-[#6b645c]">
                  Workshop fabrication & installation in {clientEstate}
                </div>
              </div>
              <span className="font-mono-tabular font-semibold text-[#181615] shrink-0">
                {formatKES(quote.installationAndDeliveryKES)}
              </span>
            </div>
          </div>

          {/* Export Utility Strip */}
          <div className="grid grid-cols-2 gap-2 p-3 bg-[#f8f5ef] border-t border-[#e4ded3]">
            <button
              type="button"
              onClick={onCopySpecSummary}
              className="min-h-[38px] px-3 py-1.5 rounded-xl bg-white hover:bg-[#efeae0] border border-[#d6cfc2] text-xs font-semibold text-[#181615] transition-colors flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0"
            >
              <Copy className="w-3.5 h-3.5 text-[#14532d]" />
              <span>Copy BOQ Spec</span>
            </button>
            <button
              type="button"
              onClick={onCaptureSnapshot}
              className="min-h-[38px] px-3 py-1.5 rounded-xl bg-white hover:bg-[#efeae0] border border-[#d6cfc2] text-xs font-semibold text-[#181615] transition-colors flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0"
            >
              <Camera className="w-3.5 h-3.5 text-[#14532d]" />
              <span>Save 3D PNG</span>
            </button>
          </div>
        </div>
      </div>

      {/* Consistent Pinned Footer */}
      <div className="pt-5 mt-6 border-t border-[#dfd9cd] flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBackToCustomize}
          className="min-h-[46px] px-4 py-2.5 rounded-2xl border border-[#cfc7b8] bg-white hover:bg-[#efeae0] text-xs font-semibold text-[#181615] transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Edit Specs</span>
        </button>

        <a
          href={whatsappDeepLink}
          target="_blank"
          rel="noopener noreferrer"
          className="min-h-[46px] px-5 py-2.5 rounded-2xl bg-[#14532d] hover:bg-[#166534] text-xs sm:text-sm font-semibold text-white transition-colors flex items-center justify-center gap-2 whitespace-nowrap shrink-0 shadow-md"
        >
          <MessageSquare className="w-4 h-4" />
          <span>Book Site Visit on WhatsApp</span>
          <Check className="w-4 h-4" />
        </a>
      </div>
    </div>
  );
};
