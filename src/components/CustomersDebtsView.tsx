import React, { useMemo, useState } from 'react';
import { Plus, Search, Users } from 'lucide-react';
import type { ERPState, LanguageCode, PaymentMethod } from '../types/erp';
import { TRANSLATIONS } from '../i18n/translations';

const CUSTOMERS_COPY: Record<
  LanguageCode,
  {
    customers: string;
    suppliers: string;
    newCustomer: string;
    newSupplier: string;
    searchPlaceholder: string;
    totalDebt: string;
    debtBalance: string;
    payableBalance: string;
    collectPayment: string;
    paySupplier: string;
    supplier: string;
    addCustomerTitle: string;
    addSupplierTitle: string;
    customerNameLabel: string;
    customerNamePlaceholder: string;
    supplierNameLabel: string;
    supplierNamePlaceholder: string;
    companyLabel: string;
    companyPlaceholder: string;
    phoneLabel: string;
    phonePlaceholder: string;
    notesLabel: string;
    notesPlaceholder: string;
    openingDebtLabel: string;
    collectDebtTitle: string;
    paySupplierTitle: string;
    remainingBalance: string;
    amountLabel: string;
    paymentNoteLabel: string;
    paymentNotePlaceholder: string;
    nameRequired: string;
    invalidAmount: string;
    walkIn: string;
    methods: Record<'Cash' | 'Card' | 'Mobile Wallet', string>;
  }
