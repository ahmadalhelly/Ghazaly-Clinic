(function () {
  'use strict';

  var S = window.SAMPLE;
  var root = document.documentElement;
  var $ = function (sel, scope) { return (scope || document).querySelector(sel); };
  var $$ = function (sel, scope) { return Array.prototype.slice.call((scope || document).querySelectorAll(sel)); };
  var icon = function (name) { return '<svg><use href="#i-' + name + '"/></svg>'; };
  var fmt = function (n) { return Number(n).toLocaleString('en-US'); };
  var branchName = function (id) { var b = S.branches.find(function (x) { return x.id === id; }); return b ? b.name : id; };

  var ROUTES = [
    { group: 'اليوم', items: [
      ['overview', 'الرئيسية', 'home'],
      ['bookings', 'الحجوزات', 'calendar', 3],
      ['leads', 'العملاء', 'users', 2],
      ['noor', 'نور', 'spark']
    ] },
    { group: 'الموقع', items: [
      ['content', 'المحتوى', 'layers'],
      ['schedule', 'الفروع والمواعيد', 'clock'],
      ['appearance', 'المظهر', 'palette'],
      ['seo', 'السيو واللغات', 'globe']
    ] },
    { group: 'النمو', items: [
      ['marketing', 'التسويق والحملات', 'megaphone'],
      ['reports', 'التقارير', 'chart']
    ] },
    { group: 'النظام', items: [
      ['integrations', 'التكاملات', 'plug'],
      ['notifications', 'الإشعارات والرسائل', 'bell'],
      ['team', 'الفريق والصلاحيات', 'shield'],
      ['settings', 'الإعدادات العامة', 'gear']
    ] }
  ];
  var FLAT = [];
  ROUTES.forEach(function (g) { g.items.forEach(function (r) { FLAT.push({ id: r[0], label: r[1], icon: r[2], count: r[3], group: g.group }); }); });

  /* ---------- shared bits ---------- */

  function navLinks() {
    return ROUTES.map(function (g) {
      return '<div class="group">' + g.group + '</div>' + g.items.map(function (r) {
        return '<a class="nav-link" href="#' + r[0] + '" data-route="' + r[0] + '">' + icon(r[2]) + '<span>' + r[1] + '</span>' +
          (r[3] ? '<span class="count num">' + fmt(r[3]) + '</span>' : '') + '</a>';
      }).join('');
    }).join('');
  }

  function intro(title, text) {
    return '<div class="sec-intro"><div><h2 style="font-size:26px;font-weight:200">' + title + '</h2>' +
      (text ? '<p style="margin-top:8px">' + text + '</p>' : '') + '</div><span class="demo-note">بيانات تجريبية للشكل بس</span></div>';
  }

  function card(title, sub, body, extra) {
    return '<section class="card glass ' + (extra || '') + '"><div class="card-head"><div><h2>' + title + '</h2>' +
      (sub ? '<p>' + sub + '</p>' : '') + '</div></div>' + body + '</section>';
  }

  function cardWithAction(title, sub, action, body, extra) {
    return '<section class="card glass ' + (extra || '') + '"><div class="card-head"><div><h2>' + title + '</h2>' +
      (sub ? '<p>' + sub + '</p>' : '') + '</div>' + action + '</div>' + body + '</section>';
  }

  function sw(id, on) { return '<button class="switch" role="switch" data-dirty id="' + id + '" aria-checked="' + (on ? 'true' : 'false') + '"></button>'; }

  function toggleRow(id, title, sub, on) {
    return '<div class="toggle-row"><div><b>' + title + '</b>' + (sub ? '<small>' + sub + '</small>' : '') + '</div>' + sw(id, on) + '</div>';
  }

  function field(id, label, value, hint, type) {
    var input = type === 'area'
      ? '<textarea id="' + id + '" data-dirty>' + value + '</textarea>'
      : '<input id="' + id + '" data-dirty value="' + String(value).replace(/"/g, '&quot;') + '"' + (type ? ' type="' + type + '"' : '') + '>';
    return '<label class="field"><span>' + label + '</span>' + input + (hint ? '<small>' + hint + '</small>' : '') + '</label>';
  }

  function pill(statusKey) { var s = S.statuses[statusKey]; return '<span class="pill ' + s.tone + '">' + s.label + '</span>'; }

  function spark(values) {
    var w = 160, h = 34, min = Math.min.apply(null, values), max = Math.max.apply(null, values), span = max - min || 1;
    var pts = values.map(function (v, i) { return [i / (values.length - 1) * w, h - 4 - (v - min) / span * (h - 8)]; });
    var line = pts.map(function (p, i) { return (i ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1); }).join('');
    var last = pts[pts.length - 1];
    return '<svg class="spark" viewBox="0 0 ' + w + ' ' + h + '" preserveAspectRatio="none" aria-hidden="true"><path class="area" d="' + line + 'L' + w + ' ' + h + 'L0 ' + h + 'Z"/>' +
      '<path class="line" d="' + line + '"/><circle cx="' + last[0] + '" cy="' + last[1] + '" r="2.6"/></svg>';
  }

  /* ---------- views ---------- */

  var views = {};

  views.overview = function () {
    var kpis = S.kpis.map(function (k) {
      return '<div class="kpi glass"><small>' + k.label + '</small><strong class="num">' + k.value + '</strong>' +
        '<span class="delta ' + (k.up ? 'up' : 'down') + ' num">' + k.delta + ' عن الأسبوع اللي فات</span>' + spark(k.trend) + '</div>';
    }).join('');

    var top = S.funnel[0].value;
    var funnel = '<div class="funnel">' + S.funnel.map(function (f, i) {
      var pct = f.value / top * 100;
      var prev = i ? S.funnel[i - 1].value : null;
      return '<div class="funnel-row"><span>' + f.label + '</span><div class="funnel-bar"><i style="width:' + pct.toFixed(1) + '%"></i></div><b class="num">' + fmt(f.value) + '</b>' +
        (prev ? '<span class="drop num">' + Math.round(f.value / prev * 100) + '% كملوا من الخطوة اللي قبلها</span>' : '') + '</div>';
    }).join('') + '</div>';

    var upcoming = '<div class="list">' + S.bookings.filter(function (b) { return b.status !== 'cancelled'; }).slice(0, 5).map(function (b) {
      return '<div class="list-row"><div class="time-chip num"><b>' + b.time + '</b><br><small>' + b.day.split(' ')[0] + '</small></div>' +
        '<div class="grow"><b>' + b.name + ' · ' + b.procedure + '</b><small>' + branchName(b.branch) + ' · ' + b.source + '</small></div>' + pill(b.status) + '</div>';
    }).join('') + '</div>';

    var alerts = [
      ['warn', 'موافقة نشر صورة نتيجة هتنتهي بعد 9 أيام', 'تجميل الأنف · التجمع. الصورة هتتشال من الموقع تلقائياً يوم 2 ديسمبر لو مااتجددتش.'],
      ['danger', 'Meta Conversions API محتاج توكن', 'البكسل شغال من المتصفح بس، فجزء من الحجوزات مش بيوصل للإعلانات.'],
      ['info', '3 حجوزات جديدة مستنية تأكيد', 'أقدمهم من 40 دقيقة. التأكيد بيبعت رسالة واتساب للمريض.']
    ].map(function (a) {
      return '<div class="alert ' + a[0] + '">' + icon('alert') + '<div><b>' + a[1] + '</b><small>' + a[2] + '</small></div></div>';
    }).join('');

    var quick = '<div style="display:flex;flex-wrap:wrap;gap:8px">' +
      '<button class="btn btn-book" data-open="booking">' + icon('plus') + 'حجز يدوي</button>' +
      '<button class="btn btn-ghost" data-open="closure">' + icon('lock') + 'اقفل يوم</button>' +
      '<a class="btn btn-ghost" href="#content">' + icon('play') + 'انشر ريل</a>' +
      '<a class="btn btn-ghost" href="#leads">' + icon('chat') + 'رد على عميل</a></div>';

    return '<div class="sec-intro"><div><p class="muted" style="font-size:12px;letter-spacing:.06em">صباح الخير يا أحمد</p>' +
      '<h2 class="hello">عندك <span class="num">5</span> مواعيد الأحد في طنطا و<span class="num">3</span> حجوزات مستنية تأكيد</h2></div>' +
      '<span class="demo-note">بيانات تجريبية للشكل بس</span></div>' + quick +
      '<div class="kpis">' + kpis + '</div>' +
      '<div class="grid">' +
        card('من الزيارة للحضور', 'آخر 30 يوم · كل الفروع', funnel, 'span-7') +
        card('محتاج انتباهك', '', '<div style="display:flex;flex-direction:column;gap:10px">' + alerts + '</div>', 'span-5') +
        cardWithAction('المواعيد الجاية', 'من Notion مباشرة', '<a class="btn btn-ghost btn-sm" href="#bookings">كل الحجوزات</a>', upcoming, 'span-7') +
        card('الحجوزات جاية منين', 'آخر 30 يوم', sourcesBars(), 'span-5') +
      '</div>';
  };

  function sourcesBars() {
    var max = Math.max.apply(null, S.sources.map(function (s) { return s.value; }));
    return '<div class="funnel">' + S.sources.map(function (s) {
      return '<div class="funnel-row"><span>' + s.label + '</span><div class="funnel-bar"><i style="width:' + (s.value / max * 100) + '%"></i></div><b class="num">' + s.value + '%</b></div>';
    }).join('') + '</div>';
  }

  views.bookings = function () {
    var counts = {};
    S.bookings.forEach(function (b) { counts[b.status] = (counts[b.status] || 0) + 1; });
    var chips = '<div class="chips" id="bookingFilter"><button class="chip" aria-pressed="true" data-f="all">الكل <span class="n num">' + S.bookings.length + '</span></button>' +
      Object.keys(S.statuses).map(function (k) {
        return '<button class="chip" aria-pressed="false" data-f="' + k + '">' + S.statuses[k].label + ' <span class="n num">' + (counts[k] || 0) + '</span></button>';
      }).join('') + '</div>';

    var options = Object.keys(S.statuses).map(function (k) { return '<option value="' + k + '">' + S.statuses[k].label + '</option>'; }).join('');
    var rows = S.bookings.map(function (b, i) {
      var tone = S.statuses[b.status].tone;
      return '<tr data-status="' + b.status + '"><td class="num">' + b.day + '<br><small class="muted">' + b.time + ' م</small></td>' +
        '<td><div class="who"><span class="avatar">' + b.name.charAt(0) + '</span><div><b>' + b.name + '</b><small class="ltr num">' + b.phone + '</small></div></div></td>' +
        '<td>' + branchName(b.branch) + '</td><td>' + b.procedure + '</td><td><span class="tag">' + b.source + '</span></td>' +
        '<td><select class="status-select pill ' + tone + '" data-row="' + i + '" aria-label="حالة الحجز">' + options.replace('value="' + b.status + '"', 'value="' + b.status + '" selected') + '</select></td></tr>';
    }).join('');

    var table = '<div class="table-wrap"><table><thead><tr><th>الميعاد</th><th>المريض</th><th>الفرع</th><th>العملية</th><th>المصدر</th><th>الحالة</th></tr></thead><tbody id="bookingRows">' + rows + '</tbody></table></div>';

    return intro('الحجوزات', 'كل حجز من الموقع أو نور أو التليفون في مكان واحد. تغيير الحالة بيتكتب في Notion ويبعت رسالة واتساب للمريض حسب القالب.') +
      '<div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn btn-book" data-open="booking">' + icon('plus') + 'حجز يدوي</button><button class="btn btn-ghost">تصدير Excel</button></div>' +
      chips + card('قائمة الحجوزات', 'الأسبوع ده · غيّر الحالة من القائمة', table) +
      card('تقويم الأسبوع', 'الأيام المشرّطة مفيهاش مواعيد · الأحمر مقفول', weekCalendar());
  };

  function weekCalendar() {
    var days = [['السبت', 28], ['الأحد', 29], ['الاتنين', 30], ['التلات', 1], ['الأربع', 2], ['الخميس', 3], ['الجمعة', 4]];
    var open = { 'الأحد': true, 'التلات': true, 'الأربع': true };
    var hours = ['3:00', '4:00', '5:00', '6:00', '7:00'];
    var slots = {};
    S.bookings.forEach(function (b) {
      if (b.status === 'cancelled') return;
      var d = b.day.split(' ')[0], h = b.time.split(':')[0] + ':00';
      var key = d + '|' + h; (slots[key] = slots[key] || []).push(b);
    });
    var html = '<div class="table-wrap"><div class="week"><div class="hd"></div>' + days.map(function (d) { return '<div class="hd">' + d[0] + '<b class="num">' + d[1] + '</b></div>'; }).join('');
    hours.forEach(function (h) {
      html += '<div class="hr num">' + h + '</div>';
      days.forEach(function (d) {
        var cls = open[d[0]] ? '' : 'off';
        if (d[0] === 'الأربع' && h === '7:00') cls = 'closed';
        var inner = (slots[d[0] + '|' + h] || []).map(function (b) {
          return '<span class="slot' + (b.branch === 'online' ? ' online' : '') + '">' + b.time + ' ' + b.name + '</span>';
        }).join('');
        html += '<div class="' + cls + '">' + inner + '</div>';
      });
    });
    return html + '</div></div>';
  }

  views.leads = function () {
    var lanes = S.stages.map(function (st) {
      var items = S.leads.filter(function (l) { return l.stage === st.id; });
      return '<div class="lane glass" data-stage="' + st.id + '"><div class="lane-head"><b>' + st.label + '</b><span class="pill neutral num">' + items.length + '</span></div>' +
        items.map(leadCard).join('') + '</div>';
    }).join('');
    return intro('العملاء', 'كل عميل من أول رسالة لحد المتابعة بعد العملية. اسحب الكارت بين المراحل، وعلى الموبايل استخدم الأسهم.') +
      '<div class="chips"><button class="chip" aria-pressed="true">كل المصادر</button><button class="chip" aria-pressed="false">Meta Ads</button><button class="chip" aria-pressed="false">نور</button><button class="chip" aria-pressed="false">بحث جوجل</button><button class="chip" aria-pressed="false">TikTok</button><button class="chip" aria-pressed="false">إحالة</button></div>' +
      '<div class="board" id="board">' + lanes + '</div>' +
      '<div class="grid">' + card('ملف العميل', 'منى س. · مثال', '<div class="list">' +
        '<div class="list-row"><div class="grow"><b>جت من إعلان «الفيزر · نوفمبر»</b><small>Meta Ads · 14 نوفمبر</small></div><span class="tag">المصدر</span></div>' +
        '<div class="list-row"><div class="grow"><b>سألت نور عن التكلفة والتعافي</b><small>واتساب · 14 نوفمبر · 6 رسايل</small></div><span class="tag">نور</span></div>' +
        '<div class="list-row"><div class="grow"><b>حجزت كشف طنطا الأحد 29</b><small>من الموقع · اتأكد على واتساب</small></div>' + pill('confirmed') + '</div>' +
        '<div class="list-row"><div class="grow"><b>مهمة: كلمها بعد الكشف بـ 3 أيام</b><small>الاستقبال · تذكير على تليجرام</small></div><span class="pill warn">مهمة</span></div></div>', 'span-7') +
        card('عملاء مستنيين رد', 'أقدم من ساعة', '<div class="list">' + S.leads.slice(1, 4).map(function (l) {
          return '<div class="list-row"><span class="avatar">' + l.name.charAt(0) + '</span><div class="grow"><b>' + l.name + ' · ' + l.interest + '</b><small>' + l.source + ' · ' + l.last + '</small></div><button class="btn btn-ghost btn-sm">رد</button></div>';
        }).join('') + '</div>', 'span-5') + '</div>';
  };

  function leadCard(l) {
    return '<div class="lead" draggable="true" data-name="' + l.name + '"><b>' + l.name + '</b><div class="meta"><span class="tag">' + l.interest + '</span><span class="tag">' + l.source + '</span></div>' +
      '<div class="foot"><span>' + l.owner + '</span><span>' + l.last + '</span></div>' +
      '<div class="move"><button class="btn btn-ghost btn-sm" data-move="-1" aria-label="المرحلة اللي قبل">→</button><button class="btn btn-ghost btn-sm" data-move="1" aria-label="المرحلة اللي بعد">←</button></div></div>';
  }

  views.noor = function () {
    var chat = '<div class="chat">' + S.noorChat.map(function (m) { return '<div class="msg ' + m[0] + '">' + m[1] + '<small class="num">' + m[2] + '</small></div>'; }).join('') + '</div>';
    return intro('نور', 'المساعدة الذكية على الموقع وواتساب. نفس المعرفة ونفس المواعيد من Notion، فاللي تغيره هنا يوصل للاتنين.') +
      '<div class="grid">' +
      card('الإعدادات', '', toggleRow('noorSite', 'نور على الموقع', 'زرار «عندك سؤال؟» في كل الصفحات', true) +
        toggleRow('noorBook', 'نور تحجز مباشرة', 'تعرض أقرب ميعاد وتسجل الحجز', true) +
        toggleRow('noorPrice', 'نور تقول أسعار تقريبية', 'متفق إن الأسعار ما تتقالش قبل الكشف', false) +
        '<div class="fields" style="margin-top:14px">' + field('noorHello', 'رسالة الترحيب', 'أهلاً بيك، أنا نور من عيادات د. محمد الغزالي. أقدر أساعدك في إيه؟', '', 'area') +
        field('noorConsent', 'نص شاشة الموافقة', 'المحادثة دي بتتحفظ عشان نقدر نساعدك. ما تبعتش صور خاصة هنا.', '', 'area') + '</div>', 'span-6') +
      card('آخر محادثة', 'من الموقع · منى س.', chat + '<div style="display:flex;gap:8px;margin-top:12px;flex-wrap:wrap"><button class="btn btn-ink btn-sm">حوّلها لعميل في الـ CRM</button><button class="btn btn-ghost btn-sm">الرد كان كويس</button><button class="btn btn-ghost btn-sm">محتاج تعديل</button></div>', 'span-6') +
      card('الأسئلة المقترحة للزائر', 'بتظهر كأزرار فوق خانة الكتابة', '<div class="item-list sortable">' +
        ['أقرب ميعاد كشف إمتى؟', 'التعافي بعد الفيزر بياخد قد إيه؟', 'ينفع أكشف أونلاين من برة مصر؟', 'الفروع فين؟'].map(function (q) {
          return '<div class="item" draggable="true"><span class="grip">' + icon('grip') + '</span><div class="grow"><b>' + q + '</b></div><button class="icon-btn" aria-label="حذف" style="width:32px;height:32px">' + icon('x') + '</button></div>';
        }).join('') + '</div>', 'span-6') +
      card('تحويل لموظف', 'نور بتسيب المحادثة للاستقبال لما', toggleRow('noorH1', 'المريض يطلب سعر نهائي', '', true) + toggleRow('noorH2', 'شكوى أو كلمة زعل', '', true) + toggleRow('noorH3', 'سؤال طبي بعد العملية', 'بيتبعت للدكتور على تليجرام', true), 'span-6') +
      '</div>';
  };

  var contentTab = 'hero';
  views.content = function () {
    var tabs = [['hero', 'الواجهة'], ['counters', 'العدادات'], ['specialties', 'التخصصات'], ['reels', 'الريلز'], ['results', 'النتائج'], ['doctor', 'عن الدكتور'], ['footer', 'الفوتر'], ['articles', 'المقالات']];
    var tabBar = '<div class="tabs" role="tablist">' + tabs.map(function (t) {
      return '<button class="tab" role="tab" data-tab="' + t[0] + '" aria-selected="' + (t[0] === contentTab ? 'true' : 'false') + '">' + t[1] + '</button>';
    }).join('') + '</div>';
    return intro('محتوى الموقع', 'كل نص وصورة وريل على الموقع. التعديل بيتحفظ مسودة وبيظهر في المعاينة جنبك قبل ما تنشر.') + tabBar +
      '<div class="editor"><div id="contentPane" style="display:flex;flex-direction:column;gap:20px;min-width:0">' + contentPane(contentTab) + '</div>' + phonePreview() + '</div>';
  };

  function contentPane(tab) {
    if (tab === 'hero') {
      return card('الواجهة', 'أول حاجة الزائر بيشوفها', '<div class="fields">' +
        field('heroEyebrow', 'السطر الصغير فوق العنوان', 'مدرس واستشاري جراحات التجميل بكلية الطب', '') +
        field('heroTitle', 'العنوان', 'جمال طبيعي يشبهك', 'بيظهر كلمة كلمة بتأثير الـ blur') + '</div>' +
        '<div class="fields" style="margin-top:14px">' + field('heroText', 'النص', 'د. محمد الغزالي. جراحات تجميل بخطة واضحة من أول كشف لحد آخر متابعة، في طنطا والتجمع الخامس وأونلاين.', '', 'area') + '</div>' +
        '<div class="fields" style="margin-top:14px">' + field('heroCta', 'نص زرار الحجز', 'احجز كشف', '') + field('heroCta2', 'الزرار التاني', 'شوف النتائج', '') + '</div>' +
        '<div style="display:flex;gap:10px;align-items:center;margin-top:16px;flex-wrap:wrap"><span class="thumb">' + icon('image') + '</span><div class="grow" style="flex:1;min-width:160px"><b style="font-weight:400">صورة الخلفية</b><br><small class="muted">صور العيادة الحقيقية بس · بتتفحص قبل الرفع</small></div><button class="btn btn-ghost btn-sm">غيّر الصورة</button></div>');
    }
    if (tab === 'counters') {
      return card('العدادات', 'أرقام حقيقية بس. الرقم اللي مش متأكد منه اخفيه', '<div class="item-list sortable">' + S.counters.map(function (c, i) {
        return '<div class="item" draggable="true"><span class="grip">' + icon('grip') + '</span><input class="num" data-dirty data-counter="' + i + '" value="' + c.value + '" style="width:64px;height:36px;border-radius:10px;border:1px solid var(--line);background:transparent;text-align:center" aria-label="الرقم">' +
          '<input data-dirty value="' + c.suffix + '" style="width:40px;height:36px;border-radius:10px;border:1px solid var(--line);background:transparent;text-align:center" aria-label="اللاحقة">' +
          '<input data-dirty data-counter-label="' + i + '" value="' + c.label + '" style="flex:1;min-width:0;height:36px;border-radius:10px;border:1px solid var(--line);background:transparent;padding:0 10px" aria-label="العنوان">' + sw('counter' + i, c.visible) + '</div>';
      }).join('') + '</div><button class="btn btn-ghost btn-sm" style="margin-top:12px">' + icon('plus') + 'عداد جديد</button>');
    }
    if (tab === 'specialties') {
      return card('عجلة التخصصات', 'اسحب لتغيير الترتيب في العجلة · العمليات نفسها جوه كل تخصص', '<div class="item-list sortable">' + S.specialties.map(function (s, i) {
        return '<div class="item" draggable="true"><span class="grip">' + icon('grip') + '</span><span class="thumb">' + icon('image') + '</span><div class="grow"><b>' + s.name + '</b><small><span class="ltr">' + s.term + '</span> · ' + s.procedures + ' عمليات</small></div><button class="btn btn-ghost btn-sm">العمليات</button>' + sw('spec' + i, s.visible) + '</div>';
      }).join('') + '</div>') +
      card('إحساس العجلة', '', toggleRow('dialSound', 'صوت التكة', 'بيشتغل بعد أول لمسة من الزائر', true) + toggleRow('dialHaptic', 'الاهتزاز على الموبايل', '', true));
    }
    if (tab === 'reels') {
      return cardWithAction('الريلز', 'فيديو 9:16 · الزرار تحت كل ريل بيحجز العملية المرتبطة', '<button class="btn btn-book btn-sm">' + icon('plus') + 'ريل جديد</button>',
        '<div class="item-list sortable">' + S.reels.map(function (r, i) {
          return '<div class="item" draggable="true"><span class="grip">' + icon('grip') + '</span><span class="thumb tall">' + icon('play') + '</span><div class="grow"><b>' + r.title + '</b><small>' + r.source + ' · ' + r.procedure + ' · <span class="num">' + fmt(r.views) + '</span> مشاهدة · <span class="num">' + r.bookings + '</span> حجز</small></div>' + sw('reel' + i, true) + '</div>';
        }).join('') + '</div>') +
        card('مصدر الريلز', '', '<div class="fields">' + field('reelLink', 'الصق رابط إنستجرام أو تيك توك أو يوتيوب', '', 'الغلاف والعنوان بيتسحبوا تلقائياً') + '</div>' + toggleRow('reelAuto', 'اسحب أي ريل جديد من @ghazaly.clinic كمسودة', 'المرحلة 2 · محتاج ربط Instagram', false));
    }
    if (tab === 'results') {
      return card('قبل وبعد', 'الصورة ما تتنشرش من غير موافقة سارية، وبتتشال لوحدها لما الموافقة تنتهي', '<div class="item-list">' + S.results.map(function (r) {
        var state = !r.approved ? '<span class="pill neutral">مستنية موافقة</span>' : (r.consentUntil < '2026-12-31' ? '<span class="pill warn">الموافقة بتخلص قريب</span>' : '<span class="pill ok">منشورة</span>');
        return '<div class="item"><span class="thumb blurred">' + icon('image') + '</span><span class="thumb blurred">' + icon('image') + '</span><div class="grow"><b>' + r.procedure + '</b><small>' + r.branch + (r.consentUntil ? ' · الموافقة لحد <span class="num">' + r.consentUntil + '</span>' : ' · لسه ما اتبعتش لينك الموافقة') + '</small></div>' + state + '</div>';
      }).join('') + '</div><div style="display:flex;gap:8px;margin-top:12px;flex-wrap:wrap"><button class="btn btn-book btn-sm">' + icon('plus') + 'حالة جديدة</button><button class="btn btn-ghost btn-sm">ابعت لينك موافقة للمريض</button></div>') +
        card('بوابة الموافقة على الموقع', 'الكلام اللي بيظهر قبل ما الزائر يشوف الصور', field('gateText', '', 'الصور دي لحالات حقيقية وبموافقة أصحابها. ممكن تكون حساسة لبعض الناس. عايز تشوفها؟', '', 'area') +
          toggleRow('autoBlur', 'تغبيش تلقائي لحد ما الزائر يوافق', '', true) + toggleRow('exif', 'مسح بيانات المكان من الصور', '', true));
    }
    if (tab === 'doctor') {
      return card('عن الدكتور', '', '<div class="fields">' + field('drTitle', 'اللقب الرسمي', 'مدرس واستشاري جراحات التجميل بكلية الطب', '') + field('drName', 'الاسم', 'د. محمد الغزالي', '') + '</div>' +
        '<div class="fields" style="margin-top:14px">' + field('drBio', 'النبذة', '[النبذة الرسمية لسه مستنينها من الدكتور]', '', 'area') + '</div>' +
        '<div class="fields" style="margin-top:14px">' + field('drQual', 'المؤهلات والعضويات', '[سطر لكل مؤهل]', '', 'area') + '</div>');
    }
    if (tab === 'footer') {
      return card('الفوتر', '', '<div class="fields">' + field('fAsk', 'السؤال الكبير', 'عندك سؤال قبل ما تحجز؟', '') + field('fWa', 'واتساب', '+20 104 437 8856', '') + '</div>' +
        '<div class="fields" style="margin-top:14px">' + field('fIg', 'إنستجرام', '@ghazaly.clinic', '') + field('fTt', 'تيك توك', '@ghazaly.clinic', '') + field('fYt', 'يوتيوب', '@ghazaly.clinic', '') + field('fFb', 'فيسبوك', 'facebook.com/Ghazaly.Clinics', '') + '</div>' +
        '<div class="fields" style="margin-top:14px">' + field('fSlogan', 'الشعار', 'Be Natural, Be True', 'بيظهر بخط Bodoni مائل') + '</div>');
    }
    return cardWithAction('المقالات', 'مسودة · مجدولة · منشورة', '<button class="btn btn-book btn-sm">' + icon('plus') + 'مقال جديد</button>', '<div class="list">' +
      [['إزاي تختار بين الفيزر وشفط الدهون العادي', 'منشور', 'ok', '12 نوفمبر'], ['أسئلة قبل تجميل الأنف', 'مجدول', 'info', '30 نوفمبر 10:00 ص'], ['التعافي بعد شد البطن يوم بيوم', 'مسودة', 'neutral', 'فريق المحتوى']].map(function (a) {
        return '<div class="list-row"><div class="grow"><b>' + a[0] + '</b><small>' + a[3] + '</small></div><span class="pill ' + a[2] + '">' + a[1] + '</span></div>';
      }).join('') + '</div>');
  }

  function phonePreview() {
    return '<aside class="phone" aria-label="معاينة"><div class="phone-screen"><div class="pv-hero"><small id="pvEyebrow">مدرس واستشاري جراحات التجميل بكلية الطب</small><h3 id="pvTitle">جمال طبيعي يشبهك</h3>' +
      '<p id="pvText">د. محمد الغزالي. جراحات تجميل بخطة واضحة من أول كشف لحد آخر متابعة، في طنطا والتجمع الخامس وأونلاين.</p><span class="btn btn-book" id="pvCta">احجز كشف</span></div>' +
      '<div class="pv-counters" id="pvCounters">' + S.counters.map(function (c) { return '<div><b class="num">' + c.value + c.suffix + '</b><small>' + c.label + '</small></div>'; }).join('') + '</div>' +
      '<div class="pv-rail">' + S.reels.slice(0, 3).map(function (r) { return '<div class="pv-reel">' + r.procedure + '</div>'; }).join('') + '</div>' +
      '<div class="pv-nav glass"><i></i><i></i><span></span><i></i><i></i></div></div>' +
      '<div class="phone-label"><span>معاينة حية · موبايل</span><span>المسودة</span></div></aside>';
  }

  views.schedule = function () {
    var cards = S.branches.map(function (b) {
      var days = S.dayNames.map(function (d) {
        var hrs = b.days[d[0]];
        return '<div class="day-row"><span>' + d[1] + '</span><span class="hrs num' + (hrs ? '' : ' off') + '">' + (hrs || 'مفيش') + '</span>' + sw(b.id + d[0], !!hrs) + '</div>';
      }).join('');
      return '<section class="card glass"><div class="card-head"><div><h2>' + b.name + '</h2><p>' + b.hospital + '</p></div><span class="pill ' + (b.online ? 'info' : 'gold') + '">' + (b.online ? 'أونلاين' : 'عيادة') + '</span></div>' +
        days + '<div class="fields" style="margin-top:12px">' + field(b.id + 'Fee', 'سعر الكشف (ج)', b.fee, '', 'number') + field(b.id + 'Rate', 'كشوفات في الساعة', b.perHour, '', 'number') + '</div></section>';
    }).join('');

    var closures = '<div class="list">' + S.closures.map(function (c) {
      return '<div class="list-row"><div class="time-chip num"><b>' + c.from.slice(8) + '</b><br><small>' + c.from.slice(5, 7) + '</small></div><div class="grow"><b>' + c.note + '</b><small>' + c.branch + ' · <span class="num">' + c.from + (c.to !== c.from ? ' → ' + c.to : '') + '</span></small></div><span class="pill danger">مقفول</span></div>';
    }).join('') + '</div>';

    return intro('الفروع والمواعيد', 'المواعيد والإجازات والأسعار بتتكتب في Notion مباشرة. نور على واتساب والموقع بيشوفوا التغيير في نفس اللحظة.') +
      '<div class="branch-cards">' + cards + '</div>' +
      '<div class="grid">' + cardWithAction('الإجازات والأيام المقفولة', 'بتختفي من الحجز تلقائياً', '<button class="btn btn-book btn-sm" data-open="closure">' + icon('plus') + 'اقفل يوم</button>', closures, 'span-7') +
      card('قواعد أقرب ميعاد', '', '<div class="fields">' + field('horizon', 'يظهر لحد كام يوم قدام', 21, '', 'number') + field('cutoff', 'آخر حجز لنفس اليوم قبلها بـ (ساعة)', 2, '', 'number') + '</div>' +
        toggleRow('waitlist', 'قائمة انتظار لما اليوم يتملى', 'لو حد ألغى، أول واحد في القائمة يوصله عرض على واتساب', true), 'span-5') + '</div>';
  };

  views.appearance = function () {
    var tokens = [['الخلفية', '--bg'], ['الكتابة', '--ink'], ['لون الحجز', '--accent'], ['الكتابة الهادية', '--muted'], ['الخلفية التانية', '--bg2'], ['زرار أساسي', '--btn-bg']];
    var swatches = '<div class="swatches">' + tokens.map(function (t) {
      return '<div class="swatch"><i style="background:var(' + t[1] + ')"></i><div><b>' + t[0] + '</b><small class="ltr">' + t[1] + '</small></div></div>';
    }).join('') + '</div>';
    var sections = ['الواجهة', 'العدادات', 'عجلة التخصصات', 'الريلز', 'النتائج', 'الفروع', 'عن الدكتور', 'الفوتر'];
    return intro('المظهر والهوية', 'الألوان والخطوط والزجاج وترتيب الأقسام. أي لون بتختاره بيتفحص تباينه في الوضعين قبل ما يتحفظ.') +
      '<div class="grid">' +
      card('الألوان', 'لكل لون قيمة للفاتح وقيمة للغامق', swatches + '<div class="contrast" style="margin-top:14px"><span class="pill ok">تباين 7.2:1 في الفاتح</span><span class="pill ok">تباين 9.8:1 في الغامق</span></div>', 'span-7') +
      card('الوضع', '', '<div style="display:flex;flex-direction:column;gap:14px"><div><small class="muted">الوضع الافتراضي للزائر</small><div class="seg" style="margin-top:8px" id="modeSeg"><button aria-pressed="true">تلقائي حسب الجهاز</button><button aria-pressed="false">فاتح</button><button aria-pressed="false">غامق</button></div></div>' +
        toggleRow('themeBtn', 'زرار القمر والشمس', 'الزائر يبدّل بنفسه', true) +
        '<label class="field"><span>شدة الزجاج (Blur)</span><input type="range" class="range" min="8" max="32" value="22" id="blur" data-dirty></label>' +
        toggleRow('motion', 'الحركات', 'بتقف تلقائياً لو الزائر مفعّل تقليل الحركة', true) + '</div>', 'span-5') +
      card('ترتيب أقسام الرئيسية', 'اسحب للترتيب · اقفل أي قسم مش عايزه يظهر', '<div class="item-list sortable">' + sections.map(function (s, i) {
        return '<div class="item" draggable="true"><span class="grip">' + icon('grip') + '</span><div class="grow"><b>' + s + '</b></div>' + sw('sec' + i, true) + '</div>';
      }).join('') + '</div>', 'span-6') +
      card('الخطوط واللوجو', '', '<div class="list"><div class="list-row"><div class="grow"><b>Alexandria</b><small>العربي · أوزان 200 لـ 500</small></div><span class="tag">أساسي</span></div>' +
        '<div class="list-row"><div class="grow"><b class="serif">Be Natural, Be True</b><small>Bodoni Moda Italic · للشعار بس</small></div><span class="tag">مميز</span></div>' +
        '<div class="list-row"><span class="thumb"><img class="only-light" src="logo-black" alt="" style="max-height:24px"><img class="only-dark" src="logo-white" alt="" style="max-height:24px"></span><div class="grow"><b>اللوجو</b><small>نسخة بيضا للغامق وسودا للفاتح</small></div><button class="btn btn-ghost btn-sm">غيّر</button></div></div>' +
        toggleRow('banner', 'شريط إعلان فوق الصفحة', 'لعرض أو إجازة · بتاريخ بداية ونهاية', false), 'span-6') +
      '</div>';
  };

  views.seo = function () {
    var pages = [['الرئيسية', '/', 'عيادات د. محمد الغزالي لجراحات التجميل · طنطا والتجمع', 'ok'], ['شفط الدهون بالفيزر', '/procedures/vaser', 'شفط الدهون بالفيزر في طنطا والتجمع الخامس', 'ok'],
      ['تجميل الأنف', '/procedures/rhinoplasty', 'تجميل الأنف بتقنية Piezo', 'warn'], ['الفروع', '/branches', '', 'danger']];
    var rows = pages.map(function (p) {
      var st = { ok: ['كامل', 'ok'], warn: ['الإنجليزي ناقص', 'warn'], danger: ['من غير وصف', 'danger'] }[p[3]];
      return '<tr><td><b style="font-weight:400">' + p[0] + '</b><br><small class="muted ltr">' + p[1] + '</small></td><td>' + (p[2] || '<span class="muted">—</span>') + '</td><td><span class="pill ' + st[1] + '">' + st[0] + '</span></td><td><button class="btn btn-ghost btn-sm">عدّل</button></td></tr>';
    }).join('');
    return intro('السيو واللغات', 'العنوان والوصف وصورة المشاركة لكل صفحة، بالعربي والإنجليزي. خريطة الموقع بتتعمل لوحدها.') +
      card('الصفحات', '', '<div class="table-wrap"><table><thead><tr><th>الصفحة</th><th>عنوان جوجل</th><th>الحالة</th><th></th></tr></thead><tbody>' + rows + '</tbody></table></div>') +
      '<div class="grid">' + card('إعادة التوجيه', 'للروابط القديمة', '<div class="list"><div class="list-row"><div class="grow"><b class="ltr">/vaser-tanta</b><small class="ltr">→ /procedures/vaser</small></div><span class="tag">301</span></div></div><button class="btn btn-ghost btn-sm" style="margin-top:10px">' + icon('plus') + 'رابط جديد</button>', 'span-6') +
      card('بيانات جوجل', '', toggleRow('schema', 'Schema للدكتور والعيادة والفروع', 'بيساعد يظهر الفرع والمواعيد في نتايج جوجل', true) + toggleRow('sitemap', 'خريطة الموقع تلقائي', '', true) + toggleRow('enSite', 'النسخة الإنجليزي', '', true), 'span-6') + '</div>';
  };

  views.marketing = function () {
    var pixels = S.pixels.map(function (p, i) {
      return '<div class="item"><div class="grow"><b>' + p.name + '</b><small class="ltr">' + (p.id || 'الصق الـ ID') + '</small></div>' + sw('px' + i, p.on) + '</div>';
    }).join('');
    var events = '<div class="list">' + S.events.map(function (e) {
      return '<div class="list-row"><div class="grow"><b>' + e[1] + '</b><small class="ltr">' + e[0] + '</small></div><span class="pill ok">بيتبعت</span></div>';
    }).join('') + '</div>';
    return intro('التسويق والحملات', 'أكواد التتبع، روابط الحملات، العروض والنوافذ. كل حجز بيتسجل معاه الحملة اللي جابته.') +
      '<div class="grid">' +
      card('أكواد التتبع', 'الصق الـ ID بس · من غير ما تلمس الكود', '<div class="item-list">' + pixels + '</div>', 'span-6') +
      card('الأحداث اللي بتتبعت', 'للبكسل ومن السيرفر (CAPI)', events, 'span-6') +
      card('مولّد روابط الحملات', 'UTM', '<div class="fields">' + field('utmSrc', 'المصدر', 'facebook', '') + field('utmCamp', 'الحملة', 'vaser-nov', '') + field('utmContent', 'الإعلان', 'reel-1', '') + '</div>' +
        '<div class="item" style="margin-top:12px"><div class="grow"><small class="ltr" id="utmOut">/procedures/vaser?utm_source=facebook&utm_campaign=vaser-nov&utm_content=reel-1</small></div><button class="btn btn-ink btn-sm" id="copyUtm">انسخ</button></div>', 'span-7') +
      card('العروض والنوافذ', '', toggleRow('offer1', 'عرض كشف أونلاين لبرة مصر', 'لحد 31 ديسمبر · بيظهر في صفحة الكشف أونلاين', true) + toggleRow('popup1', 'نافذة «عندك سؤال؟» بعد 40 ثانية', 'صفحات العمليات بس', false) + toggleRow('ab1', 'اختبار A/B لنص زرار الحجز', '«احجز كشف» ضد «اعرف أقرب ميعاد»', false), 'span-5') +
      '</div>';
  };

  views.reports = function () {
    var reels = '<div class="table-wrap"><table><thead><tr><th>الريل</th><th>المصدر</th><th>مشاهدات</th><th>حجوزات</th><th>حجز لكل 1000</th></tr></thead><tbody>' +
      S.reels.slice().sort(function (a, b) { return b.bookings / b.views - a.bookings / a.views; }).map(function (r) {
        return '<tr><td>' + r.title + '</td><td><span class="tag">' + r.source + '</span></td><td class="num">' + fmt(r.views) + '</td><td class="num">' + r.bookings + '</td><td class="num">' + (r.bookings / r.views * 1000).toFixed(1) + '</td></tr>';
      }).join('') + '</tbody></table></div>';
    return intro('التقارير', 'إيه اللي بيجيب حجوزات فعلاً. التقرير الأسبوعي بيتبعت على تليجرام كل أحد الصبح.') +
      '<div class="chips"><button class="chip" aria-pressed="false">7 أيام</button><button class="chip" aria-pressed="true">30 يوم</button><button class="chip" aria-pressed="false">3 شهور</button><button class="chip" aria-pressed="false">كل الفروع</button></div>' +
      '<div class="grid">' + card('مصادر الحجوزات', '', sourcesBars(), 'span-6') +
      card('أداء الفروع', 'حجوزات · حضور', '<div class="list">' + [['طنطا', 92, '84%'], ['التجمع الخامس', 47, '77%'], ['أونلاين', 25, '92%']].map(function (b) {
        return '<div class="list-row"><div class="grow"><b>' + b[0] + '</b></div><span class="num">' + b[1] + ' حجز</span><span class="pill ok num">' + b[2] + '</span></div>';
      }).join('') + '</div>', 'span-6') +
      card('الريلز اللي بتجيب حجوزات', 'مترتبة بالحجز لكل 1000 مشاهدة', reels, 'span-12') + '</div>';
  };

  views.integrations = function () {
    var label = { ok: ['متصل', 'ok'], warn: ['محتاج انتباه', 'warn'], off: ['مش متصل', 'neutral'] };
    var cards = S.integrations.map(function (it, i) {
      var st = label[it.state];
      return '<div class="int glass"><div class="int-top"><span class="int-logo ltr">' + it.logo + '</span><div><b>' + it.key + '</b><small>' + it.group + '</small></div><span class="pill ' + st[1] + '" style="margin-inline-start:auto">' + st[0] + '</span></div>' +
        '<p>' + it.text + '</p><div class="int-foot"><span>' + it.detail + '</span>' +
        (it.state === 'off' ? '<button class="btn btn-ghost btn-sm">اربط</button>' : '<button class="btn btn-ghost btn-sm" data-test="' + i + '">اختبر</button>') + '</div></div>';
    }).join('');
    return intro('التكاملات', 'كل منصة مربوطة ليها كارت. المفاتيح بتتحط مرة واحدة ومتشفرة على السيرفر، وما بتظهرش تاني.') +
      '<div class="int-grid">' + cards + '</div>';
  };

  views.notifications = function () {
    var templates = [['تأكيد الحجز', 'أهلاً {الاسم}، حجزك اتأكد يوم {اليوم} الساعة {الساعة} في {الفرع}. العنوان: {الخريطة}'],
      ['تذكير قبلها بيوم', 'فكرة بس يا {الاسم}: ميعادك بكرة الساعة {الساعة} في {الفرع}. لو هتتأخر ابعتلنا هنا.'],
      ['متابعة بعد العملية · اليوم 7', 'إزيك يا {الاسم}؟ النهارده أسبوع من العملية. ابعتلنا لو عندك أي سؤال، والدكتور هيرد.']];
    return intro('الإشعارات والرسائل', 'قوالب واتساب للمرضى وإشعارات تليجرام للفريق. الكلمات بين { } بتتملى تلقائياً.') +
      '<div class="grid">' + card('قوالب واتساب', 'بتتبعت من رقم العيادة عن طريق n8n', '<div style="display:flex;flex-direction:column;gap:14px">' + templates.map(function (t, i) {
        return field('tpl' + i, t[0], t[1], '', 'area');
      }).join('') + '</div>', 'span-7') +
      card('تليجرام للفريق', 'مين يستلم إيه', toggleRow('tg1', 'حجز جديد', 'جروب الاستقبال', true) + toggleRow('tg2', 'إلغاء أو تأجيل', 'جروب الاستقبال', true) + toggleRow('tg3', 'عميل مهم (عملية متحددة)', 'أحمد', true) + toggleRow('tg4', 'تكامل وقف', 'أحمد', true) + toggleRow('tg5', 'التقرير الأسبوعي', 'أحمد والدكتور · الأحد 9 ص', true), 'span-5') + '</div>';
  };

  views.team = function () {
    var rows = S.team.map(function (m) {
      return '<tr><td><div class="who"><span class="avatar">' + m.name.charAt(0) + '</span><b>' + m.name + '</b></div></td><td><span class="pill gold">' + m.role + '</span></td><td>' + m.scope + '</td><td>' + (m.twofa ? '<span class="pill ok">مفعّل</span>' : '<span class="pill neutral">مش مفعّل</span>') + '</td></tr>';
    }).join('');
    var audit = '<div class="list">' + S.audit.map(function (a) {
      return '<div class="list-row"><span class="avatar">' + a[0].charAt(0) + '</span><div class="grow"><b>' + a[1] + '</b><small>' + a[0] + ' · ' + a[2] + '</small></div><button class="btn btn-ghost btn-sm">رجّع</button></div>';
    }).join('') + '</div>';
    return intro('الفريق والصلاحيات', 'كل دور شايف اللي محتاجه بس. التسويق مثلاً بيشوف أرقام الحملات من غير أرقام تليفونات المرضى.') +
      cardWithAction('المستخدمين', '', '<button class="btn btn-book btn-sm">' + icon('plus') + 'ادعُ حد</button>', '<div class="table-wrap"><table><thead><tr><th>الاسم</th><th>الدور</th><th>يقدر يعمل</th><th>رمز التحقق</th></tr></thead><tbody>' + rows + '</tbody></table></div>') +
      '<div class="grid">' + card('سجل التعديلات', 'أي تعديل يرجع بضغطة', audit, 'span-7') +
        card('الأمان', '', toggleRow('2fa', 'رمز تحقق إجباري للمدير والدكتور', '', true) + toggleRow('idle', 'خروج تلقائي بعد 30 دقيقة', '', true) + toggleRow('exportLog', 'تسجيل أي تصدير لبيانات المرضى', '', true), 'span-5') + '</div>';
  };

  views.settings = function () {
    return intro('الإعدادات العامة', 'بيانات العيادة والصفحات القانونية والصيانة والنسخ الاحتياطي.') +
      '<div class="grid">' + card('بيانات العيادة', '', '<div class="fields">' + field('cName', 'الاسم', 'عيادات د. محمد الغزالي', '') + field('cWa', 'واتساب', '+20 104 437 8856', '') + field('cHours', 'ساعات الرد', 'كل يوم من 10 ص لـ 10 م', '') + '</div>', 'span-7') +
      card('الصيانة', '', toggleRow('maint', 'وضع الصيانة', 'الزائر يشوف رسالة وزرار واتساب بس', false), 'span-5') +
      card('الصفحات القانونية', '', '<div class="list">' + ['سياسة الخصوصية', 'الشروط والأحكام', 'سياسة الموافقة على نشر الصور'].map(function (p) {
        return '<div class="list-row"><div class="grow"><b>' + p + '</b><small>آخر تعديل من شهر</small></div><button class="btn btn-ghost btn-sm">عدّل</button></div>';
      }).join('') + '</div>', 'span-7') +
      card('النسخ الاحتياطي', 'كل يوم 3 الفجر', '<div class="list"><div class="list-row"><div class="grow"><b>آخر نسخة</b><small class="num">النهارده 3:00 ص · 184 MB</small></div><span class="pill ok">تمام</span></div></div><div style="display:flex;gap:8px;margin-top:10px"><button class="btn btn-ghost btn-sm">خد نسخة دلوقتي</button><button class="btn btn-ghost btn-sm">استرجاع</button></div>', 'span-5') + '</div>';
  };

  views.more = function () {
    return '<h2 style="font-size:24px;font-weight:200">كل الأقسام</h2><nav class="card glass more-sheet">' + navLinks() + '</nav>';
  };

  /* ---------- router ---------- */

  function current() { var h = location.hash.replace('#', ''); return views[h] ? h : 'overview'; }

  function render() {
    var id = current();
    var meta = FLAT.find(function (r) { return r.id === id; }) || { label: 'المزيد', group: '' };
    $('#view').innerHTML = '<div class="view">' + views[id]() + '</div>';
    $('#pageTitle').textContent = meta.label;
    $('#mobileTitle').textContent = meta.label;
    $('#crumbGroup').textContent = meta.group;
    $$('[data-route]').forEach(function (a) {
      if (a.getAttribute('data-route') === id) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    });
    window.scrollTo(0, 0);
    bindView(id);
  }

  /* ---------- interactions ---------- */

  var dirty = 0;
  function markDirty() {
    dirty += 1;
    $('#publishCount').textContent = dirty === 1 ? 'تعديل واحد' : fmt(dirty) + ' تعديلات';
    $('#publishBar').classList.add('show');
  }
  function clearDirty(message) { dirty = 0; $('#publishBar').classList.remove('show'); toast(message); }

  var toastTimer;
  function toast(text) {
    var t = $('#toast'); $('span', t).textContent = text; t.classList.add('show');
    clearTimeout(toastTimer); toastTimer = setTimeout(function () { t.classList.remove('show'); }, 2400);
  }

  function bindView(id) {
    var view = $('#view');

    $$('.switch', view).forEach(function (s) {
      s.addEventListener('click', function () { s.setAttribute('aria-checked', s.getAttribute('aria-checked') === 'true' ? 'false' : 'true'); markDirty(); });
    });
    $$('input[data-dirty],textarea[data-dirty]', view).forEach(function (el) { el.addEventListener('change', markDirty); });
    $$('.chips', view).forEach(function (group) {
      group.addEventListener('click', function (e) {
        var chip = e.target.closest('.chip'); if (!chip) return;
        $$('.chip', group).forEach(function (c) { c.setAttribute('aria-pressed', c === chip ? 'true' : 'false'); });
      });
    });
    $$('.seg', view).forEach(function (group) {
      group.addEventListener('click', function (e) {
        var b = e.target.closest('button'); if (!b) return;
        $$('button', group).forEach(function (c) { c.setAttribute('aria-pressed', c === b ? 'true' : 'false'); }); markDirty();
      });
    });
    $$('.sortable', view).forEach(makeSortable);

    if (id === 'bookings') bindBookings(view);
    if (id === 'leads') bindBoard(view);
    if (id === 'content') bindContent(view);
    if (id === 'integrations') bindIntegrations(view);
    if (id === 'marketing') bindUtm(view);
  }

  function bindBookings(view) {
    $('#bookingFilter').addEventListener('click', function (e) {
      var chip = e.target.closest('.chip'); if (!chip) return;
      var f = chip.getAttribute('data-f');
      $$('#bookingRows tr').forEach(function (tr) { tr.hidden = !(f === 'all' || tr.getAttribute('data-status') === f); });
    });
    $$('.status-select', view).forEach(function (sel) {
      sel.addEventListener('change', function () {
        var b = S.bookings[+sel.getAttribute('data-row')];
        b.status = sel.value;
        sel.className = 'status-select pill ' + S.statuses[sel.value].tone;
        sel.closest('tr').setAttribute('data-status', sel.value);
        toast('اتكتب في Notion · رسالة «' + S.statuses[sel.value].label + '» اتبعتت لـ ' + b.name);
      });
    });
  }

  function bindBoard(view) {
    var dragged = null;
    $$('.lead', view).forEach(function (card) {
      card.addEventListener('dragstart', function () { dragged = card; card.classList.add('dragging'); });
      card.addEventListener('dragend', function () { card.classList.remove('dragging'); });
    });
    $$('.lane', view).forEach(function (lane) {
      lane.addEventListener('dragover', function (e) { e.preventDefault(); lane.classList.add('drop-target'); });
      lane.addEventListener('dragleave', function () { lane.classList.remove('drop-target'); });
      lane.addEventListener('drop', function (e) {
        e.preventDefault(); lane.classList.remove('drop-target');
        if (dragged) moveLead(dragged.getAttribute('data-name'), lane.getAttribute('data-stage'));
      });
    });
    view.addEventListener('click', function (e) {
      var btn = e.target.closest('[data-move]'); if (!btn) return;
      var name = btn.closest('.lead').getAttribute('data-name');
      var lead = S.leads.find(function (l) { return l.name === name; });
      var idx = S.stages.findIndex(function (s) { return s.id === lead.stage; }) + (+btn.getAttribute('data-move'));
      if (idx >= 0 && idx < S.stages.length) moveLead(name, S.stages[idx].id);
    });
  }

  function moveLead(name, stage) {
    var lead = S.leads.find(function (l) { return l.name === name; });
    if (!lead || lead.stage === stage) return;
    lead.stage = stage;
    var label = S.stages.find(function (s) { return s.id === stage; }).label;
    render(); toast(name + ' اتنقل لـ «' + label + '»');
  }

  function bindContent(view) {
    $$('.tab', view).forEach(function (t) {
      t.addEventListener('click', function () { contentTab = t.getAttribute('data-tab'); render(); });
    });
    var link = function (inputId, previewId) {
      var input = $('#' + inputId, view), out = $('#' + previewId, view);
      if (input && out) input.addEventListener('input', function () { out.textContent = input.value; });
    };
    link('heroEyebrow', 'pvEyebrow'); link('heroTitle', 'pvTitle'); link('heroText', 'pvText'); link('heroCta', 'pvCta');
    $$('[data-counter],[data-counter-label]', view).forEach(function (input) {
      input.addEventListener('input', function () {
        var i = +(input.getAttribute('data-counter') || input.getAttribute('data-counter-label'));
        if (input.hasAttribute('data-counter')) S.counters[i].value = input.value; else S.counters[i].label = input.value;
        var tiles = $$('#pvCounters div', view);
        if (tiles[i]) tiles[i].innerHTML = '<b class="num">' + S.counters[i].value + S.counters[i].suffix + '</b><small>' + S.counters[i].label + '</small>';
      });
    });
  }

  function bindIntegrations(view) {
    $$('[data-test]', view).forEach(function (btn) {
      btn.addEventListener('click', function () {
        var it = S.integrations[+btn.getAttribute('data-test')];
        btn.textContent = 'بيختبر…';
        setTimeout(function () { btn.textContent = 'اختبر'; toast(it.state === 'ok' ? it.key + ' شغال تمام' : it.key + ': ' + it.detail); }, 900);
      });
    });
  }

  function bindUtm(view) {
    var ids = ['utmSrc', 'utmCamp', 'utmContent'];
    var update = function () {
      var v = ids.map(function (id) { return encodeURIComponent($('#' + id, view).value.trim()); });
      $('#utmOut', view).textContent = '/procedures/vaser?utm_source=' + v[0] + '&utm_campaign=' + v[1] + '&utm_content=' + v[2];
    };
    ids.forEach(function (id) { $('#' + id, view).addEventListener('input', update); });
    $('#copyUtm', view).addEventListener('click', function () {
      var text = $('#utmOut', view).textContent;
      var done = function () { toast('الرابط اتنسخ'); };
      if (navigator.clipboard) navigator.clipboard.writeText(text).then(done, done); else done();
    });
  }

  function makeSortable(list) {
    var dragged = null;
    list.addEventListener('dragstart', function (e) { dragged = e.target.closest('.item'); if (dragged) dragged.classList.add('dragging'); });
    list.addEventListener('dragend', function () { if (dragged) dragged.classList.remove('dragging'); dragged = null; markDirty(); });
    list.addEventListener('dragover', function (e) {
      e.preventDefault();
      var over = e.target.closest('.item'); if (!dragged || !over || over === dragged) return;
      var box = over.getBoundingClientRect();
      list.insertBefore(dragged, e.clientY > box.top + box.height / 2 ? over.nextSibling : over);
    });
  }

  /* ---------- sheets ---------- */

  var SHEETS = {
    booking: ['حجز يدوي', function () {
      return '<div style="display:flex;flex-direction:column;gap:14px">' +
        '<div class="seg" id="sheetBranch">' + S.branches.map(function (b, i) { return '<button aria-pressed="' + (i ? 'false' : 'true') + '">' + b.name + '</button>'; }).join('') + '</div>' +
        '<div class="chips">' + ['الأحد 29 · 3:30', 'الأحد 29 · 4:30', 'الأربع 2 · 3:00', 'الأربع 2 · 4:15'].map(function (s, i) { return '<button class="chip" aria-pressed="' + (i ? 'false' : 'true') + '">' + s + '</button>'; }).join('') + '</div>' +
        '<label class="field"><span>الاسم</span><input id="bkName" autocomplete="off"></label>' +
        '<label class="field"><span>الموبايل</span><input id="bkPhone" class="ltr" inputmode="tel" placeholder="01x xxxx xxxx"></label>' +
        '<label class="field"><span>العملية (اختياري)</span><select id="bkProc"><option>كشف عام</option><option>شفط الدهون بالفيزر</option><option>شد الوجه</option><option>تجميل الأنف</option></select></label>' +
        '<button class="btn btn-book" data-confirm="booking">سجّل الحجز وابعت تأكيد واتساب</button></div>';
    }],
    closure: ['اقفل يوم', function () {
      return '<div style="display:flex;flex-direction:column;gap:14px">' +
        '<div class="fields"><label class="field"><span>من</span><input id="clFrom" type="date" value="2026-12-31"></label><label class="field"><span>إلى</span><input id="clTo" type="date" value="2026-12-31"></label></div>' +
        '<label class="field"><span>الفرع</span><select id="clBranch"><option>كل الفروع</option>' + S.branches.map(function (b) { return '<option>' + b.name + '</option>'; }).join('') + '</select></label>' +
        '<label class="field"><span>رسالة للزائر</span><input id="clNote" value="العيادة مقفولة اليوم ده، اختار يوم تاني"></label>' +
        '<div class="alert info">' + icon('alert') + '<div><b>في حجز واحد في اليوم ده</b><small>هيوصله اعتذار على واتساب مع أقرب ميعاد بديل.</small></div></div>' +
        '<button class="btn btn-book" data-confirm="closure">اقفل اليوم</button></div>';
    }]
  };

  function openSheet(key) {
    var s = SHEETS[key]; if (!s) return;
    $('#sheetTitle').textContent = s[0];
    $('#sheetBody').innerHTML = s[1]();
    $$('#sheetBody .seg, #sheetBody .chips').forEach(function (group) {
      group.addEventListener('click', function (e) {
        var b = e.target.closest('button'); if (!b) return;
        $$('button', group).forEach(function (c) { c.setAttribute('aria-pressed', c === b ? 'true' : 'false'); });
      });
    });
    var wrap = $('#sheet'); wrap.classList.add('open'); wrap.setAttribute('aria-hidden', 'false');
  }
  function closeSheet() { var wrap = $('#sheet'); wrap.classList.remove('open'); wrap.setAttribute('aria-hidden', 'true'); }

  document.addEventListener('click', function (e) {
    var opener = e.target.closest('[data-open]');
    if (opener) { openSheet(opener.getAttribute('data-open')); return; }
    if (e.target.closest('[data-close]') || e.target === $('#sheet')) { closeSheet(); return; }
    var confirm = e.target.closest('[data-confirm]');
    if (confirm) {
      closeSheet();
      toast(confirm.getAttribute('data-confirm') === 'booking' ? 'الحجز اتسجل في Notion والتأكيد راح على واتساب' : 'اليوم اتقفل · نور والموقع شافوا التغيير');
    }
  });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeSheet(); });

  /* ---------- boot ---------- */

  $('#railNav').innerHTML = navLinks();
  $('#fab').addEventListener('click', function () { openSheet('booking'); });
  $('#publish').addEventListener('click', function () { clearDirty('اتنشر · الكاش اتمسح والموقع اتحدث'); });
  $('#discard').addEventListener('click', function () { clearDirty('رجعنا لآخر نسخة منشورة'); render(); });

  try { var saved = localStorage.getItem('gz-admin-theme'); if (saved === 'dark' || saved === 'light') root.setAttribute('data-theme', saved); } catch (e) {}
  $('#themeToggle').addEventListener('click', function () {
    var cur = root.getAttribute('data-theme') || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
    var next = cur === 'dark' ? 'light' : 'dark';
    root.setAttribute('data-theme', next);
    try { localStorage.setItem('gz-admin-theme', next); } catch (e) {}
  });

  window.addEventListener('hashchange', render);
  render();
})();
