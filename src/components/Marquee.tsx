import React from 'react';
import { EVENTS, SITE } from '../site/siteConfig';

export const Marquee: React.FC = () => {
  const items = [SITE.slogan, ...EVENTS.filter((e) => e.date).map((e) => e.title), SITE.city];
  const row = items.concat(items);
  return (
    <div className="overflow-hidden border-y border-line bg-panel py-4" aria-hidden="true">
      <div className="marquee-track font-display text-xl font-bold text-ink/80">
        {row.concat(row).map((t, i) => (
          <span key={i} className="flex items-center whitespace-nowrap">
            <span className="px-8">{t}</span><span className="text-accent">✦</span>
          </span>
        ))}
      </div>
    </div>
  );
};
