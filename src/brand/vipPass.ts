import { BRAND_SLOGAN, type LogoConfig } from './logoConfig';
import { getSymbolShapes } from './logoGeometry';

export type PassFinishId =
  | 'obsidian-amber'
  | 'gunmetal-silver'
  | 'bronze-dusk'
  | 'crimson-stage';

export type AccessTierId =
  | 'ALL ACCESS'
  | 'VIP BACKSTAGE'
  | 'ARTIST & CREW'
  | 'MEDIA PIT';

export type PassSide = 'front' | 'back';

export interface PassFinishSpec {
  id: PassFinishId;
  name: string;
  baseTop: string;
  baseBottom: string;
  border: string;
  ink: string;
  mutedInk: string;
  accent: string;
  grommet: string;
}

export interface VipPassConfig {
  finish: PassFinishId;
  tier: AccessTierId;
  holderName: string;
  holderRole: string;
  eventTitle: string;
  venueLine: string;
  eventDate: string;
  doorWindow: string;
  serialNumber: number;
  side: PassSide;
}

export const PASS_FINISHES: Record<PassFinishId, PassFinishSpec> = {
  'obsidian-amber': {
    id: 'obsidian-amber',
    name: 'Obsidian Anodized',
    baseTop: '#1A1A20',
    baseBottom: '#0B0B0E',
    border: '#34343E',
    ink: '#F4F4F5',
    mutedInk: '#A1A1AA',
    accent: '#F59E0B',
    grommet: '#52525B',
  },
  'gunmetal-silver': {
    id: 'gunmetal-silver',
    name: 'Gunmetal Titanium',
    baseTop: '#2B2E36',
    baseBottom: '#15171C',
    border: '#4B505E',
    ink: '#FAFAFA',
    mutedInk: '#B4B8C4',
    accent: '#E4E4E7',
    grommet: '#71717A',
  },
  'bronze-dusk': {
    id: 'bronze-dusk',
    name: 'Bronze Dusk',
    baseTop: '#291E16',
    baseBottom: '#120C08',
    border: '#4A3728',
    ink: '#FAF6F0',
    mutedInk: '#C4B3A3',
    accent: '#FBBF24',
    grommet: '#78614E',
  },
  'crimson-stage': {
    id: 'crimson-stage',
    name: 'Crimson Anodized',
    baseTop: '#21151B',
    baseBottom: '#0D090B',
    border: '#422835',
    ink: '#FAF5F7',
    mutedInk: '#B8A3AD',
    accent: '#FB7185',
    grommet: '#6B4858',
  },
};

export const ACCESS_TIERS: AccessTierId[] = [
  'ALL ACCESS',
  'VIP BACKSTAGE',
  'ARTIST & CREW',
  'MEDIA PIT',
];

export const TIER_ZONES: Record<AccessTierId, { zone: string; granted: boolean }[]> = {
  'ALL ACCESS': [
    { zone: 'Main Stage & Riser', granted: true },
    { zone: 'Artist Green Room', granted: true },
    { zone: 'FOH Sound & Lighting', granted: true },
    { zone: 'VIP Lounge & Mezzanine', granted: true },
  ],
  'VIP BACKSTAGE': [
    { zone: 'Main Stage & Riser', granted: false },
    { zone: 'Artist Green Room', granted: true },
    { zone: 'FOH Sound & Lighting', granted: false },
    { zone: 'VIP Lounge & Mezzanine', granted: true },
  ],
  'ARTIST & CREW': [
    { zone: 'Main Stage & Riser', granted: true },
    { zone: 'Artist Green Room', granted: true },
    { zone: 'FOH Sound & Lighting', granted: true },
    { zone: 'VIP Lounge & Mezzanine', granted: false },
  ],
  'MEDIA PIT': [
    { zone: 'Main Stage & Riser', granted: false },
    { zone: 'Artist Green Room', granted: false },
    { zone: 'FOH Sound & Lighting', granted: false },
    { zone: 'VIP Lounge & Mezzanine', granted: true },
  ],
};

export const DEFAULT_VIP_PASS_CONFIG: VipPassConfig = {
  finish: 'obsidian-amber',
  tier: 'ALL ACCESS',
  holderName: 'KAI VANCE',
  holderRole: 'SHOW DIRECTOR',
  eventTitle: 'NIGHTSHIFT 04',
  venueLine: 'WAREHOUSE B · MAIN STAGE',
  eventDate: '21 NOV 2026',
  doorWindow: '23:00 — 06:00',
  serialNumber: 42,
  side: 'front',
};

export function formatPassSerial(serialNumber: number): string {
  const safe = Math.max(1, Math.min(9999, Math.floor(serialNumber) || 1));
  return `HT-${String(safe).padStart(4, '0')}`;
}

