import React from 'react';
import { ArrowUpRight } from 'lucide-react';
import { SITE } from '../site/siteConfig';
import { Logo } from './Logo';

export const Footer: React.FC = () => (
  <footer className="border-t border-line bg-bg text-ink">
    <div className="mx-auto grid max-w-7xl gap-10 px-5 py-12 sm:px-8 md:grid-cols-[1.5fr_1fr_1fr]">
      <div>
        <a href="#top" aria-label="HATUENDI home" className="block h-12 w-56"><Logo className="h-full w-full" /></a>
        <p className="mt-4 max-w-sm text-sm leading-7 text-muted">Discover, experience and celebrate the moments bringing Africa together.</p>
      </div>
      <div>
        <p className="eyebrow">Explore</p>
        <div className="mt-4 flex flex-col gap-3 text-sm text-muted">
          <a href="#discover" className="hover:text-accent">Discover events</a>
          <a href="#insider" className="hover:text-accent">HATUENDI Insider</a>
          <a href="#ticket-store" className="hover:text-accent">My tickets</a>
        </div>
      </div>
      <div>
        <p className="eyebrow">Create with us</p>
        <div className="mt-4 flex flex-col gap-3 text-sm text-muted">
          <a href="#organise" className="hover:text-accent">For organisers</a>
          <a href="#contact" className="hover:text-accent">Contact HATUENDI</a>
          <a href="#top" className="inline-flex items-center gap-1 hover:text-accent">Back to top <ArrowUpRight className="h-3 w-3" /></a>
        </div>
      </div>
    </div>
    <div className="border-t border-line">
      <div className="mx-auto flex max-w-7xl flex-col gap-2 px-5 py-5 text-xs text-muted sm:flex-row sm:items-center sm:justify-between sm:px-8">
        <span>© {new Date().getFullYear()} {SITE.name}. All rights reserved.</span>
        <span>{SITE.slogan}</span>
      </div>
    </div>
  </footer>
);
