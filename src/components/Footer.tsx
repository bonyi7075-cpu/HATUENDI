import React from 'react';
import { ArrowUpRight, Instagram, Mail } from 'lucide-react';
import { SITE } from '../site/siteConfig';
import { Logo } from './Logo';

export const Footer: React.FC = () => (
  <footer className="border-t border-white/10 bg-[#0b0b0e] text-ink">
    <div className="mx-auto grid max-w-7xl gap-10 px-5 py-14 sm:px-8 md:grid-cols-[1.5fr_1fr_1fr]">
      <div>
        <a href="#top" aria-label="HATUENDI home" className="block h-12 w-56"><Logo className="h-full w-full" /></a>
        <p className="mt-4 max-w-sm text-sm leading-7 text-muted">We create the kind of experiences you talk about long after the lights come on.</p>
      </div>
      <div><p className="eyebrow">Explore</p><div className="mt-4 flex flex-col gap-3 text-sm text-muted">
        <a href="#discover" className="hover:text-accent">Upcoming events</a><a href="#about" className="hover:text-accent">The HATUENDI experience</a><a href="#ticket-store" className="hover:text-accent">Tickets & bookings</a>
      </div></div>
      <div><p className="eyebrow">Say hello</p><div className="mt-4 flex flex-col gap-3 text-sm text-muted">
        <a href={`mailto:${SITE.email}`} className="inline-flex items-center gap-2 hover:text-accent"><Mail className="h-4 w-4" />{SITE.email}</a>
        {SITE.instagram && <a href={`https://instagram.com/${SITE.instagram}`} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 hover:text-accent"><Instagram className="h-4 w-4" />Instagram</a>}
        <a href="#contact" className="inline-flex items-center gap-1 hover:text-accent">Work with us <ArrowUpRight className="h-3 w-3" /></a>
      </div></div>
    </div>
    <div className="border-t border-white/10"><div className="mx-auto flex max-w-7xl flex-col gap-2 px-5 py-5 text-xs text-muted sm:flex-row sm:items-center sm:justify-between sm:px-8">
      <span>© {new Date().getFullYear()} {SITE.name}. All rights reserved.</span><span>Made for nights worth remembering.</span>
    </div></div>
  </footer>
);
