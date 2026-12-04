import {
  BACKGROUND_PHOTOS,
  BRAND_SLOGAN,
  COLORWAYS,
  type ColorwaySpec,
  type LockupMode,
  type LogoConfig,
  type MarkVariantId,
} from './logoConfig';

export interface StagePalette {
  ink: string;
  mutedInk: string;
  accent: string;
  usesPhotoOverlay: boolean;
}

export function getBackgroundPhotoSource(config: LogoConfig): {
  src: string;
  alt: string;
} | null {
  if (config.transparentExport || config.backgroundPhoto === 'none') {
    return null;
  }
  if (config.backgroundPhoto === 'custom') {
    return config.customPhotoUrl
      ? { src: config.customPhotoUrl, alt: 'Custom uploaded event backdrop' }
      : null;
  }
  const preset = BACKGROUND_PHOTOS.find((p) => p.id === config.backgroundPhoto);
  return preset ? { src: preset.src, alt: preset.alt } : null;
}

export function resolveLogoStagePalette(config: LogoConfig): StagePalette {
  const palette = COLORWAYS[config.colorway];
  const hasPhoto = getBackgroundPhotoSource(config) !== null;
  if (!hasPhoto) {
    return {
      ink: palette.ink,
      mutedInk: palette.mutedInk,
      accent: palette.accent,
      usesPhotoOverlay: false,
    };
  }
  return {
    ink: '#F4F4F5',
    mutedInk: '#D4D4D8',
    accent: palette.isLight ? '#F59E0B' : palette.accent,
    usesPhotoOverlay: true,
  };
}

export interface LogoDimensions {
  width: number;
  height: number;
  viewBox: string;
}

export interface VectorShape {
  kind: 'path';
  d: string;
  fill: 'ink' | 'accent' | 'none';
  stroke?: 'ink' | 'accent' | 'none';
  strokeWidth?: number;
  fillRule?: 'evenodd' | 'nonzero';
  role: 'pillar' | 'accent' | 'frame';
}

export function getLogoDimensions(lockup: LockupMode): LogoDimensions {
  switch (lockup) {
    case 'horizontal':
      return { width: 560, height: 140, viewBox: '0 0 560 140' };
    case 'stacked':
      return { width: 380, height: 260, viewBox: '0 0 380 260' };
    case 'symbol':
      return { width: 160, height: 160, viewBox: '0 0 160 160' };
    case 'wordmark':
      return { width: 440, height: 120, viewBox: '0 0 440 120' };
  }
}

export function getSymbolShapes(variant: MarkVariantId): VectorShape[] {
  switch (variant) {
    case 'gate':
      return [
        {
          kind: 'path',
          d: 'M 20 22 L 42 16 L 42 104 L 20 98 Z',
          fill: 'ink',
          role: 'pillar',
        },
        {
          kind: 'path',
          d: 'M 78 16 L 100 22 L 100 98 L 78 104 Z',
          fill: 'ink',
          role: 'pillar',
        },
        {
          kind: 'path',
          d: 'M 46 54 L 74 47 L 74 66 L 46 73 Z',
          fill: 'accent',
          role: 'accent',
        },
      ];
    case 'pulse':
      return [
        {
          kind: 'path',
          d: 'M 26 28 A 46 46 0 0 0 26 92',
          fill: 'none',
          stroke: 'ink',
          strokeWidth: 7,
          role: 'frame',
        },
        {
          kind: 'path',
          d: 'M 94 28 A 46 46 0 0 1 94 92',
          fill: 'none',
          stroke: 'ink',
          strokeWidth: 7,
          role: 'frame',
        },
        {
          kind: 'path',
          d: 'M 36 28 L 52 28 L 52 92 L 36 92 Z',
          fill: 'ink',
          role: 'pillar',
        },
        {
          kind: 'path',
          d: 'M 68 28 L 84 28 L 84 92 L 68 92 Z',
          fill: 'ink',
          role: 'pillar',
        },
        {
          kind: 'path',
          d: 'M 48 53 L 60 58 L 72 53 L 72 67 L 60 62 L 48 67 Z',
          fill: 'accent',
          role: 'accent',
        },
      ];
    case 'pass':
      return [
        {
          kind: 'path',
          d: 'M 26 12 L 94 12 L 108 26 L 108 94 L 94 108 L 26 108 L 12 94 L 12 26 Z M 30 22 L 22 30 L 22 90 L 30 98 L 90 98 L 98 90 L 98 30 L 90 22 Z',
          fill: 'ink',
          fillRule: 'evenodd',
          role: 'frame',
        },
        {
          kind: 'path',
          d: 'M 34 32 L 50 32 L 50 88 L 34 88 Z',
          fill: 'ink',
          role: 'pillar',
        },
        {
          kind: 'path',
          d: 'M 70 32 L 86 32 L 86 88 L 70 88 Z',
          fill: 'ink',
          role: 'pillar',
        },
        {
          kind: 'path',
          d: 'M 54 53 L 66 53 L 66 67 L 54 67 Z',
          fill: 'accent',
          role: 'accent',
        },
      ];
  }
}

export function formatWordmarkText(wordmarkCase: LogoConfig['wordmarkCase']): string {
  return wordmarkCase === 'lower' ? 'hatuendi' : 'HATUENDI';
}

export function getSubtitleText(config: LogoConfig): string | null {
  if (config.lockup === 'symbol' || config.subtitleMode === 'none') {
    return null;
  }
  return config.subtitleMode === 'slogan' ? BRAND_SLOGAN : config.division;
}

