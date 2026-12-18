import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Banknote,
  BarChart3,
  Boxes,
  Building2,
  Cpu,
  LayoutDashboard,
  LogIn,
  LogOut,
  Menu,
  Moon,
  QrCode,
  RefreshCw,
  Settings,
  ShieldCheck,
  ShoppingBag,
  Sun,
  Users,
  WifiOff,
  Wrench,
  X,
} from 'lucide-react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import {
  auth,
  completeGoogleRedirectSignIn,
  logOut,
  signInWithGoogle,
} from './firebase';
import type {
  EmployeeRole,
  ERPState,
  InventoryItem,
  PaymentMethod,
  RepairOrder,
  RepairStatus,
  RolePermissions,
  SaleLineItem,
  SaleOrder,
  SoftwareOrder,
  StoreSettings,
  WarrantyRecord,
} from './types/erp';
import { isRTL, TRANSLATIONS } from './i18n/translations';
import {
  calculateLoyaltyPointsEarned,
  calculateLoyaltyRedemptionValue,
  computeFinancialSnapshot,
  computeSaleFromLines,
  hasProcessedTx,
  roundMoney,
  validateStockDeduction,
} from './utils/accounting';
import {
  clearCloudERPData,
  enqueueMutation,
  flushSyncQueueToCloud,
  loadLocalERPState,
  publishPublicRepairTracking,
  pullCloudERPState,
  saveLocalERPState,
  subscribeToCloudERPState,
} from './utils/offlineSync';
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
  buildSupplierPayload,
  buildWarrantyPayload,
  filterSyncedQueue,
  formatRepairNumber,
  getShopDocIdForUser,
} from './utils/syncQueue';
import { createInitialERPState, ROLE_PERMISSION_PRESETS } from './data/seedData';
import { ErrorBoundary } from './components/ErrorBoundary';
import { PWAInstallButton, useOnlineStatus } from './components/PWAInstallButton';
import { DashboardView } from './components/DashboardView';
import { RepairsView } from './components/RepairsView';
import { PublicTrackView } from './components/PublicTrackView';
import { SoftwareView } from './components/SoftwareView';
import { PosView } from './components/PosView';
import { InventoryView } from './components/InventoryView';
import { WarrantyView } from './components/WarrantyView';
import { CustomersDebtsView } from './components/CustomersDebtsView';
import { CashRegisterView } from './components/CashRegisterView';
import { BranchesStaffView } from './components/BranchesStaffView';
import { ReportsView } from './components/ReportsView';
import { SettingsView } from './components/SettingsView';

function getInitialTrackCode(): string | null {
  if (typeof window === 'undefined') return null;
  const params = new URLSearchParams(window.location.search);
  return params.get('track');
}

