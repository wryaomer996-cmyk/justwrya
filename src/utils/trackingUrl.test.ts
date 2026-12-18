import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildPublicTrackingUrl,
  isGenericDeviceLabel,
  isPrivateDevPreviewOrigin,
  isSoftwareTrackingRecord,
  parsePublicTrackingFallback,
  normalizeRepairStatus,
  normalizeSoftwareStatus,
  resolvePublicTrackingBaseUrl,
  sanitizeTrackingBaseUrl,
  toPublicTrackingStage,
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

test('buildPublicTrackingUrl and parsePublicTrackingFallback round-trip software orderType and default Pending status', () => {
  const url = buildPublicTrackingUrl({
    repairNumber: 'SW-2026-301',
    deviceBrand: 'Samsung',
    deviceModel: 'A54',
    status: 'In Progress',
    expectedDeliveryDate: 'TBD',
    branchName: 'Erbil Main Branch',
    orderType: 'software',
    currentOrigin: 'https://erp.kurdmobile.iq',
  });
  assert.ok(url.includes('track=SW-2026-301'));
  assert.ok(url.includes('t=software'));

  const parsed = parsePublicTrackingFallback(url.split('?')[1], 'sw-2026-301');
  assert.deepEqual(parsed, {
    repairNumber: 'SW-2026-301',
    deviceBrand: 'Samsung',
    deviceModel: 'A54',
    status: 'In Progress',
    expectedDeliveryDate: 'TBD',
    branchName: 'Erbil Main Branch',
    orderType: 'software',
  });

  const minimal = parsePublicTrackingFallback('track=SW-2026-302&t=software');
  assert.equal(minimal?.orderType, 'software');
  assert.equal(minimal?.status, 'Pending');
});

test('isSoftwareTrackingRecord detects software orders by orderType or SW- prefix', () => {
  assert.equal(isSoftwareTrackingRecord({ repairNumber: 'REP-2026-1001', orderType: 'software' }), true);
  assert.equal(isSoftwareTrackingRecord({ repairNumber: 'SW-2026-301' }), true);
  assert.equal(isSoftwareTrackingRecord({ repairNumber: 'sw-2026-301-N1PE' }), true);
  assert.equal(isSoftwareTrackingRecord({ repairNumber: 'REP-2026-1001', orderType: 'repair' }), false);
  assert.equal(isSoftwareTrackingRecord({ repairNumber: 'REP-2026-1001' }), false);
});

test('toPublicTrackingStage maps all repair and software statuses to pending or completed', () => {
  for (const waiting of ['Received', 'Diagnosing', 'In Progress', 'Waiting for Parts', 'Pending', '', 'unknown']) {
    assert.equal(toPublicTrackingStage(waiting), 'pending', `expected pending for "${waiting}"`);
  }
  assert.equal(toPublicTrackingStage(undefined), 'pending');
  assert.equal(toPublicTrackingStage('Completed'), 'completed');
  assert.equal(toPublicTrackingStage('Delivered'), 'completed');
  assert.equal(toPublicTrackingStage('  completed '), 'completed');
  assert.equal(toPublicTrackingStage('DELIVERED'), 'completed');
});

test('normalizeRepairStatus and normalizeSoftwareStatus collapse legacy statuses into two states', () => {
  assert.equal(normalizeRepairStatus('Received'), 'Received');
  assert.equal(normalizeRepairStatus('Diagnosing'), 'Received');
  assert.equal(normalizeRepairStatus('In Progress'), 'Received');
  assert.equal(normalizeRepairStatus('Waiting for Parts'), 'Received');
  assert.equal(normalizeRepairStatus('Completed'), 'Completed');
  assert.equal(normalizeRepairStatus('Delivered'), 'Completed');

  assert.equal(normalizeSoftwareStatus('Pending'), 'Pending');
  assert.equal(normalizeSoftwareStatus('In Progress'), 'Pending');
  assert.equal(normalizeSoftwareStatus('Completed'), 'Completed');
});
