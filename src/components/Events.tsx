import React, { useEffect, useState } from 'react';
import { CalendarDays, CalendarPlus, Clock, MapPin, Music, ShieldCheck, Users } from 'lucide-react';
import { ABOUT, API_BASE, EVENTS, SiteEvent, TICKETS_HREF, TICKETS_LIVE, isExternal } from '../site/siteConfig';
import { Reveal, Tilt } from '../site/effects';

const ICONS = [Music, ShieldCheck, Users];
const parse = (d: string) => new Date(`${d}T00:00:00Z`);
const today = new Date(new Date().toISOString().slice(0, 10) + 'T00:00:00Z');

const upcoming = EVENTS.filter((e) => !e.date || parse(e.date) >= today).sort((a, b) => {
  if (!a.date) return 1;
  if (!b.date) return -1;
  return a.date.localeCompare(b.date);
});

const stamp = (d: Date) => d.toISOString().replace(/[-:]/g, '').replace(/\\.\\d{3}/, '');

const downloadIcs = (e: SiteEvent) => {
  const start = new Date(e.startsAt);
  const end = new Date(start.getTime() + 6 * 3600e3);
  const ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//HATUENDI//EN', 'BEGIN:VEVENT', `UID:${stamp(start)}@hatuendi`, `DTSTAMP:${stamp(new Date())}`, `DTSTART:${stamp(start)}`, `DTEND:${stamp(end)}`, `SUMMARY:${e.title}`, `LOCATION:${e.venue}, ${e.area}`, `DESCRIPTION:${e.time}. ${e.description}`, 'END:VEVENT', 'END:VCALENDAR'].join('\\r\\n');
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([ics], { type: 'text/calendar' }));
  a.download = 'hatuendi-event.ics';
  a.click();
  URL.revokeObjectURL(a.href);
};

type ApiEvent = {
  id: string;
  title: string;
  description: string;
  slug: string;
  venueName: string;
  venueAddress: string;
  city: string;
  countryCode: string;
  startsAt: string;
  endsAt: string;
  timezone: string;
  currency: 'KES' | 'USD';
  coverImageKey: string | null;
  organisation: { displayName: string };
};

