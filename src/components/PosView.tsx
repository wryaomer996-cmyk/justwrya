import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Camera,
  CreditCard,
  Package,
  Printer,
  RotateCcw,
  ScanBarcode,
  ShoppingBag,
  Trash2,
} from 'lucide-react';
import type {
  AccessoryCategory,
  ERPState,
  InventoryItem,
  PaymentMethod,
  SaleLineItem,
  SaleOrder,
} from '../types/erp';
import { TRANSLATIONS } from '../i18n/translations';
import {
  calculateLoyaltyRedemptionValue,
  computeSaleFromLines,
  roundMoney,
} from '../utils/accounting';
import { BarcodeSvg, QrCodeImage } from './QrAndBarcode';

const CATEGORIES: ('ALL' | AccessoryCategory)[] = [
  'ALL',
  'Chargers',
  'Cables',
  'Headphones',
  'Cases',
  'Screen Protectors',
  'Power Banks',
  'Speakers',
  'Other Accessories',
];

interface PosViewProps {
  state: ERPState;
  onCompleteSale: (payload: {
    branchId: string;
    customerId?: string;
    customerName: string;
    items: SaleLineItem[];
    discount: number;
    loyaltyRedeemedPoints: number;
    paymentMethod: PaymentMethod;
    paidAmount: number;
  }) => { ok: boolean; error?: string; sale?: SaleOrder };
  onReturnSale: (saleId: string, itemId: string, returnQty: number) => void;
}

