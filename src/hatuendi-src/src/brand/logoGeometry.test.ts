import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BRAND_SLOGAN,
  COLORWAYS,
  DEFAULT_LOGO_CONFIG,
  type LockupMode,
  type MarkVariantId,
} from './logoConfig';
import {
  buildLogoSvgString,
  formatWordmarkText,
  getBackgroundPhotoSource,
  getContrastRatio,
  getExportFilename,
  getLogoDimensions,
  getSubtitleText,
  getSymbolShapes,
  resolveLogoStagePalette,
} from './logoGeometry';

test('getLogoDimensions returns valid positive dimensions for every lockup', () => {
  const lockups: LockupMode[] = ['horizontal', 'stacked', 'symbol', 'wordmark'];
  for (const lockup of lockups) {
    const dims = getLogoDimensions(lockup);
    assert.ok(dims.width > 0);
    assert.ok(dims.height > 0);
    assert.equal(dims.viewBox, `0 0 ${dims.width} ${dims.height}`);
  }
});

test('getSymbolShapes returns distinct accent and pillar structures for every HATUENDI variant', () => {
  const variants: MarkVariantId[] = ['gate', 'pulse', 'pass'];
  for (const variant of variants) {
    const shapes = getSymbolShapes(variant);
    assert.ok(shapes.length >= 3);
    assert.ok(shapes.some((s) => s.role === 'accent'));
    assert.ok(shapes.some((s) => s.role === 'pillar'));
  }
});

test('formatWordmarkText honors uppercase and lowercase HATUENDI casing', () => {
  assert.equal(formatWordmarkText('upper'), 'HATUENDI');
  assert.equal(formatWordmarkText('lower'), 'hatuendi');
});

test('getSubtitleText switches cleanly between slogan, division, and none', () => {
  assert.equal(getSubtitleText(DEFAULT_LOGO_CONFIG), BRAND_SLOGAN);
  assert.equal(
    getSubtitleText({ ...DEFAULT_LOGO_CONFIG, subtitleMode: 'division', division: 'AFTER HOURS' }),
    'AFTER HOURS',
  );
  assert.equal(
    getSubtitleText({ ...DEFAULT_LOGO_CONFIG, subtitleMode: 'none' }),
    null,
  );
  assert.equal(
    getSubtitleText({ ...DEFAULT_LOGO_CONFIG, lockup: 'symbol' }),
    null,
  );
});

test('buildLogoSvgString serializes valid HATUENDI SVG with XML-escaped slogan and background options', () => {
  const solidSvg = buildLogoSvgString(DEFAULT_LOGO_CONFIG);
  assert.match(solidSvg, /^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg"/);
  assert.match(solidSvg, /<rect width="560" height="140" fill="#09090B"/);
  assert.match(solidSvg, /HATUENDI/);
  assert.match(solidSvg, /THE NIGHT&apos;S NOT OVER, NEITHER ARE WE/);

  const transparentSymbolSvg = buildLogoSvgString({
    ...DEFAULT_LOGO_CONFIG,
    lockup: 'symbol',
    transparentExport: true,
    wordmarkCase: 'lower',
  });
  assert.doesNotMatch(transparentSymbolSvg, /<rect /);
  assert.doesNotMatch(transparentSymbolSvg, /NEITHER ARE WE/);
  assert.match(transparentSymbolSvg, /viewBox="0 0 160 160"/);
});

test('getExportFilename builds slugified hatuendi filenames', () => {
  assert.equal(
    getExportFilename(DEFAULT_LOGO_CONFIG, 'svg'),
    'hatuendi-gate-horizontal-midnight-amber-slogan.svg',
  );
  assert.equal(
    getExportFilename(
      {
        ...DEFAULT_LOGO_CONFIG,
        variant: 'pulse',
        subtitleMode: 'division',
        division: 'AFTER HOURS',
      },
      'png',
    ),
    'hatuendi-pulse-horizontal-midnight-amber-after-hours.png',
  );
});

test('every colorway achieves >= 7:1 contrast for primary ink and >= 4.5:1 for muted ink & accent', () => {
  for (const palette of Object.values(COLORWAYS)) {
    const primaryContrast = getContrastRatio(palette.ink, palette.background);
    const mutedContrast = getContrastRatio(palette.mutedInk, palette.background);
    const accentContrast = getContrastRatio(palette.accent, palette.background);
    assert.ok(
      primaryContrast >= 7,
      `${palette.id} primary ink contrast ${primaryContrast} below 7:1`,
    );
    assert.ok(
      mutedContrast >= 4.5,
      `${palette.id} muted ink contrast ${mutedContrast} below 4.5:1`,
    );
    assert.ok(
      accentContrast >= 4.5,
      `${palette.id} accent contrast ${accentContrast} below 4.5:1`,
    );
  }
});

test('getBackgroundPhotoSource returns preset or custom photo unless transparent or none', () => {
  const defaultPhoto = getBackgroundPhotoSource(DEFAULT_LOGO_CONFIG);
  assert.ok(defaultPhoto?.src.includes('afterhours_stage_crowd'));

  assert.equal(
    getBackgroundPhotoSource({ ...DEFAULT_LOGO_CONFIG, backgroundPhoto: 'none' }),
    null,
  );
  assert.equal(
    getBackgroundPhotoSource({ ...DEFAULT_LOGO_CONFIG, transparentExport: true }),
    null,
  );
  assert.equal(
    getBackgroundPhotoSource({
      ...DEFAULT_LOGO_CONFIG,
      backgroundPhoto: 'custom',
      customPhotoUrl: 'blob:custom-photo',
    })?.src,
    'blob:custom-photo',
  );
});

test('resolveLogoStagePalette enforces crisp light ink on dark photo overlays even for light colorways', () => {
  const lightWithPhoto = resolveLogoStagePalette({
    ...DEFAULT_LOGO_CONFIG,
    colorway: 'chalk-obsidian',
    backgroundPhoto: 'warehouse',
  });
  assert.equal(lightWithPhoto.usesPhotoOverlay, true);
  assert.equal(lightWithPhoto.ink, '#F4F4F5');

  const lightSolid = resolveLogoStagePalette({
    ...DEFAULT_LOGO_CONFIG,
    colorway: 'chalk-obsidian',
    backgroundPhoto: 'none',
  });
  assert.equal(lightSolid.usesPhotoOverlay, false);
  assert.equal(lightSolid.ink, '#111114');
});
