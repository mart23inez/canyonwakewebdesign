/* Tierra Verde Landscape concept, round 6. Vanilla, classic script (works from file:// too).
   Modules return early when their element is missing. All motion respects prefers-reduced-motion. */
(function () {
  'use strict';
  document.documentElement.classList.add('js');
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  function el(tag, cls, text) { var n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; }
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;'); }
  var MONTH = new Date().getMonth();

  /* =================================================================
     HEADER: compact on scroll, current section in the nav, this season's line
     ================================================================= */
  var header = $('.site-header');
  var navLinks = $$('.nav a');
  var navSecs = navLinks.map(function (a) { return $(a.getAttribute('href')); });
  var ticking = false;
  function onScroll() {
    ticking = false;
    // round 9: hysteresis, so the bar never flips back and forth at one scroll position
    var y = window.scrollY, compact = header.classList.contains('is-compact');
    if (!compact && y > 120) header.classList.add('is-compact');
    else if (compact && y < 40) header.classList.remove('is-compact');
    var cur = -1, mid = window.innerHeight * 0.35;
    navSecs.forEach(function (s, i) { if (s && s.getBoundingClientRect().top < mid) cur = i; });
    navLinks.forEach(function (a, i) { if (i === cur) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); });
  }
  window.addEventListener('scroll', function () { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
  onScroll();

  var SEASONS = { fall: ['Fall', 'Best time to plant'], winter: ['Winter', 'Plan, pave and protect'], spring: ['Spring', 'Second-best window'], summer: ['Summer', 'Installs still work'] };
  var seasonKey = [8, 9, 10].indexOf(MONTH) > -1 ? 'fall' : [11, 0, 1].indexOf(MONTH) > -1 ? 'winter' : [2, 3, 4].indexOf(MONTH) > -1 ? 'spring' : 'summer';
  if ($('#sn-season')) { $('#sn-season').textContent = 'Now: ' + SEASONS[seasonKey][0]; $('#sn-line').textContent = SEASONS[seasonKey][1]; }

  /* =================================================================
     SLIDESHOW helper: no visible controls. It auto-advances with a progress
     callback for ONE full cycle, comes back to the first slide and rests there
     (WCAG 2.2.2: nothing keeps moving that the visitor can't stop).
     It waits while the pointer is over it, while keyboard focus is inside,
     while a finger is on it, while off screen or the tab is hidden.
     A manual pick (thumbnail, dot or swipe) ends auto-advance for good.
     Reduced motion: never auto-advances; picks and swipes still work.
     opt.swipe: the elements a finger can swipe sideways on.
     ================================================================= */
  function slideshow(opt) {
    var i = 0, t0 = 0, raf = 0, auto = !reduce, visible = true, n = opt.count, dur = opt.ms;
    var elapsed = 0, hover = false, focus = false, touch = false;
    function held() { return hover || focus || touch; }
    function set(k, manual) {
      i = (k + n) % n; elapsed = 0; t0 = performance.now();
      if (manual) auto = false;
      opt.show(i, manual);
      opt.progress(i, auto ? 0 : 1, auto);
    }
    function tick(now) {
      raf = 0;
      if (!auto || held() || !visible || document.hidden) return;
      elapsed += now - t0; t0 = now;
      var p = Math.min(1, elapsed / dur);
      opt.progress(i, p, true);
      if (p >= 1) {
        if (i === n - 1) auto = false;   /* one full cycle done: back to the first slide, then rest */
        set(i + 1, false);
      }
      if (auto) raf = requestAnimationFrame(tick);
    }
    function run() { if (!raf && auto && !held() && visible) { t0 = performance.now(); raf = requestAnimationFrame(tick); } }
    opt.root.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') hover = true; });
    opt.root.addEventListener('pointerleave', function (e) { if (e.pointerType === 'mouse') { hover = false; run(); } });
    opt.root.addEventListener('focusin', function () { focus = true; });
    opt.root.addEventListener('focusout', function () { focus = false; run(); });
    /* swipe: a mostly-sideways drag of 40px or more moves one slide; up-and-down still scrolls the page */
    var sx = 0, sy = 0, sid = null;
    function lift(e) {
      if (sid === null || e.pointerId !== sid) return;
      sid = null; touch = false;
      var dx = e.clientX - sx, dy = e.clientY - sy;
      if (e.type === 'pointerup' && Math.abs(dx) >= 40 && Math.abs(dx) > Math.abs(dy) * 1.5) set(i + (dx < 0 ? 1 : -1), true);
      else run();
    }
    (opt.swipe || []).forEach(function (el) {
      el.addEventListener('pointerdown', function (e) { if (e.pointerType === 'mouse' && e.button !== 0) return; sid = e.pointerId; sx = e.clientX; sy = e.clientY; touch = true; });
      el.addEventListener('dragstart', function (e) { e.preventDefault(); });
    });
    window.addEventListener('pointerup', lift);
    window.addEventListener('pointercancel', lift);
    if ('IntersectionObserver' in window) new IntersectionObserver(function (es) { visible = es[0].isIntersecting; run(); }, { threshold: 0.2 }).observe(opt.root);
    document.addEventListener('visibilitychange', run);
    set(0, false);
    run();
    return { go: function (k) { set(k, true); } };
  }
  function loadImg(img) { if (img && img.dataset.src) { if (img.dataset.srcset) { img.sizes = img.dataset.sizes || '100vw'; img.srcset = img.dataset.srcset; img.removeAttribute('data-srcset'); } img.loading = 'lazy'; img.src = img.dataset.src; img.removeAttribute('data-src'); } }

  /* ---------- hero: example yards on the drip line ---------- */
  var hs = $('#hero-show');
  if (hs) {
    var slides = $$('.slide', hs), emits = $$('.emit', hs), tag = $('.show-tag', hs);
    emits.forEach(function (e, j) {
      var im = $('img', slides[j]), src = slides[j].dataset.thumb || im.getAttribute('src') || im.dataset.src || '';
      $('.th-img img', e).src = src.replace(/([?&])w=\d+/, '$1w=240').replace(/&h=\d+/, '');
    });
    var heroShow = slideshow({
      root: hs, count: slides.length, ms: 6000, swipe: [$('.show-frame', hs)],
      show: function (k) {
        loadImg($('img', slides[k])); loadImg($('img', slides[(k + 1) % slides.length]));
        slides.forEach(function (s, j) { s.classList.toggle('is-on', j === k); });
        emits.forEach(function (e, j) { if (j === k) e.setAttribute('aria-current', 'true'); else e.removeAttribute('aria-current'); });
        $('#hs-v').textContent = $('figcaption b', slides[k]).textContent;
        if (!reduce) { tag.classList.remove('swap'); void tag.offsetWidth; tag.classList.add('swap'); }
      },
      progress: function (k, p, live) {
        emits.forEach(function (e, j) { e.style.setProperty('--p', j === k ? p : (live && j < k ? 1 : 0)); });
      }
    });
    emits.forEach(function (e, j) { e.addEventListener('click', function () { heroShow.go(j); }); });
  }

  /* ---------- yards: pairs of houses, turf beside drip ---------- */
  var pr = $('#pairs');
  if (pr) {
    var sideA = $$('.pside-a img', pr), sideB = $$('.pside-b img', pr), dots = $$('.pc-dot', pr);
    var prev = 0;
    var pairShow = slideshow({
      root: pr, count: dots.length, ms: 7000, swipe: $$('.pframe', pr),
      show: function (k) {
        [sideA, sideB].forEach(function (side) {
          loadImg(side[k]); loadImg(side[(k + 1) % side.length]);
          side.forEach(function (im, j) { im.classList.toggle('was-on', j === prev && j !== k); im.classList.toggle('is-on', j === k); });
        });
        setTimeout(function () { $$('.was-on', pr).forEach(function (im) { im.classList.remove('was-on'); }); }, 1400);
        prev = k;
        dots.forEach(function (d, j) { if (j === k) d.setAttribute('aria-current', 'true'); else d.removeAttribute('aria-current'); });
      },
      progress: function (k, p) { dots[k].style.setProperty('--p', p); }
    });
    dots.forEach(function (d, j) { d.addEventListener('click', function () { pairShow.go(j); }); });
  }

  /* =================================================================
     SERVICES: hover, focus and scroll set the active row (unchanged behaviour)
     ================================================================= */
  // round 15: phones show the four most telling comparison rows; the rest open on request
  var cmpMore = $('.cmp-more');
  if (cmpMore) cmpMore.addEventListener('click', function () {
    var open = cmpMore.getAttribute('aria-expanded') !== 'true';
    cmpMore.setAttribute('aria-expanded', open ? 'true' : 'false');
    $('.compare').classList.toggle('cmp-all', open);
    cmpMore.innerHTML = open ? 'Fewer differences' : 'More differences <span aria-hidden="true">+4</span>';
  });
  var svcs = $$('.svc');
  var pimgs = $$('.preview-frame img');
  var labels = ['Aloe, boulders and gravel', 'Drip line in a planted bed', 'Pruning, by hand', 'Brick pavers in low sun'];
  // round 10: the caption plate fades its text out, swaps it, then fades it in (no snap), and the
  // four ticks under it show which service the photo belongs to
  var pcap = $('.preview-cap'), svcOn = 0, capT = 0;
  function setSvc(i) {
    if (i < 0 || i === svcOn) return;
    svcOn = i;
    svcs.forEach(function (s, j) { s.classList.toggle('is-on', j === i); });
    pimgs.forEach(function (im, j) { im.classList.toggle('is-on', j === i); });
    if (!pcap) return;
    $$('.pc-ticks i').forEach(function (t, j) { t.classList.toggle('is-on', j === i); });
    var fill = function () { $('.preview-label').textContent = labels[svcOn]; $('.pc-now').textContent = '0' + (svcOn + 1); $('.pc-svc').textContent = $('h3', svcs[svcOn]).textContent; pcap.classList.remove('is-out'); };
    clearTimeout(capT);
    if (reduce) { fill(); return; }
    pcap.classList.add('is-out'); capT = setTimeout(fill, 180);
  }
  // round 17: while the page is scrolling, the pointer sweeping over rows does not count as hover,
  // and hover needs a short intent delay, so a fast scroll never ripples the highlight through every row
  var pageScrolling = false, scrollQuietT = 0, hoverSvcT = 0;
  window.addEventListener('scroll', function () { pageScrolling = true; clearTimeout(scrollQuietT); scrollQuietT = setTimeout(function () { pageScrolling = false; }, 160); }, { passive: true });
  svcs.forEach(function (s, i) {
    s.addEventListener('click', function () { setSvc(i); });
    s.addEventListener('mouseenter', function () { clearTimeout(hoverSvcT); if (pageScrolling) return; hoverSvcT = setTimeout(function () { if (!pageScrolling) setSvc(i); }, 90); });
    s.addEventListener('mouseleave', function () { clearTimeout(hoverSvcT); });
    s.addEventListener('focus', function () { setSvc(i); });
  });
  // touch screens: the row nearest a reading line (42% down) becomes active, but only once scrolling
  // settles (or the same row has led for 220 ms), and a new row must be clearly closer (hysteresis)
  if (svcs.length && window.matchMedia('(hover: none)').matches) {
    var svcList = $('.svc-list'), lead = -1, leadSince = 0, svcSettleT = 0, svcTick = false;
    var pickSvc = function () {
      var line = innerHeight * 0.42, best = -1, bestD = Infinity, curD = Infinity;
      var lr = svcList.getBoundingClientRect();
      if (lr.bottom < 0 || lr.top > innerHeight) return -1;
      svcs.forEach(function (s, j) { var r = s.getBoundingClientRect(), d = Math.abs(r.top + r.height / 2 - line); if (d < bestD) { bestD = d; best = j; } if (j === svcOn) curD = d; });
      return (best !== svcOn && curD - bestD < 36) ? svcOn : best;
    };
    var svcFrame = function () {
      svcTick = false;
      var c = pickSvc(); if (c < 0) return;
      var now = performance.now();
      if (c !== lead) { lead = c; leadSince = now; }
      else if (c !== svcOn && now - leadSince > 220) setSvc(c);
      clearTimeout(svcSettleT);
      svcSettleT = setTimeout(function () { var k = pickSvc(); if (k >= 0) setSvc(k); }, 140);
    };
    window.addEventListener('scroll', function () { if (!svcTick) { svcTick = true; requestAnimationFrame(svcFrame); } }, { passive: true });
  }

  /* =================================================================
     PLANTS. General horticulture for low-water yards in the inland valleys
     (Sunset zone 19 / USDA 9b), labelled on the page as guidance, not a planting plan.
     wl: 1 very low, 2 low. sz: s under 2 ft, m 2-5 ft, l over 5 ft. fl: grown for flowers.
     w: spread in feet (drawn to the plan's scale). row: where it usually sits in a bed.
     ================================================================= */
  var U = 'https://images.unsplash.com/photo-', Q = '?auto=format&fit=crop&w=420&h=336&q=66', L = 'images/plants/';
  var plants = [
    { id: 'agave', name: 'Foxtail agave', bot: 'Agave attenuata', type: 'Succulent', img: L + 'agave.webp', water: 'Low', size: '3–4 ft across', w: 3.5, wl: 2, sz: 'm', fl: 0, row: 'mid', sym: 'agave', wash: '#a9c2a3', frost: true, spines: false },
    { id: 'deergrass', name: 'Deer grass', bot: 'Muhlenbergia rigens', type: 'Grass', img: L + 'deer-grass.webp', size: '3–4 ft', w: 4, wl: 2, sz: 'm', fl: 0, row: 'back', sym: 'grass', wash: '#d3cc96' },
    { id: 'autumnsage', name: 'Autumn sage', bot: 'Salvia greggii', type: 'Shrub', img: L + 'autumn-sage.webp', size: '2–3 ft', w: 2.5, wl: 2, sz: 'm', fl: 1, row: 'front', sym: 'shrub', wash: '#a9bf98', dot: '#c8283c' },
    { id: 'barrel', name: 'Golden barrel', bot: 'Echinocactus grusonii', type: 'Cactus', img: L + 'barrel.webp', size: '2–3 ft, slowly', w: 2.5, wl: 1, sz: 'm', fl: 0, row: 'front', sym: 'barrel', wash: '#dcc77e', spines: true },
    { id: 'spoon', name: 'Desert spoon', bot: 'Dasylirion wheeleri', type: 'Succulent', img: L + 'desert-spoon.webp', size: '4–5 ft across', w: 4.5, wl: 1, sz: 'm', fl: 0, row: 'back', sym: 'spoon', wash: '#b9cbc6', spines: true },
    { id: 'lavender', name: 'Lavender', bot: 'Lavandula', type: 'Shrub', img: L + 'lavender.webp', size: '2–3 ft', w: 2.5, wl: 2, sz: 'm', fl: 1, row: 'mid', sym: 'shrub', wash: '#bdb8d4', dot: '#7b64b0' },
    { id: 'bougainvillea', name: 'Bougainvillea', bot: 'Bougainvillea spp.', type: 'Vine', img: L + 'bougainvillea.webp', size: '10 ft or more', w: 10, wl: 2, sz: 'l', fl: 1, row: 'wall', sym: 'vine', wash: '#a3bb90', dot: '#c2336f', frost: true, spines: true },
    { id: 'penstemon', name: 'Parry’s penstemon', bot: 'Penstemon parryi', type: 'Perennial', img: L + 'parrys-penstemon.webp', size: 'Spikes 2–4 ft', w: 2, wl: 2, sz: 'm', fl: 1, row: 'front', sym: 'flower', wash: '#b7c79f', dot: '#d64f86' },
    { id: 'chalksticks', name: 'Blue chalksticks', bot: 'Curio repens', type: 'Groundcover', img: L + 'blue-chalksticks.webp', size: '1 ft, spreads 2–3 ft', w: 2.5, wl: 2, sz: 's', fl: 0, row: 'front', sym: 'ground', wash: '#9fc4ca', frost: true },
    { id: 'ocotillo', name: 'Ocotillo', bot: 'Fouquieria splendens', type: 'Cactus', img: L + 'ocotillo.webp', size: '8–15 ft tall', w: 6, wl: 1, sz: 'l', fl: 1, row: 'back', sym: 'ocotillo', wash: '#c9d0a8', dot: '#d9502a', spines: true, flag: 'Ocotillo can look bare for months after planting. That is normal.' },
    { id: 'aloe', name: 'Aloe', bot: 'Aloe, many kinds', type: 'Succulent', img: L + 'aloe.webp', size: '1–3 ft, by kind', w: 2, wl: 2, sz: 'm', fl: 1, row: 'front', sym: 'aloe', wash: '#b4c69c', dot: '#e07a3a' },
    { id: 'marigold', name: 'Desert marigold', bot: 'Baileya multiradiata', type: 'Perennial', img: L + 'desert-marigold.webp', size: 'About 1 ft', w: 1.5, wl: 1, sz: 's', fl: 1, row: 'front', sym: 'flower', wash: '#c8d0a2', dot: '#e6b61e' },
    { id: 'rosemary', name: 'Rosemary', bot: 'Salvia rosmarinus', type: 'Shrub', img: L + 'rosemary.webp', size: '2–4 ft, by kind', w: 3, wl: 2, sz: 'm', fl: 1, row: 'mid', sym: 'shrub', wash: '#a8b9a0', dot: '#8fa3d9' },
    { id: 'opuntia', name: 'Prickly pear', bot: 'Opuntia', type: 'Cactus', img: L + 'opuntia.webp', size: '3–6 ft, by kind', w: 4.5, wl: 1, sz: 'm', fl: 0, row: 'back', sym: 'pads', wash: '#aabd8c', spines: true },
    { id: 'lantana', name: 'Trailing lantana', bot: 'Lantana montevidensis', type: 'Groundcover', img: L + 'trailing-lantana.webp', size: '1–2 ft, spreads 3–6 ft', w: 3, wl: 2, sz: 's', fl: 1, row: 'front', sym: 'ground', wash: '#a9c093', dot: '#9a73c9', frost: true, flag: 'Lantana leaves and unripe berries are toxic if eaten: think about dogs that chew plants.' },
    { id: 'toyon', name: 'Toyon', bot: 'Heteromeles arbutifolia', type: 'Shrub', img: 'images/plants/toyon.webp', size: '6–10 ft, by pruning', w: 8, wl: 1, sz: 'l', fl: 1, row: 'back', sym: 'shrub', wash: '#a3b78f', dot: '#c42b2b' },
    { id: 'clevelandsage', name: 'Cleveland sage', bot: 'Salvia clevelandii', type: 'Shrub', img: 'images/plants/clevelandsage.webp', size: '3–5 ft', w: 4.5, wl: 1, sz: 'm', fl: 1, row: 'mid', sym: 'shrub', wash: '#b9c3b0', dot: '#6f63c4' },
    { id: 'buckwheat', name: 'California buckwheat', bot: 'Eriogonum fasciculatum', type: 'Shrub', img: 'images/plants/buckwheat.webp', size: '2–3 ft, spreads 3–4 ft', w: 3, wl: 1, sz: 'm', fl: 1, row: 'mid', sym: 'shrub', wash: '#b3bd98', dot: '#efe2d8' },
    { id: 'redyucca', name: 'Red yucca', bot: 'Hesperaloe parviflora', type: 'Succulent', img: 'images/plants/redyucca.webp', size: '2–3 ft, spikes to 5 ft', w: 3, wl: 1, sz: 'm', fl: 1, row: 'front', sym: 'yucca', wash: '#b4bf9c', dot: '#d2453a' },
    { id: 'ranger', name: 'Texas ranger', bot: 'Leucophyllum frutescens', type: 'Shrub', img: L + 'texas-ranger.webp', size: '5–8 ft', w: 6, wl: 1, sz: 'l', fl: 1, row: 'back', sym: 'shrub', wash: '#c9cfc4', dot: '#b06bb5' }
  ];
  var byId = {}; plants.forEach(function (p, i) { p.no = i + 1; byId[p.id] = p; });
  var tagged = [];
  var list = $('#tag-list'), svg = $('#sketch-svg');
  if (!list || !svg) return init2();

  /* ---------- drawing primitives (seeded so a plant always draws the same way) ---------- */
  var NS = 'http://www.w3.org/2000/svg';
  var INK = '#26322a';
  function rnd(n) { var s = Math.sin(n * 12.9898 + 78.233) * 43758.5453; return s - Math.floor(s); }
  function f(v) { return Math.round(v * 10) / 10; }
  function P(x, y) { return f(x) + ' ' + f(y); }
  function smooth(pts) { // closed Catmull-Rom spline through points
    var n = pts.length, d = 'M' + P(pts[0][0], pts[0][1]);
    for (var i = 0; i < n; i++) {
      var p0 = pts[(i - 1 + n) % n], p1 = pts[i], p2 = pts[(i + 1) % n], p3 = pts[(i + 2) % n];
      d += 'C' + P(p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6) + ' ' + P(p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6) + ' ' + P(p2[0], p2[1]);
    }
    return d + 'Z';
  }
  function blob(x, y, r, n, seed, sx, sy, j) {
    var pts = [];
    for (var i = 0; i < n; i++) { var a = i / n * Math.PI * 2, rr = r * (1 - (j || 0.12) + rnd(seed + i) * (j || 0.12) * 2); pts.push([x + Math.cos(a) * rr * (sx || 1), y + Math.sin(a) * rr * (sy || 1)]); }
    return smooth(pts);
  }
  function scallop(x, y, r, n, seed, sy) { // canopy outline: a ring of arcs, the standard shrub symbol
    var d = '', pts = [];
    for (var i = 0; i < n; i++) { var a = i / n * Math.PI * 2 + rnd(seed) * 0.5, rr = r * (0.9 + rnd(seed + i) * 0.1); pts.push([x + Math.cos(a) * rr, y + Math.sin(a) * rr * (sy || 1)]); }
    d = 'M' + P(pts[0][0], pts[0][1]);
    for (var k = 1; k <= n; k++) { var q = pts[k % n], pp = pts[k - 1], ch = Math.hypot(q[0] - pp[0], q[1] - pp[1]); d += 'A' + f(ch * 0.58) + ' ' + f(ch * 0.58) + ' 0 0 1 ' + P(q[0], q[1]); }
    return d + 'Z';
  }
  function leaf(x, y, a, r0, len, w) {
    var ca = Math.cos(a), sa = Math.sin(a), px = -sa, py = ca;
    var bx = x + ca * r0, by = y + sa * r0, tx = x + ca * len, ty = y + sa * len;
    var mx = x + ca * (r0 + (len - r0) * 0.42), my = y + sa * (r0 + (len - r0) * 0.42);
    return 'M' + P(bx + px * w * 0.18, by + py * w * 0.18) + 'Q' + P(mx + px * w, my + py * w) + ' ' + P(tx, ty) + 'Q' + P(mx - px * w, my - py * w) + ' ' + P(bx - px * w * 0.18, by - py * w * 0.18) + 'Z';
  }
  function path(d, fill, stroke, sw, extra) { return '<path d="' + d + '" fill="' + (fill || 'none') + '"' + (stroke ? ' stroke="' + stroke + '" stroke-width="' + sw + '"' : '') + (extra || '') + '/>'; }
  function circ(x, y, r, fill, extra) { return '<circle cx="' + f(x) + '" cy="' + f(y) + '" r="' + f(r) + '" fill="' + fill + '"' + (extra || '') + '/>'; }
  function line(x1, y1, x2, y2, stroke, sw, extra) { return '<path d="M' + P(x1, y1) + 'L' + P(x2, y2) + '" stroke="' + stroke + '" stroke-width="' + sw + '" stroke-linecap="round" fill="none"' + (extra || '') + '/>'; }
  // a cast shadow: the plant's silhouette, offset to the south-east (sun from the north-west), softened
  function shadow(d, r, k) { var o = r * (k || 0.2) + 1.6; return '<path d="' + d + '" transform="translate(' + f(o) + ' ' + f(o * 0.78) + ')" fill="#1d2a20" opacity=".2" filter="url(#soft)"/>'; }

  /* ---------- plan symbols by plant type ---------- */
  /* Tierra Verde planting plan, v2 (2026-12-12, site art agent). Drop-in for concepts/tierra-verde/script.js:
     replaces everything from this comment down to (not including) the "placing plants" comment, i.e. the old
     symbol(), miniSym(), BED/ROWS/BOULDERS, boulder() and baseSketch(). BED, ROWS, BOULDERS, the walk, sidewalk,
     wall and creek geometry are unchanged, so layout(), drawPlan(), the drip overlay, drag/drop and tag keys are
     untouched. Uses the existing helpers above: rnd, f, P, smooth, blob, scallop, path, circ, line, shadow, INK.
     Light from the upper left (NW) everywhere; cast shadows to the lower right. Every plant is drawn per species
     (by p.id) so each reads as that plant from above; positions, sizes (r) and seeds are the caller's. */
  var LX = -0.7071, LY = -0.7071;
  function tvHex(h) { return [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)]; }
  function tvMix(a, b, t) { var A = tvHex(a), B = tvHex(b); return '#' + A.map(function (v, i) { var c = Math.round(v + (B[i] - v) * t); return (c < 16 ? '0' : '') + c.toString(16); }).join(''); }
  function tvPoly(pts) { return 'M' + pts.map(function (q) { return P(q[0], q[1]); }).join('L') + 'Z'; }
  function tvRound(pts, k) { // rounded polygon: corner cuts at k of each edge
    var n = pts.length, d = '';
    for (var i = 0; i < n; i++) {
      var p0 = pts[(i - 1 + n) % n], p1 = pts[i], p2 = pts[(i + 1) % n];
      var a = [p1[0] + (p0[0] - p1[0]) * k, p1[1] + (p0[1] - p1[1]) * k], b = [p1[0] + (p2[0] - p1[0]) * k, p1[1] + (p2[1] - p1[1]) * k];
      d += (i ? 'L' : 'M') + P(a[0], a[1]) + 'Q' + P(p1[0], p1[1]) + ' ' + P(b[0], b[1]);
    }
    return d + 'Z';
  }
  function tvRing(x, y, r, n, seed, jit, sx, sy) { var pts = []; for (var i = 0; i < n; i++) { var a = i / n * Math.PI * 2 + rnd(seed) * 0.6, rr = r * (1 - jit + rnd(seed + i * 1.7) * jit * 2); pts.push([x + Math.cos(a) * rr * (sx || 1), y + Math.sin(a) * rr * (sy || 1)]); } return pts; }
  function tvXf(pts, x, y, s, dx, dy) { return pts.map(function (q) { return [x + dx + (q[0] - x) * s, y + dy + (q[1] - y) * s]; }); }
  // crescent shading without clip paths: shade = whole shape, body = 0.87 copy nudged NW, lit = 0.5 copy nudged further
  function tvMound(pts, x, y, r, c, scal) {
    var mk = scal ? function (q) { return scal(q); } : smooth;
    return path(mk(pts), c[0]) + path(mk(tvXf(pts, x, y, 0.86, LX * r * 0.1, LY * r * 0.1)), c[1]) + path(mk(tvXf(pts, x, y, 0.5, LX * r * 0.3, LY * r * 0.3)), c[2], null, 0, ' opacity=".9"');
  }
  function tvScal(pts) { // a ring of arcs (canopy edge) through pts
    var n = pts.length, d = 'M' + P(pts[0][0], pts[0][1]);
    for (var k = 1; k <= n; k++) { var q = pts[k % n], pp = pts[k - 1], ch = Math.hypot(q[0] - pp[0], q[1] - pp[1]); d += 'A' + f(ch * 0.58) + ' ' + f(ch * 0.58) + ' 0 0 1 ' + P(q[0], q[1]); }
    return d + 'Z';
  }
  function tvDots(list, col, w, extra) { if (!list.length) return ''; return '<path d="' + list.map(function (q) { return 'M' + P(q[0], q[1]) + 'h0'; }).join('') + '" stroke="' + col + '" stroke-width="' + w + '" stroke-linecap="round" fill="none"' + (extra || '') + '/>'; }
  function tvStrokes(d, col, w, extra) { return d ? '<path d="' + d + '" stroke="' + col + '" stroke-width="' + w + '" stroke-linecap="round" stroke-linejoin="round" fill="none"' + (extra || '') + '/>' : ''; }
  function tvLens(bx, by, a, len, w, at) { // pointed leaf from (bx,by) along angle a, widest at 'at'
    var ca = Math.cos(a), sa = Math.sin(a), nx = -sa, ny = ca, tx = bx + ca * len, ty = by + sa * len, mx = bx + ca * len * (at || 0.45), my = by + sa * len * (at || 0.45);
    return { d: 'M' + P(bx, by) + 'Q' + P(mx + nx * w, my + ny * w) + ' ' + P(tx, ty) + 'Q' + P(mx - nx * w, my - ny * w) + ' ' + P(bx, by) + 'Z',
      half: function (side) { return 'M' + P(bx, by) + 'Q' + P(mx + side * nx * w, my + side * ny * w) + ' ' + P(tx, ty) + 'Z'; },
      shadeSide: (nx * LX + ny * LY) < 0 ? 1 : -1, tip: [tx, ty] };
  }
  // a rosette of lance leaves in rings (agave, aloe): fill, shade half away from the light, midrib, ink edge
  function tvRosette(x, y, r, rings, c, seed) {
    var fills = '', shades = '', ribs = '', edges = '';
    rings.forEach(function (rg, j) {
      for (var i = 0; i < rg.n; i++) {
        var a = (i + (j % 2) * 0.5) / rg.n * Math.PI * 2 + rnd(seed + j) * 0.4 + (rnd(seed + i * 3 + j) - 0.5) * 0.12;
        var L = tvLens(x + Math.cos(a) * r * 0.04, y + Math.sin(a) * r * 0.04, a, r * rg.len * (0.92 + rnd(seed + i + j * 7) * 0.12), r * rg.w, rg.at);
        var tone = j === rings.length - 1 ? c[3] : c[1];
        fills += path(L.d, tone); shades += path(L.half(L.shadeSide), c[0], null, 0, ' opacity=".85"');
        ribs += 'M' + P(x + Math.cos(a) * r * rg.len * 0.12, y + Math.sin(a) * r * rg.len * 0.12) + 'L' + P(L.tip[0] - Math.cos(a) * r * 0.06, L.tip[1] - Math.sin(a) * r * 0.06);
        edges += L.d;
        // each ring is drawn over the last, so emit it as we go
      }
      fills += shades + tvStrokes(ribs, c[2], Math.max(0.35, r * 0.012), ' opacity=".7"') + '<g class="ol">' + path(edges, 'none', INK, Math.max(0.45, Math.min(0.75, r * 0.022)), ' stroke-linejoin="round"') + '</g>';
      shades = ''; ribs = ''; edges = '';
    });
    return fills;
  }
  function tvAround(seed, i, x, y, r, rmin, rmax, sx, sy) { var a = rnd(seed + i * 2.31) * Math.PI * 2, rr = r * (rmin + Math.sqrt(rnd(seed + i * 4.77)) * (rmax - rmin)); return [x + Math.cos(a) * rr * (sx || 1), y + Math.sin(a) * rr * (sy || 1), a, rr]; }

  function symbol(p, x, y, r, seed) {
    var s = '', i, a, q, pts, d = '', d2 = '', dots = [], dots2 = [], dots3 = [], small = r < 16, id = p.id;
    if (id === 'agave') {
      // Agave attenuata: broad, soft, spineless grey-green leaves in overlapping rings, pale new leaves at the heart
      s += shadow(blob(x, y, r * 0.95, 12, seed, 1, 1, 0.08), r, 0.22);
      s += tvRosette(x, y, r, [{ n: 10, len: 0.98, w: 0.27, at: 0.55 }, { n: 8, len: 0.74, w: 0.24, at: 0.55 }, { n: 6, len: 0.48, w: 0.2, at: 0.55 }], ['#748f80', '#a3bda0', '#c6d6bd', '#c3d6b6'], seed);
      s += circ(x, y, r * 0.11, '#d7e2c6', ' stroke="' + INK + '" stroke-width=".5"');
    } else if (id === 'aloe') {
      // aloe: narrower, greener, spotted leaves; flower stalks reach past the rosette with orange racemes at the tips
      s += shadow(blob(x, y, r * 0.9, 12, seed, 1, 1, 0.1), r, 0.2);
      for (i = 0; i < 2; i++) { a = -0.9 + i * 1.6 + rnd(seed + 9) * 0.6; d += 'M' + P(x, y) + 'L' + P(x + Math.cos(a) * r * 1.28, y + Math.sin(a) * r * 1.28);
        for (q = 0; q < 7; q++) { var t = 0.86 + q * 0.065; dots.push([x + Math.cos(a) * r * t, y + Math.sin(a) * r * t]); } }
      s += tvStrokes(d, '#6b5a35', Math.max(0.6, r * 0.04)) + tvDots(dots.map(function (v) { return [v[0] + 0.6, v[1] + 0.6]; }), '#1d2a20', r * 0.15, ' opacity=".2"');
      s += tvRosette(x, y, r, [{ n: 12, len: 0.95, w: 0.14, at: 0.3 }, { n: 8, len: 0.62, w: 0.13, at: 0.3 }], ['#5f7f62', '#8eac80', '#b9cda6', '#a9c293'], seed);
      if (!small) { for (i = 0; i < 18; i++) { q = tvAround(seed, i, x, y, r, 0.25, 0.8); dots2.push([q[0], q[1]]); } s += tvDots(dots2, '#e8efd9', 0.9, ' opacity=".8"'); }
      s += tvDots(dots, p.dot, Math.max(1.5, r * 0.13)) + tvDots(dots.map(function (v) { return [v[0] - 0.4, v[1] - 0.4]; }), '#f3b27a', Math.max(0.6, r * 0.05));
    } else if (id === 'barrel') {
      // golden barrel: a ribbed globe; golden spine clusters on every rib, woolly yellow crown
      var nr = small ? 16 : 22; pts = []; for (i = 0; i < nr; i++) { a = i / nr * Math.PI * 2; pts.push([x + Math.cos(a) * r, y + Math.sin(a) * r]); }
      s += shadow(tvScal(pts), r, 0.3) + tvMound(pts, x, y, r, ['#557040', '#7a9550', '#a2b96c'], tvScal);
      for (i = 0; i < nr; i++) { a = (i + 0.5) / nr * Math.PI * 2; d += 'M' + P(x + Math.cos(a) * r * 0.24, y + Math.sin(a) * r * 0.24) + 'L' + P(x + Math.cos(a) * r * 0.98, y + Math.sin(a) * r * 0.98);
        var rib = i / nr * Math.PI * 2;
        for (q = 0; q < (small ? 2 : 4); q++) { var rr2 = r * (0.36 + q * (small ? 0.34 : 0.17)), ax = x + Math.cos(rib) * rr2, ay = y + Math.sin(rib) * rr2;
          for (var k = 0; k < 3; k++) { var b = rib + (k - 1) * 0.9 + Math.PI * (k === 1 ? 0 : 0); d2 += 'M' + P(ax, ay) + 'l' + P(Math.cos(b) * r * 0.1, Math.sin(b) * r * 0.1); } dots.push([ax, ay]); } }
      s += tvStrokes(d, '#3d5230', Math.max(0.4, r * 0.025), ' opacity=".55"') + tvStrokes(d2, '#e8c65a', Math.max(0.4, r * 0.022)) + tvDots(dots, '#f3e3a3', Math.max(0.9, r * 0.05));
      s += '<g class="ol">' + path(tvScal(pts), 'none', INK, small ? 0.6 : 0.9) + '</g>';
      s += circ(x, y, r * 0.22, '#efe2a8') + tvDots([[x - r * 0.06, y - r * 0.06]], '#fbf4d2', r * 0.18);
    } else if (id === 'spoon') {
      // desert spoon: a dense starburst of narrow flat blue-grey leaves with frayed tips
      var nl = small ? 40 : Math.round(60 + r * 1.2);
      s += shadow(blob(x, y, r * 0.92, 14, seed, 1, 1, 0.06), r, 0.24) + path(blob(x, y, r * 0.55, 10, seed, 1, 1, 0.1), '#8fa5a2', null, 0, ' opacity=".6"');
      for (i = 0; i < nl; i++) { a = i / nl * Math.PI * 2 + (rnd(seed + i) - 0.5) * 0.08; var L2 = r * (0.7 + rnd(seed + i * 3) * 0.3), bend = (rnd(seed + i * 5) - 0.5) * 0.08;
        var seg = 'M' + P(x + Math.cos(a) * r * 0.06, y + Math.sin(a) * r * 0.06) + 'Q' + P(x + Math.cos(a + bend) * L2 * 0.6, y + Math.sin(a + bend) * L2 * 0.6) + ' ' + P(x + Math.cos(a) * L2, y + Math.sin(a) * L2);
        var lit = Math.cos(a) * LX + Math.sin(a) * LY; if (lit > 0.1) d2 += seg; else d += seg;
        if (!small && i % 3 === 0) dots.push([x + Math.cos(a) * L2, y + Math.sin(a) * L2]); }
      s += '<g class="ol">' + tvStrokes(d, '#5d7471', small ? 0.7 : 0.9) + '</g>' + tvStrokes(d2, '#a9bdb9', small ? 0.7 : 0.9) + tvDots(dots, '#e9e1c8', 0.9);
      s += circ(x, y, r * 0.07, '#4a5c57');
    } else if (id === 'ocotillo') {
      // ocotillo: long unbranched canes from one base, small leaves along them, red-orange plumes at the tips
      var nc = small ? 9 : 12, sh = '', lv = '';
      for (i = 0; i < nc; i++) { a = i / nc * Math.PI * 2 + (rnd(seed + i) - 0.5) * 0.4; var Lc = r * (0.62 + rnd(seed + i * 3) * 0.38), cb = (rnd(seed + i * 5) - 0.5) * 0.25;
        var ex = x + Math.cos(a) * Lc, ey = y + Math.sin(a) * Lc, cx2 = x + Math.cos(a + cb) * Lc * 0.55, cy2 = y + Math.sin(a + cb) * Lc * 0.55;
        d += 'M' + P(x + Math.cos(a) * 1.5, y + Math.sin(a) * 1.5) + 'Q' + P(cx2, cy2) + ' ' + P(ex, ey);
        sh += 'M' + P(x + 2.2, y + 1.8) + 'Q' + P(cx2 + Lc * 0.12, cy2 + Lc * 0.1) + ' ' + P(ex + Lc * 0.22, ey + Lc * 0.18);
        for (q = 1; q < (small ? 4 : 7); q++) { var tq = q / (small ? 4.5 : 7.5), lx = x + (ex - x) * tq, ly = y + (ey - y) * tq; lv += 'M' + P(lx, ly) + 'l' + P(Math.cos(a + 1.2) * 2.2, Math.sin(a + 1.2) * 2.2) + 'M' + P(lx, ly) + 'l' + P(Math.cos(a - 1.2) * 2.2, Math.sin(a - 1.2) * 2.2); }
        for (q = 0; q < 4; q++) dots.push([x + Math.cos(a) * (Lc + q * 1.6 - 2), y + Math.sin(a) * (Lc + q * 1.6 - 2)]); }
      s += tvStrokes(sh, '#1d2a20', 1.3, ' opacity=".16"') + tvStrokes(lv, '#7d9a4c', 0.7) + '<g class="ol">' + tvStrokes(d, '#4f5a33', small ? 1.1 : 1.5) + '</g>' + tvStrokes(d, '#a2ab78', 0.45, ' transform="translate(-.4 -.4)"');
      s += tvDots(dots, p.dot, small ? 1.8 : 2.4) + tvDots(dots.filter(function (v, j) { return j % 4 === 3; }), '#f2a35a', 1.2) + circ(x, y, 2, '#5b4a35');
    } else if (id === 'redyucca') {
      // red yucca: a fountain of narrow dark leathery leaves, with coral-red bells along long arching stalks
      var ny = small ? 18 : 30;
      s += shadow(blob(x, y, r * 0.85, 12, seed, 1, 1, 0.1), r, 0.2);
      for (i = 0; i < ny; i++) { a = i / ny * Math.PI * 2 + (rnd(seed + i) - 0.5) * 0.2; var Ly = r * (0.62 + rnd(seed + i * 5) * 0.33), by2 = (rnd(seed + i * 2) - 0.5) * 0.45;
        var sg = 'M' + P(x + Math.cos(a) * 1.5, y + Math.sin(a) * 1.5) + 'Q' + P(x + Math.cos(a + by2) * Ly * 0.6, y + Math.sin(a + by2) * Ly * 0.6) + ' ' + P(x + Math.cos(a + by2 * 0.5) * Ly, y + Math.sin(a + by2 * 0.5) * Ly);
        if (Math.cos(a) * LX + Math.sin(a) * LY > 0) d2 += sg; else d += sg; }
      s += '<g class="ol">' + tvStrokes(d, '#465a3e', small ? 1.1 : 1.5) + '</g>' + tvStrokes(d2, '#6f8660', small ? 1.1 : 1.5);
      var st = '';
      for (i = 0; i < 3; i++) { a = -0.5 + i * 2.1 + rnd(seed + 4) * 0.5; st += 'M' + P(x, y) + 'Q' + P(x + Math.cos(a + 0.2) * r * 0.7, y + Math.sin(a + 0.2) * r * 0.7) + ' ' + P(x + Math.cos(a) * r * 1.15, y + Math.sin(a) * r * 1.15);
        for (q = 0; q < (small ? 3 : 6); q++) { var tt = 0.5 + q * (small ? 0.2 : 0.11), side = q % 2 ? 1 : -1; dots.push([x + Math.cos(a) * r * tt - Math.sin(a) * side * 1.8, y + Math.sin(a) * r * tt + Math.cos(a) * side * 1.8]); } }
      s += tvStrokes(st, '#7c3f34', 0.7) + tvDots(dots, p.dot, small ? 1.7 : 2.2) + tvDots(dots, '#f08a6e', 0.8, ' transform="translate(-.4 -.4)"') + circ(x, y, 1.4, INK);
    } else if (id === 'deergrass') {
      // deer grass: a fine fountain tuft, darker on the shade side, with straw flower spikes reaching past it
      var ng = small ? 46 : 120;
      s += shadow(blob(x, y, r * 0.9, 16, seed, 1, 1, 0.06), r, 0.22) + path(blob(x, y, r * 0.55, 16, seed, 1, 1, 0.06), '#8f976c', null, 0, ' opacity=".45"');
      for (i = 0; i < ng; i++) { a = i / ng * Math.PI * 2 + rnd(seed + i) * 0.08; var Lg = r * (0.62 + rnd(seed + i * 7) * 0.3);
        var gs = 'M' + P(x + Math.cos(a) * 1.2, y + Math.sin(a) * 1.2) + 'Q' + P(x + Math.cos(a + 0.35) * Lg * 0.55, y + Math.sin(a + 0.35) * Lg * 0.55) + ' ' + P(x + Math.cos(a + 0.12) * Lg, y + Math.sin(a + 0.12) * Lg);
        if (Math.cos(a) * LX + Math.sin(a) * LY > -0.2) d2 += gs; else d += gs; }
      for (i = 0; i < (small ? 12 : 26); i++) { a = i / (small ? 12 : 26) * Math.PI * 2 + rnd(seed + 40 + i) * 0.2; var Ls = r * (1.0 + rnd(seed + 60 + i) * 0.2);
        dots.push('M' + P(x + Math.cos(a) * r * 0.3, y + Math.sin(a) * r * 0.3) + 'Q' + P(x + Math.cos(a + 0.1) * Ls * 0.7, y + Math.sin(a + 0.1) * Ls * 0.7) + ' ' + P(x + Math.cos(a + 0.05) * Ls, y + Math.sin(a + 0.05) * Ls)); }
      s += '<g class="ol">' + tvStrokes(d, '#6c7350', 0.6) + '</g>' + tvStrokes(d2, '#b5ba8e', 0.6) + tvStrokes(dots.join(''), '#dccf98', small ? 0.6 : 0.75);
    } else if (id === 'opuntia') {
      // prickly pear: flat pads standing on edge, seen from above as tilted ovals; areoles in diagonal rows
      var pl = [[0, 0, 0.34, 0.2, 0.4]], sh2 = '', edgeD = '';
      for (i = 0; i < 6; i++) { a = i / 6 * Math.PI * 2 + rnd(seed); pl.push([Math.cos(a) * r * 0.56, Math.sin(a) * r * 0.56, 0.3 + rnd(seed + i) * 0.08, 0.15 + rnd(seed + i * 2) * 0.06, a]); }
      pl.sort(function (u, v) { return (u[1] - v[1]); });
      var padsS = '';
      pl.forEach(function (pd, j) {
        var px = x + pd[0], py = y + pd[1], rx = r * pd[2], ry = r * pd[3], ca = Math.cos(pd[4]), sa = Math.sin(pd[4]), pp = [];
        for (var u = 0; u < 12; u++) { var t2 = u / 12 * Math.PI * 2, w2 = 1 + 0.12 * Math.cos(t2); pp.push([px + (Math.cos(t2) * rx * w2) * ca - (Math.sin(t2) * ry) * sa, py + (Math.cos(t2) * rx * w2) * sa + (Math.sin(t2) * ry) * ca]); }
        var dd = smooth(pp); sh2 += dd;
        padsS += path(dd, '#7f9a5c') + path(smooth(tvXf(pp, px, py, 0.84, LX * ry * 0.25, LY * ry * 0.25)), '#a9bd8c') + path(smooth(tvXf(pp, px, py, 0.45, LX * ry * 0.55, LY * ry * 0.4)), '#c6d4a6', null, 0, ' opacity=".8"');
        padsS += '<g class="ol">' + path(dd, 'none', INK, small ? 0.55 : 0.8) + '</g>';
        var ar = [];
        for (var m = -2; m <= 2; m++) for (var n2 = -1; n2 <= 1; n2++) { if (Math.abs(m) === 2 && n2 !== 0) continue; var ox = m * rx * 0.36 + n2 * rx * 0.18, oy = n2 * ry * 0.5; ar.push([px + ox * ca - oy * sa, py + ox * sa + oy * ca]); }
        padsS += tvDots(ar, '#f1ead0', small ? 0.9 : 1.2) + tvDots(ar, '#6a6a34', small ? 0.35 : 0.5);
      });
      s += '<path d="' + sh2 + '" transform="translate(' + f(r * 0.22) + ' ' + f(r * 0.17) + ')" fill="#1d2a20" opacity=".18" filter="url(#soft)"/>' + padsS;
    } else if (id === 'chalksticks') {
      // blue chalksticks: a low mat of finger-like blue leaves, seen end-on as packed rounded tips
      pts = tvRing(x, y, r, 12, seed, 0.14, 1.3, 0.8);
      s += shadow(smooth(pts), r, 0.08) + path(smooth(pts), '#6f989e');
      var nf = Math.round(r * (small ? 4 : 6.5));
      for (i = 0; i < nf; i++) { q = tvAround(seed, i, x, y, r, 0, 0.92, 1.3, 0.8); dots.push([q[0], q[1]]); dots2.push([q[0] - 0.5, q[1] - 0.5]); }
      s += tvDots(dots.map(function (v) { return [v[0] + 0.6, v[1] + 0.6]; }), '#4e7378', 3) + tvDots(dots, '#8fb8bd', 2.8) + tvDots(dots2, '#cde3e5', 1.2);
      s += '<g class="ol">' + path(smooth(pts), 'none', INK, 0.5, ' stroke-dasharray="2.5 1.8"') + '</g>';
    } else if (id === 'lantana') {
      // trailing lantana: a spreading mat of small dark leaves, dotted with round lavender flower heads
      pts = tvRing(x, y, r, 12, seed, 0.16, 1.3, 0.8);
      s += shadow(smooth(pts), r, 0.08) + path(smooth(pts), '#5b7646');
      for (i = 0; i < Math.round(r * 3); i++) { q = tvAround(seed, i, x, y, r, 0, 0.95, 1.3, 0.8); var la = rnd(seed + i * 9) * Math.PI;
        (Math.cos(la) > 0 ? function (v) { d += v; } : function (v) { d2 += v; })('M' + P(q[0], q[1]) + 'l' + P(Math.cos(la) * 2.4, Math.sin(la) * 2.4)); }
      s += tvStrokes(d, '#7d9a62', 1.4) + tvStrokes(d2, '#94af74', 1.4);
      for (i = 0; i < Math.round(r * (small ? 0.6 : 0.8)); i++) { q = tvAround(seed + 50, i, x, y, r, 0, 0.85, 1.3, 0.8);
        for (var fl = 0; fl < 6; fl++) { a = fl / 6 * Math.PI * 2; dots.push([q[0] + Math.cos(a) * 1.7, q[1] + Math.sin(a) * 1.7]); } dots2.push([q[0], q[1]]); }
      s += tvDots(dots, p.dot, 1.7) + tvDots(dots2, '#f3e9b0', 1.1);
      s += '<g class="ol">' + path(smooth(pts), 'none', INK, 0.5, ' stroke-dasharray="2.5 1.8"') + '</g>';
    } else if (id === 'marigold') {
      // desert marigold: a small woolly grey mound; bright yellow daisies held out on stalks
      pts = tvRing(x, y, r * 0.72, 9, seed, 0.12);
      s += shadow(smooth(pts), r, 0.16) + tvMound(pts, x, y, r * 0.72, ['#a6ad93', '#c5cbb2', '#dfe2d0']);
      var nd = Math.max(5, Math.round(r * 0.55));
      for (i = 0; i < nd; i++) { a = i / nd * Math.PI * 2 + rnd(seed + i) * 0.5; var rd = r * (0.55 + rnd(seed + i * 3) * 0.45);
        d += 'M' + P(x, y) + 'L' + P(x + Math.cos(a) * rd, y + Math.sin(a) * rd); dots.push([x + Math.cos(a) * rd, y + Math.sin(a) * rd]); }
      var ds = Math.max(3.2, Math.min(5.6, r * 0.3));
      s += tvStrokes(d, '#8f9578', 0.45) + '<g class="ol">' + tvDots(dots, INK, ds + 0.9) + '</g>' + tvDots(dots, '#e6b61e', ds) + tvDots(dots.map(function (v) { return [v[0] - ds * 0.12, v[1] - ds * 0.12]; }), '#f6d75a', ds * 0.55) + tvDots(dots, '#b9821a', ds * 0.32);
    } else if (id === 'penstemon') {
      // Parry's penstemon: a small grey-green basal rosette, flower stalks fanning out with pink tubular flowers
      var nst = small ? 4 : 5, fls = '';
      for (i = 0; i < nst; i++) { a = i / nst * Math.PI * 2 + rnd(seed) * 1.2; var Lp = r * (0.85 + rnd(seed + i) * 0.2);
        d += 'M' + P(x, y) + 'L' + P(x + Math.cos(a) * Lp, y + Math.sin(a) * Lp);
        for (q = 0; q < (small ? 3 : 4); q++) { var tp = 0.45 + q * (small ? 0.2 : 0.15), cx3 = x + Math.cos(a) * Lp * tp, cy3 = y + Math.sin(a) * Lp * tp;
          for (var sd = -1; sd <= 1; sd += 2) { var fa = a + sd * 1.2, fr = Math.max(1.8, Math.min(3, r * 0.12)); dots.push([cx3 + Math.cos(fa) * fr, cy3 + Math.sin(fa) * fr]); } } }
      var bl = ''; for (i = 0; i < 7; i++) { a = i / 7 * Math.PI * 2 + rnd(seed + 2); bl += tvLens(x, y, a, r * 0.38, r * 0.1, 0.45).d; }
      s += shadow(blob(x, y, r * 0.45, 8, seed, 1, 1, 0.1), r, 0.14) + path(bl, '#a3b38e', '#6e7d5c', 0.4) + tvStrokes(d, '#6e7a52', 0.7);
      var fw = Math.max(2.6, Math.min(4.2, r * 0.2));
      s += '<g class="ol">' + tvDots(dots, '#8c2a52', fw + 0.7) + '</g>' + tvDots(dots, p.dot, fw) + tvDots(dots.map(function (v) { return [v[0] - fw * 0.15, v[1] - fw * 0.15]; }), '#f29cc0', fw * 0.45) + tvDots(dots, '#6d1d3e', fw * 0.25);
    } else if (id === 'bougainvillea') {
      // bougainvillea from above: a sprawling, irregular vine-shrub mass trained along the wall, mounded, and mostly
      // colour: big clusters of papery magenta bracts over much of the top, leaves showing between and at the edges
      var by = 0.46, ring = [];
      for (i = 0; i < 22; i++) { a = i / 22 * Math.PI * 2; var rb = r * (0.72 + rnd(seed + i * 1.9) * 0.34 + (i % 3 === 0 ? 0.08 : 0)); ring.push([x + Math.cos(a) * rb, y + Math.sin(a) * rb * by]); }
      s += shadow(tvScal(ring), r, 0.05) + tvMound(ring, x, y, r * by * 1.6, ['#4f6c3f', '#6f8e55', '#97b673'], tvScal);
      for (i = 0; i < Math.round(r * 1.6); i++) { q = tvAround(seed, i, x, y, r, 0.1, 1.0, 1, by); var ba = rnd(seed + i * 9) * Math.PI * 2, Lb = tvLens(q[0], q[1], ba, 3, 1.3, 0.5); (Math.cos(ba) * LX + Math.sin(ba) * LY > 0 ? function (v) { d2 += v; } : function (v) { d += v; })(Lb.d); }
      s += path(d, '#5a7845') + path(d2, '#a5c27e');
      var cl = Math.round(r * (small ? 0.5 : 0.36)), bS = '', bM = '', bL = '', bH = [];
      for (i = 0; i < cl; i++) { q = tvAround(seed + 30, i, x, y, r * 0.95, 0, 0.92, 1, by); var cr = (small ? 2.8 : 5.5) + rnd(seed + i * 3) * (small ? 1.5 : 4), nb = small ? 5 : 9 + Math.floor(rnd(seed + i) * 6);
        for (var bb = 0; bb < nb; bb++) { var ra = rnd(seed + i * 7 + bb) * Math.PI * 2, rd2 = Math.sqrt(rnd(seed + i * 5 + bb * 3)) * cr, bx = q[0] + Math.cos(ra) * rd2, byy = q[1] + Math.sin(ra) * rd2 * 0.8;
          for (var tri = 0; tri < 3; tri++) { a = tri / 3 * Math.PI * 2 + ra; var L3 = tvLens(bx, byy, a, small ? 1.6 : 2.4, small ? 0.9 : 1.3, 0.55); bM += L3.d; bL += L3.half(-L3.shadeSide); }
          bS += 'M' + P(bx + 0.7, byy + 0.6) + 'h0'; bH.push([bx, byy]); } }
      s += tvDots(bH.map(function (v) { return [v[0] + 0.7, v[1] + 0.7]; }), '#4a1530', small ? 3 : 4.2, ' opacity=".35"') + path(bM, '#b0216a') + path(bL, '#e2549a') + tvDots(bH, '#f6e6a8', small ? 0.6 : 0.8);
      s += '<g class="ol">' + path(tvScal(ring), 'none', INK, small ? 0.6 : 0.9) + '</g>';
    } else {
      // the shrubs: one mound recipe, a different edge, leaf texture, colour and flower for each species
      var S = {
        autumnsage: { c: ['#5f8f45', '#84b45c', '#b9db8a'], lobes: 9, jit: 0.1, leaf: ['#6a9a4c', '#c3e096'], lw: 1.4, ll: 1.8 },
        lavender: { c: ['#959e88', '#b8bfa9', '#dfe3d2'], lobes: 0, jit: 0.05, leaf: ['#8d967e', '#d6dbc8'], lw: 0.6, ll: 2.6, core: 0.72 },
        rosemary: { c: ['#34512f', '#4f7445', '#86a872'], lobes: -1, jit: 0.13, leaf: ['#2b4527', '#a9c690'], lw: 0.7, ll: 3.2 },
        clevelandsage: { c: ['#86947f', '#a9b6a2', '#d6ddce'], lobes: 12, jit: 0.08, leaf: ['#93a18c', '#dfe5d8'], lw: 2.4, ll: 2.2 },
        buckwheat: { c: ['#73816a', '#94a189', '#c3cbb4'], lobes: -1, jit: 0.1, leaf: ['#66745d', '#b5bea6'], lw: 0.6, ll: 2 },
        toyon: { c: ['#2f5a33', '#4c7d45', '#8fc073'], lobes: 0, jit: 0.08, leaf: ['#3a6a3a', '#a6d088'], lw: 0, ll: 0 },
        ranger: { c: ['#a3ada6', '#c8cfc7', '#e6eae2'], lobes: 15, jit: 0.07, leaf: ['#aab3ab', '#ffffff'], lw: 1.4, ll: 1.4 }
      }[id] || { c: ['#5f8f45', '#84b45c', '#b9db8a'], lobes: 9, jit: 0.1, leaf: ['#6a9a4c', '#c3e096'], lw: 1.3, ll: 1.8 };
      var rr3 = r * (S.core || 1), nl2 = S.lobes > 0 ? S.lobes : S.lobes === -2 ? Math.max(14, Math.round(rr3 / 1.2)) : S.lobes < 0 ? Math.max(10, Math.round(rr3 / 2)) : Math.max(8, Math.round(rr3 / 3.2));
      pts = tvRing(x, y, rr3, nl2, seed, S.jit);
      var edge = S.lobes > 0 || id === 'toyon' ? tvScal : smooth;
      if (id === 'lavender') {
        // lavender: a tight grey mound, purple flower spikes on bare stems reaching out all round it
        var nsp = small ? 16 : Math.round(26 + r * 1.1), stems = '', heads = [], headL = [];
        for (i = 0; i < nsp; i++) { a = i / nsp * Math.PI * 2 + (rnd(seed + i) - 0.5) * 0.3; var Lh = r * (0.8 + rnd(seed + i * 3) * 0.2);
          stems += 'M' + P(x + Math.cos(a) * rr3 * 0.6, y + Math.sin(a) * rr3 * 0.6) + 'L' + P(x + Math.cos(a) * Lh, y + Math.sin(a) * Lh);
          var h0 = Lh - (small ? 2.6 : 4); heads.push('M' + P(x + Math.cos(a) * h0, y + Math.sin(a) * h0) + 'L' + P(x + Math.cos(a) * Lh, y + Math.sin(a) * Lh));
          headL.push('M' + P(x + Math.cos(a) * h0 - 0.4, y + Math.sin(a) * h0 - 0.4) + 'L' + P(x + Math.cos(a) * (Lh - 0.6) - 0.4, y + Math.sin(a) * (Lh - 0.6) - 0.4)); }
        s += shadow(blob(x, y, r * 0.9, 12, seed, 1, 1, 0.05), r, 0.2) + tvStrokes(stems, '#9aa08a', 0.45);
        s += tvMound(pts, x, y, rr3, S.c, edge) + tvStrokes(heads.join(''), '#5e4c94', small ? 2.5 : 2.4) + tvStrokes(heads.join(''), p.dot, small ? 1.9 : 1.8) + tvStrokes(headL.join(''), '#a898d6', 0.7);
      } else {
        s += shadow(edge(pts), r, 0.26) + tvMound(pts, x, y, rr3, S.c, edge);
      }
      // leaf texture: short marks (needles, small leaves) on the mound, darker on the SE, lighter on the NW
      var nt = Math.round(rr3 * (small ? 1.6 : (id === 'rosemary' || id === 'buckwheat' || id === 'lavender' ? 4.4 : 2.6)));
      if (S.ll) for (i = 0; i < nt; i++) { q = tvAround(seed + 70, i, x, y, rr3, 0.05, 0.9); var ta = q[2] + (rnd(seed + i * 13) - 0.5) * 1.2, mk = 'M' + P(q[0], q[1]) + 'l' + P(Math.cos(ta) * S.ll, Math.sin(ta) * S.ll);
        if ((q[0] - x) * LX + (q[1] - y) * LY > 0) d2 += mk; else d += mk; }
      if (id === 'toyon') { // leathery elliptic leaves
        for (i = 0; i < Math.round(rr3 * 1.6); i++) { q = tvAround(seed + 70, i, x, y, rr3, 0.05, 0.9); var Lt = tvLens(q[0], q[1], q[2] + (rnd(seed + i) - 0.5), small ? 3.4 : 4.6, small ? 1.3 : 1.7, 0.5);
          if ((q[0] - x) * LX + (q[1] - y) * LY > 0) d2 += Lt.d; else d += Lt.d; }
        s += path(d, S.leaf[0]) + path(d2, S.leaf[1]) + path(d2, 'none', '#eef7dc', 0.35, ' opacity=".7"');
      } else s += tvStrokes(d, S.leaf[0], S.lw) + tvStrokes(d2, S.leaf[1], S.lw);
      if (id === 'rosemary') { // needles bristling past the edge all round
        var fr = '', frL = ''; for (i = 0; i < Math.round(rr3 * 3); i++) { a = i / Math.round(rr3 * 3) * Math.PI * 2 + rnd(seed + i) * 0.1; var e0 = rr3 * (0.86 + rnd(seed + i * 3) * 0.12), e1 = e0 + 2 + rnd(seed + i * 5) * 2.4, ta2 = a + (rnd(seed + i * 7) - 0.5) * 0.5;
          var nd2 = 'M' + P(x + Math.cos(a) * e0, y + Math.sin(a) * e0) + 'L' + P(x + Math.cos(a) * e0 + Math.cos(ta2) * (e1 - e0), y + Math.sin(a) * e0 + Math.sin(ta2) * (e1 - e0)); if (Math.cos(a) * LX + Math.sin(a) * LY > 0) frL += nd2; else fr += nd2; }
        s += tvStrokes(fr, '#2b4527', 0.8) + tvStrokes(frL, '#6f9560', 0.8);
      }
      s += '<g class="ol">' + path(edge(pts), 'none', INK, small ? 0.7 : 1.05, ' stroke-linejoin="round"' + (id === 'rosemary' ? ' stroke-opacity=".5"' : '')) + '</g>';
      // flowers
      var nfl = Math.round(rr3 * (small ? 0.5 : 0.7)), fd = [], fd2 = [], fd3 = [];
      if (id === 'clevelandsage') { // whorled pom-pom heads in tiers
        for (i = 0; i < Math.round(rr3 * 0.32); i++) { q = tvAround(seed + 90, i, x, y, rr3, 0.15, 0.85); for (var w3 = 0; w3 < 7; w3++) { a = w3 / 7 * Math.PI * 2; fd.push([q[0] + Math.cos(a) * 2.3, q[1] + Math.sin(a) * 2.3]); } fd2.push([q[0], q[1]]); }
        s += tvDots(fd, '#4b3a8f', 2.3) + tvDots(fd, '#8b6fd6', 1.8) + tvDots(fd2, '#3a2c74', 1.8);
      } else if (id === 'buckwheat') { // flat-topped cream flower clusters, a few aging to rust
        for (i = 0; i < Math.round(rr3 * 1.0); i++) { q = tvAround(seed + 90, i, x, y, rr3, 0.1, 0.88); for (var w4 = 0; w4 < 6; w4++) (i % 3 === 2 ? fd3 : fd).push([q[0] + (rnd(seed + i * 5 + w4) - 0.5) * 3.2, q[1] + (rnd(seed + i * 7 + w4) - 0.5) * 3.2]); }
        s += tvDots(fd.concat(fd3), '#7d4436', 2.5, ' opacity=".55"') + tvDots(fd, '#d79a8a', 2) + tvDots(fd3, '#b15c3e', 2) + tvDots(fd, '#f2d3c6', 0.8);
      } else if (id === 'toyon') { // red berry clusters
        for (i = 0; i < Math.round(rr3 * 0.3); i++) { q = tvAround(seed + 90, i, x, y, rr3, 0.15, 0.85); for (var w5 = 0; w5 < 9; w5++) fd.push([q[0] + (rnd(seed + i * 5 + w5) - 0.5) * 5.5, q[1] + (rnd(seed + i * 7 + w5) - 0.5) * 5.5]); }
        s += tvDots(fd, '#5e1212', 2.8) + tvDots(fd, '#e0302c', 2.2) + tvDots(fd.map(function (v) { return [v[0] - 0.4, v[1] - 0.4]; }), '#ffb3a0', 0.7);
      } else if (id === 'autumnsage') { // short spikes of paired red flowers
        for (i = 0; i < nfl; i++) { q = tvAround(seed + 90, i, x, y, rr3, 0.2, 0.95); for (var w6 = 0; w6 < 3; w6++) fd.push([q[0] + Math.cos(q[2]) * w6 * 1.7, q[1] + Math.sin(q[2]) * w6 * 1.7]); }
        s += tvDots(fd, '#6e1220', 2.4) + tvDots(fd, '#e0283f', 1.9);
      } else if (id === 'rosemary' || id === 'ranger') { // small flowers along the branches / scattered over the silver mound
        for (i = 0; i < Math.round(rr3 * (id === 'ranger' ? 1.2 : 0.8)); i++) { q = tvAround(seed + 90, i, x, y, rr3, 0.1, 0.92); fd.push([q[0], q[1]]); }
        s += tvDots(fd, id === 'ranger' ? '#7a2a76' : '#4f6290', id === 'ranger' ? 2.5 : 1.9) + tvDots(fd, id === 'ranger' ? '#c94bb4' : '#a9bdf0', id === 'ranger' ? 2 : 1.4);
      }
      s += circ(x, y, Math.max(1, r * 0.04), INK, ' opacity=".6"');
    }
    return s;
  }
  function miniSym(p, size) {
    var r = 15;
    var ext = p.sym === 'vine' ? 'viewBox="-20 -20 40 40"' : 'viewBox="-20 -20 40 40"';
    return '<svg ' + ext + ' width="' + size + '" height="' + size + '" aria-hidden="true">' + symbol(p, 0, 0, p.sym === 'ground' ? 12 : r, p.no * 31) + '</svg>';
  }

  /* ---------- the base drawing: house, walk, sidewalk, DG bed, dry creek, boulders ---------- */
  var BED = { x0: 20, x1: 586 };
  var ROWS = { wall: 72, back: 140, mid: 214, front: 290 };
  var BOULDERS = [[60, 176, 24, 1], [44, 214, 11, 2], [500, 352, 19, 3], [530, 364, 10, 4], [706, 170, 22, 5], [728, 196, 10, 6], [698, 330, 15, 7]];
  /* Tierra Verde planting-plan boulder, plan view (2026-12-12, site art agent).
     Drop-in replacement for boulder(x, y, r, seed) in concepts/tierra-verde/script.js (inside the sketch IIFE).
     Uses the sketch's own helpers: rnd, f, P, smooth, path, INK, and the existing defs #soft and #rock.
     Same footprint as the old function (same x, y, r, seed), so plant layout and the BOULDERS clearances do not move.
     Replaces the radial "gem" facets with one rounded rock: a lit NW plane and a shaded SE plane split by one curved
     ridge that sits SE of centre (light from the upper left, like tv-path.svg), a lit cap, a core line on the ridge,
     a few speckles on the shade side, and the same soft cast shadow lower right. */
  function boulder(x, y, r, seed) {
    var n = 7, pts = [], i;
    for (i = 0; i < n; i++) {
      var a = i / n * Math.PI * 2 + (rnd(seed) - 0.5) * 0.5, rr = r * (0.8 + rnd(seed + i) * 0.28);
      pts.push([x + Math.cos(a) * rr * 1.1, y + Math.sin(a) * rr * 0.9]);
    }
    // rounded polygon (corner cuts at 32% of each edge): flat-ish sides like a split granite boulder, not an egg
    var d = '', m = function (a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; };
    for (i = 0; i < n; i++) {
      var p0 = pts[(i - 1 + n) % n], p1 = pts[i], p2 = pts[(i + 1) % n], s0 = m(p1, p0, 0.32), s1 = m(p1, p2, 0.32);
      d += (i ? 'L' : 'M') + P(s0[0], s0[1]) + 'Q' + P(p1[0], p1[1]) + ' ' + P(s1[0], s1[1]);
    }
    d += 'Z';
    var id = 'bk' + seed;
    // ridge: from the NE edge to the SW edge, bowed to the SE, passing SE of centre
    var ox = x - r * 0.06, oy = y - r * 0.04, k = r * 1.6, tw = (rnd(seed + 7) - 0.5) * 0.6;
    var ax = ox + Math.cos(-0.95 + tw) * k, ay = oy + Math.sin(-0.95 + tw) * k, bx = ox + Math.cos(2.2 + tw) * k, by = oy + Math.sin(2.2 + tw) * k;
    var cx = ox + r * 0.3, cy = oy + r * 0.24;
    var ridge = 'M' + P(ax, ay) + 'Q' + P(cx, cy) + ' ' + P(bx, by);
    var far = r * 3;
    var shadeD = ridge + 'L' + P(bx + far, by + far) + 'L' + P(ax + far, ay + far) + 'Z';
    // lit cap: a small rounded patch NW of centre
    var cap = [], cr = r * 0.48, cxp = x - r * 0.3, cyp = y - r * 0.26;
    for (i = 0; i < 7; i++) { var t = i / 7 * Math.PI * 2; cap.push([cxp + Math.cos(t) * cr * (0.8 + rnd(seed + 20 + i) * 0.3) * 1.15, cyp + Math.sin(t) * cr * (0.8 + rnd(seed + 30 + i) * 0.3) * 0.8]); }
    var specks = '';
    for (i = 0; i < Math.round(r * 0.7); i++) {
      var sa = -0.6 + rnd(seed + 40 + i) * 2.2, sr = r * (0.45 + rnd(seed + 60 + i) * 0.38);
      specks += 'M' + P(x + r * 0.12 + Math.cos(sa) * sr, y + r * 0.1 + Math.sin(sa) * sr * 0.85) + 'h0';
    }
    return '<path d="' + d + '" transform="translate(' + f(r * 0.34) + ' ' + f(r * 0.26) + ')" fill="#1d2a20" opacity=".26" filter="url(#soft)"/>' +
      '<clipPath id="' + id + '"><path d="' + d + '"/></clipPath>' +
      path(d, 'url(#rock)') +
      '<g clip-path="url(#' + id + ')">' +
        path(d, '#f2eee4', null, 0, ' opacity=".38"') +                         // lit NW plane (whole rock, shade laid over)
        path(shadeD, '#7d776a', null, 0, ' opacity=".42"') +                     // shaded SE plane
        path(shadeD, 'url(#hatch)', null, 0, '') +                 // hatched like the house poché, the drawing's own shade mark
        path(ridge, 'none', '#5d584d', f(Math.max(1, r * 0.1)), ' opacity=".35" stroke-linecap="round"') + // core on the ridge
        path('M' + cap.map(function (q) { return P(q[0], q[1]); }).join('L') + 'Z', '#fbf9f2', null, 0, ' opacity=".26" stroke-linejoin="round"') +                  // lit cap (soft, not a gloss spot)
        '<path d="' + specks + '" stroke="#4d493f" stroke-width="' + f(Math.max(0.9, r * 0.05)) + '" stroke-linecap="round" opacity=".45"/>' +
        path(d, 'none', '#fbf9f2', '1', ' opacity=".35" transform="translate(-.8 -.8)"') + // reflected light on the far SE rim reads as the edge lip
      '</g>' +
      path(ridge, 'none', INK, 0.6, ' opacity=".5" stroke-linecap="round" clip-path="url(#' + id + ')"') +
      path(d, 'none', INK, 1.3, ' stroke-linejoin="round"');
  }
  /* Legend swatch (22x14), same rock: replaces the 'Boulder' item in legend() */
  var BOULDER_SWATCH = '<clipPath id="tv-bsw"><path d="M3.2 10.6C2 8.4 3.4 5 6.2 3.6 9 2.2 13.6 2 16.6 3.4 19.6 4.8 20.6 8 19.4 10.2 18 12.2 14 12.6 10.6 12.6 7 12.6 4.4 12.6 3.2 10.6Z"/></clipPath>' +
    '<path d="M3.2 10.6C2 8.4 3.4 5 6.2 3.6 9 2.2 13.6 2 16.6 3.4 19.6 4.8 20.6 8 19.4 10.2 18 12.2 14 12.6 10.6 12.6 7 12.6 4.4 12.6 3.2 10.6Z" fill="#cbc4b4"/>' +
    '<path d="M15.4 2Q14.6 8.6 8.4 13.6L22 14 22 2Z" fill="#7d776a" opacity=".42" clip-path="url(#tv-bsw)"/>' +
    '<path d="M15.4 2Q14.6 8.6 8.4 13.6" fill="none" stroke="#26322a" stroke-width=".5" opacity=".5" clip-path="url(#tv-bsw)"/>' +
    '<path d="M6.4 6.6C6.6 5.2 8.6 4.4 10.2 4.8 11.4 5.2 11 6.8 9.4 7.2 7.8 7.6 6.2 7.6 6.4 6.6Z" fill="#fbf9f2" opacity=".6"/>' +
    '<path d="M3.2 10.6C2 8.4 3.4 5 6.2 3.6 9 2.2 13.6 2 16.6 3.4 19.6 4.8 20.6 8 19.4 10.2 18 12.2 14 12.6 10.6 12.6 7 12.6 4.4 12.6 3.2 10.6Z" fill="none" stroke="#26322a" stroke-width="1" stroke-linejoin="round"/>';
  // river cobble: a rounded stone with crescent shading (no clip), for the dry creek; returns parts by layer
  function tvCobble(x, y, rx, ry, rot, seed, col, L) {
    var pts = [], n = 7, ca = Math.cos(rot), sa = Math.sin(rot);
    for (var i = 0; i < n; i++) { var t = i / n * Math.PI * 2 + (rnd(seed + 40 + i) - 0.5) * 0.4, k = 0.8 + rnd(seed + i) * 0.3, u = Math.cos(t) * rx * k, v = Math.sin(t) * ry * k; pts.push([x + u * ca - v * sa, y + u * sa + v * ca]); }
    var m = Math.min(rx, ry);
    L.sh += smooth(pts.map(function (q) { return [q[0] + m * 0.45 + 0.4, q[1] + m * 0.36 + 0.3]; }));
    (L.base[col] = L.base[col] || []).push(smooth(pts));
    L.body.push(smooth(tvXf(pts, x, y, 0.82, LX * m * 0.18, LY * m * 0.18)));
    L.lit.push(smooth(tvXf(pts, x, y, 0.42, LX * m * 0.38, LY * m * 0.38)));
    L.ol += smooth(pts);
  }
  function baseSketch() {
    var s = '<defs>' +
      '<filter id="soft" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="1.6"/></filter>' +
      '<radialGradient id="vol" cx=".34" cy=".3" r=".75"><stop offset="0" stop-color="#fff" stop-opacity=".5"/><stop offset=".55" stop-color="#fff" stop-opacity=".06"/><stop offset="1" stop-color="#1d2a20" stop-opacity=".18"/></radialGradient>' +
      '<linearGradient id="rock" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ddd7c9"/><stop offset="1" stop-color="#a59f90"/></linearGradient>' +
      '<pattern id="hatch" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><path d="M0 0V7" stroke="#26322a" stroke-width=".45" opacity=".45"/></pattern>' +
      '<linearGradient id="tv-eave" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1d2a20" stop-opacity=".2"/><stop offset="1" stop-color="#1d2a20" stop-opacity="0"/></linearGradient>' +
      '<clipPath id="bedclip"><path d="M0 58H760V' + 400 + 'H0Z"/></clipPath>' +
      '<clipPath id="tv-creekclip"><path d="M0 58H606V404H0Z"/></clipPath>' +
      '</defs>';
    var i, x, y;
    // ground: decomposed granite. Pale base, broad tone drifts (lighter and darker), then fine grit, coarse grains,
    // pale quartz flecks and a scatter of small stones, all seeded and clipped to the bed, kept off the walk
    s += '<rect x="0" y="58" width="760" height="350" fill="#ebe0c8"/>';
    var motD = '', motL = '';
    for (i = 0; i < 60; i++) { var mb = blob(10 + rnd(i * 3.1) * 740, 66 + rnd(i * 5.3) * 330, 12 + rnd(i * 7.7) * 26, 9, i * 11, 1.4, 0.8, 0.22); if (i % 2) motD += mb; else motL += mb; }
    s += '<g clip-path="url(#bedclip)"><path d="' + motD + '" fill="#d9c7a0" opacity=".14"/><path d="' + motL + '" fill="#f6efdd" opacity=".22"/>';
    var gF = [], gM = [], gC = [], gQ = [], gR = [], peb = [];
    for (y = 60; y < 404; y += 4.6) for (x = 1; x < 760; x += 4.6) {
      var h = x * 7.13 + y * 3.71, jx = (rnd(h) - 0.5) * 4.6, jy = (rnd(h + 1) - 0.5) * 4.6, rr = rnd(h + 2), px = x + jx, py = y + jy;
      if (px > 603 && px < 657) continue;  // under the walk
      if (rr < 0.46) gF.push([px, py]); else if (rr < 0.68) gM.push([px, py]); else if (rr < 0.76) gC.push([px, py]); else if (rr < 0.83) gQ.push([px, py]); else if (rr < 0.86) gR.push([px, py]);
      else if (rr > 0.9975) peb.push([px, py, 1.4 + rnd(h + 5) * 1.6, rnd(h + 6) * 3]);
    }
    s += tvDots(gF, '#a48c63', 0.95, ' opacity=".62"') + tvDots(gM, '#8f764d', 1.35, ' opacity=".55"') + tvDots(gR, '#a6683f', 1.3, ' opacity=".45"') +
      tvDots(gC.map(function (q) { return [q[0] + 0.5, q[1] + 0.45]; }), '#5d4c33', 2.2, ' opacity=".25"') + tvDots(gC, '#8a7655', 2, ' opacity=".7"') + tvDots(gC.map(function (q) { return [q[0] - 0.35, q[1] - 0.35]; }), '#d8c8a4', 0.8) + tvDots(gQ, '#fffaf0', 1.5);
    // small stones on the DG: a lit top, a shadow to the lower right, a fine outline
    var pS = '', pB = '', pL = '';
    peb.forEach(function (q) { var e = 'M' + P(q[0] - q[2], q[1]) + 'a' + f(q[2]) + ' ' + f(q[2] * 0.72) + ' 0 1 0 ' + f(q[2] * 2) + ' 0a' + f(q[2]) + ' ' + f(q[2] * 0.72) + ' 0 1 0 ' + f(-q[2] * 2) + ' 0Z';
      pS += 'M' + P(q[0] - q[2] + 0.8, q[1] + 0.7) + 'a' + f(q[2]) + ' ' + f(q[2] * 0.72) + ' 0 1 0 ' + f(q[2] * 2) + ' 0a' + f(q[2]) + ' ' + f(q[2] * 0.72) + ' 0 1 0 ' + f(-q[2] * 2) + ' 0Z'; pB += e;
      pL += 'M' + P(q[0] - q[2] * 0.75, q[1] - q[2] * 0.2) + 'a' + f(q[2] * 0.55) + ' ' + f(q[2] * 0.38) + ' 0 1 0 ' + f(q[2] * 1.1) + ' 0a' + f(q[2] * 0.55) + ' ' + f(q[2] * 0.38) + ' 0 1 0 ' + f(-q[2] * 1.1) + ' 0Z'; });
    s += path(pS, '#1d2a20', null, 0, ' opacity=".22"') + path(pB, '#b8ad97', INK, 0.4, ' stroke-opacity=".55"') + path(pL, '#efe9dc', null, 0, ' opacity=".8"') + '</g>';
    // dry creek: a meandering wash of varying width; sand bottom; edge stones set in irregular groups, medium cobble
    // drifting along the flow line, pebbles spilling out, and gaps where only the sand shows
    var cY = function (xx) { return 366 + Math.sin(xx * 0.0105 + 0.6) * 8 + Math.sin(xx * 0.029 + 2) * 3.5; };
    var cW = function (xx) { return 15 + Math.sin(xx * 0.017 + 1.3) * 5 + Math.sin(xx * 0.047) * 2.5; };
    var cA = function (xx) { return Math.atan2(cY(xx + 2) - cY(xx - 2), 4); };
    var top = [], bot = [];
    for (x = -10; x <= 612; x += 12) { top.push([x, cY(x) - cW(x) - rnd(x * 1.3) * 2.5]); bot.push([x, cY(x) + cW(x) * 0.92 + rnd(x * 2.1) * 2.5]); }
    var creekD = smooth(top.concat(bot.reverse()));
    s += '<g clip-path="url(#tv-creekclip)">' + path(creekD, '#dcd4c2') + path(creekD, 'none', '#a8987a', 1.6, ' opacity=".45"');
    var sand = [], sand2 = [];
    for (i = 0; i < 1300; i++) { var sx = rnd(i * 1.37) * 600, so = (rnd(i * 2.9) - 0.5) * 2; (i % 3 ? sand : sand2).push([sx, cY(sx) + so * cW(sx) * 0.95]); }
    // a few faint flow lines in the sand
    var fl = ''; for (i = 0; i < 9; i++) { var fx0 = rnd(i * 4.4) * 560, fo = (rnd(i * 6.1) - 0.5) * 1.2; fl += 'M' + P(fx0, cY(fx0) + fo * cW(fx0)); for (x = fx0 + 6; x < fx0 + 40; x += 6) fl += 'L' + P(x, cY(x) + fo * cW(x)); }
    s += tvStrokes(fl, '#c7b48d', 0.6, ' opacity=".6"') + tvDots(sand, '#a8966f', 0.7, ' opacity=".65"') + tvDots(sand2, '#fbf5e6', 0.9, ' opacity=".9"') + '</g>';
    var L = { sh: '', base: {}, body: [], lit: [], ol: '' }, COLS = ['#c9c2b2', '#b7b0a0', '#d6d0c2', '#a9a292', '#c4b79d', '#b3aa9a'];
    var placed = [];
    var free = function (px, py, rad) {
      if (BOULDERS.some(function (b) { return Math.hypot(px - b[0], (py - b[1]) * 1.2) < b[2] + rad; })) return false;  // hidden under the boulders
      return !placed.some(function (q) { return Math.hypot(px - q[0], py - q[1]) < (rad + q[2]) * 0.86; });
    };
    var put = function (px, py, rx, ry, rot, sd, col) { if (!free(px, py, Math.max(rx, ry))) return; placed.push([px, py, Math.max(rx, ry)]); tvCobble(px, py, rx, ry, rot, sd, col, L); };
    var gap = function (xx) { return Math.sin(xx * 0.043 + 1.1) + Math.sin(xx * 0.11) * 0.6 > 1.05; };  // stretches where the sand shows
    // edge stones: irregular groups of 2-5 big stones along each bank, with runs of bare bank between
    var gi = 0;
    for (var side = -1; side <= 1; side += 2) for (x = 2 + rnd(side) * 12; x < 604; gi++) {
      var n = 2 + Math.floor(rnd(gi * 3.7 + side) * 4);
      for (var k = 0; k < n; k++) { var gx = x + k * (11 + rnd(gi * 5 + k) * 5) + (rnd(gi + k * 2.3) - 0.5) * 4, bank = side < 0 ? -cW(gx) : cW(gx) * 0.92;
        var rx2 = 6.5 + rnd(gi * 1.9 + k) * 4.8, gy = cY(gx) + bank + (rnd(gi * 7 + k) - 0.5) * 5;
        put(gx, gy, rx2, rx2 * (0.62 + rnd(gi + k * 7) * 0.24), cA(gx) + (rnd(gi * 2.2 + k) - 0.5) * 1.4, Math.round(gx * 13 + side * 7), COLS[Math.floor(rnd(gi * 5 + k) * 6)]);
        if (rnd(gi * 9 + k) > 0.55) for (var pp = 0; pp < 3; pp++) { var pa = rnd(gi * 11 + k * 3 + pp) * 6.28, pd = rx2 + 2.5 + rnd(gi + pp) * 5; put(gx + Math.cos(pa) * pd, gy + Math.sin(pa) * pd * 0.8, 1.3 + rnd(pp + gi) * 1, 1 + rnd(pp * 2 + gi) * 0.7, pa, 900 + gi * 7 + pp, COLS[(pp + gi) % 6]); }
      }
      x += n * 13 + 6 + rnd(gi * 4.1 + side) * 30;
    }
    // medium cobble drifting along the flow line, in loose drifts, elongated with the flow
    for (i = 0; i < 520; i++) {
      var x0 = rnd(i * 3.3 + 0.5) * 600; if (gap(x0) && rnd(i * 8.8) > 0.12) continue; if (rnd(i * 9.9 + Math.floor(x0 / 30)) < 0.15) continue;
      var off = (rnd(i * 5.1) + rnd(i * 6.7) - 1) * 0.95, y0 = cY(x0) + off * cW(x0), sz = 2.8 + rnd(i * 7.7 + 1) * 2.6 + rnd(i * 7.7) * 1.2;
      put(x0, y0, sz, sz * (0.6 + rnd(i) * 0.22), cA(x0) + (rnd(i * 2.2) - 0.5) * 0.7, 500 + i * 17, COLS[i % 6]);
    }
    // pebbles: fill some gaps and spill a little past the banks onto the DG
    for (i = 0; i < 220; i++) { var x1 = rnd(i * 2.7 + 9) * 600, o1 = (rnd(i * 4.3) - 0.5) * 2.6, s1 = 1 + rnd(i * 3.9) * 1.3; put(x1, cY(x1) + o1 * cW(x1), s1, s1 * 0.75, rnd(i) * 3, 2000 + i * 5, COLS[(i * 7) % 6]); }
    var cob = '<path d="' + L.sh + '" fill="#1d2a20" opacity=".22"/>';
    Object.keys(L.base).forEach(function (k) { cob += path(L.base[k].join(''), tvMix(k, '#4a4538', 0.3)); });
    cob += path(L.body.join(''), '#e3ddcf', null, 0, ' opacity=".55"') + path(L.lit.join(''), '#faf7ef', null, 0, ' opacity=".7"');
    cob += path(L.ol, 'none', INK, 0.5, ' stroke-opacity=".62"');
    s += '<g clip-path="url(#tv-creekclip)">' + cob + '</g>';
    // steel edging along the front of the bed (a thin double line)
    s += '<path d="M0 404H606M654 404H760" stroke="' + INK + '" stroke-width="1.3"/><path d="M0 407H606M654 407H760" stroke="#9a4b2a" stroke-width="1.1"/>';
    // sidewalk: broom-finished concrete, score joints every 5 ft (60), an expansion joint at 30 ft, the curb along the street
    s += '<rect x="0" y="410" width="760" height="50" fill="#e4e1d8"/>';
    var broom = ''; for (y = 413; y < 459; y += 2.2) broom += 'M0 ' + f(y + (rnd(y) - 0.5) * 0.6) + 'H760';
    s += path(broom, 'none', '#cfcabd', 0.35, ' opacity=".55"');
    var cs = []; for (i = 0; i < 260; i++) cs.push([rnd(i * 4.1) * 760, 412 + rnd(i * 6.3) * 46]);
    s += tvDots(cs, '#b9b3a4', 0.8, ' opacity=".6"');
    var sj = ''; for (x = 60; x < 760; x += 60) if (x !== 360) sj += 'M' + x + ' 410V460';
    s += path(sj, 'none', INK, 0.6, ' opacity=".55"') + path(sj, 'none', '#f7f5ec', 0.5, ' opacity=".7" transform="translate(-.8 0)"');
    s += '<rect x="358.8" y="410" width="2.4" height="50" fill="#8a8274" stroke="' + INK + '" stroke-width=".45"/>';
    s += '<rect x="0" y="460" width="760" height="6.5" fill="#ece9e0"/><path d="M0 460H760" stroke="' + INK + '" stroke-width=".8"/>';
    s += '<rect x="0" y="466.5" width="760" height="3.5" fill="#a9a597"/><path d="M0 466.5H760" stroke="' + INK + '" stroke-width="1.1"/><path d="M0 467.6H760" stroke="#1d2a20" stroke-width="1" opacity=".25"/>';
    var cj = ''; for (x = 60; x < 760; x += 60) cj += 'M' + x + ' 460V466.5'; s += path(cj, 'none', INK, 0.45, ' opacity=".5"');
    s += '<path d="M0 410H760" stroke="' + INK + '" stroke-width="1.3"/>';
    // front walk: 4x8 in concrete pavers. Soldier course down both edges and across the foot (the sidewalk is the
    // restraint there), running-bond field laid across the walk, edge restraint shown as the heavy outer line
    s += '<rect x="606" y="72" width="48" height="338" fill="#ddd2bb"/>';
    var tone = []; for (i = 0; i < 70; i++) { var tx = 614 + Math.floor(rnd(i * 3.7) * 4) * 8 + (Math.floor(rnd(i * 2.1) * 84) % 2 ? 4 : 0), ty = 74 + Math.floor(rnd(i * 2.1) * 82) * 4; if (tx + 8 <= 646) tone.push('M' + tx + ' ' + ty + 'h8v4h-8Z'); }
    s += path(tone.join(''), '#cbbfa6', null, 0, ' opacity=".8"');
    var pv = '';
    for (y = 74; y < 402; y += 4) { pv += 'M614 ' + y + 'H646'; var odd = ((y - 74) / 4) % 2, xs = odd ? [618, 626, 634, 642] : [622, 630, 638]; xs.forEach(function (xx) { pv += 'M' + xx + ' ' + y + 'v4'; }); }
    for (y = 74; y < 402; y += 4) pv += 'M606 ' + y + 'h8M646 ' + y + 'h8';
    for (x = 606; x < 654; x += 4) pv += 'M' + x + ' 402v8';
    pv += 'M614 74V402M646 74V402M606 402H654';
    s += path(pv, 'none', '#7d725e', 0.35, ' opacity=".75"');
    s += path('M614 74V402M646 74V402M606 402H654', 'none', '#fbf6ea', 0.4, ' opacity=".6" transform="translate(.5 .5)"');
    s += '<rect x="606" y="72" width="48" height="338" fill="none" stroke="' + INK + '" stroke-width="1.3"/>';
    // stoop: a raised concrete landing at the door, its shadow to the lower right
    s += '<path d="M664 60H667V77H599V74H664Z" fill="#1d2a20" opacity=".18"/>';
    s += '<rect x="596" y="58" width="68" height="16" fill="#dcd8cc" stroke="' + INK + '" stroke-width="1.3"/><path d="M597 59.5H663" stroke="#f7f5ec" stroke-width=".8" opacity=".8"/>';
    // the house: hatched interior, solid wall poché, the stem-wall/foundation line just proud of the wall, and the
    // roof eave overhead (dashed, the drafting convention), with the eave's shadow on the bed
    s += '<rect x="0" y="0" width="760" height="58" fill="#ddd8ca"/><rect x="0" y="0" width="760" height="50" fill="url(#hatch)"/>';
    s += '<rect x="0" y="58" width="596" height="12" fill="url(#tv-eave)"/><rect x="664" y="58" width="96" height="12" fill="url(#tv-eave)"/>';
    s += '<path d="M0 50H120M210 50H360M450 50H612M652 50H760" stroke="' + INK + '" stroke-width="0"/>';
    s += '<rect x="0" y="50" width="760" height="8" fill="#2b332c"/>';
    s += '<path d="M0 60.2H596M664 60.2H760" stroke="' + INK + '" stroke-width=".7"/><path d="M0 59.1H596M664 59.1H760" stroke="#8a8274" stroke-width="1.6" opacity=".55"/>';
    s += '<path d="M0 68H596M664 68H760" stroke="' + INK + '" stroke-width=".6" stroke-dasharray="7 3 1.5 3" opacity=".6"/>';
    [[120, 210], [360, 450]].forEach(function (wn) { s += '<rect x="' + wn[0] + '" y="50" width="' + (wn[1] - wn[0]) + '" height="8" fill="#f7f5ec" stroke="' + INK + '" stroke-width=".8"/>' + line(wn[0], 54, wn[1], 54, INK, 0.6); });
    s += '<rect x="612" y="49" width="40" height="10" fill="#f7f5ec"/>' + line(612, 50, 612, 12, INK, 1.1) + '<path d="M652 50A40 40 0 0 0 612 10" fill="none" stroke="' + INK + '" stroke-width=".6" stroke-dasharray="3 2"/>';
    s += '<text x="300" y="31" class="lbl" text-anchor="middle" font-size="12" letter-spacing="3" fill="#3a453b">HOUSE</text>';
    s += '<g class="sk-drip"></g>';
    BOULDERS.forEach(function (b) { s += boulder(b[0], b[1], b[2], b[3] * 13); });
    s += '<g class="sk-plants"></g><g class="sk-keys"></g>';
    // annotations: labels, scale bar (1 ft = 12 units) and a north arrow
    s += '<g class="lbl" font-size="10.5" letter-spacing="1.6" fill="#3a453b">' +
      '<text x="18" y="446">SIDEWALK</text><text x="622" y="256" transform="rotate(-90 630 256)">FRONT WALK</text>' +
      '<text x="18" y="398" fill="#5b6556">DRY CREEK, RIVER COBBLE</text><text x="118" y="398" opacity="0"></text></g>';
    var sb = '<g transform="translate(470 436)">';
    for (var k2 = 0; k2 < 4; k2++) sb += '<rect x="' + k2 * 30 + '" y="0" width="30" height="6" fill="' + (k2 % 2 ? '#f7f5ec' : '#26322a') + '" stroke="#26322a" stroke-width=".8"/>';
    sb += '<text class="lbl" x="0" y="20" font-size="10" fill="#26322a">0</text><text class="lbl" x="60" y="20" font-size="10" text-anchor="middle" fill="#26322a">5</text><text class="lbl" x="120" y="20" font-size="10" text-anchor="middle" fill="#26322a">10 FT</text></g>';
    s += sb + '<g transform="translate(728 440)"><circle r="14" fill="#f7f5ec" stroke="#26322a" stroke-width="1"/><path d="M0 -11L5 6 0 2Z" fill="#26322a"/><path d="M0 -11L-5 6 0 2Z" fill="#f7f5ec" stroke="#26322a" stroke-width=".8"/><text class="lbl" y="-17" font-size="10" text-anchor="middle" fill="#26322a">N</text></g>';
    svg.innerHTML = s;
  }

  /* ---------- placing plants: one slot each in their row, kept clear of the boulders ---------- */
  function radius(p) { return Math.max(9, Math.min(60, p.w * 6)); }
  function layout(ids) {
    var rows = { wall: [], back: [], mid: [], front: [] }, pos = {};
    ids.forEach(function (id) { rows[byId[id].row].push(id); });
    Object.keys(rows).forEach(function (row) {
      var r = rows[row], n = r.length;
      r.forEach(function (id, i) {
        var p = byId[id], seed = p.no * 17, rad = radius(p);
        var slot = (BED.x1 - BED.x0) / n;
        var x = BED.x0 + (i + 0.28 + 0.44 * rnd(seed + n)) * slot;
        var y = ROWS[row] + (row === 'wall' ? 0 : (rnd(seed + 2) - 0.5) * 18);
        var drift = p.w <= 2.5 && row !== 'wall';
        var reach = drift ? rad * 1.9 : rad;
        x = Math.max(BED.x0 + reach * (row === 'wall' ? 0.5 : 1), Math.min(BED.x1 - reach, x));
        BOULDERS.forEach(function (b) { var dx = x - b[0], dy = y - b[1], need = reach + b[2] + 4; if (Math.abs(dy) < need && Math.abs(dx) < need) x = b[0] + (dx >= 0 ? 1 : -1) * need; });
        x = Math.max(BED.x0 + 8, Math.min(BED.x1 - 8, x));
        pos[id] = { x: x, y: y, r: rad, drift: drift };
      });
    });
    return pos;
  }
  var lastPos = {};
  function drawPlan(newId) {
    var pos = layout(tagged); lastPos = pos;
    var gP = $('.sk-plants', svg), gK = $('.sk-keys', svg), gD = $('.sk-drip', svg);
    var html = '', keys = '', drip = '';
    // drip: a supply line down the walk, a lateral behind each row, an emitter at each plant
    var rowsUsed = {};
    tagged.forEach(function (id) { var q = pos[id]; var r = byId[id].row; rowsUsed[r] = Math.min(rowsUsed[r] || 999, q.x - q.r); });
    var rowKeys = Object.keys(rowsUsed);
    if (rowKeys.length) {
      var lowest = Math.max.apply(null, rowKeys.map(function (r) { return ROWS[r] + (r === 'wall' ? 20 : 22); }));
      drip += '<rect x="586" y="76" width="14" height="10" rx="1.5" fill="#f7f5ec" stroke="' + INK + '" stroke-width=".8"/><text class="lbl" x="593" y="84" font-size="7" text-anchor="middle" fill="#26322a">V</text>';
      drip += line(596, 86, 596, lowest, '#3a7ca5', 1, ' stroke-dasharray="5 3"');
      rowKeys.forEach(function (r) { var y = ROWS[r] + (r === 'wall' ? 20 : 22); drip += line(596, y, Math.max(12, rowsUsed[r] - 4), y, '#3a7ca5', 0.9, ' stroke-dasharray="5 3"'); });
      tagged.forEach(function (id) { var q = pos[id], r = byId[id].row, y = ROWS[r] + (r === 'wall' ? 20 : 22); drip += circ(q.x, y, 2.2, '#3a7ca5', ' stroke="#f7f5ec" stroke-width=".8"'); if (q.drift) { drip += circ(q.x - q.r * 1.1, y, 2, '#3a7ca5') + circ(q.x + q.r * 1.1, y, 2, '#3a7ca5'); } });
    }
    gD.innerHTML = '<g class="' + (newId ? 'drip-new' : '') + '">' + drip + '</g>';
    var order = tagged.slice().sort(function (a, b) { return pos[a].y - pos[b].y; });
    order.forEach(function (id) {
      var p = byId[id], q = pos[id], seed = p.no * 31, sym = '';
      if (q.drift) {
        // small plants go in as a drift of three
        sym += symbol(p, q.x - q.r * 1.05, q.y + q.r * 0.35, q.r * 0.92, seed) + symbol(p, q.x + q.r * 1.05, q.y + q.r * 0.45, q.r * 0.86, seed + 5) + symbol(p, q.x, q.y - q.r * 0.55, q.r, seed + 9);
      } else sym = symbol(p, q.x, q.y, q.r, seed);
      html += '<g class="sym' + (id === newId && !reduce ? ' is-new' : '') + '" data-id="' + id + '">' + sym + '</g>';
      var k = tagged.indexOf(id) + 1, reach = q.drift ? q.r * 1.5 : q.r;
      var kx = Math.min(748, q.x + reach * 0.72 + 12), ky = Math.max(12, q.y - reach * 0.72 - 10);
      if (p.row === 'wall') { kx = Math.min(560, q.x + q.r + 14); ky = q.y + 2; }
      keys += '<g class="' + (id === newId && !reduce ? 'key-new' : '') + '">' + line(q.x + (kx - q.x) * 0.35, q.y + (ky - q.y) * 0.35, kx, ky, INK, 0.6) + circ(kx, ky, 8.5, '#fdfcf6', ' stroke="' + INK + '" stroke-width="1"') + '<text x="' + f(kx) + '" y="' + f(ky + 3.6) + '" text-anchor="middle" font-size="10" font-weight="700" fill="#26322a" font-family="Alegreya Sans, Arial, sans-serif">' + k + '</text></g>';
    });
    gP.innerHTML = html; gK.innerHTML = keys;
    $('#pal-sketch').classList.toggle('has-plants', tagged.length > 0);
  }

  /* ---------- the legend under the drawing ---------- */
  (function legend() {
    var lg = $('#legend'); if (!lg) return;
    var items = [
      ['Boulder', BOULDER_SWATCH],
      ['Decomposed granite', '<rect x="1" y="1" width="20" height="12" fill="#ebe0c8" stroke="#26322a" stroke-width=".6"/><g fill="#a48c63"><circle cx="5" cy="4" r=".8"/><circle cx="11" cy="8" r=".6"/><circle cx="16" cy="4" r=".9"/><circle cx="7" cy="10" r=".6"/><circle cx="17" cy="10" r=".7"/></g>'],
      ['River cobble', '<ellipse cx="6" cy="8" rx="4" ry="2.6" fill="#cfc8b8" stroke="#26322a" stroke-width=".6"/><ellipse cx="15" cy="6" rx="4.5" ry="3" fill="#bdb6a6" stroke="#26322a" stroke-width=".6"/>'],
      ['Drip line, emitter', '<path d="M1 7H21" stroke="#3a7ca5" stroke-width="1.2" stroke-dasharray="4 2.5"/><circle cx="11" cy="7" r="2.4" fill="#3a7ca5"/>'],
      ['Steel edging', '<path d="M1 6H21" stroke="#26322a" stroke-width="1.2"/><path d="M1 9H21" stroke="#9a4b2a" stroke-width="1.2"/>']
    ];
    lg.innerHTML = items.map(function (it) { return '<span><svg viewBox="0 0 22 14">' + it[1] + '</svg>' + it[0] + '</span>'; }).join('');
  })();

  /* ---------- the rack of plant tags ---------- */
  function drops(wl) { return '<span class="drops" aria-hidden="true"><i></i><i' + (wl > 1 ? '' : ' class="off"') + '></i><i class="off"></i></span>'; }
  var PLUS = '<path d="M12 5v14M5 12h14"/>', TICK = '<path d="M5 12.5l4.5 4.5L19 7.5"/>';
  list.innerHTML = plants.map(function (p) {
    return '<li class="ptag" data-id="' + p.id + '" data-rv="rise">' +
      '<div class="ptag-photo" data-drag="' + p.id + '"><img src="' + esc(p.img) + '" width="420" height="336" loading="lazy" alt="" draggable="false"><span class="ptag-type">' + p.type + '</span><span class="ptag-key" aria-hidden="true"></span></div>' +
      '<div class="ptag-body"><p class="ptag-name">' + esc(p.name) + '</p><p class="ptag-bot">' + esc(p.bot) + '</p>' +
      '<p class="ptag-meta" title="' + (p.wl === 1 ? 'Very low water' : 'Low water') + '">' + drops(p.wl) + '<span class="vh">' + (p.wl === 1 ? 'Very low water' : 'Low water') + '. </span><span>' + esc(p.size) + '</span></p></div>' +
      '<button type="button" class="ptag-btn" data-tag="' + p.id + '" aria-pressed="false"><svg viewBox="0 0 24 24" aria-hidden="true">' + PLUS + '</svg><span>Tag it</span><span class="vh"> ' + esc(p.name) + '</span></button></li>';
  }).join('');
  function tagEl(id) { return $('.ptag[data-id="' + id + '"]', list); }
  // round 2 polish: the phone palette is the full list in a swipe row, each card with its own Tag button
  var psRow = $('#ps-row');
  if (psRow) psRow.innerHTML = plants.map(function (p) {
    var wtxt = p.wl === 1 ? 'Very low water' : 'Low water';
    return '<li class="ps-card" data-ps="' + p.id + '"><div class="ps-ph"><img src="' + esc(p.img) + '" width="420" height="336" loading="lazy" alt=""><span class="ps-key" aria-hidden="true"></span></div>' +
      '<p class="ps-name">' + esc(p.name) + '</p><p class="ps-meta">' + drops(p.wl) + '<span>' + wtxt + '</span></p>' +
      '<button type="button" class="ps-tag" data-tag="' + p.id + '" aria-pressed="false"><svg viewBox="0 0 24 24" aria-hidden="true">' + PLUS + '</svg><span>Tag it</span><span class="vh"> ' + esc(p.name) + '</span></button></li>';
  }).join('');
  function syncTags() {
    plants.forEach(function (p) {
      var t = tagEl(p.id), k = tagged.indexOf(p.id), on = k > -1, b = $('.ptag-btn', t);
      t.classList.toggle('is-on', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
      $('svg', b).innerHTML = on ? TICK : PLUS;
      $('span', b).textContent = on ? 'On the plan' : 'Tag it';
      $('.ptag-key', t).textContent = on ? k + 1 : '';
    });
    if (psRow) $$('.ps-card', psRow).forEach(function (c) {
      var k = tagged.indexOf(c.dataset.ps), on = k > -1, b = $('.ps-tag', c);
      c.classList.toggle('is-on', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
      $('svg', b).innerHTML = on ? TICK : PLUS;
      $('span', b).textContent = on ? 'Tagged' : 'Tag it';
      $('.ps-key', c).textContent = on ? k + 1 : '';
    });
  }

  /* ---------- the schedule, water use, notes, and the form's attachment ---------- */
  var clipped = false;
  function render(newId) {
    var n = tagged.length, ps = tagged.map(function (id) { return byId[id]; });
    var cnt = $('#pal-count'); cnt.textContent = n ? n + (n === 1 ? ' plant' : ' plants') : 'No plants yet'; cnt.classList.toggle('has', n > 0);
    var body = $('#pal-key');
    body.innerHTML = ps.map(function (p, i) {
      var drift = p.w <= 2.5 && p.row !== 'wall';
      return '<tr' + (p.id === newId ? ' class="is-new"' : '') + '><td><span class="k">' + (i + 1) + '</span></td><td><span class="pn">' + miniSym(p, 26) + '<span><b>' + esc(p.name) + '</b><i>' + esc(p.bot) + '</i></span></span></td><td>' + (drift ? '3' : '1') + '</td><td>' + drops(p.wl) + '</td>' +
        '<td><button type="button" class="rm" data-remove="' + p.id + '" aria-label="Remove ' + esc(p.name) + ' from the plan"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg></button></td></tr>';
    }).join('');
    $('#sched').classList.toggle('is-empty', n === 0);
    $('#pal-empty').hidden = n > 0;
    var v1 = ps.filter(function (p) { return p.wl === 1; }).length, v2 = n - v1;
    $('#w1').style.width = n ? (v1 / n * 100) + '%' : '0';
    $('#w2').style.width = n ? (v2 / n * 100) + '%' : '0';
    $('#meter-val').textContent = !n ? 'tag a plant to see it' : !v2 ? 'Very low' : !v1 ? 'Low' : v1 + ' very low, ' + v2 + ' low';
    var flags = [];
    var frost = ps.filter(function (p) { return p.frost; }).map(function (p) { return p.name; });
    var spiny = ps.filter(function (p) { return p.spines; }).map(function (p) { return p.name; });
    if (frost.length) flags.push('Frost-tender: ' + frost.join(', ') + '. Low, cold corners get checked on the walk.');
    if (spiny.length) flags.push('Spines or teeth: ' + spiny.join(', ') + '. Kept back from paths.');
    ps.forEach(function (p) { if (p.flag) flags.push(p.flag); });
    $('#pal-flags').innerHTML = flags.map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('');
    var send = $('#tray-send'); if (n) send.removeAttribute('aria-disabled'); else send.setAttribute('aria-disabled', 'true');
    if (!n) clipped = false;
    var pn = $('#ps-tray-n');
    if (pn) {
      pn.textContent = n ? n + (n === 1 ? ' plant' : ' plants') + ' tagged' : 'No plants tagged yet';
      $('#ps-chips').innerHTML = ps.map(function (p) { return '<li><button type="button" data-tag="' + p.id + '" aria-label="Remove ' + esc(p.name) + '">' + esc(p.name) + '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button></li>'; }).join('');
      var ps2 = $('#ps-send'); if (n) ps2.removeAttribute('aria-disabled'); else ps2.setAttribute('aria-disabled', 'true');
      $('#ps-tray').classList.toggle('has', n > 0);
      $('#ps-send-note').innerHTML = !n ? 'Swipe the row and tap &ldquo;Tag it&rdquo; on any plant you like.' : clipped ? '<b>In your quote request &#10003;</b> They are waiting in the form. Nothing is sent yet.' : 'They go into the form with your message. Nothing is sent yet.';
    }
    syncAttach();
  }
  function paletteText() { return tagged.map(function (id, i) { var p = byId[id]; return (i + 1) + '. ' + p.name + ' (' + p.bot + ')'; }).join('; '); }
  function syncAttach() {
    var box = $('#att-pal'), on = clipped && tagged.length > 0;
    box.hidden = !on;
    $('#att-plants').innerHTML = on ? tagged.map(function (id) { var p = byId[id]; return '<li>' + miniSym(p, 22) + esc(p.name) + '</li>'; }).join('') : '';
    $('#h-palette').value = on ? paletteText() : '';
  }

  /* ---------- tagging (button, keyboard, or drag onto the plan) ---------- */
  var status = $('#tag-status'), busy = false;
  function planVisible() { var r = svg.getBoundingClientRect(); return r.top > 40 && r.bottom < innerHeight + 10 && r.width > 0; }
  function flyTo(id, done) {
    var photo = $('.ptag-photo', tagEl(id)), from = photo.getBoundingClientRect();
    var q = layout(tagged.concat(id))[id], r = svg.getBoundingClientRect(), k = r.width / 760;
    var tx = r.left + q.x * k - 36, ty = r.top + q.y * k - 36, sx = from.left + from.width / 2 - 36, sy = from.top + from.height / 2 - 36;
    var fl = el('div', 'fly'); fl.innerHTML = '<img src="' + esc(byId[id].img) + '" alt="">'; document.body.appendChild(fl);
    var mx = (sx + tx) / 2, my = Math.min(sy, ty) - 90;
    var a = fl.animate([
      { transform: 'translate(' + sx + 'px,' + sy + 'px) scale(1)', opacity: 1 },
      { transform: 'translate(' + mx + 'px,' + my + 'px) scale(.8)', opacity: 1, offset: 0.5 },
      { transform: 'translate(' + tx + 'px,' + ty + 'px) scale(.25)', opacity: 0 }
    ], { duration: 780, easing: 'cubic-bezier(.45,.05,.3,1)' });
    a.onfinish = function () { fl.remove(); done(); };
  }
  function toggle(id) {
    if (busy) return;
    var i = tagged.indexOf(id), p = byId[id];
    if (i > -1) { tagged.splice(i, 1); drawPlan(); render(); syncTags(); status.textContent = p.name + ' taken off the plan.'; return; }
    var commit = function () { busy = false; tagged.push(id); drawPlan(id); render(id); syncTags(); status.textContent = p.name + ' added to the plan as number ' + tagged.length + '.'; };
    if (!reduce && planVisible()) { busy = true; flyTo(id, commit); } else commit();
  }
  list.addEventListener('click', function (e) {
    var b = e.target.closest('[data-tag]'); if (b) toggle(b.dataset.tag);
  });
  $('#pal-key').addEventListener('click', function (e) {
    var b = e.target.closest('[data-remove]'); if (!b) return;
    var id = b.dataset.remove; toggle(id);
    var next = $('[data-remove]', $('#pal-key')); (next || $('.ptag-btn', tagEl(id))).focus();
  });

  /* drag: mouse or pen only (touch keeps scrolling); a ghost tag follows the pointer and drops onto the plan */
  var plan = $('#pal-sketch'), drag = null, rafD = 0;
  function overPlan(x, y) { var r = plan.getBoundingClientRect(); return x > r.left && x < r.right && y > r.top && y < r.bottom; }
  list.addEventListener('pointerdown', function (e) {
    var ph = e.target.closest('[data-drag]'); if (!ph || e.pointerType === 'touch' || e.button !== 0) return;
    drag = { id: ph.dataset.drag, x: e.clientX, y: e.clientY, cx: e.clientX, cy: e.clientY, on: false, el: null };
    e.preventDefault();
  });
  window.addEventListener('pointermove', function (e) {
    if (!drag) return;
    drag.cx = e.clientX; drag.cy = e.clientY;
    if (!drag.on && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) > 6) {
      if (tagged.indexOf(drag.id) > -1) { drag = null; return; }
      drag.on = true; var p = byId[drag.id];
      drag.el = el('div', 'ghost'); drag.el.innerHTML = '<img src="' + esc(p.img) + '" alt=""><b>' + esc(p.name) + '</b>';
      document.body.appendChild(drag.el); document.body.classList.add('is-grabbing'); plan.classList.add('is-dragging');
    }
    if (drag.on && !rafD) rafD = requestAnimationFrame(function () {
      rafD = 0; if (!drag || !drag.el) return;
      var tilt = Math.max(-8, Math.min(8, (drag.cx - drag.x) * 0.02));
      drag.el.style.transform = 'translate(' + (drag.cx - 66) + 'px,' + (drag.cy - 30) + 'px) rotate(' + tilt + 'deg)';
      plan.classList.toggle('is-over', overPlan(drag.cx, drag.cy));
    });
  });
  function endDrag(e) {
    if (!drag) return;
    var d = drag; drag = null;
    if (!d.on) return;
    document.body.classList.remove('is-grabbing'); plan.classList.remove('is-dragging', 'is-over');
    var hit = e && e.type === 'pointerup' && overPlan(e.clientX, e.clientY);
    if (d.el) { var g = d.el; g.animate([{ opacity: 1 }, { opacity: 0, transform: g.style.transform + ' scale(.6)' }], { duration: 260 }).onfinish = function () { g.remove(); }; }
    if (hit && tagged.indexOf(d.id) < 0) { tagged.push(d.id); drawPlan(d.id); render(d.id); syncTags(); status.textContent = byId[d.id].name + ' dropped onto the plan as number ' + tagged.length + '.'; }
  }
  window.addEventListener('pointerup', endDrag);
  window.addEventListener('pointercancel', endDrag);
  window.addEventListener('keydown', function (e) { if (e.key === 'Escape' && drag) endDrag(); });

  /* ---------- filters ---------- */
  var fState = { wl: 'any', sz: 'any', fl: 'any' };
  // round 12: a curated first set of 8; "Show all" (or any filter) brings in the rest
  var FIRST = window.innerWidth >= 1700 ? 15 : window.innerWidth >= 1101 ? 12 : 8, showAll = false; // polish pass: three full rows beside the plan on a desktop
  var moreLi = el('li', 'more-li'), moreBtn = el('button', 'more-btn');
  moreBtn.type = 'button'; moreLi.appendChild(moreBtn); list.appendChild(moreLi);
  moreBtn.addEventListener('click', function () {
    showAll = !showAll; applyFilters();
    if (showAll) { var nx = tagEl(plants[FIRST].id); var b = nx && $('button', nx); if (b) b.focus({ preventScroll: true }); }
  });
  function applyFilters() {
    var shown = 0, filtered = fState.wl !== 'any' || fState.sz !== 'any' || fState.fl !== 'any', limited = !showAll && !filtered;
    plants.forEach(function (p, i) {
      var ok = (fState.wl === 'any' || String(p.wl) === fState.wl) && (fState.sz === 'any' || p.sz === fState.sz) && (fState.fl === 'any' || String(p.fl) === fState.fl);
      var more = ok && limited && i >= FIRST;
      tagEl(p.id).classList.toggle('is-out', !ok); tagEl(p.id).classList.toggle('is-more', more); if (ok && !more) shown++;
    });
    var none = $('.no-results', list);
    if (!shown && !none) { none = el('li', 'no-results', 'No plant matches all three. Loosen one of the filters.'); list.insertBefore(none, moreLi); }
    if (shown && none) none.remove();
    moreLi.hidden = filtered;
    moreBtn.innerHTML = showAll ? 'Show the first ' + FIRST + ' again' : '<b>+' + (plants.length - FIRST) + '</b> Show all ' + plants.length + ' plants';
    moreBtn.setAttribute('aria-expanded', showAll ? 'true' : 'false');
    $('#pf-status').textContent = limited ? FIRST + ' favourites of ' + plants.length + ' plants' : shown + ' of ' + plants.length + ' plants';
  }
  $$('.fc').forEach(function (b) {
    b.addEventListener('click', function () {
      fState[b.dataset.f] = b.dataset.v;
      $$('.fc[data-f="' + b.dataset.f + '"]').forEach(function (o) { o.setAttribute('aria-pressed', o === b ? 'true' : 'false'); });
      applyFilters();
    });
  });

  /* ---------- phone palette: tag, filter and hand over (round 2 polish) ---------- */
  var palShort = $('.pal-short');
  if (palShort && psRow) {
    palShort.addEventListener('click', function (e) {
      var b = e.target.closest('[data-tag]'); if (b) { toggle(b.dataset.tag); return; }
      var f = e.target.closest('.ps-f'); if (!f) return;
      var k = f.dataset.k;
      $$('.ps-f', palShort).forEach(function (o) { o.setAttribute('aria-pressed', o === f ? 'true' : 'false'); });
      $$('.ps-card', psRow).forEach(function (c) {
        var p = byId[c.dataset.ps];
        c.hidden = !(k === 'all' || (k === 'wl1' && p.wl === 1) || (k === 'fl1' && p.fl === 1) || (k === 'fl0' && p.fl === 0) || p.sz === k);
      });
      psRow.scrollLeft = 0;
    });
    $('#ps-send').addEventListener('click', function (e) {
      if (!tagged.length) { e.preventDefault(); return; }
      clipped = true; render();
    });
  }

  /* ---------- hand-off to the form ---------- */
  $('#tray-send').addEventListener('click', function (e) {
    e.preventDefault();
    if (!tagged.length) return;
    clipped = true; syncAttach();
    // round 17: confirm here instead of jumping down the page; the palette waits in the form
    var note = $('#pal-send-note'), btn = $('#tray-send');
    if (note) note.innerHTML = '<b>Added to your quote request &#10003;</b> It is waiting in the form below. Nothing is sent yet.';
    btn.classList.add('is-sent');
  });
  $('#pal-remove').addEventListener('click', function () { clipped = false; syncAttach(); $('#f-msg').focus(); });
  var pd = $('#pal-date'); if (pd) pd.textContent = new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });

  baseSketch(); drawPlan(); render(); syncTags(); applyFilters();
  init2();

  function init2() {
  /* =================================================================
     TOWNS: hover, focus or tap a town to show it on the map.
     Drive times: OSRM routing on OpenStreetMap data from central Wildomar, no traffic.
     ================================================================= */
  var ICO = {
    'Yards': '<path d="M3 20h18"/><path d="M5 20v-8l7-5 7 5v8"/><path d="M10 20v-4h4v4"/>',
    'Ground': '<path d="M3 9h5.4c0 5 1.2 6.6 3.6 6.6s3.6-1.6 3.6-6.6H21"/><path d="M3 19.5h18" stroke-dasharray="2 2.4" stroke-width="1.2"/><path d="M5.6 13.6h0" stroke-width="2.3"/><path d="M18.6 13h0" stroke-width="1.9"/>',
    'Weather': '<circle cx="12" cy="12" r="4"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6 7 7M17 17l1.4 1.4M18.4 5.6 17 7M7 17l-1.4 1.4"/>',
    'Good to know': '<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4V3h6v1M9 10h6M9 14h6M9 18h3"/>'
  };
  var towns = {
    wildomar: { k: 'Home base', name: 'Wildomar', drive: 'Where the crew starts most days. The other four towns are about 9 to 21 minutes away by routing estimate, without traffic.',
      notes: [['Yards', 'A mix of newer tract streets and larger, more rural lots.'], ['Ground', 'Soil varies from lot to lot: rocky on some, heavier on others. The crew digs a test hole on the walk.'], ['Weather', 'Hot, dry summers. Low spots can be the first to frost on clear winter nights.']] },
    murrieta: { k: 'About 13 min from Wildomar', name: 'Murrieta', drive: 'About 7.8 miles by road to central Murrieta, by the 15 and Clinton Keith Road.',
      notes: [['Yards', 'Many tract neighbourhoods, some with an HOA, and some larger lots.'], ['Ground', 'Soil can change from street to street, so the drip is planned after a test hole, not before.'], ['Good to know', 'If you have an HOA, front-yard changes may need its sign-off first. The sketch can go to them.']] },
    temecula: { k: 'About 14 min from Wildomar', name: 'Temecula', drive: 'About 11.1 miles by road to Old Town Temecula, down the 15.',
      notes: [['Yards', 'Tract neighbourhoods, some with an HOA, and larger lots toward the edges of town.'], ['Weather', 'Breezy afternoons can dry new plants faster, so the first summer needs a closer eye on the drip.'], ['Good to know', 'Where there is an HOA, get its sign-off before the lawn comes out.']] },
    elsinore: { k: 'About 9 min from Wildomar', name: 'Lake Elsinore', drive: 'About 6.8 miles by road to Main Street downtown, by the 15.',
      notes: [['Yards', 'Older lots near downtown and the lake, and newer tracts on the hills and in the canyons.'], ['Ground', 'Older yards can hide old sprinkler lines and roots, so the walk comes before any digging.'], ['Weather', 'Summers run hot. Exposed hillside lots can also be windier.']] },
    canyonlake: { k: 'About 21 min from Wildomar', name: 'Canyon Lake', drive: 'About 11.8 miles by road, by the 15 and Railroad Canyon Road.',
      notes: [['Good to know', 'Canyon Lake is gated, so the walk is arranged with you so the crew can get in. The property owners’ association may need to approve front-yard changes: check with them first.'], ['Yards', 'Some lots slope toward the water or the street, so planting and drip are planned around runoff.'], ['Weather', 'Hot summer afternoons; slopes facing south and west take the most sun.']] }
  };
  var tBtns = $$('.town-btn'), card = $('#town-card'), current = '';
  // each town gets its own accent and its real outline from the OpenStreetMap map, redrawn small
  // round 11: each town has its own scheme, an accent dark enough for AA text and a tinted paper
  var ACCENT = { wildomar: '#4d6237', elsinore: '#2b6589', murrieta: '#9b4524', temecula: '#6d2c4e', canyonlake: '#1f5f5a' };
  var PAPER = { wildomar: '#eceedd', elsinore: '#e6eef1', murrieta: '#f5e8dc', temecula: '#f1e5ea', canyonlake: '#e3ece8' };
  var tPanel = $('.towns-panel');
  // generic landscape line motifs, one per town, drawn once and crossfaded by opacity
  function motifs() {
    var f = function (n) { return n.toFixed(1); }, out = {}, d, i, k, a, x, y, r;
    var ring = function (cx, cy, rr) { return 'M' + f(cx - rr) + ' ' + f(cy) + 'a' + f(rr) + ' ' + f(rr) + ' 0 1 0 ' + f(rr * 2) + ' 0a' + f(rr) + ' ' + f(rr) + ' 0 1 0 ' + f(-rr * 2) + ' 0'; };
    d = ''; // Wildomar: contour lines round a low hill
    for (k = 1; k <= 8; k++) {
      var pts = [];
      for (i = 0; i <= 72; i++) {
        a = i / 72 * Math.PI * 2; r = 1 + .09 * Math.sin(3 * a + k * .7) + .05 * Math.sin(5 * a - k);
        pts.push(f(450 + Math.cos(a) * (26 + k * 30) * r) + ' ' + f(330 + Math.sin(a) * (14 + k * 17) * r));
      }
      d += 'M' + pts.join('L') + 'Z';
    }
    out.wildomar = d;
    // Murrieta: rolling hills dotted with oaks
    d = 'M120 300C220 250 300 262 380 236S520 200 620 220M60 350C200 310 330 330 450 300S560 280 620 290';
    [[300, 250, 1], [400, 222, .8], [470, 214, .9], [540, 206, .7], [250, 318, 1.2], [470, 296, 1.1]].forEach(function (o) {
      x = o[0]; y = o[1]; r = 11 * o[2];
      d += 'M' + f(x) + ' ' + f(y) + 'v' + f(-r * .9);
      [[0, -2.1], [-1, -1.5], [1, -1.6], [-.4, -2.6], [.6, -2.4]].forEach(function (c) { d += ring(x + c[0] * r, y + c[1] * r, r * .75); });
    });
    out.murrieta = d;
    // Temecula: vine rows running to the horizon
    d = 'M200 150C300 138 420 142 620 130';
    for (k = 0; k < 9; k++) {
      var bx = 120 + k * 70, tx = 360 + k * 26;
      d += 'M' + f(tx) + ' 152L' + f(bx) + ' 372';
      for (i = 1; i <= 7; i++) {
        var t = Math.pow(i / 7.5, 1.6);
        d += ring(tx + (bx - tx) * t, 152 + 220 * t, 1.2 + t * 5);
      }
    }
    out.temecula = d;
    // Lake Elsinore: ripples on open water
    d = '';
    for (k = 0; k < 10; k++) {
      y = 150 + k * 22;
      var pts2 = [];
      for (x = 360 - k * 22; x <= 620; x += 10) pts2.push(f(x) + ' ' + f(y + Math.sin((x + k * 23) / 19) * (2 + k * .35)));
      d += 'M' + pts2.join('L');
    }
    for (k = 1; k <= 4; k++) d += 'M' + (470 - k * 34) + ' 250a' + (k * 34) + ' ' + (k * 10) + ' 0 1 0 ' + (k * 68) + ' 0a' + (k * 34) + ' ' + (k * 10) + ' 0 1 0 ' + (-k * 68) + ' 0';
    out.elsinore = d;
    // Canyon Lake: stepped canyon walls over still water
    d = 'M260 130L300 130L310 168L352 170L360 214L392 216L398 262L430 300M620 120L580 122L572 160L540 162L534 204L506 208L500 250L474 300';
    for (k = 0; k < 6; k++) { y = 142 + k * 26; d += 'M' + f(300 + k * 16) + ' ' + f(y) + 'h' + f(18 - k) + 'M' + f(592 - k * 14) + ' ' + f(y) + 'h' + f(-22 + k); }
    for (k = 0; k < 4; k++) { y = 312 + k * 14; d += 'M' + (400 - k * 30) + ' ' + y + 'h' + (130 + k * 60); }
    out.canyonlake = d;
    return out;
  }
  if (card) {
    var M = motifs(), svgM = '<svg class="tc-motif" viewBox="0 0 600 380" preserveAspectRatio="xMaxYMax slice" aria-hidden="true" focusable="false">';
    Object.keys(M).forEach(function (k) { svgM += '<path data-m="' + k + '" d="' + M[k] + '" stroke="' + ACCENT[k] + '"/>'; });
    card.insertAdjacentHTML('afterbegin', svgM + '</svg>');
  }
  function paintTown(id) {
    if (!tPanel) return;
    tPanel.style.setProperty('--tc', ACCENT[id]); tPanel.style.setProperty('--tc-paper', PAPER[id]); tPanel.dataset.town = id;
    $$('.tc-motif path').forEach(function (p) { p.classList.toggle('is-on', p.getAttribute('data-m') === id); });
    paintVista(id);
  }
  // round 18: each town card carries a credited, freely licensed photo of that area (Wikimedia Commons, self-hosted in images/towns),
  // tinted to the town's colour. Only the shown town's photo is requested; the rest load after the page settles.
  function vistas() { return {"wildomar": {"src": "images/towns2/wildomar.webp", "pos": "50% 40%", "cap": "Bundy Canyon, Wildomar", "by": "Z3lvs", "lic": "CC0", "page": "https://commons.wikimedia.org/wiki/File:Bundy_Canyon,_Wildomar,_California_2.jpg"}, "murrieta": {"src": "images/towns2/murrieta.webp", "pos": "50% 45%", "cap": "Oaks and deergrass, Santa Rosa Plateau", "by": "Laura Camp", "lic": "CC BY-SA 2.0", "page": "https://commons.wikimedia.org/wiki/File:Oaks_and_deergrass_(16183374197).jpg"}, "temecula": {"src": "images/towns2/temecula.webp", "pos": "50% 55%", "cap": "A Temecula vineyard", "by": "michael c", "lic": "CC BY-SA 2.0", "page": "https://commons.wikimedia.org/wiki/File:Temecula_California_vineyard.jpg"}, "elsinore": {"src": "images/towns2/elsinore.webp", "pos": "50% 42%", "cap": "Lake Elsinore from Highway 74 (Ortega Highway)", "by": "miheco", "lic": "CC BY-SA 2.0", "page": "https://commons.wikimedia.org/wiki/File:Lake_elsinore_view.jpg"}, "canyonlake": {"src": "images/towns2/canyonlake.webp", "pos": "50% 50%", "cap": "Canyon Lake from the air", "by": "Canyonlakepoa", "lic": "CC BY-SA 4.0", "page": "https://commons.wikimedia.org/wiki/File:Canyon_Lake_Aerial.jpg"}}; }
  function loadVista(t) { var VISTA = vistas(); var i = $('.tc-vista i[data-town="' + t + '"]'); if (i && !i.style.backgroundImage) { i.style.backgroundImage = 'url("' + VISTA[t].src + '")'; i.style.backgroundPosition = VISTA[t].pos; } }
  function paintVista(id) {
    var VISTA = vistas();
    if (!VISTA[id]) return;
    loadVista(id);
    $$('.tc-vista i').forEach(function (i) { i.classList.toggle('is-on', i.dataset.town === id); });
    var cap = $('#tc-photo'), v = VISTA[id];
    if (cap) cap.innerHTML = 'Photo: ' + esc(v.cap) + '. <a href="' + v.page + '" target="_blank" rel="noopener">' + esc(v.by) + ', ' + esc(v.lic) + '</a>, via Wikimedia Commons.<span class="owner-note"> Shown for the area, not a Tierra Verde job.</span>';
  }
  /* upgrade 2026-12-12: town photos load when the towns section comes near, not on page load */
  (function () { var tw = document.getElementById('towns'); if (!tw || !('IntersectionObserver' in window)) { window.addEventListener('load', function () { Object.keys(vistas()).forEach(loadVista); }); return; } var io = new IntersectionObserver(function (es) { if (es.some(function (e) { return e.isIntersecting; })) { io.disconnect(); Object.keys(vistas()).forEach(loadVista); } }, { rootMargin: '600px 0px' }); io.observe(tw); })();
  function drawMini(id) {
    var mini = $('#tc-mini'), shape = $('.map-svg .town-shape[data-town="' + id + '"]'); if (!mini || !shape) return;
    var b = shape.getBBox(), pad = Math.max(b.width, b.height) * 0.1, side = Math.max(b.width, b.height) + pad * 2;
    var x0 = b.x + b.width / 2 - side / 2, y0 = b.y + b.height / 2 - side / 2;
    mini.setAttribute('viewBox', [x0, y0, side, side].map(function (v) { return v.toFixed(1); }).join(' '));
    var g = '', step = side / 6;
    for (var i = 1; i < 6; i++) g += '<path class="m-grid" d="M' + (x0 + i * step).toFixed(1) + ' ' + y0.toFixed(1) + 'v' + side.toFixed(1) + 'M' + x0.toFixed(1) + ' ' + (y0 + i * step).toFixed(1) + 'h' + side.toFixed(1) + '"/>';
    var water = $$('.map-svg .map-water path').map(function (w) { return '<path class="m-water" d="' + w.getAttribute('d') + '"/>'; }).join('');
    var roads = $$('.map-svg .road').map(function (r) { return '<path class="m-road" d="' + r.getAttribute('d') + '"/>'; }).join('');
    var dot = id === 'wildomar' ? $('.map-svg .home-pin') : $('.map-svg .town-dot[data-dot="' + id + '"]'), dx, dy;
    if (dot && dot.tagName === 'circle') { dx = dot.getAttribute('cx'); dy = dot.getAttribute('cy'); } else { dx = 448.9; dy = 491.4; }
    mini.innerHTML = '<defs><clipPath id="mini-clip"><rect x="' + x0 + '" y="' + y0 + '" width="' + side + '" height="' + side + '" rx="' + (side * 0.08) + '"/></clipPath></defs><g clip-path="url(#mini-clip)">' + g + roads + '<path class="m-shape" d="' + shape.getAttribute('d') + '"/>' + water + '<circle class="m-dot" cx="' + dx + '" cy="' + dy + '" r="' + (side * 0.035) + '"/></g>';
  }
  function showTown(id) {
    if (!towns[id] || id === current) return;
    current = id; var t = towns[id];
    tBtns.forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.town === id ? 'true' : 'false'); });
    $$('.map-svg .town-shape').forEach(function (s) { s.classList.toggle('is-on', s.dataset.town === id); });
    $$('.map-svg .town-label').forEach(function (s) { s.classList.toggle('is-on', s.dataset.label === id); });
    $$('.map-svg .town-dot').forEach(function (s) { s.classList.toggle('is-on', s.dataset.dot === id); });
    $$('.map-svg .route').forEach(function (r) { r.classList.remove('is-on'); if (r.dataset.route === id) { void r.getBoundingClientRect(); r.classList.add('is-on'); } });
    $$('#drive-line li').forEach(function (li) { li.classList.toggle('is-on', li.dataset.town === id); });
    // round 9: the card fades its old content out, swaps, then fades the new in (no blink),
    // and a rapid run over the list only ever renders the town the pointer settles on
    paintTown(id); // colours and motif start their crossfade at once, under the content fade
    clearTimeout(swapT);
    if (reduce || !card.dataset.ready) { renderCard(id); card.dataset.ready = '1'; return; }
    card.classList.add('is-out');
    swapT = setTimeout(function () { renderCard(current); card.classList.remove('is-out'); }, 170);
  }
  var swapT = 0;
  function renderCard(id) {
    var t = towns[id];
    $('#tc-k').textContent = t.k; $('#tc-name').textContent = t.name; $('#tc-drive').textContent = t.drive;
    var mins = { wildomar: 0, elsinore: 9, murrieta: 13, temecula: 14, canyonlake: 21 }[id];
    $('#tc-big').innerHTML = mins ? '<b>' + mins + '</b><span>minutes from home base, by routing estimate</span>' : '<b>Home</b><span>base, where the crew starts most days</span>';
    drawMini(id);
    // round 15: on phones the drive-times list is folded into the card. The text comes from that list
    // (its minutes and its miles line), so nothing new is stated here.
    var route = $('#tc-route');
    if (!route) { route = el('div', 'tc-route'); route.id = 'tc-route'; $('.tc-top', card).insertAdjacentElement('afterend', route); }
    var drv = function (t) { var li = $('#drive-line li[data-town="' + t + '"]'); return li ? { n: $('.dl-n', li).textContent, t: $('.dl-t', li).textContent, m: $('.dl-m', li).textContent } : null; };
    if (id === 'wildomar') {
      var others = $$('#drive-line li').map(function (li) { return li.dataset.town; }).filter(function (t) { return t !== 'wildomar'; })
        .map(drv).filter(Boolean).sort(function (a, b) { return parseInt(a.t, 10) - parseInt(b.t, 10); });
      route.innerHTML = '<p class="tr-h"><b>Home base</b> &middot; 0 min</p><p class="tr-k">From Wildomar</p><ul class="tr-list" role="list">' +
        others.map(function (o) { return '<li><span>' + esc(o.n) + '</span><b>' + esc(o.t) + '</b></li>'; }).join('') + '</ul>';
    } else {
      var d = drv(id);
      route.innerHTML = d ? '<p class="tr-h"><b>' + esc(d.t) + '</b> from Wildomar</p><p class="tr-m">' + esc(d.m) + '</p>' : '';
    }
    $('#tc-notes').innerHTML = t.notes.map(function (n) { return '<div><span class="tc-ico" aria-hidden="true"><svg viewBox="0 0 24 24">' + (ICO[n[0]] || ICO['Good to know']) + '</svg></span><dt>' + esc(n[0]) + '</dt><dd>' + esc(n[1]) + '</dd></div>'; }).join('');
  }
  // round 9: the card keeps the height of its tallest town, so the panel never grows or shrinks on a swap
  function settleCard() {
    card.style.minHeight = ''; var tallest = 0;
    Object.keys(towns).forEach(function (k) { renderCard(k); tallest = Math.max(tallest, card.offsetHeight); });
    renderCard(current); card.style.minHeight = tallest + 'px';
  }
  if (card) {
    showTown('wildomar');
    settleCard();
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(settleCard);
    var settleT = 0; window.addEventListener('resize', function () { clearTimeout(settleT); settleT = setTimeout(settleCard, 150); });
    var canHover = window.matchMedia('(hover: hover)').matches, hoverT = 0;
    tBtns.forEach(function (b) {
      b.addEventListener('click', function () { clearTimeout(hoverT); card.setAttribute('aria-live', 'polite'); showTown(b.dataset.town); });
      b.addEventListener('focus', function () { showTown(b.dataset.town); });
      if (canHover) {
        b.addEventListener('mouseenter', function () { clearTimeout(hoverT); hoverT = setTimeout(function () { showTown(b.dataset.town); }, 110); });
        b.addEventListener('mouseleave', function () { clearTimeout(hoverT); });
      }
    });
    $$('.map-svg .town-shape').forEach(function (s) {
      s.addEventListener('click', function () { showTown(s.dataset.town); });
      if (canHover) { s.addEventListener('mouseenter', function () { s.classList.add('is-peek'); }); s.addEventListener('mouseleave', function () { s.classList.remove('is-peek'); }); }
    });
  }

  /* =================================================================
     SEASONS: the open card widens smoothly, the others dim, its months fade in on the ruler
     ================================================================= */
  var seasonsEl = $('.seasons'), seasons = $$('.season'), months = $$('.ruler span');
  var wide = window.matchMedia('(min-width: 1101px)');
  seasons.forEach(function (s) { if (s.dataset.months.split(',').map(Number).indexOf(MONTH) > -1) s.classList.add('is-now'); });
  var nowIdx = (MONTH - 8 + 12) % 12; if (months[nowIdx]) months[nowIdx].classList.add('is-now');
  var hoverT = 0;
  function openSeason(s) {
    var idx = seasons.indexOf(s);
    if (wide.matches) { seasonsEl.dataset.open = idx; seasonsEl.classList.add('has-open'); } else { delete seasonsEl.dataset.open; seasonsEl.classList.remove('has-open'); }
    seasons.forEach(function (o) { var on = o === s || !wide.matches; o.classList.toggle('is-open', on); $('.s-btn', o).setAttribute('aria-expanded', on ? 'true' : 'false'); });
    var ms = s.dataset.months.split(',').map(function (m) { return (Number(m) - 8 + 12) % 12; });
    months.forEach(function (sp, i) { sp.classList.toggle('is-lit', ms.indexOf(i) > -1); });
  }
  if (seasons.length) {
    var openNow = $('.season.is-now') || seasons[0];
    seasons.forEach(function (s) {
      $('.s-btn', s).addEventListener('click', function () { openSeason(s); });
      s.addEventListener('focusin', function () { openSeason(s); });
      // a short intent delay so sweeping the mouse across doesn't ripple every card
      s.addEventListener('mouseenter', function () { clearTimeout(hoverT); hoverT = setTimeout(function () { openSeason(s); }, 200); });
      s.addEventListener('mouseleave', function () { clearTimeout(hoverT); });
    });
    openSeason(openNow);
    (wide.addEventListener ? wide.addEventListener.bind(wide, 'change') : wide.addListener.bind(wide))(function () { openSeason($('.season.is-open') || openNow); });
  }

  /* ---------- FAQ (round 16): six most-asked first, the rest behind "More questions (n)" ---------- */
  var qBtn = $('.q-more-btn'), qRest = $('#q-rest'), qList = $('#q-tags');
  if (qBtn && qRest && qList) {
    // round 3: 3 questions on a phone, 5 on a wider screen, then "More". The questions are dealt into two
    // stacks, so on a desktop each column closes up on its own; on narrower screens the stacks dissolve
    // (display: contents) and each question's CSS order puts them back in reading order.
    var qPhone = window.matchMedia('(max-width: 700px)');
    var qAll = $$('.qtag', qList).filter(function (d) { return !d.classList.contains('owner-note') || document.documentElement.classList.contains('show-notes'); }), qOpen = false; /* launch look: owner-note questions count only with ?notes=1 */
    var colA = el('div', 'q-col'), colB = el('div', 'q-col');
    qAll.forEach(function (d, i) { d.style.order = i; (i % 2 ? colB : colA).appendChild(d); });
    qBtn.style.order = 999;
    qList.insertBefore(colA, qList.firstChild); qList.insertBefore(colB, colA.nextSibling);
    colB.appendChild(qBtn);
    qRest.remove(); qBtn.setAttribute('aria-controls', 'q-tags');
    var qApply = function () {
      var lim = qOpen ? qAll.length : (qPhone.matches ? 3 : 5);
      qAll.forEach(function (d, i) { d.hidden = i >= lim; if (i >= lim) d.open = false; });
      qBtn.setAttribute('aria-expanded', qOpen ? 'true' : 'false');
      qBtn.innerHTML = qOpen ? 'Fewer questions' : 'More questions <span>(' + (qAll.length - lim) + ')</span>';
    };
    qApply();
    (qPhone.addEventListener ? qPhone.addEventListener.bind(qPhone, 'change') : qPhone.addListener.bind(qPhone))(qApply);
    qBtn.addEventListener('click', function () {
      var firstNew = qOpen ? null : qAll.filter(function (d) { return d.hidden; })[0];
      qOpen = !qOpen; qApply();
      var first = firstNew && $('summary', firstNew); if (first) first.focus({ preventScroll: true });
    });
  }

  /* ---------- phone contact bar (round 16): steps aside while the contact form is on screen ---------- */
  var mbar = $('.mbar'), contact = $('#quote-form') || $('#contact');
  // round 16b: it also waits until the hero's own quote button has scrolled out of view
  var heroCta = $('.hero-actions');
  if (mbar && contact && 'IntersectionObserver' in window) {
    var overForm = false, heroOn = !!heroCta;
    var syncBar = function () { mbar.classList.toggle('is-away', overForm || heroOn); };
    mbar.classList.add('is-away');
    new IntersectionObserver(function (es) { overForm = es[0].isIntersecting; syncBar(); }, { threshold: 0.05 }).observe(contact);
    if (heroCta) new IntersectionObserver(function (es) { heroOn = es[0].isIntersecting || es[0].boundingClientRect.top > 0; syncBar(); }).observe(heroCta);
  }

  /* =================================================================
     FORM: name, town and message required, plus a phone OR an email (trades rule, 2026-12-12). Never sent: FORM_ENDPOINT placeholder.
     ================================================================= */
  var form = $('#quote-form');
  if (form) {
    var fStatus = $('#form-status');
    var nameI = $('#f-name'), town = $('#f-town'), email = $('#f-email'), phone = $('#f-phone'), msg = $('#f-msg');
    var counter = $('#msg-count'), MAX = Number(msg.getAttribute('maxlength')) || 1000;
    var count = function () { var n = msg.value.length; counter.textContent = n + ' / ' + MAX; counter.classList.toggle('is-near', n >= MAX * 0.9); };
    msg.addEventListener('input', count); count();
    var setErr = function (errId, input, m) { $('#' + errId).textContent = m; input.setAttribute('aria-invalid', m ? 'true' : 'false'); return !m; };
    var checks = {
      'f-name': function () { return setErr('e-name', nameI, nameI.value.trim() ? '' : 'Add your name so the crew knows who to ask for.'); },
      'f-town': function () { return setErr('e-town', town, town.value.trim() ? '' : 'Add your town or area, so the crew can plan the drive.'); },
      // upgrade 2026-12-12 (trades rule): a phone OR an email, at least one
      'f-email': function () { var v = email.value.trim(); if (!v && !phone.value.trim()) return setErr('e-email', email, 'Add a phone number or an email, so the crew can reply.'); return setErr('e-email', email, !v || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v) ? '' : 'Check the email: it needs an @ and a domain, like name@gmail.com.'); },
      'f-phone': function () { var v = phone.value.trim(); if (v && !email.value.trim() && email.getAttribute('aria-invalid') === 'true') setErr('e-email', email, ''); return setErr('e-phone', phone, !v || v.replace(/\D/g, '').length >= 10 ? '' : 'Check the phone number: 10 digits, area code first.'); },
      'f-msg': function () { return setErr('e-msg', msg, msg.value.trim().length ? '' : 'Tell us a little about the yard, even one line.'); }
    };
    Object.keys(checks).forEach(function (id) { $('#' + id).addEventListener('input', function () { if ($('#' + id).getAttribute('aria-invalid') === 'true') checks[id](); }); });
    // round 2 polish: a confirmation card takes the form's place. Nothing is sent or stored.
    var showSent = function () {
      var first = nameI.value.trim().split(/\s+/)[0];
      var jobs = $$('input[name="job"]:checked', form).map(function (i) { var t = $('.job-t', i.parentNode); return t ? t.textContent : i.value; });
      var hint = ($('#h-town').textContent || '').trim(); if (!/^(Yes|Sí)/.test(hint)) hint = '';
      var nPh = $$('#ph-list li').length;
      var thumbs = $$('#ph-list img').map(function (i) { return i.src; });
      var note = msg.value.trim(); if (note.length > 280) note = note.slice(0, 277).replace(/\s+\S*$/, '') + '\u2026';
      var pal = (typeof clipped !== 'undefined' && clipped && tagged.length) ? tagged.map(function (id) { return byId[id].name; }) : [];
      var chips = function (a) { return '<ul class="sent-chips" role="list">' + a.map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('') + '</ul>'; };
      var TICKP = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
      var card = el('div', 'sent'); card.tabIndex = -1;
      card.innerHTML = '<p class="sent-k"><i>' + TICKP + '</i>Yard walk request ready</p>' +
        '<h3 class="sent-h">Thanks, ' + esc(first) + '. Here\u2019s what happens next.</h3>' +
        '<ol class="sent-steps" role="list">' +
        '<li class="is-done"><span>' + TICKP + '</span><div><b>You sent a few lines about the yard.</b><small>The crew reads them before replying.</small></div></li>' +
        '<li><span>2</span><div><b>We reply to set a time for the walk.</b><small>' + (phone.value.trim() ? 'By text or a call, to ' + esc(phone.value.trim()) + '.' : 'By email, to ' + esc(email.value.trim()) + '.') + '</small></div></li>' +
        '<li><span>3</span><div><b>You get a sketch and a written quote.</b><small>After the walk, with each part of the job on its own line.</small></div></li></ol>' +
        '<dl class="sent-sum">' +
        '<div><dt>The job</dt><dd>' + (jobs.length ? chips(jobs) : 'Not picked. It gets worked out on the walk.') + '</dd></div>' +
        '<div><dt>Town</dt><dd>' + esc(town.value.trim()) + (hint ? '<small>' + esc(hint) + '</small>' : '') + '</dd></div>' +
        (pal.length ? '<div><dt>Plants tagged</dt><dd>' + chips(pal) + '</dd></div>' : '') +
        (thumbs.length ? '<div><dt>Photos</dt><dd><ul class="sent-ph" role="list" aria-label="' + thumbs.length + (thumbs.length === 1 ? ' photo' : ' photos') + ' added">' + thumbs.map(function (u) { return '<li><img src="' + esc(u) + '" alt=""></li>'; }).join('') + '</ul></dd></div>' : nPh ? '<div><dt>Photos</dt><dd>' + nPh + (nPh === 1 ? ' photo' : ' photos') + ' added</dd></div>' : '') +
        '<div class="sent-wide"><dt>Your note</dt><dd><blockquote data-no-tr>' + esc(note) + '</blockquote></dd></div>' +
        '</dl>' +
        '<div class="sent-foot"><p class="sent-note"><span class="smp">Mockup</span> Tierra Verde is a fictional business, so nothing was sent and nothing is stored.</p>' +
        '<button type="button" class="sent-edit">Change my request</button></div>';
      form.classList.add('is-sent'); form.appendChild(card);
      $('.sent-edit', card).addEventListener('click', function () { card.remove(); form.classList.remove('is-sent'); nameI.focus(); });
      var y = form.getBoundingClientRect().top + window.scrollY - (window.innerWidth >= 901 ? 104 : 124);
      var land = function () { card.focus({ preventScroll: true }); };
      if (window.tvGlideTo) window.tvGlideTo(y, land); else { window.scrollTo(0, y); land(); }
    };
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var bad = ['f-name', 'f-town', 'f-email', 'f-phone', 'f-msg'].filter(function (id) { return !checks[id](); });
      if (bad.length) { fStatus.textContent = 'A few details need a look. They are marked above.'; $('#' + bad[0]).focus(); return; }
      fStatus.textContent = '';
      showSent();
    });
  }

  /* ---------- reveals: varied per section, play once, start from .55 opacity ---------- */
  var rv = [['.head', 'side'], ['.svc-list', 'rise'], ['.pairs', 'rise'], ['.sheet', 'rise'], ['.towns-grid', 'rise'], ['.drives', 'clip'], ['.seasons', 'rise'], ['.faq-grid', 'rise'], ['.qform', 'rise']];
  rv.forEach(function (r) { $$(r[0]).forEach(function (n) { if (!n.dataset.rv) n.dataset.rv = r[1]; }); });
  var rvEls = $$('[data-rv]');
  if (!reduce && 'IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (es) { es.forEach(function (en) { if (en.isIntersecting) { var d = en.target.closest('.tags') ? (Array.prototype.indexOf.call(en.target.parentNode.children, en.target) % 4) * 60 : 0; setTimeout(function () { en.target.classList.add('in'); }, d); io.unobserve(en.target); } }); }, { rootMargin: '0px 0px -12% 0px' });
    rvEls.forEach(function (n) { io.observe(n); });
  } else rvEls.forEach(function (n) { n.classList.add('in'); });
  }
})();

