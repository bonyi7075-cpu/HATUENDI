import React, { useState } from 'react';
import { ArrowUpRight, Menu, X } from 'lucide-react';
import { Logo } from './Logo';

const LINKS = [
  { href: '#discover', label: 'Upcoming events' },
  { href: '#about', label: 'The experience' },
  { href: '#contact', label: 'Contact' },
];

export const Nav: React.FC = () => {
  const [open, setOpen] = useState(false);
  return (
    <header className="sticky top-0 z-40 border-b border-white/10 bg-bg/85 backdrop-blur-2xl">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6">
        <a href="#top" aria-label="HATUENDI home" className="block h-11 w-48 shrink-0 sm:w-52"><Logo className="h-full w-full" /></a>
        <nav aria-label="Primary" className="hidden items-center gap-9 text-sm font-medium text-white/70 md:flex">
          {LINKS.map(link => <a key={link.href} href={link.href} className="transition-colors hover:text-accent">{link.label}</a>)}
          <a href="#ticket-store" className="inline-flex items-center gap-2 rounded-full bg-accent px-5 py-3 font-bold text-on-accent transition hover:-translate-y-0.5 hover:bg-accent-hover">Get tickets <ArrowUpRight className="h-4 w-4" /></a>
        </nav>
        <button type="button" className="rounded-xl border border-white/15 p-2 text-white md:hidden" aria-label={open ? 'Close menu' : 'Open menu'} aria-expanded={open} onClick={() => setOpen(!open)}>{open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}</button>
      </div>
      {open && <nav aria-label="Mobile" className="border-t border-white/10 bg-panel px-5 py-4 md:hidden"><div className="flex flex-col gap-1">
        {LINKS.map(link => <a key={link.href} href={link.href} onClick={() => setOpen(false)} className="rounded-xl px-3 py-3 text-white/80 hover:bg-white/5">{link.label}</a>)}
        <a href="#ticket-store" onClick={() => setOpen(false)} className="mt-2 rounded-xl bg-accent px-4 py-3 text-center font-bold text-on-accent">Get tickets</a>
      </div></nav>}
    </header>
  );
};
