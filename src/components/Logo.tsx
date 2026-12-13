import React from 'react';

export const Logo: React.FC<{ className?: string }> = ({ className = '' }) => (
  <svg viewBox="0 0 300 72" className={className} role="img" aria-label="HATUENDI" xmlns="http://www.w3.org/2000/svg">
    <text x="2" y="38" fill="#F0DFCC" fontFamily="Cormorant Garamond, Georgia, serif" fontSize="37" fontWeight="600" letterSpacing="2.4">HATUENDI</text>
    <path d="M3 49H120" stroke="#E96D2C" strokeWidth="1" />
    <text x="3" y="63" fill="#B8A99A" fontFamily="DM Sans, sans-serif" fontSize="7" letterSpacing="2.2">EVENTS WORTH REMEMBERING</text>
    <circle cx="128" cy="49" r="2" fill="#E96D2C" />
  </svg>
);
