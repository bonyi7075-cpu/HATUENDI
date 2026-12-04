import test from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_LOGO_CONFIG } from './logoConfig';
import {
  ACCESS_TIERS,
  buildVipPassSvgString,
  DEFAULT_VIP_PASS_CONFIG,
  formatPassSerial,
  generateBarcodeColumns,
  getVipPassExportFilename,
  TIER_ZONES,
} from './vipPass';

test('formatPassSerial zero-pads numbers and clamps out-of-range values', () => {
  assert.equal(formatPassSerial(42), 'HT-0042');
  assert.equal(formatPassSerial(0), 'HT-0001');
  assert.equal(formatPassSerial(12345), 'HT-9999');
});

test('generateBarcodeColumns produces deterministic columns for identical seeds', () => {
  const a = generateBarcodeColumns('HT-0042-ALL ACCESS', 24);
  const b = generateBarcodeColumns('HT-0042-ALL ACCESS', 24);
  const c = generateBarcodeColumns('HT-0099-VIP BACKSTAGE', 24);
  assert.deepEqual(a, b);
  assert.notDeepEqual(a, c);
  assert.equal(a.length, 24);
  assert.ok(a.every((n) => n >= 1 && n <= 3));
});

test('every access tier defines a 4-zone clearance matrix', () => {
  for (const tier of ACCESS_TIERS) {
    assert.equal(TIER_ZONES[tier].length, 4);
  }
});

test('buildVipPassSvgString produces valid front and back SVG passes', () => {
  const frontSvg = buildVipPassSvgString(
    DEFAULT_VIP_PASS_CONFIG,
    DEFAULT_LOGO_CONFIG,
  );
  assert.match(frontSvg, /^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg"/);
  assert.match(frontSvg, /viewBox="0 0 400 640"/);
  assert.match(frontSvg, /KAI VANCE/);
  assert.match(frontSvg, /ALL ACCESS/);
  assert.match(frontSvg, /HT-0042/);

  const backSvg = buildVipPassSvgString(
    { ...DEFAULT_VIP_PASS_CONFIG, side: 'back', tier: 'VIP BACKSTAGE' },
    DEFAULT_LOGO_CONFIG,
  );
  assert.match(backSvg, /SECURITY CLEARANCE/);
  assert.match(backSvg, /Artist Green Room/);
  assert.match(backSvg, /RESTRICTED/);
});

test('getVipPassExportFilename creates clean slugified filenames', () => {
  assert.equal(
    getVipPassExportFilename(DEFAULT_VIP_PASS_CONFIG, 'svg'),
    'hatuendi-vip-pass-ht-0042-all-access-front.svg',
  );
  assert.equal(
    getVipPassExportFilename(
      { ...DEFAULT_VIP_PASS_CONFIG, serialNumber: 7, side: 'back', tier: 'ARTIST & CREW' },
      'png',
    ),
    'hatuendi-vip-pass-ht-0007-artist-crew-back.png',
  );
});
