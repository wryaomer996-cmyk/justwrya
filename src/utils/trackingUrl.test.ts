import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildPublicTrackingUrl,
  isGenericDeviceLabel,
  isPrivateDevPreviewOrigin,
  parsePublicTrackingFallback,
  resolvePublicTrackingBaseUrl,
  sanitizeTrackingBaseUrl,
} from './trackingUrl';

test('isPrivateDevPreviewOrigin detects ais-dev Cloud Run preview domains', () => {
  assert.equal(
    isPrivateDevPreviewOrigin('https://ais-dev-abc123.europe-west2.run.app'),
    true,
  );
  assert.equal(
    isPrivateDevPreviewOrigin('https://ais-pre-abc123.europe-west2.run.app'),
    false,
  );
  assert.equal(isPrivateDevPreviewOrigin('https://shop.kurdmobile.iq'), false);
});

test('sanitizeTrackingBaseUrl rejects unsafe schemes and strips trailing slashes', () => {
  assert.equal(sanitizeTrackingBaseUrl('https://shop.kurdmobile.iq/'), 'https://shop.kurdmobile.iq');
  assert.equal(sanitizeTrackingBaseUrl('javascript:alert(1)'), '');
  assert.equal(sanitizeTrackingBaseUrl('not-a-url'), '');
});

test('resolvePublicTrackingBaseUrl prefers configuredUrl and rewrites ais-dev to ais-pre', () => {
  assert.equal(
    resolvePublicTrackingBaseUrl(
      'https://track.kurdmobile.iq/',
      'https://ais-dev-xyz.europe-west2.run.app',
    ),
    'https://track.kurdmobile.iq',
  );
  assert.equal(
    resolvePublicTrackingBaseUrl('', 'https://ais-dev-xyz.europe-west2.run.app'),
    'https://ais-pre-xyz.europe-west2.run.app',
  );
  assert.equal(
    resolvePublicTrackingBaseUrl('', 'https://erp.kurdmobile.iq'),
    'https://erp.kurdmobile.iq',
  );
});

test('buildPublicTrackingUrl encodes non-PII metadata and omits phone/customer/price', () => {
  const url = buildPublicTrackingUrl({
    repairNumber: 'REP-2026-1001',
    deviceBrand: 'Apple',
    deviceModel: 'iPhone 15 Pro',
    status: 'In Progress',
    expectedDeliveryDate: '2026-12-18',
    branchName: 'Erbil Main Branch',
    currentOrigin: 'https://ais-dev-xyz.europe-west2.run.app',
  });
  assert.ok(url.startsWith('https://ais-pre-xyz.europe-west2.run.app/?'));
  assert.ok(url.includes('track=REP-2026-1001'));
  assert.ok(!url.includes('0750'));
  assert.ok(!url.includes('Hemn'));

  const parsed = parsePublicTrackingFallback(url.split('?')[1], 'rep-2026-1001');
  assert.deepEqual(parsed, {
    repairNumber: 'REP-2026-1001',
    deviceBrand: 'Apple',
    deviceModel: 'iPhone 15 Pro',
    status: 'In Progress',
    expectedDeliveryDate: '2026-12-18',
    branchName: 'Erbil Main Branch',
  });
});

test('isGenericDeviceLabel identifies empty and placeholder labels only', () => {
  assert.equal(isGenericDeviceLabel('', ''), true);
  assert.equal(isGenericDeviceLabel('Mobile', 'Device'), true);
  assert.equal(isGenericDeviceLabel('Other', 'Device'), true);
  assert.equal(isGenericDeviceLabel('Mobile Device', ''), true);
  assert.equal(isGenericDeviceLabel('Apple', 'iPhone 15'), false);
  assert.equal(isGenericDeviceLabel('Samsung', ''), false);
});
