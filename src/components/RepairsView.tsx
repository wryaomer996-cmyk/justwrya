import React, { useMemo, useState } from 'react';
import { Check, Copy, Info, Pencil, Plus, QrCode, Search, Tag, Wrench } from 'lucide-react';
import type { ERPState, LanguageCode, RepairOrder, RepairStatus, RolePermissions } from '../types/erp';
import { TRANSLATIONS } from '../i18n/translations';
import {
  computeRepairMetrics,
  computeRepairProfitSummary,
  formatSignedCurrency,
  roundMoney,
  type RepairProfitPeriod,
} from '../utils/accounting';
import {
  buildPublicTrackingUrl,
  isGenericDeviceLabel,
  normalizeRepairStatus,
  normalizeSoftwareStatus,
} from '../utils/trackingUrl';
import { QrCodeImage } from './QrAndBarcode';
import { PhoneStickerModal, type PhoneStickerData } from './PhoneStickerModal';
import { RepairProfitSummaryCard, type RepairProfitSummaryLabels } from './RepairProfitSummaryCard';

const REPAIR_COPY: Record<
  LanguageCode,
  {
    all: string;
    searchPlaceholder: string;
    customerNameLabel: string;
    customerNamePlaceholder: string;
    phoneLabel: string;
    phonePlaceholder: string;
    priceLabel: string;
    pricePlaceholder: string;
    problemLabel: string;
    problemPlaceholder: string;
    problemOrDevice: string;
    walkIn: string;
    defaultProblem: string;
    nameRequired: string;
    invalidPrice: string;
    createFailed: string;
    updateFailed: string;
    workNotes: string;
    workNotesPlaceholder: string;
    addPart: string;
    noAdditionalPart: string;
    stock: string;
    qty: string;
    repairExpense: string;
    warrantyDays: string;
    signInNoticeTitle: string;
    signInNoticeBody: string;
    stickerBtn: string;
    costOptionalLabel: string;
    costPlaceholder: string;
    invalidCost: string;
    estimatedProfit: string;
    estimatedLoss: string;
    priceAndCostCol: string;
    profitCol: string;
    costLabel: string;
    addCostHint: string;
    loss: string;
    margin: string;
    filteredTotal: string;
    externalExpenseLabel: string;
    liveBreakdownTitle: string;
    stockParts: string;
    newPartTag: string;
    techCommission: string;
    profitSummary: RepairProfitSummaryLabels;
  }
