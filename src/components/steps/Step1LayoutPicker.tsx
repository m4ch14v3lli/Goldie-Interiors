import React from 'react';
import { ArrowRight, ChevronLeft, ChevronRight, Layers } from 'lucide-react';
import { LAYOUT_OPTIONS, LayoutId, LayoutOption } from '../../data/catalog';

interface Step1LayoutPickerProps {
  selectedLayoutId: LayoutId;
  onSelectLayout: (id: LayoutId) => void;
  onPrevLayout: () => void;
  onNextLayout: () => void;
  onNextStep: () => void;
}

function StudioBlueprintDiagram({ layout }: { layout: LayoutOption }) {
  const strokeColor = '#14532d';
  const fillColor = 'rgba(20, 83, 45, 0.12)';
  const gridColor = 'rgba(122, 112, 102, 0.16)';

  return (
    <div className="relative w-full h-44 rounded-2xl bg-[#f4f1ea] border border-[#dcd5c7] flex items-center justify-center overflow-hidden p-4">
      <svg
        viewBox="0 0 240 130"
        className="w-full h-full max-w-[260px]"
        aria-label={`${layout.name} architectural floorplan diagram`}
      >
        {/* Subtle Architectural Grid Lines */}
        <line x1="20" y1="20" x2="220" y2="20" stroke={gridColor} strokeWidth="1" />
        <line x1="20" y1="65" x2="220" y2="65" stroke={gridColor} strokeWidth="1" />
        <line x1="20" y1="110" x2="220" y2="110" stroke={gridColor} strokeWidth="1" />
        <line x1="40" y1="10" x2="40" y2="120" stroke={gridColor} strokeWidth="1" />
        <line x1="120" y1="10" x2="120" y2="120" stroke={gridColor} strokeWidth="1" />
        <line x1="200" y1="10" x2="200" y2="120" stroke={gridColor} strokeWidth="1" />

        {layout.id === 'l-shape' && (
          <>
            <path
              d="M40 24 H196 V52 H74 V106 H40 Z"
              fill={fillColor}
              stroke={strokeColor}
              strokeWidth="2.2"
              strokeLinejoin="round"
            />
            <line x1="74" y1="24" x2="74" y2="52" stroke={strokeColor} strokeWidth="1.2" strokeDasharray="2 2" />
            <line x1="114" y1="24" x2="114" y2="52" stroke={strokeColor} strokeWidth="1.2" strokeDasharray="2 2" />
            <line x1="154" y1="24" x2="154" y2="52" stroke={strokeColor} strokeWidth="1.2" strokeDasharray="2 2" />
            <circle cx="134" cy="38" r="5" fill="none" stroke={strokeColor} strokeWidth="1.6" />
            <rect x="47" y="66" width="20" height="26" rx="2" fill="none" stroke={strokeColor} strokeWidth="1.6" />
            <text x="120" y="15" fill="#5c554d" fontSize="9" textAnchor="middle" fontFamily="monospace">
              {layout.defaultLength.toFixed(1)}m Main Wall Run
            </text>
          </>
        )}

        {layout.id === 'u-shape' && (
          <>
            <path
              d="M36 22 H204 V106 H172 V50 H68 V106 H36 Z"
              fill={fillColor}
              stroke={strokeColor}
              strokeWidth="2.2"
              strokeLinejoin="round"
            />
            <circle cx="120" cy="36" r="5" fill="none" stroke={strokeColor} strokeWidth="1.6" />
            <rect x="43" y="66" width="18" height="24" rx="2" fill="none" stroke={strokeColor} strokeWidth="1.5" />
            <rect x="179" y="66" width="18" height="24" rx="2" fill="none" stroke={strokeColor} strokeWidth="1.5" />
            <text x="120" y="15" fill="#5c554d" fontSize="9" textAnchor="middle" fontFamily="monospace">
              {layout.defaultLength.toFixed(1)}m Center + Twin Wings
            </text>
          </>
        )}

        {layout.id === 'island' && (
          <>
            <rect
              x="34"
              y="22"
              width="172"
              height="26"
              rx="3"
              fill={fillColor}
              stroke={strokeColor}
              strokeWidth="2.2"
            />
            <rect
              x="64"
              y="68"
              width="112"
              height="28"
              rx="3"
              fill={fillColor}
              stroke={strokeColor}
              strokeWidth="2.2"
            />
            <circle cx="120" cy="35" r="5" fill="none" stroke={strokeColor} strokeWidth="1.6" />
            <circle cx="88" cy="106" r="4" fill={strokeColor} />
            <circle cx="120" cy="106" r="4" fill={strokeColor} />
            <circle cx="152" cy="106" r="4" fill={strokeColor} />
            <text x="120" y="15" fill="#5c554d" fontSize="9" textAnchor="middle" fontFamily="monospace">
              {layout.defaultLength.toFixed(1)}m Main Wall + Waterfall Island
            </text>
          </>
        )}

        {layout.id === 'wardrobe' && (
          <>
            <rect
              x="34"
              y="22"
              width="172"
              height="26"
              rx="3"
              fill={fillColor}
              stroke={strokeColor}
              strokeWidth="2.2"
            />
            <line x1="68" y1="22" x2="68" y2="48" stroke={strokeColor} strokeWidth="1.5" />
            <line x1="102" y1="22" x2="102" y2="48" stroke={strokeColor} strokeWidth="1.5" />
            <line x1="138" y1="22" x2="138" y2="48" stroke={strokeColor} strokeWidth="1.5" />
            <line x1="172" y1="22" x2="172" y2="48" stroke={strokeColor} strokeWidth="1.5" />
            <rect
              x="80"
              y="70"
              width="80"
              height="26"
              rx="3"
              fill={fillColor}
              stroke={strokeColor}
              strokeWidth="1.8"
            />
            <text x="120" y="15" fill="#5c554d" fontSize="9" textAnchor="middle" fontFamily="monospace">
              {layout.defaultLength.toFixed(1)}m Dressing Run + Center Chest
            </text>
          </>
        )}
      </svg>
    </div>
  );
}

