import type {
  Branch,
  CashShift,
  Customer,
  Employee,
  ExpenseRecord,
  InventoryItem,
  RepairOrder,
  SaleOrder,
  SoftwareOrder,
  Supplier,
  SyncMutation,
  WarrantyRecord,
} from '../types/erp';
import { normalizeSoftwareStatus } from './trackingUrl';

export const BOOTSTRAPPED_OWNER_EMAIL = 'brwaomar08@gmail.com';
export const MAIN_SHOP_DOC_ID = 'main-shop';

export function isBootstrappedOwnerEmail(email?: string | null): boolean {
  return typeof email === 'string' && email.trim().toLowerCase() === BOOTSTRAPPED_OWNER_EMAIL;
}

export function getShopDocIdForUser(user: { uid: string; email?: string | null }): string {
  if (isBootstrappedOwnerEmail(user.email)) {
    return MAIN_SHOP_DOC_ID;
  }
  const safeUid = (user.uid || '').replace(/[^a-zA-Z0-9_-]/g, '');
  return `shop-${safeUid || 'user'}`.slice(0, 128);
}

export function shouldAttachShopSubcollections(
  exists: boolean,
  hasPendingWrites: boolean,
  fromCache: boolean,
  isOnline: boolean,
): boolean {
  if (!exists || hasPendingWrites) return false;
  if (isOnline && fromCache) return false;
  return true;
}

const NON_OFFLINE_FIRESTORE_CODES = new Set([
  'permission-denied',
  'firestore/permission-denied',
  'unauthenticated',
  'firestore/unauthenticated',
  'invalid-argument',
  'firestore/invalid-argument',
  'failed-precondition',
  'firestore/failed-precondition',
  'resource-exhausted',
  'firestore/resource-exhausted',
  'already-exists',
  'firestore/already-exists',
  'not-found',
  'firestore/not-found',
]);

export function isFirestoreOfflineError(error: unknown): boolean {
  if (!error) return false;
  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code?: unknown }).code ?? '').trim().toLowerCase()
      : '';
  if (code && NON_OFFLINE_FIRESTORE_CODES.has(code)) {
    return false;
  }
  if (code === 'unavailable' || code === 'firestore/unavailable') {
    return true;
  }
  const message =
    error instanceof Error
      ? error.message
      : typeof error === 'object' && error !== null && 'message' in error
        ? String((error as { message?: unknown }).message ?? '')
        : typeof error === 'string'
          ? error
          : '';
  return /client is offline|could not reach cloud firestore backend|failed to get document from cache|network error|failed to fetch/i.test(
    message,
  );
}

function formatOrderNumber(
  prefix: 'REP' | 'SW',
  year: string,
  sequenceNumber: number,
  user?: { uid: string; email?: string | null } | null,
): string {
  const base = `${prefix}-${year}-${sequenceNumber}`;
  if (!user || isBootstrappedOwnerEmail(user.email)) {
    return base;
  }
  const suffix = (user.uid || '').replace(/[^a-zA-Z0-9]/g, '').slice(0, 4).toUpperCase();
  return suffix ? `${base}-${suffix}` : base;
}

export function formatRepairNumber(
  year: string,
  sequenceNumber: number,
  user?: { uid: string; email?: string | null } | null,
): string {
  return formatOrderNumber('REP', year, sequenceNumber, user);
}

export function formatSoftwareOrderNumber(
  year: string,
  sequenceNumber: number,
  user?: { uid: string; email?: string | null } | null,
): string {
  return formatOrderNumber('SW', year, sequenceNumber, user);
}

export function reconcileCollection<T extends { id: string }>(
  cloudItems: T[],
  localItems: T[],
  pendingQueue: SyncMutation[],
  collectionName: string,
  preserveLocalWhenCloudEmpty = false,
): T[] {
  const pendingUpsertIds = new Set<string>();
  const pendingDeleteIds = new Set<string>();
  for (const m of pendingQueue) {
    if (m.collection !== collectionName) continue;
    if (m.action === 'delete') {
      pendingDeleteIds.add(m.docId);
    } else {
      pendingUpsertIds.add(m.docId);
    }
  }

  const map = new Map<string, T>();
  for (const item of cloudItems) {
    if (!pendingDeleteIds.has(item.id)) {
      map.set(item.id, item);
    }
  }
  for (const local of localItems) {
    if (pendingDeleteIds.has(local.id)) continue;
    if (pendingUpsertIds.has(local.id) || (preserveLocalWhenCloudEmpty && cloudItems.length === 0)) {
      map.set(local.id, local);
    }
  }
  return Array.from(map.values());
}

