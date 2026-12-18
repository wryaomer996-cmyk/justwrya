import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildBranchPayload,
  buildCustomerPayload,
  buildEmployeePayload,
  buildExpensePayload,
  buildInventoryPayload,
  buildPublicTrackingSyncPayload,
  buildRepairPayload,
  buildSalePayload,
  buildShiftPayload,
  buildSoftwarePayload,
  buildSoftwarePublicTrackingSyncPayload,
  buildSupplierPayload,
  buildWarrantyPayload,
  computeShiftExpectedBalance,
  enqueueMutation,
  filterSyncedQueue,
  formatRepairNumber,
  formatSoftwareOrderNumber,
  getShopDocIdForUser,
  isBootstrappedOwnerEmail,
  isFirestoreOfflineError,
  reconcileCollection,
  shouldAttachShopSubcollections,
} from './syncQueue';
import { ROLE_PERMISSION_PRESETS } from '../data/seedData';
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

test('enqueueMutation coalesces duplicate (collection, docId) mutations in place', () => {
  const initial: SyncMutation[] = [];
  const q1 = enqueueMutation(initial, {
    id: 'm1',
    collection: 'repairs',
    docId: 'rep-1',
    action: 'upsert',
    payload: { status: 'Received' },
  });
  assert.equal(q1.length, 1);

  const q2 = enqueueMutation(q1, {
    id: 'm2',
    collection: 'repairs',
    docId: 'rep-1',
    action: 'upsert',
    payload: { status: 'Completed' },
  });
  assert.equal(q2.length, 1);
  assert.equal(q2[0].action, 'upsert');
  assert.deepEqual(q2[0].payload, { status: 'Completed' });

  const q3 = enqueueMutation(q2, {
    id: 'm3',
    collection: 'customers',
    docId: 'rep-1',
    action: 'upsert',
    payload: { name: 'Azad' },
  });
  assert.equal(q3.length, 2);
});

test('computeShiftExpectedBalance sums inflows and subtracts cash outflows accurately', () => {
  const shift: CashShift = {
    id: 'sh-1',
    branchId: 'branch-erbil',
    employeeId: 'emp-1',
    employeeName: 'Brwa',
    openedAt: '2026-12-16T08:00:00.000Z',
    openingBalance: 100,
    cashDeposits: 25,
    cashWithdrawals: 60,
    status: 'Open',
    notes: '',
    movements: [
      { id: '1', type: 'opening', amount: 100, description: 'Open', employeeName: 'Brwa', branchId: 'branch-erbil', at: '2026-12-16T08:00:00Z' },
      { id: '2', type: 'repair_cash', amount: 80, description: 'Rep', employeeName: 'Brwa', branchId: 'branch-erbil', at: '2026-12-16T09:00:00Z' },
      { id: '3', type: 'software_cash', amount: 30, description: 'SW', employeeName: 'Brwa', branchId: 'branch-erbil', at: '2026-12-16T09:30:00Z' },
      { id: '4', type: 'sale_cash', amount: 40, description: 'POS', employeeName: 'Brwa', branchId: 'branch-erbil', at: '2026-12-16T10:00:00Z' },
      { id: '5', type: 'debt_in', amount: 25, description: 'Debt', employeeName: 'Brwa', branchId: 'branch-erbil', at: '2026-12-16T10:30:00Z' },
      { id: '6', type: 'deposit', amount: 10, description: 'Dep', employeeName: 'Brwa', branchId: 'branch-erbil', at: '2026-12-16T11:00:00Z' },
      { id: '7', type: 'withdrawal', amount: 20, description: 'With', employeeName: 'Brwa', branchId: 'branch-erbil', at: '2026-12-16T11:30:00Z' },
      { id: '8', type: 'supplier_out', amount: 25, description: 'Sup', employeeName: 'Brwa', branchId: 'branch-erbil', at: '2026-12-16T12:00:00Z' },
      { id: '9', type: 'expense_cash', amount: 15, description: 'Exp', employeeName: 'Brwa', branchId: 'branch-erbil', at: '2026-12-16T12:30:00Z' },
    ],
  };

  assert.equal(computeShiftExpectedBalance(shift), 225);

  const shiftPayload = buildShiftPayload(shift);
  assert.equal(shiftPayload.cashSales, 175);
  assert.equal(shiftPayload.cashWithdrawals, 60);
  assert.equal(shiftPayload.expectedBalance, 225);
});

