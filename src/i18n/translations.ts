import type { LanguageCode } from '../types/erp';

export function isRTL(lang: LanguageCode): boolean {
  return lang === 'ckb' || lang === 'ar';
}

export const TRANSLATIONS: Record<
  LanguageCode,
  {
    appName: string;
    nav: {
      dashboard: string;
      repairs: string;
      software: string;
      pos: string;
      inventory: string;
      warranty: string;
      customers: string;
      cash: string;
      branches: string;
      reports: string;
      settings: string;
      trackQr: string;
    };
    common: {
      allBranches: string;
      search: string;
      save: string;
      cancel: string;
      delete: string;
      edit: string;
      add: string;
      print: string;
      exportCsv: string;
      online: string;
      offline: string;
      pendingSync: string;
      syncNow: string;
      signInGoogle: string;
      signOut: string;
      darkMode: string;
      lightMode: string;
      installApp: string;
      currency: string;
      actions: string;
      status: string;
      date: string;
      amount: string;
      customer: string;
      branch: string;
      total: string;
      paid: string;
      remaining: string;
      profit: string;
      noData: string;
      close: string;
      resetAllData: string;
      resetConfirmPrompt: string;
      confirmReset: string;
      resetSuccess: string;
    };
    dashboard: {
      title: string;
      todayRevenue: string;
      monthlyRevenue: string;
      annualRevenue: string;
      totalExpenses: string;
      totalNetProfit: string;
      repairProfit: string;
      softwareProfit: string;
      accessoriesProfit: string;
      customerDebts: string;
      supplierDebts: string;
      cashBalance: string;
      inventoryValue: string;
      activeRepairs: string;
      completedRepairs: string;
      pendingSoftware: string;
      lowStock: string;
      monthlyChart: string;
      dailyStats: string;
      recentTransactions: string;
      departmentBreakdown: string;
      cashVsAccrual: string;
      department: string;
      reference: string;
      cashCollected: string;
      revenueLabel: string;
      costsLabel: string;
      revShort: string;
      costShort: string;
    };
    track: {
      privacySubtitle: string;
      openWorkspace: string;
      inputPlaceholder: string;
      trackButton: string;
      checking: string;
      notFound: string;
      expectedDelivery: string;
      currentStage: string;
      privacyFooter: string;
      configuredUrlLabel: string;
      configuredUrlPlaceholder: string;
      configuredUrlHint: string;
      copyLink: string;
      copied: string;
      openTracker: string;
    };
    repairs: {
      title: string;
      newOrder: string;
      repairNumber: string;
      device: string;
      imei: string;
      serial: string;
      condition: string;
      problem: string;
      technician: string;
      partsUsed: string;
      servicePrice: string;
      advancePayment: string;
      expectedDate: string;
      receiptQr: string;
      addPayment: string;
      statuses: Record<string, string>;
    };
    software: {
      title: string;
      newOrder: string;
      category: string;
      serviceCost: string;
      sellingPrice: string;
      commission: string;
    };
    pos: {
      title: string;
      scanBarcode: string;
      cart: string;
      discount: string;
      redeemPoints: string;
      paymentMethod: string;
      completeSale: string;
      salesHistory: string;
      processReturn: string;
      addProduct: string;
      cameraUnsupported: string;
    };
  }
