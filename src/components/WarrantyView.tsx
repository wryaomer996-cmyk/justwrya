import React, { useMemo, useState } from 'react';
import { Plus, Printer, Search, ShieldCheck } from 'lucide-react';
import type { ERPState, WarrantyRecord } from '../types/erp';
import { TRANSLATIONS } from '../i18n/translations';
import { QrCodeImage } from './QrAndBarcode';

interface WarrantyViewProps {
  state: ERPState;
  onCreateWarranty: (payload: {
    imei: string;
    customerName: string;
    customerId?: string;
    deviceOrItem: string;
    branchId: string;
    durationDays: number;
    conditions: string;
  }) => void;
  onUpdateWarrantyStatus: (warrantyId: string, status: WarrantyRecord['status']) => void;
}

export const WarrantyView: React.FC<WarrantyViewProps> = ({
  state,
  onCreateWarranty,
  onUpdateWarrantyStatus,
}) => {
  const t = TRANSLATIONS[state.settings.language];
  const [search, setSearch] = useState('');
  const [showCreate, setShowCreate] = useState(false);
  const [activeReceipt, setActiveReceipt] = useState<WarrantyRecord | null>(null);

  const [imei, setImei] = useState('');
  const [customerName, setCustomerName] = useState('');
  const [deviceOrItem, setDeviceOrItem] = useState('');
  const [durationDays, setDurationDays] = useState(String(state.settings.defaultWarrantyDays));
  const [conditions, setConditions] = useState(state.settings.warrantyConditions);
  const [formError, setFormError] = useState('');

  const records = useMemo(() => {
    const q = search.trim().toLowerCase();
    return state.warranties.filter((w) => {
      if (state.activeBranchId !== 'ALL' && w.branchId !== state.activeBranchId) return false;
      if (!q) return true;
      return (
        w.imei.toLowerCase().includes(q) ||
        w.receiptNumber.toLowerCase().includes(q) ||
        w.customerName.toLowerCase().includes(q) ||
        w.deviceOrItem.toLowerCase().includes(q)
      );
    });
  }, [state.warranties, state.activeBranchId, search]);

  const expiringSoonCount = records.filter((w) => {
    const diffDays =
      (new Date(w.expirationDate).getTime() - Date.now()) / (1000 * 60 * 60 * 24);
    return w.status === 'Active' && diffDays >= 0 && diffDays <= 14;
  }).length;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    if (imei.trim().length < 4) {
      setFormError('IMEI / Serial must be at least 4 characters.');
      return;
    }
    if (!customerName.trim() || !deviceOrItem.trim()) return;
    onCreateWarranty({
      imei: imei.trim(),
      customerName: customerName.trim(),
      deviceOrItem: deviceOrItem.trim(),
      branchId: state.activeBranchId === 'ALL' ? state.branches[0]?.id || '' : state.activeBranchId,
      durationDays: Math.max(1, Number(durationDays) || 90),
      conditions: conditions.trim(),
    });
    setShowCreate(false);
    setImei('');
    setCustomerName('');
    setDeviceOrItem('');
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <ShieldCheck className="w-5 h-5 text-blue-700 dark:text-blue-400" />
          <div>
            <h1 className="text-xl font-semibold text-slate-900 dark:text-slate-100">
              {t.nav.warranty}
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Active Certificates: {records.filter((r) => r.status === 'Active').length} ·
              Expiring within 14 days: {expiringSoonCount}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => {
            setDurationDays(String(state.settings.defaultWarrantyDays));
            setConditions(state.settings.warrantyConditions);
            setFormError('');
            setShowCreate(true);
          }}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-medium bg-blue-700 text-white hover:bg-blue-800 whitespace-nowrap"
        >
          <Plus className="w-4 h-4" />
          <span>Register IMEI / Warranty</span>
        </button>
      </div>

      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-3">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute start-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by IMEI, receipt #, or customer name..."
            aria-label="Search warranty records"
            className="w-full ps-9 pe-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
          />
        </div>
      </div>

      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500">
                <th className="text-start py-3 px-4 font-medium">Receipt #</th>
                <th className="text-start py-3 px-4 font-medium">IMEI / Serial</th>
                <th className="text-start py-3 px-4 font-medium">{t.common.customer}</th>
                <th className="text-start py-3 px-4 font-medium">Coverage</th>
                <th className="text-start py-3 px-4 font-medium">Expires</th>
                <th className="text-start py-3 px-4 font-medium">{t.common.status}</th>
                <th className="text-end py-3 px-4 font-medium">Receipt</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {records.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-sm text-slate-500">
                    {t.common.noData}
                  </td>
                </tr>
              ) : (
                records.map((w) => (
                <tr key={w.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                  <td className="py-3 px-4 font-mono text-xs font-semibold text-blue-700 dark:text-blue-400">
                    {w.receiptNumber}
                  </td>
                  <td className="py-3 px-4 font-mono text-xs">{w.imei}</td>
                  <td className="py-3 px-4">{w.customerName}</td>
                  <td className="py-3 px-4 text-xs">
                    <div className="font-medium text-slate-900 dark:text-slate-100">
                      {w.deviceOrItem}
                    </div>
                    <div className="text-slate-500">{w.durationDays} days</div>
                  </td>
                  <td className="py-3 px-4 font-mono text-xs">{w.expirationDate}</td>
                  <td className="py-3 px-4">
                    <select
                      aria-label={`Warranty status for ${w.receiptNumber}`}
                      value={w.status}
                      onChange={(e) =>
                        onUpdateWarrantyStatus(w.id, e.target.value as WarrantyRecord['status'])
                      }
                      className="text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-2 py-1"
                    >
                      <option value="Active">Active</option>
                      <option value="Claimed">Claimed</option>
                      <option value="Expired">Expired</option>
                      <option value="Void">Void</option>
                    </select>
                  </td>
                  <td className="py-3 px-4 text-end">
                    <button
                      type="button"
                      onClick={() => setActiveReceipt(w)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs border border-slate-200 dark:border-slate-700"
                    >
                      <Printer className="w-3.5 h-3.5" />
                      <span>Certificate</span>
                    </button>
                  </td>
                </tr>
              ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {showCreate && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 overflow-y-auto">
          <div className="w-full max-w-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
            <h2 className="text-base font-semibold">Register IMEI & Warranty</h2>
            {formError && (
              <div className="p-2.5 rounded-lg bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-xs text-rose-700 dark:text-rose-300">
                {formError}
              </div>
            )}
            <form onSubmit={handleSubmit} className="space-y-3">
              <input
                type="text"
                required
                value={imei}
                onChange={(e) => setImei(e.target.value)}
                placeholder="IMEI / Serial Number *"
                className="w-full px-3 py-2 text-sm font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
              <input
                type="text"
                required
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="Customer Name *"
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
              <input
                type="text"
                required
                value={deviceOrItem}
                onChange={(e) => setDeviceOrItem(e.target.value)}
                placeholder="Device / Product *"
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
              <input
                type="number"
                min={1}
                value={durationDays}
                onChange={(e) => setDurationDays(e.target.value)}
                placeholder="Duration (Days)"
                className="w-full px-3 py-2 text-sm font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
              <textarea
                rows={2}
                value={conditions}
                onChange={(e) => setConditions(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowCreate(false)}
                  className="px-4 py-2 rounded-lg text-xs border border-slate-200 dark:border-slate-700"
                >
                  {t.common.cancel}
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg text-xs font-medium bg-blue-700 text-white"
                >
                  {t.common.save}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {activeReceipt && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md bg-white text-slate-900 rounded-xl p-6 space-y-4 border border-slate-200">
            <div className="flex items-start justify-between border-b border-slate-200 pb-3">
              <div>
                <h2 className="text-base font-bold">Digital Warranty Certificate</h2>
                <p className="text-xs text-slate-500">{state.settings.storeName}</p>
                <p className="text-xs font-mono text-blue-700">{activeReceipt.receiptNumber}</p>
              </div>
              <QrCodeImage value={activeReceipt.imei} size={76} />
            </div>
            <div className="space-y-1.5 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-500">Customer</span>
                <span className="font-medium">{activeReceipt.customerName}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Device / Item</span>
                <span>{activeReceipt.deviceOrItem}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">IMEI</span>
                <span className="font-mono">{activeReceipt.imei}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Valid</span>
                <span className="font-mono">
                  {activeReceipt.startDate} → {activeReceipt.expirationDate}
                </span>
              </div>
            </div>
            <p className="text-[11px] text-slate-500 border-t border-slate-200 pt-3">
              {activeReceipt.conditions}
            </p>
            <div className="flex justify-end gap-2 no-print">
              <button
                type="button"
                onClick={() => window.print()}
                className="px-3 py-1.5 rounded-lg text-xs font-medium bg-blue-700 text-white"
              >
                {t.common.print}
              </button>
              <button
                type="button"
                onClick={() => setActiveReceipt(null)}
                className="px-3 py-1.5 rounded-lg text-xs border border-slate-200"
              >
                {t.common.close}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
