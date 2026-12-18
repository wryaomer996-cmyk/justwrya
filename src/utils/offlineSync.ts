import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocFromServer,
  getDocs,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  type QueryConstraint,
  type Timestamp,
  type Unsubscribe,
} from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from '../firebase';
import type {
  Branch,
  CashShift,
  Customer,
  Employee,
  ERPState,
  ExpenseRecord,
  InventoryItem,
  RepairOrder,
  SaleOrder,
  SoftwareOrder,
  StoreSettings,
  Supplier,
  SyncMutation,
  WarrantyRecord,
} from '../types/erp';
import { createInitialERPState, ROLE_PERMISSION_PRESETS } from '../data/seedData';
import { parsePublicTrackingFallback } from './trackingUrl';
import {
  buildPublicTrackingSyncPayload,
  buildSoftwarePublicTrackingSyncPayload,
  enqueueMutation,
  getShopDocIdForUser,
  isBootstrappedOwnerEmail,
  isFirestoreOfflineError,
  reconcileCollection,
  shouldAttachShopSubcollections,
} from './syncQueue';

function isBrowserOnline(): boolean {
  return typeof navigator === 'undefined' ? true : navigator.onLine;
}

export { enqueueMutation, getShopDocIdForUser, isBootstrappedOwnerEmail };

const LEGACY_STORAGE_KEY = 'mobilerp_state_v1';
const STORAGE_KEY = 'mobilerp_state_v2';

const IMMUTABLE_UPDATE_KEYS: Record<string, Set<string>> = {
  branches: new Set(['ownerUid', 'createdAt', 'updatedAt']),
  employees: new Set(['ownerUid', 'createdAt', 'updatedAt']),
  customers: new Set(['ownerUid', 'createdAt', 'updatedAt']),
  suppliers: new Set(['ownerUid', 'createdAt', 'updatedAt']),
  inventory: new Set(['ownerUid', 'sku', 'barcode', 'itemType', 'supplierId', 'createdAt', 'updatedAt']),
  repairs: new Set([
    'ownerUid',
    'repairNumber',
    'branchId',
    'customerId',
    'customerName',
    'customerPhone',
    'deviceBrand',
    'deviceModel',
    'imei',
    'serialNumber',
    'condition',
    'problemDescription',
    'servicePrice',
    'advancePayment',
    'createdAt',
    'updatedAt',
  ]),
  softwareOrders: new Set([
    'ownerUid',
    'orderNumber',
    'branchId',
    'customerId',
    'customerName',
    'customerPhone',
    'deviceBrand',
    'deviceModel',
    'imei',
    'category',
    'sellingPrice',
    'technicianId',
    'technicianName',
    'createdAt',
    'updatedAt',
  ]),
  sales: new Set([
    'ownerUid',
    'invoiceNumber',
    'branchId',
    'customerId',
    'customerName',
    'subtotal',
    'discount',
    'loyaltyRedeemedPoints',
    'loyaltyDiscountAmount',
    'taxAmount',
    'total',
    'costOfGoods',
    'paymentMethod',
    'employeeId',
    'createdAt',
    'updatedAt',
  ]),
  warranties: new Set([
    'ownerUid',
    'receiptNumber',
    'sourceType',
    'sourceId',
    'imei',
    'customerId',
    'customerName',
    'deviceOrItem',
    'branchId',
    'startDate',
    'durationDays',
    'expirationDate',
    'createdAt',
    'updatedAt',
  ]),
  shifts: new Set(['ownerUid', 'branchId', 'employeeId', 'employeeName', 'openingBalance', 'openedAt']),
  publicTracking: new Set(['ownerUid', 'repairNumber', 'updatedAt']),
};

function tsToIso(val: unknown, fallback: string): string {
  if (typeof val === 'string' && val.trim()) return val;
  const ts = val as Timestamp | undefined;
  if (ts && typeof ts.toDate === 'function') {
    return ts.toDate().toISOString();
  }
  return fallback;
}

export function loadLocalERPState(): ERPState {
  if (typeof window === 'undefined') {
    return createInitialERPState();
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const initial = createInitialERPState();
      const legacyRaw = window.localStorage.getItem(LEGACY_STORAGE_KEY);
      if (legacyRaw) {
        try {
          const legacyParsed = JSON.parse(legacyRaw) as Partial<ERPState>;
          if (legacyParsed?.settings) {
            initial.settings = { ...initial.settings, ...legacyParsed.settings };
          }
        } catch {
          // ignore malformed legacy state
        }
        window.localStorage.removeItem(LEGACY_STORAGE_KEY);
      }
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(initial));
      return initial;
    }
    const parsed = JSON.parse(raw) as ERPState;
    if (!parsed || !parsed.settings || !Array.isArray(parsed.branches)) {
      return createInitialERPState();
    }
    return {
      ...createInitialERPState(),
      ...parsed,
      processedTxIds: Array.isArray(parsed.processedTxIds) ? parsed.processedTxIds : [],
      pendingSyncQueue: Array.isArray(parsed.pendingSyncQueue) ? parsed.pendingSyncQueue : [],
    };
  } catch {
    return createInitialERPState();
  }
}

export function saveLocalERPState(state: ERPState): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (error) {
    console.error('Local storage write failed:', error);
  }
}

export function buildPublicTrackingPayload(
  repair: RepairOrder,
  branchName: string,
  ownerUid: string,
) {
  return {
    ownerUid,
    ...buildPublicTrackingSyncPayload(repair, branchName),
    updatedAt: serverTimestamp(),
  };
}

