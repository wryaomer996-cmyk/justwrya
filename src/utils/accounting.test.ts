import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateLoyaltyPointsEarned,
  calculateLoyaltyRedemptionValue,
  computeExpenseSummary,
  computeFinancialSnapshot,
  computeRepairMetrics,
  computeRepairProfitSummary,
  computeSaleFromLines,
  formatSignedCurrency,
  validateStockDeduction,
} from './accounting';
import { createDemoERPState, createInitialERPState } from '../data/seedData';
import { encodeBarcodeBars, generateBarcodeValue } from './barcode';

test('Unified accounting computes department net profits and separates unpaid debts from collected cash', () => {
  const state = createDemoERPState('2026-12-15T12:00:00.000Z');
  const snapshot = computeFinancialSnapshot(state, 'ALL', '2026-12-15T12:00:00.000Z');

  // Verify Final Net Profit = Repair + Software + Accessories - Shared Expenses
  const expectedNet =
    Math.round(
      (snapshot.repairProfit +
        snapshot.softwareProfit +
        snapshot.accessoriesProfit -
        snapshot.sharedExpenses +
        Number.EPSILON) *
        100,
    ) / 100;

  assert.equal(snapshot.totalNetProfit, expectedNet);
  // Collected cash must be strictly less than or distinct from total accrual revenue when unpaid balances exist
  assert.ok(snapshot.customerOutstandingDebts > 0);
  assert.ok(snapshot.collectedCash < snapshot.totalRevenue);
});

test('Repair metrics compute remaining balance and net profit after parts, expenses, and commission', () => {
  const state = createDemoERPState('2026-12-15T12:00:00.000Z');
  const repair = {
    ...state.repairs[0],
    servicePrice: 150,
    partsCost: 55,
    repairExpense: 5,
    technicianCommission: 15,
    paidAmount: 60,
  };
  const metrics = computeRepairMetrics(repair);
  assert.equal(metrics.remainingBalance, 90);
  assert.equal(metrics.totalCost, 75);
  assert.equal(metrics.netProfit, 75);
  assert.equal(metrics.marginPercent, 50);

  const lossRepair = { ...repair, servicePrice: 10, partsCost: 0, repairExpense: 15, technicianCommission: 0 };
  const lossMetrics = computeRepairMetrics(lossRepair);
  assert.equal(lossMetrics.netProfit, -5);
  assert.equal(lossMetrics.marginPercent, -50);
});

test('formatSignedCurrency places minus/plus sign before currency symbol for clean LTR/RTL display', () => {
  assert.equal(formatSignedCurrency(75, '$'), '$75.00');
  assert.equal(formatSignedCurrency(75, '$', true), '+$75.00');
  assert.equal(formatSignedCurrency(-5.5, '$'), '-$5.50');
  assert.equal(formatSignedCurrency(-5.5, '$', true), '-$5.50');
  assert.equal(formatSignedCurrency(0, '$', true), '$0.00');
  assert.equal(formatSignedCurrency(-0.001, '$'), '$0.00');
});

test('computeRepairProfitSummary filters by period and matches computeFinancialSnapshot for all time', () => {
  const nowIso = '2026-12-18T12:00:00.000Z';
  const state = createDemoERPState(nowIso);
  const snapshot = computeFinancialSnapshot(state, 'ALL', nowIso);
  const allSummary = computeRepairProfitSummary(state.repairs, state.expenses, 'all', nowIso);

  assert.equal(allSummary.revenue, snapshot.repairRevenue);
  assert.equal(allSummary.partsCost, snapshot.repairPartsCost);
  assert.equal(allSummary.commissions, snapshot.repairCommissions);
  assert.equal(allSummary.netProfit, snapshot.repairProfit);

  const base = state.repairs[0];
  const rToday = { ...base, id: 'rt', createdAt: '2026-12-18T09:00:00.000Z', servicePrice: 50, partsCost: 10, repairExpense: 5, technicianCommission: 5, paidAmount: 50 };
  const rMonth = { ...base, id: 'rm', createdAt: '2026-12-05T09:00:00.000Z', servicePrice: 100, partsCost: 40, repairExpense: 0, technicianCommission: 0, paidAmount: 60 };
  const rOld = { ...base, id: 'ro', createdAt: '2026-10-01T09:00:00.000Z', servicePrice: 80, partsCost: 20, repairExpense: 0, technicianCommission: 0, paidAmount: 80 };
  const exps = [
    { date: '2026-12-18', amount: 3, department: 'Repair' as const },
    { date: '2026-12-18', amount: 50, department: 'Shared' as const },
    { date: '2026-10-01', amount: 10, department: 'Repair' as const },
  ];

  const today = computeRepairProfitSummary([rToday, rMonth, rOld], exps, 'today', nowIso);
  assert.equal(today.count, 1);
  assert.equal(today.revenue, 50);
  assert.equal(today.totalCosts, 23); // 10 + 5 + 5 + 3 repair dept exp
  assert.equal(today.netProfit, 27);
  assert.equal(today.remaining, 0);

  const month = computeRepairProfitSummary([rToday, rMonth, rOld], exps, 'month', nowIso);
  assert.equal(month.count, 2);
  assert.equal(month.revenue, 150);
  assert.equal(month.collected, 110);
  assert.equal(month.remaining, 40);
  assert.equal(month.netProfit, 87);
});