export function filterSyncedQueue(
  currentQueue: SyncMutation[],
  attemptedQueue: SyncMutation[],
  remainingQueue: SyncMutation[],
): SyncMutation[] {
  const attemptedTimestamps = new Map<string, string>();
  for (const item of attemptedQueue) {
    attemptedTimestamps.set(item.id, item.createdAt);
  }
  const remainingIds = new Set(remainingQueue.map((item) => item.id));
  return currentQueue.filter((item) => {
    const attemptedAt = attemptedTimestamps.get(item.id);
    if (attemptedAt === undefined) return true;
    if (item.createdAt !== attemptedAt) return true;
    return remainingIds.has(item.id);
  });
}

export function enqueueMutation(
  queue: SyncMutation[],
  mutation: Omit<SyncMutation, 'createdAt' | 'retries'>,
): SyncMutation[] {
  const nextItem: SyncMutation = {
    ...mutation,
    createdAt: new Date().toISOString(),
    retries: 0,
  };
  const existingIdx = queue.findIndex(
    (m) => m.collection === mutation.collection && m.docId === mutation.docId,
  );
  if (existingIdx >= 0) {
    const updated = [...queue];
    updated[existingIdx] = nextItem;
    return updated;
  }
  return [...queue, nextItem];
}

function roundTwo(n: number): number {
  return Math.round((n + Number.EPSILON) * 100) / 100;
}

export function computeShiftExpectedBalance(shift: CashShift): number {
  return roundTwo(
    shift.movements.reduce((acc, mov) => {
      if (mov.type === 'withdrawal' || mov.type === 'supplier_out' || mov.type === 'expense_cash') {
        return acc - mov.amount;
      }
      if (mov.type === 'closing') return acc;
      return acc + mov.amount;
    }, 0),
  );
}

export function buildBranchPayload(b: Branch): Record<string, unknown> {
  return {
    name: (b.name || 'Branch').slice(0, 100),
    city: (b.city || 'City').slice(0, 80),
    phone: (b.phone || '').slice(0, 40),
    address: (b.address || '').slice(0, 200),
    isMain: Boolean(b.isMain),
  };
}

export function buildEmployeePayload(e: Employee): Record<string, unknown> {
  return {
    name: (e.name || 'Staff').slice(0, 100),
    email: (e.email || '').slice(0, 160),
    role: e.role,
    branchId: e.branchId || 'branch-erbil',
    commissionRate: Math.max(0, Math.min(100, Number(e.commissionRate) || 0)),
    permissions: e.permissions,
    active: e.active !== false,
  };
}

export function buildCustomerPayload(c: Customer): Record<string, unknown> {
  const cleanPhone = (c.phone || '').trim();
  return {
    name: (c.name || 'Customer').slice(0, 120),
    phone: (cleanPhone.length >= 3 ? cleanPhone : 'N/A').slice(0, 40),
    notes: (c.notes || '').slice(0, 500),
    loyaltyPoints: Math.max(0, Number(c.loyaltyPoints) || 0),
    totalEarnedPoints: Math.max(0, Number(c.totalEarnedPoints) || 0),
    totalRedeemedPoints: Math.max(0, Number(c.totalRedeemedPoints) || 0),
    outstandingDebt: Math.max(0, Number(c.outstandingDebt) || 0),
  };
}

export function buildSupplierPayload(s: Supplier): Record<string, unknown> {
  const cleanPhone = (s.phone || '').trim();
  return {
    name: (s.name || 'Supplier').slice(0, 120),
    company: (s.company || '').slice(0, 120),
    phone: (cleanPhone.length >= 3 ? cleanPhone : 'N/A').slice(0, 40),
    outstandingDebt: Math.max(0, Number(s.outstandingDebt) || 0),
    notes: (s.notes || '').slice(0, 500),
  };
}

export function buildInventoryPayload(item: InventoryItem): Record<string, unknown> {
  const payload: Record<string, unknown> = {
    sku: (item.sku || 'SKU').slice(0, 64),
    barcode: (item.barcode || 'BAR').slice(0, 64),
    name: (item.name || 'Product').slice(0, 140),
    category: (item.category || 'Other Accessories').slice(0, 64),
    itemType: item.itemType,
    branchId: item.branchId || 'branch-erbil',
    purchasePrice: Math.max(0, Number(item.purchasePrice) || 0),
    sellingPrice: Math.max(0, Number(item.sellingPrice) || 0),
    quantity: Math.max(0, Math.floor(Number(item.quantity) || 0)),
    minStock: Math.max(0, Math.floor(Number(item.minStock) || 0)),
    damagedCount: Math.max(0, Math.floor(Number(item.damagedCount) || 0)),
  };
  if (item.imageUrl && item.imageUrl.length <= 300) {
    payload.imageUrl = item.imageUrl;
  }
  if (item.supplierId && item.supplierId.length <= 128) {
    payload.supplierId = item.supplierId;
  }
  return payload;
}

