import React from 'react';
import { ArrowDown, ArrowUpRight, Globe2, MapPin } from 'lucide-react';
import { EVENTS, SITE, TICKETS_HREF } from '../site/siteConfig';
import { Countdown } from './Countdown';
import { Crowd } from './Crowd';

const photos = import.meta.glob('../assets/hero/*.{jpg,jpeg,png,webp}', { eager: true, import: 'default' }) as Record<string, string>;
const photo = Object.values(photos)[0];

export const Hero: React.FC = () => {
  const event = EVENTS[0];
  return (
    <section id="top" className="relative isolate overflow-hidden bg-bg text-ink">
      {photo ? (
        <>
          <img src={photo} alt="A live crowd enjoying a HATUENDI event" className="absolute inset-0 -z-20 h-full w-full object-cover opacity-45" />
          <div className="absolute inset-0 -z-10 bg-gradient-to-r from-bg via-bg/85 to-bg/35" />
        </>
      ) : (
        <div className="absolute inset-0 -z-10 overflow-hidden">
          <div className="absolute -right-24 -top-36 h-[38rem] w-[38rem] rounded-full border border-accent/20" />
          <div className="absolute -right-8 -top-20 h-[28rem] w-[28rem] rounded-full border border-accent/15" />
          <div className="absolute right-[12%] top-[20%] h-72 w-72 rounded-full bg-accent/10 blur-3xl" />
          <div className="absolute bottom-0 left-0 h-64 w-full bg-gradient-to-t from-bg to-transparent" />
        </div>
      )}
      <div className="mx-auto max-w-7xl px-5 pb-40 pt-20 sm:px-8 sm:pb-48 sm:pt-28 lg:pt-36">
        <p className="eyebrow inline-flex items-center gap-2"><Globe2 className="h-4 w-4" /> Africa's live experiences platform</p>
        <h1 className="mt-7 max-w-5xl font-display text-5xl font-extrabold leading-[.98] tracking-[-.055em] text-balance sm:text-7xl lg:text-[6.5rem]">
          Find your people.<br /><span className="text-accent">Feel the moment.</span>
        </h1>
        <p className="mt-7 max-w-2xl text-base leading-8 text-muted sm:text-xl">
          From Nairobi nights to the festivals, culture and unforgettable experiences shaping the continent. Discover what is happening. Be part of it.
        </p>
        <div className="mt-9 flex flex-wrap items-center gap-3">
          <a href={TICKETS_HREF} className="inline-flex items-center gap-3 rounded-full bg-accent px-7 py-4 font-bold text-on-accent transition hover:bg-accent-hover">Discover experiences <ArrowUpRight className="h-5 w-5" /></a>
          <a href="#organise" className="rounded-full border border-line px-7 py-4 font-semibold text-ink transition hover:border-accent/60">I'm an organiser</a>
        </div>
        <div className="mt-12 flex flex-wrap items-center gap-x-7 gap-y-3 text-sm text-muted">
          <span className="inline-flex items-center gap-2"><MapPin className="h-4 w-4 text-accent" /> {SITE.city}</span>
          <span className="inline-flex items-center gap-2"><span className="h-1.5 w-1.5 rounded-full bg-accent" /> KES & USD ticketing</span>
          <span className="inline-flex items-center gap-2">Built for Africa. Open to the world.</span>
        </div>
        {event?.date && <Countdown />}
        <a href="#discover" aria-label="Scroll to discover events" className="mt-12 inline-flex items-center gap-2 text-xs uppercase tracking-[.2em] text-muted hover:text-accent"><ArrowDown className="h-4 w-4" /> Scroll to explore</a>
      </div>
      <Crowd className="pointer-events-none absolute inset-x-0 bottom-0 -z-10 h-32 w-full text-accent/20 sm:h-44" />
    </section>
  );
};
