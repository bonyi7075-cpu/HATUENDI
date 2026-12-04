import React, { useEffect, useState } from 'react';
import { Maximize2, X } from 'lucide-react';
import { COLORWAYS, type LogoConfig } from '../brand/logoConfig';
import { HatuendiLogoSvg } from './HatuendiLogoSvg';

interface ApplicationsShowcaseProps {
  config: LogoConfig;
}

interface ApplicationItem {
  id: string;
  title: string;
  context: string;
  imageSrc?: string;
  imageAlt?: string;
  lockupOverride?: LogoConfig['lockup'];
  subtitleOverride?: LogoConfig['subtitleMode'];
  divisionOverride?: LogoConfig['division'];
}

const APPLICATIONS: ApplicationItem[] = [
  {
    id: 'warehouse',
    title: 'After-Hours Warehouse Mainstage',
    context: 'HATUENDI Nights · 02:00 AM Stage LED Visual',
    imageSrc: '/src/assets/images/afterhours_stage_crowd_1795266527035.jpg',
    imageAlt: 'Energized late-night warehouse crowd bathed in warm amber stage spotlights',
    lockupOverride: 'stacked',
    subtitleOverride: 'slogan',
  },
  {
    id: 'vip-pass',
    title: 'Anodized VIP Backstage Pass',
    context: 'HATUENDI After Hours · All-Access Lanyard',
    imageSrc: '/src/assets/images/vip_lanyard_backstage_1795266526636.jpg',
    imageAlt: 'Matte black anodized VIP backstage event pass and woven lanyard on dark concrete',
    lockupOverride: 'stacked',
    subtitleOverride: 'division',
    divisionOverride: 'AFTER HOURS',
  },
  {
    id: 'stage-rig',
    title: 'Festival Lighting & Truss Projection',
    context: 'HATUENDI Live · Arena Sound Showcase',
    imageSrc: '/src/assets/images/stage_laminate_backstage_1795265956946.jpg',
    imageAlt: 'Dark concert stage illuminated by warm amber overhead spotlight beams',
    lockupOverride: 'horizontal',
    subtitleOverride: 'division',
    divisionOverride: 'LIVE',
  },
  {
    id: 'ticket-app',
    title: 'Guestlist App & Mobile Entry Pass',
    context: 'HATUENDI Collective · Door Entry & Wristband Spec',
    lockupOverride: 'symbol',
    subtitleOverride: 'division',
    divisionOverride: 'EVENTS',
  },
];

