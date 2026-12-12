// Q Nails & Spa concept: menu, header, reveals, open-now line, location picker, review row, FAQ, phone dock.
(function () {
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return [].slice.call((r || document).querySelectorAll(s)); };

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
    drawer.addEventListener('click', function (e) { if (e.target.closest('a')) setMenu(false); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && btn.getAttribute('aria-expanded') === 'true') setMenu(false, true); });
    window.matchMedia('(min-width: 1000px)').addEventListener('change', function (m) { if (m.matches) setMenu(false); });
  }

  /* ---- header shadow + phone dock after the hero ---- */
  var dock = $('#dock'), hero = $('.hero'), band = $('.band');
  var heroGone = false, bandIn = false;
  function syncDock() { if (dock) dock.classList.toggle('show', heroGone && !bandIn); }
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (es) { es.forEach(function (e) { heroGone = !e.isIntersecting; head.classList.toggle('scrolled', heroGone); syncDock(); }); }, { rootMargin: '-40% 0px 0px 0px' }).observe(hero);
    new IntersectionObserver(function (es) { es.forEach(function (e) { bandIn = e.isIntersecting; syncDock(); }); }, { threshold: .25 }).observe(band);
  }

  /* ---- current section in desktop nav ---- */
  var navLinks = $$('.nav a');
  if ('IntersectionObserver' in window) {
    var secIO = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) navLinks.forEach(function (a) { a.classList.toggle('cur', a.getAttribute('href') === '#' + e.target.id); }); });
    }, { rootMargin: '-45% 0px -50% 0px' });
    ['menu', 'locations', 'perks', 'reviews', 'faq'].forEach(function (id) { var el = document.getElementById(id); if (el) secIO.observe(el); });
  }

  /* ---- reveals ---- */
  var revs = $$('.reveal');
  if ('IntersectionObserver' in window && !reduce) {
    var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }); }, { rootMargin: '0px 0px -6% 0px', threshold: .08 });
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

  /* ---- location picker (add-on) ---- */
  var picker = $('#picker');
  if (picker) {
    var tabs = $$('[role="tab"]', picker), glide = $('.pt-glide', picker), panel = $('#loc-panel');
    var cam = $('.map-cam'), pinIn = $('.pin-in'), cap = $('.map-cap');
    var F = function (k) { return $('[data-f="' + k + '"]', panel); };
    var leHours = F('hours').innerHTML;
    var cities = { le: [323, 332], co: [84, 125], mv: [420, 63] };
    var data = {
      le: { eyebrow: 'Q Nails &amp; Spa · Lake Elsinore', city: 'Lake Elsinore', addr: '31500 Grape St, Ste 6<br>Lake Elsinore, CA 92532', phone: '<a href="tel:+19516748881">(951) 674-8881</a>', hours: leHours,
        actions: '<a class="lp-book" href="tel:+19516748881"><svg aria-hidden="true"><use href="#i-cal"/></svg>Book at Lake Elsinore</a><a class="lp-link" href="https://www.google.com/maps/search/?api=1&amp;query=Q+Nails+%26+Spa+31500+Grape+St+Ste+6+Lake+Elsinore+CA+92532" target="_blank" rel="noopener">Open in Google Maps<svg aria-hidden="true"><use href="#i-arrow"/></svg></a>',
        cap: 'Grape St, Lake Elsinore' },
      co: { eyebrow: 'Q Nails &amp; Spa · Corona', city: 'Corona', addr: '<span class="pending">Address confirmed at launch</span>', phone: '<span class="pending">Phone number at launch</span>', hours: '<span class="pending">Hours confirmed at launch</span>',
        actions: '<span class="lp-book is-pending"><svg aria-hidden="true"><use href="#i-cal"/></svg>Corona booking link at launch</span>', cap: 'Corona · details at launch' },
      mv: { eyebrow: 'Q Nails &amp; Spa · Moreno Valley', city: 'Moreno Valley', addr: '<span class="pending">Address confirmed at launch</span>', phone: '<span class="pending">Phone number at launch</span>', hours: '<span class="pending">Hours confirmed at launch</span>',
        actions: '<span class="lp-book is-pending"><svg aria-hidden="true"><use href="#i-cal"/></svg>Moreno Valley booking link at launch</span>', cap: 'Moreno Valley · details at launch' }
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
    // the pin drops in the first time the map is seen
    if ('IntersectionObserver' in window && !reduce) {
      pinIn.style.opacity = '0';
      new IntersectionObserver(function (es, o) { es.forEach(function (e) { if (e.isIntersecting) { o.disconnect(); pinIn.style.opacity = ''; pinIn.classList.add('drop'); } }); }, { threshold: .5 }).observe($('.map'));
    }
  }

  /* ---- review row: drag with the mouse, swipe on touch, slow auto-advance that pauses itself ---- */
  var row = $('#rev-row');
  if (row) {
    var down = false, sx = 0, sl = 0, moved = false, hold = false, holdT = 0;
    row.addEventListener('pointerdown', function (e) { if (e.pointerType !== 'mouse' || e.button !== 0) return; down = true; moved = false; sx = e.clientX; sl = row.scrollLeft; });
    window.addEventListener('pointermove', function (e) {
      if (!down) return; var dx = e.clientX - sx;
      if (!moved && Math.abs(dx) > 5) { moved = true; row.classList.add('dragging'); }
      if (moved) row.scrollLeft = sl - dx;
    });
    window.addEventListener('pointerup', function () {
      if (!down) return; down = false;
      if (moved) {
        var v = row.scrollLeft; row.classList.remove('dragging');
        row.scrollLeft = v; // let snap settle from where the drag ended
      }
    });
    row.addEventListener('click', function (e) { if (moved) { e.preventDefault(); moved = false; } }, true);
    function pause() { hold = true; clearTimeout(holdT); }
    function resume(ms) { clearTimeout(holdT); holdT = setTimeout(function () { hold = false; }, ms || 2500); }
    row.addEventListener('mouseenter', pause); row.addEventListener('mouseleave', function () { resume(800); });
    row.addEventListener('focusin', pause); row.addEventListener('focusout', function () { resume(); });
    row.addEventListener('touchstart', pause, { passive: true }); row.addEventListener('touchend', function () { resume(6000); });
    var seen = false;
    if ('IntersectionObserver' in window) new IntersectionObserver(function (es) { es.forEach(function (e) { seen = e.isIntersecting; }); }, { threshold: .4 }).observe(row);
    if (!reduce) setInterval(function () {
      if (hold || down || !seen || document.hidden) return;
      var card = row.querySelector('.rev'); if (!card) return;
      var step = card.getBoundingClientRect().width + 16;
      var max = row.scrollWidth - row.clientWidth;
      if (max <= 4) return;
      row.scrollTo({ left: row.scrollLeft >= max - 4 ? 0 : row.scrollLeft + step, behavior: 'smooth' });
    }, 5200);
  }

  /* ---- service cards: swipe progress on phones ---- */
  var cardsEl = $('.cards'), bar = $('.swipe-bar i');
  if (cardsEl && bar) {
    var upd = function () { var max = cardsEl.scrollWidth - cardsEl.clientWidth; var vis = cardsEl.clientWidth / cardsEl.scrollWidth; bar.style.setProperty('--p', max > 0 ? (vis + (1 - vis) * cardsEl.scrollLeft / max).toFixed(3) : 1); };
    cardsEl.addEventListener('scroll', upd, { passive: true }); window.addEventListener('resize', upd); upd();
  }

  /* ---- FAQ: 3 on phone, 5 on desktop, then More ---- */
  var list = $('#faq-list'), more = $('.faq-more');
  if (list && more) {
    more.addEventListener('click', function () {
      var hidden = $$('.qa', list).filter(function (q) { return getComputedStyle(q).display === 'none'; });
      hidden.forEach(function (q) { q.classList.add('fresh'); });
      list.classList.add('all');
      more.setAttribute('aria-expanded', 'true');
      if (hidden[0]) hidden[0].querySelector('summary').focus({ preventScroll: true });
    });
  }
})();
