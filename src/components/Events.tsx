import React, { useEffect, useMemo, useState } from 'react';
import { ArrowUpRight, CalendarDays, MapPin, Search, Ticket } from 'lucide-react';
import { API_BASE } from '../site/siteConfig';
import { Reveal } from '../site/effects';

type ApiEvent = {
  id: string;
  title: string;
  description: string;
  venueName: string;
  city: string;
  countryCode: string;
  startsAt: string;
  timezone: string;
  currency: 'KES' | 'USD';
};

const art = [
  'from-[#7b3b20] via-[#3c2118] to-[#17100c]',
  'from-[#6a3420] via-[#382017] to-[#17100c]',
  'from-[#9b4a20] via-[#51291a] to-[#17100c]',
];

export const Events: React.FC = () => {
  const [events, setEvents] = useState<ApiEvent[]>([]);
  const [loading, setLoading] = useState(Boolean(API_BASE));
  const [unavailable, setUnavailable] = useState(false);
  const [query, setQuery] = useState('');

  useEffect(() => {
    if (!API_BASE) return;
    const controller = new AbortController();
    fetch(API_BASE + '/events/upcoming', { signal: controller.signal })
      .then(response => {
        if (!response.ok) throw new Error('Could not load events');
        return response.json() as Promise<ApiEvent[]>;
      })
      .then(data => {
        setEvents(data.filter(event => new Date(event.startsAt).getTime() >= Date.now()).sort((a, b) => a.startsAt.localeCompare(b.startsAt)));
        setUnavailable(false);
      })
      .catch(error => {
        if (error instanceof Error && error.name === 'AbortError') return;
        setUnavailable(true);
      })
      .finally(() => setLoading(false));
    return () => controller.abort();
  }, []);

  const visible = useMemo(() => {
    const term = query.trim().toLowerCase();
    if (!term) return events;
    return events.filter(event => [event.title, event.city, event.venueName, event.description].some(value => value?.toLowerCase().includes(term)));
  }, [events, query]);

  return (
    <section id="discover" className="scroll-mt-24 border-b border-white/10 bg-bg">
      <div className="mx-auto max-w-7xl px-5 py-24 sm:px-8 lg:py-28">
        <Reveal>
          <div className="flex flex-col gap-8 md:flex-row md:items-end md:justify-between">
            <div className="max-w-2xl">
              <p className="eyebrow">Save your spot</p>
              <h2 className="mt-4 font-display text-4xl font-extrabold tracking-[-.04em] text-white sm:text-6xl">The next big thing<br /><span className="text-accent">is on the calendar.</span></h2>
              <p className="mt-5 max-w-xl text-base leading-7 text-muted">Find the next HATUENDI experience. Dates, venues and ticket availability appear here as soon as events are officially announced.</p>
            </div>
            <label className="flex w-full items-center gap-3 rounded-full border border-white/15 bg-white/[.04] px-5 py-3.5 text-white/60 md:max-w-xs">
              <Search className="h-4 w-4 shrink-0 text-accent" />
              <span className="sr-only">Search events or cities</span>
              <input value={query} onChange={event => setQuery(event.target.value)} placeholder="Search events or cities" className="w-full bg-transparent text-sm text-white outline-none placeholder:text-white/40" />
            </label>
          </div>
        </Reveal>

        {loading ? (
          <div className="mt-12 rounded-3xl border border-white/10 bg-panel p-10 text-center text-muted" role="status">Finding the next HATUENDI experiences…</div>
        ) : unavailable ? (
          <div className="mt-12 rounded-3xl border border-white/10 bg-panel p-10 text-center">
            <p className="eyebrow">A little pause</p><h3 className="mt-3 font-display text-2xl font-bold text-white">Event listings are taking a breather.</h3>
            <p className="mt-2 text-sm text-muted">Please check back shortly or contact our team for announcements.</p>
            <a href="#contact" className="mt-6 inline-flex items-center gap-2 rounded-full bg-accent px-6 py-3 font-bold text-on-accent">Get in touch <ArrowUpRight className="h-4 w-4" /></a>
          </div>
        ) : visible.length === 0 ? (
          <div className="mt-12 overflow-hidden rounded-3xl border border-white/10 bg-panel">
            <div className="grid gap-8 p-8 sm:p-12 md:grid-cols-[1fr_auto] md:items-center">
              <div><p className="eyebrow">{query ? 'No matches just yet' : 'Stay close'}</p><h3 className="mt-3 max-w-xl font-display text-3xl font-extrabold text-white sm:text-4xl">{query ? 'Try another event or city.' : 'We are getting the next one ready.'}</h3><p className="mt-3 max-w-lg leading-7 text-muted">{query ? 'Try a different search, or clear the search to see all upcoming announcements.' : 'The next HATUENDI date will appear here as soon as it is confirmed. No made-up dates, no guesswork — just the real details when they are ready.'}</p></div>
              <a href="#contact" className="inline-flex items-center justify-center gap-2 rounded-full bg-accent px-6 py-3.5 font-bold text-on-accent">Keep me in the loop <ArrowUpRight className="h-4 w-4" /></a>
            </div>
            <div className="h-2 bg-gradient-to-r from-accent via-[#a78bfa] to-[#f08a4b]" />
          </div>
        ) : (
          <div className="mt-12 grid gap-5 md:grid-cols-2 xl:grid-cols-3">
            {visible.map((event, index) => {
              const date = new Date(event.startsAt);
              const day = new Intl.DateTimeFormat('en', { day: '2-digit', timeZone: event.timezone || 'Africa/Nairobi' }).format(date);
              const month = new Intl.DateTimeFormat('en', { month: 'short', timeZone: event.timezone || 'Africa/Nairobi' }).format(date);
              const fullDate = new Intl.DateTimeFormat('en', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: event.timezone || 'Africa/Nairobi' }).format(date);
              const time = new Intl.DateTimeFormat('en', { hour: 'numeric', minute: '2-digit', timeZone: event.timezone || 'Africa/Nairobi' }).format(date);
              return (
                <Reveal key={event.id} delay={index * 70}>
                  <article className="group h-full overflow-hidden rounded-[1.7rem] border border-white/10 bg-panel transition duration-300 hover:-translate-y-1 hover:border-accent/40">
                    <div className={`relative flex h-52 items-end overflow-hidden bg-gradient-to-br ${art[index % art.length]} p-6`}>
                      <div className="absolute -right-8 -top-14 h-52 w-52 rounded-full border border-white/15 transition duration-700 group-hover:scale-110" />
                      <div className="absolute -right-1 top-2 h-40 w-40 rounded-full border border-white/10" />
                      <div className="absolute right-9 top-10 h-24 w-24 rotate-12 rounded-3xl border border-accent/40 bg-accent/10 backdrop-blur-sm" />
                      <div className="relative flex items-end gap-3">
                        <div className="flex h-[4.6rem] w-[4.6rem] flex-col items-center justify-center rounded-2xl bg-accent text-on-accent"><span className="font-display text-3xl font-extrabold leading-none">{day}</span><span className="mt-1 text-[10px] font-bold uppercase tracking-widest">{month}</span></div>
                        <span className="mb-1 rounded-full border border-white/20 bg-black/20 px-3 py-1.5 text-[10px] font-bold uppercase tracking-[.18em] text-white backdrop-blur">HATUENDI presents</span>
                      </div>
                    </div>
                    <div className="p-6">
                      <h3 className="font-display text-2xl font-bold text-white">{event.title}</h3>
                      <p className="mt-2 line-clamp-3 min-h-[4.5rem] text-sm leading-6 text-muted">{event.description}</p>
                      <div className="mt-5 space-y-2 border-t border-white/10 pt-4 text-sm text-white/65">
                        <p className="flex items-center gap-2"><CalendarDays className="h-4 w-4 text-accent" />{fullDate} · {time}</p>
                        <p className="flex items-center gap-2"><MapPin className="h-4 w-4 text-accent" />{event.venueName}, {event.city}</p>
                      </div>
                      <a href="#ticket-store" className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-full bg-accent px-5 py-3 font-bold text-on-accent transition hover:bg-accent-hover"><Ticket className="h-4 w-4" /> Explore tickets <ArrowUpRight className="h-4 w-4" /></a>
                    </div>
                  </article>
                </Reveal>
              );
            })}
          </div>
        )}
        <p className="mt-8 text-center text-xs text-white/35">Only officially published HATUENDI events are listed here. Ticket availability is confirmed at checkout.</p>
      </div>
    </section>
  );
};