export const Step1LayoutPicker: React.FC<Step1LayoutPickerProps> = ({
  selectedLayoutId,
  onSelectLayout,
  onPrevLayout,
  onNextLayout,
  onNextStep,
}) => {
  const activeIndex = Math.max(
    0,
    LAYOUT_OPTIONS.findIndex((l) => l.id === selectedLayoutId)
  );
  const totalCount = LAYOUT_OPTIONS.length;
  const activeLayout: LayoutOption = LAYOUT_OPTIONS[activeIndex];
  const prevLayout =
    LAYOUT_OPTIONS[(activeIndex - 1 + totalCount) % totalCount];
  const nextLayout = LAYOUT_OPTIONS[(activeIndex + 1) % totalCount];

  return (
    <div className="flex flex-col justify-between h-full">
      <div className="space-y-5">
        {/* Editorial Serif Heading */}
        <div className="pb-4 border-b border-[#dfd9cd]">
          <div className="flex items-center justify-between text-xs font-medium text-[#9a6b32]">
            <span>Chapter 01 of 04 · Architectural Topology</span>
            <span className="font-mono-tabular text-[#14532d] font-semibold">
              0{activeIndex + 1} / 0{totalCount}
            </span>
          </div>
          <h1 className="font-display text-2xl font-semibold text-[#181615] tracking-tight mt-1">
            Select Joinery Topology
          </h1>
          <p className="text-xs text-[#6b645c] mt-1 leading-relaxed">
            Use the Previous and Next arrows to cycle through our pre-engineered 3D architectural scenes.
          </p>
        </div>

        {/* Arrow-Driven Editorial Showcase Card */}
        <div className="rounded-3xl bg-white border border-[#d8d0c3] overflow-hidden shadow-sm">
          {/* Top Carousel Arrow Bar */}
          <div className="flex items-center justify-between px-4 py-3 bg-[#f8f5ef] border-b border-[#e4ded3]">
            <button
              type="button"
              onClick={onPrevLayout}
              className="min-h-[42px] px-3.5 py-2 rounded-xl bg-white hover:bg-[#efeae0] border border-[#d6cfc2] text-xs font-semibold text-[#181615] transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0 shadow-2xs"
              aria-label={`Previous layout: ${prevLayout.name}`}
            >
              <ChevronLeft className="w-4 h-4 text-[#14532d]" />
              <span>Prev</span>
            </button>

            <div className="text-center px-2">
              <div className="text-[11px] font-medium text-[#9a6b32]">
                {activeLayout.category} Collection
              </div>
              <h2 className="font-display text-lg font-semibold text-[#181615] tracking-tight">
                {activeLayout.name}
              </h2>
            </div>

            <button
              type="button"
              onClick={onNextLayout}
              className="min-h-[42px] px-3.5 py-2 rounded-xl bg-white hover:bg-[#efeae0] border border-[#d6cfc2] text-xs font-semibold text-[#181615] transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0 shadow-2xs"
              aria-label={`Next layout: ${nextLayout.name}`}
            >
              <span>Next</span>
              <ChevronRight className="w-4 h-4 text-[#14532d]" />
            </button>
          </div>

          {/* Card Body */}
          <div className="p-5 space-y-4">
            <StudioBlueprintDiagram layout={activeLayout} />

            <p className="text-xs text-[#4f4943] leading-relaxed">
              {activeLayout.summary}
            </p>

            {/* 4-Cell Architectural Dimension Matrix */}
            <div className="grid grid-cols-2 gap-px bg-[#dfd9cd] rounded-2xl overflow-hidden border border-[#dfd9cd]">
              <div className="p-3 bg-[#faf8f4]">
                <div className="text-[11px] text-[#7a7066]">Default Wall Span</div>
                <div className="text-xs font-bold text-[#181615] font-mono-tabular mt-0.5">
                  {activeLayout.defaultLength.toFixed(1)} Meters
                </div>
              </div>
              <div className="p-3 bg-[#faf8f4]">
                <div className="text-[11px] text-[#7a7066]">Modular Bay Grid</div>
                <div className="text-xs font-bold text-[#181615] font-mono-tabular mt-0.5">
                  600mm Standard
                </div>
              </div>
              <div className="p-3 bg-[#faf8f4]">
                <div className="text-[11px] text-[#7a7066]">Joinery Height</div>
                <div className="text-xs font-bold text-[#181615] font-mono-tabular mt-0.5">
                  {activeLayout.heightMeters.toFixed(2)}m Elevation
                </div>
              </div>
              <div className="p-3 bg-[#faf8f4]">
                <div className="text-[11px] text-[#7a7066]">Carcass Depth</div>
                <div className="text-xs font-bold text-[#181615] font-mono-tabular mt-0.5">
                  {(activeLayout.depthMeters * 1000).toFixed(0)}mm Deep
                </div>
              </div>
            </div>

            {/* Included Joinery Schedule */}
            <div className="pt-1 space-y-2">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-[#181615]">
                <Layers className="w-3.5 h-3.5 text-[#14532d]" />
                <span>Standard Architectural Inclusions</span>
              </div>
              <div className="grid grid-cols-1 gap-1.5">
                {activeLayout.features.map((feat) => (
                  <div
                    key={feat}
                    className="text-xs text-[#5c554d] flex items-center gap-2"
                  >
                    <span className="w-1.5 h-1.5 rounded-full bg-[#14532d] shrink-0" />
                    <span>{feat}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Bottom 4-Segment Progress Indicator */}
          <div className="px-5 py-3 bg-[#f8f5ef] border-t border-[#e4ded3] flex items-center justify-between gap-2">
            <span className="text-[11px] text-[#7a7066] font-mono-tabular">
              Up next: {nextLayout.name}
            </span>
            <div className="flex items-center gap-1.5">
              {LAYOUT_OPTIONS.map((item, idx) => {
                const active = item.id === selectedLayoutId;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onSelectLayout(item.id)}
                    className={`h-2 rounded-full transition-all ${
                      active
                        ? 'w-7 bg-[#14532d]'
                        : 'w-2 bg-[#cfc7b8] hover:bg-[#9a6b32]'
                    }`}
                    aria-label={`Select ${item.name} (${idx + 1} of ${totalCount})`}
                  />
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Consistent Pinned Footer */}
      <div className="pt-5 mt-6 border-t border-[#dfd9cd] flex items-center justify-between gap-3">
        <div className="text-xs">
          <div className="text-[11px] text-[#7a7066]">Active Topology</div>
          <div className="font-display font-semibold text-[#181615]">
            {activeLayout.name}
          </div>
        </div>

        <button
          type="button"
          onClick={onNextStep}
          className="min-h-[46px] px-5 py-2.5 rounded-2xl bg-[#14532d] hover:bg-[#166534] active:scale-[0.99] text-xs sm:text-sm font-semibold text-white transition-all flex items-center justify-center gap-2 whitespace-nowrap shrink-0 shadow-md"
        >
          <span>Configure Span & Materials</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};
