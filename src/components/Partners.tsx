import React from 'react';
import { AUDIENCES } from '../site/siteConfig';

export const Partners: React.FC = () => (
  <section id="partners" className="scroll-mt-16 border-t border-white/10">
    <div className="mx-auto max-w-6xl px-6 py-24">
      <h2 className="max-w-xl font-display text-3xl font-bold tracking-tight text-white sm:text-4xl text-balance">
        Who we work with
      </h2>
      <div className="mt-12 grid gap-px overflow-hidden rounded-lg bg-white/10 md:grid-cols-3">
        {AUDIENCES.map((a) => (
          <div key={a.title} className="bg-[#09090B] p-8">
            <h3 className="font-display text-xl font-semibold text-white">{a.title}</h3>
            <p className="mt-3 leading-relaxed text-zinc-400">{a.text}</p>
          </div>
        ))}
      </div>
    </div>
  </section>
);
