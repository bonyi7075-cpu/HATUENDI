import React, { useState } from 'react';
import { ArrowUpRight, Menu, X } from 'lucide-react';
import { Logo } from './Logo';

const LINKS = [
  { href: '#discover', label: 'Events' },
  { href: '#about', label: 'Experience' },
  { href: '#contact', label: 'Details' },
];

export const Nav: React.FC = () => {
  const [open, setOpen] = useState(false);
  return (
    <header className="sticky top-0 z-40 border-b border-[#e9d8c5]/20 bg-[#100d0b]/90 backdrop-blur-xl">
      <div className="mx-auto flex max-w-[1500px] items-center justify-between px-5 py-3 sm:px-10">
        <a href="#top" aria-label="HATUENDI home" className="block h-10 w-44 shrink-0 sm:w-48"><Logo className="h-full w-full" /></a>
        <nav aria-label="Primary" className="hidden items-center gap-10 text-[10px] uppercase tracking-[.22em] text-[#e8d9c9]/70 md:flex">
          {LINKS.map(link => <a key={link.href} href={link.href} className="transition-colors hover:text-[#f0783d]">{link.label}</a>)}
          <a href="#ticket-store" className="sanctum-button !px-8 !py-3">Get tickets <ArrowUpRight className="h-3.5 w-3.5" /></a>
        </nav>
        <button type="button" className="rounded-sm border border-[#e9d8c5]/25 p-2 text-[#f3e7d9] md:hidden" aria-label={open ? 'Close menu' : 'Open menu'} aria-expanded={open} onClick={() => setOpen(!open)}>{open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}</button>
      </div>
      {open && <nav aria-label="Mobile" className="border-t border-[#e9d8c5]/15 bg-[#100d0b] px-5 py-4 md:hidden"><div className="flex flex-col gap-1">
        {LINKS.map(link => <a key={link.href} href={link.href} onClick={() => setOpen(false)} className="px-3 py-3 text-xs uppercase tracking-[.2em] text-[#e8d9c9]/80 hover:text-[#f0783d]">{link.label}</a>)}
        <a href="#ticket-store" onClick={() => setOpen(false)} className="sanctum-button mt-2 justify-center">Get tickets</a>
      </div></nav>}
    </header>
  );
};