> = {
  ckb: {
    all: 'هەمووی',
    searchPlaceholder: 'گەڕان بە ناو، ژمارە تەلەفۆن، کێشە یان ژمارەی وەسڵ...',
    customerNameLabel: 'ناوی کڕیار',
    customerNamePlaceholder: 'نموونە: ئازاد کەریم',
    phoneLabel: 'ژمارە تەلەفۆن',
    phonePlaceholder: '0750 000 0000',
    priceLabel: 'نرخی چاککردنەوە',
    pricePlaceholder: '0',
    problemLabel: 'کێشەی ئامێر',
    problemPlaceholder: 'کێشەکە بە کورتی بنووسە (نموونە: شاشە شکاوە، شەحن ناکات)...',
    problemOrDevice: 'کێشە / ئامێر',
    walkIn: 'کڕیاری گشتی',
    defaultProblem: 'چاککردنەوەی گشتی',
    nameRequired: 'تکایە ناوی کڕیار بنووسە.',
    invalidPrice: 'تکایە نرخێکی دروست بنووسە.',
    createFailed: 'نەتوانرا داواکاری چاککردنەوەکە تۆمار بکرێت.',
    updateFailed: 'نەتوانرا گۆڕانکارییەکان پاشەکەوت بکرێن.',
    workNotes: 'تێبینی چاککردنەوە',
    workNotesPlaceholder: 'ئەو کارەی ئەنجامدراوە...',
    addPart: 'زیادکردنی پارچە',
    noAdditionalPart: '-- بێ پارچەی زیادە --',
    stock: 'کۆگا',
    qty: 'دانە',
    repairExpense: 'خەرجی چاککردنەوە',
    warrantyDays: 'گەرەنتی (ڕۆژ)',
    signInNoticeTitle: 'ئاگاداری هاوکاتکردنی دۆخی QR',
    signInNoticeBody:
      'ئێستا بە هەژماری Google نەچوویتەتە ژوورەوە. بۆ ئەوەی کاتێک دۆخ دەگۆڕیت بۆ «تەواوبووە» ڕاستەوخۆ لەسەر مۆبایلی کڕیار دەربکەوێت، لە سەرەوە بە Google بچۆژوورەوە.',
    stickerBtn: 'ستیکەر',
    costOptionalLabel: 'تێچوو / پارچە (ئارەزوومەندانە)',
    costPlaceholder: '0',
    invalidCost: 'تکایە تێچوویەکی دروست بنووسە.',
    estimatedProfit: 'قازانجی پێشبینیکراو',
    estimatedLoss: 'زیانی پێشبینیکراو',
    priceAndCostCol: 'نرخ / تێچوو',
    profitCol: 'قازانجی سافی',
    costLabel: 'تێچوو',
    addCostHint: '+ تێچوو',
    loss: 'زیان',
    margin: 'ڕێژەی قازانج',
    filteredTotal: 'کۆی گشتی',
    externalExpenseLabel: 'خەرجی / پارچەی دەرەکی',
    liveBreakdownTitle: 'شیکاری قازانجی ئەم داواکارییە',
    stockParts: 'پارچەی کۆگا',
    newPartTag: 'نوێ',
    techCommission: 'کۆمیسیۆنی تەکنیکیار',
    profitSummary: {
      title: 'پوختەی قازانجی چاککردنەوە',
      formula: 'داهات − (پارچە + خەرجی + کۆمیسیۆن) = قازانجی سافی',
      periodToday: 'ئەمڕۆ',
      periodMonth: 'ئەم مانگە',
      periodAll: 'هەمووی',
      totalRevenue: 'کۆی داهات',
      totalCosts: 'کۆی تێچووەکان',
      unpaidRemaining: 'پارەی ماوە',
      netProfit: 'قازانجی سافی',
      netLoss: 'زیانی سافی',
      loss: 'زیان',
      ordersUnit: 'داواکاری',
      collected: 'وەرگیراو',
      allCollected: 'هەمووی وەرگیراوە',
      parts: 'پارچە',
      expenses: 'خەرجی',
      deptExpenses: 'خەرجی بەش',
      commission: 'کۆمیسیۆن',
      margin: 'ڕێژەی قازانج',
      costTip: 'بۆ دەرکردنی قازانجی ورد، لە کاتی تۆمارکردن یان «دەستکاری» تێچووی پارچە و خەرجی بنووسە.',
      revenue: 'داهات',
      noRepairOrders: 'هیچ داواکارییەکی چاککردنەوە لەم ماوەیەدا نییە.',
    },
  },
  en: {
    all: 'All',
    searchPlaceholder: 'Search by name, phone, problem, or repair #...',
    customerNameLabel: 'Customer Name',
    customerNamePlaceholder: 'e.g. Azad Karim',
    phoneLabel: 'Phone Number',
    phonePlaceholder: '0750 000 0000',
    priceLabel: 'Repair Price',
    pricePlaceholder: '0',
    problemLabel: 'Problem Description',
    problemPlaceholder: 'Briefly describe the issue (e.g. cracked screen, not charging)...',
    problemOrDevice: 'Problem / Device',
    walkIn: 'Walk-in Customer',
    defaultProblem: 'General service',
    nameRequired: 'Please enter the customer name.',
    invalidPrice: 'Please enter a valid repair price.',
    createFailed: 'Could not create repair order.',
    updateFailed: 'Could not update repair order.',
    workNotes: 'Repair Work Notes',
    workNotesPlaceholder: 'Diagnostic findings, work performed...',
    addPart: 'Add Spare Part',
    noAdditionalPart: '-- No additional part --',
    stock: 'Stock',
    qty: 'Qty',
    repairExpense: 'Repair Expense',
    warrantyDays: 'Warranty (Days)',
    signInNoticeTitle: 'Live QR Status Sync Notice',
    signInNoticeBody:
      'You are not signed in with Google. Sign in from the top bar so status updates (such as Completed) appear immediately on the customer’s phone when they scan the QR code.',
    stickerBtn: 'Sticker',
    costOptionalLabel: 'Cost / Part (optional)',
    costPlaceholder: '0',
    invalidCost: 'Please enter a valid cost.',
    estimatedProfit: 'Estimated Profit',
    estimatedLoss: 'Estimated Loss',
    priceAndCostCol: 'Price / Cost',
    profitCol: 'Net Profit',
    costLabel: 'Cost',
    addCostHint: '+ Cost',
    loss: 'Loss',
    margin: 'Margin',
    filteredTotal: 'Total',
    externalExpenseLabel: 'Expense / External Part',
    liveBreakdownTitle: 'Live Profit Breakdown',
    stockParts: 'Stock Parts',
    newPartTag: 'new',
    techCommission: 'Technician Commission',
    profitSummary: {
      title: 'Repair Profit Summary',
      formula: 'Revenue − (Parts + Expenses + Commission) = Net Profit',
      periodToday: 'Today',
      periodMonth: 'This Month',
      periodAll: 'All Time',
      totalRevenue: 'Total Revenue',
      totalCosts: 'Total Costs',
      unpaidRemaining: 'Remaining',
      netProfit: 'Net Profit',
      netLoss: 'Net Loss',
      loss: 'Loss',
      ordersUnit: 'orders',
      collected: 'Collected',
      allCollected: 'Fully collected',
      parts: 'Parts',
      expenses: 'Expenses',
      deptExpenses: 'Dept. exp',
      commission: 'Commission',
      margin: 'Margin',
      costTip: 'Enter part cost or expense when creating or editing a repair for accurate profit.',
      revenue: 'Revenue',
      noRepairOrders: 'No repair orders recorded in this period.',
    },
  },
  ar: {
    all: 'الكل',
    searchPlaceholder: 'ابحث بالاسم أو الهاتف أو المشكلة أو رقم الإيصال...',
    customerNameLabel: 'اسم العميل',
    customerNamePlaceholder: 'مثال: آزاد كريم',
    phoneLabel: 'رقم الهاتف',
    phonePlaceholder: '0750 000 0000',
    priceLabel: 'سعر الصيانة',
    pricePlaceholder: '0',
    problemLabel: 'وصف المشكلة',
    problemPlaceholder: 'اكتب المشكلة باختصار (مثال: كسر الشاشة، لا يشحن)...',
    problemOrDevice: 'المشكلة / الجهاز',
    walkIn: 'عميل عام',
    defaultProblem: 'صيانة عامة',
    nameRequired: 'يرجى إدخال اسم العميل.',
    invalidPrice: 'يرجى إدخال سعر صيانة صحيح.',
    createFailed: 'تعذر إنشاء طلب الصيانة.',
    updateFailed: 'تعذر حفظ التعديلات.',
    workNotes: 'ملاحظات الصيانة',
    workNotesPlaceholder: 'تفاصيل الفحص والعمل المنفذ...',
    addPart: 'إضافة قطعة غيار',
    noAdditionalPart: '-- بدون قطعة إضافية --',
    stock: 'المخزون',
    qty: 'الكمية',
    repairExpense: 'مصروف الصيانة',
    warrantyDays: 'الضمان (أيام)',
    signInNoticeTitle: 'تنبيه تحديث حالة رمز QR',
    signInNoticeBody:
      'أنت غير مسجل الدخول بحساب Google. سجّل الدخول من الأعلى حتى تظهر تحديثات الحالة (مثل مكتمل) فوراً على هاتف العميل عند مسح الرمز.',
    stickerBtn: 'ملصق',
    costOptionalLabel: 'التكلفة / القطعة (اختياري)',
    costPlaceholder: '0',
    invalidCost: 'يرجى إدخال تكلفة صحيحة.',
    estimatedProfit: 'الربح المتوقع',
    estimatedLoss: 'الخسارة المتوقعة',
    priceAndCostCol: 'السعر / التكلفة',
    profitCol: 'صافي الربح',
    costLabel: 'التكلفة',
    addCostHint: '+ تكلفة',
    loss: 'خسارة',
    margin: 'الهامش',
    filteredTotal: 'الإجمالي',
    externalExpenseLabel: 'المصروف / قطعة خارجية',
    liveBreakdownTitle: 'تفصيل ربح هذا الطلب',
    stockParts: 'قطع المخزون',
    newPartTag: 'جديد',
    techCommission: 'عمولة الفني',
    profitSummary: {
      title: 'ملخص أرباح الصيانة',
      formula: 'الإيراد − (القطع + المصاريف + العمولة) = صافي الربح',
      periodToday: 'اليوم',
      periodMonth: 'هذا الشهر',
      periodAll: 'الكل',
      totalRevenue: 'إجمالي الإيراد',
      totalCosts: 'إجمالي التكاليف',
      unpaidRemaining: 'المبلغ المتبقي',
      netProfit: 'صافي الربح',
      netLoss: 'صافي الخسارة',
      loss: 'خسارة',
      ordersUnit: 'طلب',
      collected: 'المحصّل',
      allCollected: 'تم التحصيل بالكامل',
      parts: 'القطع',
      expenses: 'المصاريف',
      deptExpenses: 'مصاريف القسم',
      commission: 'العمولة',
      margin: 'الهامش',
      costTip: 'أدخل تكلفة القطعة أو المصروف عند الإنشاء أو التعديل لحساب الربح بدقة.',
      revenue: 'الإيراد',
      noRepairOrders: 'لا توجد طلبات صيانة في هذه الفترة.',
    },
  },
};

const REPAIR_STATUSES: RepairStatus[] = ['Received', 'Completed'];

