import React from 'react';
import { SITE } from '../site/siteConfig';

export const Footer: React.FC = () => (
  <footer className="bg-ink text-bg">
    <div className="mx-auto flex max-w-6xl flex-col gap-3 px-6 py-10 text-sm sm:flex-row sm:items-center sm:justify-between">
      <span className="font-display text-lg font-extrabold">{SITE.name}</span>
      <span className="text-bg/70">{SITE.slogan}</span>
      <span className="text-bg/70">© {new Date().getFullYear()} {SITE.name}</span>
    </div>
  </footer>
);
