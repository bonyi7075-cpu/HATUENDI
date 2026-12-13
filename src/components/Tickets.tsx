import React from 'react';
import { Ticket } from 'lucide-react';
import { API_BASE, TICKETS_HREF, TICKETS_LIVE, TICKETS_URL, TICKET_TIERS, isExternal } from '../site/siteConfig';
import { Reveal } from '../site/effects';

export const Tickets: React.FC = () => (
  <section id="tickets" className="scroll-mt-16">
    <div className="mx-auto max-w-6xl px-6 py-24">
      <Reveal>
        <div className="relative overflow-hidden rounded-[2rem] bg-accent p-8 text-on-accent sm:p-14">
          <div className="pointer-events-none absolute -right-16 -top-16 h-72 w-72 rounded-full bg-sun/70" />
          <div className="pointer-events-none absolute -bottom-20 right-24 h-48 w-48 rounded-full border-[2rem] border-bg/40" />
          <div className="relative max-w-2xl">
            <Ticket className="h-10 w-10" aria-hidden="true" />
            <h2 className="mt-5 font-display text-4xl font-extrabold tracking-tight sm:text-6xl text-balance">Be there. Get your ticket.</h2>
            <p className="mt-4 text-lg font-medium">
              {TICKETS_URL ? 'Tickets are on sale now. Secure your spot before they go.' : API_BASE ? 'Choose a published event and secure your ticket online.' : 'Online ticket sales open soon. Join the list and we will tell you first.'}
            </p>
            <a href={TICKETS_LIVE ? TICKETS_HREF : '#contact'} data-magnetic {...(isExternal(TICKETS_HREF) && TICKETS_LIVE ? { target: '_blank', rel: 'noopener noreferrer' } : {})} className="mt-8 inline-block rounded-full bg-ink px-8 py-4 text-lg font-semibold text-bg shadow-lg transition-colors hover:bg-ink/90">
              {TICKETS_URL ? 'Get tickets' : API_BASE ? 'Browse tickets' : 'Join the list'}
            </a>
          </div>
        </div>
      </Reveal>
      {TICKET_TIERS.length > 0 && (
        <ul className="mt-8 grid gap-5 sm:grid-cols-3">
          {TICKET_TIERS.map((t) => (
            <li key={t.name} className="rounded-2xl border border-line bg-white p-6">
              <h3 className="font-display text-xl font-semibold text-ink">{t.name}</h3>
              <p className="mt-2 font-display text-3xl font-extrabold text-ink">{t.price}</p>
              {t.note && <p className="mt-1 text-sm text-muted">{t.note}</p>}
            </li>
          ))}
        </ul>
      )}
    </div>
  </section>
);