export const ApplicationsShowcase: React.FC<ApplicationsShowcaseProps> = ({
  config,
}) => {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});
  const palette = COLORWAYS[config.colorway];

  const selectedApp = APPLICATIONS.find((a) => a.id === selectedId) ?? null;

  useEffect(() => {
    if (!selectedApp) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSelectedId(null);
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [selectedApp]);

  const markImageFailed = (id: string) => {
    setFailedImages((prev) => ({ ...prev, [id]: true }));
  };

  const renderCardOverlay = (item: ApplicationItem) => {
    const appConfig: LogoConfig = {
      ...config,
      lockup: item.lockupOverride ?? config.lockup,
      subtitleMode: item.subtitleOverride ?? config.subtitleMode,
      division: item.divisionOverride ?? config.division,
      showGrid: false,
      transparentExport: true,
    };

    if (item.id === 'ticket-app') {
      return (
        <div className="flex h-full w-full flex-col items-center justify-center gap-6 bg-gradient-to-br from-[#121218] via-[#0d0d11] to-[#09090B] p-6 sm:p-10">
          <div className="flex flex-wrap items-center justify-center gap-6 sm:gap-8">
            <div className="flex flex-col items-center gap-2">
              <div
                className="flex h-24 w-24 items-center justify-center rounded-2xl border border-zinc-700/80 shadow-lg sm:h-28 sm:w-28"
                style={{ backgroundColor: palette.background }}
              >
                <HatuendiLogoSvg
                  config={appConfig}
                  forceSymbolOnly
                  transparent
                  className="h-16 w-16 sm:h-[72px] sm:w-[72px]"
                />
              </div>
              <span className="font-mono text-[11px] text-zinc-400">
                Guestlist App Icon
              </span>
            </div>

            <div className="flex flex-col items-start gap-2.5">
              <div className="relative flex h-24 w-60 flex-col justify-between rounded-xl border border-zinc-800 bg-[#09090B] p-4 sm:h-28 sm:w-72">
                <div className="flex items-center justify-between font-mono text-[11px] text-zinc-400 tabular-nums">
                  <span>DOORS 23:00 — 06:00</span>
                  <span>VIP</span>
                </div>
                <div className="self-start">
                  <HatuendiLogoSvg
                    config={{
                      ...appConfig,
                      lockup: 'horizontal',
                      subtitleMode: 'slogan',
                    }}
                    transparent
                    overrideInk="#F4F4F5"
                    overrideAccent={palette.accent}
                    className="h-10 w-auto"
                  />
                </div>
              </div>
              <span className="font-mono text-[11px] text-zinc-400">
                Mobile Entry Pass · Slogan Lockup
              </span>
            </div>
          </div>
        </div>
      );
    }

    return (
      <>
        {item.imageSrc && !failedImages[item.id] ? (
          <img
            src={item.imageSrc}
            alt={item.imageAlt ?? item.title}
            referrerPolicy="no-referrer"
            onError={() => markImageFailed(item.id)}
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
          />
        ) : (
          <div className="h-full w-full bg-gradient-to-br from-zinc-900 via-[#111114] to-zinc-800" />
        )}
        <div
          className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/45 to-black/25"
          aria-hidden="true"
        />
        <div className="absolute inset-0 flex items-center justify-center p-8">
          <HatuendiLogoSvg
            config={appConfig}
            transparent
            overrideInk="#F4F4F5"
            overrideAccent={palette.accent}
            className={`h-auto drop-shadow-[0_6px_24px_rgba(0,0,0,0.85)] ${
              item.id === 'warehouse'
                ? 'w-full max-w-[270px]'
                : item.id === 'vip-pass'
                  ? 'w-full max-w-[190px] -rotate-12'
                  : 'w-full max-w-[280px]'
            }`}
          />
        </div>
      </>
    );
  };

  return (
    <section
      id="events"
      className="scroll-mt-20 border-b border-zinc-800/80 py-16 lg:py-24"
    >
      <div className="mx-auto max-w-7xl px-6">
        <div className="flex flex-col justify-between gap-4 border-b border-zinc-800/80 pb-8 md:flex-row md:items-end">
          <div>
            <div className="text-xs font-medium uppercase tracking-wider text-[#F59E0B]">
              Live Sessions &amp; Visuals
            </div>
            <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-zinc-100 sm:text-4xl text-balance">
              Built for mainstages, VIP decks, rigs, and guestlists
            </h2>
          </div>
          <p className="max-w-md text-sm text-zinc-400">
            Every HATUENDI touchpoint carries the same architectural presence
            from the warehouse floor to mobile entry. Select any preview to
            inspect full screen.
          </p>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-12">
          {APPLICATIONS.map((item, idx) => {
            const colSpan =
              idx === 0
                ? 'md:col-span-7'
                : idx === 1
                  ? 'md:col-span-5'
                  : idx === 2
                    ? 'md:col-span-5'
                    : 'md:col-span-7';
            return (
              <div
                key={item.id}
                className={`group overflow-hidden rounded-2xl border border-zinc-800 bg-[#111114] ${colSpan}`}
              >
                <button
                  type="button"
                  onClick={() => setSelectedId(item.id)}
                  aria-label={`Inspect ${item.title} mockup`}
                  className="relative block h-72 w-full overflow-hidden text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F59E0B] sm:h-80 cursor-pointer"
                >
                  {renderCardOverlay(item)}
                  <span
                    className="absolute top-4 right-4 inline-flex h-9 w-9 items-center justify-center rounded-lg border border-white/15 bg-black/60 text-zinc-200 opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100"
                    aria-hidden="true"
                  >
                    <Maximize2 className="h-4 w-4" />
                  </span>
                </button>
                <div className="flex items-center justify-between gap-4 border-t border-zinc-800/80 px-5 py-4">
                  <div>
                    <h3 className="font-display text-base font-semibold text-zinc-100">
                      {item.title}
                    </h3>
                    <p className="mt-0.5 text-xs text-zinc-400">
                      {item.context}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelectedId(item.id)}
                    className="text-xs font-medium text-[#F59E0B] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Inspect
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {selectedApp && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={selectedApp.title}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 backdrop-blur-sm sm:p-8"
          onClick={() => setSelectedId(null)}
        >
          <div
            className="relative w-full max-w-4xl overflow-hidden rounded-2xl border border-zinc-800 bg-[#111114]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-zinc-800 px-6 py-4">
              <div>
                <h3 className="font-display text-lg font-bold text-zinc-100">
                  {selectedApp.title}
                </h3>
                <p className="text-xs text-zinc-400">{selectedApp.context}</p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedId(null)}
                aria-label="Close application preview"
                className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-zinc-700 bg-zinc-900 text-zinc-200 transition-colors hover:border-zinc-500 hover:text-white cursor-pointer"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
            <div className="group relative h-[360px] w-full sm:h-[460px]">
              {renderCardOverlay(selectedApp)}
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
