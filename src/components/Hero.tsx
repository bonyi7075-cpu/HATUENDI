import React from 'react';
import hero from '../assets/images/hero.jpg';
import { SITE } from '../site/siteConfig';
import { Countdown } from './Countdown';

export const Hero: React.FC = () => (
  <section id="top" className="relative isolate overflow-hidden">
    <img src={hero} alt="A crowd with raised hands under stage lights in a warehouse venue" className="absolute inset-0 -z-10 h-full w-full object-cover" />
    <div className="absolute inset-0 -z-10 bg-bg/40" />
    <div className="absolute inset-0 -z-10 bg-gradient-to-r from-bg via-bg/75 to-bg/20" />
    <div className="absolute inset-x-0 bottom-0 -z-10 h-32 bg-gradient-to-t from-bg to-transparent" />
    <div className="mx-auto max-w-6xl px-6 py-28 sm:py-36 lg:py-44">
      <h1 className="max-w-3xl font-display text-5xl font-extrabold leading-[1.05] tracking-tight text-ink text-balance sm:text-6xl lg:text-7xl">
        {SITE.slogan.split(' ').map((w, i) => (
          <span key={i} className="word mr-[0.25em]" style={{ '--i': i } as React.CSSProperties}>{w}</span>
        ))}
      </h1>
      <p className="mt-6 max-w-xl text-lg leading-relaxed text-ink/80">
        Hatuendi curates and runs nights in Nairobi CBD. We handle the venue, the line-up, security,
        ticketing and promotion, so the night happens and it is done properly.
      </p>
      <div className="mt-10 flex flex-wrap gap-4">
        <a href="#contact" data-magnetic className="rounded-md bg-accent px-6 py-3.5 font-semibold text-bg transition-colors hover:bg-accent-hover">Book a night</a>
        <a href="#partners" data-magnetic className="rounded-md border border-ink/30 px-6 py-3.5 font-semibold text-ink transition-colors hover:bg-ink/10">Partner with us</a>
      </div>
      <Countdown />
    </div>
  </section>
);
