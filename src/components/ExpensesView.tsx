import React, { useMemo, useState } from 'react';
import { Plus, Receipt, Search, Trash2 } from 'lucide-react';
import type { ERPState, ExpenseDepartment, LanguageCode } from '../types/erp';
import {
  computeExpenseSummary,
  formatSignedCurrency,
  roundMoney,
  type RepairProfitPeriod,
} from '../utils/accounting';

interface ExpensesCopy {
  pageTitle: string;
  summaryTitle: string;
  summarySubtitle: string;
  periodToday: string;
  periodMonth: string;
  periodAll: string;
  totalExpenses: string;
  entriesUnit: string;
  sharedTotal: string;
  sharedHint: string;
  repairDept: string;
  repairHint: string;
  otherDepts: string;
  noExpensesYet: string;
  noMatchingExpenses: string;
  addFormTitle: string;
  departmentLabel: string;
  branchLabel: string;
  categoryLabel: string;
  categoryPlaceholder: string;
  defaultCategory: string;
  quickCategories: string[];
  descriptionLabel: string;
  descriptionPlaceholder: string;
  amountLabel: string;
  amountPlaceholder: string;
  dateLabel: string;
  addButton: string;
  validationError: string;
  searchPlaceholder: string;
  allFilter: string;
  departments: Record<ExpenseDepartment, string>;
  departmentsShort: Record<ExpenseDepartment, string>;
  dateCol: string;
  deptCol: string;
  categoryCol: string;
  descCol: string;
  branchCol: string;
  amountCol: string;
  actionCol: string;
  filteredTotal: string;
  deleteLabel: string;
  confirmYes: string;
  confirmNo: string;
}

