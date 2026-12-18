import React, { useMemo, useState } from 'react';
import { Check, Copy, Info, Pencil, Plus, Printer, QrCode, Search, Tag, Wrench } from 'lucide-react';
import type { ERPState, LanguageCode, RepairOrder, RepairStatus } from '../types/erp';
import { TRANSLATIONS } from '../i18n/translations';
import { computeRepairMetrics, roundMoney } from '../utils/accounting';
import { buildPublicTrackingUrl, isGenericDeviceLabel } from '../utils/trackingUrl';
import { QrCodeImage } from './QrAndBarcode';
import { PhoneStickerModal, type PhoneStickerData } from './PhoneStickerModal';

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
  },
};

const REPAIR_STATUSES: RepairStatus[] = [
  'Received',
  'Diagnosing',
  'In Progress',
  'Waiting for Parts',
  'Completed',
  'Delivered',
];

interface RepairsViewProps {
  state: ERPState;
  isSignedIn?: boolean;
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
  onCreateRepair,
  onUpdateStatus,
  onUpdateRepairDetails,
  onCollectPayment,
}) => {
  const lang = state.settings.language;
  const t = TRANSLATIONS[lang];
  const copy = REPAIR_COPY[lang];
  const cur = state.settings.currency;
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
  const [editPartId, setEditPartId] = useState('');
  const [editPartQty, setEditPartQty] = useState(1);
  const [editExpense, setEditExpense] = useState('0');
  const [editPrice, setEditPrice] = useState('0');
  const [editDate, setEditDate] = useState('');
  const [editWarrantyDays, setEditWarrantyDays] = useState('0');
  const [editError, setEditError] = useState('');
  const [formError, setFormError] = useState('');
  const [copiedLink, setCopiedLink] = useState(false);

  // Simplified 4-field form state
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [servicePrice, setServicePrice] = useState('');
  const [problemDescription, setProblemDescription] = useState('');

  const receiptOrder = useMemo(() => {
    if (!receiptOrderId) return null;
    return state.repairs.find((r) => r.id === receiptOrderId) || fallbackReceipt;
  }, [receiptOrderId, state.repairs, fallbackReceipt]);

  const filteredRepairs = useMemo(() => {
    const q = search.trim().toLowerCase();
    return state.repairs.filter((r) => {
      if (state.activeBranchId !== 'ALL' && r.branchId !== state.activeBranchId) return false;
      if (statusFilter !== 'ALL' && r.status !== statusFilter) return false;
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
  }, [state.repairs, state.activeBranchId, statusFilter, search]);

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
      repairExpense: 0,
      servicePrice: roundMoney(price),
      advancePayment: 0,
      expectedDeliveryDate: '',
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
      status: order.status,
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

      {/* Filters */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-3">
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
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            {copy.all} ({state.repairs.length})
          </button>
          {REPAIR_STATUSES.map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                statusFilter === st
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              {t.repairs.statuses[st] || st}
            </button>
          ))}
        </div>
      </div>

      {/* Repair Orders Table */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
                <th className="text-start py-3 px-4 font-medium">{t.repairs.repairNumber}</th>
                <th className="text-start py-3 px-4 font-medium">{t.common.customer}</th>
                <th className="text-start py-3 px-4 font-medium">{copy.problemOrDevice}</th>
                <th className="text-start py-3 px-4 font-medium">{t.common.status}</th>
                <th className="text-end py-3 px-4 font-medium">{copy.priceLabel}</th>
                <th className="text-end py-3 px-4 font-medium">{t.common.remaining}</th>
                <th className="text-end py-3 px-4 font-medium">{t.common.actions}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {filteredRepairs.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-slate-500 text-sm">
                    {t.common.noData}
                  </td>
                </tr>
              ) : (
                filteredRepairs.map((order) => {
                  const metrics = computeRepairMetrics(order);
                  const genericDevice = isGenericDeviceLabel(order.deviceBrand, order.deviceModel);
                  return (
                    <tr key={order.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                      <td className="py-3 px-4 font-mono tabular-nums text-xs font-semibold text-blue-700 dark:text-blue-400 whitespace-nowrap">
                        <span dir="ltr" className="inline-block">
                          {order.repairNumber}
                        </span>
                        {order.createdAt && (
                          <div dir="ltr" className="text-[11px] font-normal text-slate-500 dark:text-slate-400">
                            {order.createdAt.slice(0, 10)}
                          </div>
                        )}
                      </td>
                      <td className="py-3 px-4">
                        <div className="font-medium text-slate-900 dark:text-slate-100">
                          {order.customerName === 'Walk-in Customer' ? copy.walkIn : order.customerName}
                        </div>
                        {order.customerPhone && order.customerPhone !== 'N/A' && (
                          <div dir="ltr" className="text-xs font-mono text-slate-500 dark:text-slate-400 inline-block">
                            {order.customerPhone}
                          </div>
                        )}
                      </td>
                      <td className="py-3 px-4 max-w-[260px]">
                        {genericDevice ? (
                          <div className="text-slate-900 dark:text-slate-100 text-xs leading-relaxed">
                            {order.problemDescription}
                          </div>
                        ) : (
                          <>
                            <div className="text-slate-900 dark:text-slate-100">
                              {order.deviceBrand} {order.deviceModel}
                            </div>
                            <div className="text-xs text-slate-500 dark:text-slate-400 truncate">
                              {order.problemDescription || (order.imei ? `IMEI ${order.imei}` : '')}
                            </div>
                          </>
                        )}
                      </td>
                      <td className="py-3 px-4">
                        <select
                          aria-label={`Status for ${order.repairNumber}`}
                          value={order.status}
                          onChange={(e) => onUpdateStatus(order.id, e.target.value as RepairStatus)}
                          className="text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 px-2.5 py-1.5"
                        >
                          {REPAIR_STATUSES.map((st) => (
                            <option key={st} value={st}>
                              {t.repairs.statuses[st] || st}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="py-3 px-4 text-end font-mono tabular-nums font-medium text-slate-900 dark:text-slate-100">
                        {cur}
                        {order.servicePrice.toFixed(2)}
                        <div className="text-[11px] text-emerald-600 dark:text-emerald-400">
                          {t.common.profit}: {cur}
                          {metrics.netProfit.toFixed(2)}
                        </div>
                      </td>
                      <td className="py-3 px-4 text-end font-mono tabular-nums">
                        <span
                          className={
                            metrics.remainingBalance > 0
                              ? 'text-rose-600 dark:text-rose-400 font-semibold'
                              : 'text-emerald-600 dark:text-emerald-400'
                          }
                        >
                          {cur}
                          {metrics.remainingBalance.toFixed(2)}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-end">
                        <div className="inline-flex items-center gap-1.5">
                          {onUpdateRepairDetails && (
                            <button
                              type="button"
                              onClick={() => {
                                setEditError('');
                                setEditOrder(order);
                                setEditTechId(order.technicianId);
                                setEditDesc(order.repairDescription);
                                setEditPartId('');
                                setEditPartQty(1);
                                setEditExpense(String(order.repairExpense));
                                setEditPrice(String(order.servicePrice));
                                setEditDate(order.expectedDeliveryDate);
                                setEditWarrantyDays(String(order.warrantyDays));
                              }}
                              aria-label={`Details and edit for ${order.repairNumber}`}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap"
                            >
                              <Pencil className="w-3.5 h-3.5" />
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
                              className="px-2.5 py-1.5 rounded-lg text-xs font-medium bg-emerald-600 text-white hover:bg-emerald-700 whitespace-nowrap"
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
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap"
                          >
                            <Tag className="w-3.5 h-3.5" />
                            <span>{copy.stickerBtn}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => openReceipt(order)}
                            aria-label={`${t.repairs.receiptQr} ${order.repairNumber}`}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap"
                          >
                            <QrCode className="w-3.5 h-3.5" />
                            <span>{t.repairs.receiptQr}</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Simplified 4-Field Create Repair Modal */}
      {showCreate && (
        <div className="fixed inset-0 z-50 flex items-start sm:items-center justify-center bg-black/50 p-4 overflow-y-auto">
          <div className="w-full max-w-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 my-4 sm:my-8 space-y-4">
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
                  className="w-full px-3 py-2.5 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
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
                  className="w-full px-3 py-2.5 text-sm font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>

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
                  onChange={(e) => setServicePrice(e.target.value)}
                  placeholder={copy.pricePlaceholder}
                  className="w-full px-3 py-2.5 text-sm font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>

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
                  className="w-full px-3 py-2.5 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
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
          <div className="w-full max-w-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 my-4 sm:my-8 space-y-4">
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
                  partItemId: editPartId || undefined,
                  partQty: Math.max(1, Number(editPartQty) || 1),
                  repairExpense: Math.max(0, Number(editExpense) || 0),
                  servicePrice: Math.max(0, Number(editPrice) || 0),
                  expectedDeliveryDate: editDate,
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
                  <label className="block text-xs text-slate-500 mb-1">
                    {t.repairs.technician}
                  </label>
                  <select
                    value={editTechId}
                    onChange={(e) => setEditTechId(e.target.value)}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
                  >
                    {state.employees.map((emp) => (
                      <option key={emp.id} value={emp.id}>
                        {emp.name} ({emp.role})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-slate-500 mb-1">
                    {t.repairs.expectedDate}
                  </label>
                  <input
                    type="date"
                    value={editDate}
                    onChange={(e) => setEditDate(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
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
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2">
                  <label className="block text-xs text-slate-500 mb-1">
                    {copy.addPart}
                  </label>
                  <select
                    value={editPartId}
                    onChange={(e) => setEditPartId(e.target.value)}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
                  >
                    <option value="">{copy.noAdditionalPart}</option>
                    {state.inventory
                      .filter(
                        (i) => i.itemType === 'spare_part' && i.branchId === editOrder.branchId,
                      )
                      .map((sp) => (
                        <option key={sp.id} value={sp.id}>
                          {sp.name} ({copy.stock}: {sp.quantity} · {cur}
                          {sp.purchasePrice})
                        </option>
                      ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-slate-500 mb-1">{copy.qty}</label>
                  <input
                    type="number"
                    min={1}
                    value={editPartQty}
                    onChange={(e) => setEditPartQty(Number(e.target.value))}
                    className="w-full px-3 py-2 text-sm font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
                  />
                </div>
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
                    className="w-full px-3 py-2 text-sm font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-500 mb-1">{copy.repairExpense}</label>
                  <input
                    type="number"
                    step="0.01"
                    min={0}
                    value={editExpense}
                    onChange={(e) => setEditExpense(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-500 mb-1">{copy.warrantyDays}</label>
                  <input
                    type="number"
                    min={0}
                    value={editWarrantyDays}
                    onChange={(e) => setEditWarrantyDays(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-200 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setEditOrder(null)}
                  className="px-4 py-2 rounded-lg text-xs border border-slate-200 dark:border-slate-700"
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
          <div className="w-full max-w-sm bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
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
              className="w-full px-3 py-2 text-sm font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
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
          <div className="w-full max-w-md bg-white text-slate-900 rounded-xl p-6 my-4 sm:my-8 space-y-4 border border-slate-200">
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
                  {t.repairs.statuses[receiptOrder.status] || receiptOrder.status}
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
                  className="inline-flex items-center gap-1 px-2 py-1 rounded border border-slate-300 bg-white text-slate-700 hover:bg-slate-100 shrink-0"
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
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border border-slate-200 text-slate-700 hover:bg-slate-100"
                >
                  <Tag className="w-3.5 h-3.5" />
                  <span>{copy.stickerBtn}</span>
                </button>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-blue-700 text-white hover:bg-blue-800"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>{t.common.print}</span>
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