test('Firestore payload builders obey schema allowlists and minimum constraints', () => {
  const branch: Branch = {
    id: 'b1',
    name: 'Erbil',
    city: 'Erbil',
    phone: '',
    address: '',
    isMain: true,
  };
  assert.deepEqual(Object.keys(buildBranchPayload(branch)).sort(), [
    'address',
    'city',
    'isMain',
    'name',
    'phone',
  ]);

  const employee: Employee = {
    id: 'e1',
    name: 'Azad',
    email: 'azad@shop.test',
    phone: '07501112233',
    role: 'Repair Technician',
    branchId: 'b1',
    commissionRate: 15,
    permissions: ROLE_PERMISSION_PRESETS['Repair Technician'],
    active: true,
  };
  const empPayload = buildEmployeePayload(employee);
  assert.equal('phone' in empPayload, false);

  const customer: Customer = {
    id: 'c1',
    name: 'Kawa',
    phone: '',
    notes: '',
    loyaltyPoints: 0,
    totalEarnedPoints: 0,
    totalRedeemedPoints: 0,
    outstandingDebt: 15,
    createdAt: '2026-12-16T00:00:00Z',
  };
  const custPayload = buildCustomerPayload(customer);
  assert.equal(custPayload.phone, 'N/A');

  const supplier: Supplier = {
    id: 's1',
    name: 'Hemn',
    company: 'Parts Co',
    phone: '',
    outstandingDebt: 50,
    notes: '',
    createdAt: '2026-12-16T00:00:00Z',
  };
  assert.equal(buildSupplierPayload(supplier).phone, 'N/A');

  const inv: InventoryItem = {
    id: 'i1',
    sku: 'SKU-1',
    barcode: 'ACC0001',
    name: 'OLED Screen',
    category: 'Spare Parts',
    itemType: 'spare_part',
    branchId: 'b1',
    purchasePrice: 40,
    sellingPrice: 60,
    quantity: 5,
    minStock: 2,
    damagedCount: 0,
    updatedAt: '2026-12-16T00:00:00Z',
  };
  const invPayload = buildInventoryPayload(inv);
  assert.equal(Number.isInteger(invPayload.quantity), true);

  const repair: RepairOrder = {
    id: 'r1',
    repairNumber: 'REP-2026-1001',
    branchId: 'b1',
    customerId: 'c1',
    customerName: 'Kawa',
    customerPhone: '',
    deviceBrand: 'Apple',
    deviceModel: 'iPhone 13',
    imei: '',
    serialNumber: '',
    condition: '',
    problemDescription: 'Cracked screen',
    devicePhotos: [],
    technicianId: 'e1',
    technicianName: 'Azad',
    repairDescription: 'Replaced OLED',
    sparePartsUsed: [],
    partsCost: 40,
    repairExpense: 0,
    servicePrice: 90,
    technicianCommission: 10,
    advancePayment: 30,
    paidAmount: 30,
    remainingBalance: 60,
    expectedDeliveryDate: '2026-12-17',
    status: 'In Progress',
    warrantyDays: 30,
    history: [],
    createdAt: '2026-12-16T00:00:00Z',
    updatedAt: '2026-12-16T00:00:00Z',
  };
  const repPayload = buildRepairPayload(repair);
  assert.equal('devicePhotos' in repPayload, false);
  assert.equal(repPayload.remainingBalance, 60);

  const sw: SoftwareOrder = {
    id: 'sw1',
    orderNumber: 'SW-2026-1001',
    branchId: 'b1',
    customerId: 'c1',
    customerName: 'Kawa',
    customerPhone: '',
    deviceBrand: 'Samsung',
    deviceModel: 'S24',
    imei: '',
    category: 'FRP Bypass',
    description: 'FRP',
    technicianId: 'e1',
    technicianName: 'Azad',
    serviceCost: 5,
    sellingPrice: 25,
    employeeCommission: 5,
    paidAmount: 10,
    paymentStatus: 'Partial',
    completionStatus: 'Pending',
    createdAt: '2026-12-16T00:00:00Z',
    updatedAt: '2026-12-16T00:00:00Z',
  };
  assert.equal(buildSoftwarePayload(sw).sellingPrice, 25);

  const sale: SaleOrder = {
    id: 'pos1',
    invoiceNumber: 'INV-2026-1001',
    branchId: 'b1',
    customerName: 'Walk-in Customer',
    items: [],
    subtotal: 20,
    discount: 0,
    loyaltyRedeemedPoints: 0,
    loyaltyDiscountAmount: 0,
    taxAmount: 0,
    total: 20,
    costOfGoods: 10,
    paidAmount: 20,
    paymentMethod: 'Cash',
    status: 'Completed',
    returnedAmount: 0,
    returnedCost: 0,
    employeeId: 'e1',
    employeeName: 'Brwa',
    createdAt: '2026-12-16T00:00:00Z',
  };
  assert.equal('items' in buildSalePayload(sale), false);

  const warranty: WarrantyRecord = {
    id: 'w1',
    receiptNumber: 'WR-2026-1001',
    sourceType: 'manual',
    sourceId: 'manual',
    imei: '12',
    customerId: 'manual',
    customerName: 'Kawa',
    deviceOrItem: 'iPhone 13',
    branchId: 'b1',
    startDate: '2026-12-16',
    durationDays: 90,
    expirationDate: '2027-03-16',
    conditions: 'Standard',
    status: 'Active',
    createdAt: '2026-12-16T00:00:00Z',
  };
  const warPayload = buildWarrantyPayload(warranty);
  assert.equal(String(warPayload.imei).length >= 4, true);

  const exp: ExpenseRecord = {
    id: 'ex1',
    branchId: 'b1',
    department: 'Shared',
    category: 'Rent',
    description: 'Shop Rent',
    amount: 0,
    paymentMethod: 'Cash',
    employeeName: 'Brwa',
    date: '2026-12-16',
    createdAt: '2026-12-16T00:00:00Z',
  };
  assert.equal(buildExpensePayload(exp, 'e1').amount, 0.01);
});

