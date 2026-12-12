// Lake Elsinore Nails concept mockup (Canyon Wake Web Design). No libraries.
(function () {
  'use strict';
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return [].slice.call((r || document).querySelectorAll(s)); };
  // EN / ES: i18n.js swaps the HTML copy; strings built here read the language through L() and redraw via I.on()
  var I = window.CWI18N || { lang: 'en', on: function () {} };
  function L(en, es) { return I.lang === 'es' ? es : en; }

  /* ---------- header shadow + active link ---------- */
  var head = $('.site-head');
  function onScroll() { head.classList.toggle('scrolled', window.scrollY > 8); }
  window.addEventListener('scroll', onScroll, { passive: true }); onScroll();
  if ('IntersectionObserver' in window) {
    var navLinks = $$('.main-nav a');
    var secIO = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (!e.isIntersecting) return;
        navLinks.forEach(function (a) { a.classList.toggle('is-on', a.getAttribute('href') === '#' + e.target.id); });
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    $$('main section[id]').forEach(function (s) { secIO.observe(s); });
  }

  /* ---------- phone menu: opens top-down, closes in reverse ---------- */
  var btn = $('.menu-btn'), drawer = $('#drawer');
  var items = $$('.drawer-links li', drawer), foot = $('.drawer-foot', drawer);
  var closeTimer = null;
  function setDelays(open) {
    var n = items.length;
    items.forEach(function (li, i) { li.style.transitionDelay = reduce ? '0s' : ((open ? 120 + i * 55 : (n - 1 - i) * 40) + 'ms'); });
    foot.style.transitionDelay = reduce ? '0s' : (open ? 120 + n * 55 : 0) + 'ms';
    drawer.style.transitionDelay = reduce ? '0s' : (open ? '0ms' : (n * 40 + 80) + 'ms');
  }
  function openMenu() {
    clearTimeout(closeTimer);
    drawer.hidden = false;
    setDelays(true);
    void drawer.offsetHeight;
    drawer.classList.add('open');
    btn.setAttribute('aria-expanded', 'true');
    $('.mb-label', btn).textContent = L('Close', 'Cerrar');
    document.documentElement.classList.add('menu-open');
  }
  function closeMenu(focusBtn) {
    if (btn.getAttribute('aria-expanded') !== 'true') return;
    setDelays(false);
    drawer.classList.remove('open');
    btn.setAttribute('aria-expanded', 'false');
    $('.mb-label', btn).textContent = L('Menu', 'Menú');
    document.documentElement.classList.remove('menu-open');
    closeTimer = setTimeout(function () { drawer.hidden = true; }, reduce ? 0 : items.length * 40 + 700);
    if (focusBtn) btn.focus();
  }
  function paintMenuLabel() { $('.mb-label', btn).textContent = btn.getAttribute('aria-expanded') === 'true' ? L('Close', 'Cerrar') : L('Menu', 'Menú'); }
  paintMenuLabel(); I.on(paintMenuLabel);
  btn.addEventListener('click', function () { btn.getAttribute('aria-expanded') === 'true' ? closeMenu() : openMenu(); });
  $$('a', drawer).forEach(function (a) { a.addEventListener('click', function () { closeMenu(); }); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeMenu(true); });
  window.addEventListener('resize', function () { if (window.innerWidth >= 1100) closeMenu(); });

  /* ---------- logo: all the way to the top ---------- */
  $('.brand').addEventListener('click', function (e) {
    e.preventDefault();
    closeMenu();
    window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' });
    if (history.replaceState) history.replaceState(null, '', location.pathname + location.search);
  });

  /* ---------- reveals ---------- */
  var revs = $$('.reveal');
  if ('IntersectionObserver' in window && !reduce) {
    var rIO = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); rIO.unobserve(e.target); } }); }, { rootMargin: '0px 0px -8% 0px', threshold: .08 });
    revs.forEach(function (el) { rIO.observe(el); });
  } else revs.forEach(function (el) { el.classList.add('in'); });

  /* ---------- open / closed, in salon time (Pacific) ---------- */
  function laNow() {
    try {
      var parts = new Intl.DateTimeFormat('en-US', { timeZone: 'America/Los_Angeles', weekday: 'short', hour: 'numeric', minute: 'numeric', hourCycle: 'h23' }).formatToParts(new Date());
      var o = {}; parts.forEach(function (p) { o[p.type] = p.value; });
      var day = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(o.weekday);
      return { day: day, min: (+o.hour % 24) * 60 + (+o.minute) };
    } catch (e) { var d = new Date(); return { day: d.getDay(), min: d.getHours() * 60 + d.getMinutes() }; }
  }
  function hoursFor(day) { return day === 0 ? [600, 1080, '10 am', '6 pm'] : [570, 1170, '9:30 am', '7:30 pm']; }
  var now = laNow(), h = hoursFor(now.day), isOpen = now.min >= h[0] && now.min < h[1];
  var st = $('[data-status]'), ol = $('[data-open-line]');
  function paintStatus() {
    var line;
    if (isOpen) line = L('<strong>Open now</strong> · until ' + h[3] + ' today', '<strong>Abierto ahora</strong> · hasta las ' + h[3] + ' hoy');
    else if (now.min < h[0]) line = L('<strong>Closed now</strong> · opens ' + h[2] + ' today', '<strong>Cerrado ahora</strong> · abre hoy a las ' + h[2]);
    else { var t = hoursFor((now.day + 1) % 7); line = L('<strong>Closed now</strong> · opens ' + t[2] + ' tomorrow', '<strong>Cerrado ahora</strong> · abre mañana a las ' + t[2]); }
    if (st) $('[data-status-main]', st).innerHTML = line;
    if (ol) ol.innerHTML = isOpen ? L('Open now · until ' + h[3], 'Abierto ahora · hasta las ' + h[3]) : L('Closed now · open 7 days a week', 'Cerrado ahora · abierto los 7 días de la semana');
  }
  if (st) st.classList.toggle('closed', !isOpen);
  if (ol) ol.classList.add(isOpen ? 'open' : 'closed');
  paintStatus(); I.on(paintStatus);
  var tr = $('.hours tr[data-day="' + now.day + '"]'); if (tr) tr.classList.add('today');

  /* ---------- marquees: photo strip glides left, reviews glide right ---------- */
  $$('[data-marquee]').forEach(function (box) {
    if (reduce) return;
    var track = box.firstElementChild;
    [].slice.call(track.children).forEach(function (c) {
      var k = c.cloneNode(true); k.setAttribute('aria-hidden', 'true');
      $$('a,button,[tabindex]', k).forEach(function (x) { x.setAttribute('tabindex', '-1'); });
      track.appendChild(k);
    });
    function setDur() { box.style.setProperty('--mq-dur', Math.max(20, (track.scrollWidth / 2) / (box.dataset.marquee === 'right' ? 34 : 42)) + 's'); }
    setDur(); window.addEventListener('resize', setDur);
    box.classList.add('mq-on'); if (box.dataset.marquee === 'right') box.classList.add('mq-right');
    var t = 0, hold = false;
    function pause() { clearTimeout(t); box.classList.add('is-paused'); }
    function resume(ms) { clearTimeout(t); if (hold) return; t = setTimeout(function () { box.classList.remove('is-paused'); }, ms || 0); }
    /* type-snap follow-up (2026-12-13): one tiny pause/play control for the review glide (WCAG 2.2.2); the label swaps, no aria-pressed */
    var pb = box.id ? document.querySelector('.rev-pause[aria-controls="' + box.id + '"]') : null;
    if (pb) {
      var pbLabel = $('span', pb);
      var pbSet = function () { pbLabel.textContent = hold ? L('Play reviews', 'Reanudar reseñas') : L('Pause reviews', 'Pausar reseñas'); pb.classList.toggle('is-paused', hold); };
      pb.addEventListener('click', function () { hold = !hold; if (hold) pause(); else resume(0); pbSet(); });
      I.on(pbSet); pbSet();
    }
    box.addEventListener('mouseenter', pause); box.addEventListener('mouseleave', function () { resume(150); });
    box.addEventListener('focusin', pause); box.addEventListener('focusout', function () { resume(300); });
    box.addEventListener('touchstart', pause, { passive: true });
    box.addEventListener('touchend', function () { resume(2200); }, { passive: true });
    box.addEventListener('touchcancel', function () { resume(2200); }, { passive: true });
  });

  /* ---------- live map: a keyboard ring on its frame (type-snap follow-up, 2026-12-13) ----------
     Once focus is inside the cross-origin map, Chrome matches neither :focus nor :focus-visible on the <iframe>,
     and the iframe's own ring is clipped by the rounded frame. So the frame gets .is-focus while the map holds
     keyboard focus (a Tab pressed just before), and loses it when focus comes back to the page. A pointer click into
     the map draws no ring (its pointerdown happens inside the map, so no Tab is recent). */
  var mapF = $('.map-frame'), mapI = mapF && $('iframe', mapF), tabAt = 0;
  if (mapI) {
    document.addEventListener('keydown', function (e) { if (e.key === 'Tab') tabAt = Date.now(); }, true);
    window.addEventListener('blur', function () { var k = Date.now() - tabAt < 400; setTimeout(function () { mapF.classList.toggle('is-focus', k && document.activeElement === mapI); }, 0); });
    window.addEventListener('focus', function () { mapF.classList.remove('is-focus'); });
    /* the embed's own labels ("Open in Maps") follow the page language */
    var mapSrc = mapI.getAttribute('src').replace(/&hl=[a-z]+/, '');
    var mapLang = function (l) { var u = mapSrc + (l === 'es' ? '&hl=es' : ''); if (mapI.getAttribute('src') !== u) mapI.setAttribute('src', u); };
    I.on(mapLang); mapLang(I.lang);
  }

  /* ---------- salon hotspots ---------- */
  var hots = $$('.hot');
  function closeHots(except) { hots.forEach(function (b) { if (b === except) return; b.setAttribute('aria-expanded', 'false'); $('#' + b.getAttribute('aria-controls')).hidden = true; }); }
  hots.forEach(function (b) {
    b.addEventListener('click', function (e) {
      e.stopPropagation();
      var open = b.getAttribute('aria-expanded') !== 'true';
      closeHots(b);
      b.setAttribute('aria-expanded', String(open));
      $('#' + b.getAttribute('aria-controls')).hidden = !open;
    });
  });
  document.addEventListener('click', function () { closeHots(); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeHots(); });

  /* ---------- FAQ: 3 on phone, 5 on desktop, then More ---------- */
  var faq = $('[data-faq]');
  if (faq) {
    var qas = $$('.qa', faq), more = $('[data-faq-more]', faq), expanded = false;
    var mq = window.matchMedia('(min-width: 1000px)');
    function applyFaq() {
      var limit = mq.matches ? 5 : 3;
      qas.forEach(function (q, i) { q.classList.toggle('is-hidden', !expanded && i >= limit); });
      more.hidden = qas.length <= limit;
    }
    var label = $('[data-faq-label]', more);
    function paintFaqLabel() { label.textContent = expanded ? L('Fewer questions', 'Menos preguntas') : L('More questions', 'Más preguntas'); }
    paintFaqLabel(); I.on(paintFaqLabel);
    more.addEventListener('click', function () {
      var limit = mq.matches ? 5 : 3;
      expanded = !expanded; applyFaq();
      more.setAttribute('aria-expanded', String(expanded));
      paintFaqLabel();
      more.classList.toggle('is-less', expanded);
      if (expanded) { var next = qas[limit]; if (next) $('summary', next).focus({ preventScroll: true }); }
      else { $('#faq-h').scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' }); }
    });
    if (mq.addEventListener) mq.addEventListener('change', applyFaq);
    applyFaq();
  }

  /* ---------- Build your set (add-on) ---------- */
  var form = $('#builder');
  if (!form) return;
  var NS = 'http://www.w3.org/2000/svg';
  var tipsG = $('[data-tips]', form);
  var SERVICES = {
    mani: { name: 'Classic manicure', code: 'MANI', time: 30, hands: true },
    gelmani: { name: 'Gel manicure', code: 'GEL', time: 45, hands: true, gel: true },
    acrylic: { name: 'Acrylic full set', code: 'ACR', time: 75, hands: true, gel: true, xl: true },
    dip: { name: 'Dip powder', code: 'DIP', time: 60, hands: true, gel: true },
    pedi: { name: 'Pedicure', code: 'PEDI', time: 45, hands: false },
    combo: { name: 'Mani + pedi', code: 'DUO', time: 75, hands: true }
  };
  var LEN = { short: [64, 'Short', 'S', 0], medium: [92, 'Medium', 'M', 0], long: [122, 'Long', 'L', 10], xl: [152, 'Extra long', 'XL', 20] };
  var SHADE = { nude: ['#E4C3B3', 'Nude'], milk: ['#F3F1EC', 'Milky white'], lake: ['#6F9FB4', 'Lake blue'], cherry: ['#9E2335', 'Cherry'], ink: ['#1B1F27', 'Midnight'] };
  var EXTRAS = { gel: ['Gel polish', 15], french: ['French tip', 10], chrome: ['Chrome', 10], art: ['Nail art', 15], spa: ['Spa treatment', 15] };
  var SHAPE_N = { round: 'Round', square: 'Square', almond: 'Almond', coffin: 'Coffin' };
  // Spanish names for everything the ticket prints (looked up by the English name)
  var ES = {
    'Classic manicure': 'Manicure clásico', 'Gel manicure': 'Manicure de gel', 'Acrylic full set': 'Set completo de acrílico', 'Dip powder': 'Polvo dip', 'Pedicure': 'Pedicure', 'Mani + pedi': 'Mani + pedi',
    'Round': 'Redonda', 'Square': 'Cuadrada', 'Almond': 'Almendrada', 'Coffin': 'Coffin',
    'Short': 'Corto', 'Medium': 'Mediano', 'Long': 'Largo', 'Extra long': 'Extra largo',
    'Nude': 'Nude', 'Milky white': 'Blanco lechoso', 'Lake blue': 'Azul lago', 'Cherry': 'Cereza', 'Midnight': 'Medianoche',
    'Gel polish': 'Esmalte gel', 'French tip': 'Punta francesa', 'Chrome': 'Cromo', 'Nail art': 'Arte en uñas', 'Spa treatment': 'Tratamiento de spa',
    'Service': 'Servicio', 'Shape': 'Forma', 'Length': 'Largo', 'Shade': 'Tono', 'Add-ons': 'Extras',
    'Toes: natural': 'Pies: natural', 'Toes': 'Pies', 'None': 'Ninguno',
    'toes stay short & natural': 'en los pies se queda corto y natural', 'extra long needs acrylic': 'extra largo es solo con acrílico'
  };
  function trn(x) { return I.lang === 'es' && ES[x] ? ES[x] : x; }

  // five swatch sticks: hand layout and toe layout
  var X = [-184, -92, 0, 92, 184];
  var HAND = { w: [.9, 1, 1.06, 1, .88], lift: [4, 26, 36, 26, 4], rot: [-9, -4.5, 0, 4.5, 9] };
  var TOE = { w: [1.38, 1, .92, .84, .76], len: [1.72, 1.6, 1.56, 1.52, 1.48], lift: [30, 22, 12, 2, -6], rot: [-4, -2, 0, 3, 6] }; // hw = 26*w, L = hw*len

  function f(n) { return Math.round(n * 10) / 10; }
  function nailPath(shape, L, hw) {
    var h = hw, y1, a, b;
    if (shape === 'square') { y1 = -L + 7; a = [-h, -L, -h * .5, -L]; b = [h * .5, -L, h, -L]; }
    else if (shape === 'almond') { y1 = -L * .5; a = [-h, -L * .86, -h * .34, -L]; b = [h * .34, -L, h, -L * .86]; }
    else if (shape === 'coffin') { y1 = -L * .46; a = [-h * .6, -L * .99, -h * .5, -L]; b = [h * .5, -L, h * .6, -L * .99]; }
    else { var r = Math.min(h, L * .6); y1 = -L + r; a = [-h, y1 - .552 * r, -.552 * h, -L]; b = [.552 * h, -L, h, y1 - .552 * r]; }
    return 'M' + f(-h) + ' 0L' + f(-h) + ' ' + f(y1) + 'C' + a.map(f).join(' ') + ' 0 ' + f(-L) + 'C' + b.map(f).join(' ') + ' ' + f(h) + ' ' + f(y1) + 'L' + f(h) + ' 0Q0 ' + f(h * .55) + ' ' + f(-h) + ' 0Z';
  }
  // pedicure tips: short, wide squoval free edge, slightly narrower at the cuticle, half-moon base (art wiring 2026-12-12)
  function toePath(L, hw) {
    var hb = hw * .9, rc = hw * .42, dome = hw * .07, k = .45;
    return 'M' + f(-hb) + ' 0C' + f(-hb) + ' ' + f(-L * .35) + ' ' + f(-hw) + ' ' + f(-L * .5) + ' ' + f(-hw) + ' ' + f(-L + rc) +
      'C' + f(-hw) + ' ' + f(-L + rc * k) + ' ' + f(-hw + rc * k) + ' ' + f(-L - dome * .6) + ' ' + f(-hw + rc) + ' ' + f(-L - dome * .8) +
      'Q0 ' + f(-L - dome * 1.6) + ' ' + f(hw - rc) + ' ' + f(-L - dome * .8) +
      'C' + f(hw - rc * k) + ' ' + f(-L - dome * .6) + ' ' + f(hw) + ' ' + f(-L + rc * k) + ' ' + f(hw) + ' ' + f(-L + rc) +
      'C' + f(hw) + ' ' + f(-L * .5) + ' ' + f(hb) + ' ' + f(-L * .35) + ' ' + f(hb) + ' 0Q0 ' + f(hw * .62) + ' ' + f(-hb) + ' 0Z';
  }
  function el(name, attrs, parent) { var e = document.createElementNS(NS, name); for (var k in attrs) e.setAttribute(k, attrs[k]); if (parent) parent.appendChild(e); return e; }
  function setD(path, d) { path.setAttribute('d', d); path.style.d = 'path("' + d + '")'; }

  var sticksG = $('[data-sticks]', form);
  function box(r, x, y, w, hh) { r.setAttribute('x', x); r.setAttribute('y', y); r.setAttribute('width', w); r.setAttribute('height', hh); r.style.x = x + 'px'; r.style.y = y + 'px'; r.style.width = w + 'px'; r.style.height = hh + 'px'; }
  var tips = X.map(function (x, i) {
    // stick: frosted acrylic, glued under the tip, fading into the pad (all sticks sit in one masked layer behind the nails)
    var sg = el('g', { 'class': 'tip' }, sticksG);
    el('rect', { x: -5.5, y: -10, width: 11, height: 124, rx: 5.5, fill: '#B7C2C7' }, sg);
    el('rect', { x: 1.2, y: -10, width: 4.3, height: 124, rx: 2.1, fill: '#8DA2AB' }, sg);
    el('rect', { x: -3.6, y: -4, width: 1.8, height: 112, rx: .9, fill: '#fff', opacity: .6 }, sg);
    var contact = el('path', { fill: '#10232E', opacity: .38 }, sg);
    var g = el('g', { 'class': 'tip' }, tipsG);
    var clip = el('clipPath', { id: 'nc' + i }, g);
    var clipPath = el('path', {}, clip);
    var topClip = el('clipPath', { id: 'nt' + i }, g);
    var topRect = el('rect', {}, topClip);
    var nail = el('path', {}, g);
    var inner = el('g', { 'clip-path': 'url(#nc' + i + ')' }, g);
    var french = el('path', { fill: '#FBFAF6', opacity: 0 }, inner);
    var chrome = el('path', { fill: 'url(#chromeG)', opacity: 0 }, inner);
    var art = el('g', { opacity: 0 }, inner);
    var artDots = [el('circle', { cx: -9, cy: 0, r: 3.4 }, art), el('circle', { cx: 0, cy: -8, r: 4.4 }, art), el('circle', { cx: 9, cy: 0, r: 3.4 }, art), el('circle', { cx: 0, cy: 5, r: 2.2 }, art)];
    var artWave = el('path', { d: 'M-20 22c5-5 10-5 15 0s10 5 15 0 10-5 15 0', fill: 'none', 'stroke-width': 2.4, 'stroke-linecap': 'round' }, art);
    var ramp = el('rect', { fill: 'url(#cc)' }, inner);
    var edge = el('path', { fill: 'none', stroke: 'rgba(16,35,46,.22)', 'stroke-width': 3.5 }, inner);
    var rim = el('path', { fill: 'none', stroke: 'rgba(255,255,255,.42)', 'clip-path': 'url(#nt' + i + ')' }, inner);
    var gloss = el('path', { fill: 'none', stroke: '#fff', 'stroke-linecap': 'round' }, g);
    var spec = el('ellipse', { fill: '#fff' }, g);
    return { g: g, sg: sg, x: x, contact: contact, clipPath: clipPath, topRect: topRect, nail: nail, french: french, chrome: chrome, art: art, artDots: artDots, artWave: artWave, ramp: ramp, edge: edge, rim: rim, gloss: gloss, spec: spec };
  });

  var rowsEl = $('[data-rows]', form), timeEl = $('[data-time]', form), codeEl = $('[data-code]', form), capEl = $('[data-caption]', form), lnote = $('[data-length-note]', form);
  var lastVals = {};
  function val(name) { var c = form.querySelector('input[name="' + name + '"]:checked'); return c ? c.value : null; }
  function radio(name, v) { return form.querySelector('input[name="' + name + '"][value="' + v + '"]'); }

  function update(changed) {
    var svc = SERVICES[val('service')];
    // rules: xl needs acrylic; gel polish add-on only for regular polish services; toes stay short and round
    var xl = radio('length', 'xl');
    xl.disabled = !svc.xl || !svc.hands;
    if (xl.disabled && xl.checked) radio('length', 'long').checked = true;
    var gelX = form.querySelector('input[name="extra"][value="gel"]');
    gelX.disabled = !!svc.gel;
    if (gelX.disabled) gelX.checked = false;
    $$('input[name="shape"], input[name="length"]', form).forEach(function (i) { if (i.value !== 'xl') i.disabled = !svc.hands; });
    lnote.textContent = !svc.hands ? trn('toes stay short & natural') : (svc.xl ? '' : trn('extra long needs acrylic'));

    var shape = svc.hands ? val('shape') : 'square';
    var lenKey = svc.hands ? val('length') : 'short';
    var len = LEN[lenKey], shade = SHADE[val('shade')];
    var extras = $$('input[name="extra"]:checked', form).map(function (i) { return i.value; });
    var lay = svc.hands ? HAND : TOE;
    var dark = /cherry|ink|lake/.test(val('shade'));

    tips.forEach(function (t, i) {
      var hands = svc.hands;
      var hw = (hands ? 27 : 26) * lay.w[i];
      var L = hands ? len[0] * (.92 + lay.w[i] * .08) : hw * TOE.len[i];
      var baseY = 300 - lay.lift[i], q = hands ? .55 : .62;
      [t.g, t.sg].forEach(function (g) {
        g.style.transform = 'translate(' + (260 + t.x) + 'px,' + baseY + 'px) rotate(' + lay.rot[i] + 'deg)';
        g.setAttribute('transform', 'translate(' + (260 + t.x) + ' ' + baseY + ') rotate(' + lay.rot[i] + ')');
      });
      var d = hands ? nailPath(shape, L, hw) : toePath(L, hw);
      setD(t.nail, d); setD(t.clipPath, d); setD(t.chrome, d); setD(t.rim, d);
      setD(t.contact, 'M-5.5 0Q0 ' + f(hw * q) + ' 5.5 0V' + f(hw * q * .3 + 9) + 'Q0 ' + f(hw * q + 9) + ' -5.5 ' + f(hw * q * .3 + 9) + 'Z');
      t.nail.style.fill = shade[0]; t.nail.setAttribute('fill', shade[0]);
      // French: a smile line whose horns run down the side walls
      var yS = -L * .68, dep = Math.min(hw * .5, L * .18);
      setD(t.french, 'M' + f(-hw - 3) + ' ' + f(yS + dep) + 'Q0 ' + f(yS - dep * 1.4) + ' ' + f(hw + 3) + ' ' + f(yS + dep) + 'V' + f(-L - 6) + 'H' + f(-hw - 3) + 'Z');
      t.french.style.opacity = extras.indexOf('french') > -1 ? 1 : 0;
      t.chrome.style.opacity = extras.indexOf('chrome') > -1 ? .82 : 0;
      var artOn = extras.indexOf('art') > -1 && (i === 1 || i === 3);
      t.art.style.opacity = artOn ? 1 : 0;
      t.art.style.transform = 'translateY(' + (-L * .52) + 'px)';
      var ac = dark ? '#F1E6D4' : '#2E6577';
      t.artDots.forEach(function (c) { c.setAttribute('fill', ac); });
      t.artWave.setAttribute('stroke', ac);
      // C-curve ramp, proximal edge, lit free-edge rim
      box(t.ramp, f(-hw), f(-L - 4), f(hw * 2), f(L + 24));
      var b = hands ? hw : hw * .9;
      setD(t.edge, 'M' + f(-b) + ' 0Q0 ' + f(hw * q) + ' ' + f(b) + ' 0');
      t.rim.setAttribute('stroke-width', hands ? 2.6 : 2);
      box(t.topRect, f(-hw - 6), f(-L - 6), f(hw * 2 + 12), f(hands ? Math.min(L * .42, 16) : L * .2));
      var glossy = svc.gel || extras.indexOf('gel') > -1;
      setD(t.gloss, 'M' + f(-hw * .5) + ' ' + f(-L * .2) + 'Q' + f(-hw * .64) + ' ' + f(-L * .5) + ' ' + f(-hw * .32) + ' ' + f(-L * .78));
      t.gloss.style.opacity = glossy ? .8 : .48;
      t.gloss.style.strokeWidth = (glossy ? 5 : 3.6) + 'px';
      var sx = f(-hw * .1), sy = f(-L * .86);
      t.spec.setAttribute('cx', sx); t.spec.setAttribute('cy', sy);
      t.spec.setAttribute('rx', glossy ? 3.4 : 2.4); t.spec.setAttribute('ry', glossy ? 2 : 1.4);
      t.spec.setAttribute('opacity', glossy ? .85 : .5);
      t.spec.setAttribute('transform', 'rotate(-18 ' + sx + ' ' + sy + ')');
    });

    // ticket
    var mins = svc.time + (svc.hands ? (svc.xl ? len[3] : (lenKey === 'long' ? 10 : 0)) : 0);
    extras.forEach(function (x) { mins += EXTRAS[x][1]; });
    var rows = [
      ['Service', trn(svc.name)],
      ['Shape', svc.hands ? trn(SHAPE_N[shape]) : trn('Toes: natural')],
      ['Length', svc.hands ? trn(len[1]) : trn('Short')],
      ['Shade', trn(shade[1])],
      ['Add-ons', extras.length ? extras.map(function (x) { return trn(EXTRAS[x][0]); }).join(', ') : trn('None')]
    ];
    var vals = {};
    rowsEl.innerHTML = rows.map(function (r) {
      vals[r[0]] = r[1];
      var flash = lastVals[r[0]] !== undefined && lastVals[r[0]] !== r[1] && !reduce;
      return '<dt>' + trn(r[0]) + '</dt><dd' + (flash ? ' class="flash"' : '') + '>' + r[1] + '</dd>';
    }).join('');
    lastVals = vals;
    var hrs = Math.floor(mins / 60), m = mins % 60;
    timeEl.textContent = L('about ', 'aprox. ') + (hrs ? hrs + L(' hr', ' h') + (m ? ' ' + m + ' min' : '') : m + ' min');
    codeEl.textContent = 'LEN · ' + svc.code + (svc.hands ? '-' + shape.slice(0, 3).toUpperCase() + '-' + len[2] : '');
    capEl.textContent = [trn(svc.name), svc.hands ? trn(SHAPE_N[shape]) : trn('Toes'), svc.hands ? trn(len[1]) : trn('Short'), trn(shade[1])].concat(extras.map(function (x) { return trn(EXTRAS[x][0]); })).join(' · ');

    if (changed && !reduce) {
      var fs = changed.closest('.b-group');
      if (fs) { fs.classList.add('bump'); setTimeout(function () { fs.classList.remove('bump'); }, 500); }
    }
  }
  form.addEventListener('change', function (e) { update(e.target); });
  update(null);
  I.on(function () { lastVals = {}; update(null); });
})();
