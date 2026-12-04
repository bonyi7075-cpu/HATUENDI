import React from 'react';
import { BRAND_SLOGAN_PROSE } from '../brand/logoConfig';

export const Footer: React.FC = () => {
  return (
    <footer className="border-t border-zinc-800/80 bg-[#09090B]">
      <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-6 px-6 py-10 sm:flex-row sm:items-center">
        <div>
          <div className="font-display text-lg font-extrabold tracking-tight text-zinc-100">
            HATUENDI
          </div>
          <p className="mt-1 text-xs text-zinc-400">
            {BRAND_SLOGAN_PROSE} · Events · After Hours · Nights · Live
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-6 text-xs text-zinc-400">
          <a href="#events" className="hover:text-zinc-100 transition-colors">
            Events
          </a>
          <a
            href="#credentials"
            className="hover:text-zinc-100 transition-colors"
          >
            Passes &amp; Tags
          </a>
          <a
            href="#merchandise"
            className="hover:text-zinc-100 transition-colors"
          >
            Merch
          </a>
          <a href="#promo" className="hover:text-zinc-100 transition-colors">
            Promo Kit
          </a>
          <span className="text-zinc-500">© 2026 HATUENDI Events</span>
        </div>
      </div>
    </footer>
  );
};
