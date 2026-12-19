import React, { useState } from 'react';
import { X, Check, RotateCcw, Building2, Users } from 'lucide-react';
import {
  CapturedLead,
  DEFAULT_WHITE_LABEL,
  WhiteLabelConfig,
  formatKES,
} from '../data/catalog';

interface WhiteLabelModalProps {
  isOpen: boolean;
  onClose: () => void;
  config: WhiteLabelConfig;
  onSaveConfig: (next: WhiteLabelConfig) => void;
  capturedLeads: CapturedLead[];
}

export const WhiteLabelModal: React.FC<WhiteLabelModalProps> = ({
  isOpen,
  onClose,
  config,
  onSaveConfig,
  capturedLeads,
}) => {
  const [draft, setDraft] = useState<WhiteLabelConfig>(config);
  const [activeTab, setActiveTab] = useState<'branding' | 'leads'>('branding');

  if (!isOpen) return null;

  const handleApply = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveConfig(draft);
    onClose();
  };

  const handleReset = () => {
    setDraft(DEFAULT_WHITE_LABEL);
    onSaveConfig(DEFAULT_WHITE_LABEL);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-2.5 sm:p-4 bg-black/50"
      role="dialog"
      aria-modal="true"
      aria-labelledby="studio-settings-title"
    >
      <div className="w-full max-w-lg max-h-[92dvh] overflow-y-auto rounded-2xl sm:rounded-3xl bg-[#faf8f4] border border-[#d6cfc2] text-[#181615] shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-4 sm:px-6 py-3 sm:py-4 bg-white border-b border-[#e4ded3]">
          <div className="min-w-0 pr-2">
            <h2
              id="studio-settings-title"
              className="font-display text-base sm:text-lg font-semibold text-[#181615] tracking-tight truncate"
            >
              White-Label Studio Partner Console
            </h2>
            <p className="text-[11px] sm:text-xs text-[#6b645c] mt-0.5">
              Customize brand identity, KES rate factors & captured WhatsApp leads
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[38px] min-w-[38px] sm:min-h-[44px] sm:min-w-[44px] flex items-center justify-center rounded-xl text-[#6b645c] hover:text-[#181615] hover:bg-[#efeae0] transition-colors shrink-0"
            aria-label="Close Studio Settings"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Interactive Tab Selector */}
        <div className="px-4 sm:px-6 pt-2.5 sm:pt-3 bg-white border-b border-[#e4ded3] flex items-center gap-1.5 sm:gap-2 overflow-x-auto">
          <button
            type="button"
            onClick={() => setActiveTab('branding')}
            className={`min-h-[36px] sm:min-h-[40px] px-2.5 sm:px-3.5 py-1.5 sm:py-2 text-[11px] sm:text-xs font-semibold rounded-t-xl border-b-2 transition-colors flex items-center gap-1.5 sm:gap-2 whitespace-nowrap shrink-0 ${
              activeTab === 'branding'
                ? 'border-[#14532d] text-[#14532d] bg-[#f4f1ea]'
                : 'border-transparent text-[#6b645c] hover:text-[#181615]'
            }`}
          >
            <Building2 className="w-3.5 h-3.5" />
            <span>Brand & KES Pricing Rates</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('leads')}
            className={`min-h-[36px] sm:min-h-[40px] px-2.5 sm:px-3.5 py-1.5 sm:py-2 text-[11px] sm:text-xs font-semibold rounded-t-xl border-b-2 transition-colors flex items-center gap-1.5 sm:gap-2 whitespace-nowrap shrink-0 ${
              activeTab === 'leads'
                ? 'border-[#14532d] text-[#14532d] bg-[#f4f1ea]'
                : 'border-transparent text-[#6b645c] hover:text-[#181615]'
            }`}
          >
            <Users className="w-3.5 h-3.5" />
            <span>Captured Leads ({capturedLeads.length})</span>
          </button>
        </div>

        {activeTab === 'branding' ? (
          <form onSubmit={handleApply} className="p-4 sm:p-6 space-y-3 sm:space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block text-xs font-semibold text-[#181615] mb-1.5">
                  Workshop / Studio Brand Name
                </label>
                <input
                  type="text"
                  required
                  value={draft.studioName}
                  onChange={(e) =>
                    setDraft({ ...draft, studioName: e.target.value })
                  }
                  className="w-full h-11 px-3 rounded-xl bg-white border border-[#d6cfc2] text-sm text-[#181615] focus:outline-none focus:border-[#14532d]"
                  placeholder="e.g. KaziSpace Joinery"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#181615] mb-1.5">
                  WhatsApp Sales Number (254...)
                </label>
                <input
                  type="text"
                  required
                  value={draft.whatsappNumber}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      whatsappNumber: e.target.value.replace(/[^0-9]/g, ''),
                    })
                  }
                  className="w-full h-11 px-3 rounded-xl bg-white border border-[#d6cfc2] text-sm text-[#181615] font-mono-tabular focus:outline-none focus:border-[#14532d]"
                  placeholder="254712345678"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#181615] mb-1.5">
                Showroom Location & Tagline
              </label>
              <input
                type="text"
                value={draft.cityTag}
                onChange={(e) => setDraft({ ...draft, cityTag: e.target.value })}
                className="w-full h-11 px-3 rounded-xl bg-white border border-[#d6cfc2] text-sm text-[#181615] focus:outline-none focus:border-[#14532d]"
                placeholder="Nairobi · Industrial Area & Westlands Showroom"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
              <div>
                <div className="flex items-center justify-between text-xs mb-1">
                  <span className="text-[#181615] font-semibold">
                    Workshop Price Index
                  </span>
                  <span className="font-mono-tabular font-bold text-[#14532d]">
                    {Math.round(draft.baseRateFactor * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0.75}
                  max={1.45}
                  step={0.05}
                  value={draft.baseRateFactor}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      baseRateFactor: parseFloat(e.target.value),
                    })
                  }
                  className="w-full touch-slider"
                />
                <p className="text-[11px] text-[#6b645c]">
                  Scales all PG Bison & stone linear meter rates
                </p>
              </div>

              <div>
                <div className="flex items-center justify-between text-xs mb-1">
                  <span className="text-[#181615] font-semibold">
                    Ballpark Range Spread
                  </span>
                  <span className="font-mono-tabular font-bold text-[#14532d]">
                    ±{Math.round(draft.rangeSpreadPercent / 2)}%
                  </span>
                </div>
                <input
                  type="range"
                  min={10}
                  max={26}
                  step={2}
                  value={draft.rangeSpreadPercent}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      rangeSpreadPercent: parseInt(e.target.value, 10),
                    })
                  }
                  className="w-full touch-slider"
                />
                <p className="text-[11px] text-[#6b645c]">
                  Protects exact margin from competitor price-shopping
                </p>
              </div>
            </div>

            <div className="flex items-center justify-between gap-3 pt-4 border-t border-[#e4ded3]">
              <button
                type="button"
                onClick={handleReset}
                className="min-h-[44px] px-3.5 py-2 rounded-xl border border-[#cfc7b8] bg-white hover:bg-[#efeae0] text-xs font-semibold text-[#181615] transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset Defaults</span>
              </button>

              <button
                type="submit"
                className="min-h-[44px] px-5 py-2 rounded-xl bg-[#14532d] hover:bg-[#166534] text-xs font-semibold text-white transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0"
              >
                <Check className="w-4 h-4" />
                <span>Save Studio Profile</span>
              </button>
            </div>
          </form>
        ) : (
          <div className="p-6 max-h-[360px] overflow-y-auto space-y-3">
            {capturedLeads.length === 0 ? (
              <div className="py-10 text-center">
                <p className="text-sm font-semibold text-[#181615]">
                  No unlocked leads in this session yet
                </p>
                <p className="text-xs text-[#6b645c] mt-1">
                  Complete Chapter 03 (Client Quote Dossier) to test lead capture
                </p>
              </div>
            ) : (
              capturedLeads.map((lead) => (
                <div
                  key={lead.id}
                  className="p-4 rounded-2xl bg-white border border-[#d8d0c3] space-y-1.5"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-bold text-[#181615]">
                      {lead.fullName}
                    </span>
                    <span className="text-xs font-mono-tabular font-bold text-[#14532d]">
                      {formatKES(lead.minKES)} – {formatKES(lead.maxKES)}
                    </span>
                  </div>
                  <div className="text-xs text-[#6b645c]">
                    <span>WhatsApp: {lead.whatsapp}</span>
                    <span className="mx-1.5">·</span>
                    <span>{lead.estate}</span>
                    <span className="mx-1.5">·</span>
                    <span>{lead.createdAt}</span>
                  </div>
                  <div className="text-xs text-[#181615] pt-1.5 border-t border-[#ebe6dc]">
                    <span>{lead.layoutName}</span>
                    <span className="mx-1.5">·</span>
                    <span className="font-mono-tabular">
                      {lead.wallLengthMeters.toFixed(1)}m
                    </span>
                    <span className="mx-1.5">·</span>
                    <span>{lead.cabinetMaterialName}</span>
                    <span className="mx-1.5">·</span>
                    <span>{lead.counterMaterialName}</span>
                  </div>
                </div>
              ))
            )}
          </div>
        )}
      </div>
    </div>
  );
};
