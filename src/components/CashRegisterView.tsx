import React, { useState } from 'react';
import { Banknote, Lock, Plus, Unlock } from 'lucide-react';
import type { CashShift, ERPState, ExpenseDepartment, LanguageCode } from '../types/erp';
import { TRANSLATIONS } from '../i18n/translations';
import { roundMoney } from '../utils/accounting';

const CASH_COPY: Record<
  LanguageCode,
  {
    activeShift: string;
    openedAt: string;
    expectedBalance: string;
    expectedHint: string;
    moveTypeLabel: string;
    deposit: string;
    withdrawal: string;
    amountPlaceholder: string;
    reasonPlaceholder: string;
    recordCash: string;
    closeShiftTitle: string;
    actualCashPlaceholder: string;
    closeNotesPlaceholder: string;
    closeShiftBtn: string;
    openShiftTitle: string;
    openingFloatLabel: string;
    openingFloatPlaceholder: string;
    openShiftBtn: string;
    recordExpenseTitle: string;
    departmentLabel: string;
    departments: Record<ExpenseDepartment, string>;
    departmentsShort: Record<ExpenseDepartment, string>;
    categoryPlaceholder: string;
    defaultCategory: string;
    expenseDescPlaceholder: string;
    addExpenseBtn: string;
    historyTitle: string;
    employee: string;
    openedCol: string;
    openingCol: string;
    expectedCol: string;
    actualCol: string;
    diffCol: string;
    statusOpen: string;
    statusClosed: string;
  }
