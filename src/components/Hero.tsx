import React from 'react';
import { ArrowDown, ArrowUpRight, MapPin } from 'lucide-react';

const stageImage = 'https://images.unsplash.com/photo-1506157786151-b8491531f063?auto=format&fit=crop&w=2400&q=92';

export const Hero: React.FC = () => (
  <section id="top" className="sanctum-hero relative isolate flex min-h-[calc(100svh-70px)] items-center justify-center overflow-hidden">
    <div className="absolute inset-0 -z-20">
      <img src={stageImage} alt="A live concert stage glowing with light and energy" className="h-full w-full object-cover object-center" fetchPriority="high" />
      <div className="absolute inset-0 bg-[#100d0b]/55" />
      <div className="absolute inset-0 bg-gradient-to-b from-[#100d0b]/65 via-[#100d0b]/25 to-[#100d0b]/90" />
      <div className="absolute inset-0 bg-gradient-to-r from-[#100d0b]/35 via-transparent to-[#100d0b]/35" />
    </div>
    <div className="relative mx-auto flex w-full max-w-[1500px] flex-col items-center px-5 pb-24 pt-28 text-center sm:px-10 lg:pt-32">
      <p className="sanctum-kicker mb-5 flex items-center gap-3"><span /> Nairobi · Kenya <span /></p>
      <h1 className="sanctum-wordmark">HATUENDI</h1>
      <p className="sanctum-subtitle mt-5 max-w-2xl">ONE NIGHT. A THOUSAND STORIES.</p>
      <p className="mt-2 text-[11px] uppercase tracking-[.34em] text-[#e8d9c9]/75 sm:text-xs">Music · Culture · Community</p>
      <div className="mt-9 flex flex-col items-center gap-2 text-[#e7d8c7]">
        <span className="font-display text-2xl tracking-[.2em]">THE NEXT CHAPTER</span>
        <span className="h-px w-10 bg-[#e96828]/80" />
        <span className="text-[10px] uppercase tracking-[.35em] text-white/60">Coming soon</span>
      </div>
      <div className="mt-10 flex flex-wrap justify-center gap-3">
        <a href="#ticket-store" className="sanctum-button">Get tickets <ArrowUpRight className="h-4 w-4" /></a>
        <a href="#discover" className="sanctum-outline">Explore events</a>
      </div>
      <div className="mt-10 flex items-center gap-2 text-[10px] uppercase tracking-[.25em] text-white/55"><MapPin className="h-3.5 w-3.5 text-[#f0783d]" /> Nairobi, Kenya</div>
    </div>
    <a href="#discover" className="absolute bottom-7 left-1/2 flex -translate-x-1/2 flex-col items-center gap-2 text-[9px] uppercase tracking-[.3em] text-white/50 transition hover:text-[#f0783d]"><span>Discover</span><ArrowDown className="h-4 w-4" /></a>
  </section>
);
