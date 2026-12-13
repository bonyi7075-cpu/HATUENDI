import React from 'react';
import { ArrowUpRight, Headphones, Heart, Sparkles, Users } from 'lucide-react';
import { Reveal } from '../site/effects';

const moments = [
  { icon: Headphones, title: 'The sound', copy: 'Music that sets the mood, moves the room and gives every night its own rhythm.' },
  { icon: Users, title: 'The people', copy: 'A space to meet your people, make new connections and share the moment together.' },
  { icon: Heart, title: 'The feeling', copy: 'Thoughtful details, electric atmosphere and memories that follow you home.' },
];

export const Experience: React.FC = () => (
  <>
    <section id="about" className="scroll-mt-24 overflow-hidden bg-[#17110d]">
      <div className="mx-auto grid max-w-7xl items-center gap-14 px-5 py-24 sm:px-8 lg:grid-cols-[.9fr_1.1fr] lg:py-32">
        <Reveal>
          <p className="eyebrow">Not just another event</p>
          <h2 className="mt-5 max-w-xl font-display text-4xl font-extrabold leading-[1.02] tracking-[-.05em] text-white sm:text-6xl">We don't just throw parties.<br /><span className="text-accent">We create moments.</span></h2>
          <p className="mt-6 max-w-lg text-base leading-8 text-muted">HATUENDI is an events company built around the energy of people coming together. We dream up, curate and produce experiences where music, culture and community meet.</p>
          <p className="mt-4 max-w-lg text-base leading-8 text-muted">From the first announcement to the final song, every detail should feel intentional — and every guest should feel part of something.</p>
          <a href="#contact" className="mt-8 inline-flex items-center gap-2 font-bold text-accent transition hover:gap-3">Let's create something <ArrowUpRight className="h-4 w-4" /></a>
        </Reveal>
        <Reveal delay={120}>
          <div className="relative">
            <div className="absolute -inset-4 rotate-3 rounded-[2rem] border border-accent/25" />
            <img src="https://images.unsplash.com/photo-1492684223066-81342ee5ff30?auto=format&fit=crop&w=1300&q=90" alt="A festival crowd celebrating together under the lights" className="relative h-[360px] w-full rounded-[1.7rem] object-cover sm:h-[500px]" loading="lazy" />
            <div className="absolute -bottom-6 -left-4 rounded-2xl border border-white/10 bg-bg/95 p-5 shadow-xl backdrop-blur sm:-left-8"><Sparkles className="h-5 w-5 text-accent" /><p className="mt-2 font-display text-xl font-bold text-white">Good energy.<br />Great memories.</p></div>
          </div>
        </Reveal>
      </div>
    </section>
    <section className="bg-bg">
      <div className="mx-auto max-w-7xl px-5 py-24 sm:px-8">
        <Reveal><div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end"><div><p className="eyebrow">The HATUENDI difference</p><h2 className="mt-4 max-w-2xl font-display text-4xl font-extrabold tracking-tight text-white sm:text-5xl">Three things. One unforgettable feeling.</h2></div><p className="max-w-sm text-sm leading-6 text-muted">The best nights are about more than the lineup. They are about everything coming together.</p></div></Reveal>
        <div className="mt-12 grid gap-4 md:grid-cols-3">
          {moments.map((item, index) => { const Icon = item.icon; return <Reveal key={item.title} delay={index * 80}><article className="group h-full rounded-3xl border border-white/10 bg-panel p-7 transition duration-300 hover:-translate-y-1 hover:border-accent/40"><div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-accent/10 text-accent transition group-hover:bg-accent group-hover:text-on-accent"><Icon className="h-5 w-5" /></div><h3 className="mt-7 font-display text-2xl font-bold text-white">{item.title}</h3><p className="mt-3 leading-7 text-muted">{item.copy}</p></article></Reveal>; })}
        </div>
      </div>
    </section>
    <section className="relative isolate overflow-hidden border-y border-white/10 bg-[#100d0b]">
      <div className="absolute inset-0 -z-10 opacity-20"><img src="https://images.unsplash.com/photo-1501386761578-eac5c94b800a?auto=format&fit=crop&w=1800&q=80" alt="" className="h-full w-full object-cover" loading="lazy" /><div className="absolute inset-0 bg-[#101014]/70" /></div>
      <div className="mx-auto max-w-7xl px-5 py-20 text-center sm:px-8 sm:py-28">
        <p className="eyebrow">Your people are out there</p><h2 className="mx-auto mt-5 max-w-4xl font-display text-4xl font-extrabold tracking-[-.05em] text-white sm:text-6xl">Make plans that turn into stories.</h2><a href="#discover" className="mt-8 inline-flex items-center gap-2 rounded-full bg-accent px-7 py-4 font-bold text-on-accent transition hover:-translate-y-0.5 hover:bg-accent-hover">See what's coming up <ArrowUpRight className="h-4 w-4" /></a>
      </div>
    </section>
  </>
);
