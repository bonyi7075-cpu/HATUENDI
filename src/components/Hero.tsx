import React from 'react';
import { ArrowDown, ArrowUpRight, MapPin, Sparkles } from 'lucide-react';

const heroImage = 'https://images.unsplash.com/photo-1506157786151-b8491531f063?auto=format&fit=crop&w=1800&q=90';
const detailImage = 'https://images.unsplash.com/photo-1470229722913-7c0e2dbbafd3?auto=format&fit=crop&w=900&q=85';

export const Hero: React.FC = () => (
  <section id="top" className="relative isolate overflow-hidden">
    <div className="absolute inset-0 -z-20">
      <img src={heroImage} alt="" className="h-full w-full object-cover object-center opacity-35" />
      <div className="absolute inset-0 bg-gradient-to-r from-bg via-bg/90 to-bg/45" />
      <div className="absolute inset-0 bg-gradient-to-t from-bg via-transparent to-bg/35" />
    </div>
    <div className="pointer-events-none absolute -right-36 top-12 -z-10 h-[34rem] w-[34rem] rounded-full border border-accent/15" />
    <div className="pointer-events-none absolute -right-16 top-32 -z-10 h-[25rem] w-[25rem] rounded-full border border-accent/10" />
    <div className="mx-auto grid min-h-[690px] max-w-7xl items-center gap-12 px-5 pb-24 pt-20 sm:px-8 lg:grid-cols-[1.05fr_.95fr] lg:pb-28 lg:pt-24">
      <div className="max-w-3xl">
        <p className="eyebrow inline-flex items-center gap-2"><Sparkles className="h-4 w-4" /> The HATUENDI experience</p>
        <h1 className="mt-7 font-display text-[3.6rem] font-extrabold leading-[.9] tracking-[-.065em] text-balance sm:text-7xl lg:text-[6.4rem]">
          Ordinary plans.<br /><span className="text-accent">Unforgettable</span><br />nights.
        </h1>
        <p className="mt-7 max-w-xl text-base leading-8 text-white/70 sm:text-lg">
          We bring people together through music, culture and beautifully produced experiences. Find your next night out with HATUENDI.
        </p>
        <div className="mt-9 flex flex-wrap items-center gap-3">
          <a href="#discover" className="inline-flex items-center gap-3 rounded-full bg-accent px-7 py-4 font-bold text-on-accent transition hover:-translate-y-0.5 hover:bg-accent-hover">Find your next event <ArrowUpRight className="h-5 w-5" /></a>
          <a href="#about" className="rounded-full border border-white/25 px-7 py-4 font-semibold text-white transition hover:border-accent hover:text-accent">Get to know us</a>
        </div>
        <div className="mt-10 flex flex-wrap items-center gap-x-7 gap-y-3 text-sm text-white/60">
          <span className="inline-flex items-center gap-2"><MapPin className="h-4 w-4 text-accent" /> Nairobi, Kenya</span>
          <span className="h-1 w-1 rounded-full bg-accent" />
          <span>Music · Culture · Good people</span>
        </div>
        <a href="#discover" className="mt-14 inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[.2em] text-white/50 transition hover:text-accent"><ArrowDown className="h-4 w-4" /> Scroll into the experience</a>
      </div>
      <div className="relative mx-auto hidden w-full max-w-[510px] lg:block">
        <div className="absolute -inset-5 rotate-[-5deg] rounded-[2.5rem] border border-accent/25" />
        <div className="relative overflow-hidden rounded-[2rem] border border-white/15 bg-panel p-2 shadow-2xl">
          <img src={detailImage} alt="A DJ performing to a packed dance floor" className="h-[480px] w-full rounded-[1.5rem] object-cover" />
          <div className="absolute inset-x-2 bottom-2 rounded-b-[1.5rem] bg-gradient-to-t from-black/90 via-black/45 to-transparent p-7 pt-24">
            <p className="eyebrow">Good energy lives here</p>
            <p className="mt-2 font-display text-3xl font-bold text-white">Come for the music.<br />Stay for the memories.</p>
          </div>
        </div>
        <div className="absolute -left-12 top-14 rounded-2xl border border-white/15 bg-[#17171b]/90 px-5 py-4 shadow-xl backdrop-blur">
          <p className="text-[10px] font-bold uppercase tracking-[.2em] text-accent">Made for the moment</p>
          <p className="mt-1 font-display text-lg font-bold text-white">Nairobi to beyond.</p>
        </div>
        <div className="absolute -bottom-8 -right-7 flex h-24 w-24 rotate-6 items-center justify-center rounded-full bg-accent text-center text-xs font-extrabold uppercase leading-tight tracking-wider text-on-accent shadow-xl">Feel<br />everything</div>
      </div>
    </div>
    <div className="absolute bottom-0 left-0 h-px w-full bg-gradient-to-r from-transparent via-accent/50 to-transparent" />
  </section>
);