test('getShopDocIdForUser keeps main-shop for owner and isolates other verified accounts', () => {
  assert.equal(isBootstrappedOwnerEmail('brwaomar08@gmail.com'), true);
  assert.equal(isBootstrappedOwnerEmail('BRWAOMAR08@gmail.com '), true);
  assert.equal(isBootstrappedOwnerEmail('wrya.00056305@gmail.com'), false);

  assert.equal(
    getShopDocIdForUser({ uid: 'ownerUid123', email: 'brwaomar08@gmail.com' }),
    'main-shop',
  );
  assert.equal(
    getShopDocIdForUser({ uid: 'N1pEDgZFRRPgHpmBd4NieOn7GCk2', email: 'wrya.00056305@gmail.com' }),
    'shop-N1pEDgZFRRPgHpmBd4NieOn7GCk2',
  );
  assert.equal(
    getShopDocIdForUser({ uid: 'bad/uid..chars', email: 'other@example.com' }),
    'shop-baduidchars',
  );
});

test('shouldAttachShopSubcollections waits until shop doc is confirmed when online or pending', () => {
  // Missing doc never attaches
  assert.equal(shouldAttachShopSubcollections(false, false, false, true), false);
  assert.equal(shouldAttachShopSubcollections(false, false, true, false), false);
  // Pending optimistic local write never attaches (prevents Listen-vs-Write permission race)
  assert.equal(shouldAttachShopSubcollections(true, true, true, true), false);
  assert.equal(shouldAttachShopSubcollections(true, true, false, true), false);
  assert.equal(shouldAttachShopSubcollections(true, true, true, false), false);
  // Online cached snapshot waits for server confirmation
  assert.equal(shouldAttachShopSubcollections(true, false, true, true), false);
  // Confirmed server snapshot attaches online
  assert.equal(shouldAttachShopSubcollections(true, false, false, true), true);
  // Confirmed (non-pending) cached snapshot attaches while offline
  assert.equal(shouldAttachShopSubcollections(true, false, true, false), true);
});

