import test from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_LOGO_CONFIG } from './logoConfig';
import {
  buildMerchArtworkSvgString,
  calculateBagSummary,
  DEFAULT_MERCH_CONFIG,
  FREE_SHIPPING_THRESHOLD,
  getMerchExportFilename,
  normalizeConfigForProduct,
  updateBagItemQuantity,
  upsertBagItem,
} from './merch';

test('normalizeConfigForProduct adapts placement and size for cap and tote', () => {
  const capConfig = normalizeConfigForProduct(DEFAULT_MERCH_CONFIG, 'cap');
  assert.equal(capConfig.productId, 'cap');
  assert.equal(capConfig.placement, 'center-lockup');
  assert.equal(capConfig.size, 'OS');

  const teeConfig = normalizeConfigForProduct(capConfig, 'tee');
  assert.equal(teeConfig.productId, 'tee');
  assert.equal(teeConfig.size, 'S');
});

test('upsertBagItem, updateBagItemQuantity, and calculateBagSummary compute counts and totals accurately', () => {
  let bag = upsertBagItem([], DEFAULT_MERCH_CONFIG);
  assert.equal(bag.length, 1);
  assert.equal(bag[0].quantity, 1);
  assert.equal(bag[0].unitPrice, 98);

  // Adding identical variant increments quantity
  bag = upsertBagItem(bag, DEFAULT_MERCH_CONFIG);
  assert.equal(bag.length, 1);
  assert.equal(bag[0].quantity, 2);

  // Adding cap adds second line item
  const capConfig = normalizeConfigForProduct(DEFAULT_MERCH_CONFIG, 'cap');
  bag = upsertBagItem(bag, capConfig);
  assert.equal(bag.length, 2);

  const summary = calculateBagSummary(bag);
  assert.equal(summary.itemCount, 3);
  assert.equal(summary.subtotal, 98 * 2 + 38);
  assert.equal(summary.freeShippingEligible, summary.subtotal >= FREE_SHIPPING_THRESHOLD);
  assert.equal(summary.remainingForFreeShipping, 0);

  // Decrementing hoodie back down removes when reaching 0
  bag = updateBagItemQuantity(bag, bag[0].key, -2);
  assert.equal(bag.length, 1);
  assert.equal(calculateBagSummary(bag).subtotal, 38);
  assert.equal(calculateBagSummary(bag).freeShippingEligible, false);
  assert.equal(
    calculateBagSummary(bag).remainingForFreeShipping,
    FREE_SHIPPING_THRESHOLD - 38,
  );
});

test('buildMerchArtworkSvgString and getMerchExportFilename serialize valid print transfer SVG', () => {
  const svg = buildMerchArtworkSvgString(
    DEFAULT_MERCH_CONFIG,
    DEFAULT_LOGO_CONFIG,
  );
  assert.match(svg, /^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg"/);
  assert.match(svg, /HATUENDI/);
  assert.match(svg, /AFTER-HOURS HEAVY HOODIE/);
  assert.match(svg, /NIGHTSHIFT 04 · WAREHOUSE DROP/);

  const noSlogan = buildMerchArtworkSvgString(
    { ...DEFAULT_MERCH_CONFIG, includeSlogan: false },
    DEFAULT_LOGO_CONFIG,
  );
  assert.doesNotMatch(noSlogan, /THE NIGHT&apos;S NOT OVER/);

  assert.equal(
    getMerchExportFilename(DEFAULT_MERCH_CONFIG, 'svg'),
    'hatuendi-merch-hoodie-amber-puff-left-chest.svg',
  );

  const cupConfig = normalizeConfigForProduct(DEFAULT_MERCH_CONFIG, 'cup');
  assert.equal(cupConfig.size, 'OS');
  assert.equal(cupConfig.placement, 'center-lockup');
  const cupSvg = buildMerchArtworkSvgString(cupConfig, DEFAULT_LOGO_CONFIG);
  assert.match(cupSvg, /AFTER-HOURS PARTY CUP/);

  const armbandConfig = normalizeConfigForProduct(
    DEFAULT_MERCH_CONFIG,
    'armband',
  );
  assert.equal(armbandConfig.size, 'OS');
  const armbandSvg = buildMerchArtworkSvgString(
    armbandConfig,
    DEFAULT_LOGO_CONFIG,
  );
  assert.match(armbandSvg, /TACTICAL EVENT ARM BANDS/);
});
