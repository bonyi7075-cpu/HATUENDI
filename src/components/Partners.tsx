import React from 'react';
import { AUDIENCES } from '../site/siteConfig';

export const Partners: React.FC = () => (
  <section id="partners" className="scroll-mt-16 border-t border-line">
    <div className="mx-auto max-w-6xl px-6 py-24">
      <h2 className="max-w-xl font-display text-3xl font-bold tracking-tight text-ink sm:text-4xl text-balance">
        Who we work with
      </h2>
      <div className="mt-12 grid gap-px overflow-hidden rounded-lg bg-line md:grid-cols-3">
        {AUDIENCES.map((a) => (
          <div key={a.title} className="bg-panel p-8">
            <h3 className="font-display text-xl font-semibold text-ink">{a.title}</h3>
            <p className="mt-3 leading-relaxed text-muted">{a.text}</p>
          </div>
        ))}
      </div>
    </div>
  </section>
);