test('formatRepairNumber adds tenant suffix for non-owner users to avoid publicTracking collisions', () => {
  assert.equal(
    formatRepairNumber('2026', 1001, { uid: 'ownerUid123', email: 'brwaomar08@gmail.com' }),
    'REP-2026-1001',
  );
  assert.equal(formatRepairNumber('2026', 1001, null), 'REP-2026-1001');
  assert.equal(
    formatRepairNumber('2026', 1001, {
      uid: 'N1pEDgZFRRPgHpmBd4NieOn7GCk2',
      email: 'wrya.00056305@gmail.com',
    }),
    'REP-2026-1001-N1PE',
  );
});

test('reconcileCollection syncs remote adds/deletes while preserving unsynced local mutations', () => {
  const cloud = [
    { id: 'r1', label: 'cloud-r1-updated' },
    { id: 'r3', label: 'cloud-r3-new' },
  ];
  const local = [
    { id: 'r1', label: 'local-r1-old' },
    { id: 'r2', label: 'local-r2-deleted-remotely' },
    { id: 'r4', label: 'local-r4-unsynced' },
  ];
  const queue: SyncMutation[] = [
    { id: 'sync-r4', collection: 'repairs', docId: 'r4', action: 'upsert', payload: {}, createdAt: 't1', retries: 0 },
    { id: 'sync-r3', collection: 'repairs', docId: 'r3', action: 'delete', payload: {}, createdAt: 't2', retries: 0 },
  ];

  const merged = reconcileCollection(cloud, local, queue, 'repairs');
  assert.deepEqual(merged, [
    { id: 'r1', label: 'cloud-r1-updated' },
    { id: 'r4', label: 'local-r4-unsynced' },
  ]);

  // Preserves default branches/employees only when preserveLocalWhenCloudEmpty is true
  const fallbackBranches = reconcileCollection([], [{ id: 'b1', name: 'Main' }], [], 'branches', true);
  assert.equal(fallbackBranches.length, 1);

  const clearedRepairs = reconcileCollection([], [{ id: 'r1', label: 'old' }], [], 'repairs', false);
  assert.equal(clearedRepairs.length, 0);
});

test('filterSyncedQueue preserves items created or updated while a flush was in flight', () => {
  const attempted: SyncMutation[] = [
    { id: 'm1', collection: 'repairs', docId: 'r1', action: 'upsert', payload: {}, createdAt: '2026-01-01T00:00:00Z', retries: 0 },
    { id: 'm2', collection: 'repairs', docId: 'r2', action: 'upsert', payload: {}, createdAt: '2026-01-01T00:00:00Z', retries: 0 },
    { id: 'm3', collection: 'repairs', docId: 'r3', action: 'upsert', payload: {}, createdAt: '2026-01-01T00:00:00Z', retries: 0 },
  ];
  // m1 succeeded, m2 failed, m3 succeeded (but was edited concurrently before flush returned)
  const remaining: SyncMutation[] = [{ ...attempted[1], retries: 1 }];
  const current: SyncMutation[] = [
    attempted[0],
    attempted[1],
    { ...attempted[2], createdAt: '2026-01-01T00:00:05Z' },
    { id: 'm4', collection: 'customers', docId: 'c1', action: 'upsert', payload: {}, createdAt: '2026-01-01T00:00:06Z', retries: 0 },
  ];

  const next = filterSyncedQueue(current, attempted, remaining);
  assert.deepEqual(
    next.map((m) => m.id),
    ['m2', 'm3', 'm4'],
  );
});

