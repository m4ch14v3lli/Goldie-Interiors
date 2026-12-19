import React, { useState } from 'react';
import { RealLifeScenario } from '../data/scenarios';
import {
  CabinetMaterialOption,
  CounterMaterialOption,
  HardwareFinishOption,
} from '../data/catalog';
import {
  DoorProfileOption,
  KitchenStylingOption,
  SeatingPackOption,
  WardrobeOrganizerOption,
} from '../services/assetCatalogService';

interface LayoutVisualArtworkProps {
  scenario: RealLifeScenario;
  boards: CabinetMaterialOption[];
  stones: CounterMaterialOption[];
  hardwareList: HardwareFinishOption[];
}

export const LayoutVisualArtwork: React.FC<LayoutVisualArtworkProps> = ({
  scenario,
  boards,
  stones,
  hardwareList,
}) => {
  const [imgFailed, setImgFailed] = useState(false);

  const board = boards.find((b) => b.id === scenario.cabinetMaterialId);
  const stone = stones.find((s) => s.id === scenario.counterMaterialId);
  const hw = hardwareList.find((h) => h.id === scenario.hardwareFinishId);

  const boardHex = board?.swatchHex || '#d7cfc2';
  const stoneHex = stone?.swatchHex || '#ebe6dc';
  const hwHex = hw?.swatchHex || '#c5a059';
  const wallHex = scenario.blueprint.roomShell.wallHex || '#ebe6dc';
  const floorHex = scenario.blueprint.roomShell.floorHex || '#c2b39f';

  const hasValidPhoto = Boolean(scenario.imageUrl) && !imgFailed;

  if (hasValidPhoto && scenario.imageUrl) {
    return (
      <div className="relative w-full h-full bg-[#e6e0d6] overflow-hidden">
        <img
          src={scenario.imageUrl}
          alt={scenario.title}
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
        />
        <div className="absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-black/75 via-black/30 to-transparent pointer-events-none" />
        <div className="absolute inset-x-3 bottom-2.5 flex items-center justify-between gap-2 text-white">
          <span className="text-[11px] font-mono-tabular font-semibold tracking-tight drop-shadow-xs">
            {scenario.roomSpanText}
          </span>
          <div className="flex items-center gap-1 shrink-0" title="Board / Stone / Hardware">
            <span
              className="w-3 h-3 rounded-full border border-white/70"
              style={{ backgroundColor: boardHex }}
            />
            <span
              className="w-3 h-3 rounded-full border border-white/70"
              style={{ backgroundColor: stoneHex }}
            />
            <span
              className="w-3 h-3 rounded-full border border-white/70"
              style={{ backgroundColor: hwHex }}
            />
          </div>
        </div>
      </div>
    );
  }

  // Architectural Elevation Schematic Fallback (and default visual for custom/new layouts without photo)
  const mods = scenario.blueprint.mainModules.slice(0, 8);
  const isWardrobe = scenario.category === 'Wardrobe';

  return (
    <div
      className="relative w-full h-full flex flex-col justify-between overflow-hidden select-none"
      style={{ backgroundColor: wallHex }}
    >
      {/* Window indicator on wall */}
      {scenario.blueprint.roomShell.windowOnWall !== 'none' && (
        <div
          className="absolute top-3 left-1/2 -translate-x-1/2 w-20 h-10 rounded-xs border border-[#5c554d]/35 bg-[#dfe9f0]/75 pointer-events-none"
          aria-hidden="true"
        >
          <div className="w-px h-full bg-[#5c554d]/25 mx-auto" />
        </div>
      )}

      {/* Top elevation label */}
      <div className="relative z-10 px-3 pt-2.5 flex items-center justify-between text-[10px] font-mono-tabular text-[#4f4841]">
        <span className="uppercase tracking-wider font-semibold">
          {scenario.blueprint.shape} Elevation
        </span>
        <span>{scenario.blueprint.mainModules.length} Bays</span>
      </div>

      {/* Architectural joinery elevation */}
      <div className="relative z-10 px-4 pt-3 pb-2 flex-1 flex flex-col justify-end">
        <div className="flex items-end gap-1 h-24">
          {mods.map((mod) => {
            const isTall =
              isWardrobe ||
              mod.kind === 'tall-oven' ||
              mod.kind === 'tall-pantry' ||
              mod.kind === 'tall-fridge';
            const hasUpper =
              !isTall &&
              !isWardrobe &&
              (mod.upperStyle ? mod.upperStyle !== 'none' : Boolean(mod.hasUpperCabinet));
            const isGlass = mod.kind === 'hanging-glass' || mod.upperStyle === 'glass-cabinet';
            const isMirror = mod.kind === 'sliding-mirror';
            const isHob = mod.kind === 'base-hob';
            const isSink = mod.kind === 'base-sink';
            const isOven = mod.kind === 'tall-oven';
            const isFridge = mod.kind === 'tall-fridge';

            return (
              <div
                key={mod.id}
                className="flex-1 h-full flex flex-col justify-between gap-1.5 min-w-0"
              >
                {/* Upper cabinet or tall top */}
                {!isTall ? (
                  <div className="h-9 flex flex-col justify-start">
                    {hasUpper ? (
                      <div
                        className="w-full h-full rounded-t-xs border border-black/25 relative overflow-hidden"
                        style={{
                          backgroundColor: isGlass ? '#cbd6de' : boardHex,
                          opacity: isGlass ? 0.85 : 1,
                        }}
                      >
                        {mod.upperStyle === 'open-shelf' && (
                          <div className="absolute inset-x-0 top-1/2 h-px bg-black/30" />
                        )}
                      </div>
                    ) : isHob ? (
                      <div className="mx-auto w-2/3 h-6 bg-[#3a3836] rounded-t-xs border border-black/25 mt-auto" />
                    ) : null}
                  </div>
                ) : null}

                {/* Base / Full tall column */}
                <div
                  className={`w-full rounded-xs border border-black/25 relative overflow-hidden ${
                    isTall ? 'h-full' : 'h-12'
                  }`}
                  style={{
                    backgroundColor: isFridge
                      ? '#aeb5bc'
                      : isMirror
                      ? '#c8d2da'
                      : isGlass
                      ? '#383634'
                      : boardHex,
                  }}
                >
                  {/* Stone countertop bar on base bays */}
                  {!isTall && (
                    <div
                      className="w-full h-1.5 border-b border-black/25"
                      style={{ backgroundColor: stoneHex }}
                    />
                  )}
                  {/* Hob burner or sink faucet */}
                  {isHob && (
                    <div className="mx-auto -mt-0.5 w-3/4 h-0.5 bg-[#181615]" />
                  )}
                  {isSink && (
                    <div className="mx-auto w-1 h-1.5 bg-[#8c9298] rounded-t-full -mt-1.5" />
                  )}
                  {/* Oven cavity window */}
                  {isOven && (
                    <div className="mx-1 mt-7 h-5 rounded-xs bg-[#1e1d1c] border border-white/25" />
                  )}
                  {/* Glass hanging garments hint */}
                  {isGlass && (
                    <div className="flex justify-center gap-0.5 mt-2 px-1">
                      <span className="w-1 h-7 rounded-xs bg-[#e8dfd2]" />
                      <span className="w-1 h-8 rounded-xs bg-[#8e8275]" />
                      <span className="w-1 h-7 rounded-xs bg-[#c5b59f]" />
                    </div>
                  )}
                  {/* Hardware pull dot */}
                  {!isOven && !isGlass && !isMirror && (
                    <div
                      className="w-1 h-2.5 rounded-full mx-auto mt-2 opacity-80"
                      style={{ backgroundColor: hwHex }}
                    />
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Island bar if enabled */}
        {scenario.blueprint.hasIsland && (
          <div className="mt-1.5 mx-auto w-3/5 flex flex-col items-center">
            <div
              className="w-full h-1.5 rounded-t-xs border border-black/30"
              style={{ backgroundColor: stoneHex }}
            />
            <div
              className="w-[94%] h-3 border-x border-b border-black/25"
              style={{ backgroundColor: boardHex }}
            />
          </div>
        )}
      </div>

      {/* Floor band + info overlay */}
      <div
        className="relative z-10 px-3 py-2 border-t border-black/15 flex items-center justify-between gap-2"
        style={{ backgroundColor: floorHex }}
      >
        <span className="text-[11px] font-mono-tabular font-semibold text-[#181615] bg-white/80 px-1.5 py-0.5 rounded-xs">
          {scenario.roomSpanText}
        </span>
        <div className="flex items-center gap-1 shrink-0 bg-white/80 px-1.5 py-0.5 rounded-xs">
          <span
            className="w-2.5 h-2.5 rounded-full border border-black/30"
            style={{ backgroundColor: boardHex }}
          />
          <span
            className="w-2.5 h-2.5 rounded-full border border-black/30"
            style={{ backgroundColor: stoneHex }}
          />
          <span
            className="w-2.5 h-2.5 rounded-full border border-black/30"
            style={{ backgroundColor: hwHex }}
          />
        </div>
      </div>
    </div>
  );
};

export const SeatingVisualPreview: React.FC<{ item: SeatingPackOption }> = ({
  item,
}) => {
  const footHex = item.footrestHex || item.frameHex;
  const count = item.silhouette === 'none' ? 0 : item.silhouette === 'banquette-bench' ? 1 : 3;

  return (
    <div className="w-full h-36 rounded-xl bg-[#f7f4ed] border border-[#e4ded3] flex flex-col items-center justify-center p-3 relative overflow-hidden">
      <svg
        viewBox="0 0 220 110"
        className="w-full h-full max-w-[220px]"
        aria-label={`${item.name} architectural silhouette`}
      >
        {/* Floor datum line */}
        <line x1="16" y1="96" x2="204" y2="96" stroke="#c8bfb0" strokeWidth="1.5" />

        {item.silhouette === 'none' && (
          <g>
            <rect
              x="46"
              y="30"
              width="128"
              height="54"
              rx="3"
              fill="none"
              stroke="#9a9084"
              strokeDasharray="4 3"
              strokeWidth="1.5"
            />
            <text
              x="110"
              y="60"
              textAnchor="middle"
              fill="#6b645c"
              fontSize="10"
              fontFamily="monospace"
            >
              Open Circulation
            </text>
          </g>
        )}

        {item.silhouette === 'banquette-bench' && (
          <g>
            {/* Frame plinth */}
            <rect x="34" y="84" width="152" height="12" rx="1" fill={item.frameHex} />
            {/* Upholstered bench seat */}
            <rect
              x="30"
              y="62"
              width="160"
              height="22"
              rx="4"
              fill={item.seatHex}
              stroke="#181615"
              strokeOpacity="0.25"
            />
            {/* Backrest cushion */}
            {item.backrest && (
              <rect
                x="34"
                y="34"
                width="152"
                height="26"
                rx="4"
                fill={item.seatHex}
                stroke="#181615"
                strokeOpacity="0.25"
              />
            )}
          </g>
        )}

        {item.silhouette !== 'none' &&
          item.silhouette !== 'banquette-bench' &&
          Array.from({ length: count }).map((_, idx) => {
            const cx = 50 + idx * 60;
            const seatW = item.silhouette === 'velvet-brass' ? 38 : 34;
            const legSpread = item.silhouette === 'wire-sled' ? 14 : 13;

            return (
              <g key={idx}>
                {/* Legs */}
                <line
                  x1={cx - legSpread}
                  y1="58"
                  x2={cx - legSpread - 2}
                  y2="96"
                  stroke={item.frameHex}
                  strokeWidth={item.silhouette === 'saddle-wood' ? 3.5 : 2.2}
                  strokeLinecap="round"
                />
                <line
                  x1={cx + legSpread}
                  y1="58"
                  x2={cx + legSpread + 2}
                  y2="96"
                  stroke={item.frameHex}
                  strokeWidth={item.silhouette === 'saddle-wood' ? 3.5 : 2.2}
                  strokeLinecap="round"
                />
                {/* Footrest rung */}
                <line
                  x1={cx - legSpread}
                  y1="82"
                  x2={cx + legSpread}
                  y2="82"
                  stroke={footHex}
                  strokeWidth="2.2"
                />
                {/* Seat */}
                {item.silhouette === 'saddle-wood' ? (
                  <path
                    d={`M ${cx - 18} 52 Q ${cx} 59 ${cx + 18} 52 L ${cx + 16} 59 Q ${cx} 63 ${cx - 16} 59 Z`}
                    fill={item.seatHex}
                    stroke="#181615"
                    strokeOpacity="0.25"
                  />
                ) : (
                  <rect
                    x={cx - seatW / 2}
                    y="51"
                    width={seatW}
                    height="9"
                    rx="4"
                    fill={item.seatHex}
                    stroke="#181615"
                    strokeOpacity="0.25"
                  />
                )}
                {/* Backrest */}
                {item.backrest && (
                  <path
                    d={
                      item.silhouette === 'curved-boucle'
                        ? `M ${cx - 15} 50 Q ${cx - 16} 30 ${cx} 30 Q ${cx + 16} 30 ${cx + 15} 50`
                        : `M ${cx - 14} 50 L ${cx - 14} 31 L ${cx + 14} 31 L ${cx + 14} 50`
                    }
                    fill={
                      item.silhouette === 'wire-sled' ? 'none' : item.seatHex
                    }
                    stroke={
                      item.silhouette === 'wire-sled' ? item.frameHex : '#181615'
                    }
                    strokeOpacity={item.silhouette === 'wire-sled' ? 0.9 : 0.25}
                    strokeWidth={item.silhouette === 'wire-sled' ? 2 : 1}
                  />
                )}
              </g>
            );
          })}
      </svg>
    </div>
  );
};

export const WardrobeOrganizerVisualPreview: React.FC<{
  item: WardrobeOrganizerOption;
}> = ({ item }) => {
  const hangerCount =
    item.hangingDensity === 'dense' ? 7 : item.hangingDensity === 'medium' ? 5 : 3;
  const garmentHeightClass =
    item.garmentStyle === 'long-dresses'
      ? 'h-16'
      : item.garmentStyle === 'tailored-coats'
      ? 'h-12'
      : 'h-9';
  const palette = item.garmentPalette.length > 0 ? item.garmentPalette : ['#e5ded3', '#2d3138'];

  return (
    <div className="w-full h-36 rounded-xl bg-[#f7f4ed] border border-[#e4ded3] p-2.5 flex gap-2 overflow-hidden">
      {/* Left Bay: Hanging Rail + Garments */}
      <div className="flex-1 rounded-lg bg-[#e8e1d5] border border-[#cfc6b7] p-2 flex flex-col justify-between">
        <div className="w-full h-1 rounded-full bg-[#9a8668]" />
        <div className="flex-1 flex items-start justify-center gap-1 pt-1">
          {Array.from({ length: hangerCount }).map((_, idx) => (
            <div
              key={idx}
              className={`w-2.5 ${garmentHeightClass} rounded-b-xs border border-black/20`}
              style={{ backgroundColor: palette[idx % palette.length] }}
            />
          ))}
        </div>
        {item.includeTrouserRack && (
          <div className="h-5 border-t border-[#bfb4a3] pt-1 flex items-center justify-around">
            {[0, 1, 2, 3].map((i) => (
              <span
                key={i}
                className="w-2.5 h-3 rounded-xs border border-black/15"
                style={{ backgroundColor: palette[(i + 1) % palette.length] }}
              />
            ))}
          </div>
        )}
      </div>

      {/* Middle Bay: Folded Knitwear + Valet Drawers */}
      <div className="flex-1 rounded-lg bg-[#e8e1d5] border border-[#cfc6b7] p-2 flex flex-col justify-between gap-1">
        <div className="space-y-1">
          {Array.from({ length: Math.min(5, Math.max(2, item.foldedLayers)) }).map(
            (_, idx) => (
              <div
                key={idx}
                className="h-2 rounded-xs border border-black/15"
                style={{
                  backgroundColor: palette[(idx + 2) % palette.length],
                }}
              />
            )
          )}
        </div>
        {item.includeValetDrawers && (
          <div className="space-y-1 pt-1 border-t border-[#bfb4a3]">
            <div className="h-3 rounded-xs bg-[#d8cfc1] border border-black/20 flex items-center justify-center">
              <span className="w-3 h-0.5 bg-[#6b645c]" />
            </div>
            <div className="h-3 rounded-xs bg-[#d8cfc1] border border-black/20 flex items-center justify-center">
              <span className="w-3 h-0.5 bg-[#6b645c]" />
            </div>
          </div>
        )}
      </div>

      {/* Right Bay: Bags + Shoe Display */}
      <div className="flex-1 rounded-lg bg-[#e8e1d5] border border-[#cfc6b7] p-2 flex flex-col justify-between">
        {item.includeBagGallery ? (
          <div className="flex items-end justify-around pb-1 border-b border-[#bfb4a3]">
            <div
              className="w-4 h-4 rounded-xs border border-black/25"
              style={{ backgroundColor: palette[2 % palette.length] }}
            />
            <div
              className="w-3.5 h-5 rounded-xs border border-black/25"
              style={{ backgroundColor: palette[4 % palette.length] }}
            />
          </div>
        ) : (
          <div className="h-5 border-b border-[#bfb4a3]" />
        )}

        <div className="space-y-1.5 pt-1">
          {(item.shoeDisplay === 'boutique-dual' ? [0, 1] : [0]).map((tier) => (
            <div
              key={tier}
              className={`flex items-end justify-around border-b border-[#9e9283] pb-0.5 ${
                item.shoeDisplay !== 'flat-neat' ? '-rotate-6' : ''
              }`}
            >
              <span className="w-3 h-1.5 rounded-t-xs bg-[#2c2a29]" />
              <span className="w-3 h-1.5 rounded-t-xs bg-[#7d583c]" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export const KitchenStylingVisualPreview: React.FC<{
  item: KitchenStylingOption;
}> = ({ item }) => {
  return (
    <div className="w-full h-36 rounded-xl bg-[#f2ede4] border border-[#e4ded3] flex flex-col justify-end p-3 relative overflow-hidden">
      {/* Subtle wall tile texture */}
      <div className="flex-1 flex items-end justify-center gap-2.5 pb-1">
        {item.showEspressoBar && (
          <div
            className="w-8 h-12 rounded-t-sm bg-[#3a3c40] border border-black/30 flex flex-col items-center justify-between p-1"
            title="Espresso Machine"
          >
            <div className="w-full h-2 bg-[#c7ccd1] rounded-xs" />
            <div className="w-2.5 h-2.5 rounded-xs bg-white border border-black/20" />
          </div>
        )}

        {item.showCookingPot && (
          <div className="flex flex-col items-center" title="Dutch Oven Pot">
            <div className="w-2 h-1 bg-[#c5a059] rounded-t-full" />
            <div
              className="w-9 h-6 rounded-b-md rounded-t-xs border border-black/30"
              style={{ backgroundColor: item.potColorHex }}
            />
          </div>
        )}

        {item.showCuttingBoard && (
          <div
            className="w-6 h-10 rounded-t-full bg-[#b48352] border border-black/25"
            title="Wood Cutting Board"
          />
        )}

        {item.showKnifeBlock && (
          <div
            className="w-5 h-8 bg-[#6f4e37] border border-black/25 -skew-x-6"
            title="Knife Block"
          />
        )}

        {item.showUtensilCrock && (
          <div className="flex flex-col items-center" title="Utensil Crock">
            <div className="flex gap-0.5 -mb-0.5">
              <span className="w-1 h-4 bg-[#8a5d3b] -rotate-12" />
              <span className="w-1 h-4 bg-[#b48352] rotate-6" />
            </div>
            <div className="w-5 h-6 rounded-b-sm bg-[#e5ddd0] border border-black/25" />
          </div>
        )}

        {item.showKettle && (
          <div
            className="w-6 h-7 rounded-t-md bg-[#2a2c30] border border-black/30 relative"
            title="Kettle"
          >
            <div className="w-2.5 h-1 bg-[#c5a059] mx-auto -mt-1 rounded-t-full" />
          </div>
        )}

        {item.showFruitBowl && (
          <div className="flex flex-col items-center" title="Sculptural Fruit Bowl">
            <div className="flex gap-0.5 -mb-1">
              <span className="w-2 h-2 rounded-full bg-[#748a48]" />
              <span className="w-2 h-2 rounded-full bg-[#d1783c]" />
            </div>
            <div className="w-8 h-3.5 rounded-b-full bg-[#ded6c8] border border-black/25" />
          </div>
        )}

        {item.showSpiceJars && (
          <div className="flex items-end gap-0.5" title="Spice Jars">
            <div className="w-2.5 h-5 bg-[#c99562] border border-black/25 rounded-t-xs" />
            <div className="w-2.5 h-4 bg-[#7f3c2d] border border-black/25 rounded-t-xs" />
          </div>
        )}

        {Array.from({ length: Math.min(3, Math.max(0, item.extraPlantCount)) }).map(
          (_, idx) => (
            <div key={idx} className="flex flex-col items-center" title="Botanical Plant">
              <div className="flex -mb-1">
                <span className="w-2.5 h-5 rounded-full bg-[#3f6b47] -rotate-12" />
                <span className="w-2.5 h-6 rounded-full bg-[#2f5737] rotate-12 -ml-1" />
              </div>
              <div className="w-5 h-4 rounded-b-sm bg-[#d9d0c1] border border-black/25" />
            </div>
          )
        )}
      </div>

      {/* Quartz counter slab */}
      <div className="w-full h-3.5 rounded-xs bg-white border border-[#cfc6b7] shadow-xs" />
    </div>
  );
};

export const DoorProfileVisualPreview: React.FC<{
  item: DoorProfileOption;
  compact?: boolean;
  swatchHex?: string;
}> = ({ item, compact = false, swatchHex }) => {
  const baseGeom = item.baseGeometry || 'slab';
  const railSys = item.railSystem || 'none';
  const finish = item.surfaceFinish || 'standard';

  const baseColor =
    swatchHex ||
    (finish === 'timber'
      ? '#b98f61'
      : finish === 'ermine'
      ? '#dad5cb'
      : finish === 'painted'
      ? '#8a998c'
      : finish === 'elements'
      ? '#494743'
      : finish === 'pacrylic'
      ? '#ece9e2'
      : '#cdb596');

  const framePct =
    baseGeom === 'athena'
      ? 6
      : baseGeom === 'shaker' ||
        baseGeom === 'bevel-timber' ||
        baseGeom === 'country' ||
        baseGeom === 'georgian'
      ? Math.min(24, Math.max(8, Math.round((item.frameWidthM / 0.08) * 18)))
      : 0;

  const isFramed = framePct > 0;
  const slatCount =
    baseGeom === 'fluted'
      ? Math.max(5, Math.min(18, item.reedCountPerDoor || 12))
      : 0;
  const plankCount = baseGeom === 'country' ? 4 : 0;

  return (
    <div
      className={
        compact
          ? 'w-14 h-16 rounded-md bg-[#f7f4ed] border border-[#e4ded3] flex items-center justify-center p-1.5 shrink-0'
          : 'w-full h-36 rounded-xl bg-[#f7f4ed] border border-[#e4ded3] flex items-center justify-center p-3'
      }
    >
      <div
        className={
          compact
            ? 'w-11 h-13 rounded-[2px] border border-black/30 relative shadow-xs flex items-center justify-center overflow-hidden'
            : 'w-24 h-28 rounded-sm border border-[#6e583e]/60 relative shadow-sm flex items-center justify-center overflow-hidden'
        }
        style={{ backgroundColor: baseColor }}
      >
        {/* Wood grain subtle texture hint for Timber / HD */}
        {(finish === 'timber' || finish === 'hd') && (
          <div
            className="absolute inset-0 pointer-events-none opacity-25"
            style={{
              backgroundImage:
                'repeating-linear-gradient(90deg, rgba(60,38,16,0.22) 0px, rgba(60,38,16,0.22) 1px, transparent 1px, transparent 4px)',
            }}
          />
        )}

        {/* Milano Gola channel or Linea metallic trim rail */}
        {(railSys === 'milano-channel' || railSys === 'linea-trim') && (
          <div
            className="absolute top-0 left-0 right-0 z-20 border-b border-black/30"
            style={{
              height: railSys === 'milano-channel' ? (compact ? '5px' : '8px') : compact ? '3px' : '5px',
              background:
                'linear-gradient(180deg, #4b4742 0%, #262421 55%, #625c54 100%)',
            }}
          />
        )}

        {/* J-Pull integrated bevel groove */}
        {baseGeom === 'j-pull' && (
          <div
            className="absolute top-0 left-0 right-0 z-20 border-b border-black/25 bg-black/20"
            style={{ height: compact ? '5px' : '9px' }}
          />
        )}

        {/* Framed Shaker / Heritage / Country / Georgian / Athena / Bevel Timber */}
        {isFramed && (
          <div
            className="relative flex items-center justify-center shadow-inner overflow-hidden"
            style={{
              width: `${100 - framePct * 2}%`,
              height: `${100 - framePct * 2}%`,
              backgroundColor: 'rgba(0,0,0,0.08)',
              border: '1px solid rgba(0,0,0,0.22)',
            }}
          >
            {/* 5-piece corner joinery seams */}
            {item.hasFivePieceJoints && (
              <>
                <div className="absolute -top-3 left-0 w-px h-3 bg-black/30" />
                <div className="absolute -top-3 right-0 w-px h-3 bg-black/30" />
                <div className="absolute -bottom-3 left-0 w-px h-3 bg-black/30" />
                <div className="absolute -bottom-3 right-0 w-px h-3 bg-black/30" />
              </>
            )}

            {/* Stepped inner shoulder (Denver) */}
            {item.hasSteppedInnerShoulder && (
              <div className="absolute inset-0.5 border border-black/20 pointer-events-none" />
            )}

            {/* Inner decorative beading & raised center field (Georgian) */}
            {item.hasInnerBeading && (
              <div className="w-[74%] h-[78%] border border-black/25 bg-white/10 shadow-xs" />
            )}

            {/* Country vertical tongue-and-groove planks */}
            {plankCount > 0 && (
              <div className="w-full h-full flex items-stretch">
                {Array.from({ length: plankCount }).map((_, idx) => (
                  <div
                    key={idx}
                    className="flex-1 border-r last:border-r-0 border-black/20"
                  />
                ))}
              </div>
            )}
          </div>
        )}

        {/* Contour / Elements bevel or architectural rim */}
        {(baseGeom === 'contour' || baseGeom === 'elements') && (
          <div
            className="w-[88%] h-[90%] shadow-xs"
            style={{
              border:
                baseGeom === 'elements'
                  ? '1.5px solid #262320'
                  : '1px solid rgba(0,0,0,0.2)',
              backgroundColor: 'rgba(255,255,255,0.06)',
            }}
          />
        )}

        {/* Fluted / Japandi Timber vertical slats */}
        {baseGeom === 'fluted' && (
          <div className="w-full h-full flex items-stretch gap-px px-0.5 py-0.5 bg-black/20">
            {Array.from({ length: slatCount }).map((_, idx) => (
              <div
                key={idx}
                className="flex-1"
                style={{
                  background: `linear-gradient(90deg, ${baseColor} 0%, rgba(255,255,255,0.22) 45%, rgba(0,0,0,0.28) 100%)`,
                }}
              />
            ))}
          </div>
        )}

        {/* Mirror gloss highlight for Pacrylic / Ultra */}
        {(finish === 'pacrylic' || item.id.endsWith('ultra')) && (
          <div
            className="absolute inset-0 pointer-events-none"
            style={{
              background:
                'linear-gradient(125deg, rgba(255,255,255,0.42) 0%, rgba(255,255,255,0.08) 38%, transparent 52%)',
            }}
          />
        )}

        {/* External bar handle only when not handleless */}
        {railSys === 'none' && (
          <div
            className={
              compact
                ? 'absolute right-1 top-1/2 -translate-y-1/2 w-[2px] h-4 rounded-full bg-[#2b2724]'
                : 'absolute right-2 top-1/2 -translate-y-1/2 w-1 h-8 rounded-full bg-[#2b2724]'
            }
          />
        )}
      </div>
    </div>
  );
};
