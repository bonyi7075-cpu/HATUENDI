import React from 'react';
import { CalendarDays, CalendarPlus, Clock, MapPin } from 'lucide-react';
import { EVENTS, SiteEvent } from '../site/siteConfig';
import { Reveal, Tilt } from '../site/effects';

const parse = (d: string) => new Date(`${d}T00:00:00Z`);
const today = new Date(new Date().toISOString().slice(0, 10) + 'T00:00:00Z');

const upcoming = EVENTS.filter((e) => !e.date || parse(e.date) >= today).sort((a, b) => {
  if (!a.date) return 1;
  if (!b.date) return -1;
  return a.date.localeCompare(b.date);
});

const stamp = (d: Date) => d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');

const downloadIcs = (e: SiteEvent) => {
  const start = new Date(e.startsAt);
  const end = new Date(start.getTime() + 6 * 3600e3);
  const ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//HATUENDI//EN', 'BEGIN:VEVENT', `UID:${stamp(start)}@hatuendi`, `DTSTAMP:${stamp(new Date())}`, `DTSTART:${stamp(start)}`, `DTEND:${stamp(end)}`, `SUMMARY:${e.title}`, `LOCATION:${e.venue}, ${e.area}`, `DESCRIPTION:${e.time}. ${e.description}`, 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([ics], { type: 'text/calendar' }));
  a.download = 'hatuendi-event.ics';
  a.click();
  URL.revokeObjectURL(a.href);
};

export const Events: React.FC = () => {
  if (upcoming.length === 0) return null;
  return (
    <section id="events" className="scroll-mt-16">
      <div className="mx-auto max-w-6xl px-6 py-24">
        <Reveal>
          <h2 className="max-w-xl font-display text-3xl font-bold tracking-tight text-ink sm:text-4xl text-balance">Upcoming events</h2>
        </Reveal>
        <ul className="mt-12 space-y-6">
          {upcoming.map((e) => {
            const d = e.date ? parse(e.date) : null;
            const day = d ? d.toLocaleDateString('en-GB', { day: 'numeric', timeZone: 'UTC' }) : null;
            const month = d ? d.toLocaleDateString('en-GB', { month: 'short', timeZone: 'UTC' }) : null;
            const full = d ? d.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }) : 'Date to be announced';
            return (
              <li key={e.title + e.date}>
                <Reveal>
                  <Tilt>
                    <div className="glare relative grid gap-6 overflow-hidden rounded-2xl border border-line bg-panel p-6 md:grid-cols-[6rem_1fr_auto] md:items-center md:p-8">
                      <div className="flex h-24 w-24 flex-col items-center justify-center rounded-xl bg-accent text-bg shadow-[0_0_40px_-8px_var(--color-accent)]" aria-hidden="true">
                        {d ? (<><span className="font-display text-4xl font-extrabold leading-none tabular-nums">{day}</span><span className="mt-1 text-sm font-semibold">{month}</span></>) : (<span className="font-display text-lg font-extrabold">TBA</span>)}
                      </div>
                      <div>
                        <h3 className="font-display text-2xl font-semibold text-ink md:text-3xl">{e.title}</h3>
                        <p className="mt-2 max-w-xl text-muted">{e.description}</p>
                        <ul className="mt-4 flex flex-wrap gap-x-6 gap-y-2 text-sm text-ink/80">
                          <li className="flex items-center gap-2"><CalendarDays className="h-4 w-4 text-accent" aria-hidden="true" />{full}</li>
                          <li className="flex items-center gap-2"><Clock className="h-4 w-4 text-accent" aria-hidden="true" />{e.time}</li>
                          <li className="flex items-center gap-2"><MapPin className="h-4 w-4 text-accent" aria-hidden="true" />{e.venue}, {e.area}</li>
                        </ul>
                      </div>
                      <div className="flex flex-col gap-3">
                        {e.ticketUrl ? (
                          <a href={e.ticketUrl} target="_blank" rel="noopener noreferrer" data-magnetic className="rounded-md bg-accent px-6 py-3 text-center font-semibold text-bg hover:bg-accent-hover">Get tickets</a>
                        ) : (
                          <a href="#contact" data-magnetic className="rounded-md border border-ink/30 px-6 py-3 text-center font-semibold text-ink hover:bg-ink/10">Get updates</a>
                        )}
                        {e.startsAt && (
                          <button type="button" onClick={() => downloadIcs(e)} className="flex items-center justify-center gap-2 text-sm text-muted transition-colors hover:text-accent">
                            <CalendarPlus className="h-4 w-4" aria-hidden="true" />Add to calendar
                          </button>
                        )}
                      </div>
                    </div>
                  </Tilt>
                </Reveal>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
};
