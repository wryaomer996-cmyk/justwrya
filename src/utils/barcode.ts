export function generateBarcodeValue(prefix: string, seedIndex?: number): string {
  const cleanPrefix = prefix.replace(/[^A-Z0-9]/gi, '').toUpperCase().slice(0, 4) || 'MOB';
  const num = seedIndex !== undefined
    ? String(seedIndex).padStart(8, '0')
    : String(Date.now()).slice(-8);
  return `${cleanPrefix}${num}`;
}

/**
 * Deterministic deterministic visual bar pattern for barcode labels (Code-like binary stripes).
 * Each character produces a repeatable 8-bar signature framed by start/stop guard bars.
 */
export function encodeBarcodeBars(code: string): number[] {
  const safe = code || '0000';
  const bars: number[] = [2, 1, 1, 2, 1]; // start guard
  for (let i = 0; i < safe.length; i++) {
    const ch = safe.charCodeAt(i);
    bars.push(((ch >> 0) & 1) + 1);
    bars.push(((ch >> 1) & 1) + 1);
    bars.push(((ch >> 2) & 1) + 1);
    bars.push(((ch >> 3) & 1) + 1);
    bars.push(1);
  }
  bars.push(2, 1, 1, 2); // stop guard
  return bars;
}
