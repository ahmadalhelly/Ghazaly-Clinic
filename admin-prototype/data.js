/* Example records for the prototype only. In production every list here is read from Notion or Payload. */
window.SAMPLE = {
  branches: [
    { id: 'tanta', name: 'طنطا', hospital: 'مستشفى ابن سينا طنطا', fee: 500, online: false,
      days: { sun: '3:00 – 6:00 م', wed: '3:00 – 6:00 م' }, perHour: 4 },
    { id: 'tagamoa', name: 'التجمع الخامس', hospital: 'CMC Clinics · مستشفى الشفا', fee: 700, online: false,
      days: { tue: '3:00 – 5:00 م' }, perHour: 3 },
    { id: 'online', name: 'أونلاين', hospital: 'فيديو على واتساب', fee: 400, online: true,
      days: { sun: 'بعد 6:00 م', wed: 'بعد 6:00 م' }, perHour: 4 }
  ],

  dayNames: [['sat', 'السبت'], ['sun', 'الأحد'], ['mon', 'الاتنين'], ['tue', 'التلات'], ['wed', 'الأربع'], ['thu', 'الخميس'], ['fri', 'الجمعة']],

  specialties: [
    { name: 'نحت وشد الجسم', term: 'Vaser', procedures: 8, visible: true },
    { name: 'الوجه والجفون', term: 'Deep Plane', procedures: 6, visible: true },
    { name: 'الثدي', term: 'Natural Lift', procedures: 5, visible: true },
    { name: 'الأنف والأذن', term: 'Piezo', procedures: 4, visible: true },
    { name: 'حقن الدهون الذاتية', term: 'Lipofilling', procedures: 3, visible: true },
    { name: 'للرجال', term: 'Men', procedures: 4, visible: true }
  ],

  counters: [
    { value: 30, suffix: '+', label: 'عملية', visible: true },
    { value: 6, suffix: '', label: 'تخصصات', visible: true },
    { value: 3, suffix: '', label: 'طرق للكشف', visible: true },
    { value: 2, suffix: '', label: 'مستشفى', visible: true }
  ],

  reels: [
    { title: 'شفط الدهون بالفيزر: مين يناسبه؟', source: 'Instagram', procedure: 'شفط البطن بالفيزر', views: 18400, bookings: 21 },
    { title: 'شد الوجه Deep Plane في دقيقة', source: 'TikTok', procedure: 'شد الوجه والرقبة', views: 12650, bookings: 9 },
    { title: 'أسئلة بتتسأل قبل تجميل الأنف', source: 'YouTube', procedure: 'تجميل الأنف', views: 9800, bookings: 14 },
    { title: 'إزاي تجهز لأول كشف أونلاين', source: 'رفع مباشر', procedure: 'كشف أونلاين', views: 4100, bookings: 6 },
    { title: 'التعافي بعد شد البطن', source: 'Instagram', procedure: 'شد البطن', views: 7300, bookings: 5 }
  ],

  results: [
    { procedure: 'شفط البطن بالفيزر', branch: 'طنطا', consentUntil: '2027-08-01', approved: true },
    { procedure: 'تجميل الأنف بتقنية Piezo', branch: 'التجمع', consentUntil: '2026-12-02', approved: true },
    { procedure: 'علاج التثدي', branch: 'طنطا', consentUntil: '2027-03-15', approved: true },
    { procedure: 'الجفون العلوية', branch: 'التجمع', consentUntil: null, approved: false }
  ],

  bookings: [
    { time: '3:00', day: 'الأحد 29', name: 'منى س.', phone: '010•••4471', branch: 'tanta', procedure: 'شفط البطن بالفيزر', source: 'إعلان فيسبوك', status: 'confirmed' },
    { time: '3:15', day: 'الأحد 29', name: 'كريم ع.', phone: '012•••0938', branch: 'tanta', procedure: 'علاج التثدي', source: 'بحث جوجل', status: 'new' },
    { time: '3:45', day: 'الأحد 29', name: 'هبة م.', phone: '011•••6620', branch: 'tanta', procedure: 'شد البطن', source: 'نور', status: 'new' },
    { time: '6:30', day: 'الأحد 29', name: 'سارة ي.', phone: '+966•••812', branch: 'online', procedure: 'تجميل الأنف', source: 'إنستجرام', status: 'confirmed' },
    { time: '3:00', day: 'التلات 1', name: 'دينا ح.', phone: '010•••2205', branch: 'tagamoa', procedure: 'شد الوجه والرقبة', source: 'ريل · Deep Plane', status: 'rescheduled' },
    { time: '3:20', day: 'التلات 1', name: 'أحمد ف.', phone: '015•••7713', branch: 'tagamoa', procedure: 'شفط الدهون', source: 'مباشر', status: 'confirmed' },
    { time: '4:00', day: 'التلات 1', name: 'ريم ك.', phone: '011•••5409', branch: 'tagamoa', procedure: 'حقن الدهون', source: 'إعلان فيسبوك', status: 'cancelled' },
    { time: '3:30', day: 'الأربع 2', name: 'نادين ط.', phone: '012•••3381', branch: 'tanta', procedure: 'الجفون العلوية', source: 'إحالة', status: 'new' }
  ],

  statuses: {
    new: { label: 'جديد', tone: 'info' },
    confirmed: { label: 'مؤكد', tone: 'ok' },
    rescheduled: { label: 'اتأجل', tone: 'warn' },
    attended: { label: 'حضر', tone: 'gold' },
    noshow: { label: 'ماحضرش', tone: 'danger' },
    cancelled: { label: 'اتلغى', tone: 'neutral' }
  },

  stages: [
    { id: 'inquiry', label: 'استفسار' },
    { id: 'consult', label: 'كشف محجوز' },
    { id: 'decided', label: 'عملية متحددة' },
    { id: 'done', label: 'اتعملت' },
    { id: 'followup', label: 'متابعة' }
  ],

  leads: [
    { name: 'منى س.', stage: 'consult', interest: 'شفط البطن', source: 'Meta Ads', owner: 'الاستقبال', last: 'من ساعتين' },
    { name: 'ياسمين ر.', stage: 'inquiry', interest: 'تجميل الأنف', source: 'نور', owner: 'الاستقبال', last: 'من 20 دقيقة' },
    { name: 'خالد م.', stage: 'inquiry', interest: 'علاج التثدي', source: 'TikTok', owner: 'غير محدد', last: 'امبارح' },
    { name: 'إيمان ع.', stage: 'decided', interest: 'شد الوجه', source: 'إحالة', owner: 'أحمد', last: 'من 3 أيام' },
    { name: 'سلمى ن.', stage: 'decided', interest: 'شد البطن', source: 'بحث جوجل', owner: 'الاستقبال', last: 'امبارح' },
    { name: 'هالة ف.', stage: 'done', interest: 'الجفون', source: 'إنستجرام', owner: 'أحمد', last: 'من أسبوع' },
    { name: 'نهى ب.', stage: 'followup', interest: 'شفط الدهون', source: 'Meta Ads', owner: 'الاستقبال', last: 'تذكير بكرة' },
    { name: 'عمر ص.', stage: 'consult', interest: 'شد البطن', source: 'مباشر', owner: 'الاستقبال', last: 'النهارده' }
  ],

  closures: [
    { from: '2026-12-25', to: '2026-12-25', branch: 'الكل', note: 'إجازة رسمية' },
    { from: '2027-01-06', to: '2027-01-08', branch: 'التجمع الخامس', note: 'الدكتور مسافر مؤتمر' }
  ],

  funnel: [
    { label: 'زيارات الموقع', value: 6240 },
    { label: 'فتحوا الحجز', value: 812 },
    { label: 'اختاروا فرع', value: 540 },
    { label: 'حجزوا', value: 164 },
    { label: 'حضروا', value: 131 }
  ],

  kpis: [
    { label: 'حجوزات الأسبوع', value: '38', delta: '+12%', up: true, trend: [18, 22, 19, 26, 24, 31, 38] },
    { label: 'عملاء محتملين', value: '96', delta: '+8%', up: true, trend: [60, 72, 70, 81, 78, 88, 96] },
    { label: 'زيارات الموقع', value: '6.2K', delta: '+4%', up: true, trend: [4.8, 5.1, 5.6, 5.2, 5.9, 6.0, 6.2] },
    { label: 'تكلفة الحجز من الإعلانات', value: '182 ج', delta: '−9%', up: true, trend: [240, 225, 210, 205, 199, 190, 182] },
    { label: 'نسبة الحضور', value: '80%', delta: '−3%', up: false, trend: [86, 84, 85, 83, 82, 81, 80] }
  ],

  sources: [
    { label: 'إعلانات فيسبوك وإنستجرام', value: 41 },
    { label: 'بحث جوجل', value: 22 },
    { label: 'نور (واتساب والموقع)', value: 17 },
    { label: 'ريلز وتيك توك', value: 12 },
    { label: 'إحالة ومباشر', value: 8 }
  ],

  integrations: [
    { key: 'Notion', logo: 'N', group: 'بيانات العيادة', state: 'ok', detail: 'آخر مزامنة من دقيقتين', text: 'المواعيد والإجازات والأسعار والفروع والحجوزات. اللوحة بتقرا وبتكتب فيه مباشرة.' },
    { key: 'n8n · نور', logo: 'n8n', group: 'الأتمتة', state: 'ok', detail: '3 workflows شغالة', text: 'استقبال الحجز، تأكيد واتساب، إشعار تليجرام، وإبلاغ الموقع لما Notion يتغير.' },
    { key: 'WhatsApp', logo: 'WA', group: 'الرسائل', state: 'ok', detail: 'Evolution API عن طريق n8n', text: 'تأكيد الحجز، تذكير قبلها بيوم وبساعتين، ومتابعة ما بعد العملية.' },
    { key: 'Telegram', logo: 'TG', group: 'الرسائل', state: 'ok', detail: 'جروب الفريق', text: 'حجز جديد، إلغاء، عميل مهم، تكامل واقف، والتقرير الأسبوعي.' },
    { key: 'Google Analytics 4', logo: 'GA', group: 'التحليلات', state: 'ok', detail: 'G-•••••••', text: 'الزيارات والأحداث، وأرقامها بتظهر في الرئيسية والتقارير.' },
    { key: 'Meta Pixel + CAPI', logo: 'M', group: 'الإعلانات', state: 'warn', detail: 'البكسل شغال · CAPI محتاج توكن', text: 'تتبع الحجز من المتصفح ومن السيرفر عشان الحملات تتحسن على الحجز الفعلي.' },
    { key: 'Meta Ads · Lead Ads', logo: 'Ads', group: 'الإعلانات', state: 'off', detail: 'المرحلة 2', text: 'أرقام الحملات وتكلفة الحجز، وفورم الإعلان يدخل الـ CRM مباشرة.' },
    { key: 'TikTok Pixel', logo: 'TT', group: 'الإعلانات', state: 'off', detail: 'المرحلة 2', text: 'تتبع حملات تيك توك بنفس أحداث الموقع.' },
    { key: 'Instagram · Facebook', logo: 'IG', group: 'السوشيال', state: 'off', detail: 'المرحلة 2', text: 'سحب الريلز والبوستات، ونشر مجدول من تقويم المحتوى.' },
    { key: 'YouTube', logo: 'YT', group: 'السوشيال', state: 'off', detail: 'المرحلة 2', text: 'سحب الشورتس لقسم الريلز.' },
    { key: 'Google Business', logo: 'G', group: 'السمعة', state: 'off', detail: 'المرحلة 2', text: 'التقييمات وعرضها على الموقع، ومزامنة مواعيد الفروع.' },
    { key: 'Search Console', logo: 'SC', group: 'السيو', state: 'ok', detail: 'الدومين متحقق', text: 'كلمات البحث اللي بتجيب زيارات، والصفحات اللي فيها مشاكل.' },
    { key: 'Paymob', logo: 'PM', group: 'الدفع', state: 'off', detail: 'المرحلة 2', text: 'دفع الكشف أو العربون، والمعاملات والاسترداد من اللوحة.' },
    { key: 'Cloudflare', logo: 'CF', group: 'الاستضافة', state: 'ok', detail: 'الكاش اتمسح من 5 دقايق', text: 'مسح الكاش بعد كل نشر، ووضع الحماية وقت الهجمات.' },
    { key: 'Claude', logo: 'AI', group: 'الكتابة', state: 'off', detail: 'المرحلة 2', text: 'مساعد كتابة: وصف عملية، كابشن، ترجمة، وملخص محادثة.' }
  ],

  pixels: [
    { name: 'Meta Pixel', id: '1234•••••890', on: true },
    { name: 'Google Tag Manager', id: 'GTM-•••••', on: true },
    { name: 'TikTok Pixel', id: '', on: false },
    { name: 'Snapchat Pixel', id: '', on: false }
  ],

  events: [
    ['ViewContent', 'زيارة صفحة عملية'],
    ['InitiateCheckout', 'فتح شيت الحجز'],
    ['Schedule', 'حجز تم'],
    ['Contact', 'ضغط واتساب'],
    ['Lead', 'محادثة نور اتحولت لعميل']
  ],

  team: [
    { name: 'أحمد', role: 'المدير', scope: 'كل حاجة، والتكاملات، والمستخدمين', twofa: true },
    { name: 'د. محمد الغزالي', role: 'الدكتور', scope: 'الجدول، الإجازات، اعتماد النتائج، التقارير', twofa: true },
    { name: 'الاستقبال · طنطا', role: 'الاستقبال', scope: 'الحجوزات والعملاء والرد على واتساب', twofa: false },
    { name: 'الاستقبال · التجمع', role: 'الاستقبال', scope: 'الحجوزات والعملاء والرد على واتساب', twofa: false },
    { name: 'فريق المحتوى', role: 'محرر محتوى', scope: 'مسودات بس، والنشر بموافقة', twofa: false }
  ],

  audit: [
    ['أحمد', 'غيّر عنوان الواجهة', 'من 10 دقايق'],
    ['الاستقبال · طنطا', 'أكد حجز منى س.', 'من ساعة'],
    ['د. محمد الغزالي', 'قفل 6 لـ 8 يناير في التجمع', 'امبارح'],
    ['فريق المحتوى', 'رفع ريل «التعافي بعد شد البطن» كمسودة', 'امبارح']
  ],

  noorChat: [
    ['in', 'السلام عليكم، عايزة أعرف تكلفة شفط الدهون بالفيزر في طنطا', '9:12 م'],
    ['out', 'وعليكم السلام. التكلفة بتتحدد بعد الكشف لأنها بتختلف حسب المنطقة والحالة. أقرب ميعاد كشف في طنطا الأحد 29 الساعة 3:00. أحجزلك؟', '9:12 م'],
    ['in', 'ماشي احجزيلي', '9:13 م'],
    ['out', 'تمام. ابعتيلي الاسم ورقم الموبايل، وهيوصلك تأكيد على واتساب.', '9:13 م']
  ]
};
