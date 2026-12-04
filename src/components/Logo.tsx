import React from 'react';
import { DEFAULT_LOGO_CONFIG } from '../brand/logoConfig';
import { HatuendiLogoSvg } from './HatuendiLogoSvg';

const MARK = { ...DEFAULT_LOGO_CONFIG, lockup: 'horizontal' as const, subtitleMode: 'none' as const };

export const Logo: React.FC<{ className?: string }> = ({ className = '' }) => (
  <HatuendiLogoSvg config={MARK} className={className} transparent overrideInk="#F5F1E8" overrideAccent="#F5A524" />
);
