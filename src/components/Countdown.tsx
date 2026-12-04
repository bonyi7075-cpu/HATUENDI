import React, { useEffect, useState } from 'react';
import { EVENTS } from '../site/siteConfig';

const next = EVENTS.filter((e) => e.startsAt).sort((a, b) => a.startsAt.localeCompare(b.startsAt)).find((e) => Date.parse(e.startsAt) + 10 * 3600e3 > Date.now());

export const Countdown: React.FC = () => {
  const [now, setNow] = useState(Date.now());
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(t); }, []);
  if (!next) return null;
  const diff = Date.parse(next.startsAt) - now;
  if (diff <= 0) {
    return <p className="mt-12 inline-flex items-center gap-3 rounded-full border border-accent/50 px-5 py-2.5 font-semibold text-accent-text"><span className="h-2.5 w-2.5 animate-pulse rounded-full bg-accent" />Happening now: {next.title}</p>;
  }
  const parts = [['Days', Math.floor(diff / 864e5)], ['Hours', Math.floor(diff / 36e5) % 24], ['Mins', Math.floor(diff / 6e4) % 60], ['Secs', Math.floor(diff / 1e3) % 60]] as const;
  return (
    <div className="mt-12" role="timer" aria-label={`Time until ${next.title}`}>
      <p className="text-sm text-muted">Next night: <span className="font-semibold text-ink">{next.title}</span></p>
      <div className="mt-3 flex gap-3">
        {parts.map(([l, v]) => (
          <div key={l} className="w-20 rounded-lg border border-line bg-bg/60 py-3 text-center backdrop-blur">
            <div className="font-display text-3xl font-extrabold tabular-nums text-ink">{String(v).padStart(2, '0')}</div>
            <div className="text-xs text-muted">{l}</div>
          </div>
        ))}
      </div>
    </div>
  );
};
