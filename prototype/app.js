(function () {
  'use strict';

  var WA = 'https://wa.me/201044378856';

  var BRANCHES = {
    tanta: { label: 'طنطا', days: 'الأحد والأربعاء', hours: '3 إلى 6 مساءً', fee: '450 جنيه', place: 'شارع الاستاد، طنطا', weekdays: [0, 3],
      address: 'شارع الاستاد، أمام شارع 306، أعلى بيت الأسماك', map: 'https://maps.app.goo.gl/E5x9D1LdvD575Wd58', term: 'Tanta', photo: 'branch-tanta' },
    cairo: { label: 'التجمع الخامس', days: 'الثلاثاء', hours: '3 إلى 5 مساءً', fee: '600 جنيه', place: 'CMC Clinics، التجمع الخامس', weekdays: [2],
      address: 'مجمع CMC Clinics، شارع التسعين الشمالي، بجوار كايرو فيستيفال', map: 'https://maps.app.goo.gl/S5GVkuHE6aPAvMk68', term: 'New Cairo', photo: 'branch-cairo' },
    online: { label: 'أونلاين', days: 'الأحد والأربعاء', hours: 'بعد 6 مساءً', fee: '700 جنيه', place: 'Zoom أو Telegram أو Google Meet', weekdays: [0, 3],
      address: 'كشف بالفيديو مع الدكتور من أي مكان في العالم.', map: null, term: 'Online', photo: 'branch-online' }
  };

  var SPECIALTIES = [
    { name: 'نحت وشد الجسم', term: 'Vaser', photo: 'spec-body',
      summary: 'شفط ونحت الدهون بالفيزر، وشد البطن والفخذين والذراعين، وعلاج الليبيديما.',
      procs: [['شفط الدهون بالفيزر', 'Vaser'], ['شد البطن', ''], ['شد الفخذين', ''], ['شد الذراعين', ''], ['علاج الليبيديما', '']] },
    { name: 'الوجه والجفون', term: 'Deep Plane', photo: 'spec-face',
      summary: 'شد الوجه والرقبة بتقنية Deep Plane، والجفون العلوية والسفلية، وشفط اللغد.',
      procs: [['شد الوجه والرقبة', 'Deep Plane'], ['الجفون العلوية', ''], ['الجفون السفلية', ''], ['شفط اللغد', '']] },
    { name: 'الثدي', term: 'Natural Lift', photo: 'spec-breast',
      summary: 'التكبير، والشد والرفع بتقنية Natural Lift، والتصغير مع الشد.',
      procs: [['التكبير', ''], ['الشد والرفع', 'Natural Lift'], ['التصغير والشد', '']] },
    { name: 'الأنف والأذن', term: 'Piezo', photo: 'spec-nose',
      summary: 'تجميل الأنف بتقنية Piezo، وتضييق فتحات الأنف، وتصحيح الأذن البارزة.',
      procs: [['تجميل الأنف', 'Piezo'], ['تضييق فتحات الأنف', ''], ['الأذن البارزة', '']] },
    { name: 'حقن الدهون الذاتية', term: 'Lipofilling', photo: 'spec-fat',
      summary: 'نقل دهونك للوجه أو المؤخرة أو اليدين، بنتيجة طبيعية لأنها من جسمك.',
      procs: [['الوجه', ''], ['المؤخرة', 'BBL'], ['اليدين', '']] },
    { name: 'للرجال', term: 'Men', photo: 'spec-men',
      summary: 'علاج التثدي ونحت البطن الرباعي، بخطة مخصوصة لجسم الراجل.',
      procs: [['علاج التثدي', 'Gynecomastia'], ['نحت البطن الرباعي', 'Six-pack']] }
  ];

  var REELS = [
    { title: 'شفط الدهون بالفيزر: مين يناسبه؟', spec: 0, short: 'الفيزر', poster: 'office', focus: '28% 0', zoom: 1.3 },
    { title: 'شد الوجه Deep Plane في دقيقة', spec: 1, short: 'شد الوجه', poster: 'banner', focus: '86% 50%' },
    { title: 'أسئلة بتتسأل قبل تجميل الأنف', spec: 3, short: 'تجميل الأنف', poster: 'casual', focus: '50% 20%' },
    { title: 'إزاي تجهز لأول كشف أونلاين', spec: null, short: 'الكشف أونلاين', poster: 'banner', focus: '70% 40%', zoom: 1.25 },
    { title: 'التعافي بعد شد البطن', spec: 0, short: 'شد البطن', poster: 'office', focus: '60% 10%', zoom: 1.15 },
    { title: 'علاج التثدي للرجال', spec: 5, short: 'التثدي', poster: 'casual', focus: '35% 30%', zoom: 1.2 }
  ];

  var CASES = [
    { proc: 'شفط البطن بالفيزر', cat: 'body', label: 'نحت الجسم' },
    { proc: 'شد الوجه والرقبة Deep Plane', cat: 'face', label: 'الوجه' },
    { proc: 'تجميل الأنف بتقنية Piezo', cat: 'nose', label: 'الأنف' },
    { proc: 'الجفون العلوية', cat: 'face', label: 'الجفون' },
    { proc: 'شد البطن', cat: 'body', label: 'نحت الجسم' },
    { proc: 'علاج التثدي', cat: 'men', label: 'للرجال' }
  ];

  var ICON = {
    arrow: '<svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M19 12H5M11 6l-6 6 6 6"/></svg>',
    play: '<svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5.5v13l11-6.5z"/></svg>',
    swap: '<svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M9 7l-5 5 5 5M15 7l5 5-5 5"/></svg>',
    photo: '<svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.3"><rect x="3" y="4.5" width="18" height="15" rx="3"/><circle cx="9" cy="10" r="1.8"/><path d="m3.5 17 5-4.5 4 3.5 3-2.5 5 4"/></svg>',
    video: '<svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.3"><rect x="3" y="5.5" width="13" height="13" rx="3"/><path d="m16 10.5 5-3v9l-5-3"/></svg>',
    rings: '<svg aria-hidden="true" viewBox="0 0 400 400" fill="none" stroke="currentColor" stroke-width=".8"><circle cx="200" cy="200" r="60"/><circle cx="200" cy="200" r="110"/><circle cx="200" cy="200" r="160"/><circle cx="200" cy="200" r="210" stroke-dasharray="2 6"/><path d="M0 260 C120 180 280 340 400 220" stroke-width="1"/></svg>'
  };

  var reduceMotion = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  function el(tag, cls, html) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (html != null) n.innerHTML = html;
    return n;
  }
  function text(tag, cls, value) { var n = el(tag, cls); n.textContent = value; return n; }
  /* stand-in photos live in assets/images/stand-in/; replacing a file there swaps the picture */
  var media = JSON.parse($('#media').textContent);
  media.banner = $('.hero-photo img').src;
  media.office = $('.doc-photo img').src;

  function photo(key, focus, zoom) {
    var img = el('img', 'media');
    img.src = media[key]; img.alt = ''; img.loading = 'lazy'; img.decoding = 'async';
    if (focus) { img.style.objectPosition = focus; img.style.transformOrigin = focus; }
    if (zoom) img.style.setProperty('--zoom', zoom);
    return img;
  }

  /* marks a slot that has no picture yet, with what goes there and its export size */
  function slot(kind, caption, size) {
    var s = el('div', 'slot', ICON.rings);
    s.setAttribute('data-kind', kind);
    s.setAttribute('aria-hidden', 'true');
    var mark = el('span', 'slot-mark');
    mark.appendChild(el('span', 'slot-ico', ICON[kind]));
    mark.appendChild(text('span', 'slot-cap', caption));
    mark.appendChild(text('span', 'slot-size ltr', size));
    s.appendChild(mark);
    return s;
  }
  function pad(n) { return ('0' + n).slice(-2); }

  /* detent feedback: a short vibration and a soft gear click */
  var feedback = (function () {
    var ctx = null, soundOn = true, haptic = document.querySelector('.haptic');
    try { soundOn = localStorage.getItem('gz-dial-sound') !== 'off'; } catch (e) {}
    function unlock() {
      if (!ctx) {
        var AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return;
        try { ctx = new AC(); } catch (e) { return; }
      }
      if (ctx.state === 'suspended') ctx.resume();
    }
    ['pointerdown', 'touchstart', 'keydown'].forEach(function (t) { document.addEventListener(t, unlock, { passive: true }); });
    function click() {
      if (!soundOn || !ctx || ctx.state !== 'running') return;
      var t = ctx.currentTime, len = Math.floor(ctx.sampleRate * 0.018);
      var buf = ctx.createBuffer(1, len, ctx.sampleRate), data = buf.getChannelData(0);
      for (var i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 6);
      var noise = ctx.createBufferSource(); noise.buffer = buf;
      var band = ctx.createBiquadFilter(); band.type = 'bandpass'; band.frequency.value = 3400; band.Q.value = 4;
      var tone = ctx.createOscillator(); tone.type = 'triangle'; tone.frequency.setValueAtTime(1900, t); tone.frequency.exponentialRampToValueAtTime(900, t + 0.02);
      var gain = ctx.createGain(); gain.gain.setValueAtTime(0.16, t); gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.035);
      var toneGain = ctx.createGain(); toneGain.gain.setValueAtTime(0.05, t); toneGain.gain.exponentialRampToValueAtTime(0.0001, t + 0.025);
      noise.connect(band); band.connect(gain); gain.connect(ctx.destination);
      tone.connect(toneGain); toneGain.connect(ctx.destination);
      noise.start(t); tone.start(t); tone.stop(t + 0.03);
    }
    function buzz() {
      if (navigator.vibrate) { try { navigator.vibrate(6); return; } catch (e) {} }
      if (haptic) haptic.click();
    }
    function sync() { $$('[data-sound]').forEach(function (b) { b.setAttribute('aria-pressed', soundOn ? 'true' : 'false'); }); }
    $$('[data-sound]').forEach(function (b) {
      b.addEventListener('click', function () {
        soundOn = !soundOn; sync();
        try { localStorage.setItem('gz-dial-sound', soundOn ? 'on' : 'off'); } catch (e) {}
        if (soundOn) { unlock(); click(); }
      });
    });
    sync();
    var lastTick = 0;
    return { tick: function () { var now = performance.now(); if (now - lastTick < 28) return; lastTick = now; buzz(); click(); } };
  })();

  /* phones fire resize when the address bar slides; only a width change needs a new layout */
  var widthWatchers = [], lastWidth = window.innerWidth;
  function onWidthChange(fn) { widthWatchers.push(fn); }
  window.addEventListener('resize', function () {
    if (window.innerWidth === lastWidth) return;
    lastWidth = window.innerWidth;
    widthWatchers.forEach(function (fn) { fn(); });
  });

  /* a dial follows the finger 1:1, keeps spinning after a flick, and clicks at every stop */
  function makeDial(listEl, getItems, opts) {
    var track = listEl.firstElementChild;
    var offset = 0, size = 0, centers = [], idx = -1, felt = false;
    var frame = 0, drag = null, vel = 0, wheelTimer = 0, justDragged = false;
    var horizontal = function () { return opts.axis() === 'x'; };

    function shown() { return centers.map(function (c, k) { return c == null ? -1 : k; }).filter(function (k) { return k >= 0; }); }
    function offsetFor(k) { return size / 2 - centers[k]; }
    function bounds() {
      var ks = shown(), lo = Infinity, hi = -Infinity;
      ks.forEach(function (k) { var o = offsetFor(k); lo = Math.min(lo, o); hi = Math.max(hi, o); });
      return { lo: lo, hi: hi };
    }
    function nearest() {
      var best = -1, bestD = Infinity, mid = size / 2;
      shown().forEach(function (k) { var d = Math.abs(centers[k] + offset - mid); if (d < bestD) { bestD = d; best = k; } });
      return best;
    }
    function apply(how) {
      var x = horizontal(), half = size / 2 || 1;
      track.style.transform = x ? 'translate3d(' + offset.toFixed(2) + 'px,0,0)' : 'translate3d(0,' + offset.toFixed(2) + 'px,0)';
      getItems().forEach(function (b, k) {
        if (centers[k] == null) return;
        var d = Math.max(-1, Math.min(1, (centers[k] + offset - half) / half)), a = Math.abs(d);
        b.style.transform = x
          ? 'translateY(' + (d * d * 12).toFixed(1) + 'px) rotate(' + (d * 9).toFixed(1) + 'deg) scale(' + (1 - a * 0.16).toFixed(3) + ')'
          : 'translateX(' + (-d * d * 34).toFixed(1) + 'px) scale(' + (1.14 - a * 0.42).toFixed(3) + ')';
        b.style.opacity = (1 - a * (x ? 0.55 : 0.78)).toFixed(2);
      });
      var n = nearest();
      if (n !== idx && n >= 0) {
        idx = n;
        if (felt) feedback.tick();
        opts.onChange(n, how || 'live');
      }
    }
    function stop() { cancelAnimationFrame(frame); frame = 0; }
    function animateTo(target, ms, done) {
      stop();
      var from = offset, t0 = 0;
      if (reduceMotion) ms = 1;
      (function step(t) {
        if (!t0) t0 = t;
        var k = Math.min(1, (t - t0) / ms), e = 1 - Math.pow(1 - k, 3);
        offset = from + (target - from) * e;
        apply();
        if (k < 1) frame = requestAnimationFrame(step);
        else { frame = 0; felt = false; if (done) done(); }
      })(performance.now());
    }
    function settle() {
      var k = nearest();
      if (k < 0) return;
      animateTo(offsetFor(k), 260, function () { opts.onChange(k, 'settle'); });
    }
    function glide() {
      var last = performance.now();
      stop();
      frame = requestAnimationFrame(function step(t) {
        var dt = Math.min(32, t - last), b = bounds();
        last = t;
        offset += vel * dt;
        vel *= Math.pow(0.945, dt / 16);
        if (offset > b.hi + 40 || offset < b.lo - 40) vel *= 0.5;
        apply();
        if (Math.abs(vel) > 0.03) frame = requestAnimationFrame(step);
        else { frame = 0; settle(); }
      });
    }
    function rubber(next) {
      var b = bounds();
      if (next > b.hi) return b.hi + (next - b.hi) * 0.35;
      if (next < b.lo) return b.lo + (next - b.lo) * 0.35;
      return next;
    }

    listEl.addEventListener('pointerdown', function (e) {
      if (e.button !== 0) return;
      stop();
      var p = horizontal() ? e.clientX : e.clientY;
      drag = { id: e.pointerId, origin: p, last: p, t: performance.now(), base: offset, moved: false };
      vel = 0;
    });
    listEl.addEventListener('pointermove', function (e) {
      if (!drag || e.pointerId !== drag.id) return;
      var p = horizontal() ? e.clientX : e.clientY, now = performance.now();
      if (!drag.moved) {
        if (Math.abs(p - drag.origin) < 5) return;
        drag.moved = true;
        try { listEl.setPointerCapture(e.pointerId); } catch (err) {}
        listEl.classList.add('dragging');
      }
      felt = true;
      var dt = Math.max(1, now - drag.t), v = (p - drag.last) / dt;
      vel = vel * 0.25 + v * 0.75;
      drag.last = p; drag.t = now;
      offset = rubber(drag.base + (p - drag.origin));
      apply();
    });
    function release(e) {
      if (!drag || (e && e.pointerId !== drag.id)) return;
      var moved = drag.moved;
      if (performance.now() - drag.t > 90) vel = 0;
      drag = null;
      listEl.classList.remove('dragging');
      if (!moved) return;
      justDragged = true;
      setTimeout(function () { justDragged = false; }, 0);
      if (Math.abs(vel) > 0.12) glide(); else settle();
    }
    listEl.addEventListener('pointerup', release);
    listEl.addEventListener('pointercancel', function (e) { if (drag && drag.moved) release(e); else drag = null; });
    listEl.addEventListener('click', function (e) { if (justDragged) { e.preventDefault(); e.stopPropagation(); } }, true);

    listEl.addEventListener('wheel', function (e) {
      if (horizontal()) return;
      var dy = e.deltaY * (e.deltaMode === 1 ? 18 : 0.55), b = bounds();
      if ((offset >= b.hi - 0.5 && dy < 0) || (offset <= b.lo + 0.5 && dy > 0)) return;
      e.preventDefault();
      stop();
      felt = true;
      offset = Math.max(b.lo, Math.min(b.hi, offset - dy));
      apply();
      clearTimeout(wheelTimer);
      wheelTimer = setTimeout(function () { felt = true; settle(); }, 150);
    }, { passive: false });

    getItems().forEach(function (b, k) {
      b.addEventListener('click', function () { api.goTo(k, true); });
    });

    var api = {
      measure: function () {
        var x = horizontal();
        track.style.transform = 'none';
        size = x ? listEl.clientWidth : listEl.clientHeight;
        var lr = listEl.getBoundingClientRect();
        centers = getItems().map(function (b) {
          var li = b.parentNode;
          if (li.hidden) return null;
          var r = li.getBoundingClientRect();
          return x ? r.left + r.width / 2 - lr.left - listEl.clientLeft : r.top + r.height / 2 - lr.top - listEl.clientTop;
        });
      },
      jump: function (k) { stop(); felt = false; if (centers[k] == null) return; offset = offsetFor(k); idx = k; apply('program'); },
      goTo: function (k, withFeel, quiet) {
        if (centers[k] == null) return;
        felt = !!withFeel;
        var dist = Math.abs(offsetFor(k) - offset);
        animateTo(offsetFor(k), Math.min(700, 240 + dist * 0.9), function () { opts.onChange(k, quiet ? 'program' : 'settle'); });
      },
      index: function () { return idx; }
    };
    return api;
  }

  /* theme */
  var root = document.documentElement;
  try { var saved = localStorage.getItem('gz-theme'); if (saved === 'dark' || saved === 'light') root.setAttribute('data-theme', saved); } catch (e) {}
  $('#themeToggle').addEventListener('click', function () {
    var cur = root.getAttribute('data-theme') || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
    var next = cur === 'dark' ? 'light' : 'dark';
    root.setAttribute('data-theme', next);
    try { localStorage.setItem('gz-theme', next); } catch (e) {}
  });

  /* toast */
  var toastEl = $('#toast'), toastTimer;
  var TOASTS = { social: 'هنحط لينك الحساب أول ما يوصلنا.', en: 'النسخة الإنجليزية جاية في المرحلة التانية.', soon: 'الصفحة دي هتكون جاهزة في النسخة النهائية من الموقع.' };
  function toast(msg) {
    toastEl.textContent = msg; toastEl.hidden = false;
    clearTimeout(toastTimer); toastTimer = setTimeout(function () { toastEl.hidden = true; }, 2600);
  }
  document.addEventListener('click', function (e) {
    var a = e.target.closest('[data-toast]');
    if (!a) return;
    e.preventDefault(); toast(TOASTS[a.getAttribute('data-toast')] || TOASTS.soon);
  });

  /* hero headline: words surface from blur, once on load */
  var h1 = $('[data-reveal]');
  if (h1 && !reduceMotion) {
    var words = h1.textContent.trim().split(/\s+/);
    h1.setAttribute('aria-label', h1.textContent.trim());
    h1.textContent = '';
    words.forEach(function (w, i) {
      var s = text('span', 'word', w);
      s.style.setProperty('--i', i);
      s.setAttribute('aria-hidden', 'true');
      h1.appendChild(s);
      if (i < words.length - 1) h1.appendChild(document.createTextNode(' '));
    });
  }

  /* specialties wheel */
  var track = $('#wheelTrack'), stage = $('#wheelStage'), list = $('#wheelList');
  var active = 0;
  SPECIALTIES.forEach(function (sp, i) {
    var li = el('li');
    li.setAttribute('role', 'presentation');
    var b = el('button', 'wheel-item');
    b.type = 'button';
    b.id = 'spec-tab-' + i;
    b.setAttribute('role', 'tab');
    b.setAttribute('aria-controls', 'spec-panel-' + i);
    b.appendChild(text('span', 'n ltr', pad(i + 1)));
    b.appendChild(text('span', '', sp.name));
    li.appendChild(b); track.appendChild(li);

    var p = el('div', 'panel');
    p.id = 'spec-panel-' + i;
    p.setAttribute('role', 'tabpanel');
    p.setAttribute('aria-labelledby', b.id);
    p.appendChild(photo(sp.photo));
    p.appendChild(text('span', 'panel-term ltr', sp.term));
    var card = el('div', 'panel-card glass-strong');
    card.appendChild(text('h3', '', sp.name));
    card.appendChild(text('p', '', sp.summary));
    var acts = el('div', 'acts');
    var book = el('button', 'btn btn-book btn-sm', 'احجز كشف');
    book.type = 'button';
    book.addEventListener('click', function () { openBooking({ proc: sp.name }); });
    var more = el('button', 'btn btn-glass glass btn-sm', 'تفاصيل العمليات' + ICON.arrow);
    more.type = 'button';
    more.addEventListener('click', function () { openProc(i); });
    acts.appendChild(book); acts.appendChild(more); card.appendChild(acts);
    p.appendChild(card);
    stage.appendChild(p);

    $('#bkProc').appendChild(new Option(sp.name, sp.name));
  });
  var tabs = $$('.wheel-item', track), panels = $$('.panel', stage);
  var desktopWheel = matchMedia('(min-width: 901px)');

  function setSpec(i) {
    active = i;
    tabs.forEach(function (b, k) {
      var on = k === active;
      b.setAttribute('aria-selected', on ? 'true' : 'false');
      b.tabIndex = on ? 0 : -1;
    });
    panels.forEach(function (p, k) { p.classList.toggle('on', k === active); p.setAttribute('aria-hidden', k === active ? 'false' : 'true'); });
  }
  var specDial = makeDial(list, function () { return tabs; }, {
    axis: function () { return desktopWheel.matches ? 'y' : 'x'; },
    onChange: function (k) { if (k !== active) setSpec(k); }
  });
  function step(dir) {
    var k = Math.max(0, Math.min(SPECIALTIES.length - 1, active + dir));
    specDial.goTo(k, true);
  }
  function layoutDial() { specDial.measure(); specDial.jump(active); }
  onWidthChange(layoutDial);
  track.addEventListener('keydown', function (e) {
    var dir = { ArrowDown: 1, ArrowUp: -1, ArrowLeft: 1, ArrowRight: -1 }[e.key];
    if (!dir) return;
    e.preventDefault();
    step(dir);
    tabs[Math.max(0, Math.min(SPECIALTIES.length - 1, active + dir))].focus();
  });
  $$('[data-wheel]').forEach(function (b) { b.addEventListener('click', function () { step(Number(b.getAttribute('data-wheel'))); }); });
  desktopWheel.addEventListener ? desktopWheel.addEventListener('change', layoutDial) : desktopWheel.addListener(layoutDial);
  setSpec(0);
  layoutDial();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(layoutDial);

  /* phones: a dial under a card rail; turning it moves the rail, swiping the rail turns it */
  function railDial(railEl, dialEl, labels) {
    var dialTrack = dialEl.firstElementChild, cards = Array.prototype.slice.call(railEl.children);
    var current = 0, fromDial = false, timer = 0;
    var items = labels.map(function (label) {
      var li = el('li'), b = text('button', 'dial-item', label);
      b.type = 'button';
      li.appendChild(b); dialTrack.appendChild(li);
      return b;
    });
    function middle(r) { return r.left + r.width / 2; }
    function offCenter(k) { return middle(cards[k].getBoundingClientRect()) - middle(railEl.getBoundingClientRect()); }
    function pad() {
      if (!dialEl.clientWidth) { railEl.style.paddingInline = ''; railEl.style.scrollPaddingInline = ''; return; }
      var first = cards.find(function (c) { return !c.hidden; });
      if (!first) return;
      var side = Math.max(0, (railEl.clientWidth - first.getBoundingClientRect().width) / 2) + 'px';
      railEl.style.paddingInline = side; railEl.style.scrollPaddingInline = '0px';
    }
    function mark(k) {
      current = k;
      items.forEach(function (b, j) { if (j === k) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current'); });
    }
    function railTo(k, instant) {
      var delta = offCenter(k);
      if (Math.abs(delta) < 2) return;
      fromDial = !instant;
      railEl.scrollBy({ left: delta, behavior: instant || reduceMotion ? 'auto' : 'smooth' });
    }
    var dial = makeDial(dialEl, function () { return items; }, {
      axis: function () { return 'x'; },
      onChange: function (k, how) { mark(k); if (how === 'settle') railTo(k); }
    });
    railEl.addEventListener('scroll', function () {
      clearTimeout(timer);
      timer = setTimeout(function () {
        if (fromDial) { fromDial = false; return; }
        var best = -1, bestD = Infinity;
        cards.forEach(function (c, k) {
          if (c.hidden) return;
          var d = Math.abs(offCenter(k));
          if (d < bestD) { bestD = d; best = k; }
        });
        if (best >= 0 && best !== current) dial.goTo(best, true, true);
      }, 120);
    }, { passive: true });
    function layout(keep) {
      items.forEach(function (b, k) { b.parentNode.hidden = cards[k].hidden; });
      var k = keep === true && !cards[current].hidden ? current : cards.findIndex(function (c) { return !c.hidden; });
      pad();
      if (k < 0 || !dialEl.clientWidth) return;
      dial.measure(); dial.jump(k); mark(k);
      railTo(k, true);
    }
    onWidthChange(function () { layout(true); });
    return { layout: layout };
  }

  /* reels: the video itself loads only on tap */
  var reelRail = $('#reels'), reelSheet = $('#reelSheet'), reelSpec = null;
  REELS.forEach(function (r) {
    var card = el('article', 'reel');
    card.appendChild(photo(r.poster, r.focus, r.zoom));
    var tag = r.spec == null ? 'الكشف' : SPECIALTIES[r.spec].name;
    card.appendChild(text('span', 'dur', tag));
    var play = el('button', 'reel-play', '<span class="orb">' + ICON.play + '</span>');
    play.type = 'button';
    play.setAttribute('aria-label', 'شغّل: ' + r.title);
    play.addEventListener('click', function () { openReel(r); });
    card.appendChild(play);
    var foot = el('div', 'reel-foot');
    foot.appendChild(text('b', '', r.title));
    var book = el('button', 'btn btn-book', 'احجز');
    book.type = 'button';
    book.addEventListener('click', function () { openBooking({ proc: r.spec == null ? '' : SPECIALTIES[r.spec].name }); });
    foot.appendChild(book);
    card.appendChild(foot);
    reelRail.appendChild(card);
  });
  var reelDial = railDial(reelRail, $('#reelDial'), REELS.map(function (r) { return r.short; }));
  reelDial.layout();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(reelDial.layout);

  function openReel(r) {
    reelSpec = r.spec;
    $('#rlTitle').textContent = r.title;
    var player = $('#rlPlayer'), old = $('img', player);
    if (old) old.remove();
    player.insertBefore(photo(r.poster, r.focus, r.zoom), player.firstChild);
    openDlg(reelSheet);
  }
  $('#rlBook').addEventListener('click', function () {
    closeDlg(reelSheet);
    openBooking({ proc: reelSpec == null ? '' : SPECIALTIES[reelSpec].name });
  });

  /* results: hidden until the visitor agrees */
  var caseRail = $('#cases'), resultsBody = $('#resultsBody');
  CASES.forEach(function (c) {
    var fig = el('figure', 'case');
    fig.style.margin = '0';
    fig.setAttribute('data-cat', c.cat);
    var cmp = el('div', 'compare');
    cmp.appendChild(text('div', 'side before', 'قبل'));
    cmp.appendChild(text('div', 'side after', 'بعد'));
    var ph = el('div', 'ph');
    ph.appendChild(el('span', 'slot-ico', ICON.photo));
    ph.appendChild(text('span', '', 'صورة الحالة الحقيقية هنا، بموافقة مكتوبة من صاحبها'));
    ph.appendChild(text('span', 'slot-size ltr', '4:5 · 1600 × 2000'));
    cmp.appendChild(ph);
    cmp.appendChild(el('span', 'bar'));
    var knob = el('span', 'knob glass-strong', ICON.swap);
    cmp.appendChild(knob);
    var range = el('input');
    range.type = 'range'; range.min = '0'; range.max = '100'; range.value = '50';
    range.setAttribute('aria-label', 'قارن قبل وبعد: ' + c.proc);
    range.addEventListener('input', function () { cmp.style.setProperty('--pos', range.value + '%'); });
    function moveTo(clientX) {
      var r = cmp.getBoundingClientRect();
      var v = Math.round(Math.max(0, Math.min(1, (clientX - r.left) / r.width)) * 100);
      range.value = v; cmp.style.setProperty('--pos', v + '%');
    }
    knob.addEventListener('pointerdown', function (e) {
      e.preventDefault(); knob.setPointerCapture(e.pointerId); cmp.classList.add('dragging'); moveTo(e.clientX);
    });
    knob.addEventListener('pointermove', function (e) { if (knob.hasPointerCapture(e.pointerId)) moveTo(e.clientX); });
    knob.addEventListener('pointerup', function () { cmp.classList.remove('dragging'); });
    knob.addEventListener('pointercancel', function () { cmp.classList.remove('dragging'); });
    cmp.addEventListener('click', function (e) { if (e.pointerType === 'mouse' && e.target !== knob) moveTo(e.clientX); });
    cmp.appendChild(range);
    fig.appendChild(cmp);
    var cap = el('figcaption');
    cap.appendChild(text('span', '', c.proc));
    cap.appendChild(text('span', '', c.label));
    fig.appendChild(cap);
    caseRail.appendChild(fig);
  });
  $$('input', caseRail).forEach(function (i) { i.tabIndex = -1; });
  $('#gateYes').addEventListener('click', function () {
    resultsBody.classList.add('ok');
    caseRail.removeAttribute('aria-hidden');
    $$('input', caseRail).forEach(function (i) { i.tabIndex = 0; });
    var first = $('input', caseRail); if (first) first.focus({ preventScroll: true });
    requestAnimationFrame(layoutCaseDial);
  });

  var caseDial = railDial(caseRail, $('#caseDial'), CASES.map(function (c) { return c.proc; }));
  function layoutCaseDial() { caseDial.layout(); }

  $$('[data-filter]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var f = btn.getAttribute('data-filter');
      $$('[data-filter]').forEach(function (b) { b.setAttribute('aria-pressed', b === btn ? 'true' : 'false'); });
      $$('.case', caseRail).forEach(function (c) { c.hidden = !(f === 'all' || c.getAttribute('data-cat') === f); });
      caseRail.scrollTo({ left: 0 });
      layoutCaseDial();
    });
  });

  /* rail arrows (RTL: next moves left) */
  $$('[data-rail]').forEach(function (b) {
    b.addEventListener('click', function () {
      var rail = document.getElementById(b.getAttribute('data-rail'));
      rail.scrollBy({ left: -Number(b.getAttribute('data-dir')) * rail.clientWidth * 0.75, behavior: reduceMotion ? 'auto' : 'smooth' });
    });
  });

  /* branches */
  var branchRail = $('#branchRail');
  Object.keys(BRANCHES).forEach(function (id) {
    var b = BRANCHES[id];
    var card = el('article', 'branch');
    card.appendChild(photo(b.photo));
    card.appendChild(text('span', 'place ltr', b.term));
    var bar = el('div', 'branch-bar glass-strong');
    bar.appendChild(text('h3', '', b.label));
    var when = el('div', 'when');
    when.appendChild(text('span', '', b.days));
    when.appendChild(text('span', '', b.hours));
    bar.appendChild(when);
    var more = el('div', 'branch-more'), inner = el('div');
    inner.appendChild(text('p', '', b.address));
    var acts = el('div', 'acts');
    var book = el('button', 'btn btn-book btn-sm', 'احجز هنا');
    book.type = 'button';
    book.addEventListener('click', function () { openBooking({ branch: id }); });
    acts.appendChild(book);
    if (b.map) {
      var map = el('a', 'btn btn-glass glass btn-sm', 'الاتجاهات');
      map.href = b.map; map.target = '_blank'; map.rel = 'noopener';
      acts.appendChild(map);
    }
    inner.appendChild(acts); more.appendChild(inner); bar.appendChild(more);
    card.appendChild(bar);
    branchRail.appendChild(card);
  });

  /* booking */
  var state = { branch: 'tanta', date: null };
  function setBranch(id) {
    state.branch = id; state.date = null;
    var b = BRANCHES[id];
    $$('[data-cur]').forEach(function (n) { var k = n.getAttribute('data-cur'); if (b[k]) n.textContent = b[k]; });
    $$('.bpick').forEach(function (btn) { btn.setAttribute('aria-pressed', btn.getAttribute('data-branch') === id ? 'true' : 'false'); });
    renderDates();
  }
  $$('.bpick').forEach(function (btn) { btn.addEventListener('click', function () { setBranch(btn.getAttribute('data-branch')); }); });

  function openDays(branchId) {
    var out = [], base = new Date();
    base.setHours(12, 0, 0, 0);
    for (var i = 1; i <= 35 && out.length < 7; i++) {
      var d = new Date(base.getTime() + i * 864e5);
      if (BRANCHES[branchId].weekdays.indexOf(d.getDay()) !== -1) out.push(d);
    }
    return out;
  }
  function dayLabel(d) { return d.toLocaleDateString('ar-EG', { weekday: 'long', day: 'numeric', month: 'long' }); }

  var soonestBtn = $('#bkSoonest'), otherBtn = $('#bkOther'), datesWrap = $('#bkDates');
  function useSoonest() {
    state.date = soonestBtn.getAttribute('data-date');
    soonestBtn.setAttribute('aria-pressed', 'true');
    $$('.date', datesWrap).forEach(function (x) { x.setAttribute('aria-pressed', 'false'); });
  }
  function showOtherDays(open) {
    datesWrap.hidden = !open;
    otherBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
    otherBtn.textContent = open ? 'خليني على أقرب موعد' : 'اختار موعد تاني';
    if (!open) useSoonest();
  }
  soonestBtn.addEventListener('click', function () { showOtherDays(false); });
  otherBtn.addEventListener('click', function () { showOtherDays(datesWrap.hidden); });

  function renderDates() {
    var days = openDays(state.branch), first = days[0];
    soonestBtn.setAttribute('data-date', first.toISOString().slice(0, 10));
    soonestBtn.setAttribute('data-label', dayLabel(first));
    $$('[data-soonest]').forEach(function (n) { n.textContent = dayLabel(first); });
    datesWrap.innerHTML = '';
    days.slice(1).forEach(function (d, n) {
      var full = n === 1;
      var btn = el('button', 'date');
      btn.type = 'button';
      btn.setAttribute('data-date', d.toISOString().slice(0, 10));
      btn.setAttribute('data-label', dayLabel(d));
      btn.setAttribute('aria-pressed', 'false');
      btn.appendChild(text('b', '', d.toLocaleDateString('ar-EG', { weekday: 'long' })));
      btn.appendChild(text('small', '', full ? 'مكتمل' : d.toLocaleDateString('ar-EG', { day: 'numeric', month: 'long' })));
      if (full) { btn.disabled = true; btn.setAttribute('aria-label', dayLabel(d) + '، مكتمل'); }
      btn.addEventListener('click', function () {
        state.date = btn.getAttribute('data-date');
        soonestBtn.setAttribute('aria-pressed', 'false');
        $$('.date', datesWrap).forEach(function (x) { x.setAttribute('aria-pressed', x === btn ? 'true' : 'false'); });
      });
      datesWrap.appendChild(btn);
    });
    showOtherDays(false);
  }

  function openDlg(d) { if (typeof d.showModal === 'function') { if (!d.open) d.showModal(); } else d.setAttribute('open', ''); }
  function closeDlg(d) { if (typeof d.close === 'function') d.close(); else d.removeAttribute('open'); }
  $$('dialog.sheet').forEach(function (d) {
    d.addEventListener('click', function (e) { if (e.target === d) closeDlg(d); });
    $$('[data-close]', d).forEach(function (b) { b.addEventListener('click', function () { closeDlg(d); }); });
  });

  var bookSheet = $('#bookSheet');
  function openBooking(opts) {
    opts = opts || {};
    if (opts.branch) setBranch(opts.branch); else renderDates();
    $('#bkForm').hidden = false; $('#bkDone').hidden = true;
    if (opts.proc != null) $('#bkProc').value = opts.proc;
    $$('dialog[open]').forEach(closeDlg);
    openDlg(bookSheet);
  }
  $$('[data-open-book]').forEach(function (n) {
    n.addEventListener('click', function (e) { e.preventDefault(); openBooking(); });
  });

  function digits(s) { return s.replace(/[٠-٩]/g, function (c) { return '٠١٢٣٤٥٦٧٨٩'.indexOf(c); }).replace(/[^\d+]/g, ''); }
  function setErr(fid, eid, msg) { var f = $(fid); if (msg) f.setAttribute('data-invalid', ''); else f.removeAttribute('data-invalid'); $(eid).textContent = msg || ''; }
  $('#bkForm').addEventListener('submit', function (e) {
    e.preventDefault();
    var name = $('#bkName').value.trim();
    var phone = digits($('#bkPhone').value).replace(/^\+?20/, '0');
    var ok = true;
    if (name.length < 3) { setErr('#fName', '#bkNameErr', 'اكتب اسمك عشان نقدر نأكد معاك.'); ok = false; } else setErr('#fName', '#bkNameErr');
    if (!/^01[0125]\d{8}$/.test(phone)) { setErr('#fPhone', '#bkPhoneErr', 'رقم الموبايل لازم يكون 11 رقم ويبدأ بـ 01.'); ok = false; } else setErr('#fPhone', '#bkPhoneErr');
    if (!ok) { var bad = $('[data-invalid] input', this); if (bad) bad.focus(); return; }
    var picked = $('.date[aria-pressed="true"]') || soonestBtn;
    var b = BRANCHES[state.branch];
    $('#bkDoneText').textContent = 'تمام يا ' + name.split(' ')[0] + '، طلب الكشف وصل: ' + b.label + '، ' + (picked ? picked.getAttribute('data-label') : '') + '، ' + b.hours + '.';
    this.hidden = true; $('#bkDone').hidden = false;
  });

  /* procedure details */
  var procSheet = $('#procSheet'), curProc = 0;
  function openProc(i) {
    curProc = i;
    var sp = SPECIALTIES[i];
    $('#pcTerm').textContent = sp.term;
    $('#pcTitle').textContent = sp.name;
    var ul = $('#pcList'); ul.innerHTML = '';
    sp.procs.forEach(function (p) {
      var li = el('li');
      li.appendChild(text('span', '', p[0]));
      var t = text('span', 'ltr', p[1]); li.appendChild(t);
      ul.appendChild(li);
    });
    $('#pcWa').href = WA + '?text=' + encodeURIComponent('السلام عليكم، حابب أستفسر عن ' + sp.name);
    openDlg(procSheet);
  }
  $('#pcBook').addEventListener('click', function () { openBooking({ proc: SPECIALTIES[curProc].name }); });

  /* Noor: consent first, then a scripted demo chat */
  var noorSheet = $('#noorSheet'), msgs = $('#nrMsgs'), quick = $('#nrQuick'), noorStarted = false;
  $$('[data-open-noor]').forEach(function (b) { b.addEventListener('click', function () { $$('dialog[open]').forEach(closeDlg); openDlg(noorSheet); }); });
  $('#nrAgree').addEventListener('change', function () { $('#nrStart').disabled = !this.checked; });
  $('#nrStart').addEventListener('click', function () {
    $('#nrConsent').hidden = true; $('#nrChat').hidden = false;
    if (!noorStarted) {
      noorStarted = true;
      say('أهلاً بيك، أنا نور. أقدر أساعدك تختار العملية المناسبة، أو أقولك المواعيد، أو أحجزلك كشف. تحب نبدأ بإيه؟', MAIN_CHOICES);
    }
    $('#nrInput').focus();
  });
  var MAIN_CHOICES = ['إيه العملية المناسبة ليا؟', 'المواعيد والفروع', 'سعر الكشف', 'احجز كشف'];

  function bubble(who, str) { var m = text('div', 'msg ' + who, str); msgs.appendChild(m); msgs.scrollTop = msgs.scrollHeight; return m; }
  function setQuick(choices) {
    quick.innerHTML = '';
    (choices || []).forEach(function (c) {
      var b = text('button', 'chip', c); b.type = 'button';
      b.addEventListener('click', function () { ask(c); });
      quick.appendChild(b);
    });
  }
  function say(str, choices, action) {
    setQuick([]);
    var dots = el('div', 'typing', '<i></i><i></i><i></i>');
    msgs.appendChild(dots); msgs.scrollTop = msgs.scrollHeight;
    setTimeout(function () {
      dots.remove();
      var m = bubble('noor', str);
      if (action) {
        var b = el(action.href ? 'a' : 'button', 'btn btn-sm ' + (action.book ? 'btn-book' : 'btn-glass glass'), action.label);
        b.style.display = 'flex';
        if (action.href) { b.href = action.href; b.target = '_blank'; b.rel = 'noopener'; }
        else { b.type = 'button'; b.addEventListener('click', action.run); }
        m.appendChild(b);
      }
      setQuick(choices);
      msgs.scrollTop = msgs.scrollHeight;
    }, reduceMotion ? 50 : 750);
  }
  function ask(q) { bubble('me', q); reply(q); }
  function reply(q) {
    var spec = SPECIALTIES.filter(function (s) {
      return q.indexOf(s.name) !== -1 || s.procs.some(function (p) { return q.indexOf(p[0]) !== -1; });
    })[0];
    if (spec) {
      var i = SPECIALTIES.indexOf(spec);
      return say(spec.summary + ' التكلفة بتتحدد بعد الكشف حسب الحالة. تحب تشوف التفاصيل ولا نحجز كشف؟', MAIN_CHOICES,
        { label: 'احجز كشف ' + spec.name, book: true, run: function () { openBooking({ proc: spec.name }); } });
    }
    if (/مناسب|اختار|محتار/.test(q)) return say('قولي المنطقة اللي حابب تحسنها، وأنا أقولك الإجراءات المتاحة ليها.', SPECIALTIES.map(function (s) { return s.name; }));
    if (/ميعاد|مواعيد|فرع|فروع|مكان|عنوان/.test(q)) return say('طنطا: الأحد والأربعاء من 3 لـ 6 مساءً. التجمع الخامس (CMC Clinics): الثلاثاء من 3 لـ 5 مساءً. والكشف الأونلاين الأحد والأربعاء بعد 6 مساءً.', MAIN_CHOICES);
    if (/سعر|تكلفة|بكام|كام/.test(q)) return say('سعر الكشف 450 جنيه في طنطا، و600 في التجمع، و700 أونلاين. أسعار العمليات بتتحدد بعد الكشف لأنها بتختلف من حالة للتانية.', MAIN_CHOICES,
      { label: 'احجز كشف', book: true, run: function () { openBooking(); } });
    if (/حجز|احجز/.test(q)) return say('تمام، هفتحلك الحجز. اختار الفرع واليوم واكتب رقمك، والتأكيد هيوصلك على واتساب.', MAIN_CHOICES,
      { label: 'افتح الحجز', book: true, run: function () { openBooking(); } });
    if (/صور|صورة/.test(q)) return say('الاستشارة بالصور بتكون على واتساب العيادة عشان خصوصيتك.', MAIN_CHOICES,
      { label: 'افتح واتساب', href: WA });
    say('سؤال مهم. في النسخة النهائية هرد عليه من بيانات العيادة مباشرة. لحد ده، أقدر أحجزلك كشف أو أحولك لفريق العيادة على واتساب.', MAIN_CHOICES);
  }
  $('#nrForm').addEventListener('submit', function (e) {
    e.preventDefault();
    var v = $('#nrInput').value.trim();
    if (!v) return;
    $('#nrInput').value = '';
    ask(v);
  });

  /* buttons: rolling label on hover */
  $$('.btn').forEach(function (b) {
    var node = Array.prototype.filter.call(b.childNodes, function (n) { return n.nodeType === 3 && n.textContent.trim(); })[0];
    if (!node) return;
    var label = node.textContent.trim();
    var roll = el('span', 'roll'), inner = text('span', '', label);
    inner.setAttribute('data-t', label);
    roll.appendChild(inner);
    b.replaceChild(roll, node);
  });

  /* counters: the real number is in the HTML; motion plays on top */
  if ('IntersectionObserver' in window && !reduceMotion) {
    var countIO = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        countIO.unobserve(en.target);
        var n = en.target, to = Number(n.getAttribute('data-to')), t0 = null;
        function frame(t) {
          if (t0 === null) t0 = t;
          var k = Math.min(1, (t - t0) / 1400);
          n.textContent = String(Math.round(to * (1 - Math.pow(1 - k, 3))));
          if (k < 1) requestAnimationFrame(frame);
        }
        setTimeout(function () { requestAnimationFrame(frame); }, 900);
      });
    }, { threshold: 0.6 });
    $$('.count').forEach(function (n) { countIO.observe(n); });
  }

  /* bottom tabs follow the section in view */
  var tabLinks = $$('[data-tab]');
  if ('IntersectionObserver' in window) {
    var secIO = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting || !$('[data-tab="' + en.target.id + '"]')) return;
        tabLinks.forEach(function (t) {
          var on = t.getAttribute('data-tab') === en.target.id;
          t.classList.toggle('on', on);
          if (on) t.setAttribute('aria-current', 'location'); else t.removeAttribute('aria-current');
        });
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    ['top', 'procedures', 'videos', 'results', 'doctor', 'branches'].forEach(function (id) { var s = document.getElementById(id); if (s) secIO.observe(s); });
  }

  setBranch('tanta');
})();