export function generateBarcodeColumns(seed: string, count = 28): number[] {
  let hash = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    hash ^= seed.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const cols: number[] = [];
  for (let i = 0; i < count; i++) {
    hash ^= hash << 13;
    hash ^= hash >>> 17;
    hash ^= hash << 5;
    const width = (Math.abs(hash) % 3) + 1;
    cols.push(width);
  }
  return cols;
}

export function getVipPassExportFilename(
  pass: VipPassConfig,
  ext: 'svg' | 'png',
): string {
  const serial = formatPassSerial(pass.serialNumber).toLowerCase();
  const tierSlug = pass.tier.toLowerCase().replace(/[^a-z0-9]+/g, '-');
  return `hatuendi-vip-pass-${serial}-${tierSlug}-${pass.side}.${ext}`;
}

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export function buildVipPassSvgString(
  pass: VipPassConfig,
  logoConfig: LogoConfig,
): string {
  const finish = PASS_FINISHES[pass.finish];
  const shapes = getSymbolShapes(logoConfig.variant);
  const serial = formatPassSerial(pass.serialNumber);
  const holderName = (pass.holderName.trim() || 'GUEST PASS').toUpperCase();
  const holderRole = (pass.holderRole.trim() || 'BACKSTAGE ACCESS').toUpperCase();
  const eventTitle = (pass.eventTitle.trim() || 'HATUENDI LIVE').toUpperCase();
  const venueLine = (pass.venueLine.trim() || 'MAIN STAGE').toUpperCase();

  const shapesMarkup = shapes
    .map((shape) => {
      const fill =
        shape.fill === 'ink'
          ? finish.ink
          : shape.fill === 'accent'
            ? finish.accent
            : 'none';
      const stroke =
        shape.stroke === 'ink'
          ? finish.ink
          : shape.stroke === 'accent'
            ? finish.accent
            : 'none';
      const attrs = [
        `d="${shape.d}"`,
        `fill="${fill}"`,
        stroke !== 'none' ? `stroke="${stroke}"` : '',
        shape.strokeWidth ? `stroke-width="${shape.strokeWidth}"` : '',
        shape.fillRule ? `fill-rule="${shape.fillRule}"` : '',
      ]
        .filter(Boolean)
        .join(' ');
      return `<path ${attrs} />`;
    })
    .join('\n    ');

  const defs = `<defs>
    <linearGradient id="anodizedBase" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="${finish.baseTop}" />
      <stop offset="52%" stop-color="${finish.baseBottom}" />
      <stop offset="100%" stop-color="${finish.baseTop}" />
    </linearGradient>
    <linearGradient id="machinedEdge" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="rgba(255,255,255,0.22)" />
      <stop offset="100%" stop-color="rgba(255,255,255,0.04)" />
    </linearGradient>
  </defs>`;

  const cardShell = `
  <rect x="2" y="2" width="396" height="636" rx="22" fill="url(#anodizedBase)" stroke="${finish.border}" stroke-width="2" />
  <rect x="10" y="10" width="380" height="620" rx="16" fill="none" stroke="url(#machinedEdge)" stroke-width="1" />
  <rect x="160" y="24" width="80" height="14" rx="7" fill="#050507" stroke="${finish.grommet}" stroke-width="2.5" />`;

  if (pass.side === 'front') {
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 640" width="400" height="640" role="img" aria-label="HATUENDI anodized VIP backstage pass front">
  ${defs}
  ${cardShell}
  <g transform="translate(146, 66) scale(0.9)">
    ${shapesMarkup}
  </g>
  <text x="200" y="206" text-anchor="middle" fill="${finish.ink}" font-family="'Bricolage Grotesque', system-ui, sans-serif" font-size="30" font-weight="800" letter-spacing="-0.8">HATUENDI</text>
  <text x="200" y="226" text-anchor="middle" fill="${finish.accent}" font-family="'Plus Jakarta Sans', system-ui, sans-serif" font-size="8.5" font-weight="600" letter-spacing="2">${escapeXml(BRAND_SLOGAN)}</text>

  <line x1="32" y1="252" x2="368" y2="252" stroke="${finish.border}" stroke-width="1" />

  <rect x="32" y="274" width="336" height="62" rx="10" fill="${finish.accent}" />
  <text x="200" y="314" text-anchor="middle" fill="#09090B" font-family="'Bricolage Grotesque', system-ui, sans-serif" font-size="25" font-weight="800" letter-spacing="2">${escapeXml(pass.tier)}</text>

  <text x="32" y="376" fill="${finish.mutedInk}" font-family="'JetBrains Mono', monospace" font-size="10" letter-spacing="1.5">HOLDER</text>
  <text x="32" y="402" fill="${finish.ink}" font-family="'Bricolage Grotesque', system-ui, sans-serif" font-size="24" font-weight="800">${escapeXml(holderName)}</text>
  <text x="32" y="422" fill="${finish.mutedInk}" font-family="'JetBrains Mono', monospace" font-size="11" letter-spacing="1">${escapeXml(holderRole)}</text>

  <line x1="32" y1="450" x2="368" y2="450" stroke="${finish.border}" stroke-width="1" />

  <text x="32" y="482" fill="${finish.mutedInk}" font-family="'JetBrains Mono', monospace" font-size="10" letter-spacing="1.5">EVENT</text>
  <text x="32" y="505" fill="${finish.ink}" font-family="'Bricolage Grotesque', system-ui, sans-serif" font-size="19" font-weight="700">${escapeXml(eventTitle)}</text>
  <text x="32" y="525" fill="${finish.mutedInk}" font-family="'Plus Jakarta Sans', system-ui, sans-serif" font-size="11" font-weight="500">${escapeXml(venueLine)}</text>

  <line x1="32" y1="554" x2="368" y2="554" stroke="${finish.border}" stroke-width="1" />

  <text x="32" y="582" fill="${finish.mutedInk}" font-family="'JetBrains Mono', monospace" font-size="11">${escapeXml(pass.eventDate)}</text>
  <text x="32" y="602" fill="${finish.ink}" font-family="'JetBrains Mono', monospace" font-size="12" font-weight="500">${escapeXml(pass.doorWindow)}</text>
  <text x="368" y="602" text-anchor="end" fill="${finish.accent}" font-family="'JetBrains Mono', monospace" font-size="14" font-weight="500">${escapeXml(serial)}</text>
</svg>`;
  }

  const zones = TIER_ZONES[pass.tier];
  const cols = generateBarcodeColumns(`${serial}-${pass.tier}-${eventTitle}`, 26);
  let cursorX = 54;
  const barsMarkup = cols
    .map((w, idx) => {
      const barWidth = w * 3;
      const fill = idx % 2 === 0 ? finish.ink : finish.accent;
      const rect =
        idx % 3 === 1
          ? ''
          : `<rect x="${cursorX}" y="472" width="${barWidth}" height="58" fill="${fill}" opacity="${idx % 2 === 0 ? '0.9' : '0.85'}" />`;
      cursorX += barWidth + 4;
      return rect;
    })
    .filter(Boolean)
    .join('\n  ');

  const zonesMarkup = zones
    .map((z, idx) => {
      const y = 216 + idx * 48;
      return `
  <rect x="32" y="${y}" width="336" height="38" rx="8" fill="rgba(255,255,255,0.03)" stroke="${finish.border}" stroke-width="1" />
  <text x="48" y="${y + 23}" fill="${z.granted ? finish.ink : finish.mutedInk}" font-family="'Plus Jakarta Sans', system-ui, sans-serif" font-size="12" font-weight="600">${escapeXml(z.zone)}</text>
  <text x="352" y="${y + 23}" text-anchor="end" fill="${z.granted ? finish.accent : finish.mutedInk}" font-family="'JetBrains Mono', monospace" font-size="11" font-weight="500">${z.granted ? 'GRANTED' : 'RESTRICTED'}</text>`;
    })
    .join('');

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 640" width="400" height="640" role="img" aria-label="HATUENDI anodized VIP backstage pass back">
  ${defs}
  ${cardShell}
  <text x="32" y="92" fill="${finish.accent}" font-family="'JetBrains Mono', monospace" font-size="11" letter-spacing="1.5">SECURITY CLEARANCE</text>
  <text x="32" y="122" fill="${finish.ink}" font-family="'Bricolage Grotesque', system-ui, sans-serif" font-size="24" font-weight="800">${escapeXml(pass.tier)}</text>
  <text x="32" y="144" fill="${finish.mutedInk}" font-family="'Plus Jakarta Sans', system-ui, sans-serif" font-size="11">Valid for ${escapeXml(holderName)} · Non-transferable anodized credential</text>

  <line x1="32" y1="170" x2="368" y2="170" stroke="${finish.border}" stroke-width="1" />
  <text x="32" y="198" fill="${finish.mutedInk}" font-family="'JetBrains Mono', monospace" font-size="10" letter-spacing="1.5">ZONE MATRIX</text>
  ${zonesMarkup}

  <line x1="32" y1="430" x2="368" y2="430" stroke="${finish.border}" stroke-width="1" />
  <text x="32" y="456" fill="${finish.mutedInk}" font-family="'JetBrains Mono', monospace" font-size="10" letter-spacing="1.5">GATE SCAN</text>
  ${barsMarkup}

  <text x="200" y="566" text-anchor="middle" fill="${finish.ink}" font-family="'JetBrains Mono', monospace" font-size="12" letter-spacing="3">${escapeXml(serial)} · ${escapeXml(eventTitle)}</text>
  <text x="200" y="596" text-anchor="middle" fill="${finish.mutedInk}" font-family="'Plus Jakarta Sans', system-ui, sans-serif" font-size="9.5" letter-spacing="1.5">${escapeXml(BRAND_SLOGAN)}</text>
</svg>`;
}
