import React from 'react';
import { LINEUP } from '../site/siteConfig';
import { Reveal } from '../site/effects';

const size = { headliner: 'text-5xl sm:text-7xl lg:text-8xl', support: 'text-3xl sm:text-5xl', dj: 'text-xl sm:text-3xl' } as const;
const label = { headliner: 'Headliner', support: 'Special guests', dj: 'On the decks' } as const;
const tiers = (['headliner', 'support', 'dj'] as const).map((t) => ({ t, items: LINEUP.filter((a) => a.tier === t) })).filter((x) => x.items.length);

export const Lineup: React.FC = () => (
  <section id="lineup" className="relative scroll-mt-16 overflow-hidden bg-sun text-ink">
    <div className="spin-slow pointer-events-none absolute -left-32 -top-32 h-96 w-96 rounded-full border-[2.5rem] border-bg/40" />
    <div className="relative mx-auto max-w-6xl px-6 py-24">
      <Reveal>
        <p className="font-semibold">The line-up</p>
        <h2 className="mt-3 font-display text-3xl font-extrabold tracking-tight sm:text-5xl text-balance">Who is on stage</h2>
      </Reveal>
      <div className="mt-12 space-y-10">
        {tiers.map(({ t, items }, ti) => (
          <Reveal key={t} delay={ti * 120}>
            <p className="text-sm font-bold uppercase tracking-wider text-ink/70">{label[t]}</p>
            <ul className="mt-3 flex flex-wrap items-baseline gap-x-6 gap-y-2">
              {items.map((a, i) => (
                <li key={a.name} className={`flex items-baseline gap-6 font-display font-extrabold leading-[1.05] ${size[t]}`}>
                  <span>{a.name}</span>
                  {a.time && <span className="rounded-full bg-ink px-3 py-1 text-sm font-semibold text-bg">{a.time}</span>}
                  {i < items.length - 1 && <span className="text-accent" aria-hidden="true">✦</span>}
                </li>
              ))}
            </ul>
          </Reveal>
        ))}
      </div>
    </div>
  </section>
);
