import React, { useMemo, useState } from 'react';
import { Check, Copy, Cpu, Info, Plus, QrCode, Search, Tag } from 'lucide-react';
import type { ERPState, LanguageCode, SoftwareOrder } from '../types/erp';
import { TRANSLATIONS } from '../i18n/translations';
import { roundMoney } from '../utils/accounting';
import {
  buildPublicTrackingUrl,
  isGenericDeviceLabel,
  normalizeSoftwareStatus,
} from '../utils/trackingUrl';
import { QrCodeImage } from './QrAndBarcode';
import { PhoneStickerModal, type PhoneStickerData } from './PhoneStickerModal';

const SOFTWARE_COPY: Record<
  LanguageCode,
  {
    orderNumber: string;
    customerNameLabel: string;
    customerNamePlaceholder: string;
    phoneLabel: string;
    phonePlaceholder: string;
    priceLabel: string;
    pricePlaceholder: string;
    payment: string;
    markPaid: string;
    cost: string;
    walkIn: string;
    searchPlaceholder: string;
    nameRequired: string;
    invalidPrice: string;
    paymentStatuses: Record<SoftwareOrder['paymentStatus'], string>;
    completionStatuses: Record<SoftwareOrder['completionStatus'], string>;
    stickerBtn: string;
    signInNoticeTitle: string;
    signInNoticeBody: string;
  }
> = {
  ckb: {
    orderNumber: 'ژمارەی داواکاری',
    customerNameLabel: 'ناوی کڕیار',
    customerNamePlaceholder: 'نموونە: کاروان عەلی',
    phoneLabel: 'ژمارە تەلەفۆن',
    phonePlaceholder: '0750 000 0000',
    priceLabel: 'نرخی چاککردنەوە',
    pricePlaceholder: '0',
    payment: 'پارەدان',
    markPaid: 'وەرگرتنی پارە',
    cost: 'تێچوو',
    walkIn: 'کڕیاری گشتی',
    searchPlaceholder: 'گەڕان بە ناو، ژمارە تەلەفۆن یان ژمارەی داواکاری...',
    nameRequired: 'تکایە ناوی کڕیار بنووسە.',
    invalidPrice: 'تکایە نرخێکی دروست بنووسە.',
    paymentStatuses: {
      Paid: 'دراوە',
      Partial: 'بەشێکی دراوە',
      Unpaid: 'نەدراوە',
    },
    completionStatuses: {
      Pending: 'چاوەڕوان',
      'In Progress': 'چاوەڕوان',
      Completed: 'تەواوبووە',
    },
    stickerBtn: 'ستیکەر',
    signInNoticeTitle: 'ئاگاداری هاوکاتکردنی دۆخی QR',
    signInNoticeBody:
      'ئێستا بە هەژماری Google نەچوویتەتە ژوورەوە. بۆ ئەوەی کاتێک دۆخ دەگۆڕیت بۆ «تەواوبووە» ڕاستەوخۆ لەسەر مۆبایلی کڕیار دەربکەوێت، لە سەرەوە بە Google بچۆژوورەوە.',
  },
  en: {
    orderNumber: 'Order #',
    customerNameLabel: 'Customer Name',
    customerNamePlaceholder: 'e.g. Karwan Ali',
    phoneLabel: 'Phone Number',
    phonePlaceholder: '0750 000 0000',
    priceLabel: 'Repair Price',
    pricePlaceholder: '0',
    payment: 'Payment',
    markPaid: 'Mark Paid',
    cost: 'Cost',
    walkIn: 'Walk-in Customer',
    searchPlaceholder: 'Search by name, phone, or order #...',
    nameRequired: 'Please enter the customer name.',
    invalidPrice: 'Please enter a valid price.',
    paymentStatuses: {
      Paid: 'Paid',
      Partial: 'Partial',
      Unpaid: 'Unpaid',
    },
    completionStatuses: {
      Pending: 'Pending',
      'In Progress': 'Pending',
      Completed: 'Completed',
    },
    stickerBtn: 'Sticker',
    signInNoticeTitle: 'Live QR Status Sync Notice',
    signInNoticeBody:
      'You are not signed in with Google. Sign in from the top bar so status updates (such as Completed) appear immediately on the customer’s phone when they scan the QR code.',
  },
  ar: {
    orderNumber: 'رقم الطلب',
    customerNameLabel: 'اسم العميل',
    customerNamePlaceholder: 'مثال: كاروان علي',
    phoneLabel: 'رقم الهاتف',
    phonePlaceholder: '0750 000 0000',
    priceLabel: 'سعر الصيانة',
    pricePlaceholder: '0',
    payment: 'الدفع',
    markPaid: 'تحديد كمدفوع',
    cost: 'التكلفة',
    walkIn: 'عميل عام',
    searchPlaceholder: 'ابحث بالاسم أو الهاتف أو رقم الطلب...',
    nameRequired: 'يرجى إدخال اسم العميل.',
    invalidPrice: 'يرجى إدخال سعر صحيح.',
    paymentStatuses: {
      Paid: 'مدفوع',
      Partial: 'مدفوع جزئياً',
      Unpaid: 'غير مدفوع',
    },
    completionStatuses: {
      Pending: 'قيد الانتظار',
      'In Progress': 'قيد الانتظار',
      Completed: 'مكتمل',
    },
    stickerBtn: 'ملصق',
    signInNoticeTitle: 'تنبيه تحديث حالة رمز QR',
    signInNoticeBody:
      'أنت غير مسجل الدخول بحساب Google. سجّل الدخول من الأعلى حتى تظهر تحديثات الحالة (مثل مكتمل) فوراً على هاتف العميل عند مسح الرمز.',
  },
};

