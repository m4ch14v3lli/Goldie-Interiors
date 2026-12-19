import React, { useMemo } from 'react';
import { Ban, Check } from 'lucide-react';
import { HardwareFinishOption } from '../data/catalog';
import {
  ResolvedHandleSpec,
  resolveHandleSpec,
} from '../data/handles';

interface HandleSelectorProps {
  hardwareList: HardwareFinishOption[];
  selectedHardwareFinishId: string;
  onSelectHardwareFinish: (id: string) => void;
  showHandles?: boolean;
  onToggleHandles?: () => void;
  onNotify?: (msg: string) => void;
}

const HandlePreviewIcon: React.FC<{
  spec: ResolvedHandleSpec;
  isActive: boolean;
  outOfStock: boolean;
}> = ({ spec, isActive, outOfStock }) => {
  const { shape, backplate, detail, swatchHex, secondaryHex, collarHex } = spec;
  const isLight =
    swatchHex.toLowerCase() === '#f2f2ef' ||
    swatchHex.toLowerCase() === '#f7f6f2' ||
    swatchHex.toLowerCase() === '#e3eef5' ||
    swatchHex.toLowerCase() === '#e0e8ee';
  const strokeCol = isLight ? '#8A8378' : secondaryHex;
  const metalBase = collarHex || swatchHex;

  return (
    <div
      className={`relative w-9 h-9 rounded-lg border shrink-0 overflow-hidden flex items-center justify-center ${
        outOfStock
          ? 'opacity-45 grayscale-[70%] border-dashed border-[#c7bfb2] bg-[#ede8de]'
          : isActive
          ? 'border-[#14532d] bg-[#e9f2eb]'
          : 'border-[#d6cfc2] bg-[#f4f1ea]'
      }`}
    >
      <svg
        viewBox="0 0 36 36"
        className="w-8 h-8 block"
        aria-hidden="true"
      >
        {/* Backplate */}
        {shape === 'bar' && backplate === 'long' && (
          <rect
            x="3"
            y="14"
            width="30"
            height="8"
            rx="2.5"
            fill={swatchHex}
            stroke={strokeCol}
            strokeWidth="0.9"
            opacity="0.92"
          />
        )}
        {shape === 'bar' && backplate === 'square' && (
          <>
            <rect
              x="5"
              y="13.5"
              width="7"
              height="9"
              rx="1.2"
              fill={swatchHex}
              stroke={strokeCol}
              strokeWidth="0.9"
            />
            <rect
              x="24"
              y="13.5"
              width="7"
              height="9"
              rx="1.2"
              fill={swatchHex}
              stroke={strokeCol}
              strokeWidth="0.9"
            />
          </>
        )}
        {shape === 'knob' && backplate === 'long' && (
          <rect
            x="13"
            y="4"
            width="10"
            height="28"
            rx="3"
            fill={swatchHex}
            stroke={strokeCol}
            strokeWidth="0.9"
          />
        )}
        {shape === 'knob' && backplate === 'square' && (
          <rect
            x="9.5"
            y="9.5"
            width="17"
            height="17"
            rx="2"
            fill={swatchHex}
            stroke={strokeCol}
            strokeWidth="0.9"
          />
        )}

        {/* Shape silhouettes */}
        {shape === 'bar' && (
          <>
            <rect
              x="5"
              y={detail === 'blade' ? '15.5' : '15.8'}
              width="26"
              height={detail === 'blade' ? '5' : '4.4'}
              rx={detail === 'blade' ? '0.8' : '2.2'}
              fill={swatchHex}
              stroke={strokeCol}
              strokeWidth="0.8"
            />
            {/* Highlight sheen */}
            <line
              x1="6.5"
              y1="17.1"
              x2="29.5"
              y2="17.1"
              stroke="#FFFFFF"
              strokeWidth="0.9"
              opacity={spec.metalness > 0.6 ? '0.45' : '0.2'}
            />
            {/* Ribbed knurling */}
            {detail === 'ribbed' &&
              [10, 12.5, 15, 17.5, 20, 22.5, 25].map((x) => (
                <line
                  key={x}
                  x1={x}
                  y1="15.8"
                  x2={x}
                  y2="20.2"
                  stroke={strokeCol}
                  strokeWidth="0.8"
                  opacity="0.7"
                />
              ))}
            {/* Flared collar ends */}
            {detail === 'flared' && (
              <>
                <rect x="6.5" y="14.6" width="2.4" height="6.8" rx="0.8" fill={swatchHex} stroke={strokeCol} strokeWidth="0.7" />
                <rect x="27.1" y="14.6" width="2.4" height="6.8" rx="0.8" fill={swatchHex} stroke={strokeCol} strokeWidth="0.7" />
              </>
            )}
          </>
        )}

        {shape === 'bow' && (
          <>
            <path
              d="M 5 22 Q 18 8 31 22"
              fill="none"
              stroke={strokeCol}
              strokeWidth="5.2"
              strokeLinecap="round"
            />
            <path
              d="M 5 22 Q 18 8 31 22"
              fill="none"
              stroke={swatchHex}
              strokeWidth="3.8"
              strokeLinecap="round"
            />
            <path
              d="M 7.5 20 Q 18 10 28.5 20"
              fill="none"
              stroke="#FFFFFF"
              strokeWidth="0.9"
              opacity="0.45"
              strokeLinecap="round"
            />
            {detail === 'ceramic' && (
              <>
                <circle cx="5.5" cy="22" r="2.2" fill={metalBase} stroke="#8A8378" strokeWidth="0.6" />
                <circle cx="30.5" cy="22" r="2.2" fill={metalBase} stroke="#8A8378" strokeWidth="0.6" />
              </>
            )}
          </>
        )}

        {shape === 'cup' && (
          <>
            <path
              d="M 6 22 A 12 10 0 0 1 30 22 Z"
              fill={swatchHex}
              stroke={strokeCol}
              strokeWidth="0.9"
            />
            <path
              d="M 8 22 A 10 8 0 0 1 28 22"
              fill="none"
              stroke="#FFFFFF"
              strokeWidth="1.0"
              opacity="0.38"
            />
            <circle cx="8.5" cy="20.2" r="1.1" fill={strokeCol} />
            <circle cx="27.5" cy="20.2" r="1.1" fill={strokeCol} />
            {detail === 'deco' && (
              <>
                <line x1="10" y1="18.2" x2="26" y2="18.2" stroke={strokeCol} strokeWidth="0.9" />
                <line x1="12.5" y1="15.8" x2="23.5" y2="15.8" stroke={strokeCol} strokeWidth="0.9" />
              </>
            )}
            {detail === 'ribbed' &&
              [12, 15, 18, 21, 24].map((x) => (
                <line
                  key={x}
                  x1={x}
                  y1="14"
                  x2={x}
                  y2="21.5"
                  stroke={strokeCol}
                  strokeWidth="0.7"
                  opacity="0.65"
                />
              ))}
          </>
        )}

        {shape === 'pull' && (
          <>
            <rect
              x="5"
              y="13"
              width="26"
              height="3.2"
              rx="1"
              fill={swatchHex}
              stroke={strokeCol}
              strokeWidth="0.8"
            />
            <rect
              x="5"
              y="16.2"
              width="26"
              height="5.8"
              rx="1.2"
              fill={swatchHex}
              stroke={strokeCol}
              strokeWidth="0.8"
              opacity="0.92"
            />
            <line
              x1="6.5"
              y1="14.2"
              x2="29.5"
              y2="14.2"
              stroke="#FFFFFF"
              strokeWidth="0.9"
              opacity="0.45"
            />
          </>
        )}

        {shape === 'eclipse' && (
          <>
            <path
              d="M 18 7 A 11 11 0 0 0 18 29 Z"
              fill={swatchHex}
              stroke={strokeCol}
              strokeWidth="0.9"
            />
            <rect
              x="18"
              y="7"
              width="2.2"
              height="22"
              rx="0.6"
              fill={secondaryHex}
              opacity="0.65"
            />
            {detail === 'ribbed' &&
              [11, 14.5, 18, 21.5, 25].map((y) => (
                <line
                  key={y}
                  x1={y === 18 ? 8.5 : y === 14.5 || y === 21.5 ? 9.5 : 12}
                  y1={y}
                  x2="17.5"
                  y2={y}
                  stroke={strokeCol}
                  strokeWidth="0.8"
                  opacity="0.7"
                />
              ))}
          </>
        )}

        {shape === 'knob' && (
          <>
            {detail === 'glass' ? (
              <>
                <circle cx="18" cy="18" r="8.5" fill={metalBase} stroke="#8A8378" strokeWidth="0.8" opacity="0.35" />
                <polygon
                  points="18,10 24.5,14 24.5,22 18,26 11.5,22 11.5,14"
                  fill={swatchHex}
                  stroke={strokeCol}
                  strokeWidth="0.9"
                />
                <polygon points="18,11 22,15 18,18 14,15" fill="#FFFFFF" opacity="0.7" />
              </>
            ) : (
              <>
                <circle
                  cx="18"
                  cy="18"
                  r="7.8"
                  fill={swatchHex}
                  stroke={strokeCol}
                  strokeWidth="0.9"
                />
                {detail === 'ceramic' && (
                  <circle cx="18" cy="18" r="9.4" fill="none" stroke={metalBase} strokeWidth="1.2" opacity="0.85" />
                )}
                {detail === 'reeded' &&
                  [0, 30, 60, 90, 120, 150].map((deg) => {
                    const rad = (deg * Math.PI) / 180;
                    return (
                      <line
                        key={deg}
                        x1={18 + Math.cos(rad) * 5.2}
                        y1={18 + Math.sin(rad) * 5.2}
                        x2={18 + Math.cos(rad) * 7.8}
                        y2={18 + Math.sin(rad) * 7.8}
                        stroke={strokeCol}
                        strokeWidth="0.8"
                        opacity="0.65"
                      />
                    );
                  })}
                {detail === 'oak' && (
                  <>
                    <line x1="13" y1="14" x2="23" y2="14" stroke={strokeCol} strokeWidth="0.7" opacity="0.55" />
                    <line x1="11.5" y1="18" x2="24.5" y2="18" stroke={strokeCol} strokeWidth="0.8" opacity="0.5" />
                    <line x1="13" y1="22" x2="23" y2="22" stroke={strokeCol} strokeWidth="0.7" opacity="0.55" />
                  </>
                )}
                <circle cx="15.5" cy="15.2" r="2.1" fill="#FFFFFF" opacity={spec.metalness > 0.6 ? '0.45' : '0.28'} />
              </>
            )}
          </>
        )}

        {shape === 't-bar' && (
          <>
            <rect
              x="15.8"
              y="17"
              width="4.4"
              height="9.5"
              rx="1.2"
              fill={swatchHex}
              stroke={strokeCol}
              strokeWidth="0.8"
            />
            <rect
              x={detail === 'flared' ? '13.5' : '14.5'}
              y="24.5"
              width={detail === 'flared' ? '9' : '7'}
              height="2.5"
              rx="1"
              fill={swatchHex}
              stroke={strokeCol}
              strokeWidth="0.7"
            />
            <rect
              x="5.5"
              y="13"
              width="25"
              height="5"
              rx="2.5"
              fill={swatchHex}
              stroke={strokeCol}
              strokeWidth="0.8"
            />
            {detail === 'flared' && (
              <>
                <rect x="7" y="11.8" width="2.5" height="7.4" rx="0.8" fill={swatchHex} stroke={strokeCol} strokeWidth="0.7" />
                <rect x="26.5" y="11.8" width="2.5" height="7.4" rx="0.8" fill={swatchHex} stroke={strokeCol} strokeWidth="0.7" />
              </>
            )}
            <line
              x1="7.5"
              y1="14.5"
              x2="28.5"
              y2="14.5"
              stroke="#FFFFFF"
              strokeWidth="0.9"
              opacity="0.45"
            />
          </>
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

export const HandleSelector: React.FC<HandleSelectorProps> = ({
  hardwareList,
  selectedHardwareFinishId,
  onSelectHardwareFinish,
  showHandles = true,
  onToggleHandles,
  onNotify,
}) => {
  const resolvedHandles = useMemo(
    () =>
      hardwareList.map((hw) => ({
        hw,
        spec: resolveHandleSpec(hw.id, hardwareList),
      })),
    [hardwareList]
  );

  return (
    <div className="space-y-2">
      {onToggleHandles && (
        <div className="flex items-center">
          <button
            type="button"
            role="switch"
            aria-checked={showHandles}
            onClick={onToggleHandles}
            title={showHandles ? 'Turn handles off' : 'Turn handles on'}
            className={`h-7 px-2.5 rounded-lg border text-[11px] font-semibold transition-colors inline-flex items-center gap-1.5 whitespace-nowrap ${
              showHandles
                ? 'bg-[#14532d] text-white border-[#14532d] hover:bg-[#0f4123]'
                : 'bg-[#f4f1ea] text-[#5c554d] border-[#d6cfc2] hover:bg-[#e8e2d6] hover:text-[#181615]'
            }`}
          >
            <span
              className={`w-1.5 h-1.5 rounded-full ${
                showHandles ? 'bg-white' : 'bg-[#9b9287]'
              }`}
            />
            {showHandles ? 'Handles: On' : 'Handles: Off'}
          </button>
        </div>
      )}

      {/* Compact Horizontal Strip: Preview Silhouette + Name Only */}
      <div
        className={`flex items-stretch gap-2 overflow-x-auto pb-1 transition-opacity ${
          showHandles ? 'opacity-100' : 'opacity-50'
        }`}
      >
        {resolvedHandles.map(({ hw, spec }) => {
          const isSelected = hw.id === selectedHardwareFinishId && hw.isAvailable;
          const outOfStock = !hw.isAvailable;
          return (
            <button
              key={hw.id}
              type="button"
              aria-disabled={outOfStock}
              title={
                outOfStock
                  ? `${hw.name} — Out of Stock${hw.stockNote ? ` (${hw.stockNote})` : ''}`
                  : hw.name
              }
              onClick={() => {
                if (outOfStock) {
                  onNotify?.(
                    `${hw.name} is Out of Stock${hw.stockNote ? ` — ${hw.stockNote}` : ''}`
                  );
                  return;
                }
                onSelectHardwareFinish(hw.id);
              }}
              className={`text-left rounded-lg px-2 py-1.5 transition-all flex items-center gap-2 border shrink-0 max-w-[270px] ${
                outOfStock
                  ? 'bg-[#faf8f4] opacity-60 border-dashed border-[#c7bfb2] cursor-not-allowed'
                  : isSelected
                  ? 'bg-[#eff7f1] border-[#14532d] ring-1 ring-[#14532d] shadow-xs'
                  : 'bg-[#faf8f4] hover:bg-[#f2ede3] border-[#e2dbd0]'
              }`}
            >
              <HandlePreviewIcon
                spec={spec}
                isActive={isSelected}
                outOfStock={outOfStock}
              />
              <span className="text-[11px] sm:text-xs font-semibold text-[#181615] leading-tight whitespace-nowrap truncate">
                {hw.name}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
};