const pendingPublicTrackingWrites = new Map<string, Promise<void>>();

interface SanitizedPublicTrackingPayload {
  repairNumber: string;
  deviceBrand: string;
  deviceModel: string;
  status: string;
  expectedDeliveryDate: string;
  branchName: string;
  orderType: 'repair' | 'software';
}

async function writePublicTrackingSanitized(
  sanitized: SanitizedPublicTrackingPayload,
): Promise<void> {
  const user = auth.currentUser;
  if (!user || !user.emailVerified || !isBrowserOnline()) return;

  const cleanCode = sanitized.repairNumber.trim();
  if (!cleanCode) return;

  const path = `publicTracking/${cleanCode}`;
  const createPayload = {
    ownerUid: user.uid,
    ...sanitized,
    updatedAt: serverTimestamp(),
  };
  try {
    const ref = doc(db, 'publicTracking', cleanCode);
    const snap = await getDoc(ref);
    if (snap.exists()) {
      const existingOwner = snap.data()?.ownerUid;
      if (existingOwner && existingOwner !== user.uid && !isBootstrappedOwnerEmail(user.email)) {
        return;
      }
      try {
        await updateDoc(ref, {
          deviceBrand: sanitized.deviceBrand,
          deviceModel: sanitized.deviceModel,
          status: sanitized.status,
          expectedDeliveryDate: sanitized.expectedDeliveryDate,
          branchName: sanitized.branchName,
          orderType: sanitized.orderType,
          updatedAt: serverTimestamp(),
        });
      } catch (updateErr) {
        const updateCode =
          typeof updateErr === 'object' && updateErr !== null && 'code' in updateErr
            ? String((updateErr as { code?: unknown }).code ?? '').toLowerCase()
            : '';
        if (updateCode === 'not-found' || updateCode === 'firestore/not-found') {
          await setDoc(ref, createPayload);
        } else {
          throw updateErr;
        }
      }
    } else {
      await setDoc(ref, createPayload);
    }
  } catch (error) {
    if (isFirestoreOfflineError(error)) {
      // Transient offline state: the tracking record remains queued in pendingSyncQueue
      // and will be published automatically once Firestore reconnects.
      return;
    }
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

function enqueuePublicTrackingWrite(sanitized: SanitizedPublicTrackingPayload): Promise<void> {
  const key = sanitized.repairNumber.trim();
  if (!key) return Promise.resolve();
  const prev = pendingPublicTrackingWrites.get(key) || Promise.resolve();
  const next = prev
    .catch(() => {})
    .then(() => writePublicTrackingSanitized(sanitized));
  pendingPublicTrackingWrites.set(key, next);
  next.finally(() => {
    if (pendingPublicTrackingWrites.get(key) === next) {
      pendingPublicTrackingWrites.delete(key);
    }
  }).catch(() => {});
  return next;
}

export function publishPublicRepairTracking(
  repair: RepairOrder,
  branchName: string,
): Promise<void> {
  return enqueuePublicTrackingWrite(buildPublicTrackingSyncPayload(repair, branchName));
}

export function publishPublicSoftwareTracking(
  order: SoftwareOrder,
  branchName: string,
): Promise<void> {
  return enqueuePublicTrackingWrite(buildSoftwarePublicTrackingSyncPayload(order, branchName));
}

export interface PublicRepairTrackingView {
  repairNumber: string;
  deviceBrand: string;
  deviceModel: string;
  status: string;
  expectedDeliveryDate: string;
  branchName: string;
  orderType?: 'repair' | 'software';
  updatedAt?: string;
}

function mapPublicTrackingDoc(
  data: Record<string, unknown>,
  fallbackCode: string,
): PublicRepairTrackingView {
  const ts = data.updatedAt as Timestamp | undefined;
  const orderType =
    data.orderType === 'software' || data.orderType === 'repair' ? data.orderType : undefined;
  return {
    repairNumber: String(data.repairNumber ?? fallbackCode),
    deviceBrand: String(data.deviceBrand ?? ''),
    deviceModel: String(data.deviceModel ?? ''),
    status: String(data.status ?? (orderType === 'software' ? 'Pending' : 'Received')),
    expectedDeliveryDate: String(data.expectedDeliveryDate ?? ''),
    branchName: String(data.branchName ?? ''),
    ...(orderType ? { orderType } : {}),
    updatedAt: ts && typeof ts.toDate === 'function' ? ts.toDate().toISOString() : undefined,
  };
}

function findLocalPublicTracking(
  cleanCode: string,
  localState: ERPState,
): PublicRepairTrackingView | null {
  const needle = cleanCode.toLowerCase();
  const localMatch = localState.repairs.find((r) => r.repairNumber.toLowerCase() === needle);
  if (localMatch) {
    const branch = localState.branches.find((b) => b.id === localMatch.branchId);
    return {
      repairNumber: localMatch.repairNumber,
      deviceBrand: localMatch.deviceBrand,
      deviceModel: localMatch.deviceModel,
      status: localMatch.status,
      expectedDeliveryDate: localMatch.expectedDeliveryDate,
      branchName: branch?.name || 'Main Branch',
      orderType: 'repair',
      updatedAt: localMatch.updatedAt,
    };
  }
  const swMatch = localState.softwareOrders.find((o) => o.orderNumber.toLowerCase() === needle);
  if (swMatch) {
    const branch = localState.branches.find((b) => b.id === swMatch.branchId);
    return {
      repairNumber: swMatch.orderNumber,
      deviceBrand: swMatch.deviceBrand,
      deviceModel: swMatch.deviceModel,
      status: swMatch.completionStatus,
      expectedDeliveryDate: 'TBD',
      branchName: branch?.name || 'Main Branch',
      orderType: 'software',
      updatedAt: swMatch.updatedAt,
    };
  }
  return null;
}

export async function fetchPublicRepairTracking(
  trackingCode: string,
  localState: ERPState,
  fallbackSearch?: string,
  preferServer = false,
): Promise<PublicRepairTrackingView | null> {
  const cleanCode = trackingCode.trim();
  if (!cleanCode) return null;

  const isOnline = typeof navigator === 'undefined' ? true : navigator.onLine;
  const ref = doc(db, 'publicTracking', cleanCode);

  if (preferServer && isOnline) {
    // Always bypass persistentLocalCache and stale localStorage when a customer scans a QR code online
    try {
      const serverSnap = await getDocFromServer(ref);
      if (serverSnap.exists()) {
        return mapPublicTrackingDoc(serverSnap.data() as Record<string, unknown>, cleanCode);
      }
    } catch {
      // Server temporarily unreachable — fall through to cache/local/URL fallback
    }
  }

  // Check local state (primary for in-app staff lookup, fallback for standalone QR scan if not yet in cloud)
  const localMatch = findLocalPublicTracking(cleanCode, localState);
  if (localMatch) {
    return localMatch;
  }

  // Fallback to Firestore single-doc get (works without auth and reads IndexedDB cache when offline)
  try {
    const snap = isOnline && !preferServer
      ? await getDocFromServer(ref).catch(() => getDoc(ref))
      : await getDoc(ref);
    if (snap.exists()) {
      return mapPublicTrackingDoc(snap.data() as Record<string, unknown>, cleanCode);
    }
  } catch (error) {
    console.warn('Firestore publicTracking lookup skipped/unavailable, trying URL fallback:', error);
  }

  // Zero-PII QR URL fallback when external phone scans receipt before cloud sync completes
  if (fallbackSearch) {
    const urlFallback = parsePublicTrackingFallback(fallbackSearch, cleanCode);
    if (urlFallback) {
      return urlFallback;
    }
  }

  return null;
}

export function subscribePublicRepairTracking(
  trackingCode: string,
  onUpdate: (view: PublicRepairTrackingView) => void,
): Unsubscribe {
  const cleanCode = trackingCode.trim();
  if (!cleanCode) return () => {};
  const ref = doc(db, 'publicTracking', cleanCode);
  return onSnapshot(
    ref,
    { includeMetadataChanges: true },
    (snap) => {
      if (!snap.exists()) return;
      const isOnline = typeof navigator === 'undefined' ? true : navigator.onLine;
      // Ignore stale cache snapshots while online so a previously scanned status never overwrites server state
      if (snap.metadata.fromCache && isOnline) return;
      onUpdate(mapPublicTrackingDoc(snap.data() as Record<string, unknown>, cleanCode));
    },
    () => {
      // Ignore transient listener errors; initial fetch and manual refresh handle fallback
    },
  );
}

function buildShopWriteFields(settings: StoreSettings): Record<string, unknown> {
  const safeLang =
    settings.language === 'en' || settings.language === 'ar' || settings.language === 'ckb'
      ? settings.language
      : 'ckb';
  const safeTheme = settings.theme === 'dark' ? 'dark' : 'light';
  return {
    name: (settings.storeName || '').slice(0, 120) || 'KurdMobile Pro ERP',
    address: (settings.address || '').slice(0, 240),
    phone: (settings.phone || '').slice(0, 40),
    currency: (settings.currency || '').slice(0, 10) || '$',
    taxRate: Math.max(0, Math.min(100, Number(settings.taxRate) || 0)),
    defaultWarrantyDays: Math.max(0, Math.min(3650, Math.floor(Number(settings.defaultWarrantyDays) || 0))),
    pointsPerUnit: Math.max(0, Number(settings.amountPerPointUnit) || 0),
    pointRedeemValue: Math.max(0, Number(settings.pointRedeemValue) || 0),
    language: safeLang,
    theme: safeTheme,
    publicTrackingUrl: (settings.publicTrackingUrl || '').slice(0, 300),
  };
}

export async function upsertShopSettingsToCloud(settings: StoreSettings): Promise<boolean> {
  const user = auth.currentUser;
  if (!user || !user.emailVerified || !isBrowserOnline()) return false;

  const shopId = getShopDocIdForUser(user);
  const shopRef = doc(db, 'shops', shopId);
  const shopPath = `shops/${shopId}`;
  const fields = buildShopWriteFields(settings);
  try {
    const snap = await getDoc(shopRef);
    if (snap.exists()) {
      await updateDoc(shopRef, {
        ...fields,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(shopRef, {
        ...fields,
        ownerUid: user.uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    return true;
  } catch (error) {
    if (isFirestoreOfflineError(error)) {
      return false;
    }
    handleFirestoreError(error, OperationType.WRITE, shopPath);
  }
}

export async function ensureShopDocExists(settings: StoreSettings): Promise<boolean> {
  const user = auth.currentUser;
  if (!user || !user.emailVerified || !isBrowserOnline()) return false;

  const shopId = getShopDocIdForUser(user);
  const shopRef = doc(db, 'shops', shopId);
  const shopPath = `shops/${shopId}`;
  try {
    const snap = await getDoc(shopRef);
    if (!snap.exists()) {
      await setDoc(shopRef, {
        ...buildShopWriteFields(settings),
        ownerUid: user.uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    return true;
  } catch (error) {
    if (isFirestoreOfflineError(error)) {
      return false;
    }
    handleFirestoreError(error, OperationType.WRITE, shopPath);
  }
}

export async function flushSyncQueueToCloud(
  state: ERPState,
): Promise<{
  syncedCount: number;
  remainingQueue: SyncMutation[];
  syncedAt?: string;
  deferredOffline?: boolean;
}> {
  const user = auth.currentUser;
  if (!user || !user.emailVerified || !isBrowserOnline() || state.pendingSyncQueue.length === 0) {
    return {
      syncedCount: 0,
      remainingQueue: state.pendingSyncQueue,
      syncedAt: state.lastSyncedAt,
      deferredOffline: Boolean(user && user.emailVerified && state.pendingSyncQueue.length > 0 && !isBrowserOnline()),
    };
  }

  const shopId = getShopDocIdForUser(user);
  const isOwnerAdmin = isBootstrappedOwnerEmail(user.email);
  const hasSettingsMutation = state.pendingSyncQueue.some((m) => m.collection === 'settings');

  // Ensure root shop document exists before syncing subcollections; only overwrite settings when explicitly changed
  const shopReady = hasSettingsMutation
    ? await upsertShopSettingsToCloud(state.settings)
    : await ensureShopDocExists(state.settings);
  if (!shopReady) {
    return {
      syncedCount: 0,
      remainingQueue: state.pendingSyncQueue,
      syncedAt: state.lastSyncedAt,
      deferredOffline: true,
    };
  }

  const remaining: SyncMutation[] = [];
  let syncedCount = 0;

  for (let i = 0; i < state.pendingSyncQueue.length; i += 1) {
    const item = state.pendingSyncQueue[i];
    const colPath =
      item.collection === 'publicTracking'
        ? `publicTracking/${item.docId}`
        : item.collection === 'settings'
          ? `shops/${shopId}`
          : `shops/${shopId}/${item.collection}/${item.docId}`;
    try {
      if (item.collection === 'settings') {
        syncedCount += 1;
        continue;
      }

      const ref =
        item.collection === 'publicTracking'
          ? doc(db, 'publicTracking', item.docId)
          : doc(db, 'shops', shopId, item.collection, item.docId);

      if (item.action === 'delete') {
        await deleteDoc(ref);
        syncedCount += 1;
        continue;
      }

      const snap = await getDoc(ref);
      const rawPayload = { ...item.payload };

      if (!snap.exists()) {
        if (item.collection === 'publicTracking') {
          await setDoc(ref, {
            ...rawPayload,
            ownerUid: user.uid,
            updatedAt: serverTimestamp(),
          });
        } else if (item.collection === 'shifts') {
          const isClosed = rawPayload.status === 'Closed';
          delete rawPayload.closedAt;
          await setDoc(ref, {
            ...rawPayload,
            ownerUid: user.uid,
            openedAt: serverTimestamp(),
            ...(isClosed ? { closedAt: serverTimestamp() } : {}),
          });
        } else if (item.collection === 'expenses') {
          await setDoc(ref, {
            ...rawPayload,
            ownerUid: user.uid,
            createdAt: serverTimestamp(),
          });
        } else {
          await setDoc(ref, {
            ...rawPayload,
            ownerUid: user.uid,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
      } else {
        const existingData = snap.data() as Record<string, unknown> | undefined;
        if (
          item.collection === 'publicTracking' &&
          existingData?.ownerUid &&
          existingData.ownerUid !== user.uid &&
          !isOwnerAdmin
        ) {
          syncedCount += 1;
          continue;
        }
        if (
          item.collection === 'repairs' &&
          existingData?.status === 'Delivered' &&
          !isOwnerAdmin
        ) {
          syncedCount += 1;
          continue;
        }
        const immutable = IMMUTABLE_UPDATE_KEYS[item.collection] || new Set(['ownerUid', 'createdAt', 'updatedAt']);
        const updatePayload: Record<string, unknown> = {};
        for (const [key, val] of Object.entries(rawPayload)) {
          if (!immutable.has(key) && val !== undefined) {
            updatePayload[key] = val;
          }
        }
        if (item.collection === 'shifts') {
          const isClosed = updatePayload.status === 'Closed';
          delete updatePayload.closedAt;
          await updateDoc(ref, {
            ...updatePayload,
            ...(isClosed ? { closedAt: serverTimestamp() } : {}),
          });
        } else if (item.collection !== 'expenses') {
          await updateDoc(ref, {
            ...updatePayload,
            updatedAt: serverTimestamp(),
          });
        }
      }
      syncedCount += 1;
    } catch (err) {
      if (isFirestoreOfflineError(err)) {
        // Stop iterating once Firestore reports offline so we keep all remaining items
        // queued without burning retry counts or spamming repeated offline errors.
        return {
          syncedCount,
          remainingQueue: [...remaining, ...state.pendingSyncQueue.slice(i)],
          syncedAt: syncedCount > 0 ? new Date().toISOString() : state.lastSyncedAt,
          deferredOffline: true,
        };
      }
      console.error('Sync mutation failed for', colPath, err);
      remaining.push({ ...item, retries: item.retries + 1 });
    }
  }

  return {
    syncedCount,
    remainingQueue: remaining,
    syncedAt: syncedCount > 0 ? new Date().toISOString() : state.lastSyncedAt,
  };
}

type CloudDoc = { id: string } & Record<string, unknown>;

const SHOP_SUBCOLLECTIONS = [
  'branches',
  'employees',
  'customers',
  'suppliers',
  'inventory',
  'repairs',
  'softwareOrders',
  'sales',
  'warranties',
  'expenses',
  'shifts',
] as const;

type ShopSubcollection = (typeof SHOP_SUBCOLLECTIONS)[number];

function applyShopSettings(localState: ERPState, shopData: Record<string, unknown>): StoreSettings {
  const settingsDirty = localState.pendingSyncQueue.some((m) => m.collection === 'settings');
  if (settingsDirty) return localState.settings;
  return {
    ...localState.settings,
    storeName: String(shopData.name ?? localState.settings.storeName),
    address: String(shopData.address ?? localState.settings.address),
    phone: String(shopData.phone ?? localState.settings.phone),
    currency: String(shopData.currency ?? localState.settings.currency),
    taxRate: Number(shopData.taxRate ?? localState.settings.taxRate),
    defaultWarrantyDays: Number(
      shopData.defaultWarrantyDays ?? localState.settings.defaultWarrantyDays,
    ),
    amountPerPointUnit: Number(
      shopData.pointsPerUnit ?? localState.settings.amountPerPointUnit,
    ),
    pointRedeemValue: Number(
      shopData.pointRedeemValue ?? localState.settings.pointRedeemValue,
    ),
    language: (shopData.language as StoreSettings['language']) || localState.settings.language,
    theme: (shopData.theme as StoreSettings['theme']) || localState.settings.theme,
    publicTrackingUrl:
      typeof shopData.publicTrackingUrl === 'string'
        ? shopData.publicTrackingUrl
        : localState.settings.publicTrackingUrl,
  };
}

function applyCloudSubcollection(
  localState: ERPState,
  colName: ShopSubcollection,
  docs: CloudDoc[],
): Partial<ERPState> {
  const nowIso = new Date().toISOString();
  const queue = localState.pendingSyncQueue;
  const fallbackBranchId = localState.branches[0]?.id || 'branch-erbil';

  switch (colName) {
    case 'branches': {
      const mapped: Branch[] = docs.map((d) => ({
        id: d.id,
        name: String(d.name ?? 'Branch'),
        city: String(d.city ?? ''),
        phone: String(d.phone ?? ''),
        address: String(d.address ?? ''),
        isMain: Boolean(d.isMain),
      }));
      return {
        branches: reconcileCollection(mapped, localState.branches, queue, 'branches', true),
      };
    }
    case 'employees': {
      const mapped: Employee[] = docs.map((d) => {
        const role = (d.role as Employee['role']) || 'Sales Employee';
        return {
          id: d.id,
          name: String(d.name ?? 'Staff'),
          email: String(d.email ?? ''),
          phone: '',
          role,
          branchId: String(d.branchId ?? fallbackBranchId),
          commissionRate: Number(d.commissionRate ?? 0),
          permissions:
            (d.permissions as Employee['permissions']) ||
            ROLE_PERMISSION_PRESETS[role] ||
            ROLE_PERMISSION_PRESETS['Sales Employee'],
          active: d.active !== false,
        };
      });
      return {
        employees: reconcileCollection(mapped, localState.employees, queue, 'employees', true),
      };
    }
    case 'customers': {
      const mapped: Customer[] = docs.map((d) => ({
        id: d.id,
        name: String(d.name ?? 'Customer'),
        phone: String(d.phone ?? 'N/A'),
        notes: String(d.notes ?? ''),
        loyaltyPoints: Number(d.loyaltyPoints ?? 0),
        totalEarnedPoints: Number(d.totalEarnedPoints ?? 0),
        totalRedeemedPoints: Number(d.totalRedeemedPoints ?? 0),
        outstandingDebt: Number(d.outstandingDebt ?? 0),
        createdAt: tsToIso(d.createdAt, nowIso),
      }));
      return {
        customers: reconcileCollection(mapped, localState.customers, queue, 'customers'),
      };
    }
    case 'suppliers': {
      const mapped: Supplier[] = docs.map((d) => ({
        id: d.id,
        name: String(d.name ?? 'Supplier'),
        company: String(d.company ?? ''),
        phone: String(d.phone ?? 'N/A'),
        outstandingDebt: Number(d.outstandingDebt ?? 0),
        notes: String(d.notes ?? ''),
        createdAt: tsToIso(d.createdAt, nowIso),
      }));
      return {
        suppliers: reconcileCollection(mapped, localState.suppliers, queue, 'suppliers'),
      };
    }
    case 'inventory': {
      const mapped: InventoryItem[] = docs.map((d) => ({
        id: d.id,
        sku: String(d.sku ?? ''),
        barcode: String(d.barcode ?? ''),
        name: String(d.name ?? ''),
        category: (d.category as InventoryItem['category']) || 'Other Accessories',
        itemType: (d.itemType as InventoryItem['itemType']) || 'accessory',
        branchId: String(d.branchId ?? fallbackBranchId),
        purchasePrice: Number(d.purchasePrice ?? 0),
        sellingPrice: Number(d.sellingPrice ?? 0),
        quantity: Number(d.quantity ?? 0),
        minStock: Number(d.minStock ?? 0),
        damagedCount: Number(d.damagedCount ?? 0),
        imageUrl: typeof d.imageUrl === 'string' ? d.imageUrl : undefined,
        supplierId: typeof d.supplierId === 'string' ? d.supplierId : undefined,
        updatedAt: tsToIso(d.updatedAt, nowIso),
      }));
      return {
        inventory: reconcileCollection(mapped, localState.inventory, queue, 'inventory'),
      };
    }
    case 'repairs': {
      const mapped: RepairOrder[] = docs.map((d) => {
        const localMatch = localState.repairs.find((r) => r.id === d.id);
        const createdAt = tsToIso(d.createdAt, nowIso);
        const updatedAt = tsToIso(d.updatedAt, createdAt);
        const status = (d.status as RepairOrder['status']) || 'Received';
        return {
          id: d.id,
          repairNumber: String(d.repairNumber ?? d.id),
          branchId: String(d.branchId ?? fallbackBranchId),
          customerId: String(d.customerId ?? 'cust-walkin'),
          customerName: String(d.customerName ?? 'Walk-in Customer'),
          customerPhone: String(d.customerPhone ?? ''),
          deviceBrand: String(d.deviceBrand ?? ''),
          deviceModel: String(d.deviceModel ?? ''),
          imei: String(d.imei ?? ''),
          serialNumber: String(d.serialNumber ?? ''),
          condition: String(d.condition ?? ''),
          problemDescription: String(d.problemDescription ?? ''),
          devicePhotos: localMatch?.devicePhotos || [],
          technicianId: String(d.technicianId ?? ''),
          technicianName: String(d.technicianName ?? ''),
          repairDescription: String(d.repairDescription ?? ''),
          sparePartsUsed: localMatch?.sparePartsUsed || [],
          partsCost: Number(d.partsCost ?? 0),
          repairExpense: Number(d.repairExpense ?? 0),
          servicePrice: Number(d.servicePrice ?? 0),
          technicianCommission: Number(d.technicianCommission ?? 0),
          advancePayment: Number(d.advancePayment ?? 0),
          paidAmount: Number(d.paidAmount ?? 0),
          remainingBalance: Number(d.remainingBalance ?? 0),
          expectedDeliveryDate: String(d.expectedDeliveryDate ?? ''),
          status,
          warrantyDays: Number(d.warrantyDays ?? 0),
          history: localMatch?.history || [
            { status, note: 'Synced from cloud', at: updatedAt, by: 'Cloud Sync' },
          ],
          createdAt,
          updatedAt,
        };
      });
      return {
        repairs: reconcileCollection(mapped, localState.repairs, queue, 'repairs').sort((a, b) =>
          b.createdAt.localeCompare(a.createdAt),
        ),
      };
    }
    case 'softwareOrders': {
      const mapped: SoftwareOrder[] = docs.map((d) => {
        const createdAt = tsToIso(d.createdAt, nowIso);
        return {
          id: d.id,
          orderNumber: String(d.orderNumber ?? d.id),
          branchId: String(d.branchId ?? fallbackBranchId),
          customerId: String(d.customerId ?? 'cust-walkin'),
          customerName: String(d.customerName ?? 'Walk-in Customer'),
          customerPhone: String(d.customerPhone ?? 'N/A'),
          deviceBrand: String(d.deviceBrand ?? ''),
          deviceModel: String(d.deviceModel ?? ''),
          imei: String(d.imei ?? ''),
          category: String(d.category ?? ''),
          description: String(d.description ?? ''),
          technicianId: String(d.technicianId ?? ''),
          technicianName: String(d.technicianName ?? ''),
          serviceCost: Number(d.serviceCost ?? 0),
          sellingPrice: Number(d.sellingPrice ?? 0),
          employeeCommission: Number(d.employeeCommission ?? 0),
          paidAmount: Number(d.paidAmount ?? 0),
          paymentStatus: (d.paymentStatus as SoftwareOrder['paymentStatus']) || 'Unpaid',
          completionStatus: (d.completionStatus as SoftwareOrder['completionStatus']) || 'Pending',
          createdAt,
          updatedAt: tsToIso(d.updatedAt, createdAt),
        };
      });
      return {
        softwareOrders: reconcileCollection(
          mapped,
          localState.softwareOrders,
          queue,
          'softwareOrders',
        ).sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
      };
    }
    case 'sales': {
      const mapped: SaleOrder[] = docs.map((d) => {
        const localMatch = localState.sales.find((s) => s.id === d.id);
        return {
          id: d.id,
          invoiceNumber: String(d.invoiceNumber ?? d.id),
          branchId: String(d.branchId ?? fallbackBranchId),
          customerId: typeof d.customerId === 'string' ? d.customerId : undefined,
          customerName: String(d.customerName ?? 'Walk-in Customer'),
          items: localMatch?.items || [],
          subtotal: Number(d.subtotal ?? d.total ?? 0),
          discount: Number(d.discount ?? 0),
          loyaltyRedeemedPoints: Number(d.loyaltyRedeemedPoints ?? 0),
          loyaltyDiscountAmount: Number(d.loyaltyDiscountAmount ?? 0),
          taxAmount: Number(d.taxAmount ?? 0),
          total: Number(d.total ?? 0),
          costOfGoods: Number(d.costOfGoods ?? 0),
          returnedAmount: localMatch?.returnedAmount ?? 0,
          returnedCost: localMatch?.returnedCost ?? 0,
          paidAmount: Number(d.paidAmount ?? 0),
          paymentMethod: (d.paymentMethod as SaleOrder['paymentMethod']) || 'Cash',
          status: (d.status as SaleOrder['status']) || 'Completed',
          employeeId: String(d.employeeId ?? ''),
          employeeName: localMatch?.employeeName || '',
          createdAt: tsToIso(d.createdAt, nowIso),
        };
      });
      return {
        sales: reconcileCollection(mapped, localState.sales, queue, 'sales').sort((a, b) =>
          b.createdAt.localeCompare(a.createdAt),
        ),
      };
    }
    case 'warranties': {
      const mapped: WarrantyRecord[] = docs.map((d) => ({
        id: d.id,
        receiptNumber: String(d.receiptNumber ?? d.id),
        sourceType: (d.sourceType as WarrantyRecord['sourceType']) || 'manual',
        sourceId: String(d.sourceId ?? 'manual'),
        imei: String(d.imei ?? ''),
        customerId: String(d.customerId ?? 'manual'),
        customerName: String(d.customerName ?? ''),
        deviceOrItem: String(d.deviceOrItem ?? ''),
        branchId: String(d.branchId ?? fallbackBranchId),
        startDate: String(d.startDate ?? ''),
        durationDays: Number(d.durationDays ?? 0),
        expirationDate: String(d.expirationDate ?? ''),
        conditions: String(d.conditions ?? ''),
        status: (d.status as WarrantyRecord['status']) || 'Active',
        createdAt: tsToIso(d.createdAt, nowIso),
      }));
      return {
        warranties: reconcileCollection(mapped, localState.warranties, queue, 'warranties').sort(
          (a, b) => b.createdAt.localeCompare(a.createdAt),
        ),
      };
    }
    case 'expenses': {
      const mapped: ExpenseRecord[] = docs.map((d) => ({
        id: d.id,
        branchId: String(d.branchId ?? fallbackBranchId),
        department: (d.department as ExpenseRecord['department']) || 'Shared',
        category: String(d.category ?? ''),
        description: String(d.description ?? ''),
        amount: Number(d.amount ?? 0),
        paymentMethod: (d.paymentMethod as ExpenseRecord['paymentMethod']) || 'Cash',
        employeeName: '',
        date: String(d.date ?? nowIso.slice(0, 10)),
        createdAt: tsToIso(d.createdAt, nowIso),
      }));
      return {
        expenses: reconcileCollection(mapped, localState.expenses, queue, 'expenses').sort((a, b) =>
          b.createdAt.localeCompare(a.createdAt),
        ),
      };
    }
    case 'shifts': {
      const mapped: CashShift[] = docs.map((d) => {
        const localMatch = localState.shifts.find((sh) => sh.id === d.id);
        const openedAt = tsToIso(d.openedAt, nowIso);
        const openingBalance = Number(d.openingBalance ?? 0);
        return {
          id: d.id,
          branchId: String(d.branchId ?? fallbackBranchId),
          employeeId: String(d.employeeId ?? ''),
          employeeName: String(d.employeeName ?? ''),
          openingBalance,
          cashDeposits: Number(d.cashDeposits ?? 0),
          cashWithdrawals: Number(d.cashWithdrawals ?? 0),
          actualBalance: typeof d.actualBalance === 'number' ? d.actualBalance : undefined,
          difference: typeof d.difference === 'number' ? d.difference : undefined,
          status: (d.status as CashShift['status']) || 'Open',
          openedAt,
          closedAt: d.closedAt ? tsToIso(d.closedAt, nowIso) : undefined,
          notes: String(d.notes ?? ''),
          movements: localMatch?.movements || [
            {
              id: `smov-${d.id}-open`,
              type: 'opening',
              amount: openingBalance,
              description: 'Opening cash float',
              employeeName: String(d.employeeName ?? ''),
              branchId: String(d.branchId ?? ''),
              at: openedAt,
            },
          ],
        };
      });
      return {
        shifts: reconcileCollection(mapped, localState.shifts, queue, 'shifts').sort((a, b) =>
          b.openedAt.localeCompare(a.openedAt),
        ),
      };
    }
  }
}

export async function pullCloudERPState(localState: ERPState): Promise<ERPState | null> {
  const user = auth.currentUser;
  if (!user || !user.emailVerified || !isBrowserOnline()) return null;

  const shopId = getShopDocIdForUser(user);
  const shopPath = `shops/${shopId}`;
  const shopRef = doc(db, 'shops', shopId);
  let shopSnap;
  try {
    shopSnap = await getDoc(shopRef);
  } catch (error) {
    if (isFirestoreOfflineError(error)) {
      return null;
    }
    handleFirestoreError(error, OperationType.GET, shopPath);
  }
  if (!shopSnap.exists() || shopSnap.metadata.hasPendingWrites) {
    return null;
  }

  const isOwnerAdmin = isBootstrappedOwnerEmail(user.email);
  const readSubcol = async (name: ShopSubcollection): Promise<CloudDoc[]> => {
    const path = `shops/${shopId}/${name}`;
    const constraints: QueryConstraint[] = isOwnerAdmin
      ? [limit(500)]
      : [where('ownerUid', '==', user.uid), limit(500)];
    try {
      const q = query(collection(db, 'shops', shopId, name), ...constraints);
      const snap = await getDocs(q);
      return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Record<string, unknown>) }));
    } catch (error) {
      if (isFirestoreOfflineError(error)) {
        throw error;
      }
      handleFirestoreError(error, OperationType.LIST, path);
    }
  };

  let results: CloudDoc[][];
  try {
    results = await Promise.all(SHOP_SUBCOLLECTIONS.map((name) => readSubcol(name)));
  } catch (error) {
    if (isFirestoreOfflineError(error)) {
      return null;
    }
    throw error;
  }
  let nextState: ERPState = {
    ...localState,
    settings: applyShopSettings(localState, shopSnap.data() as Record<string, unknown>),
  };
  SHOP_SUBCOLLECTIONS.forEach((name, idx) => {
    nextState = { ...nextState, ...applyCloudSubcollection(nextState, name, results[idx]) };
  });
  return {
    ...nextState,
    lastSyncedAt: new Date().toISOString(),
  };
}

function reportSnapshotError(
  error: unknown,
  operationType: OperationType,
  path: string,
  onError?: (err: Error) => void,
) {
  if (isFirestoreOfflineError(error)) {
    return;
  }
  try {
    handleFirestoreError(error, operationType, path);
  } catch (wrapped) {
    if (onError) {
      onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
    }
  }
}

export function subscribeToCloudERPState(
  user: { uid: string; email?: string | null; emailVerified: boolean },
  onStateUpdater: (updater: (prev: ERPState) => ERPState) => void,
  onError?: (err: Error) => void,
  onServerConnected?: () => void,
): Unsubscribe {
  if (!user.emailVerified) {
    return () => {};
  }

  const shopId = getShopDocIdForUser(user);
  const shopPath = `shops/${shopId}`;
  const isOwnerAdmin = isBootstrappedOwnerEmail(user.email);

  let disposed = false;
  let subUnsubs: Unsubscribe[] = [];
  let hadCachedSnapshot = false;
  let notifiedInitialConnect = false;

  const detachSubcollections = () => {
    for (const unsub of subUnsubs) {
      unsub();
    }
    subUnsubs = [];
  };

  const attachSubcollections = () => {
    if (disposed || subUnsubs.length > 0) return;
    const constraints: QueryConstraint[] = isOwnerAdmin
      ? [limit(500)]
      : [where('ownerUid', '==', user.uid), limit(500)];

    for (const colName of SHOP_SUBCOLLECTIONS) {
      const colPath = `shops/${shopId}/${colName}`;
      const q = query(collection(db, 'shops', shopId, colName), ...constraints);
      const unsub = onSnapshot(
        q,
        (snap) => {
          if (disposed) return;
          if (snap.metadata.fromCache && snap.empty && typeof navigator !== 'undefined' && navigator.onLine) {
            return;
          }
          const docs: CloudDoc[] = snap.docs.map((d) => ({
            id: d.id,
            ...(d.data() as Record<string, unknown>),
          }));
          const syncedAt = snap.metadata.fromCache ? undefined : new Date().toISOString();
          onStateUpdater((prev) => ({
            ...prev,
            ...applyCloudSubcollection(prev, colName, docs),
            ...(syncedAt ? { lastSyncedAt: syncedAt } : {}),
          }));
        },
        (error) => {
          if (disposed) return;
          reportSnapshotError(error, OperationType.LIST, colPath, onError);
        },
      );
      subUnsubs.push(unsub);
    }
  };

  const unsubShop = onSnapshot(
    doc(db, 'shops', shopId),
    { includeMetadataChanges: true },
    (shopSnap) => {
      if (disposed) return;
      const isOnline = isBrowserOnline();
      if (shopSnap.metadata.fromCache) {
        hadCachedSnapshot = true;
      } else if (!shopSnap.metadata.hasPendingWrites && (hadCachedSnapshot || !notifiedInitialConnect)) {
        hadCachedSnapshot = false;
        notifiedInitialConnect = true;
        onServerConnected?.();
      }
      if (shopSnap.exists()) {
        const shopData = shopSnap.data() as Record<string, unknown>;
        const syncedAt =
          shopSnap.metadata.fromCache || shopSnap.metadata.hasPendingWrites
            ? undefined
            : new Date().toISOString();
        onStateUpdater((prev) => ({
          ...prev,
          settings: applyShopSettings(prev, shopData),
          ...(syncedAt ? { lastSyncedAt: syncedAt } : {}),
        }));
        if (
          shouldAttachShopSubcollections(
            true,
            shopSnap.metadata.hasPendingWrites,
            shopSnap.metadata.fromCache,
            isOnline,
          )
        ) {
          attachSubcollections();
        }
      } else if (!shopSnap.metadata.fromCache) {
        detachSubcollections();
      }
    },
    (error) => {
      if (disposed) return;
      reportSnapshotError(error, OperationType.GET, shopPath, onError);
    },
  );

  return () => {
    disposed = true;
    unsubShop();
    detachSubcollections();
  };
}

export async function clearCloudERPData(repairNumbers: string[]): Promise<void> {
  const user = auth.currentUser;
  if (!user || !user.emailVerified || !navigator.onLine) return;

  const subcollections = [
    'branches',
    'employees',
    'customers',
    'suppliers',
    'inventory',
    'repairs',
    'softwareOrders',
    'sales',
    'warranties',
    'expenses',
    'shifts',
  ];

  const shopId = getShopDocIdForUser(user);
  const isOwnerAdmin = isBootstrappedOwnerEmail(user.email);

  for (const colName of subcollections) {
    try {
      const constraints: QueryConstraint[] = isOwnerAdmin
        ? [limit(500)]
        : [where('ownerUid', '==', user.uid), limit(500)];
      const snap = await getDocs(query(collection(db, 'shops', shopId, colName), ...constraints));
      await Promise.all(snap.docs.map((d) => deleteDoc(d.ref).catch(() => {})));
    } catch {
      // ignore if collection doesn't exist or user lacks delete permission
    }
  }

  for (const code of repairNumbers) {
    if (!code) continue;
    try {
      await deleteDoc(doc(db, 'publicTracking', code));
    } catch {
      // ignore
    }
  }
}

export function exportRowsToCsv(filename: string, headers: string[], rows: (string | number)[][]): void {
  const escape = (val: string | number) => {
    const s = String(val ?? '');
    if (s.includes(',') || s.includes('"') || s.includes('\n')) {
      return `"${s.replace(/"/g, '""')}"`;
    }
    return s;
  };
  const csv = [headers.map(escape).join(','), ...rows.map((r) => r.map(escape).join(','))].join('\n');
  const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
