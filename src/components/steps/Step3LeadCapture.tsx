import React from 'react';
import { ArrowLeft, ArrowRight, Lock, ShieldCheck, Sparkles } from 'lucide-react';
import {
  CabinetMaterialOption,
  CounterMaterialOption,
  HardwareFinishOption,
  KENYAN_ESTATES,
  LayoutOption,
  QuoteBreakdown,
} from '../../data/catalog';

interface Step3LeadCaptureProps {
  currentLayout: LayoutOption;
  wallLengthMeters: number;
  currentCabinetMat: CabinetMaterialOption;
  currentCounterMat: CounterMaterialOption;
  currentHardware: HardwareFinishOption;
  quote: QuoteBreakdown;
  clientName: string;
  onChangeClientName: (val: string) => void;
  clientWhatsapp: string;
  onChangeClientWhatsapp: (val: string) => void;
  clientEstate: string;
  onChangeClientEstate: (val: string) => void;
  formError: string;
  onFillDemoLead: () => void;
  onSubmitUnlock: (e: React.FormEvent) => void;
  onPrevStep: () => void;
}

export const Step3LeadCapture: React.FC<Step3LeadCaptureProps> = ({
  currentLayout,
  wallLengthMeters,
  currentCabinetMat,
  currentCounterMat,
  currentHardware,
  quote,
  clientName,
  onChangeClientName,
  clientWhatsapp,
  onChangeClientWhatsapp,
  clientEstate,
  onChangeClientEstate,
  formError,
  onFillDemoLead,
  onSubmitUnlock,
  onPrevStep,
}) => {
  return (
    <form
      onSubmit={onSubmitUnlock}
      className="flex flex-col justify-between h-full"
    >
      <div className="space-y-5">
        {/* Editorial Serif Heading */}
        <div className="pb-4 border-b border-[#dfd9cd]">
          <div className="flex items-center justify-between text-xs font-medium text-[#9a6b32]">
            <span>Chapter 03 of 04 · Client Quote Dossier</span>
            <span className="font-mono-tabular text-[#14532d] font-semibold">
              {quote.effectiveRunMeters}m Total Run
            </span>
          </div>
          <h1 className="font-display text-2xl font-semibold text-[#181615] tracking-tight mt-1">
            Unlock Your Tailored KES Range
          </h1>
          <p className="text-xs text-[#6b645c] mt-1 leading-relaxed">
            Enter your Name and WhatsApp number to unlock your bespoke project budget range and Bill of Quantities.
          </p>
        </div>

        {/* Module 1: Structured Project Dossier Summary */}
        <div className="rounded-3xl bg-white border border-[#d8d0c3] overflow-hidden shadow-2xs">
          <div className="flex items-center justify-between px-4 py-3 bg-[#f8f5ef] border-b border-[#e4ded3]">
            <div className="flex items-center gap-2">
              <Lock className="w-3.5 h-3.5 text-[#14532d]" />
              <span className="text-xs font-semibold text-[#181615]">
                Configured Joinery Dossier
              </span>
            </div>
            <button
              type="button"
              onClick={onFillDemoLead}
              className="min-h-[30px] px-3 py-1 rounded-xl bg-white hover:bg-[#efeae0] border border-[#d6cfc2] text-[11px] font-semibold text-[#14532d] transition-colors whitespace-nowrap shrink-0"
            >
              Auto-Fill Demo
            </button>
          </div>

          <div className="divide-y divide-[#ebe6dc] text-xs">
            <div className="px-4 py-2.5 flex items-center justify-between">
              <span className="text-[#6b645c]">Layout Topology</span>
              <span className="font-semibold text-[#181615]">
                {currentLayout.name} ({wallLengthMeters.toFixed(1)}m · {quote.moduleCount} Units)
              </span>
            </div>
            <div className="px-4 py-2.5 flex items-center justify-between">
              <span className="text-[#6b645c]">Board Specification</span>
              <span className="font-semibold text-[#181615]">
                {currentCabinetMat.name}
              </span>
            </div>
            <div className="px-4 py-2.5 flex items-center justify-between">
              <span className="text-[#6b645c]">Stone & Hardware</span>
              <span className="font-semibold text-[#181615]">
                {currentCounterMat.shortName} · {currentHardware.name}
              </span>
            </div>
            <div className="px-4 py-3 bg-[#f8f5ef] flex items-center justify-between">
              <span className="text-[#6b645c] font-medium">Estimated Budget Range</span>
              <span className="font-mono-tabular font-bold text-[#14532d]">
                KES •••,000 – KES •••,000
              </span>
            </div>
          </div>
        </div>

        {/* Module 2: Client Registration Fields */}
        <div className="rounded-3xl bg-white border border-[#d8d0c3] p-4 sm:p-5 space-y-3.5 shadow-2xs">
          <div>
            <label
              htmlFor="studio-client-name"
              className="block text-xs font-semibold text-[#181615] mb-1.5"
            >
              Client Full Name
            </label>
            <input
              id="studio-client-name"
              type="text"
              required
              value={clientName}
              onChange={(e) => onChangeClientName(e.target.value)}
              placeholder="e.g. Wanjiku Mwangi"
              className="w-full h-11 px-3.5 rounded-xl bg-[#faf8f4] border border-[#d6cfc2] text-sm text-[#181615] placeholder:text-[#9c9488] focus:outline-none focus:border-[#14532d] transition-colors"
            />
          </div>

          <div>
            <label
              htmlFor="studio-client-whatsapp"
              className="block text-xs font-semibold text-[#181615] mb-1.5"
            >
              WhatsApp Number (Kenya)
            </label>
            <input
              id="studio-client-whatsapp"
              type="tel"
              required
              value={clientWhatsapp}
              onChange={(e) => onChangeClientWhatsapp(e.target.value)}
              placeholder="+254 712 345 678"
              className="w-full h-11 px-3.5 rounded-xl bg-[#faf8f4] border border-[#d6cfc2] text-sm text-[#181615] font-mono-tabular placeholder:text-[#9c9488] focus:outline-none focus:border-[#14532d] transition-colors"
            />
          </div>

          <div>
            <label
              htmlFor="studio-client-estate"
              className="block text-xs font-semibold text-[#181615] mb-1.5"
            >
              Project Location / Neighborhood
            </label>
            <select
              id="studio-client-estate"
              value={clientEstate}
              onChange={(e) => onChangeClientEstate(e.target.value)}
              className="w-full h-11 px-3 rounded-xl bg-[#faf8f4] border border-[#d6cfc2] text-sm text-[#181615] focus:outline-none focus:border-[#14532d] transition-colors"
            >
              {KENYAN_ESTATES.map((estate) => (
                <option key={estate} value={estate}>
                  {estate}
                </option>
              ))}
            </select>
          </div>

          {formError && (
            <p className="text-xs font-semibold text-rose-600">{formError}</p>
          )}

          <div className="flex items-center gap-2 text-[11px] text-[#6b645c] pt-1">
            <ShieldCheck className="w-4 h-4 text-[#14532d] shrink-0" />
            <span>
              Protects workshop trade pricing from competitor scraping. Unlocks immediately in browser.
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
          <span>Finishes</span>
        </button>

        <button
          type="submit"
          className="min-h-[46px] px-5 py-2.5 rounded-2xl bg-[#14532d] hover:bg-[#166534] active:scale-[0.99] text-xs sm:text-sm font-semibold text-white transition-all flex items-center justify-center gap-2 whitespace-nowrap shrink-0 shadow-md"
        >
          <Sparkles className="w-4 h-4" />
          <span>Unlock Project Estimate</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </form>
  );
};
