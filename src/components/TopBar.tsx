import React from 'react';
import { ShoppingBag } from 'lucide-react';

interface TopBarProps {
  bagCount: number;
  onOpenBag: () => void;
}

export const TopBar: React.FC<TopBarProps> = ({ bagCount, onOpenBag }) => {
  return (
    <header className="sticky top-0 z-40 border-b border-zinc-800/80 bg-[#09090B]/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-8 px-6 py-4">
        <a
          href="#identity"
          className="font-display text-xl font-extrabold tracking-tight text-zinc-100 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F59E0B]"
        >
          HATUENDI
        </a>

        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-7 text-sm font-medium text-zinc-400"
        >
          <a
            href="#events"
            className="hover:text-zinc-100 transition-colors whitespace-nowrap shrink-0"
          >
            Events
          </a>
          <a
            href="#credentials"
            className="hover:text-zinc-100 transition-colors whitespace-nowrap shrink-0"
          >
            Passes &amp; Tags
          </a>
          <a
            href="#merchandise"
            className="hover:text-zinc-100 transition-colors whitespace-nowrap shrink-0"
          >
            Merch
          </a>
          <a
            href="#promo"
            className="hover:text-zinc-100 transition-colors whitespace-nowrap shrink-0"
          >
            Promo Kit
          </a>
        </nav>

        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={onOpenBag}
            aria-label={`Open drop bag (${bagCount} items)`}
            className="inline-flex items-center gap-2 rounded-lg bg-[#F59E0B] px-4 py-2 text-xs font-semibold text-[#09090B] transition-colors hover:bg-[#d97706] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F59E0B] focus-visible:ring-offset-2 focus-visible:ring-offset-[#09090B] whitespace-nowrap shrink-0 cursor-pointer tabular-nums"
          >
            <ShoppingBag className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Drop Bag ({bagCount})</span>
          </button>
        </div>
      </div>
    </header>
  );
};
