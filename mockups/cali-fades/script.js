// Cali Fades concept: menu, live hours, service photo swap, cut chooser, review drag row, FAQ, reveals.
(function () {
  var doc = document.documentElement;
  doc.classList.add('js');
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  // EN/ES: lang.js swaps the static text; strings this script builds go through T() and are redrawn on the 'cwlang' event
  var T = function (s) { return window.CW ? CW.t(s) : s; };
  var isES = function () { return window.CW && CW.lang() === 'es'; };

  /* ---------- Header height for the drawer ---------- */
  var head = document.querySelector('.site-head');
  function setHead() { doc.style.setProperty('--head-h', Math.round(head.getBoundingClientRect().bottom) + 'px'); }
  var scrolled = false;
  function onScroll() { setHead(); var s = window.scrollY > 24; if (s !== scrolled) { scrolled = s; head.classList.toggle('is-scrolled', s); } }
  setHead(); onScroll(); window.addEventListener('resize', setHead); window.addEventListener('scroll', onScroll, { passive: true });

  /* ---------- Phone menu: stripe sweep open, the same sweep reversed on close ---------- */
  var btn = document.querySelector('.menu-btn'), drawer = document.getElementById('drawer'), label = btn.querySelector('.mb-label'), closeT = 0;
  function openMenu() {
    clearTimeout(closeT); setHead();
    drawer.hidden = false; drawer.classList.remove('is-closing');
    requestAnimationFrame(function () { requestAnimationFrame(function () { drawer.classList.add('is-open'); }); });
    btn.setAttribute('aria-expanded', 'true'); label.textContent = T('Close');
    document.body.style.overflow = 'hidden';
  }
  function closeMenu(focusBtn) {
    if (btn.getAttribute('aria-expanded') !== 'true') return;
    drawer.classList.add('is-closing'); drawer.classList.remove('is-open');
    btn.setAttribute('aria-expanded', 'false'); label.textContent = T('Menu');
    document.body.style.overflow = '';
    closeT = setTimeout(function () { drawer.hidden = true; drawer.classList.remove('is-closing'); }, reduce ? 0 : 520);
    if (focusBtn) btn.focus();
  }
  btn.addEventListener('click', function () { btn.getAttribute('aria-expanded') === 'true' ? closeMenu() : openMenu(); });
  drawer.addEventListener('click', function (e) { if (e.target.closest('a')) closeMenu(); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeMenu(true); });
  window.matchMedia('(min-width: 1181px)').addEventListener('change', function (m) { if (m.matches) closeMenu(); });

  /* ---------- Live hours (shop time, America/Los_Angeles) ---------- */
  function shopNow() {
    try {
      var p = new Intl.DateTimeFormat('en-US', { timeZone: 'America/Los_Angeles', weekday: 'short', hour: 'numeric', minute: 'numeric', hourCycle: 'h23' }).formatToParts(new Date());
      var o = {}; p.forEach(function (x) { o[x.type] = x.value; });
      var days = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };
      return { d: days[o.weekday], m: (+o.hour % 24) * 60 + (+o.minute) };
    } catch (e) { var n = new Date(); return { d: n.getDay(), m: n.getHours() * 60 + n.getMinutes() }; }
  }
  function nextOpen(d, m) {
    var es = isES(), names = es ? ['el domingo', 'el lunes', 'el martes', 'el miércoles', 'el jueves', 'el viernes', 'el sábado'] : ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    if (d >= 2 && d <= 6 && m < 540) return es ? 'hoy a las 9 am' : 'today at 9 am';
    for (var k = 1; k <= 7; k++) { var nd = (d + k) % 7; if (nd >= 2 && nd <= 6) return (k === 1 ? (es ? 'mañana' : 'tomorrow') : names[nd]) + (es ? ' a las 9 am' : ' at 9 am'); }
  }
  function paintHours() {
    var t = shopNow(), open = t.d >= 2 && t.d <= 6 && t.m >= 540 && t.m < 1020;
    var es = isES();
    var heroTxt = open ? (es ? 'Abierto ahora · sin cita hasta las 5 pm' : 'Open now · walk-ins until 5 pm') : (es ? 'Cerrado ahora · abre ' : 'Closed now · opens ') + nextOpen(t.d, t.m);
    var hs = document.querySelector('[data-status]'); if (hs) hs.textContent = heroTxt;
    var chip = document.querySelector('.chip-live'); if (chip) chip.classList.toggle('is-open', open);
    var on = document.querySelector('[data-open]'); if (on) { on.classList.toggle('is-open', open); on.querySelector('[data-open-text]').textContent = open ? (es ? 'Abierto ahora, llega sin cita hasta las 5 pm' : 'Open now, walk in until 5 pm') : (es ? 'Cerrado ahora · abre ' : 'Closed now · opens ') + nextOpen(t.d, t.m); }
    document.querySelectorAll('.hours tr').forEach(function (r) { r.classList.toggle('today', +r.dataset.day === t.d); });
  }
  paintHours(); setInterval(paintHours, 60000);

  /* ---------- Services: hover/tap swaps the framed photo ---------- */
  var svcs = [].slice.call(document.querySelectorAll('.svc')), frameImgs = [].slice.call(document.querySelectorAll('.svc-frame img')), tag = document.querySelector('[data-svc-tag]');
  function showSvc(li) {
    svcs.forEach(function (s) { s.classList.toggle('is-on', s === li); });
    frameImgs.forEach(function (im) { im.classList.toggle('is-on', im.dataset.svc === li.dataset.svc); });
    if (tag) tag.textContent = svcName(li);
    lazyFrames();
  }
  function svcName(li) { var n = li.querySelector('.svc-name'); return (n ? n.textContent : '').replace('*', '').trim(); }
  // the big framed photos (desktop only) load when the section comes near, not on first load
  var framesLoaded = false;
  function lazyFrames() {
    if (framesLoaded) return; framesLoaded = true;
    frameImgs.forEach(function (im) { if (im.dataset.src) { im.src = im.dataset.src; if (im.dataset.srcset) im.srcset = im.dataset.srcset; im.removeAttribute('data-src'); } });
  }
  var svcPhoto = document.querySelector('.svc-photo');
  if (svcPhoto && 'IntersectionObserver' in window) new IntersectionObserver(function (es, io) { if (es[0].isIntersecting) { io.disconnect(); lazyFrames(); } }, { rootMargin: '300px 0px' }).observe(svcPhoto);
  else lazyFrames();
  svcs.forEach(function (li) {
    li.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') showSvc(li); });
    li.addEventListener('focus', function () { showSvc(li); });
    li.addEventListener('click', function () { showSvc(li); });
  });

  /* ---------- Cut chooser ---------- */
  var U = 'images/p/';
  var CUTS = {
    skin: { n: '01', name: 'Skin fade', img: 'photo-1640301133543-41fe25ad6450', alt: 'A barber taking a client’s sides down to the skin with clippers', desc: 'Down to the skin at the bottom, blending up into the length on top. The sharpest look in the shop, and the one people ask about.', time: 'About 45 min', up: 'Every 2 weeks', sides: .04, top: .55, ask: 'Skin fade, start it low, leave some length on top.' },
    taper: { n: '02', name: 'Low taper', img: 'photo-1635273051839-003bf06a8751', alt: 'Clippers cleaning up the hair above a client’s ear', desc: 'Only the sideburns and neckline go short; everything else keeps its length. Clean but low-key, and it grows out well.', time: 'About 35 min', up: 'Every 3–4 weeks', sides: .45, top: .62, ask: 'Low taper at the temples and the neck, just clean it up.' },
    mid: { n: '03', name: 'Mid fade', img: 'photo-1647140655214-e4a2d914971f', alt: 'A barber blending a mid fade with a comb and scissors', desc: 'The fade starts around the temple for a balanced shape. Works with curls, waves or a textured crop on top.', time: 'About 40 min', up: 'Every 2–3 weeks', sides: .18, top: .45, ask: 'Mid fade, scissor the top and keep the texture.' },
    classic: { n: '04', name: 'Classic cut', img: 'photo-1701885183616-cf00e2db1a3b', alt: 'A barber cutting with comb and scissors for a classic shape', desc: 'Shorter at the sides, longer on top, cut with scissors over comb for a soft, tidy shape. Side part optional.', time: 'About 40 min', up: 'Every 4 weeks', sides: .62, top: .78, ask: 'Classic cut, scissors on the sides, part on the left.' },
    crew: { n: '05', name: 'Crew cut', img: 'photo-1493256338651-d82f7acb2b38', alt: 'A barber running clippers up the back of a client’s head', desc: 'One or two guard lengths all over with a clean, squared-off neckline. Quick, cool and easy in the Lake Elsinore heat.', time: 'About 20 min', up: 'Every 2–3 weeks', sides: .26, top: .18, ask: 'Crew cut, a #2 on the sides, #4 on top, and line it up.' },
    combo: { n: '06', name: 'Fade + beard', img: 'photo-1599011176306-4a96f1516d4d', alt: 'A barber shaping a client’s beard with scissors', desc: 'The full chair: your fade, plus a beard shaped and blended into it, lined up at the cheeks and neck with a razor finish.', time: 'About 60 min', up: 'Every 2 weeks', sides: .1, top: .5, ask: 'Low fade, blend it into the beard, line it all up.' }
  };
  var tabs = [].slice.call(document.querySelectorAll('.pick')), panel = document.getElementById('ch-panel');
  var body = panel && panel.querySelector('.ch-body'), chImg = panel && panel.querySelector('[data-ch-img]'), swapT = 0;
  function renderCut(c) {
    body.querySelector('[data-ch="kicker"]').textContent = T('Style ' + c.n + ' of the chair');
    body.querySelector('[data-ch="name"]').textContent = T(c.name);
    body.querySelector('[data-ch="desc"]').textContent = T(c.desc);
    body.querySelector('[data-ch="time"]').textContent = T(c.time);
    body.querySelector('[data-ch="upkeep"]').textContent = T(c.up);
    body.querySelector('[data-ch="ask"]').textContent = T(c.ask);
    body.querySelector('[data-ch-meter="sides"]').style.setProperty('--v', c.sides);
    body.querySelector('[data-ch-meter="top"]').style.setProperty('--v', c.top);
    var src = U + c.img.replace('photo-', '') + '-900x700.avif';
    if (chImg.getAttribute('src') !== src) chImg.src = src;
    chImg.alt = T(c.alt);
  }
  function setCut(tab, focus) {
    var c = CUTS[tab.dataset.cut]; if (!c) return;
    tabs.forEach(function (t) { var on = t === tab; t.setAttribute('aria-selected', on); t.tabIndex = on ? 0 : -1; });
    panel.setAttribute('aria-labelledby', tab.id);
    if (focus) tab.focus();
    document.dispatchEvent(new CustomEvent('cut:pick'));
    var apply = function () { renderCut(c); };
    clearTimeout(swapT);
    if (reduce) { apply(); return; }
    body.classList.add('is-swapping'); chImg.classList.add('is-swapping');
    swapT = setTimeout(function () {
      apply();
      var done = function () { body.classList.remove('is-swapping'); chImg.classList.remove('is-swapping'); };
      if (chImg.complete) requestAnimationFrame(done); else { chImg.onload = done; chImg.onerror = done; setTimeout(done, 900); }
    }, 220);
  }
  tabs.forEach(function (t, i) {
    t.addEventListener('click', function () { setCut(t); });
    t.addEventListener('keydown', function (e) {
      var k = e.key, n = null;
      if (k === 'ArrowRight' || k === 'ArrowDown') n = tabs[(i + 1) % tabs.length];
      else if (k === 'ArrowLeft' || k === 'ArrowUp') n = tabs[(i - 1 + tabs.length) % tabs.length];
      else if (k === 'Home') n = tabs[0]; else if (k === 'End') n = tabs[tabs.length - 1];
      if (n) { e.preventDefault(); setCut(n, true); }
    });
  });
  // preload chooser photos once the section is near
  if ('IntersectionObserver' in window && panel) new IntersectionObserver(function (es, io) {
    if (es[0].isIntersecting) { io.disconnect(); Object.keys(CUTS).forEach(function (k) { var im = new Image(); im.src = U + CUTS[k].img.replace('photo-', '') + '-900x700.avif'; }); }
  }, { rootMargin: '400px 0px' }).observe(panel);

  /* ---------- Reviews: drag with momentum, gentle auto-advance that pauses ---------- */
  var row = document.querySelector('.rv-row');
  if (row) {
    var down = false, sx = 0, sl = 0, vx = 0, lx = 0, lt = 0, raf = 0, moved = false, paused = false, auto = 0;
    row.addEventListener('pointerdown', function (e) {
      if (e.pointerType !== 'mouse') return; // touch uses native scrolling
      down = true; moved = false; sx = e.clientX; sl = row.scrollLeft; lx = e.clientX; lt = performance.now(); vx = 0; cancelAnimationFrame(raf);
      row.setPointerCapture(e.pointerId); row.classList.add('is-drag');
    });
    row.addEventListener('pointermove', function (e) {
      if (!down) return; var now = performance.now();
      row.scrollLeft = sl - (e.clientX - sx); if (Math.abs(e.clientX - sx) > 4) moved = true;
      vx = (e.clientX - lx) / Math.max(1, now - lt); lx = e.clientX; lt = now;
    });
    function release() {
      if (!down) return; down = false; row.classList.remove('is-drag');
      if (reduce) return; var v = -vx * 16;
      (function glide() { if (Math.abs(v) < .4) return; row.scrollLeft += v; v *= .94; raf = requestAnimationFrame(glide); })();
    }
    row.addEventListener('pointerup', release); row.addEventListener('pointercancel', release);
    row.addEventListener('click', function (e) { if (moved) { e.preventDefault(); e.stopPropagation(); } }, true);
    ['pointerenter', 'focusin', 'touchstart'].forEach(function (ev) { row.addEventListener(ev, function () { paused = true; }, { passive: true }); });
    ['pointerleave', 'focusout'].forEach(function (ev) { row.addEventListener(ev, function () { paused = false; }); });
    row.addEventListener('touchend', function () { setTimeout(function () { paused = false; }, 4000); }, { passive: true });
    // seamless glide: one cloned set follows the real one; pauses on hover, focus, touch and drag; still under reduced motion
    if (!reduce) {
      var track = row.querySelector('.rv-track'), originals = [].slice.call(track.children);
      originals.forEach(function (li) { var c = li.cloneNode(true); c.setAttribute('aria-hidden', 'true'); c.setAttribute('inert', ''); c.classList.add('is-clone'); track.appendChild(c); });
      row.classList.add('is-glide');
      var pos = row.scrollLeft, last = 0, SPEED = 26; // px per second
      var setW = function () { return track.children[originals.length].offsetLeft - originals[0].offsetLeft; };
      row.addEventListener('scroll', function () { if (Math.abs(row.scrollLeft - pos) > 3) pos = row.scrollLeft; }, { passive: true });
      (function tick(t) {
        var dt = last ? Math.min(64, t - last) : 0; last = t;
        var r = row.getBoundingClientRect();
        if (!paused && !down && !document.hidden && r.bottom > 0 && r.top < innerHeight) {
          pos += SPEED * dt / 1000; var w = setW();
          if (pos >= w) pos -= w;
          row.scrollLeft = pos;
        }
        requestAnimationFrame(tick);
      })(0);
    }
  }

  /* ---------- FAQ: 3 on phone, 5 on desktop, then More ---------- */
  var list = document.querySelector('[data-faq]');
  if (list) {
    var qs = [].slice.call(list.querySelectorAll('.q')), more = list.querySelector('.faq-more'), mq = window.matchMedia('(min-width: 761px)');
    function layoutFaq() {
      if (list.classList.contains('show-all')) return;
      var n = mq.matches ? 5 : 3;
      qs.forEach(function (q, i) { q.classList.toggle('is-extra', i >= n); });
      more.hidden = qs.length <= n;
      if (list.classList.contains('show-all')) more.hidden = false;
    }
    layoutFaq(); mq.addEventListener('change', layoutFaq);
    more.addEventListener('click', function () {
      var open = !list.classList.contains('show-all');
      list.classList.toggle('show-all', open);
      more.setAttribute('aria-expanded', String(open));
      more.firstChild.nodeValue = T(open ? 'Fewer questions' : 'More questions') + ' ';
      more.querySelector('span').textContent = open ? '−' : '+';
      if (open) { var first = list.querySelector('.q.is-extra summary'); if (first) first.focus(); }
      else { layoutFaq(); list.scrollIntoView({ block: 'nearest', behavior: reduce ? 'auto' : 'smooth' }); }
    });
  }

  /* ---------- Contact form: errors next to each field; honest status (wired to the shop's inbox at launch) ---------- */
  var form = document.querySelector('[data-form]');
  if (form) {
    var status = form.querySelector('[data-form-status]');
    var checks = [
      { f: form.querySelector('#f-name'), ok: function (v) { return v.trim().length > 0; } },
      { f: form.querySelector('#f-email'), ok: function (v) { return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim()); } },
      { f: form.querySelector('#f-msg'), ok: function (v) { return v.trim().length > 1; } }
    ];
    function mark(c) {
      var bad = !c.ok(c.f.value), err = document.getElementById(c.f.getAttribute('aria-describedby'));
      c.f.closest('.field').classList.toggle('has-err', bad); err.hidden = !bad;
      if (bad) c.f.setAttribute('aria-invalid', 'true'); else c.f.removeAttribute('aria-invalid');
      return !bad;
    }
    checks.forEach(function (c) { c.f.addEventListener('blur', function () { if (c.f.value) mark(c); }); c.f.addEventListener('input', function () { if (c.f.closest('.has-err')) mark(c); }); });
    form.addEventListener('submit', function (e) {
      var first = null;
      checks.forEach(function (c) { if (!mark(c) && !first) first = c.f; });
      if (first) { e.preventDefault(); status.textContent = ''; first.focus(); return; }
      if (form.getAttribute('action') === 'FORM_ENDPOINT') { e.preventDefault(); status.textContent = T('This mockup’s form is connected to the shop’s inbox at launch, so nothing was sent yet.'); }
    });
  }

  /* ---------- Language change: redraw everything this script wrote itself ---------- */
  document.addEventListener('cwlang', function () {
    label.textContent = T(btn.getAttribute('aria-expanded') === 'true' ? 'Close' : 'Menu');
    paintHours();
    var on = document.querySelector('.svc.is-on'); if (on && tag) tag.textContent = svcName(on);
    var cur = tabs.filter(function (t) { return t.getAttribute('aria-selected') === 'true'; })[0];
    if (cur && CUTS[cur.dataset.cut]) renderCut(CUTS[cur.dataset.cut]);
    if (form && status && status.textContent) status.textContent = T('This mockup’s form is connected to the shop’s inbox at launch, so nothing was sent yet.');
    if (more) more.firstChild.nodeValue = T(list.classList.contains('show-all') ? 'Fewer questions' : 'More questions') + ' ';
  });

  /* ---------- Reveals: alternate left / right ---------- */
  if (!reduce && 'IntersectionObserver' in window) {
    var els = [].slice.call(document.querySelectorAll('.sec-head, .svc, .pages, .hours-card, .map-card, .visit-photo, .ch-card, .ch-picks, .q, .faq-side, .ig-strip, .ct-form, .ct-art'));
    els.forEach(function (el, i) { el.classList.add('rv'); if (i % 2) el.classList.add('rv-r'); });
    var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }); }, { rootMargin: '0px 0px -8% 0px', threshold: .08 });
    els.forEach(function (el) { io.observe(el); });
  }
})();
