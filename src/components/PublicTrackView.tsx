import React, { useCallback, useEffect, useRef, useState } from 'react';
import { CheckCircle2, Clock, QrCode, RefreshCw, Search, ShieldCheck } from 'lucide-react';
import type { ERPState, LanguageCode } from '../types/erp';
import { TRANSLATIONS } from '../i18n/translations';
import {
  fetchPublicRepairTracking,
  subscribePublicRepairTracking,
  type PublicRepairTrackingView,
} from '../utils/offlineSync';
import {
  buildPublicTrackingUrl,
  isGenericDeviceLabel,
  isSoftwareTrackingRecord,
  toPublicTrackingStage,
  type PublicTrackingStage,
} from '../utils/trackingUrl';
import { QrCodeImage } from './QrAndBarcode';

const PUBLIC_STAGES: PublicTrackingStage[] = ['pending', 'completed'];

const EXTRA_COPY: Record<
  LanguageCode,
  {
    refresh: string;
    defaultDevice: string;
    defaultSoftware: string;
    kindRepair: string;
    kindSoftware: string;
    stages: Record<PublicTrackingStage, string>;
  }
> = {
  ckb: {
    refresh: 'نوێکردنەوە',
    defaultDevice: 'ئامێری مۆبایل',
    defaultSoftware: 'خزمەتگوزاری سۆفتوێر',
    kindRepair: 'چاککردنەوە',
    kindSoftware: 'سۆفتوێر',
    stages: {
      pending: 'چاوەڕوان',
      completed: 'تەواوبووە',
    },
  },
  en: {
    refresh: 'Refresh',
    defaultDevice: 'Mobile Device',
    defaultSoftware: 'Software Service',
    kindRepair: 'Repair',
    kindSoftware: 'Software',
    stages: {
      pending: 'Pending',
      completed: 'Completed',
    },
  },
  ar: {
    refresh: 'تحديث',
    defaultDevice: 'جهاز موبايل',
    defaultSoftware: 'خدمة سوفتوير',
    kindRepair: 'صيانة',
    kindSoftware: 'سوفتوير',
    stages: {
      pending: 'قيد الانتظار',
      completed: 'مكتمل',
    },
  },
};