interface SoftwareViewProps {
  state: ERPState;
  isSignedIn?: boolean;
  onCreateSoftware: (payload: {
    customerId?: string;
    customerName: string;
    customerPhone: string;
    branchId: string;
    deviceBrand: string;
    deviceModel: string;
    imei: string;
    category: string;
    description: string;
    technicianId: string;
    serviceCost: number;
    sellingPrice: number;
    paidAmount: number;
  }) => SoftwareOrder | void;
  onUpdateSoftwareStatus: (
    orderId: string,
    completionStatus: SoftwareOrder['completionStatus'],
    markPaid?: boolean,
  ) => void;
}

export const SoftwareView: React.FC<SoftwareViewProps> = ({
  state,
  isSignedIn = false,
  onCreateSoftware,
  onUpdateSoftwareStatus,
}) => {
  const lang = state.settings.language;
  const t = TRANSLATIONS[lang];
  const copy = SOFTWARE_COPY[lang];
  const cur = state.settings.currency;
  const [search, setSearch] = useState('');
  const [showCreate, setShowCreate] = useState(false);
  const [formError, setFormError] = useState('');
  const [stickerData, setStickerData] = useState<PhoneStickerData | null>(null);
  const [receiptOrderId, setReceiptOrderId] = useState<string | null>(null);
  const [fallbackReceipt, setFallbackReceipt] = useState<SoftwareOrder | null>(null);
  const [copiedLink, setCopiedLink] = useState(false);

  // Simplified 3-field form state
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [sellingPrice, setSellingPrice] = useState('');

  const receiptOrder = useMemo(() => {
    if (!receiptOrderId) return null;
    return state.softwareOrders.find((o) => o.id === receiptOrderId) || fallbackReceipt;
  }, [receiptOrderId, state.softwareOrders, fallbackReceipt]);

  const orders = useMemo(() => {
    const q = search.trim().toLowerCase();
    return state.softwareOrders.filter((o) => {
      if (state.activeBranchId !== 'ALL' && o.branchId !== state.activeBranchId) return false;
      if (!q) return true;
      return (
        o.orderNumber.toLowerCase().includes(q) ||
        o.customerName.toLowerCase().includes(q) ||
        o.customerPhone.toLowerCase().includes(q) ||
        o.deviceModel.toLowerCase().includes(q) ||
        o.imei.toLowerCase().includes(q)
      );
    });
  }, [state.softwareOrders, state.activeBranchId, search]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    const cleanName = customerName.trim();
    if (!cleanName) {
      setFormError(copy.nameRequired);
      return;
    }
    const rawPrice = sellingPrice.trim();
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
      state.employees.find((emp) => emp.role === 'Software Technician')?.id ||
      state.employees[0]?.id ||
      'emp-owner';

    const created = onCreateSoftware({
      customerName: cleanName,
      customerPhone: customerPhone.trim() || 'N/A',
      branchId: resolvedBranchId,
      deviceBrand: 'Mobile',
      deviceModel: 'Device',
      imei: '',
      category: 'Software',
      description: 'Software',
      technicianId: resolvedTechId,
      serviceCost: 0,
      sellingPrice: roundMoney(price),
      paidAmount: 0,
    });
    setShowCreate(false);
    setCustomerName('');
    setCustomerPhone('');
    setSellingPrice('');
    if (created) {
      openReceipt(created);
    }
  };

  const currentOrigin = typeof window !== 'undefined' ? window.location.origin : '';

  const getTrackingUrl = (order: SoftwareOrder) => {
    const branchName =
      state.branches.find((b) => b.id === order.branchId)?.name || 'Main Branch';
    return buildPublicTrackingUrl({
      repairNumber: order.orderNumber,
      deviceBrand: order.deviceBrand,
      deviceModel: order.deviceModel,
      status: normalizeSoftwareStatus(order.completionStatus),
      expectedDeliveryDate: 'TBD',
      branchName,
      orderType: 'software',
      configuredUrl: state.settings.publicTrackingUrl,
      currentOrigin,
    });
  };

  const openReceipt = (order: SoftwareOrder) => {
    setFallbackReceipt(order);
    setReceiptOrderId(order.id);
    setCopiedLink(false);
  };

  const closeReceipt = () => {
    setReceiptOrderId(null);
    setFallbackReceipt(null);
  };

  const openSticker = (order: SoftwareOrder) => {
    const genericDevice = isGenericDeviceLabel(order.deviceBrand, order.deviceModel);
    const cleanDesc =
      order.description && order.description.trim().toLowerCase() !== 'software'
        ? order.description.trim()
        : undefined;
    setStickerData({
      kind: 'software',
      orderNumber: order.orderNumber,
      customerName: order.customerName === 'Walk-in Customer' ? copy.walkIn : order.customerName,
      customerPhone: order.customerPhone,
      deviceLabel: genericDevice ? undefined : `${order.deviceBrand} ${order.deviceModel}`.trim(),
      issue: cleanDesc,
      price: order.sellingPrice,
      currency: cur,
      createdAt: order.createdAt,
      qrValue: getTrackingUrl(order),
    });
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <Cpu className="w-5 h-5 text-blue-700 dark:text-blue-400" />
          <h1 className="text-xl font-semibold text-slate-900 dark:text-slate-100">
            {t.software.title}
          </h1>
        </div>
        <button
          type="button"
          onClick={() => {
            setFormError('');
            setShowCreate(true);
          }}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-medium bg-blue-700 text-white hover:bg-blue-800 whitespace-nowrap"
        >
          <Plus className="w-4 h-4" />
          <span>{t.software.newOrder}</span>
        </button>
      </div>

      <div className="bg-paper dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-3">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute start-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={copy.searchPlaceholder}
            aria-label={t.common.search}
            className="w-full ps-9 pe-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
          />
        </div>
      </div>

      <div className="bg-paper dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
                <th className="text-start py-3 px-4 font-medium">{copy.orderNumber}</th>
                <th className="text-start py-3 px-4 font-medium">{t.common.customer}</th>
                <th className="text-end py-3 px-4 font-medium">{copy.priceLabel}</th>
                <th className="text-start py-3 px-4 font-medium">{copy.payment}</th>
                <th className="text-start py-3 px-4 font-medium">{t.common.status}</th>
                <th className="text-end py-3 px-4 font-medium">{t.common.actions}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {orders.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-slate-500 text-sm">
                    {t.common.noData}
                  </td>
                </tr>
              ) : (
                orders.map((order) => {
                  const genericDevice = isGenericDeviceLabel(order.deviceBrand, order.deviceModel);
                  return (
                    <tr key={order.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                      <td className="py-3 px-4 font-mono tabular-nums text-xs font-semibold text-blue-700 dark:text-blue-400 whitespace-nowrap">
                        <span dir="ltr" className="inline-block">
                          {order.orderNumber}
                        </span>
                      </td>
                      <td className="py-3 px-4">
                        <div className="font-medium text-slate-900 dark:text-slate-100">
                          {order.customerName === 'Walk-in Customer' ? copy.walkIn : order.customerName}
                        </div>
                        <div className="flex flex-wrap items-center gap-x-2 text-xs text-slate-500 dark:text-slate-400">
                          {order.customerPhone && order.customerPhone !== 'N/A' && (
                            <span dir="ltr" className="font-mono inline-block">
                              {order.customerPhone}
                            </span>
                          )}
                          {!genericDevice && (
                            <span>
                              {order.deviceBrand} {order.deviceModel}
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="py-3 px-4 text-end font-mono tabular-nums font-medium text-slate-900 dark:text-slate-100">
                        <span dir="ltr" className="inline-block">
                          {cur}
                          {order.sellingPrice.toFixed(2)}
                        </span>
                        {order.serviceCost > 0 && (
                          <div className="text-[11px] text-slate-500">
                            {copy.cost}: {cur}
                            {order.serviceCost.toFixed(2)}
                          </div>
                        )}
                      </td>
                      <td className="py-3 px-4 text-xs whitespace-nowrap">
                        <span
                          className={
                            order.paymentStatus === 'Paid'
                              ? 'text-emerald-600 dark:text-emerald-400 font-medium'
                              : 'text-rose-600 dark:text-rose-400 font-medium'
                          }
                        >
                          {copy.paymentStatuses[order.paymentStatus] || order.paymentStatus}
                        </span>
                        {order.paymentStatus !== 'Paid' && (
                          <button
                            type="button"
                            onClick={() =>
                              onUpdateSoftwareStatus(order.id, order.completionStatus, true)
                            }
                            className="ms-2 px-2.5 py-1 rounded-md text-[11px] font-medium bg-emerald-600 text-white hover:bg-emerald-700"
                          >
                            {copy.markPaid}
                          </button>
                        )}
                      </td>
                      <td className="py-3 px-4">
                        <select
                          aria-label={`${t.common.status} ${order.orderNumber}`}
                          value={normalizeSoftwareStatus(order.completionStatus)}
                          onChange={(e) =>
                            onUpdateSoftwareStatus(
                              order.id,
                              e.target.value as SoftwareOrder['completionStatus'],
                            )
                          }
                          className="text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-paper dark:bg-slate-950 text-slate-900 dark:text-slate-100 px-2.5 py-1.5"
                        >
                          <option value="Pending">{copy.completionStatuses.Pending}</option>
                          <option value="Completed">{copy.completionStatuses.Completed}</option>
                        </select>
                      </td>
                      <td className="py-3 px-4 text-end">
                        <div className="inline-flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => openSticker(order)}
                            aria-label={`${copy.stickerBtn} ${order.orderNumber}`}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap"
                          >
                            <Tag className="w-3.5 h-3.5" />
                            <span>{copy.stickerBtn}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => openReceipt(order)}
                            aria-label={`${t.repairs.receiptQr} ${order.orderNumber}`}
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

      {/* Simplified 3-Field Create Software Modal */}
      {showCreate && (
        <div className="fixed inset-0 z-50 flex items-start sm:items-center justify-center bg-black/50 p-4 overflow-y-auto">
          <div className="w-full max-w-md bg-paper dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 my-4 sm:my-8 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                {t.software.newOrder}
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

            <form
              onSubmit={handleSubmit}
              noValidate
              className="space-y-3.5"
              data-testid="create-software-form"
            >
              <div>
                <label
                  htmlFor="software-customer-name"
                  className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
                >
                  {copy.customerNameLabel}
                </label>
                <input
                  id="software-customer-name"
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
                  htmlFor="software-customer-phone"
                  className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
                >
                  {copy.phoneLabel}
                </label>
                <input
                  id="software-customer-phone"
                  type="tel"
                  dir="ltr"
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  placeholder={copy.phonePlaceholder}
                  className="w-full px-3 py-2.5 text-sm font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-paper dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>

              <div>
                <label
                  htmlFor="software-price"
                  className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
                >
                  {copy.priceLabel} ({cur})
                </label>
                <input
                  id="software-price"
                  type="number"
                  dir="ltr"
                  step="0.01"
                  min={0}
                  value={sellingPrice}
                  onChange={(e) => setSellingPrice(e.target.value)}
                  placeholder={copy.pricePlaceholder}
                  className="w-full px-3 py-2.5 text-sm font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-paper dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-200 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setShowCreate(false)}
                  className="px-4 py-2 rounded-lg text-xs border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200"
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

      {/* Software Receipt + QR Tracking Modal */}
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
                label={`Track ${receiptOrder.orderNumber}`}
              />
            </div>

            <div className="space-y-1.5 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-500">{copy.orderNumber}</span>
                <span dir="ltr" className="font-mono font-semibold inline-block">
                  {receiptOrder.orderNumber}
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
              <div className="flex justify-between">
                <span className="text-slate-500">{t.common.status}</span>
                <span className="font-semibold">
                  {copy.completionStatuses[normalizeSoftwareStatus(receiptOrder.completionStatus)]}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">{copy.payment}</span>
                <span className="font-medium">
                  {copy.paymentStatuses[receiptOrder.paymentStatus] || receiptOrder.paymentStatus}
                </span>
              </div>
            </div>

            <div className="border-t border-b border-slate-200 py-3 space-y-1 text-xs">
              <div className="flex justify-between">
                <span>{copy.priceLabel}</span>
                <span dir="ltr" className="font-mono tabular-nums">
                  {cur}
                  {receiptOrder.sellingPrice.toFixed(2)}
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
                  {roundMoney(Math.max(0, receiptOrder.sellingPrice - receiptOrder.paidAmount)).toFixed(2)}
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
                        {receiptOrder.orderNumber}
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
                    openSticker(target);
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