test('buildPublicTrackingSyncPayload guarantees non-empty Firestore rule fields', () => {
  const payload = buildPublicTrackingSyncPayload(
    {
      repairNumber: ' REP-2026-1001 ',
      deviceBrand: '',
      deviceModel: '   ',
      status: 'Completed',
      expectedDeliveryDate: '',
    },
    '',
  );
  assert.deepEqual(payload, {
    repairNumber: 'REP-2026-1001',
    deviceBrand: 'Mobile',
    deviceModel: 'Device',
    status: 'Completed',
    expectedDeliveryDate: 'TBD',
    branchName: 'Main Branch',
    orderType: 'repair',
  });
});

test('formatSoftwareOrderNumber adds tenant suffix for non-owner users to avoid publicTracking collisions', () => {
  assert.equal(
    formatSoftwareOrderNumber('2026', 301, { uid: 'ownerUid123', email: 'brwaomar08@gmail.com' }),
    'SW-2026-301',
  );
  assert.equal(formatSoftwareOrderNumber('2026', 301, null), 'SW-2026-301');
  assert.equal(
    formatSoftwareOrderNumber('2026', 301, {
      uid: 'N1pEDgZFRRPgHpmBd4NieOn7GCk2',
      email: 'wrya.00056305@gmail.com',
    }),
    'SW-2026-301-N1PE',
  );
});

test('buildSoftwarePublicTrackingSyncPayload sets defaults, orderType software, and excludes PII', () => {
  const payload = buildSoftwarePublicTrackingSyncPayload(
    {
      orderNumber: ' SW-2026-301 ',
      deviceBrand: '',
      deviceModel: '   ',
      completionStatus: 'Pending',
      customerName: 'Karwan Ali',
      customerPhone: '07509876543',
      sellingPrice: 20,
    } as SoftwareOrder,
    '',
  );
  assert.deepEqual(payload, {
    repairNumber: 'SW-2026-301',
    deviceBrand: 'Mobile',
    deviceModel: 'Device',
    status: 'Pending',
    expectedDeliveryDate: 'TBD',
    branchName: 'Main Branch',
    orderType: 'software',
  });
  assert.equal('customerName' in payload, false);
  assert.equal('customerPhone' in payload, false);
  assert.equal('sellingPrice' in payload, false);
});

test('isFirestoreOfflineError detects offline/unavailable errors without masking permission or quota errors', () => {
  assert.equal(
    isFirestoreOfflineError({ code: 'unavailable', message: 'Failed to get document because the client is offline.' }),
    true,
  );
  assert.equal(
    isFirestoreOfflineError({ code: 'firestore/unavailable', message: 'The operation was aborted.' }),
    true,
  );
  assert.equal(
    isFirestoreOfflineError(new Error('Failed to get document because the client is offline.')),
    true,
  );
  assert.equal(
    isFirestoreOfflineError(new Error('Could not reach Cloud Firestore backend.')),
    true,
  );
  assert.equal(
    isFirestoreOfflineError(new Error('TypeError: Failed to fetch')),
    true,
  );
  assert.equal(
    isFirestoreOfflineError({ code: 'permission-denied', message: 'Missing or insufficient permissions.' }),
    false,
  );
  assert.equal(
    isFirestoreOfflineError({ code: 'permission-denied', message: 'client is offline' }),
    false,
  );
  assert.equal(
    isFirestoreOfflineError({ code: 'resource-exhausted', message: 'Quota exceeded.' }),
    false,
  );
  assert.equal(
    isFirestoreOfflineError({ code: 'invalid-argument', message: 'Invalid field' }),
    false,
  );
  assert.equal(isFirestoreOfflineError(null), false);
  assert.equal(isFirestoreOfflineError(undefined), false);
});
