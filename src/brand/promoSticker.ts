import { BRAND_SLOGAN, type LogoConfig } from './logoConfig';
import { getSymbolShapes } from './logoGeometry';

export type PromoStickerFormatId =
  | 'die-cut-crest'
  | 'street-bumper'
  | 'promo-sheet';

export type PromoStickerFinishId =
  | 'amber-matte'
  | 'prism-holo'
  | 'chalk-street'
  | 'amber-hazard';

export interface PromoStickerFinishSpec {
  id: PromoStickerFinishId;
  name: string;
  materialSpec: string;
  stickerBg: string;
  stickerAlt: string;
  ink: string;
  mutedInk: string;
  accent: string;
  border: string;
  cutLineColor: string;
  badgeTextInk: string;
}

export interface PromoStickerConfig {
  format: PromoStickerFormatId;
  finish: PromoStickerFinishId;
  promoTag: string;
  eventLine: string;
  promoUrl: string;
  showCutLine: boolean;
}

export const PROMO_STICKER_FORMATS: {
  id: PromoStickerFormatId;
  name: string;
  spec: string;
  description: string;
}[] = [
  {
    id: 'die-cut-crest',
    name: 'Die-Cut Crest',
    spec: '76 × 76 mm · Contour Vinyl',
    description:
      'Thick weatherproof vinyl die-cut around the HATUENDI emblem and slogan for laptops, DJ mixers, and venue mirrors.',
  },
  {
    id: 'street-bumper',
    name: 'Street Bumper',
    spec: '200 × 62 mm · Outdoor Slap',
    description:
      'High-contrast horizontal street-team slap with event drop details, guestlist code, and scannable entry matrix.',
  },
  {
    id: 'promo-sheet',
    name: '6-Up Promo Sheet',
    spec: 'A5 Sheet · 6 Kiss-Cut Decals',
    description:
      'Six-piece promotional sticker pack on one peelable A5 backing sheet for vinyl sleeves, flyer drops, and VIP gift bags.',
  },
];

export const PROMO_STICKER_FINISHES: Record<
  PromoStickerFinishId,
  PromoStickerFinishSpec
> = {
  'amber-matte': {
    id: 'amber-matte',
    name: 'Matte Vinyl',
    materialSpec: 'UV Matte Black Vinyl',
    stickerBg: '#0C0C0F',
    stickerAlt: '#16161C',
    ink: '#F4F4F5',
    mutedInk: '#A1A1AA',
    accent: '#F59E0B',
    border: '#3F3F46',
    cutLineColor: '#F59E0B',
    badgeTextInk: '#09090B',
  },
  'prism-holo': {
    id: 'prism-holo',
    name: 'Holographic',
    materialSpec: 'Iridescent Chrome Foil',
    stickerBg: '#12131A',
    stickerAlt: '#1F2230',
    ink: '#FFFFFF',
    mutedInk: '#CBD5E1',
    accent: '#FBBF24',
    border: '#94A3B8',
    cutLineColor: '#38BDF8',
    badgeTextInk: '#09090B',
  },
  'chalk-street': {
    id: 'chalk-street',
    name: 'Chalk Street',
    materialSpec: 'Uncoated Street-Pole Stock',
    stickerBg: '#F5F4EF',
    stickerAlt: '#E6E4DC',
    ink: '#09090B',
    mutedInk: '#52525B',
    accent: '#D97706',
    border: '#D4D4D8',
    cutLineColor: '#B45309',
    badgeTextInk: '#FFFFFF',
  },
  'amber-hazard': {
    id: 'amber-hazard',
    name: '3M Amber',
    materialSpec: 'Glass-Bead Night Reflective',
    stickerBg: '#F59E0B',
    stickerAlt: '#D97706',
    ink: '#09090B',
    mutedInk: '#27272A',
    accent: '#09090B',
    border: '#92400E',
    cutLineColor: '#F4F4F5',
    badgeTextInk: '#F59E0B',
  },
};

export const PROMO_CALLOUT_PRESETS = [
  'STREET TEAM',
  'VIP DROP',
  'FREE BEFORE 00:00',
  'AFTER HOURS',
];

export const DEFAULT_PROMO_STICKER_CONFIG: PromoStickerConfig = {
  format: 'die-cut-crest',
  finish: 'amber-matte',
  promoTag: 'STREET TEAM',
  eventLine: 'NIGHTSHIFT 04 · WAREHOUSE B',
  promoUrl: 'HATUENDI.CLUB/N04',
  showCutLine: true,
};

