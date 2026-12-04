import React, { useState } from 'react';
import { Download, RefreshCw, Sparkles, Stamp } from 'lucide-react';
import { BRAND_SLOGAN, type LogoConfig } from '../brand/logoConfig';
import { getSymbolShapes } from '../brand/logoGeometry';
import {
  ACCESS_TIERS,
  formatPassSerial,
  generateBarcodeColumns,
  PASS_FINISHES,
  TIER_ZONES,
  type AccessTierId,
  type PassFinishId,
  type PassSide,
  type VipPassConfig,
} from '../brand/vipPass';
import {
  formatTagSerial,
  getHandTagDimensions,
  HAND_TAG_PALETTES,
  HAND_TAG_TIER_PRESETS,
  type HandTagConfig,
  type HandTagFormatId,
  type HandTagPaletteId,
} from '../brand/handTag';
import { HatuendiLogoSvg } from './HatuendiLogoSvg';

type CredentialMode = 'vip-pass' | 'woven-festival' | 'tyvek-entry' | 'hand-stamp';

interface CredentialsStudioProps {
  logoConfig: LogoConfig;
  passConfig: VipPassConfig;
  tagConfig: HandTagConfig;
  onChangePass: (next: VipPassConfig) => void;
  onChangeTag: (next: HandTagConfig) => void;
  onDownloadPassPng: () => void;
  onDownloadTagPng: () => void;
}

const CREDENTIAL_TABS: { id: CredentialMode; label: string }[] = [
  { id: 'vip-pass', label: 'VIP Backstage Pass' },
  { id: 'woven-festival', label: 'Woven Wristband' },
  { id: 'tyvek-entry', label: 'Tyvek Door Tag' },
  { id: 'hand-stamp', label: 'Entry Hand-Stamp' },
];