> = {
  ckb: {
    customers: 'کڕیارەکان',
    suppliers: 'دابینکەران',
    newCustomer: 'کڕیاری نوێ',
    newSupplier: 'دابینکەری نوێ',
    searchPlaceholder: 'گەڕان بە ناو یان ژمارە تەلەفۆن...',
    totalDebt: 'کۆی قەرز',
    debtBalance: 'بڕی قەرز',
    payableBalance: 'قەرزی سەر ئێمە',
    collectPayment: 'وەرگرتنی پارە',
    paySupplier: 'پێدانی پارە',
    supplier: 'دابینکەر',
    addCustomerTitle: 'زیادکردنی کڕیار',
    addSupplierTitle: 'زیادکردنی دابینکەر',
    customerNameLabel: 'ناوی کڕیار',
    customerNamePlaceholder: 'نموونە: هێمن محەمەد',
    supplierNameLabel: 'ناوی دابینکەر',
    supplierNamePlaceholder: 'نموونە: کۆمپانیای شەمس',
    companyLabel: 'کۆمپانیا (ئارەزوومەندانە)',
    companyPlaceholder: 'ناوی کۆمپانیا یان فرۆشگا',
    phoneLabel: 'ژمارە تەلەفۆن',
    phonePlaceholder: '0750 000 0000',
    notesLabel: 'تێبینی (ئارەزوومەندانە)',
    notesPlaceholder: 'تێبینی...',
    openingDebtLabel: 'قەرزی پێشوو',
    collectDebtTitle: 'وەرگرتنی قەرز لە',
    paySupplierTitle: 'پێدانی پارە بە',
    remainingBalance: 'قەرزی ماوە',
    amountLabel: 'بڕی پارە',
    paymentNoteLabel: 'تێبینی (ئارەزوومەندانە)',
    paymentNotePlaceholder: 'نموونە: بەشێک لە قەرزەکە درا',
    nameRequired: 'تکایە ناو بنووسە.',
    invalidAmount: 'تکایە بڕێکی دروست بنووسە.',
    walkIn: 'کڕیاری گشتی',
    methods: {
      Cash: 'کاش',
      Card: 'کارت',
      'Mobile Wallet': 'جزدانی مۆبایل',
    },
  },
  en: {
    customers: 'Customers',
    suppliers: 'Suppliers',
    newCustomer: 'New Customer',
    newSupplier: 'New Supplier',
    searchPlaceholder: 'Search by name or phone...',
    totalDebt: 'Total Debt',
    debtBalance: 'Debt Balance',
    payableBalance: 'Payable Balance',
    collectPayment: 'Collect Payment',
    paySupplier: 'Pay Supplier',
    supplier: 'Supplier',
    addCustomerTitle: 'Add Customer',
    addSupplierTitle: 'Add Supplier',
    customerNameLabel: 'Customer Name',
    customerNamePlaceholder: 'e.g. Hemn Mohammed',
    supplierNameLabel: 'Supplier Name',
    supplierNamePlaceholder: 'e.g. Shams Parts',
    companyLabel: 'Company (Optional)',
    companyPlaceholder: 'Company or shop name',
    phoneLabel: 'Phone Number',
    phonePlaceholder: '0750 000 0000',
    notesLabel: 'Notes (Optional)',
    notesPlaceholder: 'Notes...',
    openingDebtLabel: 'Opening Balance',
    collectDebtTitle: 'Collect Debt from',
    paySupplierTitle: 'Pay Supplier',
    remainingBalance: 'Remaining Balance',
    amountLabel: 'Amount',
    paymentNoteLabel: 'Note (Optional)',
    paymentNotePlaceholder: 'e.g. Partial payment',
    nameRequired: 'Please enter a name.',
    invalidAmount: 'Please enter a valid amount.',
    walkIn: 'Walk-in Customer',
    methods: {
      Cash: 'Cash',
      Card: 'Card',
      'Mobile Wallet': 'Mobile Wallet',
    },
  },
  ar: {
    customers: 'العملاء',
    suppliers: 'الموردون',
    newCustomer: 'عميل جديد',
    newSupplier: 'مورد جديد',
    searchPlaceholder: 'ابحث بالاسم أو رقم الهاتف...',
    totalDebt: 'إجمالي الدين',
    debtBalance: 'مبلغ الدين',
    payableBalance: 'المستحق علينا',
    collectPayment: 'استلام مبلغ',
    paySupplier: 'دفع مبلغ',
    supplier: 'المورد',
    addCustomerTitle: 'إضافة عميل',
    addSupplierTitle: 'إضافة مورد',
    customerNameLabel: 'اسم العميل',
    customerNamePlaceholder: 'مثال: هيمن محمد',
    supplierNameLabel: 'اسم المورد',
    supplierNamePlaceholder: 'مثال: شركة الشمس',
    companyLabel: 'الشركة (اختياري)',
    companyPlaceholder: 'اسم الشركة أو المحل',
    phoneLabel: 'رقم الهاتف',
    phonePlaceholder: '0750 000 0000',
    notesLabel: 'ملاحظات (اختياري)',
    notesPlaceholder: 'ملاحظات...',
    openingDebtLabel: 'الرصيد الافتتاحي',
    collectDebtTitle: 'استلام دين من',
    paySupplierTitle: 'دفع مبلغ إلى',
    remainingBalance: 'الدين المتبقي',
    amountLabel: 'المبلغ',
    paymentNoteLabel: 'ملاحظة (اختياري)',
    paymentNotePlaceholder: 'مثال: دفعة جزئية',
    nameRequired: 'يرجى إدخال الاسم.',
    invalidAmount: 'يرجى إدخال مبلغ صحيح.',
    walkIn: 'عميل عام',
    methods: {
      Cash: 'نقدي',
      Card: 'بطاقة',
      'Mobile Wallet': 'محفظة إلكترونية',
    },
  },
};

interface CustomersDebtsViewProps {
  state: ERPState;
  onAddCustomer: (name: string, phone: string, notes: string) => void;
  onAddSupplier: (name: string, company: string, phone: string, debt: number) => void;
  onRecordDebtPayment: (
    entityType: 'customer' | 'supplier',
    entityId: string,
    amount: number,
    method: PaymentMethod,
    note: string,
  ) => void;
}