export function getPromoStickerDimensions(format: PromoStickerFormatId): {
  width: number;
  height: number;
  viewBox: string;
} {
  if (format === 'street-bumper') {
    return { width: 780, height: 240, viewBox: '0 0 780 240' };
  }
  if (format === 'promo-sheet') {
    return { width: 720, height: 540, viewBox: '0 0 720 540' };
  }
  return { width: 360, height: 360, viewBox: '0 0 360 360' };
}

export function getPromoStickerExportFilename(
  sticker: PromoStickerConfig,
  ext: 'svg' | 'png',
): string {
  return `hatuendi-sticker-${sticker.format}-${sticker.finish}.${ext}`;
}

export function generatePromoQrMatrix(seed: string, size = 9): boolean[][] {
  let hash = 2166136261;
  for (let i = 0; i < seed.length; i += 1) {
    hash ^= seed.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }

  const matrix: boolean[][] = [];
  for (let r = 0; r < size; r += 1) {
    const row: boolean[] = [];
    for (let c = 0; c < size; c += 1) {
      const inTopLeft = r < 3 && c < 3;
      const inTopRight = r < 3 && c >= size - 3;
      const inBottomLeft = r >= size - 3 && c < 3;
      if (inTopLeft || inTopRight || inBottomLeft) {
        const lr = r >= size - 3 ? r - (size - 3) : r;
        const lc = c >= size - 3 ? c - (size - 3) : c;
        row.push(lr !== 1 || lc !== 1 || (lr === 1 && lc === 1));
        continue;
      }
      const mirrorC = c > Math.floor(size / 2) ? size - 1 - c : c;
      const bitIndex = (r * 7 + mirrorC * 11) % 24;
      const mixed = (hash ^ (r * 131 + mirrorC * 977)) >>> bitIndex;
      row.push((mixed & 1) === 1);
    }
    matrix.push(row);
  }
  return matrix;
}

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function renderSymbolPathsXml(
  variant: LogoConfig['variant'],
  inkColor: string,
  accentColor: string,
): string {
  return getSymbolShapes(variant)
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
}

function renderQrSvgCells(
  seed: string,
  x0: number,
  y0: number,
  cellSize: number,
  color: string,
): string {
  const matrix = generatePromoQrMatrix(seed, 9);
  const rects: string[] = [];
  matrix.forEach((row, r) => {
    row.forEach((filled, c) => {
      if (filled) {
        rects.push(
          `<rect x="${x0 + c * cellSize}" y="${y0 + r * cellSize}" width="${cellSize - 0.8}" height="${cellSize - 0.8}" rx="1" fill="${color}" />`,
        );
      }
    });
  });
  return rects.join('\n    ');
}

