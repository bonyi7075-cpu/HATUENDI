import React, { useRef, useState } from 'react';
import { ArrowDownRight, Download, Upload } from 'lucide-react';
import {
  BACKGROUND_PHOTOS,
  BRAND_SLOGAN_PROSE,
  COLORWAYS,
  MARK_VARIANTS,
  type BackgroundPhotoId,
  type LogoConfig,
  type MarkVariantId,
} from '../brand/logoConfig';
import {
  getBackgroundPhotoSource,
  resolveLogoStagePalette,
} from '../brand/logoGeometry';
import { HatuendiLogoSvg } from './HatuendiLogoSvg';

interface HeroSectionProps {
  config: LogoConfig;
  onChange: (next: LogoConfig) => void;
  onDownloadPng: () => void;
}

export const HeroSection: React.FC<HeroSectionProps> = ({
  config,
  onChange,
  onDownloadPng,
}) => {
  const [stingKey, setStingKey] = useState(1);
  const [failedPhotoSrc, setFailedPhotoSrc] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const activeSpec = MARK_VARIANTS[config.variant];
  const palette = COLORWAYS[config.colorway];
  const heroPhoto = getBackgroundPhotoSource({
    ...config,
    transparentExport: false,
  });
  const showHeroPhoto = heroPhoto !== null && failedPhotoSrc !== heroPhoto.src;
  const stagePalette = resolveLogoStagePalette(config);

  const handleSelectPhoto = (id: BackgroundPhotoId) => {
    setFailedPhotoSrc(null);
    onChange({ ...config, backgroundPhoto: id, transparentExport: false });
  };

  const handleUploadCustomPhoto = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (config.customPhotoUrl) {
      URL.revokeObjectURL(config.customPhotoUrl);
    }
    const objectUrl = URL.createObjectURL(file);
    setFailedPhotoSrc(null);
    onChange({
      ...config,
      backgroundPhoto: 'custom',
      customPhotoUrl: objectUrl,
      transparentExport: false,
    });
    e.target.value = '';
  };

  return (
    <section id="identity" className="scroll-mt-20 border-b border-zinc-800/80">
      <div className="mx-auto max-w-7xl px-6 py-14 lg:py-20">
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-stretch">
          <div className="flex flex-col justify-between lg:col-span-5">
            <div>
              <div className="flex items-center gap-2.5 text-xs font-medium text-zinc-400">
                <span>HATUENDI Events</span>
                <span aria-hidden="true">·</span>
                <span>After Hours · Live</span>
              </div>

              <h1 className="mt-5 font-display text-4xl font-extrabold tracking-tight text-zinc-100 sm:text-5xl lg:text-[3.5rem] lg:leading-[1.06] text-balance">
                &ldquo;{BRAND_SLOGAN_PROSE}&rdquo;
              </h1>

              <p className="mt-5 max-w-lg text-base leading-relaxed text-zinc-400">
                Late-night warehouse sessions, rooftop sets, and live stages built
                for crowds that refuse to shut down early. Explore upcoming
                nights, anodized VIP credentials, limited capsule merch, and
                street promo drops.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-4">
                <a
                  href="#merchandise"
                  className="inline-flex items-center gap-2 rounded-lg bg-[#F59E0B] px-5 py-2.5 text-sm font-semibold text-[#09090B] transition-colors hover:bg-[#d97706] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F59E0B] whitespace-nowrap shrink-0"
                >
                  <span>Shop the Capsule</span>
                  <ArrowDownRight className="h-4 w-4" aria-hidden="true" />
                </a>

                <a
                  href="#credentials"
                  className="inline-flex items-center gap-2 rounded-lg border border-zinc-700 bg-zinc-900/70 px-4 py-2.5 text-sm font-medium text-zinc-200 transition-colors hover:border-zinc-500 hover:bg-zinc-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F59E0B] whitespace-nowrap shrink-0"
                >
                  <span>Passes &amp; Wristbands</span>
                </a>
              </div>
            </div>

            <div className="mt-10 grid grid-cols-3 gap-4 border-t border-zinc-800/80 pt-5">
              <div>
                <div className="text-xs text-zinc-500">Next Session</div>
                <div className="mt-1 font-display text-sm font-semibold text-zinc-100">
                  Nightshift 04
                </div>
              </div>
              <div>
                <div className="text-xs text-zinc-500">Doors Open</div>
                <div className="mt-1 font-mono text-sm font-medium text-zinc-100 tabular-nums">
                  23:00 — 06:00
                </div>
              </div>
              <div>
                <div className="text-xs text-zinc-500">Venue</div>
                <div className="mt-1 font-display text-sm font-semibold text-zinc-100">
                  Warehouse B
                </div>
              </div>
            </div>
          </div>

          <div className="lg:col-span-7">
            <div className="flex h-full flex-col justify-between rounded-2xl border border-zinc-800 bg-[#111114] p-5 sm:p-7">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-800/80 pb-4">
                <div className="flex items-center gap-2 text-xs font-medium text-zinc-300">
                  <span>{activeSpec.name}</span>
                  <span aria-hidden="true" className="text-zinc-600">
                    ·
                  </span>
                  <span className="text-zinc-400">{activeSpec.discipline}</span>
                </div>

                <div
                  role="group"
                  aria-label="Hero emblem variant selector"
                  className="flex items-center gap-1 rounded-lg border border-zinc-800 bg-[#09090B] p-1"
                >
                  {(Object.keys(MARK_VARIANTS) as MarkVariantId[]).map((id) => {
                    const active = config.variant === id;
                    return (
                      <button
                        key={id}
                        type="button"
                        onClick={() => {
                          onChange({ ...config, variant: id });
                          setStingKey((prev) => prev + 1);
                        }}
                        aria-pressed={active}
                        className={`rounded-md px-3 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                          active
                            ? 'bg-zinc-100 text-[#09090B]'
                            : 'text-zinc-400 hover:text-zinc-100'
                        }`}
                      >
                        {MARK_VARIANTS[id].name.split(' ')[0]}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div
                data-testid="hero-logo-stage"
                style={{
                  backgroundColor: showHeroPhoto ? '#09090B' : palette.background,
                }}
                className="relative my-5 flex min-h-[280px] flex-1 items-center justify-center overflow-hidden rounded-xl border border-zinc-800/70 px-6 py-12"
              >
                {showHeroPhoto && heroPhoto && (
                  <img
                    src={heroPhoto.src}
                    alt={heroPhoto.alt}
                    referrerPolicy="no-referrer"
                    onError={() => setFailedPhotoSrc(heroPhoto.src)}
                    className="absolute inset-0 h-full w-full object-cover"
                  />
                )}
                <div
                  className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#09090B]/85 via-[#09090B]/50 to-[#09090B]/40"
                  aria-hidden="true"
                />

                <HatuendiLogoSvg
                  config={{
                    ...config,
                    lockup: 'stacked',
                    subtitleMode: 'slogan',
                    transparentExport: true,
                    showGrid: false,
                  }}
                  animateKey={stingKey}
                  transparent
                  overrideInk={showHeroPhoto ? stagePalette.ink : palette.ink}
                  overrideAccent={
                    showHeroPhoto ? stagePalette.accent : palette.accent
                  }
                  className="relative z-10 h-auto w-full max-w-[350px] drop-shadow-[0_6px_28px_rgba(0,0,0,0.85)]"
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <div
                  role="group"
                  aria-label="Backdrop photo selector"
                  className="flex flex-wrap items-center gap-1.5"
                >
                  {BACKGROUND_PHOTOS.map((photo) => {
                    const active = config.backgroundPhoto === photo.id;
                    return (
                      <button
                        key={photo.id}
                        type="button"
                        onClick={() => handleSelectPhoto(photo.id)}
                        aria-pressed={active}
                        className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                          active
                            ? 'border-[#F59E0B] bg-zinc-900 text-zinc-100'
                            : 'border-zinc-800 bg-[#09090B] text-zinc-400 hover:border-zinc-600 hover:text-zinc-200'
                        }`}
                      >
                        <img
                          src={photo.src}
                          alt=""
                          referrerPolicy="no-referrer"
                          className="h-3.5 w-3.5 rounded-xs object-cover"
                        />
                        <span>{photo.name}</span>
                      </button>
                    );
                  })}

                  <button
                    type="button"
                    onClick={() => handleSelectPhoto('none')}
                    aria-pressed={config.backgroundPhoto === 'none'}
                    className={`rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      config.backgroundPhoto === 'none'
                        ? 'border-[#F59E0B] bg-zinc-900 text-zinc-100'
                        : 'border-zinc-800 bg-[#09090B] text-zinc-400 hover:border-zinc-600 hover:text-zinc-200'
                    }`}
                  >
                    Solid Dark
                  </button>

                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="inline-flex items-center gap-1 rounded-lg border border-zinc-800 bg-[#09090B] px-2.5 py-1.5 text-xs font-medium text-zinc-300 transition-colors hover:border-zinc-600 hover:text-zinc-100 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Upload className="h-3 w-3" aria-hidden="true" />
                    <span>Upload Photo</span>
                  </button>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    aria-label="Upload custom background photo"
                    onChange={handleUploadCustomPhoto}
                    className="hidden"
                  />
                </div>

                <button
                  type="button"
                  onClick={onDownloadPng}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-[#F59E0B] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Download className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Save Artwork</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
