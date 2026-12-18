import React, { useMemo, useState } from 'react';
import { BarChart3, Download } from 'lucide-react';
import type { ERPState, RolePermissions } from '../types/erp';
import type { FinancialSnapshot } from '../utils/accounting';
import { TRANSLATIONS } from '../i18n/translations';
import { exportRowsToCsv } from '../utils/offlineSync';

type ReportTab = 'profit' | 'departments' | 'inventory' | 'debts' | 'employees' | 'expenses';

export const ReportsView: React.FC<{
  state: ERPState;
  snapshot: FinancialSnapshot;
  permissions: RolePermissions;
}> = ({ state, snapshot, permissions }) => {
  const t = TRANSLATIONS[state.settings.language];
  const cur = state.settings.currency;
  const [period, setPeriod] = useState<'daily' | 'weekly' | 'monthly' | 'annual'>('monthly');
  const [tab, setTab] = useState<ReportTab>('profit');

  const periodMultiplier = useMemo(() => {
    const now = new Date();
    const today = now.toISOString().slice(0, 10);
    const weekAgo = new Date(now.getTime() - 7 * 86400000).toISOString();
    const month = today.slice(0, 7);
    const year = today.slice(0, 4);

    const matchDate = (iso: string) => {
      if (period === 'daily') return iso.slice(0, 10) === today;
      if (period === 'weekly') return iso >= weekAgo;
      if (period === 'monthly') return iso.slice(0, 7) === month;
      return iso.slice(0, 4) === year;
    };

    const repRev = state.repairs
      .filter((r) => matchDate(r.createdAt))
      .reduce((s, r) => s + r.servicePrice, 0);
    const swRev = state.softwareOrders
      .filter((o) => matchDate(o.createdAt))
      .reduce((s, o) => s + o.sellingPrice, 0);
    const posRev = state.sales
      .filter((sa) => matchDate(sa.createdAt))
      .reduce((s, sa) => s + (sa.total - sa.returnedAmount), 0);
    const exp = state.expenses
      .filter((e) => matchDate(e.createdAt))
      .reduce((s, e) => s + e.amount, 0);
    return { repRev, swRev, posRev, exp, totalRev: repRev + swRev + posRev };
  }, [state, period]);

  const handleExport = () => {
    if (tab === 'inventory') {
      exportRowsToCsv(
        'inventory-report.csv',
        ['SKU', 'Barcode', 'Name', 'Category', 'Qty', 'PurchasePrice', 'SellingPrice', 'Valuation'],
        state.inventory.map((i) => [
          i.sku,
          i.barcode,
          i.name,
          i.category,
          i.quantity,
          i.purchasePrice,
          i.sellingPrice,
          i.quantity * i.purchasePrice,
        ]),
      );
      return;
    }
    if (tab === 'debts') {
      exportRowsToCsv(
        'debts-report.csv',
        ['Type', 'Name', 'Phone', 'OutstandingDebt'],
        [
          ...state.customers.map((c) => ['Customer', c.name, c.phone, c.outstandingDebt]),
          ...state.suppliers.map((s) => ['Supplier', s.name, s.phone, s.outstandingDebt]),
        ],
      );
      return;
    }
    if (tab === 'expenses') {
      exportRowsToCsv(
        `expenses-${period}-report.csv`,
        ['Date', 'Department', 'Category', 'Description', 'Amount'],
        state.expenses.map((ex) => [ex.date, ex.department, ex.category, ex.description, ex.amount]),
      );
      return;
    }
    exportRowsToCsv(
      `financial-${period}-report.csv`,
      ['Department', 'Revenue', 'NetProfit'],
      [
        ['Mobile Repair', snapshot.repairRevenue, snapshot.repairProfit],
        ['Software Services', snapshot.softwareRevenue, snapshot.softwareProfit],
        ['Accessories POS', snapshot.accessoriesRevenue, snapshot.accessoriesProfit],
        ['Shared Expenses', 0, -snapshot.sharedExpenses],
        ['TOTAL NET PROFIT', snapshot.totalRevenue, snapshot.totalNetProfit],
      ],
    );
  };

  if (!permissions.viewReports) {
    return (
      <div className="bg-paper dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-8 text-center text-sm text-slate-500">
        Your role does not have permission to view financial reports.
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <BarChart3 className="w-5 h-5 text-blue-700 dark:text-blue-400" />
          <h1 className="text-xl font-semibold text-slate-900 dark:text-slate-100">
            {t.nav.reports}
          </h1>
        </div>
        <div className="flex items-center gap-2 no-print">
          <button
            type="button"
            onClick={handleExport}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-700 bg-paper dark:bg-slate-900"
          >
            <Download className="w-3.5 h-3.5" />
            <span>{t.common.exportCsv}</span>
          </button>
        </div>
      </div>

      {/* Period & Report Category Switchers */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-paper dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-3 no-print">
        <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-800 p-1 rounded-lg">
          {(['daily', 'weekly', 'monthly', 'annual'] as const).map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => setPeriod(p)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md capitalize ${
                period === p
                  ? 'bg-paper dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                  : 'text-slate-500'
              }`}
            >
              {p}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-1 flex-wrap bg-slate-100 dark:bg-slate-800 p-1 rounded-lg">
          {(
            [
              ['profit', 'Net Profit'],
              ['departments', 'Departments & Branches'],
              ['inventory', 'Inventory'],
              ['debts', 'Customer & Supplier Debts'],
              ['employees', 'Employee Performance'],
              ['expenses', t.nav.cash],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`px-2.5 py-1.5 text-xs font-medium rounded-md whitespace-nowrap ${
                tab === id
                  ? 'bg-paper dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                  : 'text-slate-500'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Period Summary Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-paper dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4">
          <div className="text-xs text-slate-500 capitalize">{period} Revenue</div>
          <div className="mt-1 text-xl font-semibold font-mono tabular-nums">
            {cur}
            {periodMultiplier.totalRev.toFixed(2)}
          </div>
        </div>
        <div className="bg-paper dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4">
          <div className="text-xs text-slate-500">All-Time Total Net Profit</div>
          <div className="mt-1 text-xl font-semibold font-mono tabular-nums text-emerald-600">
            {cur}
            {snapshot.totalNetProfit.toFixed(2)}
          </div>
        </div>
        <div className="bg-paper dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4">
          <div className="text-xs text-slate-500">Collected Cash vs Revenue</div>
          <div className="mt-1 text-xl font-semibold font-mono tabular-nums">
            {cur}
            {snapshot.collectedCash.toFixed(2)}
          </div>
        </div>
        <div className="bg-paper dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4">
          <div className="text-xs text-slate-500 capitalize">{period} Operating Expenses</div>
          <div className="mt-1 text-xl font-semibold font-mono tabular-nums text-rose-600">
            {cur}
            {periodMultiplier.exp.toFixed(2)}
          </div>
        </div>
      </div>

      {/* Report Body */}
      <div className="bg-paper dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
        {tab === 'profit' && (
          <div className="p-5 space-y-3 text-sm font-mono tabular-nums">
            <h2 className="text-base font-sans font-semibold">Unified Accounting Profit Statement</h2>
            <div className="flex justify-between py-2 border-b border-slate-100 dark:border-slate-800">
              <span>Repair Net Profit (Rev {cur}{snapshot.repairRevenue.toFixed(2)} - Parts/Exp/Comm)</span>
              <span className="font-semibold">{cur}{snapshot.repairProfit.toFixed(2)}</span>
            </div>
            <div className="flex justify-between py-2 border-b border-slate-100 dark:border-slate-800">
              <span>Software Net Profit (Rev {cur}{snapshot.softwareRevenue.toFixed(2)} - Cost/Exp/Comm)</span>
              <span className="font-semibold">{cur}{snapshot.softwareProfit.toFixed(2)}</span>
            </div>
            <div className="flex justify-between py-2 border-b border-slate-100 dark:border-slate-800">
              <span>Accessories Net Profit (Rev {cur}{snapshot.accessoriesRevenue.toFixed(2)} - COGS/Exp)</span>
              <span className="font-semibold">{cur}{snapshot.accessoriesProfit.toFixed(2)}</span>
            </div>
            <div className="flex justify-between py-2 border-b border-slate-100 dark:border-slate-800 text-rose-600">
              <span>Less: Shared Business Expenses</span>
              <span>-{cur}{snapshot.sharedExpenses.toFixed(2)}</span>
            </div>
            <div className="flex justify-between py-2 text-base font-bold text-emerald-600">
              <span>FINAL NET PROFIT</span>
              <span>{cur}{snapshot.totalNetProfit.toFixed(2)}</span>
            </div>
          </div>
        )}

        {tab === 'departments' && (
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500">
                <th className="text-start py-3 px-4">Branch</th>
                <th className="text-end py-3 px-4">Revenue</th>
                <th className="text-end py-3 px-4">Costs & Expenses</th>
                <th className="text-end py-3 px-4">Net Profit</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {snapshot.branchComparison.map((b) => (
                <tr key={b.branchId}>
                  <td className="py-3 px-4 font-medium">{b.branchName}</td>
                  <td className="py-3 px-4 text-end font-mono">{cur}{b.revenue.toFixed(2)}</td>
                  <td className="py-3 px-4 text-end font-mono">{cur}{b.expenses.toFixed(2)}</td>
                  <td className="py-3 px-4 text-end font-mono font-semibold text-emerald-600">
                    {cur}{b.netProfit.toFixed(2)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}

        {tab === 'inventory' && (
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500">
                <th className="text-start py-3 px-4">Item</th>
                <th className="text-end py-3 px-4">Qty</th>
                <th className="text-end py-3 px-4">Unit Cost</th>
                <th className="text-end py-3 px-4">Valuation</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {state.inventory.map((i) => (
                <tr key={i.id}>
                  <td className="py-3 px-4">{i.name}</td>
                  <td className="py-3 px-4 text-end font-mono">{i.quantity}</td>
                  <td className="py-3 px-4 text-end font-mono">{cur}{i.purchasePrice.toFixed(2)}</td>
                  <td className="py-3 px-4 text-end font-mono font-semibold">
                    {cur}{(i.quantity * i.purchasePrice).toFixed(2)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}

        {tab === 'debts' && (
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500">
                <th className="text-start py-3 px-4">Entity Type</th>
                <th className="text-start py-3 px-4">Name</th>
                <th className="text-end py-3 px-4">Outstanding Debt</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {state.customers.map((c) => (
                <tr key={c.id}>
                  <td className="py-3 px-4 text-xs">Customer Receivable</td>
                  <td className="py-3 px-4">{c.name}</td>
                  <td className="py-3 px-4 text-end font-mono text-rose-600">
                    {cur}{c.outstandingDebt.toFixed(2)}
                  </td>
                </tr>
              ))}
              {state.suppliers.map((s) => (
                <tr key={s.id}>
                  <td className="py-3 px-4 text-xs">Supplier Payable</td>
                  <td className="py-3 px-4">{s.name}</td>
                  <td className="py-3 px-4 text-end font-mono text-amber-600">
                    {cur}{s.outstandingDebt.toFixed(2)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}

        {tab === 'employees' && (
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500">
                <th className="text-start py-3 px-4">Employee</th>
                <th className="text-start py-3 px-4">Role</th>
                <th className="text-end py-3 px-4">Jobs / Sales</th>
                <th className="text-end py-3 px-4">Earned Commissions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {state.employees.map((emp) => {
                const rep = state.repairs.filter((r) => r.technicianId === emp.id);
                const sw = state.softwareOrders.filter((o) => o.technicianId === emp.id);
                const pos = state.sales.filter((s) => s.employeeId === emp.id);
                const comm =
                  rep.reduce((s, r) => s + r.technicianCommission, 0) +
                  sw.reduce((s, o) => s + o.employeeCommission, 0);
                return (
                  <tr key={emp.id}>
                    <td className="py-3 px-4 font-medium">{emp.name}</td>
                    <td className="py-3 px-4 text-xs">{emp.role}</td>
                    <td className="py-3 px-4 text-end font-mono text-xs">
                      {rep.length} rep · {sw.length} sw · {pos.length} pos
                    </td>
                    <td className="py-3 px-4 text-end font-mono font-semibold text-emerald-600">
                      {cur}{comm.toFixed(2)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}

        {tab === 'expenses' && (() => {
          const lang = state.settings.language;
          const headers =
            lang === 'ckb'
              ? { dept: 'بەش', cat: 'جۆر', desc: 'وردەکاری' }
              : lang === 'ar'
                ? { dept: 'القسم', cat: 'الفئة', desc: 'التفاصيل' }
                : { dept: 'Department', cat: 'Category', desc: 'Description' };
          const deptLabel = (dept: string) => {
            if (lang === 'ckb') {
              return dept === 'Shared'
                ? 'گشتی'
                : dept === 'Repair'
                  ? 'چاککردنەوە'
                  : dept === 'Software'
                    ? 'سۆفتوێر'
                    : dept === 'Accessories'
                      ? 'ئێکسسوارات'
                      : dept;
            }
            if (lang === 'ar') {
              return dept === 'Shared'
                ? 'عام'
                : dept === 'Repair'
                  ? 'الصيانة'
                  : dept === 'Software'
                    ? 'السوفتوير'
                    : dept === 'Accessories'
                      ? 'الإكسسوارات'
                      : dept;
            }
            return dept;
          };
          return (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500">
                    <th className="text-start py-3 px-4 whitespace-nowrap">{t.common.date}</th>
                    <th className="text-start py-3 px-4 whitespace-nowrap">{headers.dept}</th>
                    <th className="text-start py-3 px-4 whitespace-nowrap">{headers.cat}</th>
                    <th className="text-start py-3 px-4">{headers.desc}</th>
                    <th className="text-end py-3 px-4 whitespace-nowrap">{t.common.amount}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {state.expenses.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="py-8 text-center text-sm text-slate-500">
                        {t.common.noData}
                      </td>
                    </tr>
                  ) : (
                    state.expenses.map((ex) => (
                      <tr key={ex.id}>
                        <td className="py-3 px-4 font-mono text-xs whitespace-nowrap">
                          <span dir="ltr" className="inline-block">
                            {(ex.date || ex.createdAt || '').slice(0, 10)}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-xs whitespace-nowrap">{deptLabel(ex.department)}</td>
                        <td className="py-3 px-4 text-xs font-medium whitespace-nowrap">{ex.category}</td>
                        <td className="py-3 px-4 text-xs text-slate-600 dark:text-slate-300">{ex.description}</td>
                        <td className="py-3 px-4 text-end font-mono tabular-nums text-rose-600 dark:text-rose-400 whitespace-nowrap">
                          <span dir="ltr" className="inline-block">
                            -{cur}{ex.amount.toFixed(2)}
                          </span>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          );
        })()}
      </div>
    </div>
  );
};