export const PublicTrackView: React.FC<{
  state: ERPState;
  initialCode?: string;
  standalone?: boolean;
}> = ({ state, initialCode = '', standalone = false }) => {
  const lang = state.settings.language;
  const t = TRANSLATIONS[lang];
  const copy = EXTRA_COPY[lang];

  const [code, setCode] = useState(
    standalone
      ? initialCode
      : initialCode ||
          state.repairs[0]?.repairNumber ||
          state.softwareOrders[0]?.orderNumber ||
          '',
  );
  const [activeCode, setActiveCode] = useState(initialCode.trim());
  const [result, setResult] = useState<PublicRepairTrackingView | null>(null);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [searched, setSearched] = useState(false);

  const stateRef = useRef(state);
  stateRef.current = state;

  const runLookup = useCallback(
    async (lookupCode: string, forceServer = standalone, silent = false) => {
      const clean = lookupCode.trim();
      if (!clean) return;
      if (silent) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }
      setSearched(true);
      setActiveCode(clean);
      try {
        const searchStr = typeof window !== 'undefined' ? window.location.search : '';
        const data = await fetchPublicRepairTracking(clean, stateRef.current, searchStr, forceServer);
        setResult(data);
      } catch {
        if (!silent) setResult(null);
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [standalone],
  );

  useEffect(() => {
    if (initialCode.trim()) {
      void runLookup(initialCode, standalone);
    }
  }, [initialCode, standalone, runLookup]);

  // Live Firestore subscription so status changes appear immediately when staff updates them
  useEffect(() => {
    if (!activeCode) return;
    return subscribePublicRepairTracking(activeCode, (live) => {
      setResult(live);
      setLoading(false);
      setSearched(true);
    });
  }, [activeCode]);

  const isSoftware = result ? isSoftwareTrackingRecord(result) : false;
  const currentStage: PublicTrackingStage = result
    ? toPublicTrackingStage(result.status)
    : 'pending';
  const showGenericDevice = result
    ? isGenericDeviceLabel(result.deviceBrand, result.deviceModel)
    : false;
  const hasEta = Boolean(
    result && result.expectedDeliveryDate && result.expectedDeliveryDate.trim() !== 'TBD',
  );

  return (
    <div className="max-w-2xl mx-auto space-y-6 py-4">
      <div className="bg-paper dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
        <div className="flex items-center gap-2.5">
          <QrCode className="w-5 h-5 text-blue-700 dark:text-blue-400 shrink-0" />
          <div>
            <h1 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
              {t.nav.trackQr}
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {t.track.privacySubtitle}
            </p>
          </div>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            void runLookup(code, standalone);
          }}
          className="flex gap-2"
        >
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute start-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              dir={code ? 'ltr' : 'auto'}
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder={t.track.inputPlaceholder}
              aria-label={t.repairs.repairNumber}
              className={`w-full px-9 py-2.5 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 ${code ? 'font-mono' : ''}`}
            />
          </div>
          <button
            type="submit"
            className="px-4 py-2.5 rounded-lg text-xs font-medium bg-blue-700 text-white hover:bg-blue-800 whitespace-nowrap"
          >
            {t.track.trackButton}
          </button>
        </form>
      </div>

      {loading && (
        <div className="bg-paper dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 text-sm text-slate-500">
          {t.track.checking}
        </div>
      )}

      {!loading && searched && !result && (
        <div className="bg-paper dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 text-sm text-slate-500">
          {t.track.notFound}{' '}
          <span dir="ltr" className="font-mono font-semibold inline-block">
            {code}
          </span>
          .
        </div>
      )}

      {!loading && result && (
        <div className="bg-paper dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 dark:border-slate-800 pb-4">
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[11px] font-medium px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700">
                  {isSoftware ? copy.kindSoftware : copy.kindRepair}
                </span>
                <span
                  dir="ltr"
                  className="text-xs font-mono text-blue-700 dark:text-blue-400 font-semibold inline-block"
                >
                  {result.repairNumber}
                </span>
                <button
                  type="button"
                  onClick={() => void runLookup(result.repairNumber, true, true)}
                  disabled={refreshing}
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-medium border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-60"
                >
                  <RefreshCw className={`w-3 h-3 ${refreshing ? 'animate-spin' : ''}`} />
                  <span>{copy.refresh}</span>
                </button>
              </div>
              <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
                {showGenericDevice
                  ? isSoftware
                    ? copy.defaultSoftware
                    : copy.defaultDevice
                  : `${result.deviceBrand} ${result.deviceModel}`.trim()}
              </h2>
              {(result.branchName || hasEta) && (
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {result.branchName}
                  {result.branchName && hasEta ? ' · ' : ''}
                  {hasEta && (
                    <>
                      {t.track.expectedDelivery}:{' '}
                      <span dir="ltr" className="font-mono inline-block">
                        {result.expectedDeliveryDate}
                      </span>
                    </>
                  )}
                </p>
              )}
            </div>
            <QrCodeImage
              value={buildPublicTrackingUrl({
                repairNumber: result.repairNumber,
                deviceBrand: result.deviceBrand,
                deviceModel: result.deviceModel,
                status: currentStage === 'completed' ? 'Completed' : 'Pending',
                expectedDeliveryDate: result.expectedDeliveryDate,
                branchName: result.branchName,
                orderType: isSoftware ? 'software' : 'repair',
                configuredUrl: state.settings.publicTrackingUrl,
                currentOrigin: typeof window !== 'undefined' ? window.location.origin : '',
              })}
              size={96}
            />
          </div>

          <div className="space-y-2.5" data-testid="tracking-stages">
            {PUBLIC_STAGES.map((stage) => {
              const active = stage === currentStage;
              const isCompleted = currentStage === 'completed';
              const isDoneRow = stage === 'completed';
              const toneClass =
                active && isDoneRow
                  ? 'border-emerald-600 dark:border-emerald-500 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-900 dark:text-emerald-200 font-semibold'
                  : active
                    ? 'border-amber-500 dark:border-amber-500/80 bg-amber-50 dark:bg-amber-950/30 text-amber-900 dark:text-amber-200 font-semibold'
                    : isCompleted
                      ? 'border-emerald-200 dark:border-emerald-900 bg-emerald-50/50 dark:bg-emerald-950/20 text-emerald-800 dark:text-emerald-300'
                      : 'border-slate-200/80 dark:border-slate-800 text-slate-400 dark:text-slate-500';
              return (
                <div
                  key={stage}
                  data-stage={stage}
                  data-active={active ? 'true' : 'false'}
                  className={`flex items-center justify-between px-4 py-3 rounded-lg border text-sm ${toneClass}`}
                >
                  <span className="inline-flex items-center gap-2.5">
                    {isDoneRow || isCompleted ? (
                      <CheckCircle2
                        className={`w-4 h-4 shrink-0 ${
                          isCompleted
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : 'text-slate-400 dark:text-slate-500'
                        }`}
                      />
                    ) : (
                      <Clock className="w-4 h-4 shrink-0 text-amber-600 dark:text-amber-400" />
                    )}
                    <span>{copy.stages[stage]}</span>
                  </span>
                  {active && <span className="text-xs">{t.track.currentStage}</span>}
                </div>
              );
            })}
          </div>

          <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 pt-2">
            <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{t.track.privacyFooter}</span>
          </div>
        </div>
      )}
    </div>
  );
};
