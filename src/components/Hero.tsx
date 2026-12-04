import React from 'react';
import { CalendarDays, MapPin } from 'lucide-react';
import { EVENTS, SITE, TICKETS_URL } from '../site/siteConfig';
import { Countdown } from './Countdown';
import { Crowd } from './Crowd';

const photos = import.meta.glob('../assets/hero/*.{jpg,jpeg,png,webp}', { eager: true, import: 'default' }) as Record<string, string>;
const photo = Object.values(photos)[0];
const ev = EVENTS[0];

export const Hero: React.FC = () => {
  const light = !photo;
  const date = ev?.date ? new Date(`${ev.date}T00:00:00Z`).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'long', timeZone: 'UTC' }) : 'Date to be announced';
  return (
    <section id="top" className={`relative isolate overflow-hidden ${light ? 'text-ink' : 'text-bg'}`}>
      {photo ? (
        <>
          <img src={photo} alt="Crowd at a HATUENDI concert" className="absolute inset-0 -z-10 h-full w-full object-cover" />
          <div className="absolute inset-0 -z-10 bg-gradient-to-r from-ink/85 via-ink/55 to-ink/10" />
        </>
      ) : (
        <>
          <div className="absolute inset-0 -z-10 bg-gradient-to-br from-sun via-[#ff9a55] to-accent" />
          <div className="spin-slow absolute -right-40 -top-40 -z-10 h-[34rem] w-[34rem] rounded-full border-[3rem] border-bg/25" />
          <div className="absolute right-[12%] top-[18%] -z-10 h-48 w-48 rounded-full bg-bg/40 blur-sm" />
          <div className="absolute right-[28%] top-[58%] -z-10 hidden h-16 w-16 rounded-full bg-teal/80 sm:block" />
        </>
      )}
      <div className="mx-auto max-w-6xl px-6 pb-56 pt-24 sm:pt-32 lg:pb-64 lg:pt-40">
        <p className={`inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-sm font-semibold ${light ? 'bg-bg/70' : 'bg-bg/15 backdrop-blur'}`}>
          <MapPin className="h-4 w-4" aria-hidden="true" />Live in {SITE.city}
        </p>
        <h1 className="mt-6 max-w-3xl font-display text-5xl font-extrabold leading-[1.02] tracking-tight text-balance sm:text-6xl lg:text-7xl">
          {SITE.slogan.split(' ').map((w, i) => (
            <span key={i} className="word mr-[0.25em]" style={{ '--i': i } as React.CSSProperties}>{w}</span>
          ))}
        </h1>
        <p className={`mt-6 max-w-xl text-lg leading-relaxed ${light ? 'text-ink/85' : 'text-bg/90'}`}>
          Live music, great people and nights done properly. Grab your friends and be part of the next one.
        </p>
        <div className="mt-9 flex flex-wrap gap-4">
          <a href={TICKETS_URL || '#tickets'} data-magnetic className="rounded-full bg-ink px-7 py-4 font-semibold text-bg shadow-lg transition-colors hover:bg-ink/90">Get tickets</a>
          <a href="#lineup" data-magnetic className={`rounded-full border-2 px-7 py-4 font-semibold transition-colors ${light ? 'border-ink/50 hover:bg-bg/50' : 'border-bg/60 hover:bg-bg/10'}`}>See the line-up</a>
        </div>
        <p className="mt-8 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm font-semibold">
          <span className="flex items-center gap-2"><CalendarDays className="h-4 w-4" aria-hidden="true" />{date}</span>
          <span className="flex items-center gap-2"><MapPin className="h-4 w-4" aria-hidden="true" />{ev?.venue}</span>
        </p>
        <Countdown />
      </div>
      <Crowd className={`absolute inset-x-0 bottom-0 -z-10 h-48 w-full lg:h-60 ${light ? 'text-ink' : 'text-ink'}`} />
    </section>
  );
};