> = {
  ckb: {
    activeShift: 'شێفتی چالاک',
    openedAt: 'کرایەوە لە',
    expectedBalance: 'باڵانسی پێشبینیکراو',
    expectedHint: 'کاشی سەرەتا + پارەی هاتوو − پارەی دەرچوو',
    moveTypeLabel: 'جۆری جووڵەی پارە',
    deposit: 'دانانی پارە (+)',
    withdrawal: 'دەرهێنانی پارە (-)',
    amountPlaceholder: 'بڕی پارە',
    reasonPlaceholder: 'هۆکار / تێبینی',
    recordCash: 'تۆمارکردن',
    closeShiftTitle: 'داخستن و ژماردنی سندوق',
    actualCashPlaceholder: 'پارەی ڕاستەقینە',
    closeNotesPlaceholder: 'تێبینی داخستن',
    closeShiftBtn: 'داخستنی سندوق',
    openShiftTitle: 'کردنەوەی سندوقی نوێ',
    openingFloatLabel: 'بڕی پارەی سەرەتایی ناو سندوق',
    openingFloatPlaceholder: '0',
    openShiftBtn: 'کردنەوەی سندوق',
    recordExpenseTitle: 'تۆمارکردنی خەرجی',
    departmentLabel: 'بەشی خەرجی',
    departments: {
      Shared: 'خەرجی گشتی',
      Repair: 'بەشی چاککردنەوە',
      Software: 'بەشی سۆفتوێر',
      Accessories: 'بەشی ئێکسسوارات',
    },
    departmentsShort: {
      Shared: 'گشتی',
      Repair: 'چاککردنەوە',
      Software: 'سۆفتوێر',
      Accessories: 'ئێکسسوارات',
    },
    categoryPlaceholder: 'جۆر (نموونە: کارەبا، کرێ)',
    defaultCategory: 'خەرجی گشتی',
    expenseDescPlaceholder: 'وردەکاری خەرجی...',
    addExpenseBtn: 'زیادکردنی خەرجی',
    historyTitle: 'مێژووی سندوقەکان',
    employee: 'کارمەند',
    openedCol: 'بەروار',
    openingCol: 'سەرەتا',
    expectedCol: 'پێشبینیکراو',
    actualCol: 'ڕاستەقینە',
    diffCol: 'جیاوازی',
    statusOpen: 'کراوەیە',
    statusClosed: 'داخراوە',
  },
  en: {
    activeShift: 'Active Shift',
    openedAt: 'Opened',
    expectedBalance: 'Expected Balance',
    expectedHint: 'Opening float + cash in − cash out',
    moveTypeLabel: 'Cash movement type',
    deposit: 'Cash Deposit (+)',
    withdrawal: 'Cash Withdrawal (-)',
    amountPlaceholder: 'Amount',
    reasonPlaceholder: 'Reason / Description',
    recordCash: 'Record Cash',
    closeShiftTitle: 'Close & Reconcile Shift',
    actualCashPlaceholder: 'Actual Cash',
    closeNotesPlaceholder: 'Closing notes',
    closeShiftBtn: 'Close Shift',
    openShiftTitle: 'Open New Register Shift',
    openingFloatLabel: 'Opening cash in drawer',
    openingFloatPlaceholder: '0',
    openShiftBtn: 'Open Shift',
    recordExpenseTitle: 'Record Operating Expense',
    departmentLabel: 'Expense department',
    departments: {
      Shared: 'Shared Business Expense',
      Repair: 'Repair Department',
      Software: 'Software Department',
      Accessories: 'Accessories Department',
    },
    departmentsShort: {
      Shared: 'Shared',
      Repair: 'Repair',
      Software: 'Software',
      Accessories: 'Accessories',
    },
    categoryPlaceholder: 'Category (e.g. Rent, Electricity)',
    defaultCategory: 'General',
    expenseDescPlaceholder: 'Expense description',
    addExpenseBtn: 'Add Expense',
    historyTitle: 'Shift History',
    employee: 'Employee',
    openedCol: 'Opened',
    openingCol: 'Opening',
    expectedCol: 'Expected',
    actualCol: 'Actual',
    diffCol: 'Diff',
    statusOpen: 'Open',
    statusClosed: 'Closed',
  },
  ar: {
    activeShift: 'الوردية النشطة',
    openedAt: 'فُتحت في',
    expectedBalance: 'الرصيد المتوقع',
    expectedHint: 'رصيد البداية + الوارد − الصادر',
    moveTypeLabel: 'نوع حركة النقد',
    deposit: 'إيداع نقدي (+)',
    withdrawal: 'سحب نقدي (-)',
    amountPlaceholder: 'المبلغ',
    reasonPlaceholder: 'السبب / الوصف',
    recordCash: 'تسجيل',
    closeShiftTitle: 'إغلاق وجرد الصندوق',
    actualCashPlaceholder: 'النقد الفعلي',
    closeNotesPlaceholder: 'ملاحظات الإغلاق',
    closeShiftBtn: 'إغلاق الصندوق',
    openShiftTitle: 'فتح وردية صندوق جديدة',
    openingFloatLabel: 'المبلغ الافتتاحي في الصندوق',
    openingFloatPlaceholder: '0',
    openShiftBtn: 'فتح الصندوق',
    recordExpenseTitle: 'تسجيل مصروف',
    departmentLabel: 'قسم المصروف',
    departments: {
      Shared: 'مصروف عام',
      Repair: 'قسم الصيانة',
      Software: 'قسم السوفتوير',
      Accessories: 'قسم الإكسسوارات',
    },
    departmentsShort: {
      Shared: 'عام',
      Repair: 'الصيانة',
      Software: 'السوفتوير',
      Accessories: 'الإكسسوارات',
    },
    categoryPlaceholder: 'الفئة (مثال: كهرباء، إيجار)',
    defaultCategory: 'عام',
    expenseDescPlaceholder: 'تفاصيل المصروف...',
    addExpenseBtn: 'إضافة مصروف',
    historyTitle: 'سجل الصندوق والورديات',
    employee: 'الموظف',
    openedCol: 'التاريخ',
    openingCol: 'البداية',
    expectedCol: 'المتوقع',
    actualCol: 'الفعلي',
    diffCol: 'الفرق',
    statusOpen: 'مفتوح',
    statusClosed: 'مغلق',
  },
};

interface CashRegisterViewProps {
  state: ERPState;
  onOpenShift: (branchId: string, openingBalance: number) => void;
  onCloseShift: (shiftId: string, actualBalance: number, notes: string) => void;
  onCashMovement: (
    shiftId: string,
    type: 'deposit' | 'withdrawal',
    amount: number,
    description: string,
  ) => void;
  onAddExpense: (payload: {
    branchId: string;
    department: ExpenseDepartment;
    category: string;
    description: string;
    amount: number;
  }) => void;
}