export const Events: React.FC = () => {
  const [events, setEvents] = useState<SiteEvent[]>(upcoming);
  const [loading, setLoading] = useState(Boolean(API_BASE));
  const [apiUnavailable, setApiUnavailable] = useState(false);

  useEffect(() => {
    if (!API_BASE) return;
    const controller = new AbortController();

    fetch(API_BASE + '/events/upcoming', { signal: controller.signal })
      .then(response => {
        if (!response.ok) throw new Error(`Event API returned ${response.status}`);
        return response.json() as Promise<ApiEvent[]>;
      })
      .then(data => {
        const live = data.map(event => ({
          title: event.title,
          date: event.startsAt.slice(0, 10),
          startsAt: event.startsAt,
          time: new Date(event.startsAt).toLocaleTimeString('en-KE', {
            hour: 'numeric',
            minute: '2-digit',
            timeZone: event.timezone || 'Africa/Nairobi',
          }),
          venue: event.venueName,
          area: event.city,
          description: event.description,
          ticketUrl: '',
        }));
        setEvents(live);
        setApiUnavailable(false);
      })
      .catch(error => {
        if (error instanceof Error && error.name === 'AbortError') return;
        setEvents(upcoming);
        setApiUnavailable(true);
      })
      .finally(() => setLoading(false));

    return () => controller.abort();
  }, []);

  return (
    <section id="about" className="scroll-mt-16">
      <div className="mx-auto max-w-6xl px-6 py-24">
        <Reveal>
          <p className="font-semibold text-accent-text">The event</p>
          <h2 className="mt-3 max-w-2xl font-display text-3xl font-bold tracking-tight text-ink sm:text-5xl text-balance">{ABOUT.heading}</h2>
          <p className="mt-5 max-w-2xl text-lg leading-relaxed text-muted">{ABOUT.text}</p>
        </Reveal>
        <ul className="mt-10 grid gap-5 sm:grid-cols-3">
          {ABOUT.highlights.map((h, i) => {
            const Icon = ICONS[i % ICONS.length];
            return (
              <li key={h.title}>
                <Reveal delay={i * 90}>
                  <div className="flex gap-4 rounded-2xl bg-panel p-5">
                    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-sun text-ink"><Icon className="h-5 w-5" aria-hidden="true" /></span>
                    <div><h3 className="font-display text-lg font-semibold text-ink">{h.title}</h3><p className="mt-1 text-sm text-muted">{h.text}</p></div>
                  </div>
                </Reveal>
              </li>
            );
          })}
        </ul>
        {apiUnavailable && (
          <p role="status" className="mt-8 rounded-xl border border-line bg-white px-4 py-3 text-sm text-muted">
            Live event listings are temporarily unavailable. Showing the latest site announcement instead.
          </p>
        )}
        <ul className="mt-14 space-y-6">
          {loading ? (
            <li className="rounded-3xl border border-line bg-white p-8 text-muted" role="status">Loading published events…</li>
          ) : events.length === 0 ? (
            <li className="rounded-3xl border border-line bg-white p-8">
              <h3 className="font-display text-2xl font-semibold text-ink">No published events just yet</h3>
              <p className="mt-2 text-muted">Our team is preparing the next experience. Check back soon or get in touch for updates.</p>
              <a href="#contact" className="mt-5 inline-flex rounded-full bg-accent px-6 py-3 font-semibold text-on-accent hover:bg-accent-hover">Get updates</a>
            </li>
          ) : events.map((e) => {
            const d = e.date ? parse(e.date) : null;
            const day = d ? d.toLocaleDateString('en-GB', { day: 'numeric', timeZone: 'UTC' }) : null;
            const month = d ? d.toLocaleDateString('en-GB', { month: 'short', timeZone: 'UTC' }) : null;
            const full = d ? d.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }) : 'Date to be announced';
            return (
              <li key={e.title + e.date}>
                <Reveal>
                  <Tilt>
                    <div className="glare relative grid gap-6 overflow-hidden rounded-3xl border border-line bg-white p-6 shadow-[0_20px_50px_-30px_rgba(30,27,75,0.4)] md:grid-cols-[6rem_1fr_auto] md:items-center md:p-8">
                      <div className="flex h-24 w-24 flex-col items-center justify-center rounded-xl bg-accent text-on-accent shadow-[0_12px_30px_-10px_var(--color-accent)]" aria-hidden="true">
                        {d ? (<><span className="font-display text-4xl font-extrabold leading-none tabular-nums">{day}</span><span className="mt-1 text-sm font-semibold">{month}</span></>) : (<span className="font-display text-lg font-extrabold">TBA</span>)}
                      </div>
                      <div>
                        <h3 className="font-display text-2xl font-semibold text-ink md:text-3xl">{e.title}</h3>
                        <p className="mt-2 max-w-xl text-muted">{e.description}</p>
                        <ul className="mt-4 flex flex-wrap gap-x-6 gap-y-2 text-sm text-ink/80">
                          <li className="flex items-center gap-2"><CalendarDays className="h-4 w-4 text-accent-text" aria-hidden="true" />{full}</li>
                          <li className="flex items-center gap-2"><Clock className="h-4 w-4 text-accent-text" aria-hidden="true" />{e.time}</li>
                          <li className="flex items-center gap-2"><MapPin className="h-4 w-4 text-accent-text" aria-hidden="true" />{e.venue}, {e.area}</li>
                        </ul>
                      </div>
                      <div className="flex flex-col gap-3">
                        {e.ticketUrl || TICKETS_LIVE ? (
                          <a href={e.ticketUrl || TICKETS_HREF} {...(isExternal(e.ticketUrl || TICKETS_HREF) ? { target: '_blank', rel: 'noopener noreferrer' } : {})} data-magnetic className="rounded-full bg-accent px-6 py-3 text-center font-semibold text-on-accent hover:bg-accent-hover">Get tickets</a>
                        ) : (
                          <a href="#contact" data-magnetic className="rounded-full border-2 border-ink/30 px-6 py-3 text-center font-semibold text-ink hover:bg-ink/10">Get updates</a>
                        )}
                        {e.startsAt && (
                          <button type="button" onClick={() => downloadIcs(e)} className="flex items-center justify-center gap-2 text-sm text-muted transition-colors hover:text-accent-text">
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