export const CustomersDebtsView: React.FC<CustomersDebtsViewProps> = ({
  state,
  onAddCustomer,
  onAddSupplier,
  onRecordDebtPayment,
}) => {
  const lang = state.settings.language;
  const t = TRANSLATIONS[lang];
  const copy = CUSTOMERS_COPY[lang];
  const cur = state.settings.currency;

  const [tab, setTab] = useState<'customers' | 'suppliers'>('customers');
  const [showAddCustomer, setShowAddCustomer] = useState(false);
  const [showAddSupplier, setShowAddSupplier] = useState(false);
  const [modalError, setModalError] = useState('');
  const [paymentModal, setPaymentModal] = useState<{
    type: 'customer' | 'supplier';
    id: string;
    name: string;
    balance: number;
  } | null>(null);
  const [payAmount, setPayAmount] = useState('');
  const [payMethod, setPayMethod] = useState<PaymentMethod>('Cash');
  const [payNote, setPayNote] = useState('');
  const [search, setSearch] = useState('');

  const [cName, setCName] = useState('');
  const [cPhone, setCPhone] = useState('');
  const [cNotes, setCNotes] = useState('');

  const [sName, setSName] = useState('');
  const [sCompany, setSCompany] = useState('');
  const [sPhone, setSPhone] = useState('');
  const [sDebt, setSDebt] = useState('');

  const filteredCustomers = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = q
      ? state.customers.filter(
          (c) => c.name.toLowerCase().includes(q) || c.phone.toLowerCase().includes(q),
        )
      : state.customers;
    return [...list].sort((a, b) => b.outstandingDebt - a.outstandingDebt);
  }, [state.customers, search]);

  const filteredSuppliers = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = q
      ? state.suppliers.filter(
          (s) =>
            s.name.toLowerCase().includes(q) ||
            s.company.toLowerCase().includes(q) ||
            s.phone.toLowerCase().includes(q),
        )
      : state.suppliers;
    return [...list].sort((a, b) => b.outstandingDebt - a.outstandingDebt);
  }, [state.suppliers, search]);

  const totalCustomerDebt = useMemo(
    () => state.customers.reduce((sum, c) => sum + Math.max(0, c.outstandingDebt), 0),
    [state.customers],
  );
  const totalSupplierDebt = useMemo(
    () => state.suppliers.reduce((sum, s) => sum + Math.max(0, s.outstandingDebt), 0),
    [state.suppliers],
  );

  const activeTotalDebt = tab === 'customers' ? totalCustomerDebt : totalSupplierDebt;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <Users className="w-5 h-5 text-blue-700 dark:text-blue-400" />
          <h1 className="text-xl font-semibold text-slate-900 dark:text-slate-100">
            {t.nav.customers}
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-800 p-1 rounded-lg">
            <button
              type="button"
              onClick={() => setTab('customers')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${
                tab === 'customers'
                  ? 'bg-paper dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              {copy.customers} ({state.customers.length})
            </button>
            <button
              type="button"
              onClick={() => setTab('suppliers')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${
                tab === 'suppliers'
                  ? 'bg-paper dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              {copy.suppliers} ({state.suppliers.length})
            </button>
          </div>
          <button
            type="button"
            onClick={() => {
              setModalError('');
              if (tab === 'customers') {
                setShowAddCustomer(true);
              } else {
                setShowAddSupplier(true);
              }
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium bg-blue-700 text-white hover:bg-blue-800 whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            <span>{tab === 'customers' ? copy.newCustomer : copy.newSupplier}</span>
          </button>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 bg-paper dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-3">
        <div className="relative flex-1 min-w-[200px]">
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
        <div className="flex items-center gap-2 text-xs px-2">
          <span className="text-slate-500 dark:text-slate-400">{copy.totalDebt}:</span>
          <span
            dir="ltr"
            className={`font-mono tabular-nums text-sm font-semibold inline-block ${
              activeTotalDebt > 0
                ? tab === 'customers'
                  ? 'text-rose-600 dark:text-rose-400'
                  : 'text-amber-600 dark:text-amber-400'
                : 'text-emerald-600 dark:text-emerald-400'
            }`}
          >
            {cur}
            {activeTotalDebt.toFixed(2)}
          </span>
        </div>
      </div>

      {tab === 'customers' ? (
        <div className="bg-paper dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
                  <th className="text-start py-3 px-4 font-medium">{t.common.customer}</th>
                  <th className="text-end py-3 px-4 font-medium">{copy.debtBalance}</th>
                  <th className="text-end py-3 px-4 font-medium">{t.common.actions}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {filteredCustomers.length === 0 ? (
                  <tr>
                    <td colSpan={3} className="py-8 text-center text-sm text-slate-500">
                      {t.common.noData}
                    </td>
                  </tr>
                ) : (
                  filteredCustomers.map((c) => {
                    const displayName = c.name === 'Walk-in Customer' ? copy.walkIn : c.name;
                    return (
                      <tr key={c.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                        <td className="py-3 px-4">
                          <div className="font-medium text-slate-900 dark:text-slate-100">
                            {displayName}
                          </div>
                          {c.phone && c.phone !== 'N/A' && (
                            <div
                              dir="ltr"
                              className="text-xs font-mono text-slate-500 dark:text-slate-400 inline-block"
                            >
                              {c.phone}
                            </div>
                          )}
                        </td>
                        <td className="py-3 px-4 text-end font-mono tabular-nums font-semibold">
                          <span
                            dir="ltr"
                            className={`inline-block ${
                              c.outstandingDebt > 0
                                ? 'text-rose-600 dark:text-rose-400'
                                : 'text-emerald-600 dark:text-emerald-400'
                            }`}
                          >
                            {cur}
                            {c.outstandingDebt.toFixed(2)}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-end">
                          {c.outstandingDebt > 0 && (
                            <button
                              type="button"
                              onClick={() => {
                                setModalError('');
                                setPaymentModal({
                                  type: 'customer',
                                  id: c.id,
                                  name: displayName,
                                  balance: c.outstandingDebt,
                                });
                                setPayAmount(String(c.outstandingDebt));
                                setPayMethod('Cash');
                                setPayNote('');
                              }}
                              className="px-3 py-1.5 rounded-lg text-xs font-medium bg-emerald-600 text-white hover:bg-emerald-700 whitespace-nowrap"
                            >
                              {copy.collectPayment}
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="bg-paper dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
                  <th className="text-start py-3 px-4 font-medium">{copy.supplier}</th>
                  <th className="text-end py-3 px-4 font-medium">{copy.payableBalance}</th>
                  <th className="text-end py-3 px-4 font-medium">{t.common.actions}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {filteredSuppliers.length === 0 ? (
                  <tr>
                    <td colSpan={3} className="py-8 text-center text-sm text-slate-500">
                      {t.common.noData}
                    </td>
                  </tr>
                ) : (
                  filteredSuppliers.map((sup) => (
                    <tr key={sup.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                      <td className="py-3 px-4">
                        <div className="font-medium text-slate-900 dark:text-slate-100">
                          {sup.name}
                        </div>
                        <div className="flex flex-wrap items-center gap-x-2 text-xs text-slate-500 dark:text-slate-400">
                          {sup.company && <span>{sup.company}</span>}
                          {sup.phone && sup.phone !== 'N/A' && (
                            <span dir="ltr" className="font-mono inline-block">
                              {sup.phone}
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="py-3 px-4 text-end font-mono tabular-nums font-semibold">
                        <span
                          dir="ltr"
                          className={`inline-block ${
                            sup.outstandingDebt > 0
                              ? 'text-amber-600 dark:text-amber-400'
                              : 'text-emerald-600 dark:text-emerald-400'
                          }`}
                        >
                          {cur}
                          {sup.outstandingDebt.toFixed(2)}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-end">
                        {sup.outstandingDebt > 0 && (
                          <button
                            type="button"
                            onClick={() => {
                              setModalError('');
                              setPaymentModal({
                                type: 'supplier',
                                id: sup.id,
                                name: sup.name,
                                balance: sup.outstandingDebt,
                              });
                              setPayAmount(String(sup.outstandingDebt));
                              setPayMethod('Cash');
                              setPayNote('');
                            }}
                            className="px-3 py-1.5 rounded-lg text-xs font-medium bg-blue-700 text-white hover:bg-blue-800 whitespace-nowrap"
                          >
                            {copy.paySupplier}
                          </button>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {showAddCustomer && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md bg-paper dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              {copy.addCustomerTitle}
            </h2>
            {modalError && (
              <div
                role="alert"
                className="p-2.5 rounded-lg bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-xs text-rose-700 dark:text-rose-300"
              >
                {modalError}
              </div>
            )}
            <form
              noValidate
              onSubmit={(e) => {
                e.preventDefault();
                if (!cName.trim()) {
                  setModalError(copy.nameRequired);
                  return;
                }
                onAddCustomer(cName.trim(), cPhone.trim() || 'N/A', cNotes.trim());
                setShowAddCustomer(false);
                setCName('');
                setCPhone('');
                setCNotes('');
              }}
              className="space-y-3"
            >
              <div>
                <label htmlFor="add-cust-name" className="block text-xs text-slate-600 dark:text-slate-400 mb-1">
                  {copy.customerNameLabel}
                </label>
                <input
                  id="add-cust-name"
                  type="text"
                  autoFocus
                  value={cName}
                  onChange={(e) => setCName(e.target.value)}
                  placeholder={copy.customerNamePlaceholder}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-paper dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                />
              </div>
              <div>
                <label htmlFor="add-cust-phone" className="block text-xs text-slate-600 dark:text-slate-400 mb-1">
                  {copy.phoneLabel}
                </label>
                <input
                  id="add-cust-phone"
                  type="tel"
                  dir="ltr"
                  value={cPhone}
                  onChange={(e) => setCPhone(e.target.value)}
                  placeholder={copy.phonePlaceholder}
                  className="w-full px-3 py-2 text-sm font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-paper dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                />
              </div>
              <div>
                <label htmlFor="add-cust-notes" className="block text-xs text-slate-600 dark:text-slate-400 mb-1">
                  {copy.notesLabel}
                </label>
                <textarea
                  id="add-cust-notes"
                  rows={2}
                  value={cNotes}
                  onChange={(e) => setCNotes(e.target.value)}
                  placeholder={copy.notesPlaceholder}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-paper dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddCustomer(false)}
                  className="px-4 py-2 rounded-lg text-xs border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200"
                >
                  {t.common.cancel}
                </button>
                <button type="submit" className="px-4 py-2 rounded-lg text-xs font-medium bg-blue-700 text-white hover:bg-blue-800">
                  {t.common.save}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showAddSupplier && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md bg-paper dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              {copy.addSupplierTitle}
            </h2>
            {modalError && (
              <div
                role="alert"
                className="p-2.5 rounded-lg bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-xs text-rose-700 dark:text-rose-300"
              >
                {modalError}
              </div>
            )}
            <form
              noValidate
              onSubmit={(e) => {
                e.preventDefault();
                if (!sName.trim()) {
                  setModalError(copy.nameRequired);
                  return;
                }
                onAddSupplier(sName.trim(), sCompany.trim(), sPhone.trim() || 'N/A', Math.max(0, Number(sDebt) || 0));
                setShowAddSupplier(false);
                setSName('');
                setSCompany('');
                setSPhone('');
                setSDebt('');
              }}
              className="space-y-3"
            >
              <div>
                <label htmlFor="add-sup-name" className="block text-xs text-slate-600 dark:text-slate-400 mb-1">
                  {copy.supplierNameLabel}
                </label>
                <input
                  id="add-sup-name"
                  type="text"
                  autoFocus
                  value={sName}
                  onChange={(e) => setSName(e.target.value)}
                  placeholder={copy.supplierNamePlaceholder}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-paper dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                />
              </div>
              <div>
                <label htmlFor="add-sup-company" className="block text-xs text-slate-600 dark:text-slate-400 mb-1">
                  {copy.companyLabel}
                </label>
                <input
                  id="add-sup-company"
                  type="text"
                  value={sCompany}
                  onChange={(e) => setSCompany(e.target.value)}
                  placeholder={copy.companyPlaceholder}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-paper dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                />
              </div>
              <div>
                <label htmlFor="add-sup-phone" className="block text-xs text-slate-600 dark:text-slate-400 mb-1">
                  {copy.phoneLabel}
                </label>
                <input
                  id="add-sup-phone"
                  type="tel"
                  dir="ltr"
                  value={sPhone}
                  onChange={(e) => setSPhone(e.target.value)}
                  placeholder={copy.phonePlaceholder}
                  className="w-full px-3 py-2 text-sm font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-paper dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                />
              </div>
              <div>
                <label htmlFor="add-sup-debt" className="block text-xs text-slate-600 dark:text-slate-400 mb-1">
                  {copy.openingDebtLabel} ({cur})
                </label>
                <input
                  id="add-sup-debt"
                  type="number"
                  dir="ltr"
                  step="0.01"
                  min={0}
                  value={sDebt}
                  onChange={(e) => setSDebt(e.target.value)}
                  placeholder="0"
                  className="w-full px-3 py-2 text-sm font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-paper dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddSupplier(false)}
                  className="px-4 py-2 rounded-lg text-xs border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200"
                >
                  {t.common.cancel}
                </button>
                <button type="submit" className="px-4 py-2 rounded-lg text-xs font-medium bg-blue-700 text-white hover:bg-blue-800">
                  {t.common.save}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {paymentModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-sm bg-paper dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
            <div>
              <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                {paymentModal.type === 'customer' ? copy.collectDebtTitle : copy.paySupplierTitle}{' '}
                {paymentModal.name}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                {copy.remainingBalance}:{' '}
                <span dir="ltr" className="font-mono font-semibold inline-block">
                  {cur}
                  {paymentModal.balance.toFixed(2)}
                </span>
              </p>
            </div>
            {modalError && (
              <div
                role="alert"
                className="p-2.5 rounded-lg bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-xs text-rose-700 dark:text-rose-300"
              >
                {modalError}
              </div>
            )}
            <div className="space-y-3">
              <div>
                <label htmlFor="debt-pay-amount" className="block text-xs text-slate-600 dark:text-slate-400 mb-1">
                  {copy.amountLabel} ({cur})
                </label>
                <input
                  id="debt-pay-amount"
                  type="number"
                  dir="ltr"
                  step="0.01"
                  min={0.01}
                  max={paymentModal.balance}
                  value={payAmount}
                  onChange={(e) => setPayAmount(e.target.value)}
                  className="w-full px-3 py-2 text-sm font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-paper dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                />
              </div>
              <div>
                <label htmlFor="debt-pay-method" className="block text-xs text-slate-600 dark:text-slate-400 mb-1">
                  {t.pos.paymentMethod}
                </label>
                <select
                  id="debt-pay-method"
                  value={payMethod}
                  onChange={(e) => setPayMethod(e.target.value as PaymentMethod)}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-paper dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                >
                  <option value="Cash">{copy.methods.Cash}</option>
                  <option value="Card">{copy.methods.Card}</option>
                  <option value="Mobile Wallet">{copy.methods['Mobile Wallet']}</option>
                </select>
              </div>
              <div>
                <label htmlFor="debt-pay-note" className="block text-xs text-slate-600 dark:text-slate-400 mb-1">
                  {copy.paymentNoteLabel}
                </label>
                <input
                  id="debt-pay-note"
                  type="text"
                  value={payNote}
                  onChange={(e) => setPayNote(e.target.value)}
                  placeholder={copy.paymentNotePlaceholder}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-paper dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setPaymentModal(null)}
                className="px-3.5 py-2 rounded-lg text-xs border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200"
              >
                {t.common.cancel}
              </button>
              <button
                type="button"
                onClick={() => {
                  const raw = Number(payAmount);
                  if (Number.isNaN(raw) || raw <= 0) {
                    setModalError(copy.invalidAmount);
                    return;
                  }
                  const val = Math.min(paymentModal.balance, raw);
                  onRecordDebtPayment(paymentModal.type, paymentModal.id, val, payMethod, payNote.trim());
                  setPaymentModal(null);
                }}
                className="px-3.5 py-2 rounded-lg text-xs font-medium bg-emerald-600 text-white hover:bg-emerald-700"
              >
                {t.common.save}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
