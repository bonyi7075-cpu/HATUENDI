import React, { useState } from 'react';
import { ArrowUpRight, Menu, X } from 'lucide-react';
import { Logo } from './Logo';
import { API_BASE, TICKETS_HREF } from '../site/siteConfig';

const LINKS = [
  { href: '#discover', label: 'Discover' },
  { href: '#insider', label: 'HATUENDI Insider' },
  { href: '#organise', label: 'For organisers' },
];

export const Nav: React.FC = () => {
  const [open, setOpen] = useState(false);
  return (
    <header className="sticky top-0 z-40 border-b border-line bg-bg/90 backdrop-blur-xl">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6">
        <a href="#top" aria-label="HATUENDI home" className="block h-11 w-48 shrink-0 sm:w-56">
          <Logo className="h-full w-full" />
        </a>
        <nav aria-label="Primary" className="hidden items-center gap-8 text-sm text-ink/75 md:flex">
          {LINKS.map(link => <a key={link.href} href={link.href} className="transition-colors hover:text-accent">{link.label}</a>)}
          {API_BASE && <a href="#ticket-store" className="transition-colors hover:text-accent">My tickets</a>}
          <a href={TICKETS_HREF} className="inline-flex items-center gap-2 rounded-full bg-accent px-5 py-2.5 font-bold text-on-accent transition hover:bg-accent-hover">
            Explore events <ArrowUpRight className="h-4 w-4" />
          </a>
        </nav>
        <button type="button" className="rounded-xl border border-line p-2 text-ink md:hidden" aria-label={open ? 'Close menu' : 'Open menu'} aria-expanded={open} onClick={() => setOpen(!open)}>
          {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>
      {open && (
        <nav aria-label="Mobile" className="border-t border-line bg-panel px-5 py-4 md:hidden">
          <div className="flex flex-col gap-1">
            {LINKS.map(link => <a key={link.href} href={link.href} onClick={() => setOpen(false)} className="rounded-xl px-3 py-3 text-ink hover:bg-white/5">{link.label}</a>)}
            {API_BASE && <a href="#ticket-store" onClick={() => setOpen(false)} className="rounded-xl px-3 py-3 text-ink">My tickets</a>}
            <a href={TICKETS_HREF} onClick={() => setOpen(false)} className="mt-2 rounded-xl bg-accent px-4 py-3 text-center font-bold text-on-accent">Explore events</a>
          </div>
        </nav>
      )}
    </header>
  );
};
