import type {
  ERPState,
  ExpenseRecord,
  InventoryItem,
  RepairOrder,
  SaleLineItem,
  SaleOrder,
  SoftwareOrder,
} from '../types/erp';

export interface FinancialSnapshot {
  todayRevenue: number;
  monthlyRevenue: number;
  annualRevenue: number;
  totalRevenue: number;
  collectedCash: number;
  totalBusinessExpenses: number;
  repairRevenue: number;
  repairPartsCost: number;
  repairExpenses: number;
  repairCommissions: number;
  repairProfit: number;
  softwareRevenue: number;
  softwareCost: number;
  softwareExpenses: number;
  softwareCommissions: number;
  softwareProfit: number;
  accessoriesRevenue: number;
  accessoriesCostOfGoods: number;
  accessoriesDiscounts: number;
  accessoriesReturns: number;
  accessoriesExpenses: number;
  accessoriesProfit: number;
  sharedExpenses: number;
  totalNetProfit: number;
  customerOutstandingDebts: number;
  supplierOutstandingDebts: number;
  totalCashBalance: number;
  inventoryValue: number;
  activeRepairCount: number;
  completedRepairCount: number;
  pendingSoftwareCount: number;
  lowStockCount: number;
  dailySalesStats: { date: string; revenue: number; profit: number; count: number }[];
  monthlySeries: { month: string; revenue: number; expenses: number; profit: number }[];
  branchComparison: {
    branchId: string;
    branchName: string;
    revenue: number;
    expenses: number;
    netProfit: number;
    repairsCount: number;
    salesCount: number;
  }[];
  recentTransactions: {
    id: string;
    date: string;
    department: 'Repair' | 'Software' | 'Accessories' | 'Expense' | 'Payment';
    title: string;
    branchId: string;
    amount: number;
    cashCollected: number;
  }[];
}

export function roundMoney(n: number): number {
  return Math.round((n + Number.EPSILON) * 100) / 100;
}

function sameDay(isoA: string, isoB: string): boolean {
  return isoA.slice(0, 10) === isoB.slice(0, 10);
}

function sameMonth(isoA: string, isoB: string): boolean {
  return isoA.slice(0, 7) === isoB.slice(0, 7);
}

function sameYear(isoA: string, isoB: string): boolean {
  return isoA.slice(0, 4) === isoB.slice(0, 4);
}

export function calculateLoyaltyPointsEarned(
  eligibleAmount: number,
  amountPerPointUnit: number,
  pointsPerAmount: number,
): number {
  if (eligibleAmount <= 0 || amountPerPointUnit <= 0 || pointsPerAmount <= 0) {
    return 0;
  }
  return Math.floor(eligibleAmount / amountPerPointUnit) * pointsPerAmount;
}

export function calculateLoyaltyRedemptionValue(
  pointsToRedeem: number,
  availablePoints: number,
  pointRedeemValue: number,
  maxOrderTotal: number,
): { validPoints: number; discountAmount: number } {
  const safePoints = Math.max(0, Math.min(Math.floor(pointsToRedeem), Math.floor(availablePoints)));
  if (safePoints <= 0 || pointRedeemValue <= 0 || maxOrderTotal <= 0) {
    return { validPoints: 0, discountAmount: 0 };
  }
  const rawDiscount = roundMoney(safePoints * pointRedeemValue);
  if (rawDiscount <= maxOrderTotal) {
    return { validPoints: safePoints, discountAmount: rawDiscount };
  }
  const cappedPoints = Math.floor(maxOrderTotal / pointRedeemValue);
  return {
    validPoints: cappedPoints,
    discountAmount: roundMoney(cappedPoints * pointRedeemValue),
  };
}

export function validateStockDeduction(
  inventory: InventoryItem[],
  requests: { itemId: string; quantity: number }[],
  allowNegativeOverride: boolean,
): { ok: boolean; error?: string } {
  for (const req of requests) {
    if (req.quantity <= 0) {
      return { ok: false, error: 'Quantity must be greater than zero.' };
    }
    const item = inventory.find((i) => i.id === req.itemId);
    if (!item) {
      return { ok: false, error: `Inventory item not found (${req.itemId}).` };
    }
    if (!allowNegativeOverride && item.quantity - req.quantity < 0) {
      return {
        ok: false,
        error: `Insufficient stock for ${item.name}: available ${item.quantity}, requested ${req.quantity}.`,
      };
    }
  }
  return { ok: true };
}

