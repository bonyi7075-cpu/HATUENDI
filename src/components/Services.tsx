import React from 'react';
import { Check } from 'lucide-react';
import backstage from '../assets/images/backstage.jpg';
import { SERVICES } from '../site/siteConfig';

export const Services: React.FC = () => (
  <section id="services" className="scroll-mt-16 border-t border-white/10">
    <div className="mx-auto grid max-w-6xl gap-14 px-6 py-24 lg:grid-cols-12">
      <div className="lg:col-span-5">
        <h2 className="font-display text-3xl font-bold tracking-tight text-white sm:text-4xl text-balance">
          One team for the whole night
        </h2>
        <p className="mt-4 max-w-md leading-relaxed text-zinc-400">
          You give us the date and the goal. We deliver everything between the first booking and the last guest leaving.
        </p>
        <img src={backstage} alt="Backstage access laminate on a dark stage" loading="lazy" className="mt-10 hidden aspect-[4/3] w-full rounded-lg object-cover lg:block" />
      </div>
      <ul className="grid gap-x-10 gap-y-8 sm:grid-cols-2 lg:col-span-7">
        {SERVICES.map((s) => (
          <li key={s.title} className="flex gap-4 border-t border-white/10 pt-6">
            <Check className="mt-1 h-5 w-5 shrink-0 text-[#F59E0B]" aria-hidden="true" />
            <div>
              <h3 className="font-display text-lg font-semibold text-white">{s.title}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-zinc-400">{s.text}</p>
            </div>
          </li>
        ))}
      </ul>
    </div>
  </section>
);
