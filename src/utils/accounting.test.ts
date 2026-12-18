import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateLoyaltyPointsEarned,
  calculateLoyaltyRedemptionValue,
  computeFinancialSnapshot,
  computeRepairMetrics,
  computeSaleFromLines,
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
  assert.equal(metrics.netProfit, 75);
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