export function computeExpectedShiftBalance(shift: CashShift): number {
  return roundMoney(
    shift.movements.reduce((acc, mov) => {
      if (mov.type === 'withdrawal' || mov.type === 'supplier_out' || mov.type === 'expense_cash') {
        return acc - mov.amount;
      }
      if (mov.type === 'closing') return acc;
      return acc + mov.amount;
    }, 0),
  );
}

export const CashRegisterView: React.FC<CashRegisterViewProps> = ({
  state,
  onOpenShift,
  onCloseShift,
  onCashMovement,
  onAddExpense,
}) => {
  const lang = state.settings.language;
  const t = TRANSLATIONS[lang];
  const copy = CASH_COPY[lang];
  const cur = state.settings.currency;
  const openShift = state.shifts.find((s) => s.status === 'Open');

  const [openingAmount, setOpeningAmount] = useState('');
  const [actualClose, setActualClose] = useState('');
  const [closeNotes, setCloseNotes] = useState('');
  const [moveType, setMoveType] = useState<'deposit' | 'withdrawal'>('deposit');
  const [moveAmount, setMoveAmount] = useState('');
  const [moveDesc, setMoveDesc] = useState('');

  const [expDept, setExpDept] = useState<ExpenseDepartment>('Shared');
  const [expCategory, setExpCategory] = useState('');
  const [expDesc, setExpDesc] = useState('');
  const [expAmount, setExpAmount] = useState('');

  const activeBranch =
    state.activeBranchId === 'ALL' ? state.branches[0]?.id || 'branch-erbil' : state.activeBranchId;

  const expectedBalance = openShift ? computeExpectedShiftBalance(openShift) : 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <Banknote className="w-5 h-5 text-blue-700 dark:text-blue-400" />
          <h1 className="text-xl font-semibold text-slate-900 dark:text-slate-100">
            {t.nav.cash}
          </h1>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Active Shift Card */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
          {openShift ? (
            <>
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-200 dark:border-slate-800 pb-3">
                <div>
                  <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
                    <Unlock className="w-4 h-4 text-emerald-600" />
                    <span>
                      {copy.activeShift} · {openShift.employeeName}
                    </span>
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    {copy.openedAt}:{' '}
                    <span dir="ltr" className="font-mono inline-block">
                      {openShift.openedAt.slice(0, 16).replace('T', ' ')}
                    </span>
                  </p>
                </div>
                <div className="text-end">
                  <div className="text-xs text-slate-500 dark:text-slate-400">
                    {copy.expectedBalance}
                  </div>
                  <div
                    dir="ltr"
                    className="text-xl font-mono tabular-nums font-semibold text-emerald-600 dark:text-emerald-400 inline-block"
                  >
                    {cur}
                    {expectedBalance.toFixed(2)}
                  </div>
                  <div className="text-[11px] text-slate-400 dark:text-slate-500">
                    {copy.expectedHint}
                  </div>
                </div>
              </div>

              {/* Deposit / Withdrawal */}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const amt = Number(moveAmount);
                  if (amt > 0 && moveDesc.trim()) {
                    onCashMovement(openShift.id, moveType, amt, moveDesc.trim());
                    setMoveAmount('');
                    setMoveDesc('');
                  }
                }}
                className="grid grid-cols-1 sm:grid-cols-4 gap-2"
              >
                <select
                  aria-label={copy.moveTypeLabel}
                  value={moveType}
                  onChange={(e) => setMoveType(e.target.value as 'deposit' | 'withdrawal')}
                  className="px-2.5 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                >
                  <option value="deposit">{copy.deposit}</option>
                  <option value="withdrawal">{copy.withdrawal}</option>
                </select>
                <input
                  type="number"
                  dir={moveAmount ? 'ltr' : 'auto'}
                  step="0.01"
                  min={0.01}
                  required
                  value={moveAmount}
                  onChange={(e) => setMoveAmount(e.target.value)}
                  placeholder={`${copy.amountPlaceholder} (${cur})`}
                  aria-label={copy.amountPlaceholder}
                  className="px-2.5 py-2 text-xs tabular-nums rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                />
                <input
                  type="text"
                  required
                  value={moveDesc}
                  onChange={(e) => setMoveDesc(e.target.value)}
                  placeholder={copy.reasonPlaceholder}
                  aria-label={copy.reasonPlaceholder}
                  className="px-2.5 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                />
                <button
                  type="submit"
                  className="px-3 py-2 rounded-lg text-xs font-medium bg-blue-700 text-white hover:bg-blue-800 whitespace-nowrap"
                >
                  {copy.recordCash}
                </button>
              </form>

              {/* Close Shift */}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const actual = Number(actualClose);
                  if (actualClose.trim() !== '' && !Number.isNaN(actual)) {
                    onCloseShift(openShift.id, actual, closeNotes.trim());
                    setActualClose('');
                    setCloseNotes('');
                  }
                }}
                className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-2"
              >
                <div className="text-xs font-medium text-slate-600 dark:text-slate-300">
                  {copy.closeShiftTitle}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <input
                    type="number"
                    dir={actualClose ? 'ltr' : 'auto'}
                    step="0.01"
                    min={0}
                    required
                    value={actualClose}
                    onChange={(e) => setActualClose(e.target.value)}
                    placeholder={`${copy.actualCashPlaceholder} (${cur})`}
                    aria-label={copy.actualCashPlaceholder}
                    className="px-3 py-2 text-xs tabular-nums rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                  />
                  <input
                    type="text"
                    value={closeNotes}
                    onChange={(e) => setCloseNotes(e.target.value)}
                    placeholder={copy.closeNotesPlaceholder}
                    aria-label={copy.closeNotesPlaceholder}
                    className="px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                  />
                  <button
                    type="submit"
                    className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 whitespace-nowrap"
                  >
                    <Lock className="w-3.5 h-3.5" />
                    <span>{copy.closeShiftBtn}</span>
                  </button>
                </div>
              </form>
            </>
          ) : (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                onOpenShift(activeBranch, Math.max(0, Number(openingAmount) || 0));
                setOpeningAmount('');
              }}
              className="space-y-3"
            >
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                {copy.openShiftTitle}
              </h2>
              <div>
                <label
                  htmlFor="shift-opening-amount"
                  className="block text-xs text-slate-500 dark:text-slate-400 mb-1"
                >
                  {copy.openingFloatLabel} ({cur})
                </label>
                <div className="flex gap-2">
                  <input
                    id="shift-opening-amount"
                    type="number"
                    dir="ltr"
                    step="0.01"
                    min={0}
                    value={openingAmount}
                    onChange={(e) => setOpeningAmount(e.target.value)}
                    placeholder={copy.openingFloatPlaceholder}
                    className="flex-1 px-3 py-2 text-sm font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                  />
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-lg text-xs font-medium bg-blue-700 text-white hover:bg-blue-800 whitespace-nowrap"
                  >
                    {copy.openShiftBtn}
                  </button>
                </div>
              </div>
            </form>
          )}
        </div>

        {/* Record Business Expense */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            {copy.recordExpenseTitle}
          </h2>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const amt = Number(expAmount);
              if (amt > 0 && expDesc.trim()) {
                onAddExpense({
                  branchId: activeBranch,
                  department: expDept,
                  category: expCategory.trim() || copy.defaultCategory,
                  description: expDesc.trim(),
                  amount: amt,
                });
                setExpDesc('');
                setExpAmount('');
              }
            }}
            className="space-y-3"
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <select
                aria-label={copy.departmentLabel}
                value={expDept}
                onChange={(e) => setExpDept(e.target.value as ExpenseDepartment)}
                className="px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
              >
                <option value="Shared">{copy.departments.Shared}</option>
                <option value="Repair">{copy.departments.Repair}</option>
                <option value="Software">{copy.departments.Software}</option>
                <option value="Accessories">{copy.departments.Accessories}</option>
              </select>
              <input
                type="text"
                value={expCategory}
                onChange={(e) => setExpCategory(e.target.value)}
                placeholder={copy.categoryPlaceholder}
                aria-label={copy.categoryPlaceholder}
                className="px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <input
                type="text"
                required
                value={expDesc}
                onChange={(e) => setExpDesc(e.target.value)}
                placeholder={copy.expenseDescPlaceholder}
                aria-label={copy.expenseDescPlaceholder}
                className="sm:col-span-2 px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
              />
              <input
                type="number"
                dir={expAmount ? 'ltr' : 'auto'}
                step="0.01"
                min={0.01}
                required
                value={expAmount}
                onChange={(e) => setExpAmount(e.target.value)}
                placeholder={`${copy.amountPlaceholder} (${cur})`}
                aria-label={copy.amountPlaceholder}
                className="px-3 py-2 text-xs tabular-nums rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
              />
            </div>
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-medium bg-blue-700 text-white hover:bg-blue-800"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{copy.addExpenseBtn}</span>
            </button>
          </form>

          <div className="pt-2 border-t border-slate-200 dark:border-slate-800 space-y-2 max-h-40 overflow-y-auto text-xs">
            {state.expenses.length === 0 ? (
              <div className="py-4 text-center text-slate-500">{t.common.noData}</div>
            ) : (
              state.expenses.slice(0, 8).map((ex) => (
                <div key={ex.id} className="flex justify-between gap-3">
                  <span className="text-slate-700 dark:text-slate-300 truncate">
                    {copy.departmentsShort[ex.department] || ex.department} · {ex.description}
                  </span>
                  <span
                    dir="ltr"
                    className="font-mono tabular-nums font-semibold text-rose-600 dark:text-rose-400 shrink-0 inline-block"
                  >
                    -{cur}
                    {ex.amount.toFixed(2)}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Shift Reports & Movements */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            {copy.historyTitle}
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
                <th className="text-start py-3 px-4 font-medium">{copy.employee}</th>
                <th className="text-start py-3 px-4 font-medium">{copy.openedCol}</th>
                <th className="text-end py-3 px-4 font-medium">{copy.openingCol}</th>
                <th className="text-end py-3 px-4 font-medium">{copy.expectedCol}</th>
                <th className="text-end py-3 px-4 font-medium">{copy.actualCol}</th>
                <th className="text-end py-3 px-4 font-medium">{copy.diffCol}</th>
                <th className="text-start py-3 px-4 font-medium">{t.common.status}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {state.shifts.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-sm text-slate-500">
                    {t.common.noData}
                  </td>
                </tr>
              ) : (
                state.shifts.map((sh) => {
                  const exp = computeExpectedShiftBalance(sh);
                  return (
                    <tr key={sh.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                      <td className="py-3 px-4 font-medium text-slate-900 dark:text-slate-100">
                        {sh.employeeName}
                      </td>
                      <td className="py-3 px-4 font-mono text-xs text-slate-600 dark:text-slate-300">
                        <span dir="ltr" className="inline-block">
                          {sh.openedAt.slice(0, 10)}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-end font-mono tabular-nums">
                        <span dir="ltr" className="inline-block">
                          {cur}
                          {sh.openingBalance.toFixed(2)}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-end font-mono tabular-nums">
                        <span dir="ltr" className="inline-block">
                          {cur}
                          {exp.toFixed(2)}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-end font-mono tabular-nums">
                        <span dir="ltr" className="inline-block">
                          {sh.actualBalance !== undefined ? `${cur}${sh.actualBalance.toFixed(2)}` : '—'}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-end font-mono tabular-nums">
                        <span
                          dir="ltr"
                          className={`inline-block ${
                            sh.difference !== undefined && sh.difference < 0
                              ? 'text-rose-600 dark:text-rose-400 font-semibold'
                              : sh.difference !== undefined && sh.difference > 0
                                ? 'text-emerald-600 dark:text-emerald-400 font-semibold'
                                : ''
                          }`}
                        >
                          {sh.difference !== undefined ? `${sh.difference < 0 ? '-' : ''}${cur}${Math.abs(sh.difference).toFixed(2)}` : '—'}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-xs font-medium">
                        <span
                          className={
                            sh.status === 'Open'
                              ? 'text-emerald-600 dark:text-emerald-400'
                              : 'text-slate-500 dark:text-slate-400'
                          }
                        >
                          {sh.status === 'Open' ? copy.statusOpen : copy.statusClosed}
                        </span>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
