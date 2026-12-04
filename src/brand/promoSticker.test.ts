import test from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_LOGO_CONFIG } from './logoConfig';
import {
  buildPromoStickerSvgString,
  DEFAULT_PROMO_STICKER_CONFIG,
  generatePromoQrMatrix,
  getPromoStickerDimensions,
  getPromoStickerExportFilename,
} from './promoSticker';

test('getPromoStickerDimensions returns expected dimensions per format', () => {
  assert.deepEqual(getPromoStickerDimensions('die-cut-crest'), {
    width: 360,
    height: 360,
    viewBox: '0 0 360 360',
  });
  assert.deepEqual(getPromoStickerDimensions('street-bumper'), {
    width: 780,
    height: 240,
    viewBox: '0 0 780 240',
  });
  assert.deepEqual(getPromoStickerDimensions('promo-sheet'), {
    width: 720,
    height: 540,
    viewBox: '0 0 720 540',
  });
});

test('generatePromoQrMatrix is deterministic and preserves 9x9 finder corners', () => {
  const m1 = generatePromoQrMatrix('NIGHTSHIFT-04', 9);
  const m2 = generatePromoQrMatrix('NIGHTSHIFT-04', 9);
  assert.equal(m1.length, 9);
  assert.equal(m1[0].length, 9);
  assert.deepEqual(m1, m2);
  assert.equal(m1[0][0], true);
  assert.equal(m1[0][8], true);
  assert.equal(m1[8][0], true);
});

test('getPromoStickerExportFilename encodes format, finish, and extension', () => {
  assert.equal(
    getPromoStickerExportFilename(DEFAULT_PROMO_STICKER_CONFIG, 'svg'),
    'hatuendi-sticker-die-cut-crest-amber-matte.svg',
  );
  assert.equal(
    getPromoStickerExportFilename(
      { ...DEFAULT_PROMO_STICKER_CONFIG, format: 'promo-sheet', finish: 'prism-holo' },
      'png',
    ),
    'hatuendi-sticker-promo-sheet-prism-holo.png',
  );
});

test('buildPromoStickerSvgString renders promo text, cut lines, and holographic defs', () => {
  const crestSvg = buildPromoStickerSvgString(
    {
      ...DEFAULT_PROMO_STICKER_CONFIG,
      promoTag: 'VIP & MEDIA',
      eventLine: 'ROOFTOP SESSION 09',
      promoUrl: 'HATUENDI.CLUB/VIP',
      finish: 'prism-holo',
      showCutLine: true,
    },
    DEFAULT_LOGO_CONFIG,
  );
  assert.match(crestSvg, /VIP &amp; MEDIA/);
  assert.match(crestSvg, /ROOFTOP SESSION 09/);
  assert.match(crestSvg, /HATUENDI\.CLUB\/VIP/);
  assert.match(crestSvg, /id="holoSheen"/);
  assert.match(crestSvg, /stroke-dasharray="7 5"/);

  const noCutBumper = buildPromoStickerSvgString(
    {
      ...DEFAULT_PROMO_STICKER_CONFIG,
      format: 'street-bumper',
      showCutLine: false,
    },
    DEFAULT_LOGO_CONFIG,
  );
  assert.match(noCutBumper, /viewBox="0 0 780 240"/);
  assert.match(noCutBumper, /SCAN DROP/);

  const sheetSvg = buildPromoStickerSvgString(
    {
      ...DEFAULT_PROMO_STICKER_CONFIG,
      format: 'promo-sheet',
      finish: 'chalk-street',
    },
    DEFAULT_LOGO_CONFIG,
  );
  assert.match(sheetSvg, /A5 KISS-CUT SHEET/);
  assert.match(sheetSvg, /AFTER HOURS SERIES/);
});
