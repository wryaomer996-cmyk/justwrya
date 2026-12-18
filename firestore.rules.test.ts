import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const rulesContent = fs.readFileSync(new URL('./firestore.rules', import.meta.url), 'utf8');

test('Firestore rules enforce rules_version 2 and default deny catch-all', () => {
  assert.match(rulesContent, /rules_version\s*=\s*'2';/);
  assert.match(rulesContent, /match \/\{document=\*\*\} \{\s*allow read, write: if false;/);
});

test('Firestore rules enforce PII isolation on publicTracking (allow get only, allow list false)', () => {
  assert.match(rulesContent, /match \/publicTracking\/\{trackingCode\}[\s\S]*allow get: if isValidId\(trackingCode\);/);
  assert.match(rulesContent, /match \/publicTracking\/\{trackingCode\}[\s\S]*allow list: if false;/);
});

test('Firestore rules verify email_verified and bootstrapped owner email', () => {
  assert.match(rulesContent, /request\.auth\.token\.email_verified == true/);
  assert.match(rulesContent, /brwaomar08@gmail\.com/);
});

test('Firestore rules include schema validators and terminal state lock for repairs', () => {
  for (const fn of [
    'isValidShop',
    'isValidBranch',
    'isValidEmployee',
    'isValidCustomer',
    'isValidSupplier',
    'isValidInventoryItem',
    'isValidRepairOrder',
    'isValidSoftwareOrder',
    'isValidSaleOrder',
    'isValidWarranty',
    'isValidExpense',
    'isValidShift',
    'isValidPublicTracking',
  ]) {
    assert.ok(rulesContent.includes(`function ${fn}(`), `Missing validator ${fn}`);
  }
  assert.match(rulesContent, /existing\(\)\.status != 'Delivered'/);
});

test('Firestore rules enforce per-user shop tenant isolation and safe non-existent doc checks', () => {
  assert.match(rulesContent, /function isOwnShopId\(shopId\)/);
  assert.match(rulesContent, /shopId == \('shop-' \+ request\.auth\.uid\)/);
  assert.match(rulesContent, /exists\(\/databases\/\$\(database\)\/documents\/shops\/\$\(shopId\)\)/);
  assert.match(rulesContent, /resource == null && isOwnShopId\(shopId\)/);
  assert.match(rulesContent, /allow create: if isSignedIn\(\) && isValidId\(shopId\) && isValidShop\(incoming\(\)\)\s*&& \(isBootstrappedOwner\(\) \|\| isOwnShopId\(shopId\)\)/);
});

test('Firestore rules allow own-shop subcollection list only when filtered by ownerUid', () => {
  const matches = rulesContent.match(
    /allow list: if isSignedIn\(\) && \(isBootstrappedOwner\(\) \|\| \(isOwnShopId\(shopId\) && resource\.data\.ownerUid == request\.auth\.uid\) \|\| \(resource\.data\.ownerUid == request\.auth\.uid && isShopOwnerOrMember\(shopId\)\)\);/g,
  );
  assert.equal(matches?.length, 11, 'Expected all 11 shop subcollections to enforce own-shop + ownerUid list rules');
});

test('Firestore rules allow Pending status and optional orderType on publicTracking for software orders', () => {
  const validatorMatch = rulesContent.match(/function isValidPublicTracking\(data\)\s*\{[\s\S]*?\n    \}/);
  assert.ok(validatorMatch, 'Expected isValidPublicTracking validator');
  const validator = validatorMatch[0];
  assert.match(validator, /'Pending'/);
  assert.match(validator, /'orderType'/);
  assert.match(validator, /data\.orderType in \['repair', 'software'\]/);
  assert.match(
    rulesContent,
    /match \/publicTracking\/\{trackingCode\}[\s\S]*affectedKeys\(\)\.hasOnly\(\[[^\]]*'orderType'[^\]]*\]\)/,
  );
});