export function buildRepairPayload(r: RepairOrder): Record<string, unknown> {
  return {
    repairNumber: r.repairNumber,
    branchId: r.branchId,
    customerId: r.customerId || 'cust-walkin',
    customerName: (r.customerName || 'Walk-in Customer').slice(0, 120),
    customerPhone: (r.customerPhone || '').slice(0, 40),
    deviceBrand: (r.deviceBrand || 'Mobile').slice(0, 60),
    deviceModel: (r.deviceModel || 'Device').slice(0, 80),
    imei: (r.imei || '').slice(0, 32),
    serialNumber: (r.serialNumber || '').slice(0, 64),
    condition: (r.condition || '').slice(0, 200),
    problemDescription: (r.problemDescription || 'General service').slice(0, 600),
    technicianId: (r.technicianId || '').slice(0, 128),
    technicianName: (r.technicianName || '').slice(0, 100),
    repairDescription: (r.repairDescription || '').slice(0, 600),
    partsCost: Math.max(0, Number(r.partsCost) || 0),
    repairExpense: Math.max(0, Number(r.repairExpense) || 0),
    servicePrice: Math.max(0, Number(r.servicePrice) || 0),
    technicianCommission: Math.max(0, Number(r.technicianCommission) || 0),
    advancePayment: Math.max(0, Number(r.advancePayment) || 0),
    paidAmount: Math.max(0, Number(r.paidAmount) || 0),
    remainingBalance: Math.max(0, Number(r.remainingBalance) || 0),
    expectedDeliveryDate: (r.expectedDeliveryDate || '').slice(0, 32),
    status: r.status,
    warrantyDays: Math.max(0, Math.floor(Number(r.warrantyDays) || 0)),
  };
}

export function buildPublicTrackingSyncPayload(
  r: Pick<
    RepairOrder,
    'repairNumber' | 'deviceBrand' | 'deviceModel' | 'status' | 'expectedDeliveryDate'
  >,
  branchName?: string,
) {
  return {
    repairNumber: r.repairNumber.trim(),
    deviceBrand: (r.deviceBrand || '').trim().slice(0, 60) || 'Mobile',
    deviceModel: (r.deviceModel || '').trim().slice(0, 80) || 'Device',
    status: normalizeSoftwareStatus(r.status),
    expectedDeliveryDate: (r.expectedDeliveryDate || '').trim().slice(0, 32) || 'TBD',
    branchName: (branchName || '').trim().slice(0, 100) || 'Main Branch',
    orderType: 'repair' as const,
  };
}

export function buildSoftwarePublicTrackingSyncPayload(
  o: Pick<SoftwareOrder, 'orderNumber' | 'deviceBrand' | 'deviceModel' | 'completionStatus'>,
  branchName?: string,
) {
  return {
    repairNumber: o.orderNumber.trim(),
    deviceBrand: (o.deviceBrand || '').trim().slice(0, 60) || 'Mobile',
    deviceModel: (o.deviceModel || '').trim().slice(0, 80) || 'Device',
    status: normalizeSoftwareStatus(o.completionStatus),
    expectedDeliveryDate: 'TBD',
    branchName: (branchName || '').trim().slice(0, 100) || 'Main Branch',
    orderType: 'software' as const,
  };
}


export function buildSoftwarePayload(o: SoftwareOrder): Record<string, unknown> {
  return {
    orderNumber: o.orderNumber.slice(0, 40),
    branchId: o.branchId,
    customerId: o.customerId || 'cust-walkin',
    customerName: (o.customerName || 'Walk-in Customer').slice(0, 120),
    customerPhone: (o.customerPhone || '').slice(0, 40),
    deviceBrand: (o.deviceBrand || 'Other').slice(0, 60),
    deviceModel: (o.deviceModel || 'Device').slice(0, 80),
    imei: (o.imei || '').slice(0, 32),
    category: (o.category || 'Software').slice(0, 80),
    description: (o.description || '').slice(0, 400),
    technicianId: (o.technicianId || '').slice(0, 128),
    technicianName: (o.technicianName || '').slice(0, 100),
    serviceCost: Math.max(0, Number(o.serviceCost) || 0),
    sellingPrice: Math.max(0, Number(o.sellingPrice) || 0),
    employeeCommission: Math.max(0, Number(o.employeeCommission) || 0),
    paidAmount: Math.max(0, Number(o.paidAmount) || 0),
    paymentStatus: o.paymentStatus,
    completionStatus: o.completionStatus,
  };
}

