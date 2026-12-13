import React from 'react';

export const Logo: React.FC<{ className?: string }> = ({ className = '' }) => (
  <svg
    viewBox="0 0 300 72"
    className={className}
    role="img"
    aria-label="HATUENDI"
    xmlns="http://www.w3.org/2000/svg"
  >
    <g transform="translate(3 5)">
      <rect x="1" y="1" width="60" height="60" rx="19" fill="#C6FF4D" />
      <path d="M17 43V19h7v9h15v-9h7v24h-7V34H24v9h-7Z" fill="#101014" />
      <path d="M48 14h8v8h-8z" fill="#A78BFA" />
    </g>
    <text x="78" y="47" fill="#F5F2EA" fontFamily="Bricolage Grotesque, sans-serif" fontSize="37" fontWeight="800" letterSpacing="-1.7">HATUENDI</text>
    <circle cx="285" cy="43" r="4" fill="#C6FF4D" />
  </svg>
);
