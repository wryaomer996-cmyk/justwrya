import React, { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { encodeBarcodeBars } from '../utils/barcode';

export const QrCodeImage: React.FC<{ value: string; size?: number; label?: string }> = ({
  value,
  size = 128,
  label,
}) => {
  const [dataUrl, setDataUrl] = useState<string>('');

  useEffect(() => {
    let active = true;
    QRCode.toDataURL(value, {
      width: size * 3,
      margin: 2,
      errorCorrectionLevel: 'M',
      color: { dark: '#0f172a', light: '#ffffff' },
    })
      .then((url) => {
        if (active) setDataUrl(url);
      })
      .catch(() => {
        if (active) setDataUrl('');
      });
    return () => {
      active = false;
    };
  }, [value, size]);

  if (!dataUrl) {
    return (
      <div
        style={{ width: size, height: size }}
        className="flex items-center justify-center border border-slate-200 dark:border-slate-700 rounded-lg bg-white text-xs font-mono text-slate-500"
      >
        QR
      </div>
    );
  }

  return (
    <img
      src={dataUrl}
      width={size}
      height={size}
      alt={label || `QR code for ${value}`}
      className="rounded-lg border border-slate-200 bg-white p-1"
    />
  );
};

export const BarcodeSvg: React.FC<{ code: string; height?: number }> = ({
  code,
  height = 38,
}) => {
  const bars = encodeBarcodeBars(code);
  let cursor = 0;
  const rects: { x: number; w: number }[] = [];
  bars.forEach((width, index) => {
    if (index % 2 === 0) {
      rects.push({ x: cursor, w: width });
    }
    cursor += width;
  });

  return (
    <div className="inline-flex flex-col items-center bg-white px-2 py-1.5 rounded border border-slate-200">
      <svg
        width={Math.max(110, cursor * 1.6)}
        height={height}
        viewBox={`0 0 ${cursor} ${height}`}
        aria-label={`Barcode ${code}`}
        role="img"
      >
        {rects.map((r, i) => (
          <rect key={i} x={r.x} y={0} width={r.w} height={height} fill="#0f172a" />
        ))}
      </svg>
      <span className="mt-1 text-[10px] font-mono tabular-nums tracking-wider text-slate-800">
        {code}
      </span>
    </div>
  );
};