const EXPENSES_COPY: Record<LanguageCode, ExpensesCopy> = {
  ckb: {
    pageTitle: 'خەرجییەکان',
    summaryTitle: 'پوختەی خەرجییەکان',
    summarySubtitle: 'خەرجییە تۆمارکراوەکان ڕاستەوخۆ لە قازانجی سافی بەشەکان و قازانجی گشتی دەردەکرێن',
    periodToday: 'ئەمڕۆ',
    periodMonth: 'ئەم مانگە',
    periodAll: 'هەمووی',
    totalExpenses: 'کۆی خەرجی',
    entriesUnit: 'تۆمار',
    sharedTotal: 'خەرجی گشتی',
    sharedHint: 'کرێ، کارەبا، موچە...',
    repairDept: 'بەشی چاککردنەوە',
    repairHint: 'لە قازانجی چاککردنەوە دەردەکرێت',
    otherDepts: 'سۆفتوێر و ئێکسسوارات',
    noExpensesYet: 'هێشتا هیچ خەرجییەک تۆمار نەکراوە. لە فۆرمەکەی خوارەوە یەکەم خەرجی زیاد بکە.',
    noMatchingExpenses: 'هیچ خەرجییەک بەپێی ئەم فلتەرە نەدۆزرایەوە.',
    addFormTitle: 'تۆمارکردنی خەرجی نوێ',
    departmentLabel: 'بەش',
    branchLabel: 'لق',
    categoryLabel: 'جۆری خەرجی',
    categoryPlaceholder: 'نموونە: کارەبا، کرێ، ئینتەرنێت',
    defaultCategory: 'خەرجی گشتی',
    quickCategories: ['کرێ', 'کارەبا', 'ئینتەرنێت', 'موچە', 'کەلوپەل', 'خواردن و چای'],
    descriptionLabel: 'وردەکاری',
    descriptionPlaceholder: 'تێبینی یان هۆکاری خەرجی بنووسە...',
    amountLabel: 'بڕی پارە',
    amountPlaceholder: '0.00',
    dateLabel: 'بەروار',
    addButton: 'زیادکردنی خەرجی',
    validationError: 'تکایە وردەکاری و بڕی پارەیەکی دروست (زیاتر لە سفر) بنووسە.',
    searchPlaceholder: 'گەڕان بەدوای جۆر یان وردەکاری خەرجی...',
    allFilter: 'هەمووی',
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
    dateCol: 'بەروار',
    deptCol: 'بەش',
    categoryCol: 'جۆر',
    descCol: 'وردەکاری',
    branchCol: 'لق',
    amountCol: 'بڕ',
    actionCol: 'کردار',
    filteredTotal: 'کۆی گشتی',
    deleteLabel: 'سڕینەوەی خەرجی',
    confirmYes: 'سڕینەوە',
    confirmNo: 'نەخێر',
  },
  en: {
    pageTitle: 'Expenses',
    summaryTitle: 'Expense Summary',
    summarySubtitle: 'Recorded expenses are deducted directly from department and overall net profit',
    periodToday: 'Today',
    periodMonth: 'This Month',
    periodAll: 'All Time',
    totalExpenses: 'Total Expenses',
    entriesUnit: 'entries',
    sharedTotal: 'Shared Expenses',
    sharedHint: 'Rent, electricity, salaries...',
    repairDept: 'Repair Dept.',
    repairHint: 'Deducted from repair profit',
    otherDepts: 'Software & Accessories',
    noExpensesYet: 'No expenses recorded yet. Use the form below to log your first expense.',
    noMatchingExpenses: 'No expenses match the current filter.',
    addFormTitle: 'Record New Expense',
    departmentLabel: 'Department',
    branchLabel: 'Branch',
    categoryLabel: 'Category',
    categoryPlaceholder: 'e.g. Electricity, Rent, Internet',
    defaultCategory: 'General',
    quickCategories: ['Rent', 'Electricity', 'Internet', 'Salary', 'Supplies', 'Transport'],
    descriptionLabel: 'Description',
    descriptionPlaceholder: 'Enter note or expense reason...',
    amountLabel: 'Amount',
    amountPlaceholder: '0.00',
    dateLabel: 'Date',
    addButton: 'Add Expense',
    validationError: 'Please enter a description and a valid amount greater than zero.',
    searchPlaceholder: 'Search by category or description...',
    allFilter: 'All',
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
    dateCol: 'Date',
    deptCol: 'Department',
    categoryCol: 'Category',
    descCol: 'Description',
    branchCol: 'Branch',
    amountCol: 'Amount',
    actionCol: 'Action',
    filteredTotal: 'Total',
    deleteLabel: 'Delete expense',
    confirmYes: 'Delete',
    confirmNo: 'Cancel',
  },
  ar: {
    pageTitle: 'المصروفات',
    summaryTitle: 'ملخص المصروفات',
    summarySubtitle: 'تُخصم المصروفات المسجلة مباشرة من صافي أرباح الأقسام والربح العام',
    periodToday: 'اليوم',
    periodMonth: 'هذا الشهر',
    periodAll: 'الكل',
    totalExpenses: 'إجمالي المصروفات',
    entriesUnit: 'عملية',
    sharedTotal: 'مصروفات عامة',
    sharedHint: 'إيجار، كهرباء، رواتب...',
    repairDept: 'قسم الصيانة',
    repairHint: 'يُخصم من أرباح الصيانة',
    otherDepts: 'السوفتوير والإكسسوارات',
    noExpensesYet: 'لم يتم تسجيل أي مصروف بعد. أضف أول مصروف من النموذج أدناه.',
    noMatchingExpenses: 'لا توجد مصروفات مطابقة لهذا الفلتر.',
    addFormTitle: 'تسجيل مصروف جديد',
    departmentLabel: 'القسم',
    branchLabel: 'الفرع',
    categoryLabel: 'الفئة',
    categoryPlaceholder: 'مثال: كهرباء، إيجار، إنترنت',
    defaultCategory: 'عام',
    quickCategories: ['إيجار', 'كهرباء', 'إنترنت', 'رواتب', 'مستلزمات', 'نقل'],
    descriptionLabel: 'التفاصيل',
    descriptionPlaceholder: 'اكتب وصف أو سبب المصروف...',
    amountLabel: 'المبلغ',
    amountPlaceholder: '0.00',
    dateLabel: 'التاريخ',
    addButton: 'إضافة مصروف',
    validationError: 'يرجى إدخال التفاصيل ومبلغ صحيح أكبر من الصفر.',
    searchPlaceholder: 'بحث بالفئة أو التفاصيل...',
    allFilter: 'الكل',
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
    dateCol: 'التاريخ',
    deptCol: 'القسم',
    categoryCol: 'الفئة',
    descCol: 'التفاصيل',
    branchCol: 'الفرع',
    amountCol: 'المبلغ',
    actionCol: 'إجراء',
    filteredTotal: 'الإجمالي',
    deleteLabel: 'حذف المصروف',
    confirmYes: 'حذف',
    confirmNo: 'إلغاء',
  },
};

