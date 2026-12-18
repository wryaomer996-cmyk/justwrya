export interface AuthEnvSignals {
  isStandalone: boolean;
  isMobile: boolean;
  isWebView: boolean;
  isInIframe: boolean;
}

const POPUP_FALLBACK_CODES = new Set([
  'auth/popup-blocked',
  'auth/operation-not-supported-in-this-environment',
]);

/**
 * Use redirect-based Google sign-in on installed PWAs, Android/iOS mobile
 * browsers, and WebViews/APKs where popups are often blocked or lost.
 * Keep popup sign-in inside cross-origin iframes (where Google blocks
 * full-page redirect frames) and regular desktop browser tabs.
 */
export function shouldUseRedirectAuth(env: AuthEnvSignals): boolean {
  if (env.isInIframe) return false;
  return env.isStandalone || env.isMobile || env.isWebView;
}

export function isPopupFallbackErrorCode(code?: string): boolean {
  return typeof code === 'string' && POPUP_FALLBACK_CODES.has(code);
}