export function hasProcessedTx(processedTxIds: string[], txId: string): boolean {
  return processedTxIds.includes(txId);
}

export function computeSaleNetTotals(sale: SaleOrder): {
  netRevenue: number;
  netCostOfGoods: number;
  netCashCollected: number;
} {
  const netRevenue = roundMoney(Math.max(0, sale.total - sale.returnedAmount));
  const netCostOfGoods = roundMoney(Math.max(0, sale.costOfGoods - sale.returnedCost));
  const netCashCollected = roundMoney(Math.max(0, sale.paidAmount - sale.returnedAmount));
  return { netRevenue, netCostOfGoods, netCashCollected };
}

export function computeRepairMetrics(repair: RepairOrder): {
  remainingBalance: number;
  netProfit: number;
  totalCost: number;
  marginPercent: number;
} {
  const remainingBalance = roundMoney(Math.max(0, repair.servicePrice - repair.paidAmount));
  const totalCost = roundMoney(
    repair.partsCost + repair.repairExpense + repair.technicianCommission,
  );
  const netProfit = roundMoney(repair.servicePrice - totalCost);
  const marginPercent =
    repair.servicePrice > 0 ? roundMoney((netProfit / repair.servicePrice) * 100) : 0;
  return { remainingBalance, netProfit, totalCost, marginPercent };
}

export type RepairProfitPeriod = 'today' | 'month' | 'all';

export interface RepairProfitSummary {
  count: number;
  revenue: number;
  collected: number;
  remaining: number;
  partsCost: number;
  directExpenses: number;
  deptExpenses: number;
  commissions: number;
  totalCosts: number;
  netProfit: number;
  marginPercent: number;
}

export function formatSignedCurrency(amount: number, currency: string, showPlus = false): string {
  const rounded = roundMoney(amount);
  const abs = Math.abs(rounded).toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  if (rounded < 0) return `-${currency}${abs}`;
  if (showPlus && rounded > 0) return `+${currency}${abs}`;
  return `${currency}${abs}`;
}

export function computeRepairProfitSummary(
  repairs: RepairOrder[],
  expenses: Pick<ExpenseRecord, 'date' | 'amount' | 'department'>[],
  period: RepairProfitPeriod,
  referenceNowIso: string = new Date().toISOString(),
): RepairProfitSummary {
  const matches = (isoOrDate: string) => {
    if (period === 'today') return sameDay(isoOrDate, referenceNowIso);
    if (period === 'month') return sameMonth(isoOrDate, referenceNowIso);
    return true;
  };

  const scopedRepairs = repairs.filter((r) => matches(r.createdAt || ''));
  const scopedDeptExpenses = expenses.filter(
    (e) => e.department === 'Repair' && matches(e.date || ''),
  );

  const revenue = roundMoney(scopedRepairs.reduce((s, r) => s + r.servicePrice, 0));
  const collected = roundMoney(scopedRepairs.reduce((s, r) => s + r.paidAmount, 0));
  const remaining = roundMoney(
    scopedRepairs.reduce((s, r) => s + Math.max(0, r.servicePrice - r.paidAmount), 0),
  );
  const partsCost = roundMoney(scopedRepairs.reduce((s, r) => s + r.partsCost, 0));
  const directExpenses = roundMoney(scopedRepairs.reduce((s, r) => s + r.repairExpense, 0));
  const deptExpenses = roundMoney(scopedDeptExpenses.reduce((s, e) => s + e.amount, 0));
  const commissions = roundMoney(scopedRepairs.reduce((s, r) => s + r.technicianCommission, 0));
  const totalCosts = roundMoney(partsCost + directExpenses + deptExpenses + commissions);
  const netProfit = roundMoney(revenue - totalCosts);
  const marginPercent = revenue > 0 ? roundMoney((netProfit / revenue) * 100) : 0;

  return {
    count: scopedRepairs.length,
    revenue,
    collected,
    remaining,
    partsCost,
    directExpenses,
    deptExpenses,
    commissions,
    totalCosts,
    netProfit,
    marginPercent,
  };
}

export interface ExpenseSummary {
  count: number;
  total: number;
  shared: number;
  repair: number;
  software: number;
  accessories: number;
}

