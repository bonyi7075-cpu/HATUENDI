import React from 'react';
import { SITE } from '../site/siteConfig';

export const Footer: React.FC = () => (
  <footer className="border-t border-line">
    <div className="mx-auto flex max-w-6xl flex-col gap-3 px-6 py-10 text-sm text-muted sm:flex-row sm:items-center sm:justify-between">
      <span className="font-display font-bold text-ink">{SITE.name}</span>
      <span>{SITE.slogan}</span>
      <span>© {new Date().getFullYear()} {SITE.name}</span>
    </div>
  </footer>
);