function ERPShell() {
  const [state, setState] = useState<ERPState>(() => loadLocalERPState());
  const [activeTab, setActiveTab] = useState<string>(() =>
    getInitialTrackCode() ? 'track' : 'dashboard',
  );
  const [publicTrackCode] = useState<string | null>(() => getInitialTrackCode());
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [authUser, setAuthUser] = useState<User | null>(null);
  const [authError, setAuthError] = useState('');
  const isOnline = useOnlineStatus();

  const lang = state.settings.language;
  const t = TRANSLATIONS[lang];
  const rtl = isRTL(lang);

  // Sync HTML dir, lang, and .dark class cleanly
  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = rtl ? 'rtl' : 'ltr';
    if (state.settings.theme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [lang, rtl, state.settings.theme]);

  const stateRef = useRef(state);
  useEffect(() => {
    stateRef.current = state;
    saveLocalERPState(state);
  }, [state]);

  // Listen to Firebase Auth state and finalize any pending redirect sign-in
  useEffect(() => {
    let active = true;
    completeGoogleRedirectSignIn().catch((e) => {
      if (!active) return;
      setAuthError(e instanceof Error ? e.message : 'Google sign-in failed.');
    });
    const unsubscribe = onAuthStateChanged(auth, (u) => {
      setAuthUser(u);
      if (u) setAuthError('');
    });
    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  const syncInFlightRef = useRef(false);
  const syncAgainRef = useRef(false);

  const syncPendingQueue = useCallback(async () => {
    const user = auth.currentUser;
    if (!user || !user.emailVerified || !navigator.onLine) return;
    if (syncInFlightRef.current) {
      syncAgainRef.current = true;
      return;
    }
    const snapshotState = stateRef.current;
    const attemptedQueue = snapshotState.pendingSyncQueue;
    if (attemptedQueue.length === 0) return;

    syncInFlightRef.current = true;
    try {
      const res = await flushSyncQueueToCloud(snapshotState);
      setAuthError('');
      if (res.syncedCount > 0) {
        setState((prev) => ({
          ...prev,
          pendingSyncQueue: filterSyncedQueue(prev.pendingSyncQueue, attemptedQueue, res.remainingQueue),
          lastSyncedAt: res.syncedAt,
        }));
      }
    } catch {
      setAuthError('Cloud sync could not complete. Your changes remain saved locally.');
    } finally {
      syncInFlightRef.current = false;
      if (
        syncAgainRef.current &&
        auth.currentUser?.emailVerified &&
        navigator.onLine &&
        stateRef.current.pendingSyncQueue.length > 0
      ) {
        syncAgainRef.current = false;
        void syncPendingQueue();
      }
    }
  }, []);

  const handleSyncNow = useCallback(async () => {
    const user = auth.currentUser;
    if (!user || !user.emailVerified || !navigator.onLine) return;
    await syncPendingQueue();
    try {
      const merged = await pullCloudERPState(stateRef.current);
      if (merged) {
        setState(merged);
      }
      setAuthError('');
    } catch {
      setAuthError('Cloud sync could not complete. Your changes remain saved locally.');
    }
  }, [syncPendingQueue]);

  const authUid = authUser?.uid ?? null;
  const authEmail = authUser?.email ?? null;
  const authVerified = Boolean(authUser?.emailVerified);
  const isStandaloneTrack = publicTrackCode !== null;

  // Live real-time Firestore subscription across all devices signed into the same shop account
  useEffect(() => {
    if (!authUid || !authVerified || isStandaloneTrack) return;
    return subscribeToCloudERPState(
      { uid: authUid, email: authEmail, emailVerified: authVerified },
      (updater) => setState(updater),
      () => {
        setAuthError('Live sync paused due to a permissions or network issue. Changes remain saved locally.');
      },
    );
  }, [authUid, authEmail, authVerified, isStandaloneTrack]);

  // Flush pending local mutations immediately whenever queued, edited, online, or signed in
  const pendingQueueSignature = useMemo(
    () => state.pendingSyncQueue.map((q) => `${q.id}:${q.createdAt}`).join('|'),
    [state.pendingSyncQueue],
  );

  useEffect(() => {
    if (!authUid || !authVerified || !isOnline || isStandaloneTrack || !pendingQueueSignature) return;
    syncPendingQueue().catch(() => {});
  }, [authUid, authVerified, isOnline, isStandaloneTrack, pendingQueueSignature, syncPendingQueue]);

  const activeEmployee = useMemo(
    () =>
      state.employees.find((e) => e.id === state.activeEmployeeId) ||
      state.employees[0],
    [state.employees, state.activeEmployeeId],
  );

  const snapshot = useMemo(
    () => computeFinancialSnapshot(state, state.activeBranchId),
    [state],
  );

  const mutateState = (updater: (prev: ERPState) => ERPState) => {
    setState((prev) => updater(prev));
  };

  // --- Handlers ---
  const handleCreateRepair: React.ComponentProps<typeof RepairsView>['onCreateRepair'] = (
    payload,
  ) => {
    const txId = `rep-${Date.now()}`;
    if (hasProcessedTx(state.processedTxIds, txId)) {
      return { ok: false, error: 'Duplicate transaction prevented.' };
    }

    let partsCost = 0;
    const sparePartsUsed: RepairOrder['sparePartsUsed'] = [];
    if (payload.partItemId) {
      const check = validateStockDeduction(
        state.inventory,
        [{ itemId: payload.partItemId, quantity: payload.partQty }],
        activeEmployee.permissions.allowNegativeStockOverride,
      );
      if (!check.ok) return { ok: false, error: check.error };
      const part = state.inventory.find((i) => i.id === payload.partItemId)!;
      partsCost = roundMoney(part.purchasePrice * payload.partQty);
      sparePartsUsed.push({
        itemId: part.id,
        itemName: part.name,
        quantity: payload.partQty,
        unitCost: part.purchasePrice,
      });
    }

    const now = new Date().toISOString();
    const repairNumber = formatRepairNumber(now.slice(0, 4), 1001 + state.repairs.length, authUser);
    const tech = state.employees.find((e) => e.id === payload.technicianId) || activeEmployee;
    const commission = roundMoney((payload.servicePrice * tech.commissionRate) / 100);
    const remainingBalance = roundMoney(Math.max(0, payload.servicePrice - payload.advancePayment));

    let customerId = payload.customerId;
    const newCustomers = [...state.customers];
    const cleanPhone = payload.customerPhone.trim();
    const cleanName = payload.customerName.trim() || 'Walk-in Customer';
    if (!customerId) {
      const existingCust = cleanPhone
        ? newCustomers.find((c) => c.phone === cleanPhone)
        : newCustomers.find((c) => c.name.toLowerCase() === cleanName.toLowerCase());
      if (existingCust) {
        customerId = existingCust.id;
      } else if (cleanPhone || cleanName !== 'Walk-in Customer' || remainingBalance > 0) {
        customerId = `cust-${Date.now()}`;
        newCustomers.push({
          id: customerId,
          name: cleanName,
          phone: cleanPhone || 'N/A',
          notes: 'Registered via Repair intake',
          loyaltyPoints: 0,
          totalEarnedPoints: 0,
          totalRedeemedPoints: 0,
          outstandingDebt: 0,
          createdAt: now,
        });
      } else {
        customerId = 'cust-walkin';
      }
    }

    const repair: RepairOrder = {
      id: txId,
      repairNumber,
      branchId: payload.branchId,
      customerId,
      customerName: payload.customerName,
      customerPhone: payload.customerPhone,
      deviceBrand: payload.deviceBrand,
      deviceModel: payload.deviceModel,
      imei: payload.imei,
      serialNumber: payload.serialNumber,
      condition: payload.condition,
      problemDescription: payload.problemDescription,
      devicePhotos: payload.devicePhotos,
      technicianId: tech.id,
      technicianName: tech.name,
      repairDescription: payload.repairDescription,
      sparePartsUsed,
      partsCost,
      repairExpense: payload.repairExpense,
      servicePrice: payload.servicePrice,
      technicianCommission: commission,
      advancePayment: payload.advancePayment,
      paidAmount: payload.advancePayment,
      remainingBalance,
      expectedDeliveryDate: payload.expectedDeliveryDate,
      status: 'Received',
      warrantyDays: payload.warrantyDays,
      history: [{ status: 'Received', note: 'Intake registered', at: now, by: activeEmployee.name }],
      createdAt: now,
      updatedAt: now,
    };

    const branchName = state.branches.find((b) => b.id === payload.branchId)?.name || 'Main Branch';

    mutateState((prev) => {
      const updatedCustomers = newCustomers.map((c) =>
        c.id === customerId
          ? { ...c, outstandingDebt: roundMoney(c.outstandingDebt + remainingBalance) }
          : c,
      );
      const updatedInventory = prev.inventory.map((inv) => {
        const used = sparePartsUsed.find((sp) => sp.itemId === inv.id);
        return used ? { ...inv, quantity: inv.quantity - used.quantity, updatedAt: now } : inv;
      });
      const movements = sparePartsUsed.map((sp) => ({
        id: `mov-${Date.now()}-${sp.itemId}`,
        itemId: sp.itemId,
        itemName: sp.itemName,
        branchId: payload.branchId,
        type: 'repair_use' as const,
        quantityDelta: -sp.quantity,
        unitCost: sp.unitCost,
        referenceId: repairNumber,
        employeeName: activeEmployee.name,
        note: `Spare part assigned to ${repairNumber}`,
        createdAt: now,
      }));
      const warranties =
        payload.warrantyDays > 0 && payload.imei
          ? [
              {
                id: `war-${Date.now()}`,
                receiptNumber: `WAR-${now.slice(0, 4)}-${9001 + prev.warranties.length}`,
                sourceType: 'repair' as const,
                sourceId: repair.id,
                imei: payload.imei,
                customerId: customerId!,
                customerName: payload.customerName,
                deviceOrItem: `${payload.deviceBrand} ${payload.deviceModel} · Repair`,
                branchId: payload.branchId,
                startDate: now.slice(0, 10),
                durationDays: payload.warrantyDays,
                expirationDate: new Date(Date.now() + payload.warrantyDays * 86400000)
                  .toISOString()
                  .slice(0, 10),
                conditions: prev.settings.warrantyConditions,
                status: 'Active' as const,
                createdAt: now,
              },
              ...prev.warranties,
            ]
          : prev.warranties;

      const updatedShifts = prev.shifts.map((sh) =>
        sh.status === 'Open' && sh.branchId === payload.branchId && payload.advancePayment > 0
          ? {
              ...sh,
              movements: [
                ...sh.movements,
                {
                  id: `smov-${Date.now()}`,
                  type: 'repair_cash' as const,
                  amount: payload.advancePayment,
                  description: `Repair advance ${repairNumber}`,
                  employeeName: activeEmployee.name,
                  branchId: payload.branchId,
                  at: now,
                },
              ],
            }
          : sh,
      );

      let queue = prev.pendingSyncQueue;
      const syncedCustomer = updatedCustomers.find((c) => c.id === customerId);
      if (syncedCustomer && syncedCustomer.id !== 'cust-walkin') {
        queue = enqueueMutation(queue, {
          id: `sync-${syncedCustomer.id}`,
          collection: 'customers',
          docId: syncedCustomer.id,
          action: 'upsert',
          payload: buildCustomerPayload(syncedCustomer),
        });
      }
      for (const sp of sparePartsUsed) {
        const updatedInv = updatedInventory.find((inv) => inv.id === sp.itemId);
        if (updatedInv) {
          queue = enqueueMutation(queue, {
            id: `sync-${updatedInv.id}`,
            collection: 'inventory',
            docId: updatedInv.id,
            action: 'upsert',
            payload: buildInventoryPayload(updatedInv),
          });
        }
      }
      if (warranties.length > prev.warranties.length) {
        const createdWar = warranties[0];
        queue = enqueueMutation(queue, {
          id: `sync-${createdWar.id}`,
          collection: 'warranties',
          docId: createdWar.id,
          action: 'upsert',
          payload: buildWarrantyPayload(createdWar),
        });
      }
      if (payload.advancePayment > 0) {
        const activeShift = updatedShifts.find(
          (sh) => sh.status === 'Open' && sh.branchId === payload.branchId,
        );
        if (activeShift) {
          queue = enqueueMutation(queue, {
            id: `sync-${activeShift.id}`,
            collection: 'shifts',
            docId: activeShift.id,
            action: 'upsert',
            payload: buildShiftPayload(activeShift),
          });
        }
      }
      queue = enqueueMutation(queue, {
        id: `sync-${repair.id}`,
        collection: 'repairs',
        docId: repair.id,
        action: 'upsert',
        payload: buildRepairPayload(repair),
      });
      queue = enqueueMutation(queue, {
        id: `sync-pub-${repair.repairNumber}`,
        collection: 'publicTracking',
        docId: repair.repairNumber,
        action: 'upsert',
        payload: buildPublicTrackingSyncPayload(repair, branchName),
      });

      return {
        ...prev,
        customers: updatedCustomers,
        inventory: updatedInventory,
        stockMovements: [...movements, ...prev.stockMovements],
        repairs: [repair, ...prev.repairs],
        warranties,
        shifts: updatedShifts,
        processedTxIds: [...prev.processedTxIds, txId],
        pendingSyncQueue: queue,
        activityLogs: [
          {
            id: `log-${Date.now()}`,
            branchId: payload.branchId,
            employeeName: activeEmployee.name,
            role: activeEmployee.role,
            action: 'Repair Created',
            department: 'Mobile Repair',
            details: `${repairNumber} · ${payload.deviceBrand} ${payload.deviceModel}`,
            createdAt: now,
          },
          ...prev.activityLogs,
        ],
      };
    });

    publishPublicRepairTracking(repair, branchName).catch(() => {});
    return { ok: true, repair };
  };

  const handleUpdateRepairStatus = (repairId: string, status: RepairStatus) => {
    const now = new Date().toISOString();
    const target = state.repairs.find((r) => r.id === repairId);
    if (!target) return;
    const updatedOrder: RepairOrder = {
      ...target,
      status,
      updatedAt: now,
      history: [
        ...target.history,
        { status, note: `Moved to ${status}`, at: now, by: activeEmployee.name },
      ],
    };
    const branchName = state.branches.find((b) => b.id === target.branchId)?.name || 'Main Branch';

    mutateState((prev) => {
      const q1 = enqueueMutation(prev.pendingSyncQueue, {
        id: `sync-${repairId}`,
        collection: 'repairs',
        docId: repairId,
        action: 'upsert',
        payload: buildRepairPayload(updatedOrder),
      });
      const q2 = enqueueMutation(q1, {
        id: `sync-pub-${updatedOrder.repairNumber}`,
        collection: 'publicTracking',
        docId: updatedOrder.repairNumber,
        action: 'upsert',
        payload: buildPublicTrackingSyncPayload(updatedOrder, branchName),
      });
      return {
        ...prev,
        repairs: prev.repairs.map((r) => (r.id === repairId ? updatedOrder : r)),
        pendingSyncQueue: q2,
      };
    });
    publishPublicRepairTracking(updatedOrder, branchName).catch(() => {});
  };

  const handleUpdateRepairDetails: NonNullable<
    React.ComponentProps<typeof RepairsView>['onUpdateRepairDetails']
  > = (repairId, payload) => {
    const target = state.repairs.find((r) => r.id === repairId);
    if (!target) return { ok: false, error: 'Repair order not found.' };

    let addedPartCost = 0;
    let addedPart: RepairOrder['sparePartsUsed'][number] | null = null;
    if (payload.partItemId) {
      const check = validateStockDeduction(
        state.inventory,
        [{ itemId: payload.partItemId, quantity: payload.partQty }],
        activeEmployee.permissions.allowNegativeStockOverride,
      );
      if (!check.ok) return { ok: false, error: check.error };
      const part = state.inventory.find((i) => i.id === payload.partItemId)!;
      addedPartCost = roundMoney(part.purchasePrice * payload.partQty);
      addedPart = {
        itemId: part.id,
        itemName: part.name,
        quantity: payload.partQty,
        unitCost: part.purchasePrice,
      };
    }

    const now = new Date().toISOString();
    const tech = state.employees.find((e) => e.id === payload.technicianId) || activeEmployee;
    const newPrice = roundMoney(Math.max(0, payload.servicePrice));
    const newRemaining = roundMoney(Math.max(0, newPrice - target.paidAmount));
    const remainingDelta = roundMoney(newRemaining - target.remainingBalance);
    const updatedOrder: RepairOrder = {
      ...target,
      technicianId: tech.id,
      technicianName: tech.name,
      repairDescription: payload.repairDescription,
      sparePartsUsed: addedPart ? [...target.sparePartsUsed, addedPart] : target.sparePartsUsed,
      partsCost: roundMoney(target.partsCost + addedPartCost),
      repairExpense: roundMoney(Math.max(0, payload.repairExpense)),
      servicePrice: newPrice,
      technicianCommission: roundMoney((newPrice * tech.commissionRate) / 100),
      remainingBalance: newRemaining,
      expectedDeliveryDate: payload.expectedDeliveryDate,
      warrantyDays: Math.max(0, Math.floor(payload.warrantyDays)),
      updatedAt: now,
      history: [
        ...target.history,
        {
          status: target.status,
          note: addedPart
            ? `Updated details & added ${addedPart.itemName} ×${addedPart.quantity}`
            : 'Updated repair details',
          at: now,
          by: activeEmployee.name,
        },
      ],
    };
    const branchName = state.branches.find((b) => b.id === target.branchId)?.name || 'Main Branch';

    mutateState((prev) => {
      const updatedInventory = addedPart
        ? prev.inventory.map((inv) =>
            inv.id === addedPart.itemId
              ? { ...inv, quantity: inv.quantity - addedPart.quantity, updatedAt: now }
              : inv,
          )
        : prev.inventory;
      const updatedCustomers =
        remainingDelta !== 0
          ? prev.customers.map((c) =>
              c.id === target.customerId
                ? {
                    ...c,
                    outstandingDebt: roundMoney(Math.max(0, c.outstandingDebt + remainingDelta)),
                  }
                : c,
            )
          : prev.customers;

      let queue = enqueueMutation(prev.pendingSyncQueue, {
        id: `sync-${updatedOrder.id}`,
        collection: 'repairs',
        docId: updatedOrder.id,
        action: 'upsert',
        payload: buildRepairPayload(updatedOrder),
      });
      queue = enqueueMutation(queue, {
        id: `sync-pub-${updatedOrder.repairNumber}`,
        collection: 'publicTracking',
        docId: updatedOrder.repairNumber,
        action: 'upsert',
        payload: buildPublicTrackingSyncPayload(updatedOrder, branchName),
      });
      if (addedPart) {
        const inv = updatedInventory.find((i) => i.id === addedPart.itemId);
        if (inv) {
          queue = enqueueMutation(queue, {
            id: `sync-${inv.id}`,
            collection: 'inventory',
            docId: inv.id,
            action: 'upsert',
            payload: buildInventoryPayload(inv),
          });
        }
      }
      if (remainingDelta !== 0) {
        const cust = updatedCustomers.find((c) => c.id === target.customerId);
        if (cust && cust.id !== 'cust-walkin') {
          queue = enqueueMutation(queue, {
            id: `sync-${cust.id}`,
            collection: 'customers',
            docId: cust.id,
            action: 'upsert',
            payload: buildCustomerPayload(cust),
          });
        }
      }

      return {
        ...prev,
        repairs: prev.repairs.map((r) => (r.id === repairId ? updatedOrder : r)),
        inventory: updatedInventory,
        customers: updatedCustomers,
        stockMovements: addedPart
          ? [
              {
                id: `mov-${Date.now()}-${addedPart.itemId}`,
                itemId: addedPart.itemId,
                itemName: addedPart.itemName,
                branchId: target.branchId,
                type: 'repair_use',
                quantityDelta: -addedPart.quantity,
                unitCost: addedPart.unitCost,
                referenceId: target.repairNumber,
                employeeName: activeEmployee.name,
                note: `Spare part added to ${target.repairNumber}`,
                createdAt: now,
              },
              ...prev.stockMovements,
            ]
          : prev.stockMovements,
        pendingSyncQueue: queue,
      };
    });

    publishPublicRepairTracking(updatedOrder, branchName).catch(() => {});
    return { ok: true };
  };

  const handleCollectRepairPayment = (repairId: string, amount: number) => {
    const now = new Date().toISOString();
    mutateState((prev) => {
      const target = prev.repairs.find((r) => r.id === repairId);
      if (!target) return prev;
      const collect = roundMoney(Math.min(amount, Math.max(0, target.servicePrice - target.paidAmount)));
      if (collect <= 0) return prev;
      const updatedRepair: RepairOrder = {
        ...target,
        paidAmount: roundMoney(target.paidAmount + collect),
        remainingBalance: roundMoney(Math.max(0, target.servicePrice - (target.paidAmount + collect))),
        updatedAt: now,
      };
      const updatedCustomers = prev.customers.map((c) =>
        c.id === target.customerId
          ? { ...c, outstandingDebt: roundMoney(Math.max(0, c.outstandingDebt - collect)) }
          : c,
      );
      const updatedShifts = prev.shifts.map((sh) =>
        sh.status === 'Open' && sh.branchId === target.branchId
          ? {
              ...sh,
              movements: [
                ...sh.movements,
                {
                  id: `smov-${Date.now()}`,
                  type: 'repair_cash' as const,
                  amount: collect,
                  description: `Balance payment ${target.repairNumber}`,
                  employeeName: activeEmployee.name,
                  branchId: target.branchId,
                  at: now,
                },
              ],
            }
          : sh,
      );

      let queue = enqueueMutation(prev.pendingSyncQueue, {
        id: `sync-${updatedRepair.id}`,
        collection: 'repairs',
        docId: updatedRepair.id,
        action: 'upsert',
        payload: buildRepairPayload(updatedRepair),
      });
      const updatedCust = updatedCustomers.find((c) => c.id === target.customerId);
      if (updatedCust && updatedCust.id !== 'cust-walkin') {
        queue = enqueueMutation(queue, {
          id: `sync-${updatedCust.id}`,
          collection: 'customers',
          docId: updatedCust.id,
          action: 'upsert',
          payload: buildCustomerPayload(updatedCust),
        });
      }
      const openShift = updatedShifts.find(
        (sh) => sh.status === 'Open' && sh.branchId === target.branchId,
      );
      if (openShift) {
        queue = enqueueMutation(queue, {
          id: `sync-${openShift.id}`,
          collection: 'shifts',
          docId: openShift.id,
          action: 'upsert',
          payload: buildShiftPayload(openShift),
        });
      }

      return {
        ...prev,
        repairs: prev.repairs.map((r) => (r.id === repairId ? updatedRepair : r)),
        customers: updatedCustomers,
        shifts: updatedShifts,
        pendingSyncQueue: queue,
      };
    });
  };

  const handleCreateSoftware: React.ComponentProps<typeof SoftwareView>['onCreateSoftware'] = (
    payload,
  ) => {
    const now = new Date().toISOString();
    const tech = state.employees.find((e) => e.id === payload.technicianId) || activeEmployee;
    const comm = roundMoney((payload.sellingPrice * tech.commissionRate) / 100);
    const unpaid = roundMoney(Math.max(0, payload.sellingPrice - payload.paidAmount));
    const paymentStatus: SoftwareOrder['paymentStatus'] =
      unpaid <= 0 ? 'Paid' : payload.paidAmount > 0 ? 'Partial' : 'Unpaid';

    let customerId = payload.customerId;
    const newCustomers = [...state.customers];
    const cleanPhone = payload.customerPhone.trim();
    const cleanName = payload.customerName.trim() || 'Walk-in Customer';
    if (!customerId) {
      const existingCust =
        cleanPhone && cleanPhone !== 'N/A'
          ? newCustomers.find((c) => c.phone === cleanPhone)
          : newCustomers.find((c) => c.name.toLowerCase() === cleanName.toLowerCase());
      if (existingCust) {
        customerId = existingCust.id;
      } else if ((cleanPhone && cleanPhone !== 'N/A') || cleanName !== 'Walk-in Customer' || unpaid > 0) {
        customerId = `cust-${Date.now()}`;
        newCustomers.unshift({
          id: customerId,
          name: cleanName,
          phone: cleanPhone || 'N/A',
          notes: 'Registered via Software service',
          loyaltyPoints: 0,
          totalEarnedPoints: 0,
          totalRedeemedPoints: 0,
          outstandingDebt: 0,
          createdAt: now,
        });
      } else {
        customerId = 'cust-walkin';
      }
    }

    const newOrder: SoftwareOrder = {
      id: `soft-${Date.now()}`,
      orderNumber: `SW-${now.slice(0, 4)}-${301 + state.softwareOrders.length}`,
      branchId: payload.branchId,
      customerId,
      customerName: cleanName,
      customerPhone: cleanPhone || 'N/A',
      deviceBrand: payload.deviceBrand,
      deviceModel: payload.deviceModel,
      imei: payload.imei,
      category: payload.category,
      description: payload.description,
      technicianId: tech.id,
      technicianName: tech.name,
      serviceCost: payload.serviceCost,
      sellingPrice: payload.sellingPrice,
      employeeCommission: comm,
      paidAmount: payload.paidAmount,
      paymentStatus,
      completionStatus: 'Pending',
      createdAt: now,
      updatedAt: now,
    };

    mutateState((prev) => {
      const updatedCustomers =
        unpaid > 0
          ? newCustomers.map((c) =>
              c.id === customerId
                ? { ...c, outstandingDebt: roundMoney(c.outstandingDebt + unpaid) }
                : c,
            )
          : newCustomers;

      const updatedShifts =
        payload.paidAmount > 0
          ? prev.shifts.map((sh) =>
              sh.status === 'Open' && sh.branchId === payload.branchId
                ? {
                    ...sh,
                    movements: [
                      ...sh.movements,
                      {
                        id: `smov-${Date.now()}`,
                        type: 'software_cash' as const,
                        amount: payload.paidAmount,
                        description: `Software order ${newOrder.orderNumber}`,
                        employeeName: activeEmployee.name,
                        branchId: payload.branchId,
                        at: now,
                      },
                    ],
                  }
                : sh,
            )
          : prev.shifts;

      let queue = enqueueMutation(prev.pendingSyncQueue, {
        id: `sync-${newOrder.id}`,
        collection: 'softwareOrders',
        docId: newOrder.id,
        action: 'upsert',
        payload: buildSoftwarePayload(newOrder),
      });
      const syncedCust = updatedCustomers.find((c) => c.id === customerId);
      if (syncedCust && syncedCust.id !== 'cust-walkin') {
        queue = enqueueMutation(queue, {
          id: `sync-${syncedCust.id}`,
          collection: 'customers',
          docId: syncedCust.id,
          action: 'upsert',
          payload: buildCustomerPayload(syncedCust),
        });
      }
      if (payload.paidAmount > 0) {
        const openShift = updatedShifts.find(
          (sh) => sh.status === 'Open' && sh.branchId === payload.branchId,
        );
        if (openShift) {
          queue = enqueueMutation(queue, {
            id: `sync-${openShift.id}`,
            collection: 'shifts',
            docId: openShift.id,
            action: 'upsert',
            payload: buildShiftPayload(openShift),
          });
        }
      }

      return {
        ...prev,
        customers: updatedCustomers,
        softwareOrders: [newOrder, ...prev.softwareOrders],
        shifts: updatedShifts,
        pendingSyncQueue: queue,
        activityLogs: [
          {
            id: `log-${Date.now()}`,
            branchId: payload.branchId,
            employeeName: activeEmployee.name,
            role: activeEmployee.role,
            action: 'Software Order Created',
            department: 'Software',
            details: `${newOrder.orderNumber} · ${payload.category}`,
            createdAt: now,
          },
          ...prev.activityLogs,
        ],
      };
    });
    return newOrder;
  };

  const handleUpdateSoftwareStatus = (
    orderId: string,
    completionStatus: SoftwareOrder['completionStatus'],
    markPaid?: boolean,
  ) => {
    const now = new Date().toISOString();
    mutateState((prev) => {
      const target = prev.softwareOrders.find((o) => o.id === orderId);
      if (!target) return prev;
      const collected = markPaid
        ? roundMoney(Math.max(0, target.sellingPrice - target.paidAmount))
        : 0;
      const updatedOrder: SoftwareOrder = {
        ...target,
        completionStatus,
        paidAmount: markPaid ? target.sellingPrice : target.paidAmount,
        paymentStatus: markPaid ? 'Paid' : target.paymentStatus,
        updatedAt: now,
      };
      const updatedCustomers =
        collected > 0
          ? prev.customers.map((c) =>
              c.id === target.customerId
                ? { ...c, outstandingDebt: roundMoney(Math.max(0, c.outstandingDebt - collected)) }
                : c,
            )
          : prev.customers;
      const updatedShifts =
        collected > 0
          ? prev.shifts.map((sh) =>
              sh.status === 'Open' && sh.branchId === target.branchId
                ? {
                    ...sh,
                    movements: [
                      ...sh.movements,
                      {
                        id: `smov-${Date.now()}`,
                        type: 'software_cash' as const,
                        amount: collected,
                        description: `Software payment ${target.orderNumber}`,
                        employeeName: activeEmployee.name,
                        branchId: target.branchId,
                        at: now,
                      },
                    ],
                  }
                : sh,
            )
          : prev.shifts;

      let queue = enqueueMutation(prev.pendingSyncQueue, {
        id: `sync-${updatedOrder.id}`,
        collection: 'softwareOrders',
        docId: updatedOrder.id,
        action: 'upsert',
        payload: buildSoftwarePayload(updatedOrder),
      });
      if (collected > 0) {
        const cust = updatedCustomers.find((c) => c.id === target.customerId);
        if (cust && cust.id !== 'cust-walkin') {
          queue = enqueueMutation(queue, {
            id: `sync-${cust.id}`,
            collection: 'customers',
            docId: cust.id,
            action: 'upsert',
            payload: buildCustomerPayload(cust),
          });
        }
        const openShift = updatedShifts.find(
          (sh) => sh.status === 'Open' && sh.branchId === target.branchId,
        );
        if (openShift) {
          queue = enqueueMutation(queue, {
            id: `sync-${openShift.id}`,
            collection: 'shifts',
            docId: openShift.id,
            action: 'upsert',
            payload: buildShiftPayload(openShift),
          });
        }
      }

      return {
        ...prev,
        softwareOrders: prev.softwareOrders.map((o) => (o.id === orderId ? updatedOrder : o)),
        customers: updatedCustomers,
        shifts: updatedShifts,
        pendingSyncQueue: queue,
      };
    });
  };

  const handleCompleteSale: React.ComponentProps<typeof PosView>['onCompleteSale'] = (payload) => {
    const txId = `sale-${Date.now()}`;
    if (hasProcessedTx(state.processedTxIds, txId)) {
      return { ok: false, error: 'Duplicate sale prevented.' };
    }

    const stockCheck = validateStockDeduction(
      state.inventory,
      payload.items.map((i) => ({ itemId: i.itemId, quantity: i.quantity })),
      activeEmployee.permissions.allowNegativeStockOverride,
    );
    if (!stockCheck.ok) return { ok: false, error: stockCheck.error };

    const customer = payload.customerId
      ? state.customers.find((c) => c.id === payload.customerId)
      : undefined;

    const preTotals = computeSaleFromLines({
      items: payload.items,
      discount: payload.discount,
      loyaltyDiscountAmount: 0,
      taxRate: 0,
    });
    const loyaltyCalc = customer
      ? calculateLoyaltyRedemptionValue(
          payload.loyaltyRedeemedPoints,
          customer.loyaltyPoints,
          state.settings.pointRedeemValue,
          preTotals.total,
        )
      : { validPoints: 0, discountAmount: 0 };

    const totals = computeSaleFromLines({
      items: payload.items,
      discount: payload.discount,
      loyaltyDiscountAmount: loyaltyCalc.discountAmount,
      taxRate: state.settings.taxRate,
    });

    const earnedPoints = customer
      ? calculateLoyaltyPointsEarned(
          totals.total,
          state.settings.amountPerPointUnit,
          state.settings.pointsPerAmount,
        )
      : 0;

    const now = new Date().toISOString();
    const invoiceNumber = `INV-${now.slice(0, 4)}-${5001 + state.sales.length}`;
    const creditDebt = roundMoney(Math.max(0, totals.total - payload.paidAmount));

    const sale: SaleOrder = {
      id: txId,
      invoiceNumber,
      branchId: payload.branchId,
      customerId: customer?.id,
      customerName: payload.customerName,
      items: payload.items,
      subtotal: totals.subtotal,
      discount: payload.discount,
      loyaltyRedeemedPoints: loyaltyCalc.validPoints,
      loyaltyDiscountAmount: loyaltyCalc.discountAmount,
      taxAmount: totals.taxAmount,
      total: totals.total,
      costOfGoods: totals.costOfGoods,
      returnedAmount: 0,
      returnedCost: 0,
      paidAmount: payload.paidAmount,
      paymentMethod: payload.paymentMethod,
      status: 'Completed',
      employeeId: activeEmployee.id,
      employeeName: activeEmployee.name,
      createdAt: now,
    };

    mutateState((prev) => {
      const updatedInventory = prev.inventory.map((inv) => {
        const sold = payload.items.find((i) => i.itemId === inv.id);
        return sold ? { ...inv, quantity: inv.quantity - sold.quantity, updatedAt: now } : inv;
      });
      const updatedCustomers = customer
        ? prev.customers.map((c) =>
            c.id === customer.id
              ? {
                  ...c,
                  loyaltyPoints: c.loyaltyPoints - loyaltyCalc.validPoints + earnedPoints,
                  totalEarnedPoints: c.totalEarnedPoints + earnedPoints,
                  totalRedeemedPoints: c.totalRedeemedPoints + loyaltyCalc.validPoints,
                  outstandingDebt: roundMoney(c.outstandingDebt + creditDebt),
                }
              : c,
          )
        : prev.customers;
      const updatedShifts =
        payload.paymentMethod === 'Cash' && payload.paidAmount > 0
          ? prev.shifts.map((sh) =>
              sh.status === 'Open' && sh.branchId === payload.branchId
                ? {
                    ...sh,
                    movements: [
                      ...sh.movements,
                      {
                        id: `smov-${Date.now()}`,
                        type: 'sale_cash' as const,
                        amount: payload.paidAmount,
                        description: `POS Invoice ${invoiceNumber}`,
                        employeeName: activeEmployee.name,
                        branchId: payload.branchId,
                        at: now,
                      },
                    ],
                  }
                : sh,
            )
          : prev.shifts;

      let queue = enqueueMutation(prev.pendingSyncQueue, {
        id: `sync-${sale.id}`,
        collection: 'sales',
        docId: sale.id,
        action: 'upsert',
        payload: buildSalePayload(sale),
      });
      for (const it of payload.items) {
        const inv = updatedInventory.find((i) => i.id === it.itemId);
        if (inv) {
          queue = enqueueMutation(queue, {
            id: `sync-${inv.id}`,
            collection: 'inventory',
            docId: inv.id,
            action: 'upsert',
            payload: buildInventoryPayload(inv),
          });
        }
      }
      if (customer) {
        const cust = updatedCustomers.find((c) => c.id === customer.id);
        if (cust) {
          queue = enqueueMutation(queue, {
            id: `sync-${cust.id}`,
            collection: 'customers',
            docId: cust.id,
            action: 'upsert',
            payload: buildCustomerPayload(cust),
          });
        }
      }
      if (payload.paymentMethod === 'Cash' && payload.paidAmount > 0) {
        const openShift = updatedShifts.find(
          (sh) => sh.status === 'Open' && sh.branchId === payload.branchId,
        );
        if (openShift) {
          queue = enqueueMutation(queue, {
            id: `sync-${openShift.id}`,
            collection: 'shifts',
            docId: openShift.id,
            action: 'upsert',
            payload: buildShiftPayload(openShift),
          });
        }
      }

      return {
        ...prev,
        inventory: updatedInventory,
        stockMovements: [
          ...payload.items.map((it) => ({
            id: `mov-${Date.now()}-${it.itemId}`,
            itemId: it.itemId,
            itemName: it.name,
            branchId: payload.branchId,
            type: 'sale' as const,
            quantityDelta: -it.quantity,
            unitCost: it.unitCost,
            referenceId: invoiceNumber,
            employeeName: activeEmployee.name,
            note: `POS invoice ${invoiceNumber}`,
            createdAt: now,
          })),
          ...prev.stockMovements,
        ],
        customers: updatedCustomers,
        sales: [sale, ...prev.sales],
        shifts: updatedShifts,
        processedTxIds: [...prev.processedTxIds, txId],
        pendingSyncQueue: queue,
      };
    });

    return { ok: true, sale };
  };

  const handleReturnSale = (saleId: string, itemId: string, returnQty: number) => {
    const now = new Date().toISOString();
    mutateState((prev) => {
      const target = prev.sales.find((s) => s.id === saleId);
      if (!target) return prev;
      const line = target.items.find((i) => i.itemId === itemId);
      if (!line || line.quantity - line.returnedQuantity < returnQty) return prev;

      const refundAmt = roundMoney(line.unitPrice * returnQty);
      const refundCost = roundMoney(line.unitCost * returnQty);
      const updatedItems = target.items.map((i) =>
        i.itemId === itemId ? { ...i, returnedQuantity: i.returnedQuantity + returnQty } : i,
      );
      const allReturned = updatedItems.every((i) => i.returnedQuantity >= i.quantity);
      const updatedSale: SaleOrder = {
        ...target,
        items: updatedItems,
        returnedAmount: roundMoney(target.returnedAmount + refundAmt),
        returnedCost: roundMoney(target.returnedCost + refundCost),
        status: allReturned ? 'Returned' : 'Partial Return',
      };
      const updatedInventory = prev.inventory.map((inv) =>
        inv.id === itemId ? { ...inv, quantity: inv.quantity + returnQty, updatedAt: now } : inv,
      );
      const unpaidBeforeReturn = roundMoney(
        Math.max(0, target.total - target.returnedAmount - target.paidAmount),
      );
      const debtReduction = target.customerId ? Math.min(refundAmt, unpaidBeforeReturn) : 0;
      const updatedCustomers =
        debtReduction > 0
          ? prev.customers.map((c) =>
              c.id === target.customerId
                ? {
                    ...c,
                    outstandingDebt: roundMoney(Math.max(0, c.outstandingDebt - debtReduction)),
                  }
                : c,
            )
          : prev.customers;

      let queue = enqueueMutation(prev.pendingSyncQueue, {
        id: `sync-${updatedSale.id}`,
        collection: 'sales',
        docId: updatedSale.id,
        action: 'upsert',
        payload: buildSalePayload(updatedSale),
      });
      const updatedInv = updatedInventory.find((i) => i.id === itemId);
      if (updatedInv) {
        queue = enqueueMutation(queue, {
          id: `sync-${updatedInv.id}`,
          collection: 'inventory',
          docId: updatedInv.id,
          action: 'upsert',
          payload: buildInventoryPayload(updatedInv),
        });
      }
      if (debtReduction > 0 && target.customerId) {
        const cust = updatedCustomers.find((c) => c.id === target.customerId);
        if (cust) {
          queue = enqueueMutation(queue, {
            id: `sync-${cust.id}`,
            collection: 'customers',
            docId: cust.id,
            action: 'upsert',
            payload: buildCustomerPayload(cust),
          });
        }
      }

      return {
        ...prev,
        sales: prev.sales.map((s) => (s.id === saleId ? updatedSale : s)),
        inventory: updatedInventory,
        customers: updatedCustomers,
        pendingSyncQueue: queue,
        stockMovements: [
          {
            id: `mov-${Date.now()}`,
            itemId,
            itemName: line.name,
            branchId: target.branchId,
            type: 'return',
            quantityDelta: returnQty,
            unitCost: line.unitCost,
            referenceId: target.invoiceNumber,
            employeeName: activeEmployee.name,
            note: `POS return on ${target.invoiceNumber}`,
            createdAt: now,
          },
          ...prev.stockMovements,
        ],
      };
    });
  };

  const handleAddInventoryItem = (payload: Omit<InventoryItem, 'id' | 'updatedAt'>) => {
    const now = new Date().toISOString();
    const newItem: InventoryItem = {
      ...payload,
      id: `inv-${Date.now()}`,
      updatedAt: now,
    };
    mutateState((prev) => ({
      ...prev,
      inventory: [newItem, ...prev.inventory],
      pendingSyncQueue: enqueueMutation(prev.pendingSyncQueue, {
        id: `sync-${newItem.id}`,
        collection: 'inventory',
        docId: newItem.id,
        action: 'upsert',
        payload: buildInventoryPayload(newItem),
      }),
    }));
  };

  const handleUpdateInventoryItem: React.ComponentProps<
    typeof InventoryView
  >['onUpdateInventoryItem'] = (itemId, updates) => {
    const now = new Date().toISOString();
    mutateState((prev) => {
      const target = prev.inventory.find((i) => i.id === itemId);
      if (!target) return prev;
      const updatedItem: InventoryItem = {
        ...target,
        ...updates,
        updatedAt: now,
      };
      return {
        ...prev,
        inventory: prev.inventory.map((i) => (i.id === itemId ? updatedItem : i)),
        pendingSyncQueue: enqueueMutation(prev.pendingSyncQueue, {
          id: `sync-${updatedItem.id}`,
          collection: 'inventory',
          docId: updatedItem.id,
          action: 'upsert',
          payload: buildInventoryPayload(updatedItem),
        }),
      };
    });
  };

  const handleRestockFromSupplier: React.ComponentProps<
    typeof InventoryView
  >['onRestockFromSupplier'] = (payload) => {
    const item = state.inventory.find((i) => i.id === payload.itemId);
    if (!item) return { ok: false, error: 'Inventory item not found.' };
    if (payload.quantity <= 0) return { ok: false, error: 'Quantity must be greater than zero.' };

    const now = new Date().toISOString();
    const totalCost = roundMoney(payload.quantity * Math.max(0, payload.unitCost));
    const paidNow = roundMoney(Math.min(totalCost, Math.max(0, payload.paidNow)));
    const addedDebt = roundMoney(Math.max(0, totalCost - paidNow));

    mutateState((prev) => {
      const updatedItem: InventoryItem = {
        ...item,
        quantity: item.quantity + payload.quantity,
        purchasePrice: payload.unitCost > 0 ? roundMoney(payload.unitCost) : item.purchasePrice,
        supplierId: payload.supplierId || item.supplierId,
        updatedAt: now,
      };
      const supplier = payload.supplierId
        ? prev.suppliers.find((s) => s.id === payload.supplierId)
        : undefined;
      const updatedSuppliers = supplier
        ? prev.suppliers.map((s) =>
            s.id === supplier.id
              ? { ...s, outstandingDebt: roundMoney(s.outstandingDebt + addedDebt) }
              : s,
          )
        : prev.suppliers;
      const poNumber = `PO-${now.slice(0, 4)}-${101 + prev.purchaseOrders.length}`;
      const newPOs = supplier
        ? [
            {
              id: `po-${Date.now()}`,
              poNumber,
              supplierId: supplier.id,
              supplierName: supplier.name,
              branchId: item.branchId,
              items: [
                {
                  itemId: item.id,
                  itemName: item.name,
                  quantity: payload.quantity,
                  unitCost: updatedItem.purchasePrice,
                },
              ],
              totalCost,
              paidAmount: paidNow,
              status: 'Received' as const,
              createdAt: now,
            },
            ...prev.purchaseOrders,
          ]
        : prev.purchaseOrders;

      const updatedPayments =
        supplier && paidNow > 0
          ? [
              {
                id: `pay-${Date.now()}`,
                branchId: item.branchId,
                entityType: 'supplier' as const,
                entityId: supplier.id,
                entityName: supplier.name,
                amount: paidNow,
                paymentMethod: 'Cash' as const,
                direction: 'out' as const,
                referenceId: poNumber,
                employeeName: activeEmployee.name,
                note: payload.note || `Purchase order ${poNumber}`,
                createdAt: now,
              },
              ...prev.payments,
            ]
          : prev.payments;

      const updatedShifts =
        supplier && paidNow > 0
          ? prev.shifts.map((sh) =>
              sh.status === 'Open' && sh.branchId === item.branchId
                ? {
                    ...sh,
                    movements: [
                      ...sh.movements,
                      {
                        id: `smov-${Date.now()}`,
                        type: 'supplier_out' as const,
                        amount: paidNow,
                        description: `Restock PO ${poNumber} (${supplier.name})`,
                        employeeName: activeEmployee.name,
                        branchId: item.branchId,
                        at: now,
                      },
                    ],
                  }
                : sh,
            )
          : prev.shifts;

      let queue = enqueueMutation(prev.pendingSyncQueue, {
        id: `sync-${updatedItem.id}`,
        collection: 'inventory',
        docId: updatedItem.id,
        action: 'upsert',
        payload: buildInventoryPayload(updatedItem),
      });
      if (supplier) {
        const updatedSup = updatedSuppliers.find((s) => s.id === supplier.id);
        if (updatedSup) {
          queue = enqueueMutation(queue, {
            id: `sync-${updatedSup.id}`,
            collection: 'suppliers',
            docId: updatedSup.id,
            action: 'upsert',
            payload: buildSupplierPayload(updatedSup),
          });
        }
        if (paidNow > 0) {
          const openShift = updatedShifts.find(
            (sh) => sh.status === 'Open' && sh.branchId === item.branchId,
          );
          if (openShift) {
            queue = enqueueMutation(queue, {
              id: `sync-${openShift.id}`,
              collection: 'shifts',
              docId: openShift.id,
              action: 'upsert',
              payload: buildShiftPayload(openShift),
            });
          }
        }
      }

      return {
        ...prev,
        inventory: prev.inventory.map((i) => (i.id === item.id ? updatedItem : i)),
        suppliers: updatedSuppliers,
        purchaseOrders: newPOs,
        payments: updatedPayments,
        shifts: updatedShifts,
        stockMovements: [
          {
            id: `mov-${Date.now()}`,
            itemId: item.id,
            itemName: item.name,
            branchId: item.branchId,
            type: 'purchase',
            quantityDelta: payload.quantity,
            unitCost: updatedItem.purchasePrice,
            referenceId: supplier ? poNumber : 'RESTOCK',
            employeeName: activeEmployee.name,
            note: payload.note || 'Supplier restock',
            createdAt: now,
          },
          ...prev.stockMovements,
        ],
        pendingSyncQueue: queue,
      };
    });

    return { ok: true };
  };

  const handleAdjustStock = (
    itemId: string,
    delta: number,
    type: 'purchase' | 'damaged' | 'adjustment',
    note: string,
  ) => {
    const item = state.inventory.find((i) => i.id === itemId);
    if (!item) return { ok: false, error: 'Item not found' };
    if (
      delta < 0 &&
      !activeEmployee.permissions.allowNegativeStockOverride &&
      item.quantity + delta < 0
    ) {
      return { ok: false, error: 'Negative inventory is blocked unless authorized by Admin.' };
    }
    const now = new Date().toISOString();
    mutateState((prev) => {
      const updatedItem: InventoryItem = {
        ...item,
        quantity: item.quantity + delta,
        damagedCount: type === 'damaged' ? item.damagedCount + Math.abs(delta) : item.damagedCount,
        updatedAt: now,
      };
      return {
        ...prev,
        inventory: prev.inventory.map((i) => (i.id === itemId ? updatedItem : i)),
        stockMovements: [
          {
            id: `mov-${Date.now()}`,
            itemId,
            itemName: item.name,
            branchId: item.branchId,
            type,
            quantityDelta: delta,
            unitCost: item.purchasePrice,
            referenceId: type.toUpperCase(),
            employeeName: activeEmployee.name,
            note,
            createdAt: now,
          },
          ...prev.stockMovements,
        ],
        pendingSyncQueue: enqueueMutation(prev.pendingSyncQueue, {
          id: `sync-${updatedItem.id}`,
          collection: 'inventory',
          docId: updatedItem.id,
          action: 'upsert',
          payload: buildInventoryPayload(updatedItem),
        }),
      };
    });
    return { ok: true };
  };

  const handleTransferBranchStock = (itemId: string, toBranchId: string, qty: number) => {
    const check = validateStockDeduction(
      state.inventory,
      [{ itemId, quantity: qty }],
      activeEmployee.permissions.allowNegativeStockOverride,
    );
    if (!check.ok) return check;

    const source = state.inventory.find((i) => i.id === itemId)!;
    const now = new Date().toISOString();
    mutateState((prev) => {
      const dest = prev.inventory.find(
        (i) => i.sku === source.sku && i.branchId === toBranchId,
      );
      const updatedSource: InventoryItem = {
        ...source,
        quantity: source.quantity - qty,
        updatedAt: now,
      };
      const updatedDest: InventoryItem = dest
        ? { ...dest, quantity: dest.quantity + qty, updatedAt: now }
        : {
            ...source,
            id: `inv-${Date.now()}`,
            branchId: toBranchId,
            quantity: qty,
            updatedAt: now,
          };

      const updated = prev.inventory.map((i) => {
        if (i.id === source.id) return updatedSource;
        if (dest && i.id === dest.id) return updatedDest;
        return i;
      });
      if (!dest) {
        updated.unshift(updatedDest);
      }

      let queue = enqueueMutation(prev.pendingSyncQueue, {
        id: `sync-${updatedSource.id}`,
        collection: 'inventory',
        docId: updatedSource.id,
        action: 'upsert',
        payload: buildInventoryPayload(updatedSource),
      });
      queue = enqueueMutation(queue, {
        id: `sync-${updatedDest.id}`,
        collection: 'inventory',
        docId: updatedDest.id,
        action: 'upsert',
        payload: buildInventoryPayload(updatedDest),
      });

      return {
        ...prev,
        inventory: updated,
        pendingSyncQueue: queue,
        stockMovements: [
          {
            id: `mov-${Date.now()}`,
            itemId: source.id,
            itemName: source.name,
            branchId: source.branchId,
            toBranchId,
            type: 'transfer_out',
            quantityDelta: -qty,
            unitCost: source.purchasePrice,
            referenceId: `XFER-${toBranchId}`,
            employeeName: activeEmployee.name,
            note: `Transferred ${qty} units to branch`,
            createdAt: now,
          },
          ...prev.stockMovements,
        ],
      };
    });
    return { ok: true };
  };

  // Public QR Repair Tracking standalone view (no login needed)
  if (publicTrackCode !== null) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-slate-950 p-4 sm:p-8">
        <PublicTrackView
          state={state}
          initialCode={publicTrackCode}
          standalone
        />
      </div>
    );
  }

  const navItems = [
    { id: 'dashboard', label: t.nav.dashboard, icon: LayoutDashboard, visible: true },
    { id: 'repairs', label: t.nav.repairs, icon: Wrench, visible: true },
    { id: 'software', label: t.nav.software, icon: Cpu, visible: true },
    { id: 'pos', label: t.nav.pos, icon: ShoppingBag, visible: activeEmployee.permissions.viewSales },
    {
      id: 'inventory',
      label: t.nav.inventory,
      icon: Boxes,
      visible: activeEmployee.permissions.viewInventory,
    },
    { id: 'warranty', label: t.nav.warranty, icon: ShieldCheck, visible: true },
    {
      id: 'customers',
      label: t.nav.customers,
      icon: Users,
      visible: activeEmployee.permissions.viewCustomerDebts,
    },
    { id: 'cash', label: t.nav.cash, icon: Banknote, visible: true },
    {
      id: 'branches',
      label: t.nav.branches,
      icon: Building2,
      visible: activeEmployee.permissions.viewEmployees,
    },
    {
      id: 'reports',
      label: t.nav.reports,
      icon: BarChart3,
      visible: activeEmployee.permissions.viewReports,
    },
    { id: 'track', label: t.nav.trackQr, icon: QrCode, visible: true },
    { id: 'settings', label: t.nav.settings, icon: Settings, visible: true },
  ].filter((item) => item.visible);

  const mobileBottomTabs = [
    { id: 'dashboard', label: t.nav.dashboard, icon: LayoutDashboard },
    { id: 'repairs', label: t.nav.repairs, icon: Wrench },
    { id: 'pos', label: t.nav.pos, icon: ShoppingBag },
    { id: 'inventory', label: t.nav.inventory, icon: Boxes },
    { id: 'cash', label: t.nav.cash, icon: Banknote },
  ];

  return (
    <div className="min-h-screen flex bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col border-e border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shrink-0 no-print">
        <div className="h-16 px-4 flex items-center gap-3 border-b border-slate-200 dark:border-slate-800">
          <img
            src={state.settings.logoUrl}
            alt={state.settings.storeName}
            referrerPolicy="no-referrer"
            className="w-9 h-9 rounded-lg object-cover border border-slate-200 dark:border-slate-700"
          />
          <div className="min-w-0">
            <div className="text-sm font-semibold truncate">{state.settings.storeName}</div>
            <div className="text-[11px] text-slate-500 truncate">{activeEmployee.role}</div>
          </div>
        </div>

        <nav aria-label="Primary navigation" className="flex-1 p-3 space-y-1 overflow-y-auto">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-blue-700 text-white'
                    : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>
      </aside>

      {/* Mobile Slide-Out Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/50"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div className="relative w-72 max-w-[80vw] bg-white dark:bg-slate-900 h-full p-4 flex flex-col space-y-3 z-10">
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
              <span className="font-semibold text-sm">{state.settings.storeName}</span>
              <button
                type="button"
                aria-label="Close navigation menu"
                onClick={() => setMobileMenuOpen(false)}
                className="p-2"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <nav className="flex-1 overflow-y-auto space-y-1">
              {navItems.map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setActiveTab(item.id);
                      setMobileMenuOpen(false);
                    }}
                    className={`w-full flex items-center gap-3 px-3 py-3 rounded-lg text-sm font-medium ${
                      activeTab === item.id
                        ? 'bg-blue-700 text-white'
                        : 'text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>
          </div>
        </div>
      )}

      {/* Main Column */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Bar (3-zone contract) */}
        <header className="sticky top-0 z-30 h-14 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-b border-slate-200 dark:border-slate-800 px-4 flex items-center justify-between gap-4 no-print">
          {/* Zone 1: Menu / Branch Selector */}
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              aria-label="Open navigation menu"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700"
            >
              <Menu className="w-4 h-4" />
            </button>

            <select
              aria-label="Select store branch"
              value={state.activeBranchId}
              onChange={(e) =>
                mutateState((prev) => ({ ...prev, activeBranchId: e.target.value }))
              }
              className="text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2.5 py-1.5 whitespace-nowrap"
            >
              <option value="ALL">{t.common.allBranches}</option>
              {state.branches.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
            </select>
          </div>

          {/* Zone 2: Language & Theme & Offline Sync Status */}
          <div className="flex items-center gap-2">
            {!isOnline && (
              <span className="inline-flex items-center gap-1 text-xs font-medium text-amber-600 dark:text-amber-400 whitespace-nowrap">
                <WifiOff className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">{t.common.offline}</span>
              </span>
            )}
            {state.pendingSyncQueue.length > 0 && isOnline && authUser && (
              <button
                type="button"
                onClick={() => handleSyncNow()}
                className="inline-flex items-center gap-1 text-xs font-medium text-blue-700 dark:text-blue-400 whitespace-nowrap"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>{state.pendingSyncQueue.length}</span>
              </button>
            )}

            <select
              aria-label="Select language"
              value={lang}
              onChange={(e) =>
                mutateState((prev) => ({
                  ...prev,
                  settings: { ...prev.settings, language: e.target.value as 'ckb' | 'en' | 'ar' },
                }))
              }
              className="text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-2 py-1.5"
            >
              <option value="ckb">کوردی</option>
              <option value="en">EN</option>
              <option value="ar">عربي</option>
            </select>

            <button
              type="button"
              aria-label={
                state.settings.theme === 'dark' ? t.common.lightMode : t.common.darkMode
              }
              onClick={() =>
                mutateState((prev) => ({
                  ...prev,
                  settings: {
                    ...prev.settings,
                    theme: prev.settings.theme === 'dark' ? 'light' : 'dark',
                  },
                }))
              }
              className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              {state.settings.theme === 'dark' ? (
                <Sun className="w-4 h-4" />
              ) : (
                <Moon className="w-4 h-4" />
              )}
            </button>
          </div>

          {/* Zone 3: Install & Cloud Auth */}
          <div className="flex items-center gap-2 shrink-0">
            <PWAInstallButton label={t.common.installApp} />
            {authUser ? (
              <button
                type="button"
                title={authUser.email || undefined}
                onClick={() => logOut()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-700 whitespace-nowrap"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span className="hidden md:inline">{t.common.signOut}</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={async () => {
                  setAuthError('');
                  try {
                    await signInWithGoogle();
                  } catch (e) {
                    setAuthError(e instanceof Error ? e.message : 'Sign-in cancelled');
                  }
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 whitespace-nowrap"
              >
                <LogIn className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">{t.common.signInGoogle}</span>
              </button>
            )}
          </div>
        </header>

        {authError && (
          <div className="mx-4 mt-3 p-2.5 rounded-lg bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-xs text-amber-800 dark:text-amber-300">
            {authError}
          </div>
        )}

        {/* Main Content Viewport */}
        <main className="flex-1 p-4 sm:p-6 pb-24 lg:pb-8 max-w-7xl w-full mx-auto">
          {activeTab === 'dashboard' && (
            <DashboardView
              state={state}
              snapshot={snapshot}
              permissions={activeEmployee.permissions}
              onNavigate={setActiveTab}
            />
          )}
          {activeTab === 'repairs' && (
            <RepairsView
              state={state}
              isSignedIn={authVerified}
              onCreateRepair={handleCreateRepair}
              onUpdateStatus={handleUpdateRepairStatus}
              onUpdateRepairDetails={handleUpdateRepairDetails}
              onCollectPayment={handleCollectRepairPayment}
            />
          )}
          {activeTab === 'software' && (
            <SoftwareView
              state={state}
              onCreateSoftware={handleCreateSoftware}
              onUpdateSoftwareStatus={handleUpdateSoftwareStatus}
            />
          )}
          {activeTab === 'pos' && (
            <PosView
              state={state}
              onCompleteSale={handleCompleteSale}
              onReturnSale={handleReturnSale}
            />
          )}
          {activeTab === 'inventory' && (
            <InventoryView
              state={state}
              permissions={activeEmployee.permissions}
              onAddInventoryItem={handleAddInventoryItem}
              onUpdateInventoryItem={handleUpdateInventoryItem}
              onRestockFromSupplier={handleRestockFromSupplier}
              onDeleteInventoryItem={(id) =>
                mutateState((prev) => ({
                  ...prev,
                  inventory: prev.inventory.filter((i) => i.id !== id),
                  pendingSyncQueue: enqueueMutation(prev.pendingSyncQueue, {
                    id: `sync-del-${id}`,
                    collection: 'inventory',
                    docId: id,
                    action: 'delete',
                    payload: {},
                  }),
                }))
              }
              onAdjustStock={handleAdjustStock}
              onTransferBranchStock={handleTransferBranchStock}
            />
          )}
          {activeTab === 'warranty' && (
            <WarrantyView
              state={state}
              onCreateWarranty={(payload) => {
                const now = new Date().toISOString();
                const exp = new Date(Date.now() + payload.durationDays * 86400000)
                  .toISOString()
                  .slice(0, 10);
                const record: WarrantyRecord = {
                  id: `war-${Date.now()}`,
                  receiptNumber: `WAR-${now.slice(0, 4)}-${9001 + state.warranties.length}`,
                  sourceType: 'manual',
                  sourceId: 'manual',
                  imei: payload.imei,
                  customerId: payload.customerId || 'manual',
                  customerName: payload.customerName,
                  deviceOrItem: payload.deviceOrItem,
                  branchId: payload.branchId,
                  startDate: now.slice(0, 10),
                  durationDays: payload.durationDays,
                  expirationDate: exp,
                  conditions: payload.conditions,
                  status: 'Active',
                  createdAt: now,
                };
                mutateState((prev) => ({
                  ...prev,
                  warranties: [record, ...prev.warranties],
                  pendingSyncQueue: enqueueMutation(prev.pendingSyncQueue, {
                    id: `sync-${record.id}`,
                    collection: 'warranties',
                    docId: record.id,
                    action: 'upsert',
                    payload: buildWarrantyPayload(record),
                  }),
                }));
              }}
              onUpdateWarrantyStatus={(id, status) =>
                mutateState((prev) => {
                  const target = prev.warranties.find((w) => w.id === id);
                  if (!target) return prev;
                  const updated = { ...target, status };
                  return {
                    ...prev,
                    warranties: prev.warranties.map((w) => (w.id === id ? updated : w)),
                    pendingSyncQueue: enqueueMutation(prev.pendingSyncQueue, {
                      id: `sync-${updated.id}`,
                      collection: 'warranties',
                      docId: updated.id,
                      action: 'upsert',
                      payload: buildWarrantyPayload(updated),
                    }),
                  };
                })
              }
            />
          )}
          {activeTab === 'customers' && (
            <CustomersDebtsView
              state={state}
              onAddCustomer={(name, phone, notes) => {
                const newCustomer = {
                  id: `cust-${Date.now()}`,
                  name,
                  phone: phone.trim() || 'N/A',
                  notes,
                  loyaltyPoints: 0,
                  totalEarnedPoints: 0,
                  totalRedeemedPoints: 0,
                  outstandingDebt: 0,
                  createdAt: new Date().toISOString(),
                };
                mutateState((prev) => ({
                  ...prev,
                  customers: [newCustomer, ...prev.customers],
                  pendingSyncQueue: enqueueMutation(prev.pendingSyncQueue, {
                    id: `sync-${newCustomer.id}`,
                    collection: 'customers',
                    docId: newCustomer.id,
                    action: 'upsert',
                    payload: buildCustomerPayload(newCustomer),
                  }),
                }));
              }}
              onAddSupplier={(name, company, phone, debt) => {
                const newSupplier = {
                  id: `sup-${Date.now()}`,
                  name,
                  company,
                  phone: phone.trim() || 'N/A',
                  outstandingDebt: roundMoney(debt),
                  notes: '',
                  createdAt: new Date().toISOString(),
                };
                mutateState((prev) => ({
                  ...prev,
                  suppliers: [newSupplier, ...prev.suppliers],
                  pendingSyncQueue: enqueueMutation(prev.pendingSyncQueue, {
                    id: `sync-${newSupplier.id}`,
                    collection: 'suppliers',
                    docId: newSupplier.id,
                    action: 'upsert',
                    payload: buildSupplierPayload(newSupplier),
                  }),
                }));
              }}
              onRecordDebtPayment={(entityType, entityId, amount, method, note) => {
                const now = new Date().toISOString();
                const branchId =
                  state.activeBranchId === 'ALL'
                    ? state.branches[0]?.id || ''
                    : state.activeBranchId;
                mutateState((prev) => {
                  const entity =
                    entityType === 'customer'
                      ? prev.customers.find((c) => c.id === entityId)
                      : prev.suppliers.find((s) => s.id === entityId);
                  if (!entity) return prev;
                  const paid = roundMoney(Math.min(amount, entity.outstandingDebt));
                  if (paid <= 0) return prev;

                  const updatedCustomers =
                    entityType === 'customer'
                      ? prev.customers.map((c) =>
                          c.id === entityId
                            ? { ...c, outstandingDebt: roundMoney(c.outstandingDebt - paid) }
                            : c,
                        )
                      : prev.customers;
                  const updatedSuppliers =
                    entityType === 'supplier'
                      ? prev.suppliers.map((s) =>
                          s.id === entityId
                            ? { ...s, outstandingDebt: roundMoney(s.outstandingDebt - paid) }
                            : s,
                        )
                      : prev.suppliers;
                  const updatedShifts =
                    method === 'Cash'
                      ? prev.shifts.map((sh) =>
                          sh.status === 'Open' && sh.branchId === branchId
                            ? {
                                ...sh,
                                movements: [
                                  ...sh.movements,
                                  {
                                    id: `smov-${Date.now()}`,
                                    type: (entityType === 'customer'
                                      ? 'debt_in'
                                      : 'supplier_out') as 'debt_in' | 'supplier_out',
                                    amount: paid,
                                    description: `${entityType === 'customer' ? 'Debt collected' : 'Supplier payment'}: ${entity.name}`,
                                    employeeName: activeEmployee.name,
                                    branchId,
                                    at: now,
                                  },
                                ],
                              }
                            : sh,
                        )
                      : prev.shifts;

                  let queue = prev.pendingSyncQueue;
                  if (entityType === 'customer') {
                    const cust = updatedCustomers.find((c) => c.id === entityId);
                    if (cust) {
                      queue = enqueueMutation(queue, {
                        id: `sync-${cust.id}`,
                        collection: 'customers',
                        docId: cust.id,
                        action: 'upsert',
                        payload: buildCustomerPayload(cust),
                      });
                    }
                  } else {
                    const sup = updatedSuppliers.find((s) => s.id === entityId);
                    if (sup) {
                      queue = enqueueMutation(queue, {
                        id: `sync-${sup.id}`,
                        collection: 'suppliers',
                        docId: sup.id,
                        action: 'upsert',
                        payload: buildSupplierPayload(sup),
                      });
                    }
                  }
                  if (method === 'Cash') {
                    const openShift = updatedShifts.find(
                      (sh) => sh.status === 'Open' && sh.branchId === branchId,
                    );
                    if (openShift) {
                      queue = enqueueMutation(queue, {
                        id: `sync-${openShift.id}`,
                        collection: 'shifts',
                        docId: openShift.id,
                        action: 'upsert',
                        payload: buildShiftPayload(openShift),
                      });
                    }
                  }

                  return {
                    ...prev,
                    customers: updatedCustomers,
                    suppliers: updatedSuppliers,
                    shifts: updatedShifts,
                    pendingSyncQueue: queue,
                    payments: [
                      {
                        id: `pay-${Date.now()}`,
                        branchId,
                        entityType,
                        entityId,
                        entityName: entity.name,
                        amount: paid,
                        paymentMethod: method,
                        direction: entityType === 'customer' ? 'in' : 'out',
                        employeeName: activeEmployee.name,
                        note,
                        createdAt: now,
                      },
                      ...prev.payments,
                    ],
                  };
                });
              }}
            />
          )}
          {activeTab === 'cash' && (
            <CashRegisterView
              state={state}
              onOpenShift={(branchId, openingBalance) => {
                const now = new Date().toISOString();
                const newShift = {
                  id: `shift-${Date.now()}`,
                  branchId,
                  employeeId: activeEmployee.id,
                  employeeName: activeEmployee.name,
                  openingBalance: roundMoney(openingBalance),
                  cashDeposits: 0,
                  cashWithdrawals: 0,
                  status: 'Open' as const,
                  openedAt: now,
                  notes: 'Opened register shift',
                  movements: [
                    {
                      id: `smov-${Date.now()}`,
                      type: 'opening' as const,
                      amount: roundMoney(openingBalance),
                      description: 'Opening cash float',
                      employeeName: activeEmployee.name,
                      branchId,
                      at: now,
                    },
                  ],
                };
                mutateState((prev) => ({
                  ...prev,
                  shifts: [newShift, ...prev.shifts],
                  pendingSyncQueue: enqueueMutation(prev.pendingSyncQueue, {
                    id: `sync-${newShift.id}`,
                    collection: 'shifts',
                    docId: newShift.id,
                    action: 'upsert',
                    payload: buildShiftPayload(newShift),
                  }),
                }));
              }}
              onCloseShift={(shiftId, actualBalance, notes) => {
                const now = new Date().toISOString();
                mutateState((prev) => {
                  const target = prev.shifts.find((sh) => sh.id === shiftId);
                  if (!target) return prev;
                  const expected = target.movements.reduce((acc, m) => {
                    if (
                      m.type === 'withdrawal' ||
                      m.type === 'supplier_out' ||
                      m.type === 'expense_cash'
                    ) {
                      return acc - m.amount;
                    }
                    if (m.type === 'closing') return acc;
                    return acc + m.amount;
                  }, 0);
                  const closedShift = {
                    ...target,
                    actualBalance: roundMoney(actualBalance),
                    difference: roundMoney(actualBalance - expected),
                    status: 'Closed' as const,
                    closedAt: now,
                    notes,
                  };
                  return {
                    ...prev,
                    shifts: prev.shifts.map((sh) => (sh.id === shiftId ? closedShift : sh)),
                    pendingSyncQueue: enqueueMutation(prev.pendingSyncQueue, {
                      id: `sync-${closedShift.id}`,
                      collection: 'shifts',
                      docId: closedShift.id,
                      action: 'upsert',
                      payload: buildShiftPayload(closedShift),
                    }),
                  };
                });
              }}
              onCashMovement={(shiftId, type, amount, description) => {
                const now = new Date().toISOString();
                mutateState((prev) => {
                  const target = prev.shifts.find((sh) => sh.id === shiftId);
                  if (!target) return prev;
                  const updatedShift = {
                    ...target,
                    cashDeposits:
                      type === 'deposit' ? target.cashDeposits + amount : target.cashDeposits,
                    cashWithdrawals:
                      type === 'withdrawal'
                        ? target.cashWithdrawals + amount
                        : target.cashWithdrawals,
                    movements: [
                      ...target.movements,
                      {
                        id: `smov-${Date.now()}`,
                        type,
                        amount: roundMoney(amount),
                        description,
                        employeeName: activeEmployee.name,
                        branchId: target.branchId,
                        at: now,
                      },
                    ],
                  };
                  return {
                    ...prev,
                    shifts: prev.shifts.map((sh) => (sh.id === shiftId ? updatedShift : sh)),
                    pendingSyncQueue: enqueueMutation(prev.pendingSyncQueue, {
                      id: `sync-${updatedShift.id}`,
                      collection: 'shifts',
                      docId: updatedShift.id,
                      action: 'upsert',
                      payload: buildShiftPayload(updatedShift),
                    }),
                  };
                });
              }}
              onAddExpense={(payload) => {
                const now = new Date().toISOString();
                const newExpense = {
                  id: `exp-${Date.now()}`,
                  branchId: payload.branchId,
                  department: payload.department,
                  category: payload.category,
                  description: payload.description,
                  amount: roundMoney(payload.amount),
                  paymentMethod: 'Cash' as const,
                  employeeName: activeEmployee.name,
                  date: now.slice(0, 10),
                  createdAt: now,
                };
                mutateState((prev) => {
                  const updatedShifts = prev.shifts.map((sh) =>
                    sh.status === 'Open' && sh.branchId === payload.branchId
                      ? {
                          ...sh,
                          movements: [
                            ...sh.movements,
                            {
                              id: `smov-${Date.now()}`,
                              type: 'expense_cash' as const,
                              amount: newExpense.amount,
                              description: `Expense: ${newExpense.description}`,
                              employeeName: activeEmployee.name,
                              branchId: payload.branchId,
                              at: now,
                            },
                          ],
                        }
                      : sh,
                  );
                  let queue = enqueueMutation(prev.pendingSyncQueue, {
                    id: `sync-${newExpense.id}`,
                    collection: 'expenses',
                    docId: newExpense.id,
                    action: 'upsert',
                    payload: buildExpensePayload(newExpense, activeEmployee.id),
                  });
                  const openShift = updatedShifts.find(
                    (sh) => sh.status === 'Open' && sh.branchId === payload.branchId,
                  );
                  if (openShift) {
                    queue = enqueueMutation(queue, {
                      id: `sync-${openShift.id}`,
                      collection: 'shifts',
                      docId: openShift.id,
                      action: 'upsert',
                      payload: buildShiftPayload(openShift),
                    });
                  }
                  return {
                    ...prev,
                    expenses: [newExpense, ...prev.expenses],
                    shifts: updatedShifts,
                    pendingSyncQueue: queue,
                  };
                });
              }}
            />
          )}
          {activeTab === 'branches' && (
            <BranchesStaffView
              state={state}
              snapshot={snapshot}
              onAddBranch={(name, city, phone, address) => {
                const newBranch = {
                  id: `branch-${Date.now()}`,
                  name,
                  city,
                  phone,
                  address,
                  isMain: false,
                };
                mutateState((prev) => ({
                  ...prev,
                  branches: [...prev.branches, newBranch],
                  pendingSyncQueue: enqueueMutation(prev.pendingSyncQueue, {
                    id: `sync-${newBranch.id}`,
                    collection: 'branches',
                    docId: newBranch.id,
                    action: 'upsert',
                    payload: buildBranchPayload(newBranch),
                  }),
                }));
              }}
              onAddEmployee={(name, email, phone, role: EmployeeRole, branchId, commissionRate) => {
                const newEmp = {
                  id: `emp-${Date.now()}`,
                  name,
                  email,
                  phone,
                  role,
                  branchId,
                  commissionRate,
                  permissions: ROLE_PERMISSION_PRESETS[role],
                  active: true,
                };
                mutateState((prev) => ({
                  ...prev,
                  employees: [...prev.employees, newEmp],
                  pendingSyncQueue: enqueueMutation(prev.pendingSyncQueue, {
                    id: `sync-${newEmp.id}`,
                    collection: 'employees',
                    docId: newEmp.id,
                    action: 'upsert',
                    payload: buildEmployeePayload(newEmp),
                  }),
                }));
              }}
              onTogglePermission={(empId, key: keyof RolePermissions) =>
                mutateState((prev) => {
                  const target = prev.employees.find((emp) => emp.id === empId);
                  if (!target) return prev;
                  const updatedEmp = {
                    ...target,
                    permissions: {
                      ...target.permissions,
                      [key]: !target.permissions[key],
                    },
                  };
                  return {
                    ...prev,
                    employees: prev.employees.map((emp) => (emp.id === empId ? updatedEmp : emp)),
                    pendingSyncQueue: enqueueMutation(prev.pendingSyncQueue, {
                      id: `sync-${updatedEmp.id}`,
                      collection: 'employees',
                      docId: updatedEmp.id,
                      action: 'upsert',
                      payload: buildEmployeePayload(updatedEmp),
                    }),
                  };
                })
              }
              onSwitchActiveEmployee={(empId) =>
                mutateState((prev) => ({ ...prev, activeEmployeeId: empId }))
              }
            />
          )}
          {activeTab === 'reports' && (
            <ReportsView
              state={state}
              snapshot={snapshot}
              permissions={activeEmployee.permissions}
            />
          )}
          {activeTab === 'track' && <PublicTrackView state={state} />}
          {activeTab === 'settings' && (
            <SettingsView
              state={state}
              isOnline={isOnline}
              authEmail={authUser?.email ?? null}
              onUpdateSettings={(partial: Partial<StoreSettings>) => {
                mutateState((prev) => ({
                  ...prev,
                  settings: { ...prev.settings, ...partial },
                  pendingSyncQueue: enqueueMutation(prev.pendingSyncQueue, {
                    id: 'sync-settings-main',
                    collection: 'settings',
                    docId: authUser ? getShopDocIdForUser(authUser) : 'main-shop',
                    action: 'upsert',
                    payload: {},
                  }),
                }));
              }}
              onSyncNow={handleSyncNow}
              onRestoreBackup={(jsonText) => {
                try {
                  const parsed = JSON.parse(jsonText) as ERPState;
                  if (!parsed.settings || !Array.isArray(parsed.branches)) {
                    return { ok: false, error: 'Invalid ERP backup format.' };
                  }
                  setState(parsed);
                  return { ok: true };
                } catch {
                  return { ok: false, error: 'Invalid JSON file.' };
                }
              }}
              onResetAllData={() => {
                const repairCodes = stateRef.current.repairs.map((r) => r.repairNumber);
                clearCloudERPData(repairCodes).catch(() => {});
                setState((prev) => ({
                  ...createInitialERPState(),
                  settings: prev.settings,
                }));
              }}
            />
          )}
        </main>

        {/* Mobile Bottom Navigation Bar (<= 15% viewport height, 44px+ hitboxes) */}
        <nav
          aria-label="Mobile navigation"
          className="lg:hidden fixed bottom-0 left-0 right-0 z-40 h-16 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-t border-slate-200 dark:border-slate-800 grid grid-cols-5 items-center no-print"
        >
          {mobileBottomTabs.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`min-h-[44px] flex flex-col items-center justify-center gap-0.5 text-[10px] font-medium ${
                  active
                    ? 'text-blue-700 dark:text-blue-400'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                <Icon className="w-5 h-5" />
                <span className="truncate max-w-[64px]">{tab.label}</span>
              </button>
            );
          })}
        </nav>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <ERPShell />
    </ErrorBoundary>
  );
}