export function buildPromoStickerSvgString(
  sticker: PromoStickerConfig,
  logoConfig: LogoConfig,
): string {
  const dims = getPromoStickerDimensions(sticker.format);
  const fin = PROMO_STICKER_FINISHES[sticker.finish];
  const promoTag = (sticker.promoTag.trim() || 'STREET TEAM').toUpperCase();
  const eventLine = (
    sticker.eventLine.trim() || 'NIGHTSHIFT 04 · WAREHOUSE B'
  ).toUpperCase();
  const promoUrl = (
    sticker.promoUrl.trim() || 'HATUENDI.CLUB/N04'
  ).toUpperCase();

  const isHolo = sticker.finish === 'prism-holo';
  const defs = isHolo
    ? `<defs>
    <linearGradient id="holoSheen" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#1E1B4B" />
      <stop offset="28%" stop-color="#0F172A" />
      <stop offset="52%" stop-color="#134E4A" />
      <stop offset="76%" stop-color="#312E81" />
      <stop offset="100%" stop-color="#451A03" />
    </linearGradient>
    <linearGradient id="holoStroke" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="#38BDF8" />
      <stop offset="50%" stop-color="#FBBF24" />
      <stop offset="100%" stop-color="#FB7185" />
    </linearGradient>
  </defs>`
    : '';

  const fillBg = isHolo ? 'url(#holoSheen)' : fin.stickerBg;
  const strokeEdge = isHolo ? 'url(#holoStroke)' : fin.border;
  const symbolMarkup = renderSymbolPathsXml(
    logoConfig.variant,
    fin.ink,
    fin.accent,
  );
  const inverseSymbolMarkup = renderSymbolPathsXml(
    logoConfig.variant,
    fin.badgeTextInk,
    fin.stickerBg,
  );

  if (sticker.format === 'street-bumper') {
    const cutLine = sticker.showCutLine
      ? `<rect x="8" y="8" width="764" height="224" rx="18" fill="none" stroke="${fin.cutLineColor}" stroke-width="1.5" stroke-dasharray="6 5" opacity="0.85" />`
      : '';
    const qrMarkup = renderQrSvgCells(
      `${promoTag}-${eventLine}-${promoUrl}`,
      664,
      62,
      8.5,
      fin.ink,
    );

    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${dims.viewBox}" width="${dims.width}" height="${dims.height}" role="img" aria-label="HATUENDI street promotional bumper sticker">
  ${defs}
  <rect width="780" height="240" rx="22" fill="#09090B" />
  ${cutLine}
  <rect x="18" y="18" width="744" height="204" rx="14" fill="${fillBg}" stroke="${strokeEdge}" stroke-width="2" />
  <rect x="18" y="18" width="744" height="8" rx="4" fill="${fin.accent}" opacity="0.9" />

  <g transform="translate(42, 58) scale(0.95)">
    ${symbolMarkup}
  </g>
  <text x="172" y="114" fill="${fin.ink}" font-family="'Bricolage Grotesque', system-ui, sans-serif" font-size="48" font-weight="800" letter-spacing="-1.4">HATUENDI</text>
  <text x="174" y="138" fill="${fin.accent}" font-family="'Plus Jakarta Sans', system-ui, sans-serif" font-size="10.5" font-weight="700" letter-spacing="1.8">${escapeXml(BRAND_SLOGAN)}</text>

  <rect x="174" y="158" width="186" height="32" rx="6" fill="${fin.accent}" />
  <text x="267" y="179" text-anchor="middle" fill="${fin.badgeTextInk}" font-family="'Bricolage Grotesque', system-ui, sans-serif" font-size="12.5" font-weight="800" letter-spacing="1.2">${escapeXml(promoTag)}</text>

  <text x="374" y="172" fill="${fin.ink}" font-family="'JetBrains Mono', monospace" font-size="11" font-weight="600" letter-spacing="1.1">${escapeXml(eventLine)}</text>
  <text x="374" y="190" fill="${fin.mutedInk}" font-family="'JetBrains Mono', monospace" font-size="10.5" letter-spacing="1.2">${escapeXml(promoUrl)}</text>

  <line x1="636" y1="42" x2="636" y2="198" stroke="${fin.border}" stroke-width="1.5" stroke-dasharray="4 4" />
  <rect x="654" y="52" width="96" height="96" rx="8" fill="${fin.stickerAlt}" stroke="${fin.border}" stroke-width="1" />
  ${qrMarkup}
  <text x="702" y="172" text-anchor="middle" fill="${fin.ink}" font-family="'JetBrains Mono', monospace" font-size="9.5" font-weight="700" letter-spacing="1.2">SCAN DROP</text>
  <text x="702" y="188" text-anchor="middle" fill="${fin.mutedInk}" font-family="'JetBrains Mono', monospace" font-size="8.5" letter-spacing="0.8">23:00–06:00</text>
</svg>`;
  }

  if (sticker.format === 'promo-sheet') {
    const cutDash = sticker.showCutLine ? 'stroke-dasharray="5 4"' : '';
    const qrMarkup = renderQrSvgCells(
      `${promoTag}-${eventLine}-${promoUrl}`,
      584,
      366,
      7.2,
      fin.ink,
    );

    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${dims.viewBox}" width="${dims.width}" height="${dims.height}" role="img" aria-label="HATUENDI 6-up promotional sticker sheet">
  ${defs}
  <rect width="720" height="540" rx="22" fill="#0D0D10" stroke="#27272A" stroke-width="1.5" />
  <text x="34" y="34" fill="#A1A1AA" font-family="'JetBrains Mono', monospace" font-size="10" letter-spacing="1.6">HATUENDI PROMO PACK · A5 KISS-CUT SHEET</text>
  <text x="686" y="34" text-anchor="end" fill="${fin.accent}" font-family="'JetBrains Mono', monospace" font-size="10" letter-spacing="1.4">${escapeXml(fin.name.toUpperCase())}</text>

  <!-- Sticker 1: Crest Die-Cut Seal -->
  <g>
    ${sticker.showCutLine ? `<circle cx="132" cy="148" r="92" fill="none" stroke="${fin.cutLineColor}" stroke-width="1.4" ${cutDash} opacity="0.85" />` : ''}
    <circle cx="132" cy="148" r="82" fill="${fillBg}" stroke="${strokeEdge}" stroke-width="2.5" />
    <g transform="translate(96, 86) scale(0.6)">
      ${symbolMarkup}
    </g>
    <text x="132" y="182" text-anchor="middle" fill="${fin.ink}" font-family="'Bricolage Grotesque', system-ui, sans-serif" font-size="20" font-weight="800" letter-spacing="-0.6">HATUENDI</text>
    <text x="132" y="200" text-anchor="middle" fill="${fin.accent}" font-family="'JetBrains Mono', monospace" font-size="8" font-weight="700" letter-spacing="1.4">${escapeXml(promoTag)}</text>
  </g>

  <!-- Sticker 2: Wide Slogan Bar -->
  <g>
    ${sticker.showCutLine ? `<rect x="248" y="64" width="442" height="106" rx="18" fill="none" stroke="${fin.cutLineColor}" stroke-width="1.4" ${cutDash} opacity="0.85" />` : ''}
    <rect x="256" y="72" width="426" height="90" rx="12" fill="${fillBg}" stroke="${strokeEdge}" stroke-width="2" />
    <g transform="translate(278, 92) scale(0.45)">
      ${symbolMarkup}
    </g>
    <text x="348" y="122" fill="${fin.ink}" font-family="'Bricolage Grotesque', system-ui, sans-serif" font-size="32" font-weight="800" letter-spacing="-1">HATUENDI</text>
    <text x="350" y="142" fill="${fin.accent}" font-family="'Plus Jakarta Sans', system-ui, sans-serif" font-size="8.5" font-weight="700" letter-spacing="1.4">${escapeXml(BRAND_SLOGAN)}</text>
  </g>

  <!-- Sticker 3: Campaign Drop Slap -->
  <g>
    ${sticker.showCutLine ? `<rect x="248" y="186" width="442" height="122" rx="18" fill="none" stroke="${fin.cutLineColor}" stroke-width="1.4" ${cutDash} opacity="0.85" />` : ''}
    <rect x="256" y="194" width="426" height="106" rx="12" fill="${fin.accent}" stroke="${strokeEdge}" stroke-width="2" />
    <g transform="translate(276, 214) scale(0.55)">
      ${inverseSymbolMarkup}
    </g>
    <text x="356" y="232" fill="${fin.badgeTextInk}" font-family="'Bricolage Grotesque', system-ui, sans-serif" font-size="22" font-weight="800" letter-spacing="0.4">${escapeXml(promoTag)}</text>
    <text x="356" y="256" fill="${fin.badgeTextInk}" font-family="'JetBrains Mono', monospace" font-size="11.5" font-weight="700" letter-spacing="1.2">${escapeXml(eventLine)}</text>
    <text x="356" y="278" fill="${fin.badgeTextInk}" font-family="'JetBrains Mono', monospace" font-size="10.5" opacity="0.88">${escapeXml(promoUrl)}</text>
  </g>

  <!-- Sticker 4: After-Hours Pill Strip -->
  <g>
    ${sticker.showCutLine ? `<rect x="34" y="264" width="196" height="86" rx="18" fill="none" stroke="${fin.cutLineColor}" stroke-width="1.4" ${cutDash} opacity="0.85" />` : ''}
    <rect x="42" y="272" width="180" height="70" rx="12" fill="${fillBg}" stroke="${strokeEdge}" stroke-width="2" />
    <text x="132" y="303" text-anchor="middle" fill="${fin.accent}" font-family="'JetBrains Mono', monospace" font-size="14" font-weight="700" letter-spacing="1.8">23:00 — 06:00</text>
    <text x="132" y="324" text-anchor="middle" fill="${fin.ink}" font-family="'Plus Jakarta Sans', system-ui, sans-serif" font-size="9" font-weight="700" letter-spacing="1.4">AFTER HOURS SERIES</text>
  </g>

  <!-- Sticker 5: Square Symbol Emblem Decal -->
  <g>
    ${sticker.showCutLine ? `<rect x="34" y="364" width="196" height="142" rx="20" fill="none" stroke="${fin.cutLineColor}" stroke-width="1.4" ${cutDash} opacity="0.85" />` : ''}
    <rect x="42" y="372" width="180" height="126" rx="14" fill="${fillBg}" stroke="${strokeEdge}" stroke-width="2" />
    <g transform="translate(96, 384) scale(0.6)">
      ${symbolMarkup}
    </g>
    <text x="132" y="478" text-anchor="middle" fill="${fin.mutedInk}" font-family="'JetBrains Mono', monospace" font-size="9" font-weight="600" letter-spacing="1.6">PORTAL MARK · STREET KIT</text>
  </g>

  <!-- Sticker 6: QR Promo Tag -->
  <g>
    ${sticker.showCutLine ? `<rect x="248" y="328" width="442" height="178" rx="20" fill="none" stroke="${fin.cutLineColor}" stroke-width="1.4" ${cutDash} opacity="0.85" />` : ''}
    <rect x="256" y="336" width="426" height="162" rx="14" fill="${fillBg}" stroke="${strokeEdge}" stroke-width="2" />
    <text x="280" y="378" fill="${fin.accent}" font-family="'JetBrains Mono', monospace" font-size="10.5" font-weight="700" letter-spacing="1.8">SCAN FOR GUESTLIST &amp; DROP</text>
    <text x="280" y="416" fill="${fin.ink}" font-family="'Bricolage Grotesque', system-ui, sans-serif" font-size="30" font-weight="800" letter-spacing="-0.8">HATUENDI</text>
    <text x="280" y="446" fill="${fin.mutedInk}" font-family="'JetBrains Mono', monospace" font-size="10.5" letter-spacing="0.9">${escapeXml(eventLine)}</text>
    <text x="280" y="470" fill="${fin.accent}" font-family="'JetBrains Mono', monospace" font-size="10.5" font-weight="700" letter-spacing="1.1">${escapeXml(promoUrl)}</text>
    <rect x="574" y="356" width="84" height="84" rx="8" fill="${fin.stickerAlt}" stroke="${fin.border}" stroke-width="1" />
    ${qrMarkup}
    <text x="616" y="460" text-anchor="middle" fill="${fin.ink}" font-family="'JetBrains Mono', monospace" font-size="9.5" font-weight="700" letter-spacing="1.2">VIP ENTRY</text>
    <text x="616" y="474" text-anchor="middle" fill="${fin.mutedInk}" font-family="'JetBrains Mono', monospace" font-size="8.5" letter-spacing="1">PROMO CODE</text>
  </g>
</svg>`;
  }

  // Default: 'die-cut-crest'
  const cutOutline = sticker.showCutLine
    ? `<rect x="14" y="14" width="332" height="332" rx="54" fill="none" stroke="${fin.cutLineColor}" stroke-width="2" stroke-dasharray="7 5" opacity="0.88" />`
    : '';

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${dims.viewBox}" width="${dims.width}" height="${dims.height}" role="img" aria-label="HATUENDI die-cut promotional crest sticker">
  ${defs}
  <rect width="360" height="360" rx="58" fill="#09090B" />
  ${cutOutline}
  <rect x="24" y="24" width="312" height="312" rx="44" fill="${fillBg}" stroke="${strokeEdge}" stroke-width="3" />
  <rect x="34" y="34" width="292" height="292" rx="36" fill="none" stroke="${fin.ink}" stroke-width="1" opacity="0.16" />

  <g transform="translate(120, 56) scale(1)">
    ${symbolMarkup}
  </g>

  <text x="180" y="218" text-anchor="middle" fill="${fin.ink}" font-family="'Bricolage Grotesque', system-ui, sans-serif" font-size="40" font-weight="800" letter-spacing="-1.2">HATUENDI</text>
  <text x="180" y="238" text-anchor="middle" fill="${fin.accent}" font-family="'Plus Jakarta Sans', system-ui, sans-serif" font-size="8.2" font-weight="700" letter-spacing="1.2">${escapeXml(BRAND_SLOGAN)}</text>

  <rect x="74" y="254" width="212" height="28" rx="6" fill="${fin.accent}" />
  <text x="180" y="272.5" text-anchor="middle" fill="${fin.badgeTextInk}" font-family="'Bricolage Grotesque', system-ui, sans-serif" font-size="11.5" font-weight="800" letter-spacing="1.4">${escapeXml(promoTag)}</text>

  <text x="180" y="302" text-anchor="middle" fill="${fin.mutedInk}" font-family="'JetBrains Mono', monospace" font-size="9.5" letter-spacing="1.1">${escapeXml(eventLine)}</text>
  <text x="180" y="317" text-anchor="middle" fill="${fin.ink}" font-family="'JetBrains Mono', monospace" font-size="9" font-weight="600" letter-spacing="1.1">${escapeXml(promoUrl)}</text>
</svg>`;
}
