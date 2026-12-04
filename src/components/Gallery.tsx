import React, { useEffect, useState } from 'react';
import { X, ChevronLeft, ChevronRight } from 'lucide-react';

const files = import.meta.glob('../assets/gallery/*.{jpg,jpeg,png,webp}', {
  eager: true,
  import: 'default',
}) as Record<string, string>;

const PHOTOS = Object.entries(files)
  .sort(([a], [b]) => a.localeCompare(b))
  .map(([path, src]) => {
    const base = path.split('/').pop()!.replace(/\.[^.]+$/, '');
    const words = base.replace(/^\d{4}-\d{2}(-\d{2})?-?/, '').replace(/[-_]+/g, ' ').trim();
    const caption = words ? words.charAt(0).toUpperCase() + words.slice(1) : 'Hatuendi night';
    return { src, caption };
  });

export const Gallery: React.FC = () => {
  const [active, setActive] = useState<number | null>(null);

  useEffect(() => {
    if (active === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setActive(null);
      if (e.key === 'ArrowRight') setActive((i) => (i === null ? i : (i + 1) % PHOTOS.length));
      if (e.key === 'ArrowLeft') setActive((i) => (i === null ? i : (i - 1 + PHOTOS.length) % PHOTOS.length));
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [active]);

  if (PHOTOS.length === 0) return null;
  const current = active === null ? null : PHOTOS[active];

  return (
    <section id="gallery" className="scroll-mt-16 border-t border-white/10">
      <div className="mx-auto max-w-6xl px-6 py-24">
        <h2 className="max-w-xl font-display text-3xl font-bold tracking-tight text-white sm:text-4xl text-balance">
          Past nights
        </h2>
        <ul className="mt-12 columns-1 gap-4 sm:columns-2 lg:columns-3">
          {PHOTOS.map((p, i) => (
            <li key={p.src} className="mb-4 break-inside-avoid">
              <button
                type="button"
                onClick={() => setActive(i)}
                aria-label={`View photo: ${p.caption}`}
                className="group block w-full overflow-hidden rounded-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F59E0B]"
              >
                <img src={p.src} alt={p.caption} loading="lazy" className="w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]" />
              </button>
            </li>
          ))}
        </ul>
      </div>

      {current && (
        <div role="dialog" aria-modal="true" aria-label={current.caption} className="fixed inset-0 z-50 flex items-center justify-center bg-black/95 p-4" onClick={() => setActive(null)}>
          <button type="button" aria-label="Close" className="absolute right-4 top-4 rounded-md p-2 text-white hover:bg-white/10" onClick={() => setActive(null)}>
            <X className="h-6 w-6" />
          </button>
          {PHOTOS.length > 1 && (
            <>
              <button type="button" aria-label="Previous photo" className="absolute left-3 rounded-md p-2 text-white hover:bg-white/10" onClick={(e) => { e.stopPropagation(); setActive((active! - 1 + PHOTOS.length) % PHOTOS.length); }}>
                <ChevronLeft className="h-8 w-8" />
              </button>
              <button type="button" aria-label="Next photo" className="absolute right-3 rounded-md p-2 text-white hover:bg-white/10" onClick={(e) => { e.stopPropagation(); setActive((active! + 1) % PHOTOS.length); }}>
                <ChevronRight className="h-8 w-8" />
              </button>
            </>
          )}
          <figure className="max-h-full max-w-5xl" onClick={(e) => e.stopPropagation()}>
            <img src={current.src} alt={current.caption} className="max-h-[80vh] w-auto rounded-md object-contain" />
            <figcaption className="mt-3 text-center text-sm text-zinc-400">{current.caption}</figcaption>
          </figure>
        </div>
      )}
    </section>
  );
};
