import test from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_LOGO_CONFIG } from './logoConfig';
import {
  buildHandTagSvgString,
  DEFAULT_HAND_TAG_CONFIG,
  formatTagSerial,
  getHandTagDimensions,
  getHandTagExportFilename,
  HAND_TAG_FORMATS,
} from './handTag';

test('formatTagSerial formats 4+ digit serials with hash prefix', () => {
  assert.equal(formatTagSerial(142), '#0142');
  assert.equal(formatTagSerial(0), '#0001');
  assert.equal(formatTagSerial(12045), '#12045');
});

test('getHandTagDimensions returns die-line rectangle for wristbands and square for hand-stamp', () => {
  assert.equal(getHandTagDimensions('woven-festival').viewBox, '0 0 900 180');
  assert.equal(getHandTagDimensions('tyvek-entry').viewBox, '0 0 900 180');
  assert.equal(getHandTagDimensions('hand-stamp').viewBox, '0 0 320 320');
});

test('buildHandTagSvgString serializes woven, tyvek, and hand-stamp SVGs cleanly', () => {
  for (const fmt of HAND_TAG_FORMATS) {
    const svg = buildHandTagSvgString(
      { ...DEFAULT_HAND_TAG_CONFIG, format: fmt.id },
      DEFAULT_LOGO_CONFIG,
    );
    assert.match(svg, /^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg"/);
    assert.match(svg, /HATUENDI/);
    assert.match(svg, /NIGHTSHIFT 04/);
  }

  const tyvek = buildHandTagSvgString(
    { ...DEFAULT_HAND_TAG_CONFIG, format: 'tyvek-entry' },
    DEFAULT_LOGO_CONFIG,
  );
  assert.match(tyvek, /ADHESIVE TAB/);

  const woven = buildHandTagSvgString(
    { ...DEFAULT_HAND_TAG_CONFIG, format: 'woven-festival' },
    DEFAULT_LOGO_CONFIG,
  );
  assert.match(woven, /CLASP LOCK/);
});

test('getHandTagExportFilename produces clean slugified filenames', () => {
  assert.equal(
    getHandTagExportFilename(DEFAULT_HAND_TAG_CONFIG, 'svg'),
    'hatuendi-hand-tag-woven-festival-amber-noir-no-0142.svg',
  );
  assert.equal(
    getHandTagExportFilename(
      { ...DEFAULT_HAND_TAG_CONFIG, format: 'hand-stamp', serialNumber: 9 },
      'png',
    ),
    'hatuendi-hand-tag-hand-stamp-amber-noir-no-0009.png',
  );
});
