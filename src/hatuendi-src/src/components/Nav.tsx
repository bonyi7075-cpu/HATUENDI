import React, { useState } from 'react';
import { Menu, X } from 'lucide-react';
import { Logo } from './Logo';

const LINKS = [
  { href: '#events', label: 'Events' },
  { href: '#services', label: 'What we do' },
  { href: '#process', label: 'How it works' },
  { href: '#partners', label: 'Partners' },
  { href: '#contact', label: 'Contact' },
];

export const Nav: React.FC = () => {
  const [open, setOpen] = useState(false);
  return (
    <header className="sticky top-0 z-40 border-b border-white/10 bg-[#09090B]/90 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-3">
        <a href="#top" aria-label="Hatuendi home" className="block h-12 w-56 shrink-0">
          <Logo className="h-full w-full" />
        </a>
        <nav aria-label="Primary" className="hidden items-center gap-8 text-sm text-zinc-300 md:flex">
          {LINKS.map((l) => (
            <a key={l.href} href={l.href} className="transition-colors hover:text-white">{l.label}</a>
          ))}
          <a href="#contact" className="rounded-md bg-[#F59E0B] px-4 py-2 font-semibold text-[#09090B] transition-colors hover:bg-[#fbbf24]">
            Book a night
          </a>
        </nav>
        <button
          type="button"
          className="rounded-md p-2 text-zinc-200 md:hidden"
          aria-label={open ? 'Close menu' : 'Open menu'}
          aria-expanded={open}
          onClick={() => setOpen(!open)}
        >
          {open ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
        </button>
      </div>
      {open && (
        <nav aria-label="Mobile" className="flex flex-col gap-1 border-t border-white/10 px-6 py-4 md:hidden">
          {LINKS.map((l) => (
            <a key={l.href} href={l.href} onClick={() => setOpen(false)} className="rounded-md py-3 text-zinc-200">{l.label}</a>
          ))}
          <a href="#contact" onClick={() => setOpen(false)} className="mt-2 rounded-md bg-[#F59E0B] py-3 text-center font-semibold text-[#09090B]">Book a night</a>
        </nav>
      )}
    </header>
  );
};
