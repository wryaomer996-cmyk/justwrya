import test from 'node:test';
import assert from 'node:assert/strict';
import { isPopupFallbackErrorCode, shouldUseRedirectAuth } from './authMode';

test('shouldUseRedirectAuth uses redirect for standalone PWA, mobile, and WebView outside iframes', () => {
  assert.equal(
    shouldUseRedirectAuth({ isStandalone: true, isMobile: false, isWebView: false, isInIframe: false }),
    true,
  );
  assert.equal(
    shouldUseRedirectAuth({ isStandalone: false, isMobile: true, isWebView: false, isInIframe: false }),
    true,
  );
  assert.equal(
    shouldUseRedirectAuth({ isStandalone: false, isMobile: false, isWebView: true, isInIframe: false }),
    true,
  );
});

test('shouldUseRedirectAuth keeps popup inside iframes and on regular desktop browsers', () => {
  assert.equal(
    shouldUseRedirectAuth({ isStandalone: true, isMobile: true, isWebView: true, isInIframe: true }),
    false,
  );
  assert.equal(
    shouldUseRedirectAuth({ isStandalone: false, isMobile: false, isWebView: false, isInIframe: false }),
    false,
  );
});

test('isPopupFallbackErrorCode only triggers on blocked or unsupported popup errors', () => {
  assert.equal(isPopupFallbackErrorCode('auth/popup-blocked'), true);
  assert.equal(isPopupFallbackErrorCode('auth/operation-not-supported-in-this-environment'), true);
  assert.equal(isPopupFallbackErrorCode('auth/popup-closed-by-user'), false);
  assert.equal(isPopupFallbackErrorCode('auth/network-request-failed'), false);
  assert.equal(isPopupFallbackErrorCode(undefined), false);
});