export const PosView: React.FC<PosViewProps> = ({ state, onCompleteSale, onReturnSale }) => {
  const t = TRANSLATIONS[state.settings.language];
  const cur = state.settings.currency;
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<'ALL' | AccessoryCategory>('ALL');
  const [cart, setCart] = useState<SaleLineItem[]>([]);
  const [customerId, setCustomerId] = useState('');
  const [discount, setDiscount] = useState('0');
  const [redeemPoints, setRedeemPoints] = useState('0');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('Cash');
  const [creditPaid, setCreditPaid] = useState('0');
  const [errorMsg, setErrorMsg] = useState('');
  const [activeInvoice, setActiveInvoice] = useState<SaleOrder | null>(null);
  const [showHistory, setShowHistory] = useState(false);
  const [cameraOpen, setCameraOpen] = useState(false);
  const [cameraNotice, setCameraNotice] = useState('');
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const scanTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (scanTimerRef.current !== null) {
        window.clearInterval(scanTimerRef.current);
      }
      if (videoRef.current && videoRef.current.srcObject) {
        const stream = videoRef.current.srcObject as MediaStream;
        stream.getTracks().forEach((tr) => tr.stop());
      }
    };
  }, []);

  const activeBranch =
    state.activeBranchId === 'ALL' ? state.branches[0]?.id || '' : state.activeBranchId;

  const accessories = useMemo(() => {
    const q = search.trim().toLowerCase();
    return state.inventory.filter((item) => {
      if (item.itemType !== 'accessory') return false;
      if (state.activeBranchId !== 'ALL' && item.branchId !== state.activeBranchId) return false;
      if (category !== 'ALL' && item.category !== category) return false;
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        item.barcode.toLowerCase().includes(q) ||
        item.sku.toLowerCase().includes(q)
      );
    });
  }, [state.inventory, state.activeBranchId, category, search]);

  const selectedCustomer = state.customers.find((c) => c.id === customerId);

  const addToCart = (item: InventoryItem) => {
    setErrorMsg('');
    setCart((prev) => {
      const existing = prev.find((c) => c.itemId === item.id);
      if (existing) {
        return prev.map((c) =>
          c.itemId === item.id ? { ...c, quantity: c.quantity + 1 } : c,
        );
      }
      return [
        ...prev,
        {
          itemId: item.id,
          name: item.name,
          barcode: item.barcode,
          quantity: 1,
          returnedQuantity: 0,
          unitCost: item.purchasePrice,
          unitPrice: item.sellingPrice,
        },
      ];
    });
  };

  const handleBarcodeSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const code = search.trim().toLowerCase();
    if (!code) return;
    const match = state.inventory.find(
      (i) =>
        i.itemType === 'accessory' &&
        (i.barcode.toLowerCase() === code || i.sku.toLowerCase() === code),
    );
    if (match) {
      addToCart(match);
      setSearch('');
    }
  };

  const startCameraScan = async () => {
    setCameraNotice('');
    setCameraOpen(true);
    const win = window as unknown as {
      BarcodeDetector?: new (opts: { formats: string[] }) => {
        detect: (img: HTMLVideoElement) => Promise<{ rawValue: string }[]>;
      };
    };

    if (!win.BarcodeDetector) {
      setCameraNotice(t.pos.cameraUnsupported);
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment' },
      });
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
      if (videoRef.current) {
        const detector = new win.BarcodeDetector({
          formats: ['ean_13', 'code_128', 'qr_code', 'upc_a'],
        });
        scanTimerRef.current = window.setInterval(async () => {
          if (!videoRef.current || videoRef.current.readyState < 2) return;
          try {
            const found = await detector.detect(videoRef.current);
            if (found.length > 0 && found[0].rawValue) {
              setSearch(found[0].rawValue);
              stopCameraScan();
            }
          } catch {
            // ignore frame detection miss
          }
        }, 500);
      }
    } catch {
      setCameraNotice('Camera access unavailable; enter or scan barcode with USB scanner.');
    }
  };

  const stopCameraScan = () => {
    if (scanTimerRef.current !== null) {
      window.clearInterval(scanTimerRef.current);
      scanTimerRef.current = null;
    }
    if (videoRef.current && videoRef.current.srcObject) {
      const stream = videoRef.current.srcObject as MediaStream;
      stream.getTracks().forEach((tr) => tr.stop());
      videoRef.current.srcObject = null;
    }
    setCameraOpen(false);
    setCameraNotice('');
  };

  const rawDiscount = Math.max(0, Number(discount) || 0);
  const preLoyaltyCalc = computeSaleFromLines({
    items: cart,
    discount: rawDiscount,
    loyaltyDiscountAmount: 0,
    taxRate: 0,
  });

  const loyaltyCalc = selectedCustomer
    ? calculateLoyaltyRedemptionValue(
        Number(redeemPoints) || 0,
        selectedCustomer.loyaltyPoints,
        state.settings.pointRedeemValue,
        preLoyaltyCalc.total,
      )
    : { validPoints: 0, discountAmount: 0 };

  const totals = computeSaleFromLines({
    items: cart,
    discount: rawDiscount,
    loyaltyDiscountAmount: loyaltyCalc.discountAmount,
    taxRate: state.settings.taxRate,
  });

  const handleCheckout = () => {
    setErrorMsg('');
    if (cart.length === 0) {
      setErrorMsg('Cart is empty. Add at least one product.');
      return;
    }
    const paidAmount =
      paymentMethod === 'Credit'
        ? Math.max(0, Math.min(totals.total, roundMoney(Number(creditPaid) || 0)))
        : totals.total;
    const res = onCompleteSale({
      branchId: activeBranch,
      customerId: selectedCustomer?.id,
      customerName: selectedCustomer?.name || 'Walk-in Customer',
      items: cart,
      discount: roundMoney(rawDiscount),
      loyaltyRedeemedPoints: loyaltyCalc.validPoints,
      paymentMethod,
      paidAmount,
    });
    if (!res.ok) {
      setErrorMsg(res.error || 'Checkout failed.');
      return;
    }
    setCart([]);
    setDiscount('0');
    setRedeemPoints('0');
    setCreditPaid('0');
    if (res.sale) {
      setActiveInvoice(res.sale);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <ShoppingBag className="w-5 h-5 text-blue-700 dark:text-blue-400" />
          <h1 className="text-xl font-semibold text-slate-900 dark:text-slate-100">
            {t.pos.title}
          </h1>
        </div>

        <div className="flex items-center gap-2 bg-slate-100 dark:bg-slate-800 p-1 rounded-lg">
          <button
            type="button"
            onClick={() => setShowHistory(false)}
            className={`px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap ${
              !showHistory
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            POS Terminal
          </button>
          <button
            type="button"
            onClick={() => setShowHistory(true)}
            className={`px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap ${
              showHistory
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            {t.pos.salesHistory} ({state.sales.length})
          </button>
        </div>
      </div>

      {!showHistory ? (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
          {/* Catalog Column */}
          <div className="lg:col-span-2 space-y-4">
            <form
              onSubmit={handleBarcodeSubmit}
              className="flex flex-wrap gap-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-3"
            >
              <div className="relative flex-1 min-w-[200px]">
                <ScanBarcode className="w-4 h-4 text-slate-400 absolute start-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder={t.pos.scanBarcode}
                  aria-label={t.pos.scanBarcode}
                  className="w-full ps-9 pe-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                />
              </div>
              <button
                type="button"
                onClick={startCameraScan}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap"
              >
                <Camera className="w-4 h-4" />
                <span>Camera Scan</span>
              </button>
            </form>

            {/* Category Tabs */}
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
              {CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategory(cat)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 border transition-colors ${
                    category === cat
                      ? 'bg-blue-700 text-white border-blue-700'
                      : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-800 hover:border-slate-300'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>

            {/* Product Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
              {accessories.length === 0 ? (
                <div className="col-span-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-10 text-center text-sm text-slate-500">
                  {t.common.noData}
                </div>
              ) : (
                accessories.map((item) => {
                const margin = item.sellingPrice - item.purchasePrice;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => addToCart(item)}
                    className="text-start bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden hover:border-blue-600 transition-colors flex flex-col"
                  >
                    <div className="aspect-[4/3] w-full bg-slate-100 dark:bg-slate-800 relative overflow-hidden flex items-center justify-center">
                      {item.imageUrl ? (
                        <img
                          src={item.imageUrl}
                          alt={item.name}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="flex flex-col items-center justify-center text-slate-400 gap-1 p-4">
                          <Package className="w-8 h-8" />
                          <span className="text-[11px] font-mono">{item.sku}</span>
                        </div>
                      )}
                    </div>
                    <div className="p-3.5 space-y-1.5 flex-1 flex flex-col justify-between w-full">
                      <div>
                        <div className="text-xs text-slate-500 dark:text-slate-400">
                          {item.category} · {item.barcode}
                        </div>
                        <div className="font-medium text-sm text-slate-900 dark:text-slate-100 line-clamp-2">
                          {item.name}
                        </div>
                      </div>
                      <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-slate-800 font-mono tabular-nums">
                        <span className="text-base font-semibold text-blue-700 dark:text-blue-400">
                          {cur}
                          {item.sellingPrice.toFixed(2)}
                        </span>
                        <span
                          className={`text-xs ${
                            item.quantity <= item.minStock
                              ? 'text-amber-600 font-semibold'
                              : 'text-slate-500 dark:text-slate-400'
                          }`}
                        >
                          Stock: {item.quantity} · +{cur}
                          {margin.toFixed(0)}
                        </span>
                      </div>
                    </div>
                  </button>
                );
              })
              )}
            </div>
          </div>

          {/* Cart Column */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4 sticky top-20">
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              {t.pos.cart} ({cart.reduce((s, c) => s + c.quantity, 0)})
            </h2>

            {errorMsg && (
              <div className="p-3 rounded-lg bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-xs text-rose-700 dark:text-rose-300">
                {errorMsg}
              </div>
            )}

            <div>
              <label className="block text-xs text-slate-500 dark:text-slate-400 mb-1">
                {t.common.customer}
              </label>
              <select
                value={customerId}
                onChange={(e) => setCustomerId(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
              >
                <option value="">Walk-in Customer</option>
                {state.customers.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} · {c.loyaltyPoints} pts
                  </option>
                ))}
              </select>
            </div>

            <div className="divide-y divide-slate-100 dark:divide-slate-800 max-h-60 overflow-y-auto">
              {cart.length === 0 ? (
                <p className="py-6 text-center text-xs text-slate-500">
                  Click any product or scan a barcode to add items.
                </p>
              ) : (
                cart.map((line) => (
                  <div key={line.itemId} className="py-2.5 flex items-center justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      <div className="text-xs font-medium text-slate-900 dark:text-slate-100 truncate">
                        {line.name}
                      </div>
                      <div className="text-[11px] font-mono text-slate-500">
                        {cur}
                        {line.unitPrice.toFixed(2)} × {line.quantity}
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        aria-label={`Decrease quantity of ${line.name}`}
                        onClick={() =>
                          setCart((prev) =>
                            prev
                              .map((c) =>
                                c.itemId === line.itemId
                                  ? { ...c, quantity: c.quantity - 1 }
                                  : c,
                              )
                              .filter((c) => c.quantity > 0),
                          )
                        }
                        className="w-7 h-7 rounded border border-slate-200 dark:border-slate-700 text-xs font-mono"
                      >
                        -
                      </button>
                      <span className="w-6 text-center text-xs font-mono tabular-nums">
                        {line.quantity}
                      </span>
                      <button
                        type="button"
                        aria-label={`Increase quantity of ${line.name}`}
                        onClick={() =>
                          setCart((prev) =>
                            prev.map((c) =>
                              c.itemId === line.itemId
                                ? { ...c, quantity: c.quantity + 1 }
                                : c,
                            ),
                          )
                        }
                        className="w-7 h-7 rounded border border-slate-200 dark:border-slate-700 text-xs font-mono"
                      >
                        +
                      </button>
                      <button
                        type="button"
                        aria-label={`Remove ${line.name}`}
                        onClick={() =>
                          setCart((prev) => prev.filter((c) => c.itemId !== line.itemId))
                        }
                        className="p-1 text-slate-400 hover:text-rose-600"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>

            <div className="grid grid-cols-2 gap-2.5 pt-2 border-t border-slate-200 dark:border-slate-800">
              <div>
                <label className="block text-xs text-slate-500 mb-1">
                  {t.pos.discount} ({cur})
                </label>
                <input
                  type="number"
                  min={0}
                  step="0.5"
                  value={discount}
                  onChange={(e) => setDiscount(e.target.value)}
                  className="w-full px-2.5 py-1.5 text-sm font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-500 mb-1">
                  {t.pos.redeemPoints}
                </label>
                <input
                  type="number"
                  min={0}
                  disabled={!selectedCustomer}
                  max={selectedCustomer?.loyaltyPoints || 0}
                  value={redeemPoints}
                  onChange={(e) => setRedeemPoints(e.target.value)}
                  className="w-full px-2.5 py-1.5 text-sm font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 disabled:opacity-50"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs text-slate-500 mb-1">
                {t.pos.paymentMethod}
              </label>
              <div className="grid grid-cols-2 gap-1.5">
                {(['Cash', 'Card', 'Mobile Wallet', 'Credit'] as PaymentMethod[]).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setPaymentMethod(m)}
                    className={`px-2.5 py-2 rounded-lg text-xs font-medium border transition-colors ${
                      paymentMethod === m
                        ? 'bg-blue-700 text-white border-blue-700'
                        : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    {m}
                  </button>
                ))}
              </div>
              {paymentMethod === 'Credit' && (
                <div className="mt-2.5">
                  <label className="block text-xs text-slate-500 mb-1">
                    {t.common.paid} ({cur})
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={totals.total}
                    step="0.01"
                    value={creditPaid}
                    onChange={(e) => setCreditPaid(e.target.value)}
                    className="w-full px-2.5 py-1.5 text-sm font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                  />
                </div>
              )}
            </div>

            <div className="space-y-1.5 pt-2 border-t border-slate-200 dark:border-slate-800 text-xs">
              <div className="flex justify-between text-slate-500">
                <span>Subtotal</span>
                <span dir="ltr" className="font-mono tabular-nums">
                  {cur}
                  {totals.subtotal.toFixed(2)}
                </span>
              </div>
              {loyaltyCalc.discountAmount > 0 && (
                <div className="flex justify-between text-emerald-600">
                  <span>Loyalty ({loyaltyCalc.validPoints} pts)</span>
                  <span dir="ltr" className="font-mono tabular-nums">
                    -{cur}
                    {loyaltyCalc.discountAmount.toFixed(2)}
                  </span>
                </div>
              )}
              {totals.taxAmount > 0 && (
                <div className="flex justify-between text-slate-500">
                  <span>Tax ({state.settings.taxRate}%)</span>
                  <span dir="ltr" className="font-mono tabular-nums">
                    {cur}
                    {totals.taxAmount.toFixed(2)}
                  </span>
                </div>
              )}
              <div className="flex justify-between text-base font-bold text-slate-900 dark:text-slate-100 pt-1">
                <span>{t.common.total}</span>
                <span dir="ltr" className="font-mono tabular-nums">
                  {cur}
                  {totals.total.toFixed(2)}
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={handleCheckout}
              className="w-full py-3 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-sm font-medium flex items-center justify-center gap-2 transition-colors"
            >
              <CreditCard className="w-4 h-4" />
              <span>{t.pos.completeSale}</span>
            </button>
          </div>
        </div>
      ) : (
        /* Sales History & Returns */
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500">
                  <th className="text-start py-3 px-4 font-medium">Invoice #</th>
                  <th className="text-start py-3 px-4 font-medium">{t.common.customer}</th>
                  <th className="text-start py-3 px-4 font-medium">Items</th>
                  <th className="text-start py-3 px-4 font-medium">{t.pos.paymentMethod}</th>
                  <th className="text-end py-3 px-4 font-medium">{t.common.total}</th>
                  <th className="text-end py-3 px-4 font-medium">{t.common.actions}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {state.sales.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-8 text-center text-sm text-slate-500">
                      {t.common.noData}
                    </td>
                  </tr>
                ) : (
                  state.sales.map((sale) => (
                  <tr key={sale.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                    <td className="py-3 px-4 font-mono tabular-nums text-xs font-semibold text-blue-700 dark:text-blue-400">
                      {sale.invoiceNumber}
                      <div className="text-[11px] font-normal text-slate-500">
                        {sale.createdAt.slice(0, 10)}
                      </div>
                    </td>
                    <td className="py-3 px-4">{sale.customerName}</td>
                    <td className="py-3 px-4 text-xs space-y-1">
                      {sale.items.map((it) => (
                        <div key={it.itemId} className="flex items-center gap-2">
                          <span>
                            {it.name} × {it.quantity}
                            {it.returnedQuantity > 0 ? ` (Returned ${it.returnedQuantity})` : ''}
                          </span>
                          {it.quantity - it.returnedQuantity > 0 && (
                            <button
                              type="button"
                              onClick={() => onReturnSale(sale.id, it.itemId, 1)}
                              className="inline-flex items-center gap-0.5 text-amber-600 hover:underline"
                            >
                              <RotateCcw className="w-3 h-3" />
                              <span>{t.pos.processReturn}</span>
                            </button>
                          )}
                        </div>
                      ))}
                    </td>
                    <td className="py-3 px-4 text-xs">
                      {sale.paymentMethod} · {sale.status}
                    </td>
                    <td className="py-3 px-4 text-end font-mono tabular-nums font-medium">
                      {cur}
                      {(sale.total - sale.returnedAmount).toFixed(2)}
                    </td>
                    <td className="py-3 px-4 text-end">
                      <button
                        type="button"
                        onClick={() => setActiveInvoice(sale)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs border border-slate-200 dark:border-slate-700"
                      >
                        <Printer className="w-3.5 h-3.5" />
                        <span>Invoice</span>
                      </button>
                    </td>
                  </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Camera Scanner Modal */}
      {cameraOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <div className="w-full max-w-md bg-white dark:bg-slate-900 rounded-xl p-5 space-y-3">
            <h3 className="text-sm font-semibold">Camera Barcode Scanner</h3>
            {cameraNotice ? (
              <div className="p-3 rounded-lg bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-xs text-amber-800 dark:text-amber-300 leading-relaxed">
                {cameraNotice}
              </div>
            ) : (
              <video ref={videoRef} className="w-full rounded-lg bg-black aspect-video" playsInline muted />
            )}
            <div className="flex justify-end">
              <button
                type="button"
                onClick={stopCameraScan}
                className="px-4 py-2 rounded-lg text-xs font-medium bg-slate-900 text-white"
              >
                {t.common.close}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Printable POS Invoice Modal */}
      {activeInvoice && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 overflow-y-auto">
          <div className="w-full max-w-md bg-white text-slate-900 rounded-xl p-6 space-y-4 border border-slate-200">
            <div className="flex items-start justify-between gap-4 border-b border-slate-200 pb-3">
              <div>
                <h2 className="text-base font-bold">{state.settings.storeName}</h2>
                <p className="text-xs text-slate-500">{state.settings.address}</p>
                <p className="text-xs font-mono text-slate-600">{activeInvoice.invoiceNumber}</p>
              </div>
              <QrCodeImage value={activeInvoice.invoiceNumber} size={76} />
            </div>

            <div className="text-xs space-y-1">
              <div className="flex justify-between">
                <span className="text-slate-500">{t.common.customer}</span>
                <span className="font-medium">{activeInvoice.customerName}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">{t.pos.paymentMethod}</span>
                <span>{activeInvoice.paymentMethod}</span>
              </div>
            </div>

            <table className="w-full text-xs border-t border-b border-slate-200 py-2">
              <thead>
                <tr className="text-slate-500 border-b border-slate-100">
                  <th className="text-start py-1.5">Item</th>
                  <th className="text-center py-1.5">Qty</th>
                  <th className="text-end py-1.5">Total</th>
                </tr>
              </thead>
              <tbody>
                {activeInvoice.items.map((it) => (
                  <tr key={it.itemId}>
                    <td className="py-1.5">{it.name}</td>
                    <td className="py-1.5 text-center font-mono">{it.quantity}</td>
                    <td className="py-1.5 text-end font-mono">
                      {cur}
                      {(it.unitPrice * it.quantity).toFixed(2)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            <div className="space-y-1 text-xs">
              <div className="flex justify-between">
                <span>{t.pos.discount}</span>
                <span dir="ltr" className="font-mono tabular-nums">
                  -{cur}
                  {(activeInvoice.discount + activeInvoice.loyaltyDiscountAmount).toFixed(2)}
                </span>
              </div>
              <div className="flex justify-between font-bold text-sm">
                <span>{t.common.total}</span>
                <span dir="ltr" className="font-mono tabular-nums">
                  {cur}
                  {activeInvoice.total.toFixed(2)}
                </span>
              </div>
            </div>

            <div className="flex justify-center pt-1">
              <BarcodeSvg code={activeInvoice.invoiceNumber} height={30} />
            </div>

            <div className="flex justify-end gap-2 no-print pt-2">
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-blue-700 text-white"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>{t.common.print}</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveInvoice(null)}
                className="px-3 py-1.5 rounded-lg text-xs border border-slate-200 text-slate-700"
              >
                {t.common.close}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
