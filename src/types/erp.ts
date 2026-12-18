export type LanguageCode = 'ckb' | 'en' | 'ar';
export type ThemeMode = 'light' | 'dark';

export type EmployeeRole =
  | 'Owner'
  | 'Administrator'
  | 'Repair Technician'
  | 'Software Technician'
  | 'Sales Employee'
  | 'Accountant'
  | 'Branch Manager';

export interface RolePermissions {
  viewSales: boolean;
  viewProfits: boolean;
  viewExpenses: boolean;
  viewCustomerDebts: boolean;
  viewInventory: boolean;
  viewReports: boolean;
  viewEmployees: boolean;
  allowNegativeStockOverride: boolean;
}

export interface Branch {
  id: string;
  name: string;
  city: string;
  phone: string;
  address: string;
  isMain: boolean;
}

export interface Employee {
  id: string;
  uid?: string;
  name: string;
  email: string;
  phone: string;
  role: EmployeeRole;
  branchId: string;
  commissionRate: number; // percentage 0..100
  permissions: RolePermissions;
  active: boolean;
}

export interface Customer {
  id: string;
  name: string;
  phone: string;
  notes: string;
  loyaltyPoints: number;
  totalEarnedPoints: number;
  totalRedeemedPoints: number;
  outstandingDebt: number;
  createdAt: string;
}

export interface Supplier {
  id: string;
  name: string;
  company: string;
  phone: string;
  outstandingDebt: number;
  notes: string;
  createdAt: string;
}

export type AccessoryCategory =
  | 'Chargers'
  | 'Cables'
  | 'Headphones'
  | 'Cases'
  | 'Screen Protectors'
  | 'Power Banks'
  | 'Speakers'
  | 'Other Accessories'
  | 'Spare Parts';

export interface InventoryItem {
  id: string;
  sku: string;
  barcode: string;
  name: string;
  category: AccessoryCategory;
  itemType: 'accessory' | 'spare_part';
  branchId: string;
  purchasePrice: number;
  sellingPrice: number;
  quantity: number;
  minStock: number;
  damagedCount: number;
  imageUrl?: string;
  supplierId?: string;
  updatedAt: string;
}

export interface StockMovement {
  id: string;
  itemId: string;
  itemName: string;
  branchId: string;
  toBranchId?: string;
  type: 'sale' | 'return' | 'repair_use' | 'purchase' | 'transfer_out' | 'transfer_in' | 'damaged' | 'adjustment';
  quantityDelta: number;
  unitCost: number;
  referenceId: string;
  employeeName: string;
  note: string;
  createdAt: string;
}

export interface PurchaseOrder {
  id: string;
  poNumber: string;
  supplierId: string;
  supplierName: string;
  branchId: string;
  items: { itemId: string; itemName: string; quantity: number; unitCost: number }[];
  totalCost: number;
  paidAmount: number;
  status: 'Received' | 'Ordered';
  createdAt: string;
}

export type RepairStatus =
  | 'Received'
  | 'Diagnosing'
  | 'In Progress'
  | 'Waiting for Parts'
  | 'Completed'
  | 'Delivered';

export interface RepairPartUsed {
  itemId: string;
  itemName: string;
  quantity: number;
  unitCost: number;
}

export interface RepairOrder {
  id: string;
  repairNumber: string;
  branchId: string;
  customerId: string;
  customerName: string;
  customerPhone: string;
  deviceBrand: string;
  deviceModel: string;
  imei: string;
  serialNumber: string;
  condition: string;
  problemDescription: string;
  devicePhotos: string[]; // data URLs or asset paths
  technicianId: string;
  technicianName: string;
  repairDescription: string;
  sparePartsUsed: RepairPartUsed[];
  partsCost: number;
  repairExpense: number;
  servicePrice: number;
  technicianCommission: number;
  advancePayment: number;
  paidAmount: number;
  remainingBalance: number;
  expectedDeliveryDate: string;
  status: RepairStatus;
  warrantyDays: number;
  history: { status: RepairStatus; note: string; at: string; by: string }[];
  createdAt: string;
  updatedAt: string;
}

export interface SoftwareOrder {
  id: string;
  orderNumber: string;
  branchId: string;
  customerId: string;
  customerName: string;
  customerPhone: string;
  deviceBrand: string;
  deviceModel: string;
  imei: string;
  category: string;
  description: string;
  technicianId: string;
  technicianName: string;
  serviceCost: number;
  sellingPrice: number;
  employeeCommission: number;
  paidAmount: number;
  paymentStatus: 'Paid' | 'Partial' | 'Unpaid';
  completionStatus: 'Pending' | 'In Progress' | 'Completed';
  createdAt: string;
  updatedAt: string;
}

