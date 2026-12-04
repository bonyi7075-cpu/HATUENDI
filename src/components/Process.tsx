import React from 'react';
import { STEPS } from '../site/siteConfig';

export const Process: React.FC = () => (
  <section id="process" className="scroll-mt-16 border-t border-white/10 bg-[#0e0e12]">
    <div className="mx-auto max-w-6xl px-6 py-24">
      <h2 className="max-w-xl font-display text-3xl font-bold tracking-tight text-white sm:text-4xl text-balance">
        How a night comes together
      </h2>
      <ol className="mt-14 grid gap-10 md:grid-cols-4">
        {STEPS.map((s, i) => (
          <li key={s.title} className="border-t-2 border-[#F59E0B] pt-5">
            <span className="text-sm font-semibold tabular-nums text-[#F59E0B]">Step {i + 1}</span>
            <h3 className="mt-2 font-display text-xl font-semibold text-white">{s.title}</h3>
            <p className="mt-2 text-sm leading-relaxed text-zinc-400">{s.text}</p>
          </li>
        ))}
      </ol>
    </div>
  </section>
);