/* =================================================================
   ROUND 17: eased in-page scrolling. Every same-page link glides (700-1000 ms, ease-in-out, offset for the
   sticky header), moves focus to its target, and jumps instantly under reduced motion. "Fewer" collapses
   glide back to their section if it has scrolled above the screen.
   ================================================================= */
(function () {
  var reduceQ = window.matchMedia('(prefers-reduced-motion: reduce)');
  var header = document.querySelector('.site-header');
  var raf = 0, stopUser = null;
  // the phone nav row hangs below the header (absolutely positioned), so the offset is the lowest of the two
  function offset() {
    if (!header) return 16;
    var nav = header.querySelector('.nav'), h = header.offsetHeight;
    if (nav && nav.offsetHeight && getComputedStyle(nav).position === 'absolute' && !header.classList.contains('has-menu')) h += nav.offsetHeight; // upgrade 2026-12-12: the phone nav is now a menu panel
    return h + 16;
  }
  function ease(t) { return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
  function cancel() { if (raf) cancelAnimationFrame(raf); raf = 0; if (stopUser) { ['wheel', 'touchstart', 'keydown'].forEach(function (ev) { window.removeEventListener(ev, stopUser); }); stopUser = null; } }
  function glideTo(y, done, fixedDur) {
    cancel();
    var max = document.documentElement.scrollHeight - innerHeight;
    y = Math.max(0, Math.min(max, Math.round(y)));
    var from = window.scrollY, dist = y - from;
    if (Math.abs(dist) < 2 || reduceQ.matches) { window.scrollTo(0, y); if (done) done(); return; }
    var dur = fixedDur || Math.max(700, Math.min(1000, 600 + Math.abs(dist) * 0.08)), t0 = performance.now();
    stopUser = function () { cancel(); };
    ['wheel', 'touchstart', 'keydown'].forEach(function (ev) { window.addEventListener(ev, stopUser, { passive: true }); });
    var step = function (now) {
      var t = Math.min(1, (now - t0) / dur);
      window.scrollTo(0, from + dist * ease(t));
      if (t < 1) raf = requestAnimationFrame(step); else { cancel(); if (done) done(); }
    };
    raf = requestAnimationFrame(step);
  }
  function focusEl(el) {
    if (!el) return;
    if (!el.matches('a[href], button, input, select, textarea, summary, [tabindex]')) el.setAttribute('tabindex', '-1');
    el.focus({ preventScroll: true });
  }
  window.tvGlideTo = glideTo;

  document.addEventListener('click', function (e) {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    var a = e.target.closest('a[href^="#"]');
    if (!a) return;
    var id = a.getAttribute('href').slice(1);
    if (!id) return;
    var target = document.getElementById(id);
    if (!target) return;
    e.preventDefault();
    var top = id === 'top' ? 0 : target.getBoundingClientRect().top + window.scrollY - offset();
    if (history.pushState) history.pushState(null, '', id === 'top' ? location.pathname + location.search : '#' + id);
    glideTo(top, function () { focusEl(id === 'top' ? document.querySelector('.plate') : target); });
  });

  // round 18b: "Fewer" glides first, then collapses. If the heading is in view, it just collapses where it is.
  // Otherwise the page eases up (about 700 ms) until the heading sits under the header, and only then do the
  // extra items close; they are below the screen by then, so nothing on screen shifts.
  function glideThenCollapse(btn, headSel, anchorSel) {
    if (!btn) return;
    var passing = false;
    document.addEventListener('click', function (e) {
      if (passing || !btn.contains(e.target) || btn.getAttribute('aria-expanded') !== 'true') return;
      // judged by the heading's natural spot (a sticky heading always looks "in view")
      var anchor = document.querySelector(anchorSel), top = anchor.getBoundingClientRect().top;
      if (top >= offset() - 1 && top < innerHeight - 60) return; // heading in view: collapse in place
      e.stopPropagation(); e.preventDefault();
      glideTo(anchor.getBoundingClientRect().top + window.scrollY - offset(), function () {
        passing = true; btn.click(); passing = false;
        btn.focus({ preventScroll: true });
      }, 700);
    }, true);
  }
  // the FAQ side column is sticky on desktop, so its natural top (the grid's top) is the target
  glideThenCollapse(document.querySelector('.q-more-btn'), '#questions .faq-side-h', '#questions .faq-grid');
  glideThenCollapse(document.querySelector('.cmp-more'), '.compare .cmp-h', '.compare .cmp-h');
})();

/* =================================================================
   ROUND 21: helpers around the quote form. Nothing here sends anything.
   1. "Ask about ..." links in Services tick the matching job tile (the glide above does the scrolling).
   2. The town field says whether the crew works there, using the five towns and drive times on this page.
   3. A photo picker with thumbnails; files stay in the browser.
   ================================================================= */
(function () {
  var form = document.getElementById('quote-form');
  if (!form) return;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function byId(id) { return document.getElementById(id); }

  /* ---- 1. service links tick a job tile ---- */
  var jobStatus = byId('job-status');
  document.addEventListener('click', function (e) {
    var a = e.target.closest ? e.target.closest('.svc-ask') : null;
    if (!a) return;
    var box = form.querySelector('.job input[data-job="' + a.getAttribute('data-job') + '"]');
    if (!box) return;
    box.checked = true;
    var tile = box.closest('.job');
    tile.classList.remove('is-pre');
    void tile.offsetWidth; // restart the ring if the same link is used twice
    tile.classList.add('is-pre');
    setTimeout(function () { tile.classList.remove('is-pre'); }, 1700);
    if (jobStatus) jobStatus.textContent = '"' + tile.querySelector('.job-t').textContent + '" is ticked on the quote form.';
  });

  /* ---- 2. town check ---- */
  var town = byId('f-town'), hint = byId('h-town');
  if (town && hint) {
    // minutes match the "Drives from central Wildomar" list on this page
    var SERVED = [
      { n: 'Wildomar', k: ['wildomar'], z: ['92595'], m: 0 },
      { n: 'Lake Elsinore', k: ['lake elsinore', 'elsinore'], z: ['92530', '92532'], m: 9 },
      { n: 'Murrieta', k: ['murrieta', 'murietta', 'murrietta', 'murieta'], z: ['92562', '92563'], m: 13 },
      { n: 'Temecula', k: ['temecula'], z: ['92590', '92591', '92592'], m: 14 },
      { n: 'Canyon Lake', k: ['canyon lake'], z: ['92587'], m: 21 }
    ];
    var NEAR = ['Menifee', 'Sun City', 'Lakeland Village', 'Winchester', 'French Valley', 'Perris', 'Quail Valley', 'Meadowbrook', 'Temescal Valley', 'La Cresta', 'Corona', 'Fallbrook', 'Hemet', 'Rainbow', 'De Luz'];
    var setHint = function (cls, bold, rest) {
      hint.className = 'town-hint' + (cls ? ' ' + cls : '');
      var txt = bold ? bold + ' ' + rest : '';
      if (hint.getAttribute('data-txt') === txt) return; // no repeat announcements
      hint.setAttribute('data-txt', txt);
      hint.textContent = '';
      if (!bold) return;
      var b = document.createElement('b'); b.textContent = bold;
      hint.appendChild(b); hint.appendChild(document.createTextNode(' ' + rest));
    };
    var checkTown = function (final) {
      var v = town.value.toLowerCase().replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim();
      if (!v) return setHint();
      var i, j, s;
      // nearby places first, so "Lakeland Village" is not read as Lake Elsinore
      for (i = 0; i < NEAR.length; i++) {
        if (v.indexOf(NEAR[i].toLowerCase()) > -1) return setHint('is-near', NEAR[i] + ' is just outside the five towns.', 'Ask anyway: the reply will say straight away if the crew can take it.');
      }
      for (i = 0; i < SERVED.length; i++) {
        s = SERVED[i];
        var hit = false;
        for (j = 0; j < s.k.length; j++) if (v.indexOf(s.k[j]) > -1) hit = true;
        for (j = 0; j < s.z.length; j++) if (v.indexOf(s.z[j]) > -1) hit = true;
        if (hit) return setHint('is-yes', 'Yes, the crew works in ' + s.n + '.', s.m ? 'About ' + s.m + ' minutes from home base in Wildomar.' : 'It is home base.');
      }
      if (final && v.length > 2) return setHint('is-near', 'Not one of the five towns on the map.', 'Ask anyway: the reply will say straight away if it is too far.');
      setHint();
    };
    town.addEventListener('input', function () { checkTown(false); });
    town.addEventListener('change', function () { checkTown(true); });
    town.addEventListener('blur', function () { checkTown(true); });
  }

  /* ---- 3. photo picker ---- */
  var input = byId('f-photos'), list = byId('ph-list'), add = byId('ph-add'), phStatus = byId('ph-status');
  if (input && list && add && window.URL && URL.createObjectURL) {
    var MAXP = 4, files = [];
    var say = function (t) { if (phStatus) phStatus.textContent = t; };
    // keep the real input in step with the thumbnails where the browser allows it
    var syncInput = function () {
      try { var dt = new DataTransfer(); files.forEach(function (f) { dt.items.add(f.file); }); input.files = dt.files; } catch (err) { /* older browsers: thumbnails only */ }
    };
    var syncAdd = function () {
      var full = files.length >= MAXP;
      add.hidden = full; input.disabled = full;
      add.querySelector('span').textContent = files.length ? 'Add another' : 'Add photos';
    };
    var removeItem = function (item) {
      var idx = files.indexOf(item);
      if (idx < 0) return;
      files.splice(idx, 1);
      syncInput(); syncAdd();
      say('Removed ' + item.file.name + '. ' + files.length + ' photo' + (files.length === 1 ? '' : 's') + ' left.');
      var next = files[idx] || files[idx - 1];
      if (next) next.li.querySelector('button').focus(); else input.focus();
      var gone = function () { URL.revokeObjectURL(item.url); if (item.li.parentNode) item.li.parentNode.removeChild(item.li); };
      if (reduce) gone(); else { item.li.classList.add('is-out'); setTimeout(gone, 260); }
    };
    input.addEventListener('change', function () {
      var picked = Array.prototype.slice.call(input.files || []).filter(function (f) { return /^image\//.test(f.type); });
      var room = MAXP - files.length, took = picked.slice(0, room);
      took.forEach(function (file) {
        var item = { file: file, url: URL.createObjectURL(file) };
        var li = document.createElement('li'), img = document.createElement('img'), x = document.createElement('button');
        img.src = item.url; img.alt = file.name; img.width = 76; img.height = 76;
        x.type = 'button'; x.className = 'ph-x'; x.setAttribute('aria-label', 'Remove ' + file.name);
        x.innerHTML = '<i><svg viewBox="0 0 12 12" aria-hidden="true"><path d="M2 2l8 8M10 2l-8 8"/></svg></i>';
        x.addEventListener('click', function () { removeItem(item); });
        li.appendChild(img); li.appendChild(x);
        if (!reduce) { li.classList.add('is-new'); requestAnimationFrame(function () { requestAnimationFrame(function () { li.classList.remove('is-new'); }); }); }
        list.appendChild(li);
        item.li = li; files.push(item);
      });
      syncInput(); syncAdd();
      var n = files.length;
      say(!took.length ? (picked.length ? 'Four photos is the limit.' : 'Only image files can be added.')
        : took.length + ' photo' + (took.length === 1 ? '' : 's') + ' added, ' + n + ' in all.' + (picked.length > took.length ? ' Four is the limit, so the rest were left out.' : '') + ' Nothing is uploaded in this mockup.');
    });
  }
})();
