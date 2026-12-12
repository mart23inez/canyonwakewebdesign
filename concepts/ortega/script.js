// Ortega Street Barbers (concept), round 3. Vanilla JS, no dependencies.
// - Their work: one reel of every barber's photos (Mateo, Jordan, Alex, Nico) that glides on a loop.
//   It pauses on hover, on keyboard focus, while the tab is hidden or off screen, and with the pause button;
//   a tap on a photo stops or restarts it. Prev/next step one photo; the reel can be dragged or swiped.
//   Filters: All, then each barber. Under reduced motion the reel starts paused (the play button still works).
// - Booking pop-up: a native <dialog> (modal), opened by any [data-book] (value = barber to preselect) or #book.
//   Steps appear one at a time: barber (Any barber first), then the services, then a month calendar
//   (swipe or drag between months) with 15-minute times, then name, email and an optional phone.
//   Tab stays inside, Esc closes, focus goes back to whatever opened it. The form posts to FORM_ENDPOINT
//   in the real site; this concept validates in place and shows a confirmation, sending nothing.
// - FAQ "Four more questions", the logo back to the top, the shop-floor photo's reveal and parallax.
// - Round 4: the phone bar hides while the hero is on screen; the barber cards on phones get prev / next and "1 of 4".
// - Round 5: the reel runs faster (64 px/s); times sit in Morning / Midday / Afternoon tabs beside the calendar; changing
//   the barber clears service, day and time (back to step 2 with a prompt), changing the service clears day and time.
//   [data-service] on an opener ("Book a shave") preselects a service.
// - Round 7 (Derick): the reel is an auto-advancing slideshow again: it steps one photo every 3.2s, can be dragged, and
//   pauses on hover, focus and drag. Under reduced motion it is a plain scroll row (native scrolling, no transforms).
// - Round 8 (Derick): the reel has no buttons; it glides with momentum after a drag and pauses on hover, touch, drag and
//   focus. The barber cards on phones are a plain swipe row. Booking is one step per screen with a Back key; picking
//   an option moves on. "Any barber" shows the barber you'd get once a time is picked (sample logic).
// - Video-skills round: page scrolls go through window.OrtegaScroll (Lenis, from motion.js) when it exists; the reel
//   exposes window.OrtegaReel so motion.js can hold it and scrub it while the Work section is pinned.
(function () {
  'use strict';
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return [].slice.call((r || document).querySelectorAll(s)); };
  var smooth = function () { return reduce.matches ? 'auto' : 'smooth'; };
  var NAMES = { mateo: 'Mateo', jordan: 'Jordan', alex: 'Alex', nico: 'Nico' };
  var reelApi = null; // r13: what the larger-photo pop-up needs from the reel
  // one way to move the page: Lenis when motion.js has started it, the browser otherwise
  var pageTo = function (target) {
    if (window.OrtegaScroll) return window.OrtegaScroll.to(target);
    if (typeof target === 'number') window.scrollTo({ top: target, behavior: smooth() });
    else target.scrollIntoView({ behavior: smooth(), block: 'start' });
  };

  // ---------- logo goes to the top ----------
  $$('[data-top]').forEach(function (a) {
    a.addEventListener('click', function (e) {
      e.preventDefault(); pageTo(0);
      history.replaceState(null, '', location.pathname + location.search);
    });
  });

  // ---------- pull up a chair: reveal, then a slow parallax on the photo ----------
  var bleed = $('.bleed'), bimg = $('.bleed-img');
  if (bleed) {
    if ('IntersectionObserver' in window) {
      var bio = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { bleed.classList.add('is-in'); bio.disconnect(); } }); }, { threshold: 0.25 });
      bio.observe(bleed);
    } else bleed.classList.add('is-in');
    if (!reduce.matches && bimg) {
      var ticking = false;
      var move = function () {
        ticking = false;
        var r = bleed.getBoundingClientRect(), vh = window.innerHeight;
        if (r.bottom < 0 || r.top > vh) return;
        var p = (r.top + r.height / 2 - vh / 2) / (vh + r.height);
        bimg.style.transform = 'translate3d(0,' + (p * -60).toFixed(1) + 'px,0) scale(1.04)';
      };
      window.addEventListener('scroll', function () { if (!ticking) { ticking = true; requestAnimationFrame(move); } }, { passive: true });
      move();
    }
  }

  // ---------- the phone bar stays out of the way while the hero is on screen ----------
  var dock = $('#dock'), hero = $('.hero');
  if (dock && hero && 'IntersectionObserver' in window) {
    new IntersectionObserver(function (es) { dock.classList.toggle('is-away', es[0].isIntersecting); }, { threshold: 0.02 }).observe(hero);
  }

  // ---------- meet the barbers on phones: a native swipe row with snapping (round 8: no buttons) ----------

  // ======================================================= THEIR WORK: the reel =======================================================
  (function reel() {
    var root = $('#reel'), view = $('#reel-view'), track = $('#reel-track');
    if (!root || !view || !track) return;
    var originals = $$('.shot', track);
    var workBook = $('#work-book');
    var filters = $$('.work-filter [data-filter]');
    var status = document.createElement('p'); status.className = 'visually-hidden'; status.setAttribute('aria-live', 'polite'); root.appendChild(status);
    var INTERVAL = 3.2; // seconds each photo holds before the next slides in (round 7)
    var staticRow = reduce.matches; // reduced motion: a plain scroll row
    var idle = 0;
    var offset = 0, setW = 1, playing = !reduce.matches, hover = false, focus = false, touching = false, touchT = null, inView = true, drag = null, tween = null, glide = null, last = 0, held = false;
    root.classList.add(staticRow ? 'is-static' : 'is-live');
    // r13: each photo carries its index (clones copy it) and a small "opens larger" mark
    var boxOpen = false, draggedAt = 0;
    originals.forEach(function (li, i) {
      li.dataset.i = i;
      var z = document.createElement('span'); z.className = 'shot-open'; z.setAttribute('aria-hidden', 'true');
      z.innerHTML = '<svg viewBox="0 0 24 24"><path d="M14 4h6v6M10 20H4v-6M20 4l-7 7M4 20l7-7"/></svg>';
      li.appendChild(z);
    });
    reelApi = { visible: visible, view: view, pick: null, hold: function (v) { boxOpen = v; idle = 0; } };
    // the looped copies are inert, so a tap is matched to a photo by position
    function shotAt(x, y) {
      var all = $$('.shot', track);
      for (var i = 0; i < all.length; i++) {
        var r = all[i].getBoundingClientRect();
        if (r.width && x >= r.left && x <= r.right && y >= r.top && y <= r.bottom) return originals[+all[i].dataset.i];
      }
      return null;
    }
    view.addEventListener('click', function (e) {
      if (!reelApi.pick || performance.now() - draggedAt < 400) return;
      var li = shotAt(e.clientX, e.clientY); if (li) reelApi.pick(li);
    });

    function gapPx() { return parseFloat(getComputedStyle(track).columnGap) || 0; }
    function visible() { return originals.filter(function (li) { return !li.hidden; }); }
    function build() {
      $$('.is-clone', track).forEach(function (c) { c.remove(); });
      if (staticRow) { view.scrollLeft = 0; return; }
      var vis = visible(); if (!vis.length) return;
      var g = gapPx(), first = vis[0], lastEl = vis[vis.length - 1];
      setW = (lastEl.offsetLeft + lastEl.offsetWidth + g) - first.offsetLeft;
      var need = setW + view.clientWidth + 600, total = setW, n = 0;
      while (total < need && n < 12) {
        vis.forEach(function (li) {
          var c = li.cloneNode(true); c.classList.add('is-clone'); c.setAttribute('aria-hidden', 'true'); c.inert = true;
          track.appendChild(c);
        });
        total += setW; n++;
      }
      offset = ((offset % setW) + setW) % setW;
      paint();
      if (window.OrtegaReel && window.OrtegaReel.onBuild) window.OrtegaReel.onBuild();
    }
    // motion.js drives the reel from the scroll while the Work section is pinned
    window.OrtegaReel = {
      width: function () { return setW; },
      current: function () { return offset; },
      hold: function (v) { held = v; last = 0; if (v) tween = null; },
      to: function (px) { if (drag) return; tween = null; offset = px; norm(); paint(); },
      onBuild: null
    };
    function paint() { track.style.transform = 'translate3d(' + (-offset).toFixed(2) + 'px,0,0)'; }
    function norm() { offset = ((offset % setW) + setW) % setW; }
    function running() { return playing && !boxOpen && !held && !hover && !focus && !touching && !drag && !tween && !glide && inView && !document.hidden; }
    function frame(t) {
      var dt = last ? Math.min(0.05, (t - last) / 1000) : 0; last = t;
      if (glide) {
        // momentum after a drag: the reel keeps the finger's speed and slows smoothly, then settles on the nearest photo
        var ms = dt * 1000;
        offset -= glide.v * ms; norm(); paint();
        glide.v *= Math.pow(0.94, ms / 16.7);
        if (Math.abs(glide.v) < 0.12) { glide = null; settle(); }
      } else if (tween) {
        var k = Math.min(1, (t - tween.t0) / tween.dur), e = 1 - Math.pow(1 - k, 3);
        offset = tween.from + (tween.to - tween.from) * e;
        if (k >= 1) { tween = null; norm(); }
        paint();
      } else if (running()) { idle += dt; if (idle >= INTERVAL) { idle = 0; step(1); } }
      else idle = 0;
      requestAnimationFrame(frame);
    }
    if (!staticRow) requestAnimationFrame(frame);

    // step to the next or previous photo's left edge
    function step(dir) {
      if (staticRow) { var w = (originals[0].offsetWidth || 300) + gapPx(); view.scrollBy({ left: dir * w, behavior: 'auto' }); return; }
      var lefts = $$('.shot:not([hidden])', track).map(function (li) { return li.offsetLeft - track.firstElementChild.offsetLeft; });
      var cur = offset; if (dir < 0 && cur < 2) cur += setW;
      var to = null;
      if (dir > 0) { for (var i = 0; i < lefts.length; i++) if (lefts[i] > cur + 2) { to = lefts[i]; break; } }
      else { for (var j = lefts.length - 1; j >= 0; j--) if (lefts[j] < cur - 2) { to = lefts[j]; break; } }
      if (to === null) return;
      if (reduce.matches) { offset = to; norm(); paint(); return; }
      tween = { from: cur, to: to, t0: performance.now(), dur: 650 };
    }
    // after a drag or a glide: ease to the nearest photo edge
    function settle() {
      var lefts = $$('.shot:not([hidden])', track).map(function (li) { return li.offsetLeft - track.firstElementChild.offsetLeft; }).concat([setW]);
      var to = lefts.reduce(function (a, b) { return Math.abs(b - offset) < Math.abs(a - offset) ? b : a; });
      if (Math.abs(to - offset) < 1) { offset = to; norm(); paint(); return; }
      tween = { from: offset, to: to, t0: performance.now(), dur: 320 };
    }
    // keyboard: with the buttons gone, Left / Right on the focused reel step one photo
    view.tabIndex = 0;
    view.setAttribute('role', 'group');
    view.setAttribute('aria-label', 'Style reference photos. Use the left and right arrow keys to move, and Enter to see the first photo larger.');
    view.addEventListener('keydown', function (e) {
      if ((e.key === 'Enter' || e.key === ' ') && e.target === view && reelApi.pick) {
        e.preventDefault();
        var edge = view.getBoundingClientRect().left + 40, all = $$('.shot', track);
        for (var i = 0; i < all.length; i++) { var r = all[i].getBoundingClientRect(); if (r.width && r.right > edge) { reelApi.pick(originals[+all[i].dataset.i]); break; } }
        return;
      }
      if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); glide = null; step(e.key === 'ArrowRight' ? 1 : -1); }
    });

    // pause on hover and on focus (the reel and its controls)
    var bar = $('.work-bar');
    [root, bar].forEach(function (el) {
      if (!el) return;
      el.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') hover = true; });
      el.addEventListener('pointerleave', function (e) { if (e.pointerType === 'mouse') hover = false; });
      // keyboard focus holds the reel; a mouse or finger focusing it does not (it resumes after the hover or touch ends)
      el.addEventListener('focusin', function (e) { focus = e.target.matches(':focus-visible'); });
      el.addEventListener('focusout', function (e) { if (!root.contains(e.relatedTarget) && !(bar && bar.contains(e.relatedTarget))) focus = false; });
    });
    // a touch anywhere on the reel holds it; it resumes a moment after the finger lifts
    root.addEventListener('pointerdown', function (e) { if (e.pointerType !== 'mouse') { touching = true; clearTimeout(touchT); } });
    var lift = function (e) { if (e.pointerType !== 'mouse') { clearTimeout(touchT); touchT = setTimeout(function () { touching = false; }, 2500); } };
    root.addEventListener('pointerup', lift); root.addEventListener('pointercancel', lift);
    if ('IntersectionObserver' in window) new IntersectionObserver(function (es) { inView = es[0].isIntersecting; }).observe(root);

    // drag or swipe: the track follows the finger 1:1; on release it glides with the finger's speed
    view.addEventListener('pointerdown', function (e) {
      if (e.button !== 0 || staticRow) return;
      drag = { x: e.clientX, y: e.clientY, o: offset, moved: false, id: e.pointerId, type: e.pointerType, s: [[performance.now(), e.clientX]] };
      tween = null; glide = null;
    });
    view.addEventListener('pointermove', function (e) {
      if (!drag || e.pointerId !== drag.id) return;
      var dx = e.clientX - drag.x;
      if (!drag.moved && Math.abs(dx) > 6 && Math.abs(dx) > Math.abs(e.clientY - drag.y)) {
        drag.moved = true; root.classList.add('is-dragging');
        drag.x = e.clientX; drag.o = offset; dx = 0; // no jump when the drag takes over
        try { view.setPointerCapture(e.pointerId); } catch (err) {}
      }
      if (drag.moved) {
        offset = drag.o - dx; norm(); paint();
        drag.s.push([performance.now(), e.clientX]); if (drag.s.length > 6) drag.s.shift();
      }
    });
    function endDrag(e) {
      if (!drag || (e && e.pointerId !== drag.id)) return;
      var d = drag; drag = null; root.classList.remove('is-dragging');
      if (!d.moved) return;
      draggedAt = performance.now();
      view.addEventListener('click', function stop(ev) { ev.preventDefault(); ev.stopPropagation(); }, { capture: true, once: true });
      // speed over the last ~80 ms of the drag, in px per ms
      var now = performance.now(), sm = d.s.filter(function (q) { return now - q[0] < 90; });
      var v = sm.length > 1 ? (sm[sm.length - 1][1] - sm[0][1]) / Math.max(8, sm[sm.length - 1][0] - sm[0][0]) : 0;
      v = Math.max(-4, Math.min(4, v));
      if (e && e.type === 'pointerup' && Math.abs(v) > 0.15 && !reduce.matches) glide = { v: v }; else settle();
    }
    view.addEventListener('pointerup', endDrag);
    view.addEventListener('pointercancel', endDrag);
    view.addEventListener('dragstart', function (e) { e.preventDefault(); });

    // filters: All, then each barber
    function applyFilter(key, announce) {
      filters.forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.filter === key)); });
      var swap = function () {
        originals.forEach(function (li) { li.hidden = key !== 'all' && li.dataset.by !== key; });
        offset = 0; build();
        track.classList.remove('is-swapping');
      };
      if (reduce.matches || !announce) swap(); else { track.classList.add('is-swapping'); setTimeout(swap, 220); }
      var n = originals.filter(function (li) { return key === 'all' || li.dataset.by === key; }).length;
      if (announce) status.textContent = (key === 'all' ? 'Showing every barber' : 'Showing ' + NAMES[key] + "'s work") + ', ' + n + ' photos.';
      if (workBook) { workBook.dataset.book = key === 'all' ? '' : key; workBook.textContent = key === 'all' ? 'Book a chair' : 'Book with ' + NAMES[key]; }
    }
    filters.forEach(function (b) { b.addEventListener('click', function () { applyFilter(b.dataset.filter, true); }); });
    $$('[data-work]').forEach(function (a) {
      a.addEventListener('click', function (e) {
        e.preventDefault(); applyFilter(a.dataset.work, true);
        pageTo($('#work'));
        var f = $('.work-filter [data-filter="' + a.dataset.work + '"]'); if (f) f.focus({ preventScroll: true });
      });
    });

    var rt; window.addEventListener('resize', function () { clearTimeout(rt); rt = setTimeout(build, 150); });
    // images settle widths only if they lack dimensions; ours have them, but rebuild once everything has loaded
    window.addEventListener('load', build);
    build();
  })();

  // ---------- the sample rota marks today's column (round 8); the rota itself is still a sample ----------
  var dow = (new Date().getDay() + 6) % 7;
  $$('.rota-t [data-dow="' + dow + '"]').forEach(function (c) { c.classList.add('is-today'); });
  var todayTh = $('.rota-t thead [data-dow="' + dow + '"]'); if (todayTh) todayTh.setAttribute('aria-label', todayTh.textContent + ', today');
  // round 9: one soft band behind the whole of today's column (no per-tile borders); placed from the column's real size
  var band = $('.rota-today'), rotaEl = $('.rota'), rotaT = $('.rota-t');
  function placeBand() {
    if (!band || !todayTh) return;
    var r = rotaEl.getBoundingClientRect(), th = todayTh.getBoundingClientRect(), tb = rotaT.getBoundingClientRect();
    var pad = window.matchMedia('(max-width: 760px)').matches ? 3 : 6;
    band.style.left = (th.left - r.left - pad) + 'px'; band.style.width = (th.width + pad * 2) + 'px';
    band.style.top = (th.top - r.top - pad) + 'px'; band.style.height = (tb.bottom - th.top + pad) + 'px';
    band.classList.add('is-on');
  }
  placeBand();
  window.addEventListener('resize', placeBand);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(placeBand);
  window.addEventListener('load', placeBand);

  // ---------- FAQ: the first five (three on phones, under 768px), then "More questions" ----------
  var more = $('#faq-more');
  if (more) {
    var extra = $$('.qa-more, .qa-more-phone');
    more.hidden = false;
    // 2026-12-12: once open, the same key reads "Fewer questions" and folds the extra ones back (Derick's FAQ rule)
    var moreT = $('.faq-more-t', more);
    more.addEventListener('click', function () {
      if (more.getAttribute('aria-expanded') === 'true') {
        extra.forEach(function (d) { d.classList.remove('is-shown', 'is-new'); d.open = false; d.style.animationDelay = ''; });
        more.setAttribute('aria-expanded', 'false'); more.classList.remove('is-open');
        if (moreT) moreT.textContent = 'More questions';
        var r = more.getBoundingClientRect(); if (r.top < 80 || r.bottom > innerHeight) more.scrollIntoView({ block: 'center', behavior: smooth() });
        return;
      }
      var firstHidden = extra.filter(function (d) { return !d.getClientRects().length; })[0];
      extra.forEach(function (d, i) { d.classList.add('is-shown', 'is-new'); d.style.animationDelay = (i * 50) + 'ms'; });
      more.setAttribute('aria-expanded', 'true'); more.classList.add('is-open');
      if (moreT) moreT.textContent = 'Fewer questions';
      var s = firstHidden && $('summary', firstHidden); if (s) s.focus({ preventScroll: true });
    });
  }

  // ======================================================= BOOKING POP-UP =======================================================
  var dlg = $('#book'), form = $('#book-form');
  if (!dlg || !form || typeof dlg.showModal !== 'function') return;
  var body = $('#bk-body'), done = $('#bk-done'), sum = $('#bk-sum'), foot = $('#bk-foot'), opener = null;
  var STEPS = { barber: $('#st-barber'), service: $('#st-service'), when: $('#st-when'), reach: $('#st-reach') };
  var ORDER = ['barber', 'service', 'when', 'reach'];
  var DAY = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  var MON = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  // the day lives in a hidden field, so it survives the calendar re-rendering when you change month
  var dayField = document.createElement('input'); dayField.type = 'hidden'; dayField.name = 'day'; form.appendChild(dayField);
  var val = function (n) { if (n === 'day') return dayField.value ? dayField : null; return form.querySelector('input[name="' + n + '"]:checked'); };

  // ---------- round 8: one step per screen. Picking an option moves on; Back goes to the step before. ----------
  var back = $('#bk-back'), cur = 0, advT = null, arrowKey = false;
  // ---------- round 9: step 4 opens with a "Your barber" block (the picked barber, or the one "Any barber" assigned) ----------
  var WHO = { Mateo: ['Mateo Ruiz', 'MR', 'mateo'], Jordan: ['Jordan Ellis', 'JE', 'jordan'], Alex: ['Alex Rivera', 'AR', 'alex'], Nico: ['Nico Bautista', 'NB', 'nico'] };
  function showWho() {
    var box = $('#bk-who'), b = val('barber'), s = val('service'), d = val('day'), t = val('time');
    if (!b || !d || !t) { box.hidden = true; return; }
    var any = b.value === 'Any barber', first = any ? assigned.value : b.value.split(' ')[0], w = WHO[first];
    if (!w) { box.hidden = true; return; }
    box.className = 'bk-who who-' + w[2];
    $('#bk-who-tile').textContent = w[1];
    $('#bk-who-sample').hidden = !any;
    $('#bk-who-name').innerHTML = any ? 'You\'d be with <b>' + w[0] + '</b>' : 'Your request: <b>' + w[0] + '</b>';
    $('#bk-who-when').textContent = (any ? 'First free chair at ' : '') + t.value + ', ' + d.dataset.label + (s ? ' · ' + s.value : '');
    box.hidden = false;
  }
  function go(i, focusIt) {
    clearTimeout(advT);
    cur = Math.max(0, Math.min(ORDER.length - 1, i));
    ORDER.forEach(function (k, n) { STEPS[k].hidden = n !== cur; STEPS[k].classList.toggle('is-open', n === cur); });
    back.hidden = cur === 0;
    dlg.classList.toggle('is-last', cur === ORDER.length - 1);
    if (ORDER[cur] === 'reach') showWho();
    if (ORDER[cur] === 'when') {
      if (picked) { var pp = picked.split('-'); if (barberOff(new Date(+pp[0], +pp[1] - 1, +pp[2]))) { clearWhen(); assign(); } }
      renderMonth(0);
    }
    body.scrollTop = 0;
    update();
    if (focusIt !== false) focusStep();
  }
  function focusStep() {
    var k = ORDER[cur], t;
    if (k === 'barber') t = val('barber') || $('input[name="barber"]', form);
    else if (k === 'service') t = val('service') || $('input[name="service"]', form);
    else if (k === 'when') t = val('time') || $('input[name="day-pick"]:checked', grid) || $('#cal-grid input:not(:disabled)');
    else t = $('#f-name');
    if (t) t.focus({ preventScroll: true });
  }
  back.addEventListener('click', function () { go(cur - 1); });
  // move on a beat after a pick, so the pressed key is seen
  function advance(from, wait) {
    clearTimeout(advT);
    advT = setTimeout(function () { if (ORDER[cur] === from) go(cur + 1); }, reduce.matches ? 120 : wait);
  }

  // ---------- the calendar: this month and the next two; swipe or drag to change month ----------
  var grid = $('#cal-grid'), monthEl = $('#cal-month'), prevM = $('#cal-prev'), nextM = $('#cal-next'), calView = $('.cal-viewport');
  var today = new Date(); today.setHours(0, 0, 0, 0);
  var minM = new Date(today.getFullYear(), today.getMonth(), 1), maxM = new Date(today.getFullYear(), today.getMonth() + 2, 1);
  var viewM = new Date(minM), picked = null; // picked: ISO string
  var iso = function (d) { return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
  // a picked barber's days off (from the rota on the page); "Any barber" is open on any day someone is in
  function rotaChairs() {
    var rows = $$('.rota-t tbody tr'), out = [];
    rows.forEach(function (tr) {
      var m = /\br-([a-z]+)\b/.exec(tr.className), cells = $$('td[data-dow]', tr), bits = ['0', '0', '0', '0', '0', '0', '0'];
      if (!m || cells.length !== 7) return;
      cells.forEach(function (td) { bits[+td.getAttribute('data-dow')] = td.classList.contains('in') ? '1' : '0'; });
      out.push([m[1].charAt(0).toUpperCase() + m[1].slice(1), bits.join('')]);
    });
    return out.length === 4 ? out : null;
  }
  function barberOff(dt) {
    var b = val('barber'), wd = (dt.getDay() + 6) % 7;
    if (!b || typeof CHAIRS === 'undefined' || !CHAIRS) return false;
    if (b.value === 'Any barber') return !CHAIRS.some(function (c) { return c[1][wd] === '1'; });
    var first = b.value.split(' ')[0], c = CHAIRS.filter(function (x) { return x[0] === first; })[0];
    return !!c && c[1][wd] !== '1';
  }
  function renderMonth(dir) {
    monthEl.textContent = MON[viewM.getMonth()] + ' ' + viewM.getFullYear();
    prevM.disabled = viewM <= minM; nextM.disabled = viewM >= maxM;
    grid.innerHTML = '';
    var lead = viewM.getDay(), days = new Date(viewM.getFullYear(), viewM.getMonth() + 1, 0).getDate();
    for (var b = 0; b < lead; b++) { var sp = document.createElement('span'); sp.className = 'cal-blank'; sp.setAttribute('aria-hidden', 'true'); grid.appendChild(sp); }
    for (var d = 1; d <= days; d++) {
      var dt = new Date(viewM.getFullYear(), viewM.getMonth(), d), past = dt < today, key = iso(dt), off = !past && barberOff(dt);
      var lab = document.createElement('label'); lab.className = 'cal-day' + (past ? ' is-past' : '') + (off ? ' is-off' : '') + (+dt === +today ? ' is-today' : '');
      var inp = document.createElement('input'); inp.type = 'radio'; inp.name = 'day-pick'; inp.value = key; inp.disabled = past || off;
      inp.dataset.label = DAY[dt.getDay()] + ', ' + MON[dt.getMonth()] + ' ' + d;
      inp.setAttribute('aria-label', inp.dataset.label + (+dt === +today ? ' (today)' : ''));
      if (picked === key && !off) inp.checked = true;
      var s = document.createElement('span'); s.textContent = d;
      lab.appendChild(inp); lab.appendChild(s); grid.appendChild(lab);
    }
    // AI-tells round: the month changes instantly. The calendar is used constantly, so it does not slide.
  }
  function shiftMonth(dir) {
    var n = new Date(viewM.getFullYear(), viewM.getMonth() + dir, 1);
    if (n < minM || n > maxM) return false;
    viewM = n; renderMonth(dir); return true;
  }
  prevM.addEventListener('click', function () { shiftMonth(-1); });
  nextM.addEventListener('click', function () { shiftMonth(1); });
  grid.addEventListener('keydown', function (e) {
    if (e.target.name !== 'day-pick' || (e.key !== 'ArrowUp' && e.key !== 'ArrowDown')) return;
    e.preventDefault();
    var p = e.target.value.split('-'), dt = new Date(+p[0], +p[1] - 1, +p[2] + (e.key === 'ArrowDown' ? 7 : -7));
    if (dt < today) return;
    if (dt.getMonth() !== viewM.getMonth()) { if (!shiftMonth(e.key === 'ArrowDown' ? 1 : -1)) return; }
    var t = grid.querySelector('input[value="' + iso(dt) + '"]');
    if (t && !t.disabled) { t.checked = true; t.focus(); t.dispatchEvent(new Event('change', { bubbles: true })); }
  });
  // swipe / drag between months
  var sw = null;
  calView.addEventListener('pointerdown', function (e) { if (e.button === 0) sw = { x: e.clientX, y: e.clientY, id: e.pointerId, moved: false }; });
  calView.addEventListener('pointermove', function (e) {
    if (!sw || e.pointerId !== sw.id) return;
    var dx = e.clientX - sw.x;
    if (!sw.moved && Math.abs(dx) > 8 && Math.abs(dx) > Math.abs(e.clientY - sw.y)) { sw.moved = true; try { calView.setPointerCapture(e.pointerId); } catch (err) {} }
    if (sw.moved) grid.style.transform = 'translateX(' + (dx * 0.6).toFixed(1) + 'px)';
  });
  function swEnd(e) {
    if (!sw || e.pointerId !== sw.id) return;
    var dx = e.clientX - sw.x, moved = sw.moved; sw = null; grid.style.transform = '';
    if (moved) {
      if (Math.abs(dx) > 50) shiftMonth(dx < 0 ? 1 : -1);
      calView.addEventListener('click', function stop(ev) { ev.preventDefault(); ev.stopPropagation(); }, { capture: true, once: true });
    }
  }
  calView.addEventListener('pointerup', swEnd);
  calView.addEventListener('pointercancel', swEnd);
  renderMonth(0);

  // ---------- times: every 15 minutes, illustrative; three tabs (Morning / Midday / Afternoon) of 12 times each,
  // so the panel keeps one fixed height beside the calendar (round 5) ----------
  var slotsH = $('#slots-h'), groups = $('#slot-groups'), slots = $('#slots'), tabs = $('#slot-tabs');
  var PARTS = [['Morning', 9, 12, '9 to 11:45'], ['Midday', 12, 15, '12 to 2:45'], ['Afternoon', 15, 18, '3 to 5:45']];
  var tabBtns = [], panels = [];
  function showPart(i, focus) {
    tabBtns.forEach(function (b, k) { b.setAttribute('aria-selected', String(k === i)); b.tabIndex = k === i ? 0 : -1; panels[k].hidden = k !== i; });
    if (focus) tabBtns[i].focus();
  }
  function markTabs() {
    var t = val('time');
    tabBtns.forEach(function (b, k) {
      var on = t && panels[k].contains(t);
      b.classList.toggle('has-pick', !!on);
      $('small', b).textContent = on ? 'Picked ' + t.value : PARTS[k][3];
    });
  }
  function renderSlots(dayInput) {
    var keep = val('time') ? val('time').value : null, openPart = 0;
    slotsH.textContent = 'Times on ' + dayInput.dataset.label;
    groups.innerHTML = ''; tabs.innerHTML = ''; tabBtns = []; panels = [];
    PARTS.forEach(function (p, k) {
      var b = document.createElement('button'); b.type = 'button'; b.setAttribute('role', 'tab'); b.id = 'slot-tab-' + k; b.setAttribute('aria-controls', 'slot-panel-' + k);
      b.innerHTML = p[0] + '<small>' + p[3] + '</small>';
      b.addEventListener('click', function () { showPart(k, false); });
      tabs.appendChild(b); tabBtns.push(b);
      var g = document.createElement('div'); g.className = 'slot-group'; g.id = 'slot-panel-' + k; g.setAttribute('role', 'tabpanel'); g.setAttribute('aria-labelledby', b.id);
      var row = document.createElement('div'); row.className = 'slot-row'; row.setAttribute('role', 'radiogroup'); row.setAttribute('aria-label', p[0] + ' times on ' + dayInput.dataset.label);
      for (var hr = p[1]; hr < p[2]; hr++) for (var m = 0; m < 60; m += 15) {
        var h12 = hr > 12 ? hr - 12 : hr, ap = hr < 12 ? 'am' : 'pm', txt = h12 + ':' + String(m).padStart(2, '0');
        var lab = document.createElement('label'); lab.className = 'tslot';
        var inp = document.createElement('input'); inp.type = 'radio'; inp.name = 'time'; inp.value = txt + ' ' + ap; inp.setAttribute('aria-label', txt + ' ' + ap);
        if (keep === inp.value) { inp.checked = true; openPart = k; }
        var s = document.createElement('span'); s.innerHTML = txt + '<small>' + ap + '</small>';
        lab.appendChild(inp); lab.appendChild(s); row.appendChild(lab);
      }
      g.appendChild(row); groups.appendChild(g); panels.push(g);
    });
    showPart(openPart, false); markTabs();
    slots.classList.add('is-ready');
  }
  tabs.addEventListener('keydown', function (e) {
    var i = tabBtns.indexOf(document.activeElement); if (i < 0) return;
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); showPart((i + (e.key === 'ArrowRight' ? 1 : tabBtns.length - 1)) % tabBtns.length, true); }
  });
  function clearWhen() {
    picked = null; dayField.value = ''; dayField.dataset.label = '';
    $$('input[name="day-pick"]', grid).forEach(function (i) { i.checked = false; });
    groups.innerHTML = ''; tabs.innerHTML = ''; tabBtns = []; panels = [];
    slots.classList.remove('is-ready'); slotsH.textContent = 'Pick a day to see times';
  }
  // a changed earlier pick clears the picks that depend on it (no notice needed: you went Back to change it)
  function clearFrom(key) {
    if (key === 'service') { $$('input[name="service"]', form).forEach(function (i) { i.checked = false; }); lastService = null; }
    clearWhen(); assign();
  }

  // ---------- "Any barber": once a day and time are picked, show who you'd get (sample logic from the sample rota) ----------
  // Rota days run Monday to Sunday (1 = in), the same as the sample rota on the page.
  var CHAIRS = rotaChairs() || [['Mateo', '0111110'], ['Jordan', '1101110'], ['Alex', '1011101'], ['Nico', '1110011']];
  var assignEl = $('#bk-assign'), assigned = document.createElement('input');
  assigned.type = 'hidden'; assigned.name = 'assigned_barber'; form.appendChild(assigned);
  function assign() {
    var b = val('barber'), d = val('day'), t = val('time');
    if (!(b && b.value === 'Any barber' && d && t)) { assignEl.hidden = true; assignEl.innerHTML = ''; assigned.value = ''; return; }
    var p = d.value.split('-'), wd = (new Date(+p[0], +p[1] - 1, +p[2]).getDay() + 6) % 7;
    var free = CHAIRS.filter(function (c) { return c[1][wd] === '1'; });
    var m = /(\d+):(\d+) (am|pm)/.exec(t.value), mins = (+m[1] % 12 + (m[3] === 'pm' ? 12 : 0)) * 60 + +m[2];
    var who = free[(mins / 15 + +p[2]) % free.length][0];
    assigned.value = who;
    assignEl.innerHTML = '<span class="sample-tag owner-note">Sample</span> You\'d be with <b>' + who + '</b>, the first free chair at ' + t.value + '.';
    assignEl.hidden = false;
  }

  // ---------- the summary, the rail and the reveal ----------
  function update() {
    var b = val('barber'), s = val('service'), d = val('day'), t = val('time'), bits = [];
    if (b) bits.push(b.value === 'Any barber' && assigned.value ? 'Any barber (you\'d be with ' + assigned.value + ')' : b.value); if (s) bits.push(s.value);
    if (d) bits.push(d.dataset.label + (t ? ' at ' + t.value : ''));
    sum.textContent = bits.length ? bits.join(' · ') : 'Pick a barber to start';
    var state = { barber: !!b, service: !!s, when: !!(d && t), reach: false };
    ORDER.forEach(function (k) { STEPS[k].classList.toggle('is-done', state[k]); });
    $$('.bk-rail li', dlg).forEach(function (li) {
      var n = ORDER.indexOf(li.dataset.rail);
      li.classList.toggle('is-done', n < cur && !!state[li.dataset.rail]);
      li.classList.toggle('is-on', n === cur);
    });
  }
  var lastBarber = null, lastService = null, fromLink = false;
  form.addEventListener('change', function (e) {
    var n = e.target.name;
    if (n === 'barber') { fromLink = false;$('#barber-err').hidden = true; if (lastBarber && lastBarber !== e.target.value) clearFrom('service'); lastBarber = e.target.value; assign(); }
    if (n === 'service') { $('#service-err').hidden = true; if (lastService && lastService !== e.target.value) clearFrom('when'); lastService = e.target.value; }
    if (n === 'day-pick') { picked = e.target.value; dayField.value = picked; dayField.dataset.label = e.target.dataset.label; renderSlots(e.target); assign(); requestAnimationFrame(function () { if (window.matchMedia('(max-width: 760px)').matches) slots.scrollIntoView({ behavior: smooth(), block: 'nearest' }); }); }
    if (n === 'time') { $('#when-err').hidden = true; markTabs(); assign(); if (!assignEl.hidden) assignEl.scrollIntoView({ behavior: smooth(), block: 'nearest' }); }
    update();
  });
  // a click (or Space) on a barber, a service or a time moves on, even when it was already chosen (after Back).
  // Arrow keys only move the selection inside the group; Enter moves on.
  form.addEventListener('keydown', function (e) {
    if (/^Arrow/.test(e.key)) arrowKey = true;
    if (e.key === 'Enter' && ORDER[cur] !== 'reach') {
      e.preventDefault();
      var k = ORDER[cur], ok = k === 'barber' ? val('barber') : k === 'service' ? val('service') : (val('day') && val('time'));
      if (ok) go(cur + 1);
    }
  });
  form.addEventListener('keyup', function () { arrowKey = false; });
  form.addEventListener('pointerdown', function () { arrowKey = false; });
  form.addEventListener('click', function (e) {
    var i = e.target;
    if (!(i instanceof HTMLInputElement) || i.type !== 'radio' || arrowKey) return;
    if (i.name === 'barber') advance('barber', 260);
    else if (i.name === 'service') advance('service', 260);
    else if (i.name === 'time') advance('when', val('barber') && val('barber').value === 'Any barber' ? 1400 : 600);
  });
  form.addEventListener('input', function (e) {
    var f = e.target.closest('.field'); if (!f) return;
    if (e.target.value.trim()) { f.classList.remove('is-bad'); e.target.removeAttribute('aria-invalid'); }
  });

  function reset() {
    form.reset(); viewM = new Date(minM); renderMonth(0); clearWhen();
    lastBarber = null; lastService = null; fromLink = false; assign();
    $$('.field', form).forEach(function (f) { f.classList.remove('is-bad'); });
    $$('.step > .err', form).forEach(function (p) { p.hidden = true; });
    go(0, false);
  }
  // open(barber key, opener, service value): a barber card preselects its barber and opens on the service step;
  // "Book a shave" preselects the service. Opened plainly, the pop-up comes back to the step you left.
  function open(barber, from, service) {
    opener = from || document.activeElement;
    if (!done.hidden) reset();
    form.hidden = false; done.hidden = true;
    // r15: a general link ("Book a cut", "Book a shave", the nav) always starts on step 1. A barber that an earlier
    // barber link put on the form is dropped, and "Any barber" is set ready. Only a barber's own link skips ahead.
    var start = 0;
    if (barber) { var r = form.querySelector('input[name="barber"][data-key="' + barber + '"]'); if (r) { if (lastBarber && lastBarber !== r.value) clearFrom('service'); r.checked = true; lastBarber = r.value; start = 1; fromLink = true; } }
    else {
      var was = val('barber');
      if (fromLink && was) { was.checked = false; lastBarber = null; clearFrom('service'); }
      fromLink = false;
      if (!val('barber')) { var any = form.querySelector('input[name="barber"][data-key="any"]'); if (any) { any.checked = true; lastBarber = service ? null : any.value; } }
    }
    if (service) { var sv = form.querySelector('input[name="service"][value="' + service + '"]'); if (sv) { if (lastService && lastService !== sv.value) clearFrom('when'); sv.checked = true; lastService = sv.value; if (barber) start = 2; } }
    assign();
    document.documentElement.classList.add('is-locked');
    dlg.showModal();
    go(start);
  }
  /* r12: closing plays the opening in reverse (sheet drops 16px and fades, then the backdrop), then the dialog shuts */
  var rmq = window.matchMedia('(prefers-reduced-motion: reduce)'), shutT;
  function shut() {
    if (!dlg.open || dlg.classList.contains('is-closing')) return;
    if (rmq.matches) { dlg.close(); return; }
    dlg.classList.add('is-closing');
    shutT = setTimeout(function () { dlg.classList.remove('is-closing'); dlg.close(); }, 260);
  }
  dlg.addEventListener('cancel', function (e) { e.preventDefault(); shut(); });
  dlg.addEventListener('close', function () {
    document.documentElement.classList.remove('is-locked');
    if (location.hash === '#book') history.replaceState(null, '', location.pathname + location.search);
    if (opener && document.contains(opener)) opener.focus({ preventScroll: true });
    opener = null;
  });
  // Esc: the dialog's own cancel event closes it (our close handler restores focus). A backdrop click closes too.
  dlg.addEventListener('click', function (e) { if (e.target === dlg) shut(); });
  $$('[data-close]', dlg).forEach(function (b) { b.addEventListener('click', shut); });
  // keep Tab inside the dialog (radio groups count once: their checked or first enabled radio)
  dlg.addEventListener('keydown', function (e) {
    if (e.key !== 'Tab') return;
    var f = $$('button, [href], input, textarea, select, [tabindex]:not([tabindex="-1"])', dlg).filter(function (n) {
      if (n.disabled || n.closest('[hidden]')) return false;
      if (n.type === 'radio') {
        var on = form.querySelector('input[name="' + n.name + '"]:checked');
        if (on) return n === on;
        return n === form.querySelector('input[name="' + n.name + '"]:not(:disabled)');
      }
      return n.getClientRects().length > 0;
    }).filter(function (n) { return n.type !== 'radio' || n.closest('label').getClientRects().length > 0; });
    if (!f.length) return;
    var a = f[0], z = f[f.length - 1];
    if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); }
    else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); }
  });

  go(0, false);

  // ---------- r13: "In today" on the visit plate, read from the same sample rota; each key opens booking with that barber ----------
  // r15: the closing band carries the same keys on wide screens
  [[$('#today'), $('#today-list')], [$('#close-today'), $('#close-today [data-today-list]')]].forEach(function (pair) {
    var todayBox = pair[0], todayList = pair[1];
    if (!todayBox || !todayList) return;
    CHAIRS.forEach(function (c, i) {
      if (c[1][dow] !== '1') return;
      var k = c[0].toLowerCase(), b = document.createElement('button');
      b.type = 'button'; b.className = 'today-key tk-' + k; b.dataset.book = k;
      b.setAttribute('aria-label', 'Book with ' + c[0] + ', chair 0' + (i + 1) + ', in today on the sample rota');
      b.innerHTML = '<i aria-hidden="true"></i><small aria-hidden="true">0' + (i + 1) + '</small>' + c[0];
      todayList.appendChild(b);
    });
    todayBox.hidden = !todayList.children.length;
  });

  // ---------- r13: a reel photo, larger. Swipe or arrow keys for the next style; closes with its opening reversed. ----------
  var lb = $('#lb');
  if (lb && reelApi && typeof lb.showModal === 'function') (function () {
    var lbIn = $('.lb-in', lb), fig = $('#lb-fig'), frame = $('#lb-frame'), img = $('#lb-img'), bookBtn = $('#lb-book');
    var list = [], at = 0, anim = null, EASE = 'cubic-bezier(.22,.8,.24,1)';
    var live = document.createElement('p'); live.className = 'visually-hidden'; live.setAttribute('aria-live', 'polite'); lbIn.appendChild(live);
    // the service each style books as (anything not listed is a haircut)
    var SVC = { 'Beard shaping': ['Beard only', 'a beard trim'], 'Line-ups': ['Line-up / tidy', 'a line-up'], 'First haircuts': ["Kids' cut", "a kids' cut"], 'Hot-towel shaves': ['Hot-towel shave', 'a hot-towel shave'] };
    function fill(li) {
      var src = $('img', li), cat = $('.cat', li), key = li.dataset.by;
      var title = [].slice.call(cat.childNodes).filter(function (n) { return n.nodeType === 3; }).map(function (n) { return n.textContent; }).join('').trim();
      var w = +src.getAttribute('width') || 4, h = +src.getAttribute('height') || 5, s = SVC[title] || SVC[window.CW && CW.en ? CW.en(title) : ''] || ['Haircut', 'a haircut']; // 2026-12-12: the title may be in Spanish
      frame.style.setProperty('--ar', (w / h).toFixed(4));
      img.setAttribute('width', w); img.setAttribute('height', h);
      img.src = src.currentSrc || src.src; img.alt = src.alt;
      lb.dataset.by = key;
      $('#lb-by-t').textContent = $('.by', li).textContent;
      $('#lb-title').textContent = title;
      $('#lb-note').textContent = $('em', cat).textContent;
      bookBtn.textContent = 'Book ' + s[1] + ' with ' + NAMES[key];
      bookBtn.dataset.barber = key; bookBtn.dataset.service = s[0];
      live.textContent = title + ', ' + NAMES[key];
    }
    function rest() { if (anim) { anim.cancel(); anim = null; } fig.style.transform = ''; fig.style.opacity = ''; }
    // dir: 1 = next, -1 = previous. from: where a swipe left the figure, so the hand-off has no jump
    function show(i, dir, from) {
      at = (i + list.length) % list.length;
      rest();
      if (!dir || reduce.matches) { fill(list[at]); return; }
      var out = fig.animate([{ transform: from ? from.t : 'none', opacity: from ? from.o : 1 }, { transform: 'translateX(' + (-dir * 44) + 'px)', opacity: 0 }], { duration: 130, easing: 'ease-in', fill: 'forwards' });
      anim = out;
      out.onfinish = function () {
        if (anim !== out) return;
        fill(list[at]);
        out.cancel();
        anim = fig.animate([{ transform: 'translateX(' + (dir * 44) + 'px)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 240, easing: EASE });
      };
    }
    reelApi.pick = function (li) {
      if (lb.open) return;
      list = reelApi.visible(); at = Math.max(0, list.indexOf(li));
      rest(); fill(list[at]);
      reelApi.hold(true);
      document.documentElement.classList.add('is-locked');
      lb.showModal();
    };
    function shutBox(instant) {
      if (!lb.open || lb.classList.contains('is-closing')) return;
      if (instant === true || reduce.matches) { lb.close(); return; }
      lb.classList.add('is-closing');
      setTimeout(function () { lb.classList.remove('is-closing'); lb.close(); }, 260);
    }
    lb.addEventListener('cancel', function (e) { e.preventDefault(); shutBox(); });
    lb.addEventListener('close', function () { document.documentElement.classList.remove('is-locked'); reelApi.hold(false); rest(); });
    lb.addEventListener('click', function (e) { if (e.target === lb || e.target === lbIn) shutBox(); });
    $('#lb-x').addEventListener('click', shutBox);
    lb.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); var d = e.key === 'ArrowRight' ? 1 : -1; show(at + d, d); }
    });
    // the booking link: the pop-up opens with this barber and this service already picked
    bookBtn.addEventListener('click', function () {
      var k = bookBtn.dataset.barber, sv = bookBtn.dataset.service;
      shutBox(true);
      open(k, reelApi.view, sv);
    });
    // swipe (or drag with a mouse): the figure follows the finger, then hands over to the next style
    var sw = null;
    fig.addEventListener('pointerdown', function (e) {
      if (e.button !== 0 || e.target.closest('button')) return;
      sw = { x: e.clientX, y: e.clientY, id: e.pointerId, moved: false, t: performance.now() };
    });
    fig.addEventListener('pointermove', function (e) {
      if (!sw || e.pointerId !== sw.id) return;
      var dx = e.clientX - sw.x;
      if (!sw.moved && Math.abs(dx) > 8 && Math.abs(dx) > Math.abs(e.clientY - sw.y)) {
        sw.moved = true; sw.x = e.clientX; dx = 0; rest();
        try { fig.setPointerCapture(e.pointerId); } catch (err) {}
      }
      if (sw.moved) { fig.style.transform = 'translateX(' + dx.toFixed(1) + 'px)'; fig.style.opacity = Math.max(0.35, 1 - Math.abs(dx) / 420).toFixed(3); }
    });
    function swEnd(e) {
      if (!sw || e.pointerId !== sw.id) return;
      var s = sw, dx = e.clientX - s.x; sw = null;
      if (!s.moved) return;
      var from = { t: fig.style.transform || 'none', o: fig.style.opacity || 1 };
      var fast = Math.abs(dx) / Math.max(16, performance.now() - s.t) > 0.5;
      if (e.type === 'pointerup' && (Math.abs(dx) > 64 || (fast && Math.abs(dx) > 24))) { var d = dx < 0 ? 1 : -1; show(at + d, d, from); }
      else { rest(); if (!reduce.matches) anim = fig.animate([{ transform: from.t, opacity: from.o }, { transform: 'none', opacity: 1 }], { duration: 220, easing: EASE }); }
    }
    fig.addEventListener('pointerup', swEnd);
    fig.addEventListener('pointercancel', swEnd);
    fig.addEventListener('dragstart', function (e) { e.preventDefault(); });
  })();

  $$('[data-book]').forEach(function (b) {
    b.addEventListener('click', function (e) { e.preventDefault(); open(b.dataset.book || null, b, b.dataset.service || null); });
  });
  if (location.hash === '#book') open(null, null);
  window.addEventListener('hashchange', function () { if (location.hash === '#book' && !dlg.open) open(null, null); });

  // validation in place, then a confirmation (nothing is sent: the action is FORM_ENDPOINT)
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var bad = null;
    var mark = function (sel, on, msg) { var i = $(sel), f = i.closest('.field'); f.classList.toggle('is-bad', on); if (msg) $('.err', f).textContent = msg; if (on) { i.setAttribute('aria-invalid', 'true'); bad = bad || i; } else i.removeAttribute('aria-invalid'); };
    var missing = !val('barber') ? 0 : !val('service') ? 1 : (!val('day') || !val('time')) ? 2 : -1;
    if (missing >= 0) { go(missing); $(['#barber-err', '#service-err', '#when-err'][missing]).hidden = false; return; }
    mark('#f-name', !$('#f-name').value.trim());
    var em = $('#f-email').value.trim();
    if (!em) mark('#f-email', true, 'Add an email so the shop can confirm.');
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(em)) mark('#f-email', true, 'Check the email address.');
    else mark('#f-email', false);
    if (bad) { bad.scrollIntoView({ behavior: smooth(), block: 'center' }); bad.focus({ preventScroll: true }); return; }
    var b = val('barber').value, d = val('day').dataset.label, t = val('time').value;
    $('#bk-done-p').textContent = 'In the real site this goes to the shop, and they confirm ' + (b === 'Any barber' ? 'your time with ' + (assigned.value || 'the first free barber') + ' (the first free chair)' : 'your time with ' + b.split(' ')[0]) + ' for ' + d + ' at ' + t + ' by email. This concept sends nothing.';
    $$('.bk-rail li', dlg).forEach(function (li) { li.classList.add('is-done'); li.classList.remove('is-on'); });
    form.hidden = true; done.hidden = false; back.hidden = true; done.focus();
  });
})();
