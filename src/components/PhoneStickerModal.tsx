import React, { useEffect, useState } from 'react';
import { Printer, Tag } from 'lucide-react';
import type { LanguageCode } from '../types/erp';
import { QrCodeImage } from './QrAndBarcode';

export type StickerSizeId = 'sm' | 'md' | 'lg';

export interface PhoneStickerData {
  kind: 'repair' | 'software';
  orderNumber: string;
  customerName: string;
  customerPhone?: string;
  deviceLabel?: string;
  issue?: string;
  price: number;
  currency: string;
  createdAt?: string;
  qrValue?: string;
}

const SIZE_STORAGE_KEY = 'kurdmobile_sticker_size';

function loadSavedSize(): StickerSizeId {
  if (typeof window === 'undefined') return 'md';
  try {
    const raw = window.localStorage.getItem(SIZE_STORAGE_KEY);
    if (raw === 'sm' || raw === 'md' || raw === 'lg') return raw;
  } catch {
    // Ignore storage read failures
  }
  return 'md';
}

const STICKER_COPY: Record<
  LanguageCode,
  {
    title: string;
    subtitle: string;
    sizeLabel: string;
    sizes: Record<StickerSizeId, { label: string; dims: string }>;
    kindLabel: Record<'repair' | 'software', string>;
    printBtn: string;
    closeBtn: string;
    priceLabel: string;
  }
> = {
  ckb: {
    title: 'ستیکەری سەر مۆبایل',
    subtitle: 'قەبارە هەڵبژێرە و چاپی بکە بۆ لکاندن بە پشتی مۆبایلەکەوە.',
    sizeLabel: 'قەبارەی ستیکەر',
    sizes: {
      sm: { label: 'بچووک', dims: '50×30mm' },
      md: { label: 'مامناوەند', dims: '58×40mm' },
      lg: { label: 'گەورە', dims: '80×50mm' },
    },
    kindLabel: {
      repair: 'چاککردنەوە',
      software: 'سۆفتوێر',
    },
    printBtn: 'چاپکردنی ستیکەر',
    closeBtn: 'داخستن',
    priceLabel: 'نرخ',
  },
  en: {
    title: 'Phone Sticker Label',
    subtitle: 'Choose a label size and print to stick directly onto the phone.',
    sizeLabel: 'Label Size',
    sizes: {
      sm: { label: 'Small', dims: '50×30mm' },
      md: { label: 'Medium', dims: '58×40mm' },
      lg: { label: 'Large', dims: '80×50mm' },
    },
    kindLabel: {
      repair: 'Repair',
      software: 'Software',
    },
    printBtn: 'Print Sticker',
    closeBtn: 'Close',
    priceLabel: 'Price',
  },
  ar: {
    title: 'ملصق الهاتف',
    subtitle: 'اختر حجم الملصق واطبعه لإلصاقه مباشرة على الهاتف.',
    sizeLabel: 'حجم الملصق',
    sizes: {
      sm: { label: 'صغير', dims: '50×30mm' },
      md: { label: 'متوسط', dims: '58×40mm' },
      lg: { label: 'كبير', dims: '80×50mm' },
    },
    kindLabel: {
      repair: 'صيانة',
      software: 'سوفتوير',
    },
    printBtn: 'طباعة الملصق',
    closeBtn: 'إغلاق',
    priceLabel: 'السعر',
  },
};

const SIZE_STYLES: Record<
  StickerSizeId,
  {
    box: string;
    header: string;
    badge: string;
    name: string;
    phone: string;
    meta: string;
    price: string;
    qr: number;
    gap: string;
  }
> = {
  sm: {
    box: 'w-[50mm] min-h-[30mm] p-[1.5mm]',
    header: 'text-[8px] pb-[1mm] mb-[1mm]',
    badge: 'text-[7px] px-1 py-[0.5px]',
    name: 'text-[10.5px] leading-tight',
    phone: 'text-[8.5px] leading-tight',
    meta: 'text-[7.5px] leading-tight line-clamp-1',
    price: 'text-[9.5px] leading-tight',
    qr: 42,
    gap: 'gap-1.5',
  },
  md: {
    box: 'w-[58mm] min-h-[40mm] p-[2mm]',
    header: 'text-[9px] pb-[1mm] mb-[1.5mm]',
    badge: 'text-[8px] px-1 py-0.5',
    name: 'text-[12.5px] leading-tight',
    phone: 'text-[10px] leading-tight',
    meta: 'text-[9px] leading-snug line-clamp-2',
    price: 'text-[11px] leading-tight',
    qr: 54,
    gap: 'gap-2',
  },
  lg: {
    box: 'w-[80mm] min-h-[50mm] p-[3mm]',
    header: 'text-[10.5px] pb-[1.5mm] mb-[2mm]',
    badge: 'text-[9.5px] px-1.5 py-0.5',
    name: 'text-[15px] leading-tight',
    phone: 'text-[12px] leading-tight',
    meta: 'text-[10.5px] leading-snug line-clamp-2',
    price: 'text-[13px] leading-tight',
    qr: 68,
    gap: 'gap-2.5',
  },
};

