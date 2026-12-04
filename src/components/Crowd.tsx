import React from 'react';

// Illustrated crowd with raised hands: a lively stand-in until a real concert photo is added.
const rand = (n: number) => { const x = Math.sin(n * 91.7) * 10000; return x - Math.floor(x); };

const Row: React.FC<{ count: number; opacity: number; scale: number; seed: number }> = ({ count, opacity, scale, seed }) => (
  <g opacity={opacity}>
    {Array.from({ length: count }, (_, i) => {
      const r = rand(i + seed), r2 = rand(i * 3 + seed), x = 30 + i * (1140 / (count - 1)) + (r - 0.5) * 30;
      const h = (70 + r2 * 55) * scale, sy = 240 - h, lift = 36 + r * 40, spread = 16 + r2 * 22;
      return (
        <g key={i} className="bob" style={{ ['--d' as string]: `${-r * 1.6}s` }}>
          <circle cx={x} cy={sy - 15} r={13 * scale} fill="currentColor" />
          <rect x={x - 17 * scale} y={sy} width={34 * scale} height={h + 20} rx={14 * scale} fill="currentColor" />
          <path d={`M${x - 12} ${sy + 8} L${x - spread - 8} ${sy - lift} M${x + 12} ${sy + 8} L${x + spread + 8} ${sy - lift * (0.6 + r2 * 0.6)}`} stroke="currentColor" strokeWidth={9 * scale} strokeLinecap="round" fill="none" />
        </g>
      );
    })}
  </g>
);

export const Crowd: React.FC<{ className?: string }> = ({ className = '' }) => (
  <svg viewBox="0 0 1200 240" preserveAspectRatio="xMidYMax slice" className={className} aria-hidden="true" focusable="false">
    <Row count={16} opacity={0.45} scale={0.8} seed={7} />
    <Row count={14} opacity={1} scale={1} seed={31} />
  </svg>
);