function getLocalTodayIso(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

interface RepairsViewProps {
  state: ERPState;
  isSignedIn?: boolean;
  permissions?: RolePermissions;
  onCreateRepair: (payload: {
    customerId?: string;
    customerName: string;
    customerPhone: string;
    branchId: string;
    deviceBrand: string;
    deviceModel: string;
    imei: string;
    serialNumber: string;
    condition: string;
    problemDescription: string;
    devicePhotos: string[];
    technicianId: string;
    repairDescription: string;
    partItemId?: string;
    partQty: number;
    repairExpense: number;
    servicePrice: number;
    advancePayment: number;
    expectedDeliveryDate: string;
    warrantyDays: number;
  }) => { ok: boolean; error?: string; repair?: RepairOrder };
  onUpdateStatus: (repairId: string, status: RepairStatus) => void;
  onUpdateRepairDetails?: (
    repairId: string,
    payload: {
      technicianId: string;
      repairDescription: string;
      partItemId?: string;
      partQty: number;
      repairExpense: number;
      servicePrice: number;
      expectedDeliveryDate: string;
      warrantyDays: number;
    },
  ) => { ok: boolean; error?: string };
  onCollectPayment: (repairId: string, amount: number) => void;
}

export const RepairsView: React.FC<RepairsViewProps> = ({
  state,
  isSignedIn = false,
  permissions,
  onCreateRepair,
  onUpdateStatus,
  onUpdateRepairDetails,
  onCollectPayment,
}) => {
  const lang = state.settings.language;
  const t = TRANSLATIONS[lang];
  const copy = REPAIR_COPY[lang];
  const cur = state.settings.currency;
  const canViewProfits = permissions ? permissions.viewProfits : true;
  const [profitPeriod, setProfitPeriod] = useState<RepairProfitPeriod>('all');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [showCreate, setShowCreate] = useState(false);
  const [receiptOrderId, setReceiptOrderId] = useState<string | null>(null);
  const [fallbackReceipt, setFallbackReceipt] = useState<RepairOrder | null>(null);
  const [stickerData, setStickerData] = useState<PhoneStickerData | null>(null);
  const [payOrder, setPayOrder] = useState<RepairOrder | null>(null);
  const [payAmount, setPayAmount] = useState('');
  const [editOrder, setEditOrder] = useState<RepairOrder | null>(null);
  const [editTechId, setEditTechId] = useState('');
  const [editDesc, setEditDesc] = useState('');
  const [editExpense, setEditExpense] = useState('0');
  const [editPrice, setEditPrice] = useState('0');
  const [editDate, setEditDate] = useState('');
  const [editWarrantyDays, setEditWarrantyDays] = useState('0');
  const [editError, setEditError] = useState('');
  const [formError, setFormError] = useState('');
  const [copiedLink, setCopiedLink] = useState(false);

  // Simplified 4-field form state (+ optional cost/part expense)
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [servicePrice, setServicePrice] = useState('');
  const [repairExpense, setRepairExpense] = useState('');
  const [problemDescription, setProblemDescription] = useState('');

  const receiptOrder = useMemo(() => {
    if (!receiptOrderId) return null;
    return state.repairs.find((r) => r.id === receiptOrderId) || fallbackReceipt;
  }, [receiptOrderId, state.repairs, fallbackReceipt]);

  const branchRepairs = useMemo(
    () =>
      state.activeBranchId === 'ALL'
        ? state.repairs
        : state.repairs.filter((r) => r.branchId === state.activeBranchId),
    [state.repairs, state.activeBranchId],
  );

  const profitSummary = useMemo(() => {
    const branchExpenses =
      state.activeBranchId === 'ALL'
        ? state.expenses
        : state.expenses.filter((e) => e.branchId === state.activeBranchId);
    return computeRepairProfitSummary(branchRepairs, branchExpenses, profitPeriod);
  }, [branchRepairs, state.expenses, state.activeBranchId, profitPeriod]);

  const filteredRepairs = useMemo(() => {
    const q = search.trim().toLowerCase();
    return branchRepairs.filter((r) => {
      if (statusFilter !== 'ALL' && normalizeRepairStatus(r.status) !== statusFilter) return false;
      if (!q) return true;
      return (
        r.repairNumber.toLowerCase().includes(q) ||
        r.customerName.toLowerCase().includes(q) ||
        r.customerPhone.toLowerCase().includes(q) ||
        r.problemDescription.toLowerCase().includes(q) ||
        r.deviceBrand.toLowerCase().includes(q) ||
        r.deviceModel.toLowerCase().includes(q) ||
        r.imei.toLowerCase().includes(q)
      );
    });
  }, [branchRepairs, statusFilter, search]);

  const filteredTotals = useMemo(() => {
    return filteredRepairs.reduce(
      (acc, order) => {
        const m = computeRepairMetrics(order);
        acc.price = roundMoney(acc.price + order.servicePrice);
        acc.cost = roundMoney(acc.cost + m.totalCost);
        acc.profit = roundMoney(acc.profit + m.netProfit);
        acc.remaining = roundMoney(acc.remaining + m.remainingBalance);
        return acc;
      },
      { price: 0, cost: 0, profit: 0, remaining: 0 },
    );
  }, [filteredRepairs]);

  const openEditModal = (order: RepairOrder) => {
    setEditError('');
    setEditOrder(order);
    setEditTechId(order.technicianId);
    setEditDesc(order.repairDescription);
    setEditExpense(String(order.repairExpense));
    setEditPrice(String(order.servicePrice));
    const existingDate = (order.expectedDeliveryDate || '').trim();
    const resolvedDate =
      existingDate && existingDate !== 'TBD'
        ? existingDate.slice(0, 10)
        : (order.createdAt || '').slice(0, 10) || getLocalTodayIso();
    setEditDate(resolvedDate);
    setEditWarrantyDays(String(order.warrantyDays));
  };

  const openReceipt = (order: RepairOrder) => {
    setFallbackReceipt(order);
    setReceiptOrderId(order.id);
    setCopiedLink(false);
  };

  const closeReceipt = () => {
    setReceiptOrderId(null);
    setFallbackReceipt(null);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    const cleanName = customerName.trim();
    if (!cleanName) {
      setFormError(copy.nameRequired);
      return;
    }
    const rawPrice = servicePrice.trim();
    const price = rawPrice === '' ? 0 : Number(rawPrice);
    if (Number.isNaN(price) || price < 0) {
      setFormError(copy.invalidPrice);
      return;
    }
    const rawExpense = repairExpense.trim();
    const expense = rawExpense === '' ? 0 : Number(rawExpense);
    if (Number.isNaN(expense) || expense < 0) {
      setFormError(copy.invalidCost);
      return;
    }

    const resolvedBranchId =
      state.activeBranchId === 'ALL'
        ? state.branches[0]?.id || 'branch-erbil'
        : state.activeBranchId;
    const resolvedTechId =
      state.employees.find((emp) => emp.role === 'Repair Technician')?.id ||
      state.employees[0]?.id ||
      'emp-owner';

    const res = onCreateRepair({
      customerName: cleanName,
      customerPhone: customerPhone.trim(),
      branchId: resolvedBranchId,
      deviceBrand: 'Mobile',
      deviceModel: 'Device',
      imei: '',
      serialNumber: '',
      condition: '',
      problemDescription: problemDescription.trim() || copy.defaultProblem,
      devicePhotos: [],
      technicianId: resolvedTechId,
      repairDescription: '',
      partQty: 1,
      repairExpense: roundMoney(expense),
      servicePrice: roundMoney(price),
      advancePayment: 0,
      expectedDeliveryDate: getLocalTodayIso(),
      warrantyDays: 0,
    });

    if (!res.ok) {
      setFormError(res.error || copy.createFailed);
      return;
    }
    setShowCreate(false);
    setCustomerName('');
    setCustomerPhone('');
    setServicePrice('');
    setRepairExpense('');
    setProblemDescription('');
    if (res.repair) {
      openReceipt(res.repair);
    }
  };

  const currentOrigin = typeof window !== 'undefined' ? window.location.origin : '';

  const getTrackingUrl = (order: RepairOrder) => {
    const branchName =
      state.branches.find((b) => b.id === order.branchId)?.name || 'Main Branch';
    return buildPublicTrackingUrl({
      repairNumber: order.repairNumber,
      deviceBrand: order.deviceBrand,
      deviceModel: order.deviceModel,
      status: normalizeSoftwareStatus(order.status),
      expectedDeliveryDate: order.expectedDeliveryDate,
      branchName,
      configuredUrl: state.settings.publicTrackingUrl,
      currentOrigin,
    });
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <Wrench className="w-5 h-5 text-blue-700 dark:text-blue-400" />
          <h1 className="text-xl font-semibold text-slate-900 dark:text-slate-100">
            {t.repairs.title}
          </h1>
        </div>
        <button
          type="button"
          onClick={() => {
            setFormError('');
            setShowCreate(true);
          }}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-medium bg-blue-700 text-white hover:bg-blue-800 transition-colors whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>{t.repairs.newOrder}</span>
        </button>
      </div>

      {/* Profit & Cost Overview Strip */}
      {canViewProfits && (
        <RepairProfitSummaryCard
          summary={profitSummary}
          currency={cur}
          period={profitPeriod}
          onPeriodChange={setProfitPeriod}
          labels={copy.profitSummary}
        />
      )}

      {/* Filters */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-paper dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-3">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="w-4 h-4 text-slate-400 absolute start-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={copy.searchPlaceholder}
            aria-label={t.common.search}
            className="w-full ps-9 pe-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
          />
        </div>
        <div className="flex items-center gap-1 flex-wrap bg-slate-100 dark:bg-slate-800 p-1 rounded-lg">
          <button
            type="button"
            onClick={() => setStatusFilter('ALL')}
            className={`px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
              statusFilter === 'ALL'
                ? 'bg-paper dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            {copy.all} ({branchRepairs.length})
          </button>
          {REPAIR_STATUSES.map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                statusFilter === st
                  ? 'bg-paper dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              {t.repairs.statuses[st] || st}
            </button>
          ))}
        </div>
      </div>

      {/* Repair Orders Table */}
      <div className="bg-paper dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
                <th className="text-start py-3 ps-3 pe-2 font-medium whitespace-nowrap">{t.repairs.repairNumber}</th>
                <th className="text-start py-3 px-2 font-medium whitespace-nowrap">{t.common.customer}</th>
                <th className="text-start py-3 px-2 font-medium whitespace-nowrap">{copy.problemOrDevice}</th>
                <th className="text-start py-3 px-2 font-medium whitespace-nowrap">{t.common.status}</th>
                <th className="text-end py-3 px-2 font-medium whitespace-nowrap">
                  {canViewProfits ? copy.priceAndCostCol : copy.priceLabel}
                </th>
                {canViewProfits && (
                  <th className="text-end py-3 px-2 font-medium whitespace-nowrap">
                    {copy.profitCol}
                  </th>
                )}
                <th className="text-end py-3 px-2 font-medium whitespace-nowrap">
                  {t.common.remaining}
                </th>
                <th className="text-end py-3 ps-2 pe-3 font-medium whitespace-nowrap">{t.common.actions}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {filteredRepairs.length === 0 ? (
                <tr>
                  <td colSpan={canViewProfits ? 8 : 7} className="py-8 text-center text-slate-500 text-sm">
                    {t.common.noData}
                  </td>
                </tr>
              ) : (
                filteredRepairs.map((order) => {
                  const metrics = computeRepairMetrics(order);
                  const genericDevice = isGenericDeviceLabel(order.deviceBrand, order.deviceModel);
                  return (
                    <tr key={order.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                      <td className="py-3 ps-3 pe-2 font-mono tabular-nums text-xs font-semibold text-blue-700 dark:text-blue-400 whitespace-nowrap">
                        <span dir="ltr" className="inline-block">
                          {order.repairNumber}
                        </span>
                        {order.createdAt && (
                          <div dir="ltr" className="text-[11px] font-normal text-slate-500 dark:text-slate-400">
                            {order.createdAt.slice(0, 10)}
                          </div>
                        )}
                      </td>
                      <td className="py-3 px-2 max-w-[140px]">
                        <div className="font-medium text-slate-900 dark:text-slate-100 truncate">
                          {order.customerName === 'Walk-in Customer' ? copy.walkIn : order.customerName}
                        </div>
                        {order.customerPhone && order.customerPhone !== 'N/A' && (
                          <div dir="ltr" className="text-xs font-mono text-slate-500 dark:text-slate-400 inline-block">
                            {order.customerPhone}
                          </div>
                        )}
                      </td>
                      <td className="py-3 px-2 max-w-[180px]">
                        {genericDevice ? (
                          <div className="text-slate-900 dark:text-slate-100 text-xs leading-relaxed">
                            {order.problemDescription}
                          </div>
                        ) : (
                          <>
                            <div className="text-slate-900 dark:text-slate-100 truncate">
                              {order.deviceBrand} {order.deviceModel}
                            </div>
                            <div className="text-xs text-slate-500 dark:text-slate-400 truncate">
                              {order.problemDescription || (order.imei ? `IMEI ${order.imei}` : '')}
                            </div>
                          </>
                        )}
                      </td>
                      <td className="py-3 px-2">
                        <select
                          aria-label={`Status for ${order.repairNumber}`}
                          value={normalizeRepairStatus(order.status)}
                          onChange={(e) => onUpdateStatus(order.id, e.target.value as RepairStatus)}
                          className="text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-paper dark:bg-slate-950 text-slate-900 dark:text-slate-100 px-2 py-1.5"
                        >
                          {REPAIR_STATUSES.map((st) => (
                            <option key={st} value={st}>
                              {t.repairs.statuses[st] || st}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="py-3 px-2 text-end whitespace-nowrap">
                        <div className="font-medium text-slate-900 dark:text-slate-100">
                          <span dir="ltr" className="font-mono tabular-nums inline-block">
                            {formatSignedCurrency(order.servicePrice, cur)}
                          </span>
                        </div>
                        {canViewProfits && (
                          <div className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                            {onUpdateRepairDetails ? (
                              <button
                                type="button"
                                onClick={() => openEditModal(order)}
                                className="hover:text-blue-700 dark:hover:text-blue-400 transition-colors"
                              >
                                {metrics.totalCost > 0 ? (
                                  <>
                                    {copy.costLabel}:{' '}
                                    <span dir="ltr" className="font-mono tabular-nums inline-block">
                                      {formatSignedCurrency(metrics.totalCost, cur)}
                                    </span>
                                  </>
                                ) : (
                                  <span className="text-slate-500 dark:text-slate-400 hover:text-blue-700 dark:hover:text-blue-400">
                                    {copy.addCostHint}
                                  </span>
                                )}
                              </button>
                            ) : (
                              <>
                                {copy.costLabel}:{' '}
                                <span dir="ltr" className="font-mono tabular-nums inline-block">
                                  {formatSignedCurrency(metrics.totalCost, cur)}
                                </span>
                              </>
                            )}
                          </div>
                        )}
                      </td>
                      {canViewProfits && (
                        <td className="py-3 px-2 text-end whitespace-nowrap">
                          <div
                            className={`font-semibold ${
                              metrics.netProfit < 0
                                ? 'text-rose-600 dark:text-rose-400'
                                : 'text-emerald-600 dark:text-emerald-400'
                            }`}
                          >
                            <span dir="ltr" className="font-mono tabular-nums inline-block">
                              {formatSignedCurrency(metrics.netProfit, cur, true)}
                            </span>
                          </div>
                          {(metrics.netProfit < 0 || order.servicePrice > 0) && (
                            <div
                              className={`mt-0.5 text-[11px] ${
                                metrics.netProfit < 0
                                  ? 'text-rose-600 dark:text-rose-400'
                                  : 'text-slate-500 dark:text-slate-400'
                              }`}
                            >
                              {metrics.netProfit < 0 && copy.loss}
                              {metrics.netProfit < 0 && order.servicePrice > 0 && ' · '}
                              {order.servicePrice > 0 && (
                                <span dir="ltr" className="font-mono tabular-nums inline-block">
                                  {metrics.marginPercent.toFixed(0)}%
                                </span>
                              )}
                            </div>
                          )}
                        </td>
                      )}
                      <td className="py-3 px-2 text-end whitespace-nowrap">
                        <span
                          dir="ltr"
                          className={`font-mono tabular-nums inline-block ${
                            metrics.remainingBalance > 0
                              ? 'text-rose-600 dark:text-rose-400 font-semibold'
                              : 'text-emerald-600 dark:text-emerald-400'
                          }`}
                        >
                          {formatSignedCurrency(metrics.remainingBalance, cur)}
                        </span>
                      </td>
                      <td className="py-3 ps-2 pe-3 text-end">
                        <div className="inline-flex items-center gap-1">
                          {onUpdateRepairDetails && (
                            <button
                              type="button"
                              onClick={() => openEditModal(order)}
                              aria-label={`Details and edit for ${order.repairNumber}`}
                              className="inline-flex items-center gap-1 px-2 py-1.5 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap"
                            >
                              <Pencil className="w-3 h-3" />
                              <span>{t.common.edit}</span>
                            </button>
                          )}
                          {metrics.remainingBalance > 0 && (
                            <button
                              type="button"
                              onClick={() => {
                                setPayOrder(order);
                                setPayAmount(String(metrics.remainingBalance));
                              }}
                              className="px-2 py-1.5 rounded-lg text-xs font-medium bg-emerald-600 text-white hover:bg-emerald-700 whitespace-nowrap"
                            >
                              {t.repairs.addPayment}
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() =>
                              setStickerData({
                                kind: 'repair',
                                orderNumber: order.repairNumber,
                                customerName:
                                  order.customerName === 'Walk-in Customer'
                                    ? copy.walkIn
                                    : order.customerName,
                                customerPhone: order.customerPhone,
                                deviceLabel: isGenericDeviceLabel(
                                  order.deviceBrand,
                                  order.deviceModel,
                                )
                                  ? undefined
                                  : `${order.deviceBrand} ${order.deviceModel}`.trim(),
                                issue: order.problemDescription,
                                price: order.servicePrice,
                                currency: cur,
                                createdAt: order.createdAt,
                                qrValue: getTrackingUrl(order),
                              })
                            }
                            aria-label={`${copy.stickerBtn} ${order.repairNumber}`}
                            className="inline-flex items-center gap-1 px-2 py-1.5 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap"
                          >
                            <Tag className="w-3 h-3" />
                            <span>{copy.stickerBtn}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => openReceipt(order)}
                            aria-label={`${t.repairs.receiptQr} ${order.repairNumber}`}
                            className="inline-flex items-center gap-1 px-2 py-1.5 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap"
                          >
                            <QrCode className="w-3 h-3" />
                            <span>{t.repairs.receiptQr}</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
            {filteredRepairs.length > 0 && (
              <tfoot>
                <tr className="border-t border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 text-xs font-semibold">
                  <td colSpan={4} className="py-3 ps-3 pe-2 text-slate-600 dark:text-slate-300">
                    {copy.filteredTotal} ({filteredRepairs.length})
                  </td>
                  <td className="py-3 px-2 text-end text-slate-900 dark:text-slate-100 whitespace-nowrap">
                    <span dir="ltr" className="font-mono tabular-nums inline-block">
                      {formatSignedCurrency(filteredTotals.price, cur)}
                    </span>
                    {canViewProfits && (
                      <div className="text-[11px] font-normal text-slate-500 dark:text-slate-400">
                        {copy.costLabel}:{' '}
                        <span dir="ltr" className="font-mono tabular-nums inline-block">
                          {formatSignedCurrency(filteredTotals.cost, cur)}
                        </span>
                      </div>
                    )}
                  </td>
                  {canViewProfits && (
                    <td
                      className={`py-3 px-2 text-end whitespace-nowrap ${
                        filteredTotals.profit < 0
                          ? 'text-rose-600 dark:text-rose-400'
                          : 'text-emerald-600 dark:text-emerald-400'
                      }`}
                    >
                      <span dir="ltr" className="font-mono tabular-nums inline-block">
                        {formatSignedCurrency(filteredTotals.profit, cur, true)}
                      </span>
                    </td>
                  )}
                  <td
                    className={`py-3 px-2 text-end whitespace-nowrap ${
                      filteredTotals.remaining > 0
                        ? 'text-rose-600 dark:text-rose-400'
                        : 'text-emerald-600 dark:text-emerald-400'
                    }`}
                  >
                    <span dir="ltr" className="font-mono tabular-nums inline-block">
                      {formatSignedCurrency(filteredTotals.remaining, cur)}
                    </span>
                  </td>
                  <td className="py-3 ps-2 pe-3" />
                </tr>
              </tfoot>
            )}
          </table>
        </div>
      </div>

      {/* Simplified 4-Field Create Repair Modal */}
      {showCreate && (
        <div className="fixed inset-0 z-50 flex items-start sm:items-center justify-center bg-black/50 p-4 overflow-y-auto">
          <div className="w-full max-w-md bg-paper dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 my-4 sm:my-8 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                {t.repairs.newOrder}
              </h2>
              <button
                type="button"
                onClick={() => setShowCreate(false)}
                className="text-xs text-slate-500 hover:text-slate-900 dark:hover:text-slate-100"
              >
                {t.common.close}
              </button>
            </div>

            {formError && (
              <div
                role="alert"
                className="p-3 rounded-lg bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-xs text-rose-700 dark:text-rose-300"
              >
                {formError}
              </div>
            )}

            <form onSubmit={handleSubmit} noValidate className="space-y-3.5" data-testid="create-repair-form">
              <div>
                <label
                  htmlFor="repair-customer-name"
                  className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
                >
                  {copy.customerNameLabel}
                </label>
                <input
                  id="repair-customer-name"
                  type="text"
                  autoFocus
                  value={customerName}
                  onChange={(e) => {
                    setCustomerName(e.target.value);
                    if (formError) setFormError('');
                  }}
                  placeholder={copy.customerNamePlaceholder}
                  className="w-full px-3 py-2.5 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-paper dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>

              <div>
                <label
                  htmlFor="repair-customer-phone"
                  className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
                >
                  {copy.phoneLabel}
                </label>
                <input
                  id="repair-customer-phone"
                  type="tel"
                  dir="ltr"
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  placeholder={copy.phonePlaceholder}
                  className="w-full px-3 py-2.5 text-sm font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-paper dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="repair-service-price"
                    className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
                  >
                    {copy.priceLabel} ({cur})
                  </label>
                  <input
                    id="repair-service-price"
                    type="number"
                    dir="ltr"
                    step="0.01"
                    min={0}
                    value={servicePrice}
                    onChange={(e) => {
                      setServicePrice(e.target.value);
                      if (formError) setFormError('');
                    }}
                    placeholder={copy.pricePlaceholder}
                    className="w-full px-3 py-2.5 text-sm font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-paper dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>
                <div>
                  <label
                    htmlFor="repair-expense"
                    className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
                  >
                    {copy.costOptionalLabel} ({cur})
                  </label>
                  <input
                    id="repair-expense"
                    type="number"
                    dir="ltr"
                    step="0.01"
                    min={0}
                    value={repairExpense}
                    onChange={(e) => {
                      setRepairExpense(e.target.value);
                      if (formError) setFormError('');
                    }}
                    placeholder={copy.costPlaceholder}
                    className="w-full px-3 py-2.5 text-sm font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-paper dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>
              </div>

              {canViewProfits &&
                (servicePrice.trim() !== '' || repairExpense.trim() !== '') &&
                (() => {
                  const p = Math.max(0, Number(servicePrice) || 0);
                  const c = Math.max(0, Number(repairExpense) || 0);
                  const defaultTech =
                    state.employees.find((emp) => emp.role === 'Repair Technician') ||
                    state.employees[0];
                  const comm = defaultTech ? roundMoney((p * defaultTech.commissionRate) / 100) : 0;
                  const net = roundMoney(p - c - comm);
                  const pct = p > 0 ? roundMoney((net / p) * 100) : 0;
                  const isLoss = net < 0;
                  return (
                    <div
                      data-testid="create-repair-profit-preview"
                      className="flex items-center justify-between gap-2 border-y border-slate-100 dark:border-slate-800 py-2 text-xs"
                    >
                      <span className="text-slate-600 dark:text-slate-400">
                        {isLoss ? copy.estimatedLoss : copy.estimatedProfit}
                        {comm > 0 && (
                          <span className="ms-1 text-slate-400 dark:text-slate-500">
                            ({copy.techCommission}:{' '}
                            <span dir="ltr" className="font-mono tabular-nums inline-block">
                              {formatSignedCurrency(comm, cur)}
                            </span>
                            )
                          </span>
                        )}
                      </span>
                      <span
                        className={`font-semibold ${
                          isLoss
                            ? 'text-rose-600 dark:text-rose-400'
                            : 'text-emerald-600 dark:text-emerald-400'
                        }`}
                      >
                        <span dir="ltr" className="font-mono tabular-nums inline-block">
                          {formatSignedCurrency(net, cur, true)}
                        </span>
                        {p > 0 && (
                          <span
                            dir="ltr"
                            className="ms-1.5 text-[11px] font-normal font-mono tabular-nums text-slate-500 dark:text-slate-400 inline-block"
                          >
                            ({pct.toFixed(0)}%)
                          </span>
                        )}
                      </span>
                    </div>
                  );
                })()}

              <div>
                <label
                  htmlFor="repair-problem"
                  className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
                >
                  {copy.problemLabel}
                </label>
                <textarea
                  id="repair-problem"
                  rows={3}
                  value={problemDescription}
                  onChange={(e) => setProblemDescription(e.target.value)}
                  placeholder={copy.problemPlaceholder}
                  className="w-full px-3 py-2.5 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-paper dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-200 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setShowCreate(false)}
                  className="px-4 py-2 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200"
                >
                  {t.common.cancel}
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg text-xs font-medium bg-blue-700 text-white hover:bg-blue-800"
                >
                  {t.common.save}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit / Repair Details Modal */}
      {editOrder && onUpdateRepairDetails && (
        <div className="fixed inset-0 z-50 flex items-start sm:items-center justify-center bg-black/50 p-4 overflow-y-auto">
          <div className="w-full max-w-xl bg-paper dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 my-4 sm:my-8 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                  {editOrder.repairNumber}
                  {!isGenericDeviceLabel(editOrder.deviceBrand, editOrder.deviceModel)
                    ? ` · ${editOrder.deviceBrand} ${editOrder.deviceModel}`
                    : ''}
                </h3>
                <p className="text-xs text-slate-500">
                  {editOrder.customerName === 'Walk-in Customer' ? copy.walkIn : editOrder.customerName} · {editOrder.problemDescription}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditOrder(null)}
                className="text-xs text-slate-500 hover:text-slate-900 dark:hover:text-slate-100"
              >
                {t.common.close}
              </button>
            </div>

            {editError && (
              <div className="p-2.5 rounded-lg bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-xs text-rose-700 dark:text-rose-300">
                {editError}
              </div>
            )}

            {editOrder.devicePhotos.length > 0 && (
              <div className="flex items-center gap-2 overflow-x-auto pb-1">
                {editOrder.devicePhotos.map((src, idx) => (
                  <img
                    key={idx}
                    src={src}
                    alt={`Intake ${idx + 1}`}
                    className="w-20 h-20 rounded-lg object-cover border border-slate-200 dark:border-slate-700 shrink-0"
                  />
                ))}
              </div>
            )}

            {editOrder.sparePartsUsed.length > 0 && (
              <div className="rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 p-3 space-y-1 text-xs">
                <div className="font-medium text-slate-700 dark:text-slate-300">
                  {t.repairs.partsUsed}:
                </div>
                {editOrder.sparePartsUsed.map((sp, i) => (
                  <div key={`${sp.itemId}-${i}`} className="flex justify-between font-mono">
                    <span>
                      {sp.itemName} × {sp.quantity}
                    </span>
                    <span>
                      {cur}
                      {(sp.unitCost * sp.quantity).toFixed(2)}
                    </span>
                  </div>
                ))}
              </div>
            )}

            <form
              onSubmit={(e) => {
                e.preventDefault();
                setEditError('');
                const res = onUpdateRepairDetails(editOrder.id, {
                  technicianId: editTechId,
                  repairDescription: editDesc.trim(),
                  partItemId: undefined,
                  partQty: 1,
                  repairExpense: Math.max(0, Number(editExpense) || 0),
                  servicePrice: Math.max(0, Number(editPrice) || 0),
                  expectedDeliveryDate: editDate || getLocalTodayIso(),
                  warrantyDays: Math.max(0, Number(editWarrantyDays) || 0),
                });
                if (!res.ok) {
                  setEditError(res.error || copy.updateFailed);
                  return;
                }
                setEditOrder(null);
              }}
              className="space-y-3"
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="repair-edit-tech" className="block text-xs text-slate-500 mb-1">
                    {t.repairs.technician}
                  </label>
                  <select
                    id="repair-edit-tech"
                    value={editTechId}
                    onChange={(e) => setEditTechId(e.target.value)}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-paper dark:bg-slate-950 dark:[color-scheme:dark]"
                  >
                    {state.employees.map((emp) => (
                      <option key={emp.id} value={emp.id}>
                        {emp.name} ({emp.role})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="repair-edit-date" className="block text-xs text-slate-500 mb-1">
                    {t.repairs.expectedDate}
                  </label>
                  <input
                    id="repair-edit-date"
                    type="date"
                    dir="ltr"
                    value={editDate}
                    onChange={(e) => setEditDate(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-paper dark:bg-slate-950 dark:[color-scheme:dark]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs text-slate-500 mb-1">{copy.workNotes}</label>
                <textarea
                  rows={2}
                  value={editDesc}
                  onChange={(e) => setEditDesc(e.target.value)}
                  placeholder={copy.workNotesPlaceholder}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-paper dark:bg-slate-950"
                />
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs text-slate-500 mb-1">
                    {copy.priceLabel}
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min={0}
                    value={editPrice}
                    onChange={(e) => setEditPrice(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-paper dark:bg-slate-950"
                  />
                </div>
                <div>
                  <label htmlFor="repair-edit-expense" className="block text-xs text-slate-500 mb-1">
                    {copy.externalExpenseLabel}
                  </label>
                  <input
                    id="repair-edit-expense"
                    type="number"
                    dir="ltr"
                    step="0.01"
                    min={0}
                    value={editExpense}
                    onChange={(e) => setEditExpense(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-paper dark:bg-slate-950"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-500 mb-1">{copy.warrantyDays}</label>
                  <input
                    type="number"
                    dir="ltr"
                    min={0}
                    value={editWarrantyDays}
                    onChange={(e) => setEditWarrantyDays(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-paper dark:bg-slate-950"
                  />
                </div>
              </div>

              {canViewProfits &&
                (() => {
                  const livePrice = roundMoney(Math.max(0, Number(editPrice) || 0));
                  const liveExpense = roundMoney(Math.max(0, Number(editExpense) || 0));
                  const totalPartsCost = roundMoney(editOrder.partsCost);
                  const selectedTech = state.employees.find((emp) => emp.id === editTechId);
                  const liveCommission = selectedTech
                    ? roundMoney((livePrice * selectedTech.commissionRate) / 100)
                    : 0;
                  const liveProfit = roundMoney(
                    livePrice - totalPartsCost - liveExpense - liveCommission,
                  );
                  const liveMargin =
                    livePrice > 0 ? roundMoney((liveProfit / livePrice) * 100) : 0;
                  const isLoss = liveProfit < 0;
                  return (
                    <div
                      data-testid="edit-repair-profit-breakdown"
                      className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-1.5 text-xs"
                    >
                      <div className="font-medium text-slate-700 dark:text-slate-300">
                        {copy.liveBreakdownTitle}
                      </div>
                      <div className="flex justify-between text-slate-600 dark:text-slate-400">
                        <span>{copy.priceLabel}</span>
                        <span dir="ltr" className="font-mono tabular-nums text-slate-900 dark:text-slate-100 inline-block">
                          {formatSignedCurrency(livePrice, cur)}
                        </span>
                      </div>
                      {totalPartsCost > 0 && (
                        <div className="flex justify-between text-slate-600 dark:text-slate-400">
                          <span>{copy.stockParts}</span>
                          <span dir="ltr" className="font-mono tabular-nums inline-block">
                            {formatSignedCurrency(-totalPartsCost, cur)}
                          </span>
                        </div>
                      )}
                      <div className="flex justify-between text-slate-600 dark:text-slate-400">
                        <span>{copy.externalExpenseLabel}</span>
                        <span dir="ltr" className="font-mono tabular-nums inline-block">
                          {formatSignedCurrency(-liveExpense, cur)}
                        </span>
                      </div>
                      {liveCommission > 0 && selectedTech && (
                        <div className="flex justify-between text-slate-600 dark:text-slate-400">
                          <span>
                            {copy.techCommission} ({selectedTech.commissionRate}%)
                          </span>
                          <span dir="ltr" className="font-mono tabular-nums inline-block">
                            {formatSignedCurrency(-liveCommission, cur)}
                          </span>
                        </div>
                      )}
                      <div className="flex justify-between items-baseline pt-2 mt-1 border-t border-slate-100 dark:border-slate-800 text-sm font-semibold">
                        <span
                          className={
                            isLoss
                              ? 'text-rose-600 dark:text-rose-400'
                              : 'text-emerald-700 dark:text-emerald-400'
                          }
                        >
                          {isLoss ? copy.profitSummary.netLoss : copy.profitSummary.netProfit}
                        </span>
                        <span
                          className={
                            isLoss
                              ? 'text-rose-600 dark:text-rose-400'
                              : 'text-emerald-600 dark:text-emerald-400'
                          }
                        >
                          <span dir="ltr" className="font-mono tabular-nums inline-block">
                            {formatSignedCurrency(liveProfit, cur, true)}
                          </span>
                          {livePrice > 0 && (
                            <span
                              dir="ltr"
                              className="ms-1.5 text-xs font-normal font-mono tabular-nums text-slate-500 dark:text-slate-400 inline-block"
                            >
                              ({liveMargin.toFixed(0)}%)
                            </span>
                          )}
                        </span>
                      </div>
                    </div>
                  );
                })()}

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-200 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setEditOrder(null)}
                  className="px-4 py-2 rounded-lg text-xs border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
                >
                  {t.common.cancel}
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg text-xs font-medium bg-blue-700 text-white hover:bg-blue-800"
                >
                  {t.common.save}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Collect Remaining Balance Modal */}
      {payOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-sm bg-paper dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
            <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              {t.repairs.addPayment} · {payOrder.repairNumber}
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
              {t.common.remaining}: {cur}
              {computeRepairMetrics(payOrder).remainingBalance.toFixed(2)}
            </p>
            <input
              type="number"
              step="0.01"
              min={0.01}
              max={computeRepairMetrics(payOrder).remainingBalance}
              value={payAmount}
              onChange={(e) => setPayAmount(e.target.value)}
              className="w-full px-3 py-2 text-sm font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-paper dark:bg-slate-950 text-slate-900 dark:text-slate-100"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setPayOrder(null)}
                className="px-3.5 py-2 rounded-lg text-xs border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200"
              >
                {t.common.cancel}
              </button>
              <button
                type="button"
                onClick={() => {
                  const val = Number(payAmount);
                  if (val > 0) {
                    onCollectPayment(payOrder.id, val);
                  }
                  setPayOrder(null);
                }}
                className="px-3.5 py-2 rounded-lg text-xs font-medium bg-emerald-600 text-white hover:bg-emerald-700"
              >
                {t.common.save}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Printable Repair Receipt + QR Tracking Modal */}
      {receiptOrder && (
        <div className="fixed inset-0 z-50 flex items-start sm:items-center justify-center bg-black/50 p-4 overflow-y-auto">
          <div className="w-full max-w-md bg-paper text-slate-900 rounded-xl p-6 my-4 sm:my-8 space-y-4 border border-slate-200">
            <div className="flex items-start justify-between gap-4 border-b border-slate-200 pb-4">
              <div>
                <h2 className="text-base font-bold">{state.settings.storeName}</h2>
                <p className="text-xs text-slate-500">{state.settings.address}</p>
                <p dir="ltr" className="text-xs font-mono text-slate-500 inline-block">
                  {state.settings.phone}
                </p>
              </div>
              <QrCodeImage
                value={getTrackingUrl(receiptOrder)}
                size={104}
                label={`Track ${receiptOrder.repairNumber}`}
              />
            </div>

            <div className="space-y-1.5 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-500">{t.repairs.repairNumber}</span>
                <span dir="ltr" className="font-mono font-semibold inline-block">
                  {receiptOrder.repairNumber}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">{t.common.customer}</span>
                <span className="font-medium">
                  {receiptOrder.customerName === 'Walk-in Customer'
                    ? copy.walkIn
                    : receiptOrder.customerName}
                </span>
              </div>
              {receiptOrder.customerPhone && receiptOrder.customerPhone !== 'N/A' && (
                <div className="flex justify-between">
                  <span className="text-slate-500">{copy.phoneLabel}</span>
                  <span dir="ltr" className="font-mono inline-block">
                    {receiptOrder.customerPhone}
                  </span>
                </div>
              )}
              {!isGenericDeviceLabel(receiptOrder.deviceBrand, receiptOrder.deviceModel) && (
                <div className="flex justify-between">
                  <span className="text-slate-500">{t.repairs.device}</span>
                  <span>
                    {receiptOrder.deviceBrand} {receiptOrder.deviceModel}
                  </span>
                </div>
              )}
              {receiptOrder.problemDescription && (
                <div className="flex justify-between gap-4">
                  <span className="text-slate-500 shrink-0">{copy.problemLabel}</span>
                  <span className="text-end">{receiptOrder.problemDescription}</span>
                </div>
              )}
              {receiptOrder.imei && (
                <div className="flex justify-between">
                  <span className="text-slate-500">IMEI</span>
                  <span dir="ltr" className="font-mono inline-block">
                    {receiptOrder.imei}
                  </span>
                </div>
              )}
              <div className="flex justify-between">
                <span className="text-slate-500">{t.common.status}</span>
                <span className="font-semibold">
                  {t.repairs.statuses[normalizeRepairStatus(receiptOrder.status)]}
                </span>
              </div>
              {receiptOrder.expectedDeliveryDate && receiptOrder.expectedDeliveryDate !== 'TBD' && (
                <div className="flex justify-between">
                  <span className="text-slate-500">{t.repairs.expectedDate}</span>
                  <span dir="ltr" className="font-mono inline-block">
                    {receiptOrder.expectedDeliveryDate}
                  </span>
                </div>
              )}
            </div>

            <div className="border-t border-b border-slate-200 py-3 space-y-1 text-xs">
              <div className="flex justify-between">
                <span>{t.repairs.servicePrice}</span>
                <span dir="ltr" className="font-mono tabular-nums">
                  {cur}
                  {receiptOrder.servicePrice.toFixed(2)}
                </span>
              </div>
              <div className="flex justify-between">
                <span>{t.common.paid}</span>
                <span dir="ltr" className="font-mono tabular-nums">
                  {cur}
                  {receiptOrder.paidAmount.toFixed(2)}
                </span>
              </div>
              <div className="flex justify-between font-bold text-sm">
                <span>{t.common.remaining}</span>
                <span dir="ltr" className="font-mono tabular-nums">
                  {cur}
                  {computeRepairMetrics(receiptOrder).remainingBalance.toFixed(2)}
                </span>
              </div>
            </div>

            <p className="text-[11px] text-slate-500 leading-relaxed">
              {state.settings.invoiceFooterNote}
            </p>

            <div className="no-print space-y-2.5 pt-1">
              <div className="flex items-center justify-between gap-2 rounded-lg bg-slate-50 border border-slate-200 px-3 py-2 text-[11px]">
                <span className="text-slate-600 truncate">
                  {state.settings.publicTrackingUrl &&
                  !/^https?:\/\/ais-(dev|pre)-/i.test(state.settings.publicTrackingUrl.trim()) ? (
                    <span dir="ltr" className="font-mono inline-block">
                      {getTrackingUrl(receiptOrder)}
                    </span>
                  ) : (
                    <>
                      {t.nav.trackQr} ·{' '}
                      <span dir="ltr" className="font-mono inline-block">
                        {receiptOrder.repairNumber}
                      </span>
                    </>
                  )}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    const url = getTrackingUrl(receiptOrder);
                    navigator.clipboard?.writeText(url).catch(() => {});
                    setCopiedLink(true);
                    window.setTimeout(() => setCopiedLink(false), 2000);
                  }}
                  className="inline-flex items-center gap-1 px-2 py-1 rounded border border-slate-300 bg-paper text-slate-700 hover:bg-slate-100 shrink-0"
                >
                  {copiedLink ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
                  <span>{copiedLink ? t.track.copied : t.track.copyLink}</span>
                </button>
              </div>

              {!isSignedIn && (
                <div className="flex items-start gap-2 rounded-lg bg-amber-50 border border-amber-200 p-2.5 text-[11px] text-amber-900 leading-relaxed">
                  <Info className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                  <div>
                    <div className="font-semibold">{copy.signInNoticeTitle}</div>
                    <p className="mt-0.5">{copy.signInNoticeBody}</p>
                  </div>
                </div>
              )}

            </div>

            <div className="flex items-center justify-between gap-2 no-print pt-2">
              <a
                href={getTrackingUrl(receiptOrder)}
                target="_blank"
                rel="noopener noreferrer"
                className="text-xs font-medium text-blue-700 hover:underline"
              >
                {t.track.openTracker}
              </a>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const target = receiptOrder;
                    closeReceipt();
                    setStickerData({
                      kind: 'repair',
                      orderNumber: target.repairNumber,
                      customerName:
                        target.customerName === 'Walk-in Customer'
                          ? copy.walkIn
                          : target.customerName,
                      customerPhone: target.customerPhone,
                      deviceLabel: isGenericDeviceLabel(target.deviceBrand, target.deviceModel)
                        ? undefined
                        : `${target.deviceBrand} ${target.deviceModel}`.trim(),
                      issue: target.problemDescription,
                      price: target.servicePrice,
                      currency: cur,
                      createdAt: target.createdAt,
                      qrValue: getTrackingUrl(target),
                    });
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-blue-700 text-white hover:bg-blue-800"
                >
                  <Tag className="w-3.5 h-3.5" />
                  <span>{copy.stickerBtn}</span>
                </button>
                <button
                  type="button"
                  onClick={closeReceipt}
                  className="px-3 py-1.5 rounded-lg text-xs border border-slate-200 text-slate-700"
                >
                  {t.common.close}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      <PhoneStickerModal
        data={stickerData}
        language={lang}
        onClose={() => setStickerData(null)}
      />
    </div>
  );
};