const DEPARTMENTS: ExpenseDepartment[] = ['Shared', 'Repair', 'Software', 'Accessories'];

interface ExpensesViewProps {
  state: ERPState;
  onAddExpense: (payload: {
    branchId: string;
    department: ExpenseDepartment;
    category: string;
    description: string;
    amount: number;
    date: string;
  }) => void;
  onDeleteExpense?: (expenseId: string) => void;
}

export const ExpensesView: React.FC<ExpensesViewProps> = ({
  state,
  onAddExpense,
  onDeleteExpense,
}) => {
  const lang = state.settings.language;
  const copy = EXPENSES_COPY[lang];
  const cur = state.settings.currency;
  const todayStr = new Date().toISOString().slice(0, 10);

  const defaultBranchId =
    state.activeBranchId === 'ALL'
      ? state.branches[0]?.id || 'branch-erbil'
      : state.activeBranchId;
  const showBranchPicker = state.branches.length > 1 && state.activeBranchId === 'ALL';

  const [period, setPeriod] = useState<RepairProfitPeriod>('all');
  const [deptFilter, setDeptFilter] = useState<'ALL' | ExpenseDepartment>('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  const [expDept, setExpDept] = useState<ExpenseDepartment>('Shared');
  const [expBranchId, setExpBranchId] = useState<string>(defaultBranchId);
  const [expCategory, setExpCategory] = useState('');
  const [expDesc, setExpDesc] = useState('');
  const [expAmount, setExpAmount] = useState('');
  const [expDate, setExpDate] = useState(todayStr);
  const [formError, setFormError] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const effectiveBranchId =
    state.activeBranchId !== 'ALL'
      ? state.activeBranchId
      : state.branches.some((b) => b.id === expBranchId)
        ? expBranchId
        : defaultBranchId;

  const branchNameById = useMemo(() => {
    const map = new Map<string, string>();
    for (const b of state.branches) {
      map.set(b.id, b.name);
    }
    return map;
  }, [state.branches]);

  const branchExpenses = useMemo(
    () =>
      state.activeBranchId === 'ALL'
        ? state.expenses
        : state.expenses.filter((ex) => ex.branchId === state.activeBranchId),
    [state.expenses, state.activeBranchId],
  );

  const nowIso = new Date().toISOString();

  const periodExpenses = useMemo(() => {
    const todayPrefix = nowIso.slice(0, 10);
    const monthPrefix = nowIso.slice(0, 7);
    return branchExpenses.filter((ex) => {
      const refDate = ex.date || ex.createdAt || '';
      if (period === 'today') return refDate.slice(0, 10) === todayPrefix;
      if (period === 'month') return refDate.slice(0, 7) === monthPrefix;
      return true;
    });
  }, [branchExpenses, period, nowIso]);

  const summary = useMemo(
    () => computeExpenseSummary(branchExpenses, period, nowIso),
    [branchExpenses, period, nowIso],
  );

  const filteredExpenses = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return periodExpenses.filter((ex) => {
      if (deptFilter !== 'ALL' && ex.department !== deptFilter) return false;
      if (!q) return true;
      return (
        ex.description.toLowerCase().includes(q) ||
        ex.category.toLowerCase().includes(q) ||
        (ex.employeeName || '').toLowerCase().includes(q) ||
        (copy.departmentsShort[ex.department] || '').toLowerCase().includes(q)
      );
    });
  }, [periodExpenses, deptFilter, searchQuery, copy.departmentsShort]);

  const filteredTotal = useMemo(
    () => roundMoney(filteredExpenses.reduce((sum, ex) => sum + ex.amount, 0)),
    [filteredExpenses],
  );

  const segments = useMemo(() => {
    if (summary.total <= 0) return [];
    const defs: {
      key: ExpenseDepartment;
      amount: number;
      fillClass: string;
      swatchClass: string;
    }[] = [
      {
        key: 'Shared',
        amount: summary.shared,
        fillClass: 'fill-slate-500 dark:fill-slate-400',
        swatchClass: 'bg-slate-500 dark:bg-slate-400',
      },
      {
        key: 'Repair',
        amount: summary.repair,
        fillClass: 'fill-amber-500 dark:fill-amber-400',
        swatchClass: 'bg-amber-500 dark:bg-amber-400',
      },
      {
        key: 'Software',
        amount: summary.software,
        fillClass: 'fill-blue-600 dark:fill-blue-400',
        swatchClass: 'bg-blue-600 dark:bg-blue-400',
      },
      {
        key: 'Accessories',
        amount: summary.accessories,
        fillClass: 'fill-emerald-600 dark:fill-emerald-400',
        swatchClass: 'bg-emerald-600 dark:bg-emerald-400',
      },
    ];
    return defs
      .filter((d) => d.amount > 0)
      .map((d) => ({
        ...d,
        width: (d.amount / summary.total) * 100,
        label: copy.departmentsShort[d.key],
      }));
  }, [summary, copy.departmentsShort]);

  let runningX = 0;

  const periodOptions: { id: RepairProfitPeriod; label: string }[] = [
    { id: 'today', label: copy.periodToday },
    { id: 'month', label: copy.periodMonth },
    { id: 'all', label: copy.periodAll },
  ];

  const otherDeptsTotal = roundMoney(summary.software + summary.accessories);
  const colCount = 4 + (showBranchPicker ? 1 : 0) + 1 + (onDeleteExpense ? 1 : 0);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const amt = Number(expAmount);
    const cleanDesc = expDesc.trim();
    if (!cleanDesc || Number.isNaN(amt) || amt <= 0) {
      setFormError(copy.validationError);
      return;
    }
    setFormError('');
    onAddExpense({
      branchId: effectiveBranchId,
      department: expDept,
      category: expCategory.trim() || copy.defaultCategory,
      description: cleanDesc,
      amount: roundMoney(amt),
      date: expDate || todayStr,
    });
    setExpDesc('');
    setExpAmount('');
    setExpCategory('');
  };

  return (
    <div className="space-y-5">
      {/* Page Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <Receipt className="w-5 h-5 text-blue-700 dark:text-blue-400" />
          <h1 className="text-xl font-semibold text-slate-900 dark:text-slate-100">
            {copy.pageTitle}
          </h1>
        </div>
      </div>

      {/* Expense Summary Panel */}
      <section
        aria-label={copy.summaryTitle}
        data-testid="expenses-summary"
        className="bg-paper dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden"
      >
        <div className="px-5 py-3.5 border-b border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              {copy.summaryTitle}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              {copy.summarySubtitle}
            </p>
          </div>
          <div
            role="group"
            aria-label={copy.summaryTitle}
            className="inline-flex items-center gap-1 bg-slate-100 dark:bg-slate-800 p-1 rounded-lg shrink-0"
          >
            {periodOptions.map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setPeriod(opt.id)}
                aria-pressed={period === opt.id}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  period === opt.id
                    ? 'bg-paper dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-px bg-slate-100 dark:bg-slate-800">
          <div className="bg-paper dark:bg-slate-900 px-4 sm:px-5 py-3.5 sm:py-4 min-w-0">
            <div className="text-xs font-medium text-rose-600 dark:text-rose-400">
              {copy.totalExpenses}
            </div>
            <div
              data-testid="expenses-summary-total"
              className="mt-1.5 text-xl sm:text-2xl font-semibold text-rose-600 dark:text-rose-400"
            >
              <span dir="ltr" className="font-mono tabular-nums inline-block">
                {formatSignedCurrency(summary.total, cur)}
              </span>
            </div>
            <div className="mt-1 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
              {summary.count} {copy.entriesUnit}
            </div>
          </div>

          <div className="bg-paper dark:bg-slate-900 px-4 sm:px-5 py-3.5 sm:py-4 min-w-0">
            <div className="text-xs text-slate-500 dark:text-slate-400">{copy.sharedTotal}</div>
            <div className="mt-1.5 text-xl sm:text-2xl font-semibold text-slate-900 dark:text-slate-100">
              <span dir="ltr" className="font-mono tabular-nums inline-block">
                {formatSignedCurrency(summary.shared, cur)}
              </span>
            </div>
            <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              {copy.sharedHint}
            </div>
          </div>

          <div className="bg-paper dark:bg-slate-900 px-4 sm:px-5 py-3.5 sm:py-4 min-w-0">
            <div className="text-xs text-slate-500 dark:text-slate-400">{copy.repairDept}</div>
            <div className="mt-1.5 text-xl sm:text-2xl font-semibold text-slate-900 dark:text-slate-100">
              <span dir="ltr" className="font-mono tabular-nums inline-block">
                {formatSignedCurrency(summary.repair, cur)}
              </span>
            </div>
            <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              {copy.repairHint}
            </div>
          </div>

          <div className="bg-paper dark:bg-slate-900 px-4 sm:px-5 py-3.5 sm:py-4 min-w-0">
            <div className="text-xs text-slate-500 dark:text-slate-400">{copy.otherDepts}</div>
            <div className="mt-1.5 text-xl sm:text-2xl font-semibold text-slate-900 dark:text-slate-100">
              <span dir="ltr" className="font-mono tabular-nums inline-block">
                {formatSignedCurrency(otherDeptsTotal, cur)}
              </span>
            </div>
            <div className="mt-1 text-xs text-slate-500 dark:text-slate-400 flex flex-wrap items-center gap-x-2.5 gap-y-0.5 leading-snug">
              <span className="inline-flex items-center gap-1 whitespace-nowrap">
                <span>{copy.departmentsShort.Software}</span>
                <span dir="ltr" className="font-mono tabular-nums inline-block">
                  {formatSignedCurrency(summary.software, cur)}
                </span>
              </span>
              <span className="inline-flex items-center gap-1 whitespace-nowrap">
                <span>{copy.departmentsShort.Accessories}</span>
                <span dir="ltr" className="font-mono tabular-nums inline-block">
                  {formatSignedCurrency(summary.accessories, cur)}
                </span>
              </span>
            </div>
          </div>
        </div>

        <div className="px-5 py-3 border-t border-slate-100 dark:border-slate-800 space-y-2">
          {segments.length > 0 ? (
            <>
              <svg
                viewBox="0 0 100 3"
                preserveAspectRatio="none"
                className="w-full h-2 rounded-full overflow-hidden bg-slate-100 dark:bg-slate-800 block rtl:scale-x-[-1]"
                aria-hidden="true"
              >
                {segments.map((seg) => {
                  const x = runningX;
                  runningX += seg.width;
                  return (
                    <rect
                      key={seg.key}
                      x={x}
                      y={0}
                      width={seg.width}
                      height={3}
                      className={seg.fillClass}
                    />
                  );
                })}
              </svg>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600 dark:text-slate-400">
                {segments.map((seg) => (
                  <span key={seg.key} className="inline-flex items-center gap-1.5 whitespace-nowrap">
                    <span className={`w-2 h-2 rounded-xs shrink-0 ${seg.swatchClass}`} aria-hidden="true" />
                    <span>{seg.label}:</span>
                    <span dir="ltr" className="font-mono tabular-nums text-slate-800 dark:text-slate-200 inline-block">
                      {formatSignedCurrency(seg.amount, cur)}
                    </span>
                  </span>
                ))}
              </div>
            </>
          ) : (
            <p className="text-xs text-slate-500 dark:text-slate-400">{copy.noExpensesYet}</p>
          )}
        </div>
      </section>

      {/* Add New Expense Form */}
      <section
        aria-label={copy.addFormTitle}
        className="bg-paper dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5"
      >
        <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100 mb-3.5">
          {copy.addFormTitle}
        </h2>
        <form onSubmit={handleSubmit} noValidate data-testid="add-expense-form" className="space-y-3.5">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div>
              <label htmlFor="expense-department" className="block text-xs text-slate-600 dark:text-slate-400 mb-1">
                {copy.departmentLabel}
              </label>
              <select
                id="expense-department"
                value={expDept}
                onChange={(e) => setExpDept(e.target.value as ExpenseDepartment)}
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-paper dark:bg-slate-950 text-slate-900 dark:text-slate-100 dark:[color-scheme:dark]"
              >
                {DEPARTMENTS.map((dept) => (
                  <option key={dept} value={dept}>
                    {copy.departments[dept]}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="expense-category" className="block text-xs text-slate-600 dark:text-slate-400 mb-1">
                {copy.categoryLabel}
              </label>
              <input
                id="expense-category"
                type="text"
                value={expCategory}
                onChange={(e) => setExpCategory(e.target.value)}
                placeholder={copy.categoryPlaceholder}
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-paper dark:bg-slate-950 text-slate-900 dark:text-slate-100"
              />
            </div>

            <div>
              <label htmlFor="expense-amount" className="block text-xs text-slate-600 dark:text-slate-400 mb-1">
                {copy.amountLabel} ({cur})
              </label>
              <input
                id="expense-amount"
                type="number"
                dir="ltr"
                step="0.01"
                min={0.01}
                required
                value={expAmount}
                onChange={(e) => {
                  setExpAmount(e.target.value);
                  if (formError) setFormError('');
                }}
                placeholder={copy.amountPlaceholder}
                className="w-full px-3 py-2 text-xs font-mono tabular-nums rounded-lg border border-slate-200 dark:border-slate-700 bg-paper dark:bg-slate-950 text-slate-900 dark:text-slate-100"
              />
            </div>

            <div>
              <label htmlFor="expense-date" className="block text-xs text-slate-600 dark:text-slate-400 mb-1">
                {copy.dateLabel}
              </label>
              <input
                id="expense-date"
                type="date"
                dir="ltr"
                value={expDate}
                onChange={(e) => setExpDate(e.target.value)}
                className="w-full px-3 py-2 text-xs font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-paper dark:bg-slate-950 text-slate-900 dark:text-slate-100 dark:[color-scheme:dark]"
              />
            </div>
          </div>

          {/* Quick category selection buttons */}
          <div className="flex flex-wrap items-center gap-1.5">
            {copy.quickCategories.map((cat) => {
              const active = expCategory.trim() === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setExpCategory(active ? '' : cat)}
                  aria-pressed={active}
                  className={`px-2.5 py-1 text-xs rounded-md border transition-colors whitespace-nowrap ${
                    active
                      ? 'border-blue-700 dark:border-blue-500 bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300 font-medium'
                      : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>

          <div className="flex flex-col sm:flex-row sm:items-end gap-3">
            {showBranchPicker && (
              <div className="sm:w-48 shrink-0">
                <label htmlFor="expense-branch" className="block text-xs text-slate-600 dark:text-slate-400 mb-1">
                  {copy.branchLabel}
                </label>
                <select
                  id="expense-branch"
                  value={effectiveBranchId}
                  onChange={(e) => setExpBranchId(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-paper dark:bg-slate-950 text-slate-900 dark:text-slate-100 dark:[color-scheme:dark]"
                >
                  {state.branches.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.name}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className="flex-1 min-w-0">
              <label htmlFor="expense-description" className="block text-xs text-slate-600 dark:text-slate-400 mb-1">
                {copy.descriptionLabel}
              </label>
              <input
                id="expense-description"
                type="text"
                required
                value={expDesc}
                onChange={(e) => {
                  setExpDesc(e.target.value);
                  if (formError) setFormError('');
                }}
                placeholder={copy.descriptionPlaceholder}
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-paper dark:bg-slate-950 text-slate-900 dark:text-slate-100"
              />
            </div>

            <button
              type="submit"
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg text-xs font-medium bg-blue-700 text-white hover:bg-blue-800 transition-colors whitespace-nowrap shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{copy.addButton}</span>
            </button>
          </div>

          {formError && (
            <p role="alert" className="text-xs text-rose-600 dark:text-rose-400">
              {formError}
            </p>
          )}
        </form>
      </section>

      {/* Search, Department Filter & Expenses Table */}
      <section className="space-y-4">
        <div className="bg-paper dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-3 flex flex-col lg:flex-row lg:items-center gap-3">
          <div className="relative flex-1 min-w-0">
            <Search className="w-4 h-4 text-slate-400 absolute start-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={copy.searchPlaceholder}
              aria-label={copy.searchPlaceholder}
              className="w-full ps-9 pe-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
            />
          </div>

          <div className="flex items-center gap-1 flex-wrap bg-slate-100 dark:bg-slate-800 p-1 rounded-lg">
            <button
              type="button"
              onClick={() => setDeptFilter('ALL')}
              aria-pressed={deptFilter === 'ALL'}
              className={`px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap transition-colors ${
                deptFilter === 'ALL'
                  ? 'bg-paper dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              {copy.allFilter} ({periodExpenses.length})
            </button>
            {DEPARTMENTS.map((dept) => (
              <button
                key={dept}
                type="button"
                onClick={() => setDeptFilter(dept)}
                aria-pressed={deptFilter === dept}
                className={`px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap transition-colors ${
                  deptFilter === dept
                    ? 'bg-paper dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                {copy.departmentsShort[dept]}
              </button>
            ))}
          </div>
        </div>

        <div className="bg-paper dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
                  <th className="text-start py-3 px-4 font-medium whitespace-nowrap">{copy.dateCol}</th>
                  <th className="text-start py-3 px-4 font-medium whitespace-nowrap">{copy.deptCol}</th>
                  <th className="text-start py-3 px-4 font-medium whitespace-nowrap">{copy.categoryCol}</th>
                  <th className="text-start py-3 px-4 font-medium">{copy.descCol}</th>
                  {showBranchPicker && (
                    <th className="text-start py-3 px-4 font-medium whitespace-nowrap">{copy.branchCol}</th>
                  )}
                  <th className="text-end py-3 px-4 font-medium whitespace-nowrap">{copy.amountCol}</th>
                  {onDeleteExpense && (
                    <th className="text-end py-3 px-4 font-medium whitespace-nowrap">{copy.actionCol}</th>
                  )}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {filteredExpenses.length === 0 ? (
                  <tr>
                    <td colSpan={colCount} className="py-10 text-center text-sm text-slate-500 dark:text-slate-400">
                      {branchExpenses.length === 0 ? copy.noExpensesYet : copy.noMatchingExpenses}
                    </td>
                  </tr>
                ) : (
                  filteredExpenses.map((ex) => {
                    const isConfirming = confirmDeleteId === ex.id;
                    return (
                      <tr key={ex.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                        <td className="py-3 px-4 font-mono tabular-nums text-xs text-slate-600 dark:text-slate-300 whitespace-nowrap">
                          <span dir="ltr" className="inline-block">
                            {(ex.date || ex.createdAt || '').slice(0, 10)}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-xs text-slate-700 dark:text-slate-300 whitespace-nowrap">
                          {copy.departmentsShort[ex.department] || ex.department}
                        </td>
                        <td className="py-3 px-4 text-xs font-medium text-slate-900 dark:text-slate-100 whitespace-nowrap">
                          {ex.category || copy.defaultCategory}
                        </td>
                        <td className="py-3 px-4 text-xs text-slate-700 dark:text-slate-300 max-w-[320px]">
                          <div className="truncate" title={ex.description}>
                            {ex.description}
                          </div>
                        </td>
                        {showBranchPicker && (
                          <td className="py-3 px-4 text-xs text-slate-600 dark:text-slate-400 whitespace-nowrap">
                            {branchNameById.get(ex.branchId) || ex.branchId}
                          </td>
                        )}
                        <td className="py-3 px-4 text-end whitespace-nowrap">
                          <span
                            dir="ltr"
                            className="font-mono tabular-nums font-semibold text-rose-600 dark:text-rose-400 inline-block"
                          >
                            {formatSignedCurrency(-ex.amount, cur)}
                          </span>
                        </td>
                        {onDeleteExpense && (
                          <td className="py-3 px-4 text-end whitespace-nowrap">
                            {isConfirming ? (
                              <div className="inline-flex items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => {
                                    onDeleteExpense(ex.id);
                                    setConfirmDeleteId(null);
                                  }}
                                  className="px-2.5 py-1 rounded-md text-xs font-medium bg-rose-600 text-white hover:bg-rose-700"
                                >
                                  {copy.confirmYes}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteId(null)}
                                  className="px-2.5 py-1 rounded-md text-xs font-medium border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
                                >
                                  {copy.confirmNo}
                                </button>
                              </div>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(ex.id)}
                                aria-label={`${copy.deleteLabel} ${ex.description}`}
                                className="inline-flex items-center justify-center p-1.5 rounded-lg text-slate-500 dark:text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </td>
                        )}
                      </tr>
                    );
                  })
                )}
              </tbody>
              {filteredExpenses.length > 0 && (
                <tfoot>
                  <tr className="border-t border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 text-xs font-semibold">
                    <td colSpan={showBranchPicker ? 5 : 4} className="py-3 px-4 text-slate-600 dark:text-slate-300">
                      {copy.filteredTotal} ({filteredExpenses.length})
                    </td>
                    <td className="py-3 px-4 text-end text-rose-600 dark:text-rose-400 whitespace-nowrap">
                      <span dir="ltr" className="font-mono tabular-nums inline-block">
                        {formatSignedCurrency(-filteredTotal, cur)}
                      </span>
                    </td>
                    {onDeleteExpense && <td className="py-3 px-4" />}
                  </tr>
                </tfoot>
              )}
            </table>
          </div>
        </div>
      </section>
    </div>
  );
};