export function buildSalePayload(s: SaleOrder): Record<string, unknown> {
  return {
    invoiceNumber: s.invoiceNumber.slice(0, 40),
    branchId: s.branchId,
    ...(s.customerId ? { customerId: s.customerId.slice(0, 128) } : {}),
    customerName: (s.customerName || 'Walk-in Customer').slice(0, 120),
    subtotal: Math.max(0, Number(s.subtotal) || 0),
    discount: Math.max(0, Number(s.discount) || 0),
    loyaltyRedeemedPoints: Math.max(0, Number(s.loyaltyRedeemedPoints) || 0),
    loyaltyDiscountAmount: Math.max(0, Number(s.loyaltyDiscountAmount) || 0),
    taxAmount: Math.max(0, Number(s.taxAmount) || 0),
    total: Math.max(0, Number(s.total) || 0),
    costOfGoods: Math.max(0, Number(s.costOfGoods) || 0),
    paidAmount: Math.max(0, Number(s.paidAmount) || 0),
    paymentMethod: s.paymentMethod,
    status: s.status,
    ...(s.employeeId ? { employeeId: s.employeeId.slice(0, 128) } : {}),
  };
}

export function buildWarrantyPayload(w: WarrantyRecord): Record<string, unknown> {
  const safeImei = (w.imei || '').trim().length >= 4 ? w.imei.trim() : w.receiptNumber;
  return {
    receiptNumber: w.receiptNumber.slice(0, 40),
    sourceType: w.sourceType,
    sourceId: (w.sourceId || 'manual').slice(0, 128),
    imei: safeImei.slice(0, 32),
    customerId: (w.customerId || 'manual').slice(0, 128),
    customerName: (w.customerName || '').slice(0, 120),
    deviceOrItem: (w.deviceOrItem || '').slice(0, 140),
    branchId: w.branchId,
    startDate: w.startDate.slice(0, 32),
    durationDays: Math.max(0, Math.floor(Number(w.durationDays) || 0)),
    expirationDate: w.expirationDate.slice(0, 32),
    conditions: (w.conditions || '').slice(0, 400),
    status: w.status,
  };
}

export function buildExpensePayload(ex: ExpenseRecord, employeeId?: string): Record<string, unknown> {
  return {
    branchId: ex.branchId,
    department: ex.department,
    category: (ex.category || 'General').slice(0, 80),
    description: (ex.description || 'Expense').slice(0, 240),
    amount: Math.max(0.01, Number(ex.amount) || 0.01),
    paymentMethod: ex.paymentMethod,
    ...(employeeId ? { employeeId: employeeId.slice(0, 128) } : {}),
    date: ex.date.slice(0, 32),
  };
}

export function buildShiftPayload(sh: CashShift): Record<string, unknown> {
  const cashSales = roundTwo(
    sh.movements
      .filter(
        (m) =>
          m.type === 'sale_cash' ||
          m.type === 'repair_cash' ||
          m.type === 'software_cash' ||
          m.type === 'debt_in',
      )
      .reduce((s, m) => s + m.amount, 0),
  );
  const cashWithdrawals = roundTwo(
    sh.movements
      .filter(
        (m) =>
          m.type === 'withdrawal' ||
          m.type === 'supplier_out' ||
          m.type === 'expense_cash',
      )
      .reduce((s, m) => s + m.amount, 0),
  );
  const expectedBalance = computeShiftExpectedBalance(sh);
  return {
    branchId: sh.branchId,
    employeeId: sh.employeeId,
    employeeName: (sh.employeeName || '').slice(0, 100),
    openingBalance: Math.max(0, Number(sh.openingBalance) || 0),
    cashSales,
    cashDeposits: Math.max(0, Number(sh.cashDeposits) || 0),
    cashWithdrawals,
    expectedBalance,
    ...(sh.actualBalance !== undefined ? { actualBalance: Number(sh.actualBalance) } : {}),
    ...(sh.difference !== undefined ? { difference: Number(sh.difference) } : {}),
    status: sh.status,
    ...(sh.notes ? { notes: sh.notes.slice(0, 400) } : {}),
  };
}
