import React from 'react';
import { STEPS } from '../site/siteConfig';

export const Process: React.FC = () => (
  <section id="process" className="scroll-mt-16 border-t border-line bg-panel">
    <div className="mx-auto max-w-6xl px-6 py-24">
      <h2 className="max-w-xl font-display text-3xl font-bold tracking-tight text-ink sm:text-4xl text-balance">
        How a night comes together
      </h2>
      <ol className="mt-14 grid gap-10 md:grid-cols-4">
        {STEPS.map((s, i) => (
          <li key={s.title} className="border-t-2 border-accent pt-5">
            <span className="text-sm font-semibold tabular-nums text-accent-text">Step {i + 1}</span>
            <h3 className="mt-2 font-display text-xl font-semibold text-ink">{s.title}</h3>
            <p className="mt-2 text-sm leading-relaxed text-muted">{s.text}</p>
          </li>
        ))}
      </ol>
    </div>
  </section>
);
