// Q Nails & Spa concept: header, phone menu, reveals, open-now line, location picker + map, review glide, FAQ, form, phone bar.
(function () {
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return [].slice.call((r || document).querySelectorAll(s)); };
  var T = function (s) { return window.CW ? CW.t(s) : s; };
  var IO = 'IntersectionObserver' in window;

  /* ---- phone menu: a circular wipe from the button; closing plays the same wipe in reverse ---- */
  var head = $('.site-head'), btn = $('.menu-btn'), drawer = $('#drawer'), closeT = 0;
  function setMenu(open, focusBack) {
    clearTimeout(closeT);
    btn.setAttribute('aria-expanded', open ? 'true' : 'false');
    if (open) {
      drawer.hidden = false;
      requestAnimationFrame(function () { requestAnimationFrame(function () { drawer.classList.add('open'); }); });
    } else {
      drawer.classList.remove('open');
      closeT = setTimeout(function () { drawer.hidden = true; }, reduce ? 0 : 600);
      if (focusBack) btn.focus();
    }
  }
  if (btn && drawer) {
    btn.addEventListener('click', function () { setMenu(btn.getAttribute('aria-expanded') !== 'true'); });
    drawer.addEventListener('click', function (e) { if (e.target.closest('a[href^="#"]')) setMenu(false); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && btn.getAttribute('aria-expanded') === 'true') setMenu(false, true); });
    window.matchMedia('(min-width: 1000px)').addEventListener('change', function (m) { if (m.matches) setMenu(false); });
  }

  /* ---- header scroll state + phone bar after the hero (hidden again over the footer) ---- */
  var dock = $('#dock'), hero = $('.hero'), foot = $('.foot');
  var heroGone = false, footIn = false;
  function syncDock() { if (dock) dock.classList.toggle('show', heroGone && !footIn); }
  function onScroll() { head.classList.toggle('scrolled', window.scrollY > 8); }
  window.addEventListener('scroll', onScroll, { passive: true }); onScroll();
  if (IO) {
    new IntersectionObserver(function (es) { es.forEach(function (e) { heroGone = !e.isIntersecting; syncDock(); }); }, { rootMargin: '-55% 0px 0px 0px' }).observe(hero);
    new IntersectionObserver(function (es) { es.forEach(function (e) { footIn = e.isIntersecting; syncDock(); }); }, { threshold: .05 }).observe(foot);
  }

  /* ---- current section in the desktop nav ---- */
  var navLinks = $$('.nav a');
  if (IO) {
    var secIO = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) navLinks.forEach(function (a) { a.classList.toggle('cur', a.getAttribute('href') === '#' + e.target.id); }); });
    }, { rootMargin: '-45% 0px -50% 0px' });
    ['services', 'visit', 'reviews', 'contact'].forEach(function (id) { var el = document.getElementById(id); if (el) secIO.observe(el); });
    // back at the hero (or in the perks band, which has no nav link), no link is current
    ['perks'].forEach(function (id) { secIO.observe(document.getElementById(id)); });
    secIO.observe(hero);
  }

  /* ---- reveals (headings, frames and blocks only) ---- */
  var revs = $$('.reveal');
  if (IO && !reduce) {
    var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }); }, { rootMargin: '0px 0px -8% 0px', threshold: .06 });
    revs.forEach(function (el) { io.observe(el); });
  } else revs.forEach(function (el) { el.classList.add('in'); });

  /* ---- open-now line (Lake Elsinore, Pacific time) ---- */
  function laNow() {
    try {
      var p = new Intl.DateTimeFormat('en-US', { timeZone: 'America/Los_Angeles', weekday: 'short', hour: 'numeric', minute: 'numeric', hour12: false }).formatToParts(new Date());
      var o = {}; p.forEach(function (x) { o[x.type] = x.value; });
      var day = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(o.weekday);
      return { day: day, mins: (parseInt(o.hour, 10) % 24) * 60 + parseInt(o.minute, 10) };
    } catch (e) { var d = new Date(); return { day: d.getDay(), mins: d.getHours() * 60 + d.getMinutes() }; }
  }
  var now = laNow();
  var isOpen = now.day !== 0 && now.mins >= 570 && now.mins < 1140;
  var line = $('#open-line span');
  if (line) {
    var tag = document.createElement('b');
    tag.className = 'now' + (isOpen ? '' : ' shut');
    tag.textContent = isOpen ? 'Open now' : 'Closed now';
    line.parentNode.insertBefore(tag, line);
  }
  function markToday(scope) { $$('.week li', scope).forEach(function (li) { li.classList.toggle('today', +li.dataset.d === now.day); }); }

  /* ---- location picker (add-on): card, map camera and pin move together ---- */
  var picker = $('#picker');
  if (picker) {
    var tabs = $$('[role="tab"]', picker), glide = $('.pt-glide', picker), panel = $('#loc-panel');
    var cam = $('.map-cam'), pinIn = $('.pin-in'), cap = $('.map-cap');
    var F = function (k) { return $('[data-f="' + k + '"]', panel); };
    var leHours = F('hours').innerHTML, leActions = F('actions').innerHTML;
    var cities = { le: [323, 332], co: [84, 125], mv: [420, 63] };
    var pend = function (s) { return '<span class="pending">' + s + '</span>'; };
    var data = {
      le: { eyebrow: 'Q Nails &amp; Spa · Lake Elsinore', city: 'Lake Elsinore', addr: '31500 Grape St, Ste 6<br>Lake Elsinore, CA 92532', phone: '<a href="tel:+19516748881">(951) 674-8881</a>', hours: leHours, actions: leActions, cap: 'Grape St, Lake Elsinore' },
      co: { eyebrow: 'Q Nails &amp; Spa · Corona', city: 'Corona', addr: pend('Address confirmed at launch'), phone: pend('Phone number at launch'), hours: pend('Hours confirmed at launch'),
        actions: '<span class="lp-go is-pending"><svg aria-hidden="true"><use href="#i-route"/></svg>Corona directions at launch</span>', cap: 'Corona · details at launch' },
      mv: { eyebrow: 'Q Nails &amp; Spa · Moreno Valley', city: 'Moreno Valley', addr: pend('Address confirmed at launch'), phone: pend('Phone number at launch'), hours: pend('Hours confirmed at launch'),
        actions: '<span class="lp-go is-pending"><svg aria-hidden="true"><use href="#i-route"/></svg>Moreno Valley directions at launch</span>', cap: 'Moreno Valley · details at launch' }
    };
    var current = 'le', swapT = 0;
    function placeGlide(b) { glide.style.setProperty('--gx', b.offsetLeft + 'px'); glide.style.setProperty('--gw', b.offsetWidth + 'px'); }
    function aimMap(key) {
      var c = cities[key], s = 1.15;
      cam.style.transform = 'translate(' + (250 - c[0] * s) + 'px, ' + (200 - c[1] * s) + 'px) scale(' + s + ')';
      $$('.city').forEach(function (g) { g.classList.toggle('on', g.dataset.city === key); });
      if (!reduce) { pinIn.classList.remove('drop'); void pinIn.getBoundingClientRect(); pinIn.classList.add('drop'); }
      cap.textContent = data[key].cap; if (window.CW) CW.apply(cap);
    }
    function fill(key) {
      var d = data[key];
      ['eyebrow', 'city', 'addr', 'phone', 'hours', 'actions'].forEach(function (k) { F(k).innerHTML = d[k]; });
      markToday(panel);
      if (window.CW) CW.apply(panel);
    }
    function select(key, focus) {
      var b = tabs.filter(function (t) { return t.dataset.loc === key; })[0];
      tabs.forEach(function (t) { var on = t === b; t.setAttribute('aria-selected', on ? 'true' : 'false'); t.tabIndex = on ? 0 : -1; });
      panel.setAttribute('aria-labelledby', b.id);
      placeGlide(b);
      if (focus) b.focus();
      if (key === current) return;
      current = key;
      aimMap(key);
      clearTimeout(swapT);
      if (reduce) return fill(key);
      panel.classList.add('out');
      swapT = setTimeout(function () {
        fill(key);
        panel.classList.remove('out'); panel.classList.add('pre');
        void panel.offsetWidth;
        panel.classList.remove('pre');
      }, 260);
    }
    tabs.forEach(function (t, i) {
      t.addEventListener('click', function () { select(t.dataset.loc); });
      t.addEventListener('keydown', function (e) {
        var n = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
        if (e.key === 'Home') { e.preventDefault(); return select(tabs[0].dataset.loc, true); }
        if (e.key === 'End') { e.preventDefault(); return select(tabs[tabs.length - 1].dataset.loc, true); }
        if (!n) return;
        e.preventDefault();
        select(tabs[(i + n + tabs.length) % tabs.length].dataset.loc, true);
      });
    });
    markToday(panel);
    $$('.city').forEach(function (g) { g.classList.toggle('on', g.dataset.city === 'le'); });
    placeGlide(tabs[0]);
    window.addEventListener('resize', function () { placeGlide(tabs.filter(function (t) { return t.getAttribute('aria-selected') === 'true'; })[0]); });

    // the shaded-relief layer loads only when the map is near the screen; the pin drops in the first time it is seen
    var relief = $('.qm-relief'), mapEl = $('.map');
    function loadRelief() {
      if (!relief || relief.getAttribute('href')) return;
      relief.addEventListener('load', function () { relief.classList.add('ready'); });
      relief.setAttribute('href', relief.getAttribute('data-href'));
      setTimeout(function () { relief.classList.add('ready'); }, 1500);
    }
    if (IO) {
      new IntersectionObserver(function (es, o) { es.forEach(function (e) { if (e.isIntersecting) { o.disconnect(); loadRelief(); } }); }, { rootMargin: '700px 0px' }).observe(mapEl);
      if (!reduce) {
        pinIn.style.opacity = '0';
        new IntersectionObserver(function (es, o) { es.forEach(function (e) { if (e.isIntersecting) { o.disconnect(); pinIn.style.opacity = ''; pinIn.classList.add('drop'); } }); }, { threshold: .5 }).observe(mapEl);
      }
    } else loadRelief();
  }

  /* ---- reviews: an endless glide; it stops on hover, focus or touch, and stays still under reduced motion ---- */
  var row = $('#rev-row'), track = $('.rev-track');
  if (row && track && !reduce) {
    $$('.rev', track).forEach(function (card) {
      var c = card.cloneNode(true); c.setAttribute('aria-hidden', 'true'); c.setAttribute('inert', ''); c.classList.add('clone');
      $$('img', c).forEach(function (im) { im.alt = ''; });
      track.appendChild(c);
    });
    var setDur = function () { track.style.setProperty('--dur', Math.round(track.scrollWidth / 2 / 34) + 's'); };
    setDur(); window.addEventListener('resize', setDur);
    track.classList.add('glide');
    var holdT = 0;
    row.addEventListener('touchstart', function () { clearTimeout(holdT); row.classList.add('hold'); }, { passive: true });
    row.addEventListener('touchend', function () { clearTimeout(holdT); holdT = setTimeout(function () { row.classList.remove('hold'); }, 4000); });
    if (IO) new IntersectionObserver(function (es) { es.forEach(function (e) { track.style.animationPlayState = e.isIntersecting ? '' : 'paused'; }); }).observe(row);
    /* upgrade A (2026-12-13): one tiny pause/play control (WCAG 2.2.2); it reuses the .hold state */
    var pb = $('.rev-pause'), userHold = false;
    if (pb) {
      var pbLabel = $('span', pb);
      var pbSet = function () { pbLabel.textContent = T(userHold ? 'Play reviews' : 'Pause reviews'); pb.classList.toggle('is-paused', userHold); };
      pb.addEventListener('click', function () { userHold = !userHold; clearTimeout(holdT); row.classList.toggle('hold', userHold); pbSet(); });
      document.addEventListener('cwlang', pbSet);
      row.addEventListener('touchend', function () { if (userHold) { clearTimeout(holdT); row.classList.add('hold'); } });
    }
  }

  /* ---- service cards: swipe progress on phones ---- */
  var cardsEl = $('.cards'), bar = $('.swipe-bar i');
  if (cardsEl && bar) {
    var upd = function () { var max = cardsEl.scrollWidth - cardsEl.clientWidth; var vis = cardsEl.clientWidth / cardsEl.scrollWidth; bar.style.setProperty('--p', max > 0 ? (vis + (1 - vis) * cardsEl.scrollLeft / max).toFixed(3) : 1); };
    cardsEl.addEventListener('scroll', upd, { passive: true }); window.addEventListener('resize', upd); upd();
  }

  /* ---- FAQ: 3 on phone, 5 on desktop, then More; Fewer folds them back ---- */
  var list = $('#faq-list'), more = $('.faq-more');
  if (list && more) {
    var label = $('span', more);
    more.addEventListener('click', function () {
      var open = list.classList.contains('all');
      if (!open) {
        var hidden = $$('.qa', list).filter(function (q) { return getComputedStyle(q).display === 'none'; });
        hidden.forEach(function (q) { q.classList.add('fresh'); q.dataset.extra = '1'; });
        list.classList.add('all');
        more.setAttribute('aria-expanded', 'true');
        label.textContent = T('Fewer questions');
        if (hidden[0]) hidden[0].querySelector('summary').focus({ preventScroll: true });
      } else {
        $$('.qa[data-extra]', list).forEach(function (q) { q.open = false; q.classList.remove('fresh'); delete q.dataset.extra; });
        list.classList.remove('all');
        more.setAttribute('aria-expanded', 'false');
        label.textContent = T('More questions');
        more.focus({ preventScroll: true });
      }
    });
    document.addEventListener('cwlang', function () { label.textContent = T(list.classList.contains('all') ? 'Fewer questions' : 'More questions'); });
  }

  /* ---- message form: errors next to each field; the endpoint is wired at launch ---- */
  var form = $('#msg-form');
  if (form) {
    var status = $('#form-status');
    var rules = [['f-name', 'e-name', function (v) { return v.trim().length > 0; }], ['f-email', 'e-email', function (v) { return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim()); }], ['f-msg', 'e-msg', function (v) { return v.trim().length > 1; }]];
    function check(id, eid, ok, show) {
      var f = document.getElementById(id), e = document.getElementById(eid), good = ok(f.value);
      if (show || f.getAttribute('aria-invalid') === 'true') { f.setAttribute('aria-invalid', good ? 'false' : 'true'); e.hidden = good; }
      return good;
    }
    rules.forEach(function (r) { document.getElementById(r[0]).addEventListener('input', function () { check(r[0], r[1], r[2], false); }); });
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var bad = null;
      rules.forEach(function (r) { if (!check(r[0], r[1], r[2], true) && !bad) bad = document.getElementById(r[0]); });
      if (bad) { status.textContent = ''; bad.focus(); return; }
      status.textContent = T('Looks good. In this mockup nothing is sent; the form is connected at launch.');
    });
  }
})();