> = {
  ckb: {
    appName: 'سیستەمی بەڕێوەبردنی مۆبایل',
    nav: {
      dashboard: 'داشبۆرد',
      repairs: 'چاککردنەوە',
      software: 'سۆفتوێر',
      pos: 'فرۆشتن (POS)',
      inventory: 'کۆگا و بارکۆد',
      warranty: 'گەرەنتی و IMEI',
      customers: 'کڕیار و قەرز',
      cash: 'سندوقی پارە',
      branches: 'لقەکان و ستاف',
      reports: 'ڕاپۆرتەکان',
      settings: 'ڕێکخستنەکان',
      trackQr: 'بەدواداچوونی QR',
    },
    common: {
      allBranches: 'هەموو لقەکان',
      search: 'گەڕان...',
      save: 'پاشەکەوتکردن',
      cancel: 'پاشگەزبوونەوە',
      delete: 'سڕینەوە',
      edit: 'دەستکاری',
      add: 'زیادکردن',
      print: 'چاپکردن',
      exportCsv: 'داگرتنی Excel/CSV',
      online: 'سەرهێڵ',
      offline: 'بێ ئینتەرنێت',
      pendingSync: 'چاوەڕوانی هاوکاتکردن',
      syncNow: 'هاوکاتکردن ئێستا',
      signInGoogle: 'چوونەژوورەوە بە Google',
      signOut: 'چوونەدەرەوە',
      darkMode: 'دۆخی تاریک',
      lightMode: 'دۆخی ڕووناک',
      installApp: 'دابەزاندنی بەرنامە',
      currency: 'دراو',
      actions: 'کردارەکان',
      status: 'دۆخ',
      date: 'بەروار',
      amount: 'بڕ',
      customer: 'کڕیار',
      branch: 'لق',
      total: 'کۆی گشتی',
      paid: 'دراو',
      remaining: 'ماوە',
      profit: 'قازانج',
      noData: 'هیچ زانیاریەک نەدۆزرایەوە',
      close: 'داخستن',
      resetAllData: 'سفرکردنەوەی هەموو داتاکان',
      resetConfirmPrompt: 'دڵنیایت لە سفرکردنەوە و سڕینەوەی هەموو داتاکانی فرۆشتن، چاککردنەوە، کۆگا و قەرز؟',
      confirmReset: 'بەڵێ، هەمووی سفر بکەوە',
      resetSuccess: 'هەموو داتاکان بە سەرکەوتوویی سفر کرانەوە.',
    },
    dashboard: {
      title: 'داشبۆردی دارایی و کارگێڕی',
      todayRevenue: 'داهاتی ئەمڕۆ',
      monthlyRevenue: 'داهاتی مانگانە',
      annualRevenue: 'داهاتی ساڵانە',
      totalExpenses: 'کۆی خەرجییەکان',
      totalNetProfit: 'قازانجی سافی گشتی',
      repairProfit: 'قازانجی بەشی چاککردنەوە',
      softwareProfit: 'قازانجی بەشی سۆفتوێر',
      accessoriesProfit: 'قازانجی ئێکسسوارات',
      customerDebts: 'قەرزی لای کڕیاران',
      supplierDebts: 'قەرزی دابینکەران',
      cashBalance: 'باڵانسی کاش لە سندوق',
      inventoryValue: 'بەهای کۆگا',
      activeRepairs: 'چاککردنەوەی چالاک',
      completedRepairs: 'چاککردنەوەی تەواوبوو',
      pendingSoftware: 'سۆفتوێری چاوەڕوان',
      lowStock: 'کاڵای کەمبوو لە کۆگا',
      monthlyChart: 'ئاماری دارایی مانگانە',
      dailyStats: 'فرۆشتنی ڕۆژانە (٧ ڕۆژ)',
      recentTransactions: 'دوایین مامەڵە داراییەکان',
      departmentBreakdown: 'شیکاری قازانجی بەشەکان',
      cashVsAccrual: 'کاشی وەرگیراو بەرامبەر داهات',
      department: 'بەش',
      reference: 'وردەکاری / ژمارە',
      cashCollected: 'کاشی وەرگیراو',
      revenueLabel: 'داهات',
      costsLabel: 'تێچوو',
      revShort: 'داهات',
      costShort: 'تێچوو',
    },
    track: {
      privacySubtitle: 'پشکنینی دۆخ بە پاراستنی نهێنی · ژمارە تەلەفۆن و نرخ شاراوەیە',
      openWorkspace: 'کردنەوەی سیستەم',
      inputPlaceholder: 'ژمارەی وەسڵ بنووسە (نموونە: REP-2026-1001)',
      trackButton: 'بەدواداچوون',
      checking: 'پشکنینی دۆخی چاککردنەوە...',
      notFound: 'هیچ وەسڵێک نەدۆزرایەوە بۆ',
      expectedDelivery: 'ڕادەستکردنی چاوەڕوانکراو',
      currentStage: 'قۆناغی ئێستا',
      privacyFooter: 'زانیاری تایبەتی کڕیار و باڵانسی دارایی بە تەواوی پارێزراوە.',
      configuredUrlLabel: 'بەستەری گشتی بەدواداچوونی QR',
      configuredUrlPlaceholder: 'https://your-shop-domain.com',
      configuredUrlHint:
        'بەستەری دۆمەین یان ماڵپەڕی تایبەتی فرۆشگاکەت لێرە دابنێ تا کۆدی QR بە ناونیشانی خۆت دروست ببێت. ئەگەر بە بەتاڵی جێیبهێڵیت، ناونیشانی ئێستای سیستەمەکە بەکاردێت.',
      copyLink: 'کۆپیکردنی بەستەر',
      copied: 'کۆپیکرا',
      openTracker: 'کردنەوەی پەڕەی بەدواداچوون',
    },
    repairs: {
      title: 'بەشی چاککردنەوەی مۆبایل',
      newOrder: 'تۆمارکردنی چاککردنەوەی نوێ',
      repairNumber: 'ژمارەی وەسڵ',
      device: 'ئامێر و مۆدێل',
      imei: 'IMEI',
      serial: 'سیریال نەمبەر',
      condition: 'دۆخی ئامێر',
      problem: 'کێشەی ئامێر',
      technician: 'تەکنیکار',
      partsUsed: 'پارچەی بەکارهاتوو',
      servicePrice: 'نرخی خزمەتگوزاری',
      advancePayment: 'پێشەکی دراو',
      expectedDate: 'بەرواری تەواوبوون',
      receiptQr: 'وەسڵ و QR',
      addPayment: 'وەرگرتنی پارەی ماوە',
      statuses: {
        Received: 'وەرگیراوە',
        Diagnosing: 'لە پشکنیندایە',
        'In Progress': 'لە کارکردندایە',
        'Waiting for Parts': 'چاوەڕێی پارچەیە',
        Completed: 'تەواوبووە',
        Delivered: 'ڕادەستکراوە',
      },
    },
    software: {
      title: 'بەشی سۆفتوێر و پڕۆگرامینگ',
      newOrder: 'داواکاری سۆفتوێری نوێ',
      category: 'جۆری خزمەتگوزاری',
      serviceCost: 'تێچوو',
      sellingPrice: 'نرخی فرۆشتن',
      commission: 'کۆمسیۆنی کارمەند',
    },
    pos: {
      title: 'خاڵی فرۆشتنی ئێکسسوارات (POS)',
      scanBarcode: 'سکانکردن یان گەڕانی بارکۆد / ناو...',
      cart: 'سەبەتەی فرۆشتن',
      discount: 'داشکاندن',
      redeemPoints: 'بەکارهێنانی خاڵی دڵسۆزی',
      paymentMethod: 'شێوازی پارەدان',
      completeSale: 'تەواوکردنی فرۆشتن',
      salesHistory: 'مێژووی فرۆشتنەکان',
      processReturn: 'گەڕاندنەوەی کاڵا',
      addProduct: 'کاڵای نوێ',
      cameraUnsupported:
        'سکانەری کامێرای ناو وێبگەڕ لەسەر ئەم ئامێرە (Safari / iOS) پشتگیری ناکرێت؛ تکایە سکانەری بارکۆدی USB/Bluetooth یان نووسینی کۆد بەکاربهێنە.',
    },
  },
  en: {
    appName: 'Mobile Shop ERP',
    nav: {
      dashboard: 'Dashboard',
      repairs: 'Mobile Repair',
      software: 'Software',
      pos: 'Accessories POS',
      inventory: 'Inventory',
      warranty: 'Warranty & IMEI',
      customers: 'Customers & Debt',
      cash: 'Cash Register',
      branches: 'Branches & Staff',
      reports: 'Reports',
      settings: 'Settings',
      trackQr: 'QR Tracking',
    },
    common: {
      allBranches: 'All Branches',
      search: 'Search...',
      save: 'Save',
      cancel: 'Cancel',
      delete: 'Delete',
      edit: 'Edit',
      add: 'Add',
      print: 'Print',
      exportCsv: 'Export Excel/CSV',
      online: 'Online',
      offline: 'Offline Mode',
      pendingSync: 'Pending Sync',
      syncNow: 'Sync Now',
      signInGoogle: 'Sign in with Google',
      signOut: 'Sign Out',
      darkMode: 'Dark Mode',
      lightMode: 'Light Mode',
      installApp: 'Install App',
      currency: 'Currency',
      actions: 'Actions',
      status: 'Status',
      date: 'Date',
      amount: 'Amount',
      customer: 'Customer',
      branch: 'Branch',
      total: 'Total',
      paid: 'Paid',
      remaining: 'Remaining',
      profit: 'Profit',
      noData: 'No matching records found',
      close: 'Close',
      resetAllData: 'Reset All Data',
      resetConfirmPrompt: 'Reset all repairs, sales, software orders, inventory, customers, debts, and cash shifts to zero?',
      confirmReset: 'Yes, Reset to Zero',
      resetSuccess: 'All ERP records have been reset to zero.',
    },
    dashboard: {
      title: 'Financial & Operations Dashboard',
      todayRevenue: "Today's Revenue",
      monthlyRevenue: 'Monthly Revenue',
      annualRevenue: 'Annual Revenue',
      totalExpenses: 'Total Expenses',
      totalNetProfit: 'Total Net Profit',
      repairProfit: 'Repair Net Profit',
      softwareProfit: 'Software Net Profit',
      accessoriesProfit: 'Accessories Net Profit',
      customerDebts: 'Customer Debts',
      supplierDebts: 'Supplier Debts',
      cashBalance: 'Total Cash Balance',
      inventoryValue: 'Inventory Value',
      activeRepairs: 'Active Repairs',
      completedRepairs: 'Completed Repairs',
      pendingSoftware: 'Pending Software',
      lowStock: 'Low Stock Alerts',
      monthlyChart: 'Monthly Financial Overview',
      dailyStats: 'Daily Sales Statistics (7 Days)',
      recentTransactions: 'Recent Transactions',
      departmentBreakdown: 'Department Profit Breakdown',
      cashVsAccrual: 'Collected Cash vs Accrual Revenue',
      department: 'Department',
      reference: 'Reference',
      cashCollected: 'Cash Collected',
      revenueLabel: 'Revenue',
      costsLabel: 'Costs',
      revShort: 'Rev',
      costShort: 'Cost',
    },
    track: {
      privacySubtitle: 'Privacy-protected status check · Personal phone & pricing hidden',
      openWorkspace: 'Open ERP Workspace',
      inputPlaceholder: 'Enter Repair # (e.g. REP-2026-1001)',
      trackButton: 'Track Order',
      checking: 'Checking repair status...',
      notFound: 'No repair order found matching',
      expectedDelivery: 'Expected Delivery',
      currentStage: 'Current Stage',
      privacyFooter: 'Private customer contact details and financial balances are protected.',
      configuredUrlLabel: 'Public QR Tracking URL',
      configuredUrlPlaceholder: 'https://your-shop-domain.com',
      configuredUrlHint:
        'Enter your custom store domain so QR codes open on your own web address. Leave empty to use the current site address.',
      copyLink: 'Copy Link',
      copied: 'Copied',
      openTracker: 'Open Public QR Tracker',
    },
    repairs: {
      title: 'Mobile Repair Department',
      newOrder: 'New Repair Order',
      repairNumber: 'Repair #',
      device: 'Device',
      imei: 'IMEI',
      serial: 'Serial #',
      condition: 'Condition',
      problem: 'Problem Description',
      technician: 'Technician',
      partsUsed: 'Spare Parts Used',
      servicePrice: 'Service Price',
      advancePayment: 'Advance Paid',
      expectedDate: 'Expected Delivery',
      receiptQr: 'Receipt & QR',
      addPayment: 'Collect Balance',
      statuses: {
        Received: 'Received',
        Diagnosing: 'Diagnosing',
        'In Progress': 'In Progress',
        'Waiting for Parts': 'Waiting for Parts',
        Completed: 'Completed',
        Delivered: 'Delivered',
      },
    },
    software: {
      title: 'Software & Programming Department',
      newOrder: 'New Software Service',
      category: 'Service Category',
      serviceCost: 'Service Cost',
      sellingPrice: 'Selling Price',
      commission: 'Commission',
    },
    pos: {
      title: 'Accessories Sales & POS',
      scanBarcode: 'Scan barcode or search product...',
      cart: 'Active Cart',
      discount: 'Discount',
      redeemPoints: 'Redeem Loyalty Points',
      paymentMethod: 'Payment Method',
      completeSale: 'Complete Sale',
      salesHistory: 'Sales History',
      processReturn: 'Return Item',
      addProduct: 'Add Product',
      cameraUnsupported:
        'In-browser BarcodeDetector is not supported on this browser (such as iOS Safari). Use a USB/Bluetooth barcode scanner or enter the barcode manually.',
    },
  },
  ar: {
    appName: 'نظام إدارة محلات الموبايل',
    nav: {
      dashboard: 'لوحة التحكم',
      repairs: 'الصيانة',
      software: 'البرمجة والسوفتوير',
      pos: 'نقطة البيع (POS)',
      inventory: 'المخزون والباركود',
      warranty: 'الضمان و IMEI',
      customers: 'العملاء والديون',
      cash: 'الصندوق والورديات',
      branches: 'الفروع والموظفون',
      reports: 'التقارير المالية',
      settings: 'الإعدادات',
      trackQr: 'تتبع QR',
    },
    common: {
      allBranches: 'جميع الفروع',
      search: 'بحث...',
      save: 'حفظ',
      cancel: 'إلغاء',
      delete: 'حذف',
      edit: 'تعديل',
      add: 'إضافة',
      print: 'طباعة',
      exportCsv: 'تصدير Excel/CSV',
      online: 'متصل',
      offline: 'وضع عدم الاتصال',
      pendingSync: 'بانتظار المزامنة',
      syncNow: 'مزامنة الآن',
      signInGoogle: 'تسجيل الدخول بـ Google',
      signOut: 'تسجيل الخروج',
      darkMode: 'الوضع الداكن',
      lightMode: 'الوضع الفاتح',
      installApp: 'تثبيت التطبيق',
      currency: 'العملة',
      actions: 'إجراءات',
      status: 'الحالة',
      date: 'التاريخ',
      amount: 'المبلغ',
      customer: 'العميل',
      branch: 'الفرع',
      total: 'الإجمالي',
      paid: 'المدفوع',
      remaining: 'المتبقي',
      profit: 'الربح',
      noData: 'لا توجد بيانات مطابقة',
      close: 'إغلاق',
      resetAllData: 'تصفير جميع البيانات',
      resetConfirmPrompt: 'هل أنت متأكد من تصفير جميع بيانات الصيانة والمبيعات والمخزون والديون والصندوق؟',
      confirmReset: 'نعم، تصفير الكل',
      resetSuccess: 'تم تصفير جميع بيانات النظام بنجاح.',
    },
    dashboard: {
      title: 'لوحة التحكم المالية والتشغيلية',
      todayRevenue: 'إيرادات اليوم',
      monthlyRevenue: 'الإيرادات الشهرية',
      annualRevenue: 'الإيرادات السنوية',
      totalExpenses: 'إجمالي المصروفات',
      totalNetProfit: 'صافي الربح الإجمالي',
      repairProfit: 'أرباح قسم الصيانة',
      softwareProfit: 'أرباح قسم السوفتوير',
      accessoriesProfit: 'أرباح الإكسسوارات',
      customerDebts: 'ديون العملاء',
      supplierDebts: 'ديون الموردين',
      cashBalance: 'الرصيد النقدي',
      inventoryValue: 'قيمة المخزون',
      activeRepairs: 'طلبات الصيانة النشطة',
      completedRepairs: 'الصيانات المكتملة',
      pendingSoftware: 'طلبات السوفتوير المعلقة',
      lowStock: 'تنبيهات نقص المخزون',
      monthlyChart: 'الأداء المالي الشهري',
      dailyStats: 'المبيعات اليومية (7 أيام)',
      recentTransactions: 'أحدث العمليات المالية',
      departmentBreakdown: 'تحليل أرباح الأقسام',
      cashVsAccrual: 'النقد المحصل مقابل الإيرادات',
      department: 'القسم',
      reference: 'المرجع / التفاصيل',
      cashCollected: 'النقد المحصل',
      revenueLabel: 'الإيرادات',
      costsLabel: 'التكاليف',
      revShort: 'إيراد',
      costShort: 'تكلفة',
    },
    track: {
      privacySubtitle: 'فحص الحالة مع حماية الخصوصية · رقم الهاتف والأسعار مخفية',
      openWorkspace: 'فتح لوحة النظام',
      inputPlaceholder: 'أدخل رقم الإيصال (مثال: REP-2026-1001)',
      trackButton: 'تتبع الطلب',
      checking: 'جاري التحقق من حالة الصيانة...',
      notFound: 'لم يتم العثور على طلب صيانة برقم',
      expectedDelivery: 'التسليم المتوقع',
      currentStage: 'المرحلة الحالية',
      privacyFooter: 'بيانات الاتصال الخاصة بالعميل والأرصدة المالية محمية بالكامل.',
      configuredUrlLabel: 'رابط تتبع QR العام',
      configuredUrlPlaceholder: 'https://your-shop-domain.com',
      configuredUrlHint:
        'أدخل نطاق موقع متجرك الخاص ليفتح رمز QR على عنوانك الخاص. اتركه فارغاً لاستخدام عنوان الموقع الحالي.',
      copyLink: 'نسخ الرابط',
      copied: 'تم النسخ',
      openTracker: 'فتح صفحة التتبع العامة',
    },
    repairs: {
      title: 'قسم صيانة الهواتف',
      newOrder: 'طلب صيانة جديد',
      repairNumber: 'رقم الإيصال',
      device: 'الجهاز والموديل',
      imei: 'IMEI',
      serial: 'الرقم التسلسلي',
      condition: 'حالة الجهاز',
      problem: 'وصف المشكلة',
      technician: 'الفني المسؤول',
      partsUsed: 'قطع الغيار المستخدمة',
      servicePrice: 'سعر الخدمة',
      advancePayment: 'الدفعة المقدمة',
      expectedDate: 'تاريخ التسليم المتوقع',
      receiptQr: 'الإيصال و QR',
      addPayment: 'تحصيل المتبقي',
      statuses: {
        Received: 'تم الاستلام',
        Diagnosing: 'قيد الفحص',
        'In Progress': 'قيد العمل',
        'Waiting for Parts': 'بانتظار قطع الغيار',
        Completed: 'مكتمل',
        Delivered: 'تم التسليم',
      },
    },
    software: {
      title: 'قسم السوفتوير والبرمجة',
      newOrder: 'خدمة سوفتوير جديدة',
      category: 'فئة الخدمة',
      serviceCost: 'التكلفة',
      sellingPrice: 'سعر البيع',
      commission: 'العمولة',
    },
    pos: {
      title: 'نقطة بيع الإكسسوارات (POS)',
      scanBarcode: 'امسح الباركود أو ابحث عن منتج...',
      cart: 'سلة المبيعات',
      discount: 'الخصم',
      redeemPoints: 'استبدال نقاط الولاء',
      paymentMethod: 'طريقة الدفع',
      completeSale: 'إتمام البيع',
      salesHistory: 'سجل المبيعات',
      processReturn: 'إرجاع صنف',
      addProduct: 'إضافة منتج',
      cameraUnsupported:
        'مسح الباركود بالكاميرا داخل المتصفح غير مدعوم على هذا المتصفح (مثل Safari على iPhone). استخدم قارئ باركود USB/Bluetooth أو أدخل الرمز يدوياً.',
    },
  },
};
