import React from 'react';
import {
  formatSignedCurrency,
  roundMoney,
  type RepairProfitPeriod,
  type RepairProfitSummary,
} from '../utils/accounting';

export interface RepairProfitSummaryLabels {
  title: string;
  formula: string;
  periodToday: string;
  periodMonth: string;
  periodAll: string;
  totalRevenue: string;
  totalCosts: string;
  unpaidRemaining: string;
  netProfit: string;
  netLoss: string;
  loss: string;
  ordersUnit: string;
  collected: string;
  allCollected: string;
  parts: string;
  expenses: string;
  deptExpenses: string;
  commission: string;
  margin: string;
  costTip: string;
  revenue: string;
  noRepairOrders: string;
}

interface RepairProfitSummaryCardProps {
  summary: RepairProfitSummary;
  currency: string;
  period: RepairProfitPeriod;
  onPeriodChange: (period: RepairProfitPeriod) => void;
  labels: RepairProfitSummaryLabels;
}

export const RepairProfitSummaryCard: React.FC<RepairProfitSummaryCardProps> = ({
  summary,
  currency,
  period,
  onPeriodChange,
  labels,
}) => {
  const isLoss = summary.netProfit < 0;
  const totalExpenses = roundMoney(summary.directExpenses + summary.deptExpenses);
  const totalScale = Math.max(summary.revenue, summary.totalCosts, 0);
  const hasActivity = totalScale > 0 || summary.count > 0;

  // Build crisp horizontal SVG bar segments without inline CSS styles
  const segments: { key: string; width: number; className: string; label: string; amount: number }[] = [];
  if (totalScale > 0) {
    if (!isLoss) {
      if (summary.partsCost > 0) {
        segments.push({
          key: 'parts',
          width: (summary.partsCost / totalScale) * 100,
          className: 'fill-slate-500 dark:fill-slate-400',
          label: labels.parts,
          amount: summary.partsCost,
        });
      }
      if (totalExpenses > 0) {
        segments.push({
          key: 'expenses',
          width: (totalExpenses / totalScale) * 100,
          className: 'fill-amber-500 dark:fill-amber-400',
          label: labels.expenses,
          amount: totalExpenses,
        });
      }
      if (summary.commissions > 0) {
        segments.push({
          key: 'commissions',
          width: (summary.commissions / totalScale) * 100,
          className: 'fill-blue-600 dark:fill-blue-400',
          label: labels.commission,
          amount: summary.commissions,
        });
      }
      const usedWidth = segments.reduce((acc, s) => acc + s.width, 0);
      const profitWidth = Math.max(0, 100 - usedWidth);
      if (summary.netProfit > 0 || profitWidth > 0.1) {
        segments.push({
          key: 'profit',
          width: profitWidth,
          className: 'fill-emerald-600 dark:fill-emerald-400',
          label: labels.netProfit,
          amount: summary.netProfit,
        });
      }
    } else {
      const revenueWidth = (summary.revenue / totalScale) * 100;
      const lossWidth = Math.max(0, 100 - revenueWidth);
      if (summary.revenue > 0) {
        segments.push({
          key: 'revenue',
          width: revenueWidth,
          className: 'fill-slate-400 dark:fill-slate-500',
          label: labels.revenue,
          amount: summary.revenue,
        });
      }
      if (lossWidth > 0) {
        segments.push({
          key: 'loss',
          width: lossWidth,
          className: 'fill-rose-600 dark:fill-rose-400',
          label: labels.loss,
          amount: Math.abs(summary.netProfit),
        });
      }
    }
  }

  let runningX = 0;

  const costItems: { key: string; label: string; amount: number }[] = [
    { key: 'parts', label: labels.parts, amount: summary.partsCost },
    { key: 'expenses', label: labels.expenses, amount: summary.directExpenses },
  ];
  if (summary.deptExpenses > 0) {
    costItems.push({ key: 'deptExpenses', label: labels.deptExpenses, amount: summary.deptExpenses });
  }
  if (summary.commissions > 0) {
    costItems.push({ key: 'commissions', label: labels.commission, amount: summary.commissions });
  }

  const periodOptions: { id: RepairProfitPeriod; label: string }[] = [
    { id: 'today', label: labels.periodToday },
    { id: 'month', label: labels.periodMonth },
    { id: 'all', label: labels.periodAll },
  ];

  return (
    <section
      aria-label={labels.title}
      data-testid="repair-profit-summary"
      className="bg-paper dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden"
    >
      {/* Header & Period Switcher */}
      <div className="px-5 py-3.5 border-b border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            {labels.title}
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            {labels.formula}
          </p>
        </div>

        <div
          role="group"
          aria-label={labels.title}
          className="inline-flex items-center gap-1 bg-slate-100 dark:bg-slate-800 p-1 rounded-lg shrink-0"
        >
          {periodOptions.map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => onPeriodChange(opt.id)}
              aria-pressed={period === opt.id}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                period === opt.id
                  ? 'bg-paper dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* 4-Column Hairline-Separated KPI Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-px bg-slate-100 dark:bg-slate-800">
        {/* Revenue */}
        <div className="bg-paper dark:bg-slate-900 px-4 sm:px-5 py-3.5 sm:py-4 min-w-0">
          <div className="text-xs text-slate-500 dark:text-slate-400">{labels.totalRevenue}</div>
          <div className="mt-1.5 text-xl sm:text-2xl font-semibold text-slate-900 dark:text-slate-100">
            <span dir="ltr" className="font-mono tabular-nums inline-block">
              {formatSignedCurrency(summary.revenue, currency)}
            </span>
          </div>
          <div className="mt-1 text-xs text-slate-500 dark:text-slate-400 flex flex-wrap items-center gap-x-1.5">
            <span className="tabular-nums">
              {summary.count} {labels.ordersUnit}
            </span>
          </div>
        </div>

        {/* Costs */}
        <div className="bg-paper dark:bg-slate-900 px-4 sm:px-5 py-3.5 sm:py-4 min-w-0">
          <div className="text-xs text-slate-500 dark:text-slate-400">{labels.totalCosts}</div>
          <div className="mt-1.5 text-xl sm:text-2xl font-semibold text-slate-900 dark:text-slate-100">
            <span dir="ltr" className="font-mono tabular-nums inline-block">
              {formatSignedCurrency(summary.totalCosts, currency)}
            </span>
          </div>
          <div className="mt-1 text-xs text-slate-500 dark:text-slate-400 leading-snug flex flex-wrap items-center gap-x-2.5 gap-y-0.5">
            {costItems.map((item) => (
              <span key={item.key} className="inline-flex items-center gap-1 whitespace-nowrap">
                <span>{item.label}</span>
                <span dir="ltr" className="font-mono tabular-nums inline-block">
                  {formatSignedCurrency(item.amount, currency)}
                </span>
              </span>
            ))}
          </div>
        </div>

        {/* Remaining / Collected */}
        <div className="bg-paper dark:bg-slate-900 px-4 sm:px-5 py-3.5 sm:py-4 min-w-0">
          <div className="text-xs text-slate-500 dark:text-slate-400">{labels.unpaidRemaining}</div>
          <div
            className={`mt-1.5 text-xl sm:text-2xl font-semibold ${
              summary.remaining > 0
                ? 'text-amber-600 dark:text-amber-400'
                : 'text-slate-900 dark:text-slate-100'
            }`}
          >
            <span dir="ltr" className="font-mono tabular-nums inline-block">
              {formatSignedCurrency(summary.remaining, currency)}
            </span>
          </div>
          <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {summary.remaining === 0 && summary.revenue > 0 ? (
              labels.allCollected
            ) : (
              <>
                {labels.collected}:{' '}
                <span dir="ltr" className="font-mono tabular-nums inline-block">
                  {formatSignedCurrency(summary.collected, currency)}
                </span>
              </>
            )}
          </div>
        </div>

        {/* Net Profit / Loss */}
        <div className="bg-paper dark:bg-slate-900 px-4 sm:px-5 py-3.5 sm:py-4 min-w-0">
          <div
            className={`text-xs font-medium ${
              isLoss
                ? 'text-rose-600 dark:text-rose-400'
                : 'text-emerald-700 dark:text-emerald-400'
            }`}
          >
            {isLoss ? labels.netLoss : labels.netProfit}
          </div>
          <div
            data-testid="repair-summary-net-profit"
            className={`mt-1.5 text-xl sm:text-2xl font-semibold ${
              isLoss
                ? 'text-rose-600 dark:text-rose-400'
                : 'text-emerald-600 dark:text-emerald-400'
            }`}
          >
            <span dir="ltr" className="font-mono tabular-nums inline-block">
              {formatSignedCurrency(summary.netProfit, currency, true)}
            </span>
          </div>
          <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {summary.revenue > 0 ? (
              <>
                {labels.margin}:{' '}
                <span dir="ltr" className="font-mono tabular-nums inline-block">
                  {summary.marginPercent.toFixed(1).replace(/\.0$/, '')}%
                </span>
              </>
            ) : isLoss ? (
              labels.loss
            ) : (
              '—'
            )}
          </div>
        </div>
      </div>

      {/* Proportion Bar & Contextual Guidance */}
      <div className="px-5 py-3 border-t border-slate-100 dark:border-slate-800 space-y-2">
        {segments.length > 0 ? (
          <>
            <svg
              viewBox="0 0 100 3"
              preserveAspectRatio="none"
              className="w-full h-2 rounded-full overflow-hidden bg-slate-100 dark:bg-slate-800 block rtl:scale-x-[-1]"
              aria-hidden="true"
            >
              {segments.map((seg) => {
                const x = runningX;
                runningX += seg.width;
                return (
                  <rect
                    key={seg.key}
                    x={x}
                    y={0}
                    width={seg.width}
                    height={3}
                    className={seg.className}
                  />
                );
              })}
            </svg>
            <div className="flex flex-wrap items-center justify-between gap-x-5 gap-y-1 text-xs text-slate-600 dark:text-slate-400">
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
                {segments.map((seg) => {
                  const swatch =
                    seg.key === 'parts'
                      ? 'bg-slate-500 dark:bg-slate-400'
                      : seg.key === 'expenses'
                        ? 'bg-amber-500 dark:bg-amber-400'
                        : seg.key === 'commissions'
                          ? 'bg-blue-600 dark:bg-blue-400'
                          : seg.key === 'profit'
                            ? 'bg-emerald-600 dark:bg-emerald-400'
                            : seg.key === 'revenue'
                              ? 'bg-slate-400 dark:bg-slate-500'
                              : 'bg-rose-600 dark:bg-rose-400';
                  return (
                    <span key={seg.key} className="inline-flex items-center gap-1.5 whitespace-nowrap">
                      <span className={`w-2 h-2 rounded-xs shrink-0 ${swatch}`} aria-hidden="true" />
                      <span>{seg.label}:</span>
                      <span dir="ltr" className="font-mono tabular-nums text-slate-800 dark:text-slate-200 inline-block">
                        {formatSignedCurrency(seg.amount, currency)}
                      </span>
                    </span>
                  );
                })}
              </div>
              {summary.totalCosts === 0 && summary.count > 0 && (
                <span className="text-slate-500 dark:text-slate-400">{labels.costTip}</span>
              )}
            </div>
          </>
        ) : (
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {hasActivity ? labels.costTip : labels.noRepairOrders}
          </p>
        )}
      </div>
    </section>
  );
};
