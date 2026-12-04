import { BRAND_SLOGAN, type LogoConfig } from './logoConfig';
import { getSymbolShapes } from './logoGeometry';

export type HandTagFormatId = 'woven-festival' | 'tyvek-entry' | 'hand-stamp';

export type HandTagPaletteId =
  | 'amber-noir'
  | 'crimson-afterhours'
  | 'silver-vip'
  | 'cobalt-rooftop';

export interface HandTagPaletteSpec {
  id: HandTagPaletteId;
  name: string;
  bandBg: string;
  bandAlt: string;
  ink: string;
  mutedInk: string;
  accent: string;
  border: string;
}

export interface HandTagConfig {
  format: HandTagFormatId;
  palette: HandTagPaletteId;
  tierLabel: string;
  eventTitle: string;
  dateCode: string;
  serialNumber: number;
  uvBlacklight: boolean;
}

export const HAND_TAG_FORMATS: {
  id: HandTagFormatId;
  name: string;
  spec: string;
  description: string;
}[] = [
  {
    id: 'woven-festival',
    name: 'Woven Wristband',
    spec: '250 × 20 mm · Anodized Clasp',
    description:
      'High-density woven satin ribbon with a brushed aluminum barrel lock and repeating slogan weave.',
  },
  {
    id: 'tyvek-entry',
    name: 'Tyvek Door Tag',
    spec: '250 × 25 mm · Tamper-Cut',
    description:
      'Waterproof tear-resistant entry band with die-cut security slits and serialized stub.',
  },
  {
    id: 'hand-stamp',
    name: 'Entry Hand-Stamp',
    spec: '35 × 35 mm · UV / Ink Stamp',
    description:
      'Crisp negative-space door re-entry stamp engineered to stay legible under UV blacklights or matte ink.',
  },
];

export const HAND_TAG_PALETTES: Record<HandTagPaletteId, HandTagPaletteSpec> = {
  'amber-noir': {
    id: 'amber-noir',
    name: 'Midnight & Amber',
    bandBg: '#0C0C0F',
    bandAlt: '#16161B',
    ink: '#F4F4F5',
    mutedInk: '#A1A1AA',
    accent: '#F59E0B',
    border: '#2E2E36',
  },
  'crimson-afterhours': {
    id: 'crimson-afterhours',
    name: 'Velvet & Crimson',
    bandBg: '#120B10',
    bandAlt: '#1D1219',
    ink: '#FAF5F7',
    mutedInk: '#B8A3AD',
    accent: '#FB7185',
    border: '#38222F',
  },
  'silver-vip': {
    id: 'silver-vip',
    name: 'Titanium Silver',
    bandBg: '#1A1C22',
    bandAlt: '#262932',
    ink: '#FFFFFF',
    mutedInk: '#B4B8C4',
    accent: '#E4E4E7',
    border: '#3E4250',
  },
  'cobalt-rooftop': {
    id: 'cobalt-rooftop',
    name: 'Cobalt Night',
    bandBg: '#091229',
    bandAlt: '#101E42',
    ink: '#F8FAFC',
    mutedInk: '#94A3B8',
    accent: '#38BDF8',
    border: '#1E2D52',
  },
};

export const HAND_TAG_TIER_PRESETS = [
  'VIP WRISTBAND',
  'AFTER HOURS',
  'GENERAL ENTRY',
  'BACKSTAGE HAND',
];

export const DEFAULT_HAND_TAG_CONFIG: HandTagConfig = {
  format: 'woven-festival',
  palette: 'amber-noir',
  tierLabel: 'VIP WRISTBAND',
  eventTitle: 'NIGHTSHIFT 04',
  dateCode: '21.11.26',
  serialNumber: 142,
  uvBlacklight: true,
};

export function formatTagSerial(serialNumber: number): string {
  const safe = Math.max(1, Math.min(99999, Math.floor(serialNumber) || 1));
  return `#${String(safe).padStart(4, '0')}`;
}

