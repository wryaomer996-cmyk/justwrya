export interface PublicTrackingUrlInput {
  repairNumber: string;
  deviceBrand?: string;
  deviceModel?: string;
  status?: string;
  expectedDeliveryDate?: string;
  branchName?: string;
  configuredUrl?: string;
  currentOrigin?: string;
}

export interface PublicRepairTrackingFallback {
  repairNumber: string;
  deviceBrand: string;
  deviceModel: string;
  status: string;
  expectedDeliveryDate: string;
  branchName: string;
}

export function isPrivateDevPreviewOrigin(origin?: string): boolean {
  if (!origin) return false;
  return /^https:\/\/ais-dev-/i.test(origin.trim());
}

export function sanitizeTrackingBaseUrl(rawUrl?: string): string {
  const trimmed = (rawUrl || '').trim();
  if (!trimmed) return '';
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return '';
    }
    const cleanPath = parsed.pathname.replace(/\/+$/, '');
    return `${parsed.origin}${cleanPath === '/' ? '' : cleanPath}`;
  } catch {
    return '';
  }
}

export function resolvePublicTrackingBaseUrl(
  configuredUrl?: string,
  currentOrigin?: string,
): string {
  const custom = sanitizeTrackingBaseUrl(configuredUrl);
  if (custom) return custom;

  const origin = sanitizeTrackingBaseUrl(currentOrigin);
  if (!origin) return '';

  if (isPrivateDevPreviewOrigin(origin)) {
    return origin.replace(/^https:\/\/ais-dev-/i, 'https://ais-pre-');
  }

  return origin;
}

export function buildPublicTrackingUrl(input: PublicTrackingUrlInput): string {
  const base = resolvePublicTrackingBaseUrl(input.configuredUrl, input.currentOrigin);
  const params = new URLSearchParams();
  params.set('track', input.repairNumber.trim());

  // Strictly non-PII fallback fields so external phones without localStorage can still view status
  const deviceLabel = [input.deviceBrand, input.deviceModel]
    .filter((v) => typeof v === 'string' && v.trim().length > 0)
    .join(' ')
    .trim()
    .slice(0, 60);
  if (deviceLabel) params.set('d', deviceLabel);
  if (input.status) params.set('s', input.status.slice(0, 32));
  if (input.expectedDeliveryDate) params.set('e', input.expectedDeliveryDate.slice(0, 20));
  if (input.branchName) params.set('b', input.branchName.slice(0, 50));

  const query = `/?${params.toString()}`;
  return base ? `${base}${query}` : query;
}

export function parsePublicTrackingFallback(
  search: string,
  requestedCode?: string,
): PublicRepairTrackingFallback | null {
  if (!search) return null;
  try {
    const params = new URLSearchParams(search.startsWith('?') ? search : `?${search}`);
    const track = (params.get('track') || '').trim();
    if (!track) return null;
    if (requestedCode && track.toLowerCase() !== requestedCode.trim().toLowerCase()) {
      return null;
    }

    const device = (params.get('d') || '').trim();
    const status = (params.get('s') || '').trim();
    const eta = (params.get('e') || '').trim();
    const branch = (params.get('b') || '').trim();
    if (!device && !status && !eta && !branch) {
      return null;
    }

    const parts = device.split(/\s+/);
    const deviceBrand = parts[0] || '';
    const deviceModel = parts.slice(1).join(' ');

    return {
      repairNumber: track,
      deviceBrand,
      deviceModel,
      status: status || 'Received',
      expectedDeliveryDate: eta || 'TBD',
      branchName: branch || 'Main Branch',
    };
  } catch {
    return null;
  }
}

export function isGenericDeviceLabel(brand?: string, model?: string): boolean {
  const b = (brand || '').trim().toLowerCase();
  const m = (model || '').trim().toLowerCase();
  if (!b && !m) return true;
  if ((b === 'mobile' || b === 'other') && (m === '' || m === 'device')) return true;
  if (b === 'mobile device' && !m) return true;
  return false;
}