test('computeExpenseSummary aggregates expenses by period and department', () => {
  const nowIso = '2026-12-18T12:00:00.000Z';
  const rows = [
    { date: '2026-12-18', createdAt: '2026-12-18T08:00:00Z', amount: 25.5, department: 'Shared' as const },
    { date: '2026-12-18', createdAt: '2026-12-18T09:00:00Z', amount: 14.5, department: 'Repair' as const },
    { date: '2026-12-03', createdAt: '2026-12-03T10:00:00Z', amount: 10, department: 'Software' as const },
    { date: '2026-12-02', createdAt: '2026-12-02T10:00:00Z', amount: 5, department: 'Accessories' as const },
    { date: '2026-11-20', createdAt: '2026-11-20T10:00:00Z', amount: 100, department: 'Shared' as const },
  ];

  const today = computeExpenseSummary(rows, 'today', nowIso);
  assert.equal(today.count, 2);
  assert.equal(today.total, 40);
  assert.equal(today.shared, 25.5);
  assert.equal(today.repair, 14.5);
  assert.equal(today.software, 0);

  const month = computeExpenseSummary(rows, 'month', nowIso);
  assert.equal(month.count, 4);
  assert.equal(month.total, 55);
  assert.equal(month.software, 10);
  assert.equal(month.accessories, 5);

  const all = computeExpenseSummary(rows, 'all', nowIso);
  assert.equal(all.count, 5);
  assert.equal(all.total, 155);
  assert.equal(all.shared, 125.5);
});

test('Inventory prevents negative stock unless admin override is enabled', () => {
  const state = createDemoERPState('2026-12-15T12:00:00.000Z');
  const item = state.inventory[0];

  const blocked = validateStockDeduction(
    state.inventory,
    [{ itemId: item.id, quantity: item.quantity + 5 }],
    false,
  );
  assert.equal(blocked.ok, false);

  const allowed = validateStockDeduction(
    state.inventory,
    [{ itemId: item.id, quantity: item.quantity + 5 }],
    true,
  );
  assert.equal(allowed.ok, true);
});

test('Loyalty points earn & redeem calculations cap discount to order total', () => {
  const earned = calculateLoyaltyPointsEarned(85, 10, 1);
  assert.equal(earned, 8);

  const redeemed = calculateLoyaltyRedemptionValue(100, 120, 0.5, 30);
  assert.equal(redeemed.validPoints, 60);
  assert.equal(redeemed.discountAmount, 30);
});

test('POS sale line computation applies discounts and tax accurately', () => {
  const result = computeSaleFromLines({
    items: [
      {
        itemId: 'inv-1',
        name: 'Charger',
        barcode: 'MOB1',
        quantity: 2,
        returnedQuantity: 0,
        unitCost: 12,
        unitPrice: 25,
      },
    ],
    discount: 5,
    loyaltyDiscountAmount: 5,
    taxRate: 10,
  });
  assert.equal(result.subtotal, 50);
  assert.equal(result.taxAmount, 4);
  assert.equal(result.total, 44);
  assert.equal(result.costOfGoods, 24);
});

test('Barcode generator and bar encoder produce deterministic output', () => {
  const code = generateBarcodeValue('ACC', 42);
  assert.equal(code, 'ACC00000042');
  const bars = encodeBarcodeBars(code);
  assert.ok(bars.length > 20);
});

test('Initial ERP state starts completely zeroed across all financial and operational counters', () => {
  const empty = createInitialERPState();
  const snapshot = computeFinancialSnapshot(empty, 'ALL');
  assert.equal(snapshot.todayRevenue, 0);
  assert.equal(snapshot.monthlyRevenue, 0);
  assert.equal(snapshot.annualRevenue, 0);
  assert.equal(snapshot.totalNetProfit, 0);
  assert.equal(snapshot.totalCashBalance, 0);
  assert.equal(snapshot.inventoryValue, 0);
  assert.equal(snapshot.customerOutstandingDebts, 0);
  assert.equal(snapshot.supplierOutstandingDebts, 0);
  assert.equal(snapshot.activeRepairCount, 0);
  assert.equal(snapshot.completedRepairCount, 0);
  assert.equal(snapshot.pendingSoftwareCount, 0);
});