export function getHandTagDimensions(format: HandTagFormatId): {
  width: number;
  height: number;
  viewBox: string;
} {
  if (format === 'hand-stamp') {
    return { width: 320, height: 320, viewBox: '0 0 320 320' };
  }
  return { width: 900, height: 180, viewBox: '0 0 900 180' };
}

export function getHandTagExportFilename(
  tag: HandTagConfig,
  ext: 'svg' | 'png',
): string {
  const serialSlug = formatTagSerial(tag.serialNumber).replace('#', 'no-');
  return `hatuendi-hand-tag-${tag.format}-${tag.palette}-${serialSlug}.${ext}`;
}

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export function buildHandTagSvgString(
  tag: HandTagConfig,
  logoConfig: LogoConfig,
): string {
  const dims = getHandTagDimensions(tag.format);
  const pal = HAND_TAG_PALETTES[tag.palette];
  const shapes = getSymbolShapes(logoConfig.variant);
  const serial = formatTagSerial(tag.serialNumber);
  const tier = (tag.tierLabel.trim() || 'EVENT ENTRY').toUpperCase();
  const eventTitle = (tag.eventTitle.trim() || 'HATUENDI NIGHTS').toUpperCase();
  const dateCode = tag.dateCode.trim() || '21.11.26';

  const renderSymbol = (inkColor: string, accentColor: string) =>
    shapes
      .map((shape) => {
        const fill =
          shape.fill === 'ink'
            ? inkColor
            : shape.fill === 'accent'
              ? accentColor
              : 'none';
        const stroke =
          shape.stroke === 'ink'
            ? inkColor
            : shape.stroke === 'accent'
              ? accentColor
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

  if (tag.format === 'hand-stamp') {
    const stampBg = tag.uvBlacklight ? '#09090B' : '#F5F4EF';
    const stampInk = tag.uvBlacklight ? pal.accent : '#111114';
    const stampSub = tag.uvBlacklight ? '#F4F4F5' : '#3F3F46';

    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${dims.viewBox}" width="${dims.width}" height="${dims.height}" role="img" aria-label="HATUENDI event entry hand stamp">
  <rect width="320" height="320" rx="24" fill="${stampBg}" />
  <circle cx="160" cy="160" r="144" fill="none" stroke="${stampInk}" stroke-width="5" />
  <circle cx="160" cy="160" r="134" fill="none" stroke="${stampInk}" stroke-width="1.5" stroke-dasharray="6 5" />
  <g transform="translate(121, 54) scale(0.65)">
    ${renderSymbol(stampInk, stampSub)}
  </g>
  <text x="160" y="164" text-anchor="middle" fill="${stampInk}" font-family="'Bricolage Grotesque', system-ui, sans-serif" font-size="28" font-weight="800" letter-spacing="-0.6">HATUENDI</text>
  <text x="160" y="186" text-anchor="middle" fill="${stampSub}" font-family="'JetBrains Mono', monospace" font-size="10.5" font-weight="600" letter-spacing="2.2">${escapeXml(tier)}</text>
  <line x1="88" y1="200" x2="232" y2="200" stroke="${stampInk}" stroke-width="1.2" opacity="0.6" />
  <text x="160" y="218" text-anchor="middle" fill="${stampSub}" font-family="'JetBrains Mono', monospace" font-size="10.5" letter-spacing="1.4">${escapeXml(eventTitle)} · ${escapeXml(dateCode)}</text>
  <text x="160" y="238" text-anchor="middle" fill="${stampInk}" font-family="'Plus Jakarta Sans', system-ui, sans-serif" font-size="6.8" font-weight="700" letter-spacing="0.9">${escapeXml(BRAND_SLOGAN)}</text>
  <text x="160" y="262" text-anchor="middle" fill="${stampSub}" font-family="'JetBrains Mono', monospace" font-size="9.5" font-weight="600" letter-spacing="1.6">${escapeXml(serial)}</text>
</svg>`;
  }

  const isTyvek = tag.format === 'tyvek-entry';
  const symbolMarkup = renderSymbol(pal.ink, pal.accent);

  const securitySlits = isTyvek
    ? `
  <path d="M 102 36 L 112 48 L 102 60 M 102 76 L 112 88 L 102 100 M 102 116 L 112 128 L 102 140" fill="none" stroke="${pal.accent}" stroke-width="2" />
  <rect x="24" y="34" width="64" height="112" rx="4" fill="${pal.bandAlt}" stroke="${pal.border}" stroke-width="1" stroke-dasharray="3 3" />
  <text x="56" y="94" text-anchor="middle" fill="${pal.mutedInk}" font-family="'JetBrains Mono', monospace" font-size="10" transform="rotate(-90 56 94)">ADHESIVE TAB</text>`
    : `
  <rect x="24" y="26" width="84" height="128" rx="10" fill="${pal.bandAlt}" stroke="${pal.border}" stroke-width="1.5" />
  <rect x="38" y="42" width="12" height="96" rx="3" fill="#09090B" />
  <rect x="82" y="42" width="12" height="96" rx="3" fill="#09090B" />
  <text x="66" y="168" text-anchor="middle" fill="${pal.mutedInk}" font-family="'JetBrains Mono', monospace" font-size="9">CLASP LOCK</text>`;

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${dims.viewBox}" width="${dims.width}" height="${dims.height}" role="img" aria-label="HATUENDI ${escapeXml(tag.format)} wristband die-line">
  <rect x="12" y="28" width="876" height="124" rx="12" fill="${pal.bandBg}" stroke="${pal.border}" stroke-width="2" />
  <line x1="12" y1="38" x2="888" y2="38" stroke="${pal.accent}" stroke-width="2" opacity="0.85" />
  <line x1="12" y1="142" x2="888" y2="142" stroke="${pal.accent}" stroke-width="2" opacity="0.85" />
  ${securitySlits}

  <g transform="translate(148, 52) scale(0.62)">
    ${symbolMarkup}
  </g>
  <text x="234" y="94" fill="${pal.ink}" font-family="'Bricolage Grotesque', system-ui, sans-serif" font-size="34" font-weight="800" letter-spacing="-1">HATUENDI</text>
  <text x="236" y="118" fill="${pal.accent}" font-family="'Plus Jakarta Sans', system-ui, sans-serif" font-size="8.8" font-weight="600" letter-spacing="1.5">${escapeXml(BRAND_SLOGAN)}</text>

  <line x1="518" y1="46" x2="518" y2="134" stroke="${pal.border}" stroke-width="1.5" />
  <rect x="538" y="54" width="176" height="36" rx="6" fill="${pal.accent}" />
  <text x="626" y="78" text-anchor="middle" fill="#09090B" font-family="'Bricolage Grotesque', system-ui, sans-serif" font-size="16" font-weight="800" letter-spacing="1.2">${escapeXml(tier)}</text>
  <text x="538" y="114" fill="${pal.ink}" font-family="'JetBrains Mono', monospace" font-size="12" font-weight="500">${escapeXml(eventTitle)}</text>
  <text x="538" y="130" fill="${pal.mutedInk}" font-family="'JetBrains Mono', monospace" font-size="10.5">${escapeXml(dateCode)}</text>

  <line x1="736" y1="46" x2="736" y2="134" stroke="${pal.border}" stroke-width="1.5" stroke-dasharray="4 4" />
  <g transform="translate(766, 48) scale(0.42)">
    ${symbolMarkup}
  </g>
  <text x="810" y="116" text-anchor="middle" fill="${pal.ink}" font-family="'JetBrains Mono', monospace" font-size="15" font-weight="600">${escapeXml(serial)}</text>
  <text x="810" y="132" text-anchor="middle" fill="${pal.mutedInk}" font-family="'JetBrains Mono', monospace" font-size="9">STUB</text>
</svg>`;
}
