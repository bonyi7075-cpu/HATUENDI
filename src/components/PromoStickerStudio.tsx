import React, { useState } from 'react';
import { Download } from 'lucide-react';
import { BRAND_SLOGAN, type LogoConfig } from '../brand/logoConfig';
import { getSymbolShapes } from '../brand/logoGeometry';
import {
  generatePromoQrMatrix,
  getPromoStickerDimensions,
  PROMO_CALLOUT_PRESETS,
  PROMO_STICKER_FINISHES,
  PROMO_STICKER_FORMATS,
  type PromoStickerConfig,
  type PromoStickerFinishId,
  type PromoStickerFormatId,
} from '../brand/promoSticker';

interface PromoStickerStudioProps {
  logoConfig: LogoConfig;
  stickerConfig: PromoStickerConfig;
  onChange: (next: PromoStickerConfig) => void;
  onDownloadStickerPng: () => void;
}

export const PromoStickerStudio: React.FC<PromoStickerStudioProps> = ({
  logoConfig,
  stickerConfig,
  onChange,
  onDownloadStickerPng,
}) => {
  const [tilt, setTilt] = useState({ x: 0, y: 0 });
  const formatMeta =
    PROMO_STICKER_FORMATS.find((f) => f.id === stickerConfig.format) ??
    PROMO_STICKER_FORMATS[0];
  const fin = PROMO_STICKER_FINISHES[stickerConfig.finish];
  const dims = getPromoStickerDimensions(stickerConfig.format);
  const shapes = getSymbolShapes(logoConfig.variant);

  const promoTag = (
    stickerConfig.promoTag.trim() || 'STREET TEAM'
  ).toUpperCase();
  const eventLine = (
    stickerConfig.eventLine.trim() || 'NIGHTSHIFT 04 · WAREHOUSE B'
  ).toUpperCase();
  const promoUrl = (
    stickerConfig.promoUrl.trim() || 'HATUENDI.CLUB/N04'
  ).toUpperCase();

  const qrMatrix = generatePromoQrMatrix(
    `${promoTag}-${eventLine}-${promoUrl}`,
    9,
  );

  const isHolo = stickerConfig.finish === 'prism-holo';
  const fillBg = isHolo ? 'url(#studioHoloSheen)' : fin.stickerBg;
  const strokeEdge = isHolo ? 'url(#studioHoloStroke)' : fin.border;

  const update = (patch: Partial<PromoStickerConfig>) => {
    onChange({ ...stickerConfig, ...patch });
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width - 0.5;
    const ny = (e.clientY - rect.top) / rect.height - 0.5;
    setTilt({ x: -ny * 5, y: nx * 6 });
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

  const renderQrCells = (x0: number, y0: number, cellSize: number) =>
    qrMatrix.flatMap((row, r) =>
      row.map((filled, c) =>
        filled ? (
          <rect
            key={`${r}-${c}`}
            x={x0 + c * cellSize}
            y={y0 + r * cellSize}
            width={cellSize - 0.8}
            height={cellSize - 0.8}
            rx={1}
            fill={fin.ink}
          />
        ) : null,
      ),
    );

  const renderHoloDefs = () =>
    isHolo ? (
      <defs>
        <linearGradient
          id="studioHoloSheen"
          x1="0%"
          y1="0%"
          x2="100%"
          y2="100%"
        >
          <stop offset="0%" stopColor="#1E1B4B" />
          <stop offset="28%" stopColor="#0F172A" />
          <stop offset="52%" stopColor="#134E4A" />
          <stop offset="76%" stopColor="#312E81" />
          <stop offset="100%" stopColor="#451A03" />
        </linearGradient>
        <linearGradient id="studioHoloStroke" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#38BDF8" />
          <stop offset="50%" stopColor="#FBBF24" />
          <stop offset="100%" stopColor="#FB7185" />
        </linearGradient>
      </defs>
    ) : null;

  return (
    <section
      id="promo"
      className="scroll-mt-20 border-b border-zinc-800/80 py-16 lg:py-24"
    >
      <div className="mx-auto max-w-7xl px-6">
        <div className="flex flex-col justify-between gap-6 border-b border-zinc-800/80 pb-8 lg:flex-row lg:items-end">
          <div className="max-w-xl">
            <div className="text-xs font-medium uppercase tracking-wider text-[#F59E0B]">
              Promotional Street Kit
            </div>
            <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-zinc-100 sm:text-4xl text-balance">
              Die-cut vinyl stickers, street bumpers, and A5 promo packs
            </h2>
          </div>

          <div
            role="group"
            aria-label="Promotional sticker format"
            className="inline-flex max-w-full shrink-0 flex-wrap items-center gap-1 rounded-lg border border-zinc-800 bg-[#111114] p-1 sm:flex-nowrap"
          >
            {PROMO_STICKER_FORMATS.map((fmt) => {
              const active = stickerConfig.format === fmt.id;
              return (
                <button
                  key={fmt.id}
                  type="button"
                  onClick={() =>
                    update({ format: fmt.id as PromoStickerFormatId })
                  }
                  aria-pressed={active}
                  className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-zinc-100 text-[#09090B]'
                      : 'text-zinc-400 hover:text-zinc-100'
                  }`}
                >
                  {fmt.name}
                </button>
              );
            })}
          </div>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-8 lg:grid-cols-12">
          {/* Preview Stage */}
          <div className="flex flex-col justify-between rounded-2xl border border-zinc-800 bg-[#111114] p-6 sm:p-8 lg:col-span-7">
            <div className="flex items-center justify-between border-b border-zinc-800/80 pb-4 text-xs text-zinc-400">
              <span>{fin.materialSpec}</span>
              <span className="font-mono text-zinc-300">{formatMeta.name}</span>
            </div>

            <div
              data-testid="promo-sticker-stage"
              onMouseMove={handleMouseMove}
              onMouseLeave={() => setTilt({ x: 0, y: 0 })}
              className="relative my-6 flex flex-1 flex-col items-center justify-center overflow-hidden rounded-xl border border-zinc-800/80 bg-[radial-gradient(circle_at_50%_20%,rgba(245,158,11,0.09),rgba(9,9,11,0.98)_72%)] px-5 py-10 sm:px-8"
            >
              <div
                className="relative z-10 flex w-full flex-col items-center gap-5 transition-transform duration-200 ease-out"
                style={{
                  transform: `perspective(1000px) rotateX(${tilt.x}deg) rotateY(${tilt.y}deg)`,
                }}
              >
                {stickerConfig.format === 'die-cut-crest' && (
                  <div className="drop-shadow-[0_24px_48px_rgba(0,0,0,0.75)]">
                    <svg
                      viewBox={dims.viewBox}
                      className="h-auto w-full max-w-[300px]"
                      role="img"
                      aria-label="HATUENDI die-cut promotional crest sticker preview"
                    >
                      {renderHoloDefs()}
                      <rect
                        x="24"
                        y="24"
                        width="312"
                        height="312"
                        rx="44"
                        fill={fillBg}
                        stroke={strokeEdge}
                        strokeWidth="3"
                      />
                      <rect
                        x="34"
                        y="34"
                        width="292"
                        height="292"
                        rx="36"
                        fill="none"
                        stroke={fin.ink}
                        strokeWidth="1"
                        opacity="0.16"
                      />
                      <g transform="translate(120, 56) scale(1)">
                        {renderSymbolPaths(fin.ink, fin.accent)}
                      </g>
                      <text
                        x="180"
                        y="218"
                        textAnchor="middle"
                        fill={fin.ink}
                        fontFamily="'Bricolage Grotesque', system-ui, sans-serif"
                        fontSize="40"
                        fontWeight="800"
                        letterSpacing="-1.2"
                      >
                        HATUENDI
                      </text>
                      <text
                        x="180"
                        y="238"
                        textAnchor="middle"
                        fill={fin.accent}
                        fontFamily="'Plus Jakarta Sans', system-ui, sans-serif"
                        fontSize="8.2"
                        fontWeight="700"
                        letterSpacing="1.2"
                      >
                        {BRAND_SLOGAN}
                      </text>
                      <rect
                        x="74"
                        y="254"
                        width="212"
                        height="28"
                        rx="6"
                        fill={fin.accent}
                      />
                      <text
                        x="180"
                        y="272.5"
                        textAnchor="middle"
                        fill={fin.badgeTextInk}
                        fontFamily="'Bricolage Grotesque', system-ui, sans-serif"
                        fontSize="11.5"
                        fontWeight="800"
                        letterSpacing="1.4"
                      >
                        {promoTag}
                      </text>
                      <text
                        x="180"
                        y="302"
                        textAnchor="middle"
                        fill={fin.mutedInk}
                        fontFamily="'JetBrains Mono', monospace"
                        fontSize="9.5"
                        letterSpacing="1.1"
                      >
                        {eventLine}
                      </text>
                      <text
                        x="180"
                        y="317"
                        textAnchor="middle"
                        fill={fin.ink}
                        fontFamily="'JetBrains Mono', monospace"
                        fontSize="9"
                        fontWeight="600"
                        letterSpacing="1.1"
                      >
                        {promoUrl}
                      </text>
                    </svg>
                  </div>
                )}

                {stickerConfig.format === 'street-bumper' && (
                  <div className="w-full drop-shadow-[0_24px_48px_rgba(0,0,0,0.75)]">
                    <svg
                      viewBox={dims.viewBox}
                      className="h-auto w-full"
                      role="img"
                      aria-label="HATUENDI street promotional bumper sticker preview"
                    >
                      {renderHoloDefs()}
                      <rect
                        x="18"
                        y="18"
                        width="744"
                        height="204"
                        rx="14"
                        fill={fillBg}
                        stroke={strokeEdge}
                        strokeWidth="2"
                      />
                      <rect
                        x="18"
                        y="18"
                        width="744"
                        height="8"
                        rx="4"
                        fill={fin.accent}
                        opacity="0.9"
                      />
                      <g transform="translate(42, 58) scale(0.95)">
                        {renderSymbolPaths(fin.ink, fin.accent)}
                      </g>
                      <text
                        x="172"
                        y="114"
                        fill={fin.ink}
                        fontFamily="'Bricolage Grotesque', system-ui, sans-serif"
                        fontSize="48"
                        fontWeight="800"
                        letterSpacing="-1.4"
                      >
                        HATUENDI
                      </text>
                      <text
                        x="174"
                        y="138"
                        fill={fin.accent}
                        fontFamily="'Plus Jakarta Sans', system-ui, sans-serif"
                        fontSize="10.5"
                        fontWeight="700"
                        letterSpacing="1.8"
                      >
                        {BRAND_SLOGAN}
                      </text>
                      <rect
                        x="174"
                        y="158"
                        width="186"
                        height="32"
                        rx="6"
                        fill={fin.accent}
                      />
                      <text
                        x="267"
                        y="179"
                        textAnchor="middle"
                        fill={fin.badgeTextInk}
                        fontFamily="'Bricolage Grotesque', system-ui, sans-serif"
                        fontSize="12.5"
                        fontWeight="800"
                        letterSpacing="1.2"
                      >
                        {promoTag}
                      </text>
                      <text
                        x="374"
                        y="172"
                        fill={fin.ink}
                        fontFamily="'JetBrains Mono', monospace"
                        fontSize="11"
                        fontWeight="600"
                        letterSpacing="1.1"
                      >
                        {eventLine}
                      </text>
                      <text
                        x="374"
                        y="190"
                        fill={fin.mutedInk}
                        fontFamily="'JetBrains Mono', monospace"
                        fontSize="10.5"
                        letterSpacing="1.2"
                      >
                        {promoUrl}
                      </text>
                      <line
                        x1="636"
                        y1="42"
                        x2="636"
                        y2="198"
                        stroke={fin.border}
                        strokeWidth="1.5"
                        strokeDasharray="4 4"
                      />
                      <rect
                        x="654"
                        y="52"
                        width="96"
                        height="96"
                        rx="8"
                        fill={fin.stickerAlt}
                        stroke={fin.border}
                        strokeWidth="1"
                      />
                      {renderQrCells(664, 62, 8.5)}
                      <text
                        x="702"
                        y="172"
                        textAnchor="middle"
                        fill={fin.ink}
                        fontFamily="'JetBrains Mono', monospace"
                        fontSize="9.5"
                        fontWeight="700"
                        letterSpacing="1.2"
                      >
                        SCAN DROP
                      </text>
                      <text
                        x="702"
                        y="188"
                        textAnchor="middle"
                        fill={fin.mutedInk}
                        fontFamily="'JetBrains Mono', monospace"
                        fontSize="8.5"
                        letterSpacing="0.8"
                      >
                        23:00–06:00
                      </text>
                    </svg>
                  </div>
                )}

                {stickerConfig.format === 'promo-sheet' && (
                  <div className="w-full drop-shadow-[0_24px_48px_rgba(0,0,0,0.75)]">
                    <svg
                      viewBox={dims.viewBox}
                      className="h-auto w-full"
                      role="img"
                      aria-label="HATUENDI 6-up promotional sticker sheet preview"
                    >
                      {renderHoloDefs()}
                      <rect
                        width="720"
                        height="540"
                        rx="22"
                        fill="#0D0D10"
                        stroke="#27272A"
                        strokeWidth="1.5"
                      />
                      <text
                        x="34"
                        y="34"
                        fill="#A1A1AA"
                        fontFamily="'JetBrains Mono', monospace"
                        fontSize="10"
                        letterSpacing="1.6"
                      >
                        HATUENDI PROMO PACK · 6 STICKERS
                      </text>
                      <text
                        x="686"
                        y="34"
                        textAnchor="end"
                        fill={fin.accent}
                        fontFamily="'JetBrains Mono', monospace"
                        fontSize="10"
                        letterSpacing="1.4"
                      >
                        {fin.name.toUpperCase()}
                      </text>

                      {/* Sticker 1 */}
                      <g>
                        <circle
                          cx="132"
                          cy="148"
                          r="82"
                          fill={fillBg}
                          stroke={strokeEdge}
                          strokeWidth="2.5"
                        />
                        <g transform="translate(96, 86) scale(0.6)">
                          {renderSymbolPaths(fin.ink, fin.accent)}
                        </g>
                        <text
                          x="132"
                          y="182"
                          textAnchor="middle"
                          fill={fin.ink}
                          fontFamily="'Bricolage Grotesque', system-ui, sans-serif"
                          fontSize="20"
                          fontWeight="800"
                          letterSpacing="-0.6"
                        >
                          HATUENDI
                        </text>
                        <text
                          x="132"
                          y="200"
                          textAnchor="middle"
                          fill={fin.accent}
                          fontFamily="'JetBrains Mono', monospace"
                          fontSize="8"
                          fontWeight="700"
                          letterSpacing="1.4"
                        >
                          {promoTag}
                        </text>
                      </g>

                      {/* Sticker 2 */}
                      <g>
                        <rect
                          x="256"
                          y="72"
                          width="426"
                          height="90"
                          rx="12"
                          fill={fillBg}
                          stroke={strokeEdge}
                          strokeWidth="2"
                        />
                        <g transform="translate(278, 92) scale(0.45)">
                          {renderSymbolPaths(fin.ink, fin.accent)}
                        </g>
                        <text
                          x="348"
                          y="122"
                          fill={fin.ink}
                          fontFamily="'Bricolage Grotesque', system-ui, sans-serif"
                          fontSize="32"
                          fontWeight="800"
                          letterSpacing="-1"
                        >
                          HATUENDI
                        </text>
                        <text
                          x="350"
                          y="142"
                          fill={fin.accent}
                          fontFamily="'Plus Jakarta Sans', system-ui, sans-serif"
                          fontSize="8.5"
                          fontWeight="700"
                          letterSpacing="1.4"
                        >
                          {BRAND_SLOGAN}
                        </text>
                      </g>

                      {/* Sticker 3 */}
                      <g>
                        <rect
                          x="256"
                          y="194"
                          width="426"
                          height="106"
                          rx="12"
                          fill={fin.accent}
                          stroke={strokeEdge}
                          strokeWidth="2"
                        />
                        <g transform="translate(276, 214) scale(0.55)">
                          {renderSymbolPaths(fin.badgeTextInk, fin.stickerBg)}
                        </g>
                        <text
                          x="356"
                          y="232"
                          fill={fin.badgeTextInk}
                          fontFamily="'Bricolage Grotesque', system-ui, sans-serif"
                          fontSize="22"
                          fontWeight="800"
                          letterSpacing="0.4"
                        >
                          {promoTag}
                        </text>
                        <text
                          x="356"
                          y="256"
                          fill={fin.badgeTextInk}
                          fontFamily="'JetBrains Mono', monospace"
                          fontSize="11.5"
                          fontWeight="700"
                          letterSpacing="1.2"
                        >
                          {eventLine}
                        </text>
                        <text
                          x="356"
                          y="278"
                          fill={fin.badgeTextInk}
                          fontFamily="'JetBrains Mono', monospace"
                          fontSize="10.5"
                          opacity="0.88"
                        >
                          {promoUrl}
                        </text>
                      </g>

                      {/* Sticker 4 */}
                      <g>
                        <rect
                          x="42"
                          y="272"
                          width="180"
                          height="70"
                          rx="12"
                          fill={fillBg}
                          stroke={strokeEdge}
                          strokeWidth="2"
                        />
                        <text
                          x="132"
                          y="303"
                          textAnchor="middle"
                          fill={fin.accent}
                          fontFamily="'JetBrains Mono', monospace"
                          fontSize="14"
                          fontWeight="700"
                          letterSpacing="1.8"
                        >
                          23:00 — 06:00
                        </text>
                        <text
                          x="132"
                          y="324"
                          textAnchor="middle"
                          fill={fin.ink}
                          fontFamily="'Plus Jakarta Sans', system-ui, sans-serif"
                          fontSize="9"
                          fontWeight="700"
                          letterSpacing="1.4"
                        >
                          AFTER HOURS SERIES
                        </text>
                      </g>

                      {/* Sticker 5 */}
                      <g>
                        <rect
                          x="42"
                          y="372"
                          width="180"
                          height="126"
                          rx="14"
                          fill={fillBg}
                          stroke={strokeEdge}
                          strokeWidth="2"
                        />
                        <g transform="translate(96, 384) scale(0.6)">
                          {renderSymbolPaths(fin.ink, fin.accent)}
                        </g>
                        <text
                          x="132"
                          y="478"
                          textAnchor="middle"
                          fill={fin.mutedInk}
                          fontFamily="'JetBrains Mono', monospace"
                          fontSize="9"
                          fontWeight="600"
                          letterSpacing="1.6"
                        >
                          PORTAL MARK · STREET KIT
                        </text>
                      </g>

                      {/* Sticker 6 */}
                      <g>
                        <rect
                          x="256"
                          y="336"
                          width="426"
                          height="162"
                          rx="14"
                          fill={fillBg}
                          stroke={strokeEdge}
                          strokeWidth="2"
                        />
                        <text
                          x="280"
                          y="378"
                          fill={fin.accent}
                          fontFamily="'JetBrains Mono', monospace"
                          fontSize="10.5"
                          fontWeight="700"
                          letterSpacing="1.8"
                        >
                          SCAN FOR GUESTLIST &amp; DROP
                        </text>
                        <text
                          x="280"
                          y="416"
                          fill={fin.ink}
                          fontFamily="'Bricolage Grotesque', system-ui, sans-serif"
                          fontSize="30"
                          fontWeight="800"
                          letterSpacing="-0.8"
                        >
                          HATUENDI
                        </text>
                        <text
                          x="280"
                          y="446"
                          fill={fin.mutedInk}
                          fontFamily="'JetBrains Mono', monospace"
                          fontSize="10.5"
                          letterSpacing="0.9"
                        >
                          {eventLine}
                        </text>
                        <text
                          x="280"
                          y="470"
                          fill={fin.accent}
                          fontFamily="'JetBrains Mono', monospace"
                          fontSize="10.5"
                          fontWeight="700"
                          letterSpacing="1.1"
                        >
                          {promoUrl}
                        </text>
                        <rect
                          x="574"
                          y="356"
                          width="84"
                          height="84"
                          rx="8"
                          fill={fin.stickerAlt}
                          stroke={fin.border}
                          strokeWidth="1"
                        />
                        {renderQrCells(584, 366, 7.2)}
                        <text
                          x="616"
                          y="460"
                          textAnchor="middle"
                          fill={fin.ink}
                          fontFamily="'JetBrains Mono', monospace"
                          fontSize="9.5"
                          fontWeight="700"
                          letterSpacing="1.2"
                        >
                          VIP ENTRY
                        </text>
                        <text
                          x="616"
                          y="474"
                          textAnchor="middle"
                          fill={fin.mutedInk}
                          fontFamily="'JetBrains Mono', monospace"
                          fontSize="8.5"
                          letterSpacing="1"
                        >
                          PROMO CODE
                        </text>
                      </g>
                    </svg>
                  </div>
                )}

                <p className="max-w-lg text-center text-xs text-zinc-400">
                  {formatMeta.description}
                </p>
              </div>
            </div>
          </div>

          {/* Right Controls */}
          <div className="flex flex-col justify-between gap-6 rounded-2xl border border-zinc-800 bg-[#111114] p-6 lg:col-span-5">
            <div className="space-y-5">
              <div>
                <div className="text-xs font-medium text-zinc-300">
                  Vinyl Finish
                </div>
                <div
                  role="group"
                  aria-label="Sticker vinyl finish"
                  className="mt-2 grid grid-cols-2 gap-2"
                >
                  {(
                    Object.keys(PROMO_STICKER_FINISHES) as PromoStickerFinishId[]
                  ).map((id) => {
                    const f = PROMO_STICKER_FINISHES[id];
                    const active = stickerConfig.finish === id;
                    return (
                      <button
                        key={id}
                        type="button"
                        onClick={() => update({ finish: id })}
                        aria-pressed={active}
                        className={`flex items-center gap-2.5 rounded-lg border px-3 py-2.5 text-left transition-colors cursor-pointer ${
                          active
                            ? 'border-[#F59E0B] bg-zinc-900 text-zinc-100'
                            : 'border-zinc-800 bg-[#09090B] text-zinc-400 hover:border-zinc-600 hover:text-zinc-200'
                        }`}
                      >
                        <span
                          className="flex h-5 w-5 shrink-0 items-center justify-center rounded border border-zinc-600/60"
                          style={{ backgroundColor: f.stickerBg }}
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
                  })}
                </div>
              </div>

              <div>
                <div className="text-xs font-medium text-zinc-300">
                  Promo Callout
                </div>
                <div
                  role="group"
                  aria-label="Promo callout preset"
                  className="mt-2 grid grid-cols-2 gap-1.5 rounded-lg border border-zinc-800 bg-[#09090B] p-1"
                >
                  {PROMO_CALLOUT_PRESETS.map((preset) => {
                    const active =
                      stickerConfig.promoTag.trim().toUpperCase() === preset;
                    return (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => update({ promoTag: preset })}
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

              <div>
                <label
                  htmlFor="sticker-event-line"
                  className="block text-xs font-medium text-zinc-300"
                >
                  Event / Campaign Line
                </label>
                <input
                  id="sticker-event-line"
                  type="text"
                  maxLength={30}
                  value={stickerConfig.eventLine}
                  onChange={(e) => update({ eventLine: e.target.value })}
                  className="mt-1.5 w-full rounded-lg border border-zinc-800 bg-[#09090B] px-3 py-2 font-mono text-xs text-zinc-100 focus:border-[#F59E0B] focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="sticker-promo-url"
                  className="block text-xs font-medium text-zinc-300"
                >
                  Guestlist Link / Promo Code
                </label>
                <input
                  id="sticker-promo-url"
                  type="text"
                  maxLength={26}
                  value={stickerConfig.promoUrl}
                  onChange={(e) => update({ promoUrl: e.target.value })}
                  className="mt-1.5 w-full rounded-lg border border-zinc-800 bg-[#09090B] px-3 py-2 font-mono text-xs text-zinc-100 focus:border-[#F59E0B] focus:outline-none"
                />
              </div>
            </div>

            <div className="border-t border-zinc-800/80 pt-5">
              <button
                type="button"
                onClick={onDownloadStickerPng}
                className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#F59E0B] px-4 py-2.5 text-sm font-semibold text-[#09090B] transition-colors hover:bg-[#d97706] whitespace-nowrap cursor-pointer"
              >
                <Download className="h-4 w-4" aria-hidden="true" />
                <span>Download Sticker Pack</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
