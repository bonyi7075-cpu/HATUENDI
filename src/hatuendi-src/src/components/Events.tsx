import React from 'react';
import { CalendarDays, Clock, MapPin } from 'lucide-react';
import { EVENTS } from '../site/siteConfig';

const parse = (d: string) => new Date(`${d}T00:00:00Z`);
const today = new Date(new Date().toISOString().slice(0, 10) + 'T00:00:00Z');

const upcoming = EVENTS.filter((e) => !e.date || parse(e.date) >= today).sort((a, b) => {
  if (!a.date) return 1;
  if (!b.date) return -1;
  return a.date.localeCompare(b.date);
});

export const Events: React.FC = () => {
  if (upcoming.length === 0) return null;
  return (
    <section id="events" className="scroll-mt-16 border-t border-white/10">
      <div className="mx-auto max-w-6xl px-6 py-24">
        <h2 className="max-w-xl font-display text-3xl font-bold tracking-tight text-white sm:text-4xl text-balance">
          Upcoming events
        </h2>
        <ul className="mt-12 divide-y divide-white/10 border-y border-white/10">
          {upcoming.map((e) => {
            const d = e.date ? parse(e.date) : null;
            const day = d ? d.toLocaleDateString('en-GB', { day: 'numeric', timeZone: 'UTC' }) : null;
            const month = d ? d.toLocaleDateString('en-GB', { month: 'short', timeZone: 'UTC' }) : null;
            const full = d ? d.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }) : 'Date to be announced';
            return (
              <li key={e.title + e.date} className="grid gap-6 py-8 md:grid-cols-[6rem_1fr_auto] md:items-center">
                <div className="flex h-20 w-20 flex-col items-center justify-center rounded-lg bg-[#F59E0B] text-[#09090B]" aria-hidden="true">
                  {d ? (
                    <>
                      <span className="font-display text-3xl font-extrabold leading-none tabular-nums">{day}</span>
                      <span className="mt-1 text-sm font-semibold">{month}</span>
                    </>
                  ) : (
                    <span className="font-display text-lg font-extrabold">TBA</span>
                  )}
                </div>
                <div>
                  <h3 className="font-display text-2xl font-semibold text-white">{e.title}</h3>
                  <p className="mt-2 max-w-xl text-zinc-400">{e.description}</p>
                  <ul className="mt-4 flex flex-wrap gap-x-6 gap-y-2 text-sm text-zinc-300">
                    <li className="flex items-center gap-2"><CalendarDays className="h-4 w-4 text-[#F59E0B]" aria-hidden="true" />{full}</li>
                    <li className="flex items-center gap-2"><Clock className="h-4 w-4 text-[#F59E0B]" aria-hidden="true" />{e.time}</li>
                    <li className="flex items-center gap-2"><MapPin className="h-4 w-4 text-[#F59E0B]" aria-hidden="true" />{e.venue}, {e.area}</li>
                  </ul>
                </div>
                {e.ticketUrl ? (
                  <a href={e.ticketUrl} target="_blank" rel="noopener noreferrer" className="rounded-md bg-[#F59E0B] px-6 py-3 text-center font-semibold text-[#09090B] transition-colors hover:bg-[#fbbf24]">Get tickets</a>
                ) : (
                  <a href="#contact" className="rounded-md border border-white/25 px-6 py-3 text-center font-semibold text-white transition-colors hover:bg-white/10">Get updates</a>
                )}
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
};