export function computeExpenseSummary(
  expenses: Pick<ExpenseRecord, 'date' | 'createdAt' | 'amount' | 'department'>[],
  period: RepairProfitPeriod,
  referenceNowIso: string = new Date().toISOString(),
): ExpenseSummary {
  const matches = (dateStr: string) => {
    if (period === 'today') return sameDay(dateStr, referenceNowIso);
    if (period === 'month') return sameMonth(dateStr, referenceNowIso);
    return true;
  };

  let count = 0;
  let shared = 0;
  let repair = 0;
  let software = 0;
  let accessories = 0;

  for (const ex of expenses) {
    const refDate = ex.date || ex.createdAt || '';
    if (!matches(refDate)) continue;
    count += 1;
    if (ex.department === 'Repair') repair += ex.amount;
    else if (ex.department === 'Software') software += ex.amount;
    else if (ex.department === 'Accessories') accessories += ex.amount;
    else shared += ex.amount;
  }

  shared = roundMoney(shared);
  repair = roundMoney(repair);
  software = roundMoney(software);
  accessories = roundMoney(accessories);

  return {
    count,
    total: roundMoney(shared + repair + software + accessories),
    shared,
    repair,
    software,
    accessories,
  };
}

export function computeSoftwareMetrics(order: SoftwareOrder): {
  netProfit: number;
  remainingBalance: number;
} {
  const remainingBalance = roundMoney(Math.max(0, order.sellingPrice - order.paidAmount));
  const netProfit = roundMoney(order.sellingPrice - order.serviceCost - order.employeeCommission);
  return { netProfit, remainingBalance };
}

export function computeSaleFromLines(params: {
  items: SaleLineItem[];
  discount: number;
  loyaltyDiscountAmount: number;
  taxRate: number;
}): {
  subtotal: number;
  taxAmount: number;
  total: number;
  costOfGoods: number;
} {
  const subtotal = roundMoney(
    params.items.reduce((acc, item) => acc + item.unitPrice * item.quantity, 0),
  );
  const costOfGoods = roundMoney(
    params.items.reduce((acc, item) => acc + item.unitCost * item.quantity, 0),
  );
  const afterDiscounts = Math.max(0, subtotal - params.discount - params.loyaltyDiscountAmount);
  const taxAmount = roundMoney((afterDiscounts * Math.max(0, params.taxRate)) / 100);
  const total = roundMoney(afterDiscounts + taxAmount);
  return { subtotal, taxAmount, total, costOfGoods };
}