export interface SaleLineItem {
  itemId: string;
  name: string;
  barcode: string;
  quantity: number;
  returnedQuantity: number;
  unitCost: number;
  unitPrice: number;
  imei?: string;
}

export type PaymentMethod = 'Cash' | 'Card' | 'Mobile Wallet' | 'Credit';

export interface SaleOrder {
  id: string;
  invoiceNumber: string;
  branchId: string;
  customerId?: string;
  customerName: string;
  items: SaleLineItem[];
  subtotal: number;
  discount: number;
  loyaltyRedeemedPoints: number;
  loyaltyDiscountAmount: number;
  taxAmount: number;
  total: number;
  costOfGoods: number;
  returnedAmount: number;
  returnedCost: number;
  paidAmount: number;
  paymentMethod: PaymentMethod;
  status: 'Completed' | 'Returned' | 'Partial Return';
  employeeId: string;
  employeeName: string;
  createdAt: string;
}

export interface WarrantyRecord {
  id: string;
  receiptNumber: string;
  sourceType: 'repair' | 'sale' | 'manual';
  sourceId: string;
  imei: string;
  customerId: string;
  customerName: string;
  deviceOrItem: string;
  branchId: string;
  startDate: string;
  durationDays: number;
  expirationDate: string;
  conditions: string;
  status: 'Active' | 'Expired' | 'Claimed' | 'Void';
  createdAt: string;
}

export type ExpenseDepartment = 'Shared' | 'Repair' | 'Software' | 'Accessories';

export interface ExpenseRecord {
  id: string;
  branchId: string;
  department: ExpenseDepartment;
  category: string;
  description: string;
  amount: number;
  paymentMethod: PaymentMethod;
  employeeName: string;
  date: string;
  createdAt: string;
}

export interface PaymentRecord {
  id: string;
  branchId: string;
  entityType: 'customer' | 'supplier' | 'loyalty';
  entityId: string;
  entityName: string;
  amount: number;
  pointsDelta?: number;
  paymentMethod: PaymentMethod;
  direction: 'in' | 'out';
  referenceId?: string;
  employeeName: string;
  note: string;
  createdAt: string;
}

export interface CashShift {
  id: string;
  branchId: string;
  employeeId: string;
  employeeName: string;
  openingBalance: number;
  cashDeposits: number;
  cashWithdrawals: number;
  actualBalance?: number;
  difference?: number;
  status: 'Open' | 'Closed';
  openedAt: string;
  closedAt?: string;
  notes: string;
  movements: {
    id: string;
    type: 'opening' | 'deposit' | 'withdrawal' | 'sale_cash' | 'repair_cash' | 'software_cash' | 'debt_in' | 'supplier_out' | 'expense_cash' | 'closing';
    amount: number;
    description: string;
    employeeName: string;
    branchId: string;
    at: string;
  }[];
}

export interface ActivityLog {
  id: string;
  branchId: string;
  employeeName: string;
  role: EmployeeRole;
  action: string;
  department: string;
  details: string;
  createdAt: string;
}

export interface StoreSettings {
  storeName: string;
  logoUrl: string;
  address: string;
  phone: string;
  currency: string;
  taxRate: number;
  defaultWarrantyDays: number;
  warrantyConditions: string;
  pointsPerAmount: number; // e.g. 1 point per $10
  amountPerPointUnit: number; // e.g. $10
  pointRedeemValue: number; // e.g. $0.50 per point
  invoiceFooterNote: string;
  language: LanguageCode;
  theme: ThemeMode;
  publicTrackingUrl?: string;
  autoBackupEnabled: boolean;
  lastBackupAt?: string;
}

export interface SyncMutation {
  id: string;
  collection: string;
  docId: string;
  action: 'upsert' | 'delete';
  payload: Record<string, unknown>;
  createdAt: string;
  retries: number;
}

export interface ERPState {
  settings: StoreSettings;
  branches: Branch[];
  employees: Employee[];
  activeEmployeeId: string;
  activeBranchId: string; // 'ALL' or specific branchId
  customers: Customer[];
  suppliers: Supplier[];
  inventory: InventoryItem[];
  stockMovements: StockMovement[];
  purchaseOrders: PurchaseOrder[];
  repairs: RepairOrder[];
  softwareOrders: SoftwareOrder[];
  sales: SaleOrder[];
  warranties: WarrantyRecord[];
  expenses: ExpenseRecord[];
  payments: PaymentRecord[];
  shifts: CashShift[];
  activityLogs: ActivityLog[];
  processedTxIds: string[];
  pendingSyncQueue: SyncMutation[];
  lastSyncedAt?: string;
}
