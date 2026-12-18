import React, { useEffect, useState } from 'react';
import { Cloud, Download, RefreshCw, Settings, Trash2, Upload } from 'lucide-react';
import type { ERPState, LanguageCode, StoreSettings, ThemeMode } from '../types/erp';
import { TRANSLATIONS } from '../i18n/translations';

interface SettingsViewProps {
  state: ERPState;
  isOnline: boolean;
  authEmail?: string | null;
  onUpdateSettings: (partial: Partial<StoreSettings>) => void;
  onSyncNow: () => Promise<void>;
  onRestoreBackup: (jsonText: string) => { ok: boolean; error?: string };
  onResetAllData: () => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  state,
  isOnline,
  authEmail,
  onUpdateSettings,
  onSyncNow,
  onRestoreBackup,
  onResetAllData,
}) => {
  const t = TRANSLATIONS[state.settings.language];
  const [form, setForm] = useState<StoreSettings>(state.settings);
  const [statusMsg, setStatusMsg] = useState('');
  const [syncing, setSyncing] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);

  useEffect(() => {
    setForm(state.settings);
  }, [state.settings]);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateSettings(form);
    setStatusMsg('Settings saved locally and queued for cloud sync.');
  };

  const handleBackupDownload = () => {
    const payload = JSON.stringify(state, null, 2);
    const blob = new Blob([payload], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `kurdmobile-erp-backup-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    onUpdateSettings({ lastBackupAt: new Date().toISOString() });
    setStatusMsg('Full encrypted-safe JSON backup exported.');
  };

  const handleRestoreFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        const res = onRestoreBackup(reader.result);
        setStatusMsg(res.ok ? 'Backup restored successfully.' : res.error || 'Restore failed.');
      }
    };
    reader.readAsText(file);
  };

  return (
    <div className="max-w-4xl space-y-6">
      <div className="flex items-center gap-2.5">
        <Settings className="w-5 h-5 text-blue-700 dark:text-blue-400" />
        <h1 className="text-xl font-semibold text-slate-900 dark:text-slate-100">
          {t.nav.settings}
        </h1>
      </div>

      {statusMsg && (
        <div className="p-3 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-xs text-emerald-700 dark:text-emerald-300">
          {statusMsg}
        </div>
      )}

      {/* Sync & Cloud Backup Card */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Cloud className="w-5 h-5 text-blue-700" />
            <div>
              <div className="text-sm font-semibold">
                Offline Persistence & Cloud Sync ({isOnline ? t.common.online : t.common.offline})
              </div>
              <div className="text-xs text-slate-500 font-mono">
                Pending Mutations: {state.pendingSyncQueue.length} · Last Synced:{' '}
                {state.lastSyncedAt ? state.lastSyncedAt.slice(0, 19).replace('T', ' ') : 'Local-first'}
              </div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                {authEmail ? (
                  <>
                    Account: <span dir="ltr" className="font-mono font-medium text-slate-700 dark:text-slate-300">{authEmail}</span>
                  </>
                ) : (
                  'Sign in with the same Google account on each device for live sync.'
                )}
              </div>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={syncing}
              onClick={async () => {
                setSyncing(true);
                try {
                  await onSyncNow();
                  setStatusMsg('Synchronization check finished.');
                } catch {
                  setStatusMsg('Synchronization could not complete. Changes remain saved locally.');
                } finally {
                  setSyncing(false);
                }
              }}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium bg-blue-700 text-white"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${syncing ? 'animate-spin' : ''}`} />
              <span>{t.common.syncNow}</span>
            </button>
            <button
              type="button"
              onClick={handleBackupDownload}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-700"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export Backup</span>
            </button>
            <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-700 cursor-pointer">
              <Upload className="w-3.5 h-3.5" />
              <span>Restore Backup</span>
              <input type="file" accept="application/json" onChange={handleRestoreFile} className="hidden" />
            </label>
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 hover:bg-rose-50 dark:hover:bg-rose-950/40"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>{t.common.resetAllData}</span>
            </button>
          </div>
        </div>

        {confirmReset && (
          <div className="p-3.5 rounded-lg bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs font-medium text-rose-800 dark:text-rose-200">
              {t.common.resetConfirmPrompt}
            </p>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="px-3 py-1.5 rounded-lg text-xs font-medium border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200"
              >
                {t.common.cancel}
              </button>
              <button
                type="button"
                onClick={() => {
                  onResetAllData();
                  setConfirmReset(false);
                  setStatusMsg(t.common.resetSuccess);
                }}
                className="px-3 py-1.5 rounded-lg text-xs font-medium bg-rose-600 text-white hover:bg-rose-700"
              >
                {t.common.confirmReset}
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Store, Currency, Warranty, Loyalty, Language & Theme */}
      <form
        onSubmit={handleSave}
        className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-5"
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
              Store Name
            </label>
            <input
              type="text"
              value={form.storeName}
              onChange={(e) => setForm({ ...form, storeName: e.target.value })}
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
              Phone
            </label>
            <input
              type="text"
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              className="w-full px-3 py-2 text-sm font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
              Store Address
            </label>
            <input
              type="text"
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
            />
          </div>
          <div className="sm:col-span-2">
            <label
              htmlFor="public-tracking-url"
              className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1"
            >
              {t.track.configuredUrlLabel}
            </label>
            <input
              id="public-tracking-url"
              type="url"
              dir="ltr"
              value={form.publicTrackingUrl || ''}
              onChange={(e) => setForm({ ...form, publicTrackingUrl: e.target.value })}
              placeholder={t.track.configuredUrlPlaceholder}
              className="w-full px-3 py-2 text-sm font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
            />
            <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
              {t.track.configuredUrlHint}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
              {t.common.currency}
            </label>
            <select
              value={form.currency}
              onChange={(e) => setForm({ ...form, currency: e.target.value })}
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
            >
              <option value="$">USD ($)</option>
              <option value="IQD ">IQD</option>
              <option value="€">EUR (€)</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
              Tax Rate (%)
            </label>
            <input
              type="number"
              step="0.5"
              min={0}
              max={100}
              value={form.taxRate}
              onChange={(e) => setForm({ ...form, taxRate: Number(e.target.value) || 0 })}
              className="w-full px-3 py-2 text-sm font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
              Language
            </label>
            <select
              value={form.language}
              onChange={(e) => setForm({ ...form, language: e.target.value as LanguageCode })}
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
            >
              <option value="ckb">کوردی سۆرانی (RTL)</option>
              <option value="en">English (LTR)</option>
              <option value="ar">العربية (RTL)</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
              Theme
            </label>
            <select
              value={form.theme}
              onChange={(e) => setForm({ ...form, theme: e.target.value as ThemeMode })}
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
            >
              <option value="light">{t.common.lightMode}</option>
              <option value="dark">{t.common.darkMode}</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2 border-t border-slate-200 dark:border-slate-800">
          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
              Default Warranty (Days)
            </label>
            <input
              type="number"
              min={0}
              value={form.defaultWarrantyDays}
              onChange={(e) =>
                setForm({ ...form, defaultWarrantyDays: Number(e.target.value) || 0 })
              }
              className="w-full px-3 py-2 text-sm font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
              Loyalty Spend per Point ({form.currency})
            </label>
            <input
              type="number"
              min={1}
              value={form.amountPerPointUnit}
              onChange={(e) =>
                setForm({ ...form, amountPerPointUnit: Number(e.target.value) || 10 })
              }
              className="w-full px-3 py-2 text-sm font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
              Redeem Value per Point ({form.currency})
            </label>
            <input
              type="number"
              step="0.1"
              min={0}
              value={form.pointRedeemValue}
              onChange={(e) =>
                setForm({ ...form, pointRedeemValue: Number(e.target.value) || 0.5 })
              }
              className="w-full px-3 py-2 text-sm font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
            />
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            className="px-5 py-2.5 rounded-lg text-xs font-medium bg-blue-700 text-white hover:bg-blue-800"
          >
            {t.common.save}
          </button>
        </div>
      </form>
    </div>
  );
};
