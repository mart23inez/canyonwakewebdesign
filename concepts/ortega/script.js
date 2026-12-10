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
// - Video-skills round: page scrolls go through window.OrtegaScroll (Lenis, from motion.js) when it exists; the reel
//   exposes window.OrtegaReel so motion.js can hold it and scrub it while the Work section is pinned.
(function () {
  'use strict';
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return [].slice.call((r || document).querySelectorAll(s)); };
  var smooth = function () { return reduce.matches ? 'auto' : 'smooth'; };
  var NAMES = { mateo: 'Mateo', jordan: 'Jordan', alex: 'Alex', nico: 'Nico' };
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

  // ---------- meet the barbers on phones: one card at a time, "1 of 4", prev / next ----------
  (function crew() {
    var row = $('.crew'), prev = $('#crew-prev'), next = $('#crew-next'), count = $('#crew-count');
    if (!row || !prev || !next) return;
    var cards = $$('.barber', row);
    var idx = function () { var w = cards[0].offsetWidth + (parseFloat(getComputedStyle(row).columnGap) || 0); return Math.max(0, Math.min(cards.length - 1, Math.round(row.scrollLeft / w))); };
    var sync = function () { var i = idx(); count.textContent = (i + 1) + ' of ' + cards.length; prev.disabled = i === 0; next.disabled = i === cards.length - 1; };
    var go = function (d) { var i = Math.max(0, Math.min(cards.length - 1, idx() + d)); row.scrollTo({ left: cards[i].offsetLeft - cards[0].offsetLeft, behavior: smooth() }); };
    prev.addEventListener('click', function () { go(-1); });
    next.addEventListener('click', function () { go(1); });
    var t; row.addEventListener('scroll', function () { clearTimeout(t); t = setTimeout(sync, 60); }, { passive: true });
    sync();
  })();

  // ======================================================= THEIR WORK: the reel =======================================================
  (function reel() {
    var root = $('#reel'), view = $('#reel-view'), track = $('#reel-track');
    if (!root || !view || !track) return;
    var originals = $$('.shot', track);
    var playBtn = $('#reel-play'), prevBtn = $('#reel-prev'), nextBtn = $('#reel-next'), workBook = $('#work-book');
    var filters = $$('.work-filter [data-filter]');
    var status = document.createElement('p'); status.className = 'visually-hidden'; status.setAttribute('aria-live', 'polite'); root.appendChild(status);
    var INTERVAL = 3.2; // seconds each photo holds before the next slides in (round 7)
    var staticRow = reduce.matches; // reduced motion: a plain scroll row
    var idle = 0;
    var offset = 0, setW = 1, playing = !reduce.matches, hover = false, focus = false, inView = true, drag = null, tween = null, last = 0, held = false;
    root.classList.add(staticRow ? 'is-static' : 'is-live');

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
    function running() { return playing && !held && !hover && !focus && !drag && !tween && inView && !document.hidden; }
    function frame(t) {
      var dt = last ? Math.min(0.05, (t - last) / 1000) : 0; last = t;
      if (tween) {
        var k = Math.min(1, (t - tween.t0) / tween.dur), e = 1 - Math.pow(1 - k, 3);
        offset = tween.from + (tween.to - tween.from) * e;
        if (k >= 1) { tween = null; norm(); }
        paint();
      } else if (running()) { idle += dt; if (idle >= INTERVAL) { idle = 0; step(1); } }
      else idle = 0;
      requestAnimationFrame(frame);
    }
    if (!staticRow) requestAnimationFrame(frame);

    function setPlaying(v) {
      playing = v;
      root.classList.toggle('is-paused', !v);
      playBtn.setAttribute('aria-pressed', String(!v));
      playBtn.setAttribute('aria-label', v ? 'Pause the reel' : 'Play the reel');
    }
    setPlaying(playing);
    playBtn.addEventListener('click', function () { setPlaying(!playing); });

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
    prevBtn.addEventListener('click', function () { step(-1); });
    nextBtn.addEventListener('click', function () { step(1); });

    // pause on hover and on focus (the reel and its controls)
    var bar = $('.work-bar');
    [root, bar].forEach(function (el) {
      if (!el) return;
      el.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') hover = true; });
      el.addEventListener('pointerleave', function (e) { if (e.pointerType === 'mouse') hover = false; });
      el.addEventListener('focusin', function () { focus = true; });
      el.addEventListener('focusout', function (e) { if (!root.contains(e.relatedTarget) && !(bar && bar.contains(e.relatedTarget))) focus = false; });
    });
    if ('IntersectionObserver' in window) new IntersectionObserver(function (es) { inView = es[0].isIntersecting; }).observe(root);

    // drag or swipe; a tap without a drag stops or restarts the reel
    view.addEventListener('pointerdown', function (e) {
      if (e.button !== 0 || staticRow) return;
      drag = { x: e.clientX, y: e.clientY, o: offset, moved: false, id: e.pointerId, type: e.pointerType };
      tween = null;
    });
    view.addEventListener('pointermove', function (e) {
      if (!drag || e.pointerId !== drag.id) return;
      var dx = e.clientX - drag.x;
      if (!drag.moved && Math.abs(dx) > 6 && Math.abs(dx) > Math.abs(e.clientY - drag.y)) {
        drag.moved = true; root.classList.add('is-dragging');
        try { view.setPointerCapture(e.pointerId); } catch (err) {}
      }
      if (drag.moved) { offset = drag.o - dx; norm(); paint(); }
    });
    function endDrag(e) {
      if (!drag || (e && e.pointerId !== drag.id)) return;
      var d = drag; drag = null; root.classList.remove('is-dragging');
      if (!d.moved && e && e.type === 'pointerup' && d.type !== 'mouse') setPlaying(!playing);
      if (d.moved) { view.addEventListener('click', function stop(ev) { ev.preventDefault(); ev.stopPropagation(); }, { capture: true, once: true }); }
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

  // ---------- FAQ: most asked first, then "Four more questions" ----------
  var more = $('#faq-more');
  if (more) {
    var extra = $$('.qa-more');
    more.hidden = false;
    more.addEventListener('click', function () {
      extra.forEach(function (d, i) { d.classList.add('is-shown', 'is-new'); d.style.animationDelay = (i * 50) + 'ms'; });
      more.setAttribute('aria-expanded', 'true'); more.hidden = true;
      var s = $('summary', extra[0]); if (s) s.focus({ preventScroll: true });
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

  function lockAll() {
    ORDER.forEach(function (k, i) { if (i) STEPS[k].classList.add('is-locked'); STEPS[k].classList.remove('is-open'); });
    foot.classList.add('is-locked');
  }
  function unlock(key, scroll) {
    var st = STEPS[key];
    if (!st.classList.contains('is-locked')) return;
    st.classList.remove('is-locked'); st.classList.add('is-open');
    if (key === 'service') foot.classList.remove('is-locked');
    if (scroll) requestAnimationFrame(function () {
      var top = st.offsetTop - body.offsetTop - 12;
      body.scrollTo({ top: top, behavior: smooth() });
    });
  }
  lockAll();

  // ---------- the calendar: this month and the next two; swipe or drag to change month ----------
  var grid = $('#cal-grid'), monthEl = $('#cal-month'), prevM = $('#cal-prev'), nextM = $('#cal-next'), calView = $('.cal-viewport');
  var today = new Date(); today.setHours(0, 0, 0, 0);
  var minM = new Date(today.getFullYear(), today.getMonth(), 1), maxM = new Date(today.getFullYear(), today.getMonth() + 2, 1);
  var viewM = new Date(minM), picked = null; // picked: ISO string
  var iso = function (d) { return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
  function renderMonth(dir) {
    monthEl.textContent = MON[viewM.getMonth()] + ' ' + viewM.getFullYear();
    prevM.disabled = viewM <= minM; nextM.disabled = viewM >= maxM;
    grid.innerHTML = '';
    var lead = viewM.getDay(), days = new Date(viewM.getFullYear(), viewM.getMonth() + 1, 0).getDate();
    for (var b = 0; b < lead; b++) { var sp = document.createElement('span'); sp.className = 'cal-blank'; sp.setAttribute('aria-hidden', 'true'); grid.appendChild(sp); }
    for (var d = 1; d <= days; d++) {
      var dt = new Date(viewM.getFullYear(), viewM.getMonth(), d), past = dt < today, key = iso(dt);
      var lab = document.createElement('label'); lab.className = 'cal-day' + (past ? ' is-past' : '') + (+dt === +today ? ' is-today' : '');
      var inp = document.createElement('input'); inp.type = 'radio'; inp.name = 'day-pick'; inp.value = key; inp.disabled = past;
      inp.dataset.label = DAY[dt.getDay()] + ', ' + MON[dt.getMonth()] + ' ' + d;
      inp.setAttribute('aria-label', inp.dataset.label + (+dt === +today ? ' (today)' : ''));
      if (picked === key) inp.checked = true;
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
  function relock(key) { var st = STEPS[key]; st.classList.add('is-locked'); st.classList.remove('is-open', 'is-done'); }
  function prompt(el, text) { if (text) { el.textContent = text; el.hidden = false; } else { el.hidden = true; el.textContent = ''; } }

  // ---------- the summary, the rail and the reveal ----------
  function update() {
    var b = val('barber'), s = val('service'), d = val('day'), t = val('time'), bits = [];
    if (b) bits.push(b.value); if (s) bits.push(s.value);
    if (d) bits.push(d.dataset.label + (t ? ' at ' + t.value : ''));
    sum.textContent = bits.length ? bits.join(' · ') : 'Pick a barber to start';
    var state = { barber: !!b, service: !!s, when: !!(d && t), reach: false };
    ORDER.forEach(function (k) { STEPS[k].classList.toggle('is-done', state[k]); });
    var firstOpen = ORDER.filter(function (k) { return !state[k]; })[0];
    $$('.bk-rail li', dlg).forEach(function (li) {
      li.classList.toggle('is-done', !!state[li.dataset.rail]);
      li.classList.toggle('is-on', li.dataset.rail === firstOpen);
    });
  }
  // Round 5 bug fix: picks are dependent. Changing the barber after later steps were picked clears the service,
  // day and time and sends you back to step 2 with a prompt; changing the service clears the day and time
  // and sends you back to step 3. Name, email and phone are kept (they don't depend on the barber).
  var serviceRedo = $('#service-redo'), whenRedo = $('#when-redo'), lastBarber = null, lastService = null;
  var first = function (v) { return v.split(' ')[0]; };
  function scrollToStep(key) {
    requestAnimationFrame(function () { body.scrollTo({ top: STEPS[key].offsetTop - body.offsetTop - 12, behavior: smooth() }); });
  }
  function barberChanged(newVal) {
    var prev = lastBarber; lastBarber = newVal;
    $('#barber-err').hidden = true;
    var later = val('service') || val('day') || val('time');
    if (prev && prev !== newVal && later) {
      $$('input[name="service"]', form).forEach(function (i) { i.checked = false; });
      lastService = null; clearWhen();
      relock('when'); relock('reach');
      prompt(whenRedo, '');
      prompt(serviceRedo, 'You changed the barber to ' + (newVal === 'Any barber' ? 'any barber' : first(newVal)) + ', so your service, day and time were cleared. Choose a service, then pick a day and time again.');
      unlock('service', false); scrollToStep('service');
      return true;
    }
    unlock('service', true);
    if (val('service')) unlock('when', false);
    return false;
  }
  function serviceChanged(newVal) {
    var prev = lastService; lastService = newVal;
    $('#service-err').hidden = true; prompt(serviceRedo, '');
    if (prev && prev !== newVal && (val('day') || val('time'))) {
      clearWhen(); relock('reach');
      prompt(whenRedo, 'You changed the service to ' + newVal.toLowerCase() + ', so the day and time were cleared. Pick them again.');
      scrollToStep('when');
      return;
    }
    unlock('when', true);
  }
  form.addEventListener('change', function (e) {
    var n = e.target.name;
    if (n === 'barber') barberChanged(e.target.value);
    if (n === 'service') serviceChanged(e.target.value);
    if (n === 'day-pick') { picked = e.target.value; dayField.value = picked; dayField.dataset.label = e.target.dataset.label; renderSlots(e.target); requestAnimationFrame(function () { if (window.matchMedia('(max-width: 760px)').matches) slots.scrollIntoView({ behavior: smooth(), block: 'nearest' }); }); }
    if (n === 'time') { $('#when-err').hidden = true; prompt(whenRedo, ''); markTabs(); unlock('reach', true); }
    update();
  });
  form.addEventListener('input', function (e) {
    var f = e.target.closest('.field'); if (!f) return;
    if (e.target.value.trim()) { f.classList.remove('is-bad'); e.target.removeAttribute('aria-invalid'); }
  });

  function reset() {
    form.reset(); viewM = new Date(minM); renderMonth(0); clearWhen();
    lastBarber = null; lastService = null; prompt(serviceRedo, ''); prompt(whenRedo, '');
    $$('.field', form).forEach(function (f) { f.classList.remove('is-bad'); });
    $$('.step > .err', form).forEach(function (p) { p.hidden = true; });
    lockAll(); update();
  }
  // open(barber key, opener, service value): a barber card preselects its barber; "Book a shave" preselects the service.
  // A preselected barber that differs from an earlier, half-finished pick goes through the same reset as a manual change.
  function open(barber, from, service) {
    opener = from || document.activeElement;
    if (!done.hidden) reset();
    form.hidden = false; done.hidden = true;
    if (barber) { var r = form.querySelector('input[name="barber"][data-key="' + barber + '"]'); if (r && !r.checked) { r.checked = true; barberChanged(r.value); } }
    if (service) { var sv = form.querySelector('input[name="service"][value="' + service + '"]'); if (sv && !sv.checked) { sv.checked = true; if (val('barber')) serviceChanged(sv.value); else lastService = sv.value; } }
    update();
    document.documentElement.classList.add('is-locked');
    dlg.showModal();
    body.scrollTop = 0;
    var first = barber ? (val('service') || $('input[name="service"]', form)) : (val('barber') || $('input[name="barber"]', form));
    if (first) first.focus({ preventScroll: true });
  }
  function shut() { if (dlg.open) dlg.close(); }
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
    if (!val('barber')) { $('#barber-err').hidden = false; bad = bad || $('input[name="barber"]', form); }
    if (!val('service')) { unlock('service'); $('#service-err').hidden = false; bad = bad || $('input[name="service"]', form); }
    if (!val('day') || !val('time')) { unlock('when'); $('#when-err').hidden = false; bad = bad || val('day') && $('input[name="time"]', form) || $('#cal-grid input:not(:disabled)'); }
    unlock('reach');
    mark('#f-name', !$('#f-name').value.trim());
    var em = $('#f-email').value.trim();
    if (!em) mark('#f-email', true, 'Add an email so the shop can confirm.');
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(em)) mark('#f-email', true, 'Check the email address.');
    else mark('#f-email', false);
    if (bad) { (bad.closest('.step') || bad).scrollIntoView({ behavior: smooth(), block: 'center' }); bad.focus({ preventScroll: true }); return; }
    var b = val('barber').value, d = val('day').dataset.label, t = val('time').value;
    $('#bk-done-p').textContent = 'In the real site this goes to the shop, and they confirm ' + (b === 'Any barber' ? 'your barber and time' : 'your time with ' + b.split(' ')[0]) + ' for ' + d + ' at ' + t + ' by email. This concept sends nothing.';
    $$('.bk-rail li', dlg).forEach(function (li) { li.classList.add('is-done'); li.classList.remove('is-on'); });
    form.hidden = true; done.hidden = false; done.focus();
  });
})();