export function getExportFilename(
  config: LogoConfig,
  ext: 'svg' | 'png',
): string {
  const parts = ['hatuendi', config.variant, config.lockup, config.colorway];
  if (config.lockup !== 'symbol') {
    if (config.subtitleMode === 'division') {
      parts.push(config.division.toLowerCase().replace(/\s+/g, '-'));
    } else if (config.subtitleMode === 'slogan') {
      parts.push('slogan');
    }
  }
  return `${parts.join('-')}.${ext}`;
}

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function renderShapesMarkup(shapes: VectorShape[], palette: ColorwaySpec): string {
  return shapes
    .map((shape) => {
      const fill =
        shape.fill === 'ink'
          ? palette.ink
          : shape.fill === 'accent'
            ? palette.accent
            : 'none';
      const stroke =
        shape.stroke === 'ink'
          ? palette.ink
          : shape.stroke === 'accent'
            ? palette.accent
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

export function buildLogoSvgString(config: LogoConfig): string {
  const dims = getLogoDimensions(config.lockup);
  const palette = COLORWAYS[config.colorway];
  const shapes = getSymbolShapes(config.variant);
  const wordmark = formatWordmarkText(config.wordmarkCase);
  const subtitle = getSubtitleText(config);
  const isSlogan = config.subtitleMode === 'slogan';
  const shapesMarkup = renderShapesMarkup(shapes, palette);

  const bgRect = config.transparentExport
    ? ''
    : `\n  <rect width="${dims.width}" height="${dims.height}" fill="${palette.background}" />`;

  let bodyMarkup = '';

  if (config.lockup === 'symbol') {
    bodyMarkup = `
  <g transform="translate(20, 20)">
    ${shapesMarkup}
  </g>`;
  } else if (config.lockup === 'wordmark') {
    const wordmarkY = subtitle ? 62 : 73;
    const subMarkup = subtitle
      ? `\n  <text x="220" y="92" text-anchor="middle" fill="${isSlogan ? palette.accent : palette.mutedInk}" font-family="'Plus Jakarta Sans', system-ui, sans-serif" font-size="${isSlogan ? 10.5 : 13}" font-weight="600" letter-spacing="${isSlogan ? 2.4 : 6}">${escapeXml(subtitle)}</text>`
      : '';
    bodyMarkup = `
  <text x="220" y="${wordmarkY}" text-anchor="middle" fill="${palette.ink}" font-family="'Bricolage Grotesque', system-ui, sans-serif" font-size="48" font-weight="800" letter-spacing="-1.5">${escapeXml(wordmark)}</text>${subMarkup}`;
  } else if (config.lockup === 'horizontal') {
    const wordmarkY = subtitle ? 72 : 84;
    const subMarkup = subtitle
      ? `\n  <text x="158" y="102" fill="${isSlogan ? palette.accent : palette.mutedInk}" font-family="'Plus Jakarta Sans', system-ui, sans-serif" font-size="${isSlogan ? 10.5 : 13}" font-weight="600" letter-spacing="${isSlogan ? 2.4 : 6}">${escapeXml(subtitle)}</text>`
      : '';
    bodyMarkup = `
  <g transform="translate(24, 16) scale(0.9)">
    ${shapesMarkup}
  </g>
  <text x="156" y="${wordmarkY}" fill="${palette.ink}" font-family="'Bricolage Grotesque', system-ui, sans-serif" font-size="52" font-weight="800" letter-spacing="-1.5">${escapeXml(wordmark)}</text>${subMarkup}`;
  } else {
    const wordmarkY = subtitle ? 196 : 210;
    const subMarkup = subtitle
      ? `\n  <text x="190" y="226" text-anchor="middle" fill="${isSlogan ? palette.accent : palette.mutedInk}" font-family="'Plus Jakarta Sans', system-ui, sans-serif" font-size="${isSlogan ? 10.5 : 13}" font-weight="600" letter-spacing="${isSlogan ? 2.4 : 6}">${escapeXml(subtitle)}</text>`
      : '';
    bodyMarkup = `
  <g transform="translate(130, 22)">
    ${shapesMarkup}
  </g>
  <text x="190" y="${wordmarkY}" text-anchor="middle" fill="${palette.ink}" font-family="'Bricolage Grotesque', system-ui, sans-serif" font-size="44" font-weight="800" letter-spacing="-1.2">${escapeXml(wordmark)}</text>${subMarkup}`;
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${dims.viewBox}" width="${dims.width}" height="${dims.height}" role="img" aria-label="${escapeXml(wordmark)} events brand mark">${bgRect}${bodyMarkup}
</svg>`;
}

function relativeLuminance(hex: string): number {
  const clean = hex.replace('#', '');
  const r = parseInt(clean.slice(0, 2), 16) / 255;
  const g = parseInt(clean.slice(2, 4), 16) / 255;
  const b = parseInt(clean.slice(4, 6), 16) / 255;
  const transform = (c: number) =>
    c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  return 0.2126 * transform(r) + 0.7152 * transform(g) + 0.0722 * transform(b);
}

export function getContrastRatio(hexA: string, hexB: string): number {
  const lumA = relativeLuminance(hexA);
  const lumB = relativeLuminance(hexB);
  const lighter = Math.max(lumA, lumB);
  const darker = Math.min(lumA, lumB);
  return Number(((lighter + 0.05) / (darker + 0.05)).toFixed(2));
}