export const PhoneStickerModal: React.FC<{
  data: PhoneStickerData | null;
  language: LanguageCode;
  onClose: () => void;
}> = ({ data, language, onClose }) => {
  const [size, setSize] = useState<StickerSizeId>(() => loadSavedSize());

  useEffect(() => {
    return () => {
      document.body.classList.remove('printing-sticker');
    };
  }, []);

  if (!data) return null;

  const copy = STICKER_COPY[language];
  const st = SIZE_STYLES[size];
  const cleanPhone =
    data.customerPhone && data.customerPhone.trim() !== 'N/A' ? data.customerPhone.trim() : '';
  const cleanIssue = data.issue?.trim() || '';
  const cleanDevice = data.deviceLabel?.trim() || '';
  const shortDate = data.createdAt ? data.createdAt.slice(5, 10) : '';

  const handleSizeChange = (next: StickerSizeId) => {
    setSize(next);
    try {
      window.localStorage.setItem(SIZE_STORAGE_KEY, next);
    } catch {
      // Ignore storage write failures
    }
  };

  const handlePrint = () => {
    let cleaned = false;
    const cleanup = () => {
      if (cleaned) return;
      cleaned = true;
      document.body.classList.remove('printing-sticker');
      window.removeEventListener('afterprint', cleanup);
    };
    document.body.classList.add('printing-sticker');
    window.addEventListener('afterprint', cleanup, { once: true });
    window.setTimeout(cleanup, 4000);
    window.print();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 overflow-y-auto sticker-modal-backdrop">
      <div className="w-full max-w-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
        <div className="flex items-start justify-between gap-3 no-print">
          <div className="flex items-start gap-2">
            <Tag className="w-4 h-4 text-blue-700 dark:text-blue-400 mt-0.5 shrink-0" />
            <div>
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                {copy.title}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{copy.subtitle}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-xs text-slate-500 hover:text-slate-900 dark:hover:text-slate-100 shrink-0"
          >
            {copy.closeBtn}
          </button>
        </div>

        {/* Size selector */}
        <div className="no-print space-y-1.5">
          <div className="text-xs font-medium text-slate-600 dark:text-slate-400">
            {copy.sizeLabel}
          </div>
          <div className="grid grid-cols-3 gap-1.5 bg-slate-100 dark:bg-slate-800 p-1 rounded-lg">
            {(['sm', 'md', 'lg'] as StickerSizeId[]).map((id) => (
              <button
                key={id}
                type="button"
                onClick={() => handleSizeChange(id)}
                aria-pressed={size === id}
                className={`px-2 py-1.5 rounded-md text-[11px] font-medium transition-colors ${
                  size === id
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                <span>{copy.sizes[id].label}</span>{' '}
                <span dir="ltr" className="inline-block tabular-nums">
                  {copy.sizes[id].dims}
                </span>
              </button>
            ))}
          </div>
        </div>

        {/* Actual 1:1 physical thermal sticker preview & print target */}
        <div className="flex items-center justify-center bg-slate-100 dark:bg-slate-950 rounded-xl p-5 border border-slate-200 dark:border-slate-800 overflow-x-auto">
          <div
            data-testid="phone-sticker-preview"
            data-size={size}
            className={`sticker-print-target ${st.box} bg-white text-black border border-dashed border-slate-900 rounded-sm flex flex-col justify-between box-border shrink-0`}
          >
            <div
              className={`flex items-center justify-between gap-1 border-b border-black ${st.header}`}
            >
              <span className={`font-bold border border-black rounded-[2px] ${st.badge} shrink-0`}>
                {copy.kindLabel[data.kind]}
              </span>
              <span dir="ltr" className="font-mono font-bold truncate">
                {data.orderNumber}
              </span>
              {shortDate && (
                <span dir="ltr" className="font-mono tabular-nums shrink-0">
                  {shortDate}
                </span>
              )}
            </div>

            <div className={`flex items-center justify-between flex-1 min-w-0 ${st.gap}`}>
              <div className="flex-1 min-w-0 flex flex-col justify-between gap-0.5">
                <div className={`font-bold text-black truncate ${st.name}`}>
                  {data.customerName}
                </div>
                {cleanPhone && (
                  <div className={st.phone}>
                    <span dir="ltr" className="font-mono font-semibold text-black inline-block">
                      {cleanPhone}
                    </span>
                  </div>
                )}
                {cleanDevice && (
                  <div className={`text-black font-medium truncate ${st.meta}`}>{cleanDevice}</div>
                )}
                {cleanIssue && <div className={`text-black ${st.meta}`}>{cleanIssue}</div>}
                <div className={`font-bold text-black pt-0.5 ${st.price}`}>
                  {copy.priceLabel}:{' '}
                  <span dir="ltr" className="font-mono tabular-nums inline-block">
                    {data.currency}
                    {data.price.toFixed(2)}
                  </span>
                </div>
              </div>

              {data.qrValue && (
                <div className="shrink-0 leading-none">
                  <QrCodeImage value={data.qrValue} size={st.qr} label={data.orderNumber} />
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-200 dark:border-slate-800 no-print">
          <button
            type="button"
            onClick={onClose}
            className="px-3.5 py-2 rounded-lg text-xs border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200"
          >
            {copy.closeBtn}
          </button>
          <button
            type="button"
            onClick={handlePrint}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-medium bg-blue-700 text-white hover:bg-blue-800"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>{copy.printBtn}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