export const CredentialsStudio: React.FC<CredentialsStudioProps> = ({
  logoConfig,
  passConfig,
  tagConfig,
  onChangePass,
  onChangeTag,
  onDownloadPassPng,
  onDownloadTagPng,
}) => {
  const [mode, setMode] = useState<CredentialMode>('vip-pass');
  const [tilt, setTilt] = useState({ x: 0, y: 0 });

  const finish = PASS_FINISHES[passConfig.finish];
  const passSerial = formatPassSerial(passConfig.serialNumber);
  const zones = TIER_ZONES[passConfig.tier];
  const barcodeCols = generateBarcodeColumns(
    `${passSerial}-${passConfig.tier}-${passConfig.eventTitle}`,
    26,
  );

  const pal = HAND_TAG_PALETTES[tagConfig.palette];
  const tagSerial = formatTagSerial(tagConfig.serialNumber);
  const tagDims = getHandTagDimensions(tagConfig.format);
  const shapes = getSymbolShapes(logoConfig.variant);

  const tagTier = (tagConfig.tierLabel.trim() || 'EVENT ENTRY').toUpperCase();
  const tagEventTitle = (
    tagConfig.eventTitle.trim() || 'HATUENDI NIGHTS'
  ).toUpperCase();
  const tagDateCode = tagConfig.dateCode.trim() || '21.11.26';

  const handleSelectMode = (nextMode: CredentialMode) => {
    setMode(nextMode);
    if (nextMode !== 'vip-pass') {
      onChangeTag({ ...tagConfig, format: nextMode as HandTagFormatId });
    }
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width - 0.5;
    const ny = (e.clientY - rect.top) / rect.height - 0.5;
    setTilt({ x: -ny * 6, y: nx * 8 });
  };

  const renderSymbolPaths = (inkColor: string, accentColor: string) =>
    shapes.map((shape, idx) => (
      <path
        key={`${logoConfig.variant}-${idx}`}
        d={shape.d}
        fill={
          shape.fill === 'ink'
            ? inkColor
            : shape.fill === 'accent'
              ? accentColor
              : 'none'
        }
        stroke={
          shape.stroke === 'ink'
            ? inkColor
            : shape.stroke === 'accent'
              ? accentColor
              : 'none'
        }
        strokeWidth={shape.strokeWidth}
        fillRule={shape.fillRule}
      />
    ));

  return (
    <section
      id="credentials"
      className="scroll-mt-20 border-b border-zinc-800/80 py-16 lg:py-24"
    >
      <div className="mx-auto max-w-7xl px-6">
        <div className="flex flex-col justify-between gap-6 border-b border-zinc-800/80 pb-8 lg:flex-row lg:items-end">
          <div className="max-w-xl">
            <div className="text-xs font-medium uppercase tracking-wider text-[#F59E0B]">
              Access &amp; Credentials
            </div>
            <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-zinc-100 sm:text-4xl text-balance">
              Anodized VIP passes, woven wristbands, and entry stamps
            </h2>
          </div>

          <div
            role="group"
            aria-label="Credential type selector"
            className="inline-flex max-w-full shrink-0 flex-wrap items-center gap-1 rounded-lg border border-zinc-800 bg-[#111114] p-1 sm:flex-nowrap"
          >
            {CREDENTIAL_TABS.map((tab) => {
              const active = mode === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => handleSelectMode(tab.id)}
                  aria-pressed={active}
                  className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-zinc-100 text-[#09090B]'
                      : 'text-zinc-400 hover:text-zinc-100'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-8 lg:grid-cols-12">
          {/* Preview Stage */}
          <div className="flex flex-col justify-between rounded-2xl border border-zinc-800 bg-[#111114] p-6 sm:p-8 lg:col-span-7">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-800/80 pb-4">
              <div className="flex items-center gap-2 text-xs font-medium text-zinc-400">
                <span>
                  {mode === 'vip-pass'
                    ? finish.name
                    : CREDENTIAL_TABS.find((t) => t.id === mode)?.label}
                </span>
                <span aria-hidden="true">·</span>
                <span className="font-mono text-zinc-300 tabular-nums">
                  {mode === 'vip-pass' ? passSerial : tagSerial}
                </span>
              </div>

              {mode === 'vip-pass' && (
                <div
                  role="group"
                  aria-label="Pass face selector"
                  className="flex items-center gap-1 rounded-lg border border-zinc-800 bg-[#09090B] p-1"
                >
                  {(['front', 'back'] as PassSide[]).map((side) => {
                    const active = passConfig.side === side;
                    return (
                      <button
                        key={side}
                        type="button"
                        onClick={() => onChangePass({ ...passConfig, side })}
                        aria-pressed={active}
                        className={`rounded-md px-3 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                          active
                            ? 'bg-zinc-100 text-[#09090B]'
                            : 'text-zinc-400 hover:text-zinc-100'
                        }`}
                      >
                        {side === 'front' ? 'Front Face' : 'Back Clearance'}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            <div
              data-testid={
                mode === 'vip-pass' ? 'vip-pass-stage' : 'hand-tag-stage'
              }
              onMouseMove={handleMouseMove}
              onMouseLeave={() => setTilt({ x: 0, y: 0 })}
              className="relative my-6 flex flex-1 flex-col items-center justify-center overflow-hidden rounded-xl border border-zinc-800/80 bg-[radial-gradient(circle_at_50%_20%,rgba(245,158,11,0.10),rgba(9,9,11,0.98)_72%)] px-5 py-10"
            >
              {mode === 'vip-pass' ? (
                <>
                  <div
                    className="pointer-events-none flex flex-col items-center"
                    aria-hidden="true"
                  >
                    <div className="h-9 w-10 border-x-[6px] border-zinc-800 bg-[repeating-linear-gradient(45deg,#18181b,#18181b_2px,#27272a_2px,#27272a_4px)] opacity-90" />
                    <div className="h-3.5 w-8 rounded-sm border border-zinc-600 bg-gradient-to-b from-zinc-600 to-zinc-800 shadow-sm" />
                    <div className="h-3 w-2 rounded-b-full border border-zinc-500 bg-zinc-700" />
                  </div>

                  <div
                    data-testid="vip-pass-card"
                    style={{
                      backgroundImage: `linear-gradient(145deg, ${finish.baseTop} 0%, ${finish.baseBottom} 55%, ${finish.baseTop} 100%)`,
                      borderColor: finish.border,
                      transform: `perspective(1000px) rotateX(${tilt.x}deg) rotateY(${tilt.y}deg)`,
                    }}
                    className="relative -mt-1 w-full max-w-[320px] rounded-[22px] border-2 p-6 shadow-[0_24px_60px_rgba(0,0,0,0.8)] transition-transform duration-200 ease-out"
                  >
                    <div
                      className="pointer-events-none absolute inset-2 rounded-[14px] border border-white/10"
                      aria-hidden="true"
                    />
                    <div className="relative z-10 flex justify-center pb-4">
                      <div
                        className="h-3 w-16 rounded-full border-2 bg-[#050507]"
                        style={{ borderColor: finish.grommet }}
                        aria-hidden="true"
                      />
                    </div>

                    {passConfig.side === 'front' ? (
                      <div className="relative z-10 flex flex-col">
                        <div className="flex flex-col items-center text-center">
                          <HatuendiLogoSvg
                            config={{
                              ...logoConfig,
                              lockup: 'symbol',
                              transparentExport: true,
                              showGrid: false,
                            }}
                            forceSymbolOnly
                            transparent
                            overrideInk={finish.ink}
                            overrideAccent={finish.accent}
                            className="h-18 w-18"
                          />
                          <div
                            className="mt-2 font-display text-2xl font-extrabold tracking-tight"
                            style={{ color: finish.ink }}
                          >
                            HATUENDI
                          </div>
                          <div
                            className="mt-1 text-[8.5px] font-semibold tracking-[0.16em]"
                            style={{ color: finish.accent }}
                          >
                            {BRAND_SLOGAN}
                          </div>
                        </div>

                        <div
                          className="my-4 h-px w-full"
                          style={{ backgroundColor: finish.border }}
                        />

                        <div
                          className="rounded-lg py-2.5 text-center"
                          style={{ backgroundColor: finish.accent }}
                        >
                          <div className="font-display text-lg font-extrabold tracking-[0.12em] text-[#09090B]">
                            {passConfig.tier}
                          </div>
                        </div>

                        <div className="mt-4">
                          <div
                            className="font-mono text-[10px] tracking-widest"
                            style={{ color: finish.mutedInk }}
                          >
                            HOLDER
                          </div>
                          <div
                            className="mt-1 truncate font-display text-lg font-extrabold uppercase"
                            style={{ color: finish.ink }}
                          >
                            {passConfig.holderName.trim() || 'GUEST PASS'}
                          </div>
                          <div
                            className="mt-0.5 truncate font-mono text-[11px] uppercase"
                            style={{ color: finish.mutedInk }}
                          >
                            {passConfig.holderRole.trim() || 'BACKSTAGE ACCESS'}
                          </div>
                        </div>

                        <div
                          className="my-4 h-px w-full"
                          style={{ backgroundColor: finish.border }}
                        />

                        <div className="flex items-end justify-between gap-2">
                          <div className="min-w-0">
                            <div
                              className="truncate font-display text-sm font-bold uppercase"
                              style={{ color: finish.ink }}
                            >
                              {passConfig.eventTitle.trim() || 'HATUENDI LIVE'}
                            </div>
                            <div
                              className="mt-0.5 font-mono text-[10px] tabular-nums"
                              style={{ color: finish.mutedInk }}
                            >
                              {passConfig.eventDate} · {passConfig.doorWindow}
                            </div>
                          </div>
                          <div
                            className="font-mono text-sm font-semibold tabular-nums shrink-0"
                            style={{ color: finish.accent }}
                          >
                            {passSerial}
                          </div>
                        </div>
                      </div>
                    ) : (
                      <div className="relative z-10 flex flex-col">
                        <div
                          className="font-mono text-[10px] tracking-widest"
                          style={{ color: finish.accent }}
                        >
                          ZONE CLEARANCE
                        </div>
                        <div
                          className="mt-1 font-display text-xl font-extrabold"
                          style={{ color: finish.ink }}
                        >
                          {passConfig.tier}
                        </div>

                        <div className="mt-4 space-y-2">
                          {zones.map((item) => (
                            <div
                              key={item.zone}
                              className="flex items-center justify-between rounded-lg border px-3 py-2 text-xs"
                              style={{
                                borderColor: finish.border,
                                backgroundColor: 'rgba(255,255,255,0.02)',
                              }}
                            >
                              <span
                                className="font-medium"
                                style={{
                                  color: item.granted
                                    ? finish.ink
                                    : finish.mutedInk,
                                }}
                              >
                                {item.zone}
                              </span>
                              <span
                                className="font-mono text-[10px] font-semibold"
                                style={{
                                  color: item.granted
                                    ? finish.accent
                                    : finish.mutedInk,
                                }}
                              >
                                {item.granted ? 'GRANTED' : 'RESTRICTED'}
                              </span>
                            </div>
                          ))}
                        </div>

                        <div
                          className="mt-5 flex h-11 items-stretch justify-center gap-1"
                          aria-hidden="true"
                        >
                          {barcodeCols.map((w, idx) => (
                            <span
                              key={`${passSerial}-${idx}`}
                              style={{
                                width: `${w * 2.4}px`,
                                backgroundColor:
                                  idx % 3 === 1
                                    ? 'transparent'
                                    : idx % 2 === 0
                                      ? finish.ink
                                      : finish.accent,
                              }}
                              className="block h-full"
                            />
                          ))}
                        </div>
                        <div
                          className="mt-2.5 text-center font-mono text-[11px] tracking-[0.2em] tabular-nums"
                          style={{ color: finish.ink }}
                        >
                          {passSerial}
                        </div>
                      </div>
                    )}
                  </div>
                </>
              ) : mode === 'hand-stamp' ? (
                <div
                  className={`rounded-3xl p-3 transition-shadow ${
                    tagConfig.uvBlacklight
                      ? 'bg-[#09090B] ring-1 ring-zinc-700/70 shadow-[0_0_50px_rgba(245,158,11,0.16)]'
                      : 'bg-[#F5F4EF] ring-1 ring-zinc-300/30 shadow-[0_18px_40px_rgba(0,0,0,0.45)]'
                  }`}
                >
                  <svg
                    viewBox={tagDims.viewBox}
                    className="h-auto w-full max-w-[270px]"
                    role="img"
                    aria-label={`HATUENDI ${tagTier} entry hand stamp preview`}
                  >
                    <rect
                      width="320"
                      height="320"
                      rx="24"
                      fill={tagConfig.uvBlacklight ? '#09090B' : '#F5F4EF'}
                    />
                    <circle
                      cx="160"
                      cy="160"
                      r="144"
                      fill="none"
                      stroke={tagConfig.uvBlacklight ? pal.accent : '#111114'}
                      strokeWidth="5"
                    />
                    <circle
                      cx="160"
                      cy="160"
                      r="134"
                      fill="none"
                      stroke={tagConfig.uvBlacklight ? pal.accent : '#111114'}
                      strokeWidth="1.5"
                      strokeDasharray="6 5"
                    />
                    <g transform="translate(121, 54) scale(0.65)">
                      {renderSymbolPaths(
                        tagConfig.uvBlacklight ? pal.accent : '#111114',
                        tagConfig.uvBlacklight ? '#F4F4F5' : '#3F3F46',
                      )}
                    </g>
                    <text
                      x="160"
                      y="164"
                      textAnchor="middle"
                      fill={tagConfig.uvBlacklight ? pal.accent : '#111114'}
                      fontFamily="'Bricolage Grotesque', system-ui, sans-serif"
                      fontSize="28"
                      fontWeight="800"
                      letterSpacing="-0.6"
                    >
                      HATUENDI
                    </text>
                    <text
                      x="160"
                      y="186"
                      textAnchor="middle"
                      fill={tagConfig.uvBlacklight ? '#F4F4F5' : '#3F3F46'}
                      fontFamily="'JetBrains Mono', monospace"
                      fontSize="10.5"
                      fontWeight="600"
                      letterSpacing="2.2"
                    >
                      {tagTier}
                    </text>
                    <line
                      x1="88"
                      y1="200"
                      x2="232"
                      y2="200"
                      stroke={tagConfig.uvBlacklight ? pal.accent : '#111114'}
                      strokeWidth="1.2"
                      opacity="0.6"
                    />
                    <text
                      x="160"
                      y="218"
                      textAnchor="middle"
                      fill={tagConfig.uvBlacklight ? '#F4F4F5' : '#3F3F46'}
                      fontFamily="'JetBrains Mono', monospace"
                      fontSize="10.5"
                      letterSpacing="1.4"
                    >
                      {tagEventTitle} · {tagDateCode}
                    </text>
                    <text
                      x="160"
                      y="238"
                      textAnchor="middle"
                      fill={tagConfig.uvBlacklight ? pal.accent : '#111114'}
                      fontFamily="'Plus Jakarta Sans', system-ui, sans-serif"
                      fontSize="6.8"
                      fontWeight="700"
                      letterSpacing="0.9"
                    >
                      {BRAND_SLOGAN}
                    </text>
                    <text
                      x="160"
                      y="262"
                      textAnchor="middle"
                      fill={tagConfig.uvBlacklight ? '#F4F4F5' : '#3F3F46'}
                      fontFamily="'JetBrains Mono', monospace"
                      fontSize="9.5"
                      fontWeight="600"
                      letterSpacing="1.6"
                    >
                      {tagSerial}
                    </text>
                  </svg>
                </div>
              ) : (
                <div className="w-full rounded-xl border border-zinc-800 bg-[#09090B]/90 p-4 shadow-[0_20px_50px_rgba(0,0,0,0.65)]">
                  <svg
                    viewBox={tagDims.viewBox}
                    className="h-auto w-full"
                    role="img"
                    aria-label={`HATUENDI ${
                      mode === 'tyvek-entry'
                        ? 'Tyvek Door Tag'
                        : 'Woven Wristband'
                    } preview`}
                  >
                    <rect
                      x="12"
                      y="28"
                      width="876"
                      height="124"
                      rx="12"
                      fill={pal.bandBg}
                      stroke={pal.border}
                      strokeWidth="2"
                    />
                    <line
                      x1="12"
                      y1="38"
                      x2="888"
                      y2="38"
                      stroke={pal.accent}
                      strokeWidth="2"
                      opacity="0.85"
                    />
                    <line
                      x1="12"
                      y1="142"
                      x2="888"
                      y2="142"
                      stroke={pal.accent}
                      strokeWidth="2"
                      opacity="0.85"
                    />
                    {mode === 'tyvek-entry' ? (
                      <>
                        <path
                          d="M 102 36 L 112 48 L 102 60 M 102 76 L 112 88 L 102 100 M 102 116 L 112 128 L 102 140"
                          fill="none"
                          stroke={pal.accent}
                          strokeWidth="2"
                        />
                        <rect
                          x="24"
                          y="34"
                          width="64"
                          height="112"
                          rx="4"
                          fill={pal.bandAlt}
                          stroke={pal.border}
                          strokeWidth="1"
                          strokeDasharray="3 3"
                        />
                        <text
                          x="56"
                          y="94"
                          textAnchor="middle"
                          fill={pal.mutedInk}
                          fontFamily="'JetBrains Mono', monospace"
                          fontSize="10"
                          transform="rotate(-90 56 94)"
                        >
                          ADHESIVE
                        </text>
                      </>
                    ) : (
                      <>
                        <rect
                          x="24"
                          y="26"
                          width="84"
                          height="128"
                          rx="10"
                          fill={pal.bandAlt}
                          stroke={pal.border}
                          strokeWidth="1.5"
                        />
                        <rect
                          x="38"
                          y="42"
                          width="12"
                          height="96"
                          rx="3"
                          fill="#09090B"
                        />
                        <rect
                          x="82"
                          y="42"
                          width="12"
                          height="96"
                          rx="3"
                          fill="#09090B"
                        />
                      </>
                    )}

                    <g transform="translate(148, 52) scale(0.62)">
                      {renderSymbolPaths(pal.ink, pal.accent)}
                    </g>
                    <text
                      x="234"
                      y="94"
                      fill={pal.ink}
                      fontFamily="'Bricolage Grotesque', system-ui, sans-serif"
                      fontSize="34"
                      fontWeight="800"
                      letterSpacing="-1"
                    >
                      HATUENDI
                    </text>
                    <text
                      x="236"
                      y="118"
                      fill={pal.accent}
                      fontFamily="'Plus Jakarta Sans', system-ui, sans-serif"
                      fontSize="8.8"
                      fontWeight="600"
                      letterSpacing="1.5"
                    >
                      {BRAND_SLOGAN}
                    </text>

                    <line
                      x1="518"
                      y1="46"
                      x2="518"
                      y2="134"
                      stroke={pal.border}
                      strokeWidth="1.5"
                    />
                    <rect
                      x="538"
                      y="54"
                      width="176"
                      height="36"
                      rx="6"
                      fill={pal.accent}
                    />
                    <text
                      x="626"
                      y="78"
                      textAnchor="middle"
                      fill="#09090B"
                      fontFamily="'Bricolage Grotesque', system-ui, sans-serif"
                      fontSize="16"
                      fontWeight="800"
                      letterSpacing="1.2"
                    >
                      {tagTier}
                    </text>
                    <text
                      x="538"
                      y="114"
                      fill={pal.ink}
                      fontFamily="'JetBrains Mono', monospace"
                      fontSize="12"
                      fontWeight="500"
                    >
                      {tagEventTitle}
                    </text>
                    <text
                      x="538"
                      y="130"
                      fill={pal.mutedInk}
                      fontFamily="'JetBrains Mono', monospace"
                      fontSize="10.5"
                    >
                      {tagDateCode}
                    </text>

                    <line
                      x1="736"
                      y1="46"
                      x2="736"
                      y2="134"
                      stroke={pal.border}
                      strokeWidth="1.5"
                      strokeDasharray="4 4"
                    />
                    <g transform="translate(766, 48) scale(0.42)">
                      {renderSymbolPaths(pal.ink, pal.accent)}
                    </g>
                    <text
                      x="810"
                      y="116"
                      textAnchor="middle"
                      fill={pal.ink}
                      fontFamily="'JetBrains Mono', monospace"
                      fontSize="15"
                      fontWeight="600"
                    >
                      {tagSerial}
                    </text>
                    <text
                      x="810"
                      y="132"
                      textAnchor="middle"
                      fill={pal.mutedInk}
                      fontFamily="'JetBrains Mono', monospace"
                      fontSize="9"
                    >
                      STUB
                    </text>
                  </svg>
                </div>
              )}
            </div>

            {mode === 'vip-pass' && (
              <div className="flex items-center justify-end border-t border-zinc-800/80 pt-4">
                <button
                  type="button"
                  onClick={() =>
                    onChangePass({
                      ...passConfig,
                      side: passConfig.side === 'front' ? 'back' : 'front',
                    })
                  }
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-[#F59E0B] hover:underline cursor-pointer"
                >
                  <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>
                    Flip to {passConfig.side === 'front' ? 'Back' : 'Front'}
                  </span>
                </button>
              </div>
            )}
          </div>

          {/* Right Controls */}
          <div className="flex flex-col justify-between gap-6 rounded-2xl border border-zinc-800 bg-[#111114] p-6 lg:col-span-5">
            {mode === 'vip-pass' ? (
              <div className="space-y-5">
                <div>
                  <div className="text-xs font-medium text-zinc-300">
                    Anodized Finish
                  </div>
                  <div
                    role="group"
                    aria-label="Anodized finish"
                    className="mt-2 grid grid-cols-2 gap-2"
                  >
                    {(Object.keys(PASS_FINISHES) as PassFinishId[]).map(
                      (id) => {
                        const f = PASS_FINISHES[id];
                        const active = passConfig.finish === id;
                        return (
                          <button
                            key={id}
                            type="button"
                            onClick={() =>
                              onChangePass({ ...passConfig, finish: id })
                            }
                            aria-pressed={active}
                            className={`flex items-center gap-2.5 rounded-lg border px-3 py-2.5 text-left transition-colors cursor-pointer ${
                              active
                                ? 'border-[#F59E0B] bg-zinc-900 text-zinc-100'
                                : 'border-zinc-800 bg-[#09090B] text-zinc-400 hover:border-zinc-600 hover:text-zinc-200'
                            }`}
                          >
                            <span
                              className="flex h-5 w-5 shrink-0 items-center justify-center rounded border border-zinc-600/60"
                              style={{ backgroundColor: f.baseTop }}
                              aria-hidden="true"
                            >
                              <span
                                className="h-2.5 w-2.5 rounded-xs"
                                style={{ backgroundColor: f.accent }}
                              />
                            </span>
                            <span className="truncate text-xs font-medium">
                              {f.name}
                            </span>
                          </button>
                        );
                      },
                    )}
                  </div>
                </div>

                <div>
                  <div className="text-xs font-medium text-zinc-300">
                    Access Tier
                  </div>
                  <div
                    role="group"
                    aria-label="Access tier"
                    className="mt-2 grid grid-cols-2 gap-1.5 rounded-lg border border-zinc-800 bg-[#09090B] p-1"
                  >
                    {ACCESS_TIERS.map((tier: AccessTierId) => {
                      const active = passConfig.tier === tier;
                      return (
                        <button
                          key={tier}
                          type="button"
                          onClick={() => onChangePass({ ...passConfig, tier })}
                          aria-pressed={active}
                          className={`rounded-md px-2.5 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                            active
                              ? 'bg-zinc-100 text-[#09090B]'
                              : 'text-zinc-400 hover:text-zinc-100'
                          }`}
                        >
                          {tier}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="pass-holder-name"
                      className="block text-xs font-medium text-zinc-300"
                    >
                      Pass Holder
                    </label>
                    <input
                      id="pass-holder-name"
                      type="text"
                      maxLength={24}
                      value={passConfig.holderName}
                      onChange={(e) =>
                        onChangePass({
                          ...passConfig,
                          holderName: e.target.value,
                        })
                      }
                      className="mt-1.5 w-full rounded-lg border border-zinc-800 bg-[#09090B] px-3 py-2 text-sm text-zinc-100 focus:border-[#F59E0B] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="pass-holder-role"
                      className="block text-xs font-medium text-zinc-300"
                    >
                      Role / Title
                    </label>
                    <input
                      id="pass-holder-role"
                      type="text"
                      maxLength={26}
                      value={passConfig.holderRole}
                      onChange={(e) =>
                        onChangePass({
                          ...passConfig,
                          holderRole: e.target.value,
                        })
                      }
                      className="mt-1.5 w-full rounded-lg border border-zinc-800 bg-[#09090B] px-3 py-2 text-sm text-zinc-100 focus:border-[#F59E0B] focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="pass-event-title"
                    className="block text-xs font-medium text-zinc-300"
                  >
                    Event Session
                  </label>
                  <input
                    id="pass-event-title"
                    type="text"
                    maxLength={24}
                    value={passConfig.eventTitle}
                    onChange={(e) =>
                      onChangePass({
                        ...passConfig,
                        eventTitle: e.target.value,
                      })
                    }
                    className="mt-1.5 w-full rounded-lg border border-zinc-800 bg-[#09090B] px-3 py-2 text-sm text-zinc-100 focus:border-[#F59E0B] focus:outline-none"
                  />
                </div>
              </div>
            ) : (
              <div className="space-y-5">
                <div>
                  <div className="text-xs font-medium text-zinc-300">
                    Band &amp; Stamp Colorway
                  </div>
                  <div
                    role="group"
                    aria-label="Hand tag colorway"
                    className="mt-2 grid grid-cols-2 gap-2"
                  >
                    {(Object.keys(HAND_TAG_PALETTES) as HandTagPaletteId[]).map(
                      (id) => {
                        const p = HAND_TAG_PALETTES[id];
                        const active = tagConfig.palette === id;
                        return (
                          <button
                            key={id}
                            type="button"
                            onClick={() =>
                              onChangeTag({ ...tagConfig, palette: id })
                            }
                            aria-pressed={active}
                            className={`flex items-center gap-2.5 rounded-lg border px-3 py-2.5 text-left transition-colors cursor-pointer ${
                              active
                                ? 'border-[#F59E0B] bg-zinc-900 text-zinc-100'
                                : 'border-zinc-800 bg-[#09090B] text-zinc-400 hover:border-zinc-600 hover:text-zinc-200'
                            }`}
                          >
                            <span
                              className="flex h-5 w-5 shrink-0 items-center justify-center rounded border border-zinc-600/60"
                              style={{ backgroundColor: p.bandBg }}
                              aria-hidden="true"
                            >
                              <span
                                className="h-2.5 w-2.5 rounded-xs"
                                style={{ backgroundColor: p.accent }}
                              />
                            </span>
                            <span className="truncate text-xs font-medium">
                              {p.name}
                            </span>
                          </button>
                        );
                      },
                    )}
                  </div>
                </div>

                <div>
                  <div className="text-xs font-medium text-zinc-300">
                    Tier Label
                  </div>
                  <div
                    role="group"
                    aria-label="Hand tag tier preset"
                    className="mt-2 grid grid-cols-2 gap-1.5 rounded-lg border border-zinc-800 bg-[#09090B] p-1"
                  >
                    {HAND_TAG_TIER_PRESETS.map((preset) => {
                      const active =
                        tagConfig.tierLabel.trim().toUpperCase() === preset;
                      return (
                        <button
                          key={preset}
                          type="button"
                          onClick={() =>
                            onChangeTag({ ...tagConfig, tierLabel: preset })
                          }
                          aria-pressed={active}
                          className={`rounded-md px-2.5 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                            active
                              ? 'bg-zinc-100 text-[#09090B]'
                              : 'text-zinc-400 hover:text-zinc-100'
                          }`}
                        >
                          {preset}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="tag-event-title"
                      className="block text-xs font-medium text-zinc-300"
                    >
                      Event Title
                    </label>
                    <input
                      id="tag-event-title"
                      type="text"
                      maxLength={20}
                      value={tagConfig.eventTitle}
                      onChange={(e) =>
                        onChangeTag({
                          ...tagConfig,
                          eventTitle: e.target.value,
                        })
                      }
                      className="mt-1.5 w-full rounded-lg border border-zinc-800 bg-[#09090B] px-3 py-2 text-sm text-zinc-100 focus:border-[#F59E0B] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="tag-date-code"
                      className="block text-xs font-medium text-zinc-300"
                    >
                      Event Date
                    </label>
                    <input
                      id="tag-date-code"
                      type="text"
                      maxLength={14}
                      value={tagConfig.dateCode}
                      onChange={(e) =>
                        onChangeTag({ ...tagConfig, dateCode: e.target.value })
                      }
                      className="mt-1.5 w-full rounded-lg border border-zinc-800 bg-[#09090B] px-3 py-2 font-mono text-xs text-zinc-100 focus:border-[#F59E0B] focus:outline-none"
                    />
                  </div>
                </div>

                {mode === 'hand-stamp' && (
                  <div>
                    <div className="text-xs font-medium text-zinc-300">
                      Stamp Ink Mode
                    </div>
                    <div
                      role="group"
                      aria-label="Stamp ink mode"
                      className="mt-2 grid grid-cols-2 gap-1.5 rounded-lg border border-zinc-800 bg-[#09090B] p-1"
                    >
                      <button
                        type="button"
                        onClick={() =>
                          onChangeTag({ ...tagConfig, uvBlacklight: true })
                        }
                        aria-pressed={tagConfig.uvBlacklight}
                        className={`inline-flex items-center justify-center gap-1.5 rounded-md px-3 py-2 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                          tagConfig.uvBlacklight
                            ? 'bg-zinc-100 text-[#09090B]'
                            : 'text-zinc-400 hover:text-zinc-100'
                        }`}
                      >
                        <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>UV Blacklight</span>
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          onChangeTag({ ...tagConfig, uvBlacklight: false })
                        }
                        aria-pressed={!tagConfig.uvBlacklight}
                        className={`inline-flex items-center justify-center gap-1.5 rounded-md px-3 py-2 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                          !tagConfig.uvBlacklight
                            ? 'bg-zinc-100 text-[#09090B]'
                            : 'text-zinc-400 hover:text-zinc-100'
                        }`}
                      >
                        <Stamp className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Matte Door Ink</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}

            <div className="border-t border-zinc-800/80 pt-5">
              <button
                type="button"
                onClick={
                  mode === 'vip-pass' ? onDownloadPassPng : onDownloadTagPng
                }
                className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#F59E0B] px-4 py-2.5 text-sm font-semibold text-[#09090B] transition-colors hover:bg-[#d97706] whitespace-nowrap cursor-pointer"
              >
                <Download className="h-4 w-4" aria-hidden="true" />
                <span>
                  {mode === 'vip-pass'
                    ? 'Save VIP Pass'
                    : 'Save Tag Artwork'}
                </span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
