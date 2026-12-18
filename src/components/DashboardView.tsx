import React from 'react';
import {
  ArrowDownRight,
  ArrowUpRight,
  Banknote,
  Boxes,
  CheckCircle2,
  Cpu,
  TrendingUp,
  Users,
  Wrench,
} from 'lucide-react';
import type { ERPState, RolePermissions } from '../types/erp';
import type { FinancialSnapshot } from '../utils/accounting';
import { TRANSLATIONS } from '../i18n/translations';

interface DashboardViewProps {
  state: ERPState;
  snapshot: FinancialSnapshot;
  permissions: RolePermissions;
  onNavigate: (tab: string) => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  state,
  snapshot,
  permissions,
  onNavigate,
}) => {
  const t = TRANSLATIONS[state.settings.language];
  const cur = state.settings.currency;
  const fmt = (n: number) =>
    `${cur}${n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

  const maxMonthly = Math.max(
    1,
    ...snapshot.monthlySeries.map((m) => Math.max(m.revenue, m.expenses, Math.abs(m.profit))),
  );
  const maxDaily = Math.max(1, ...snapshot.dailySalesStats.map((d) => d.revenue));

  const departmentRows = [
    {
      name: t.dashboard.repairProfit,
      revenue: snapshot.repairRevenue,
      costs: snapshot.repairPartsCost + snapshot.repairExpenses + snapshot.repairCommissions,
      profit: snapshot.repairProfit,
      target: 'repairs',
    },
    {
      name: t.dashboard.softwareProfit,
      revenue: snapshot.softwareRevenue,
      costs: snapshot.softwareCost + snapshot.softwareExpenses + snapshot.softwareCommissions,
      profit: snapshot.softwareProfit,
      target: 'software',
    },
    {
      name: t.dashboard.accessoriesProfit,
      revenue: snapshot.accessoriesRevenue,
      costs: snapshot.accessoriesCostOfGoods + snapshot.accessoriesExpenses,
      profit: snapshot.accessoriesProfit,
      target: 'pos',
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold text-slate-900 dark:text-slate-100">
            {t.dashboard.title}
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            {state.activeBranchId === 'ALL'
              ? t.common.allBranches
              : state.branches.find((b) => b.id === state.activeBranchId)?.name}{' '}
            · {new Date().toISOString().slice(0, 10)}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => onNavigate('repairs')}
            className="px-3.5 py-2 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-700 bg-paper dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
          >
            {t.repairs.newOrder}
          </button>
          <button
            type="button"
            onClick={() => onNavigate('pos')}
            className="px-3.5 py-2 rounded-lg text-xs font-medium bg-blue-700 text-white hover:bg-blue-800 transition-colors whitespace-nowrap shrink-0"
          >
            {t.nav.pos}
          </button>
        </div>
      </div>

      {/* Primary KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-paper dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>{t.dashboard.todayRevenue}</span>
            <TrendingUp className="w-4 h-4 text-blue-600" />
          </div>
          <p dir="ltr" className="mt-2 text-2xl font-semibold font-mono tabular-nums text-slate-900 dark:text-slate-100 text-start">
            {permissions.viewSales ? fmt(snapshot.todayRevenue) : '•••'}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {t.dashboard.monthlyRevenue}:{' '}
            <span dir="ltr" className="font-mono tabular-nums inline-block">
              {permissions.viewSales ? fmt(snapshot.monthlyRevenue) : '•••'}
            </span>
          </p>
        </div>

        <div className="bg-paper dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>{t.dashboard.totalNetProfit}</span>
            <ArrowUpRight className="w-4 h-4 text-emerald-600" />
          </div>
          <p
            dir="ltr"
            className={`mt-2 text-2xl font-semibold font-mono tabular-nums text-start ${
              snapshot.totalNetProfit >= 0
                ? 'text-emerald-600 dark:text-emerald-400'
                : 'text-rose-600 dark:text-rose-400'
            }`}
          >
            {permissions.viewProfits ? fmt(snapshot.totalNetProfit) : '•••'}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {t.dashboard.annualRevenue}:{' '}
            <span dir="ltr" className="font-mono tabular-nums inline-block">
              {permissions.viewSales ? fmt(snapshot.annualRevenue) : '•••'}
            </span>
          </p>
        </div>

        <div className="bg-paper dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>{t.dashboard.cashBalance}</span>
            <Banknote className="w-4 h-4 text-blue-600" />
          </div>
          <p dir="ltr" className="mt-2 text-2xl font-semibold font-mono tabular-nums text-slate-900 dark:text-slate-100 text-start">
            {permissions.viewProfits ? fmt(snapshot.totalCashBalance) : '•••'}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {t.dashboard.totalExpenses}:{' '}
            <span dir="ltr" className="font-mono tabular-nums inline-block">
              {permissions.viewExpenses ? fmt(snapshot.totalBusinessExpenses) : '•••'}
            </span>
          </p>
        </div>

        <div className="bg-paper dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>{t.dashboard.inventoryValue}</span>
            <Boxes className="w-4 h-4 text-amber-600" />
          </div>
          <p dir="ltr" className="mt-2 text-2xl font-semibold font-mono tabular-nums text-slate-900 dark:text-slate-100 text-start">
            {permissions.viewInventory ? fmt(snapshot.inventoryValue) : '•••'}
          </p>
          <p className="mt-1 text-xs text-amber-600 dark:text-amber-400">
            {t.dashboard.lowStock}:{' '}
            <span dir="ltr" className="font-mono tabular-nums inline-block">
              {snapshot.lowStockCount}
            </span>
          </p>
        </div>
      </div>

      {/* Operational Counters & Debt Strip */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
        <button
          type="button"
          onClick={() => onNavigate('customers')}
          className="text-start bg-paper dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-3.5 hover:border-blue-400 transition-colors"
        >
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>{t.dashboard.customerDebts}</span>
            <Users className="w-3.5 h-3.5" />
          </div>
          <p className="mt-1.5 text-lg font-semibold font-mono tabular-nums text-rose-600 dark:text-rose-400">
            {permissions.viewCustomerDebts ? fmt(snapshot.customerOutstandingDebts) : '•••'}
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('customers')}
          className="text-start bg-paper dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-3.5 hover:border-blue-400 transition-colors"
        >
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>{t.dashboard.supplierDebts}</span>
            <ArrowDownRight className="w-3.5 h-3.5" />
          </div>
          <p className="mt-1.5 text-lg font-semibold font-mono tabular-nums text-amber-600 dark:text-amber-400">
            {permissions.viewExpenses ? fmt(snapshot.supplierOutstandingDebts) : '•••'}
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('repairs')}
          className="text-start bg-paper dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-3.5 hover:border-blue-400 transition-colors"
        >
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>{t.dashboard.activeRepairs}</span>
            <Wrench className="w-3.5 h-3.5" />
          </div>
          <p className="mt-1.5 text-lg font-semibold font-mono tabular-nums text-slate-900 dark:text-slate-100">
            {snapshot.activeRepairCount}
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('repairs')}
          className="text-start bg-paper dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-3.5 hover:border-blue-400 transition-colors"
        >
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>{t.dashboard.completedRepairs}</span>
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
          </div>
          <p className="mt-1.5 text-lg font-semibold font-mono tabular-nums text-emerald-600 dark:text-emerald-400">
            {snapshot.completedRepairCount}
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('software')}
          className="text-start bg-paper dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-3.5 hover:border-blue-400 transition-colors col-span-2 md:col-span-1"
        >
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>{t.dashboard.pendingSoftware}</span>
            <Cpu className="w-3.5 h-3.5" />
          </div>
          <p className="mt-1.5 text-lg font-semibold font-mono tabular-nums text-slate-900 dark:text-slate-100">
            {snapshot.pendingSoftwareCount}
          </p>
        </button>
      </div>

      {/* Department Profits + Monthly Financial Chart */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="bg-paper dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              {t.dashboard.departmentBreakdown}
            </h2>
          </div>

          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {departmentRows.map((row) => (
              <div key={row.name} className="py-3 flex items-center justify-between gap-3">
                <div>
                  <button
                    type="button"
                    onClick={() => onNavigate(row.target)}
                    className="text-sm font-medium text-slate-900 dark:text-slate-100 hover:text-blue-700 dark:hover:text-blue-400 text-start"
                  >
                    {row.name}
                  </button>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {t.dashboard.revShort}{' '}
                    <span dir="ltr" className="font-mono tabular-nums inline-block">
                      {permissions.viewSales ? fmt(row.revenue) : '•••'}
                    </span>{' '}
                    · {t.dashboard.costShort}{' '}
                    <span dir="ltr" className="font-mono tabular-nums inline-block">
                      {permissions.viewExpenses ? fmt(row.costs) : '•••'}
                    </span>
                  </p>
                </div>
                <span
                  dir="ltr"
                  className={`text-sm font-semibold font-mono tabular-nums shrink-0 ${
                    row.profit >= 0
                      ? 'text-emerald-600 dark:text-emerald-400'
                      : 'text-rose-600 dark:text-rose-400'
                  }`}
                >
                  {permissions.viewProfits ? fmt(row.profit) : '•••'}
                </span>
              </div>
            ))}
          </div>

          <div className="pt-2 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2 text-xs">
            <span className="text-slate-500 dark:text-slate-400">
              {t.dashboard.cashVsAccrual}
            </span>
            <span dir="ltr" className="font-mono tabular-nums font-medium text-slate-900 dark:text-slate-100 shrink-0">
              {permissions.viewProfits
                ? `${fmt(snapshot.collectedCash)} / ${fmt(snapshot.totalRevenue)}`
                : '•••'}
            </span>
          </div>
        </div>

        {/* Monthly Chart & 7-day Daily Chart */}
        <div className="lg:col-span-2 bg-paper dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              {t.dashboard.monthlyChart}
            </h2>
            <div className="flex items-center gap-4 text-xs text-slate-500 dark:text-slate-400">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-xs bg-blue-600" />
                {t.dashboard.revenueLabel}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-xs bg-emerald-600" />
                {t.common.profit}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-xs bg-amber-500" />
                {t.dashboard.costsLabel}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-6 gap-3 items-end h-44 pt-4">
            {snapshot.monthlySeries.map((m) => {
              const revH = Math.max(4, Math.round((m.revenue / maxMonthly) * 120));
              const expH = Math.max(4, Math.round((m.expenses / maxMonthly) * 120));
              const profH = Math.max(4, Math.round((Math.max(0, m.profit) / maxMonthly) * 120));
              return (
                <div key={m.month} className="flex flex-col items-center gap-2">
                  <div className="flex items-end gap-1 h-32">
                    <div
                      style={{ height: `${revH}px` }}
                      title={`Revenue: ${fmt(m.revenue)}`}
                      className="w-3 sm:w-4 rounded-t bg-blue-600 transition-all"
                    />
                    <div
                      style={{ height: `${profH}px` }}
                      title={`Profit: ${fmt(m.profit)}`}
                      className="w-3 sm:w-4 rounded-t bg-emerald-600 transition-all"
                    />
                    <div
                      style={{ height: `${expH}px` }}
                      title={`Costs: ${fmt(m.expenses)}`}
                      className="w-3 sm:w-4 rounded-t bg-amber-500 transition-all"
                    />
                  </div>
                  <span className="text-[11px] font-mono tabular-nums text-slate-500 dark:text-slate-400">
                    {m.month.slice(2)}
                  </span>
                </div>
              );
            })}
          </div>

          <div className="pt-3 border-t border-slate-100 dark:border-slate-800">
            <h3 className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-3">
              {t.dashboard.dailyStats}
            </h3>
            <div className="grid grid-cols-7 gap-2">
              {snapshot.dailySalesStats.map((d) => (
                <div
                  key={d.date}
                  className="rounded-lg border border-slate-100 dark:border-slate-800 p-2 text-center"
                >
                  <div className="text-[10px] font-mono text-slate-500 dark:text-slate-400">
                    {d.date.slice(5)}
                  </div>
                  <div className="mt-1 h-1.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                    <div
                      className="h-full bg-blue-600"
                      style={{ width: `${Math.min(100, Math.round((d.revenue / maxDaily) * 100))}%` }}
                    />
                  </div>
                  <div className="mt-1 text-xs font-mono tabular-nums font-medium text-slate-900 dark:text-slate-100">
                    {permissions.viewSales ? fmt(d.revenue) : '•••'}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Recent Transactions */}
      <div className="bg-paper dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            {t.dashboard.recentTransactions}
          </h2>
          <button
            type="button"
            onClick={() => onNavigate('reports')}
            className="text-xs font-medium text-blue-700 dark:text-blue-400 hover:underline"
          >
            {t.nav.reports}
          </button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
                <th className="text-start py-2.5 px-4 font-medium">{t.common.date}</th>
                <th className="text-start py-2.5 px-4 font-medium">{t.dashboard.department}</th>
                <th className="text-start py-2.5 px-4 font-medium">{t.dashboard.reference}</th>
                <th className="text-end py-2.5 px-4 font-medium">{t.common.amount}</th>
                <th className="text-end py-2.5 px-4 font-medium">{t.dashboard.cashCollected}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {snapshot.recentTransactions.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-6 text-center text-slate-500 text-xs">
                    {t.common.noData}
                  </td>
                </tr>
              ) : (
                snapshot.recentTransactions.map((tx) => (
                  <tr key={tx.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/50">
                    <td dir="ltr" className="py-2.5 px-4 font-mono tabular-nums text-xs text-slate-500 dark:text-slate-400 whitespace-nowrap text-start">
                      {tx.date.slice(0, 10)}
                    </td>
                    <td className="py-2.5 px-4 text-xs font-medium text-slate-700 dark:text-slate-300">
                      {tx.department}
                    </td>
                    <td className="py-2.5 px-4 text-slate-900 dark:text-slate-100">{tx.title}</td>
                    <td
                      dir="ltr"
                      className={`py-2.5 px-4 text-end font-mono tabular-nums font-medium ${
                        tx.amount >= 0
                          ? 'text-slate-900 dark:text-slate-100'
                          : 'text-rose-600 dark:text-rose-400'
                      }`}
                    >
                      {permissions.viewSales ? fmt(tx.amount) : '•••'}
                    </td>
                    <td dir="ltr" className="py-2.5 px-4 text-end font-mono tabular-nums text-xs text-slate-600 dark:text-slate-300">
                      {permissions.viewProfits ? fmt(tx.cashCollected) : '•••'}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