export function computeFinancialSnapshot(
  state: ERPState,
  branchFilter: string = state.activeBranchId,
  referenceNowIso: string = new Date().toISOString(),
): FinancialSnapshot {
  const byBranch = <T extends { branchId: string }>(list: T[]): T[] =>
    branchFilter === 'ALL' ? list : list.filter((item) => item.branchId === branchFilter);

  const repairs = byBranch(state.repairs);
  const softwareOrders = byBranch(state.softwareOrders);
  const sales = byBranch(state.sales);
  const expenses = byBranch(state.expenses);
  const inventory = byBranch(state.inventory);
  const shifts = byBranch(state.shifts);
  const payments = byBranch(state.payments);

  // Repair Profit
  const repairRevenue = roundMoney(repairs.reduce((s, r) => s + r.servicePrice, 0));
  const repairPartsCost = roundMoney(repairs.reduce((s, r) => s + r.partsCost, 0));
  const repairDirectExpenses = roundMoney(repairs.reduce((s, r) => s + r.repairExpense, 0));
  const repairDeptExpenses = roundMoney(
    expenses.filter((e) => e.department === 'Repair').reduce((s, e) => s + e.amount, 0),
  );
  const repairExpenses = roundMoney(repairDirectExpenses + repairDeptExpenses);
  const repairCommissions = roundMoney(repairs.reduce((s, r) => s + r.technicianCommission, 0));
  const repairProfit = roundMoney(
    repairRevenue - repairPartsCost - repairExpenses - repairCommissions,
  );
  const repairCollectedCash = roundMoney(repairs.reduce((s, r) => s + r.paidAmount, 0));

  // Software Profit
  const softwareRevenue = roundMoney(softwareOrders.reduce((s, o) => s + o.sellingPrice, 0));
  const softwareCost = roundMoney(softwareOrders.reduce((s, o) => s + o.serviceCost, 0));
  const softwareExpenses = roundMoney(
    expenses.filter((e) => e.department === 'Software').reduce((s, e) => s + e.amount, 0),
  );
  const softwareCommissions = roundMoney(
    softwareOrders.reduce((s, o) => s + o.employeeCommission, 0),
  );
  const softwareProfit = roundMoney(
    softwareRevenue - softwareCost - softwareExpenses - softwareCommissions,
  );
  const softwareCollectedCash = roundMoney(softwareOrders.reduce((s, o) => s + o.paidAmount, 0));

  // Accessories Profit
  let accessoriesRevenue = 0;
  let accessoriesCostOfGoods = 0;
  let accessoriesDiscounts = 0;
  let accessoriesReturns = 0;
  let accessoriesCollectedCash = 0;
  for (const sale of sales) {
    const net = computeSaleNetTotals(sale);
    accessoriesRevenue += net.netRevenue;
    accessoriesCostOfGoods += net.netCostOfGoods;
    accessoriesDiscounts += sale.discount + sale.loyaltyDiscountAmount;
    accessoriesReturns += sale.returnedAmount;
    accessoriesCollectedCash += net.netCashCollected;
  }
  accessoriesRevenue = roundMoney(accessoriesRevenue);
  accessoriesCostOfGoods = roundMoney(accessoriesCostOfGoods);
  accessoriesDiscounts = roundMoney(accessoriesDiscounts);
  accessoriesReturns = roundMoney(accessoriesReturns);
  accessoriesCollectedCash = roundMoney(accessoriesCollectedCash);

  const accessoriesExpenses = roundMoney(
    expenses.filter((e) => e.department === 'Accessories').reduce((s, e) => s + e.amount, 0),
  );
  const accessoriesProfit = roundMoney(
    accessoriesRevenue - accessoriesCostOfGoods - accessoriesExpenses,
  );

  // Shared & Total Expenses
  const sharedExpenses = roundMoney(
    expenses.filter((e) => e.department === 'Shared').reduce((s, e) => s + e.amount, 0),
  );
  const totalBusinessExpenses = roundMoney(
    expenses.reduce((s, e) => s + e.amount, 0) + repairDirectExpenses,
  );

  // Final Net Profit
  const totalNetProfit = roundMoney(
    repairProfit + softwareProfit + accessoriesProfit - sharedExpenses,
  );

  const totalRevenue = roundMoney(repairRevenue + softwareRevenue + accessoriesRevenue);

  // Today / Monthly / Annual Revenue (Accrual)
  let todayRevenue = 0;
  let monthlyRevenue = 0;
  let annualRevenue = 0;

  const addDatedRevenue = (isoDate: string, amount: number) => {
    if (sameDay(isoDate, referenceNowIso)) todayRevenue += amount;
    if (sameMonth(isoDate, referenceNowIso)) monthlyRevenue += amount;
    if (sameYear(isoDate, referenceNowIso)) annualRevenue += amount;
  };

  repairs.forEach((r) => addDatedRevenue(r.createdAt, r.servicePrice));
  softwareOrders.forEach((o) => addDatedRevenue(o.createdAt, o.sellingPrice));
  sales.forEach((s) => addDatedRevenue(s.createdAt, computeSaleNetTotals(s).netRevenue));

  todayRevenue = roundMoney(todayRevenue);
  monthlyRevenue = roundMoney(monthlyRevenue);
  annualRevenue = roundMoney(annualRevenue);

  // Cash Balance & Cash Flow (Never counts unpaid debts as received cash)
  const customerPaymentsIn = roundMoney(
    payments
      .filter((p) => p.entityType === 'customer' && p.direction === 'in')
      .reduce((s, p) => s + p.amount, 0),
  );
  const supplierPaymentsOut = roundMoney(
    payments
      .filter((p) => p.entityType === 'supplier' && p.direction === 'out')
      .reduce((s, p) => s + p.amount, 0),
  );
  const shiftOpeningAndDeposits = roundMoney(
    shifts.reduce((s, sh) => s + sh.openingBalance + sh.cashDeposits - sh.cashWithdrawals, 0),
  );
  const cashExpensesOut = roundMoney(
    expenses
      .filter((e) => e.paymentMethod === 'Cash')
      .reduce((s, e) => s + e.amount, 0) + repairDirectExpenses,
  );
  const collectedCash = roundMoney(
    repairCollectedCash +
      softwareCollectedCash +
      accessoriesCollectedCash +
      customerPaymentsIn -
      supplierPaymentsOut -
      cashExpensesOut,
  );
  const totalCashBalance = roundMoney(collectedCash + shiftOpeningAndDeposits);

  // Debts & Inventory
  const customerOutstandingDebts = roundMoney(
    state.customers.reduce((s, c) => s + Math.max(0, c.outstandingDebt), 0),
  );
  const supplierOutstandingDebts = roundMoney(
    state.suppliers.reduce((s, sup) => s + Math.max(0, sup.outstandingDebt), 0),
  );
  const inventoryValue = roundMoney(
    inventory.reduce((s, item) => s + Math.max(0, item.quantity) * item.purchasePrice, 0),
  );
  const lowStockCount = inventory.filter((i) => i.quantity <= i.minStock).length;

  const activeRepairCount = repairs.filter(
    (r) => r.status !== 'Completed' && r.status !== 'Delivered',
  ).length;
  const completedRepairCount = repairs.filter(
    (r) => r.status === 'Completed' || r.status === 'Delivered',
  ).length;
  const pendingSoftwareCount = softwareOrders.filter(
    (o) => o.completionStatus !== 'Completed',
  ).length;

  // Daily sales stats (last 7 days relative to referenceNowIso)
  const dailyMap = new Map<string, { revenue: number; profit: number; count: number }>();
  const refDate = new Date(referenceNowIso);
  for (let i = 6; i >= 0; i--) {
    const d = new Date(refDate);
    d.setUTCDate(refDate.getUTCDate() - i);
    const key = d.toISOString().slice(0, 10);
    dailyMap.set(key, { revenue: 0, profit: 0, count: 0 });
  }
  sales.forEach((s) => {
    const day = s.createdAt.slice(0, 10);
    const slot = dailyMap.get(day);
    if (slot) {
      const net = computeSaleNetTotals(s);
      slot.revenue = roundMoney(slot.revenue + net.netRevenue);
      slot.profit = roundMoney(slot.profit + (net.netRevenue - net.netCostOfGoods));
      slot.count += 1;
    }
  });
  repairs.forEach((r) => {
    const day = r.createdAt.slice(0, 10);
    const slot = dailyMap.get(day);
    if (slot) {
      slot.revenue = roundMoney(slot.revenue + r.servicePrice);
      slot.profit = roundMoney(slot.profit + computeRepairMetrics(r).netProfit);
      slot.count += 1;
    }
  });
  softwareOrders.forEach((o) => {
    const day = o.createdAt.slice(0, 10);
    const slot = dailyMap.get(day);
    if (slot) {
      slot.revenue = roundMoney(slot.revenue + o.sellingPrice);
      slot.profit = roundMoney(slot.profit + computeSoftwareMetrics(o).netProfit);
      slot.count += 1;
    }
  });

  const dailySalesStats = Array.from(dailyMap.entries()).map(([date, val]) => ({
    date,
    ...val,
  }));

  // Monthly financial chart (last 6 months)
  const monthlyMap = new Map<string, { revenue: number; expenses: number; profit: number }>();
  for (let i = 5; i >= 0; i--) {
    const d = new Date(Date.UTC(refDate.getUTCFullYear(), refDate.getUTCMonth() - i, 1));
    const key = d.toISOString().slice(0, 7);
    monthlyMap.set(key, { revenue: 0, expenses: 0, profit: 0 });
  }
  repairs.forEach((r) => {
    const m = r.createdAt.slice(0, 7);
    const slot = monthlyMap.get(m);
    if (slot) {
      slot.revenue = roundMoney(slot.revenue + r.servicePrice);
      slot.expenses = roundMoney(
        slot.expenses + r.partsCost + r.repairExpense + r.technicianCommission,
      );
      slot.profit = roundMoney(slot.profit + computeRepairMetrics(r).netProfit);
    }
  });
  softwareOrders.forEach((o) => {
    const m = o.createdAt.slice(0, 7);
    const slot = monthlyMap.get(m);
    if (slot) {
      slot.revenue = roundMoney(slot.revenue + o.sellingPrice);
      slot.expenses = roundMoney(slot.expenses + o.serviceCost + o.employeeCommission);
      slot.profit = roundMoney(slot.profit + computeSoftwareMetrics(o).netProfit);
    }
  });
  sales.forEach((s) => {
    const m = s.createdAt.slice(0, 7);
    const slot = monthlyMap.get(m);
    if (slot) {
      const net = computeSaleNetTotals(s);
      slot.revenue = roundMoney(slot.revenue + net.netRevenue);
      slot.expenses = roundMoney(slot.expenses + net.netCostOfGoods);
      slot.profit = roundMoney(slot.profit + (net.netRevenue - net.netCostOfGoods));
    }
  });
  expenses.forEach((e) => {
    const m = e.date.slice(0, 7);
    const slot = monthlyMap.get(m);
    if (slot) {
      slot.expenses = roundMoney(slot.expenses + e.amount);
      slot.profit = roundMoney(slot.profit - e.amount);
    }
  });
  const monthlySeries = Array.from(monthlyMap.entries()).map(([month, val]) => ({
    month,
    ...val,
  }));

  // Branch comparison (always across all branches)
  const branchComparison = state.branches.map((branch) => {
    const bRepairs = state.repairs.filter((r) => r.branchId === branch.id);
    const bSoft = state.softwareOrders.filter((o) => o.branchId === branch.id);
    const bSales = state.sales.filter((s) => s.branchId === branch.id);
    const bExpenses = state.expenses.filter((e) => e.branchId === branch.id);

    const rev = roundMoney(
      bRepairs.reduce((s, r) => s + r.servicePrice, 0) +
        bSoft.reduce((s, o) => s + o.sellingPrice, 0) +
        bSales.reduce((s, sa) => s + computeSaleNetTotals(sa).netRevenue, 0),
    );
    const directCosts = roundMoney(
      bRepairs.reduce((s, r) => s + r.partsCost + r.repairExpense + r.technicianCommission, 0) +
        bSoft.reduce((s, o) => s + o.serviceCost + o.employeeCommission, 0) +
        bSales.reduce((s, sa) => s + computeSaleNetTotals(sa).netCostOfGoods, 0),
    );
    const exp = roundMoney(bExpenses.reduce((s, e) => s + e.amount, 0));
    return {
      branchId: branch.id,
      branchName: branch.name,
      revenue: rev,
      expenses: roundMoney(exp + directCosts),
      netProfit: roundMoney(rev - directCosts - exp),
      repairsCount: bRepairs.length,
      salesCount: bSales.length,
    };
  });

  // Recent Transactions
  const recentTransactions = [
    ...repairs.map((r) => ({
      id: r.id,
      date: r.createdAt,
      department: 'Repair' as const,
      title: `${r.repairNumber} · ${r.deviceBrand} ${r.deviceModel}`,
      branchId: r.branchId,
      amount: r.servicePrice,
      cashCollected: r.paidAmount,
    })),
    ...softwareOrders.map((o) => ({
      id: o.id,
      date: o.createdAt,
      department: 'Software' as const,
      title: `${o.orderNumber} · ${o.category}`,
      branchId: o.branchId,
      amount: o.sellingPrice,
      cashCollected: o.paidAmount,
    })),
    ...sales.map((s) => ({
      id: s.id,
      date: s.createdAt,
      department: 'Accessories' as const,
      title: `${s.invoiceNumber} · ${s.customerName}`,
      branchId: s.branchId,
      amount: computeSaleNetTotals(s).netRevenue,
      cashCollected: computeSaleNetTotals(s).netCashCollected,
    })),
    ...expenses.map((e) => ({
      id: e.id,
      date: e.createdAt,
      department: 'Expense' as const,
      title: `${e.category} · ${e.description}`,
      branchId: e.branchId,
      amount: -e.amount,
      cashCollected: e.paymentMethod === 'Cash' ? -e.amount : 0,
    })),
    ...payments.map((p) => ({
      id: p.id,
      date: p.createdAt,
      department: 'Payment' as const,
      title: `${p.entityName} · ${p.note}`,
      branchId: p.branchId,
      amount: p.direction === 'in' ? p.amount : -p.amount,
      cashCollected: p.direction === 'in' ? p.amount : -p.amount,
    })),
  ]
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, 12);

  return {
    todayRevenue,
    monthlyRevenue,
    annualRevenue,
    totalRevenue,
    collectedCash,
    totalBusinessExpenses,
    repairRevenue,
    repairPartsCost,
    repairExpenses,
    repairCommissions,
    repairProfit,
    softwareRevenue,
    softwareCost,
    softwareExpenses,
    softwareCommissions,
    softwareProfit,
    accessoriesRevenue,
    accessoriesCostOfGoods,
    accessoriesDiscounts,
    accessoriesReturns,
    accessoriesExpenses,
    accessoriesProfit,
    sharedExpenses,
    totalNetProfit,
    customerOutstandingDebts,
    supplierOutstandingDebts,
    totalCashBalance,
    inventoryValue,
    activeRepairCount,
    completedRepairCount,
    pendingSoftwareCount,
    lowStockCount,
    dailySalesStats,
    monthlySeries,
    branchComparison,
    recentTransactions,
  };
}
