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
  function symbol(p, x, y, r, seed) {
    var s = '', w = p.wash, k = p.sym, i, a, d, sil;
    var vol = function (dd) { return path(dd, 'url(#vol)'); };
    if (k === 'agave' || k === 'aloe') {
      var nO = k === 'aloe' ? 11 : 9, nI = k === 'aloe' ? 7 : 6, wO = k === 'aloe' ? 0.2 : 0.3, wI = wO * 0.9;
      var outer = '', inner = '', ribs = '';
      for (i = 0; i < nO; i++) { a = i / nO * Math.PI * 2 + rnd(seed) * 6; var L1 = r * (0.9 + rnd(seed + i) * 0.1); outer += leaf(x, y, a, r * 0.08, L1, r * wO); ribs += line(x + Math.cos(a) * r * 0.16, y + Math.sin(a) * r * 0.16, x + Math.cos(a) * L1 * 0.84, y + Math.sin(a) * L1 * 0.84, INK, 0.45, ' opacity=".55"'); }
      for (i = 0; i < nI; i++) { a = (i + 0.5) / nI * Math.PI * 2 + rnd(seed) * 6; inner += leaf(x, y, a, r * 0.04, r * 0.58, r * wI * 0.75); }
      s += shadow(outer, r, 0.24);
      s += '<g class="ol">' + path(outer, w, INK, 0.9, ' stroke-linejoin="round"') + '</g>' + vol(outer) + ribs;
      s += path(inner, w, INK, 0.8, ' stroke-linejoin="round" style="filter:brightness(1.07)"');
      if (k === 'aloe' && p.dot) for (i = 0; i < 2; i++) { a = -0.8 + i * 1.3 + rnd(seed + 9); var ex = x + Math.cos(a) * r * 1.05, ey = y + Math.sin(a) * r * 1.05; s += line(x, y, ex, ey, '#6b5a35', 0.6); for (var q = 0; q < 5; q++) s += circ(ex - Math.cos(a) * q * 2.4, ey - Math.sin(a) * q * 2.4, 1.6, p.dot); }
      s += circ(x, y, r * 0.06, INK);
    } else if (k === 'barrel') {
      sil = blob(x, y, r, 18, seed, 1, 1, 0.02);
      s += shadow(sil, r, 0.3) + '<g class="ol">' + path(sil, w, INK, 1.2) + '</g>' + vol(sil);
      for (i = 0; i < 20; i++) { a = i / 20 * Math.PI * 2; s += line(x + Math.cos(a) * r * 0.2, y + Math.sin(a) * r * 0.2, x + Math.cos(a) * r * 0.97, y + Math.sin(a) * r * 0.97, '#7b6a2e', 0.5, ' opacity=".75"'); for (var t = 1; t < 4; t++) s += circ(x + Math.cos(a) * r * (0.28 + t * 0.2), y + Math.sin(a) * r * (0.28 + t * 0.2), 0.55, '#6b5a22'); }
      s += circ(x, y, r * 0.2, '#efe5b8', ' stroke="' + INK + '" stroke-width=".5"');
    } else if (k === 'spoon' || k === 'ocotillo') {
      var n = k === 'spoon' ? 46 : 12, lines = '', tips = '';
      sil = blob(x, y, r * 0.95, 14, seed, 1, 1, 0.08);
      s += shadow(sil, r, k === 'ocotillo' ? 0.4 : 0.24);
      s += path(sil, w, null, 0, ' opacity="' + (k === 'spoon' ? '.65' : '.42') + '"');
      for (i = 0; i < n; i++) {
        a = i / n * Math.PI * 2 + (rnd(seed + i) - 0.5) * (k === 'spoon' ? 0.12 : 0.35);
        var rr = r * (0.82 + rnd(seed + i * 3) * 0.18), x2 = x + Math.cos(a) * rr, y2 = y + Math.sin(a) * rr;
        if (k === 'spoon') lines += line(x + Math.cos(a) * r * 0.1, y + Math.sin(a) * r * 0.1, x2, y2, '#4d6763', 0.55);
        else {
          lines += line(x + Math.cos(a) * r * 0.06, y + Math.sin(a) * r * 0.06, x2, y2, '#4f5f3a', 1.1);
          for (var m = 1; m < 6; m++) { var lx = x + Math.cos(a) * rr * m / 6.2, ly = y + Math.sin(a) * rr * m / 6.2; lines += line(lx, ly, lx + Math.cos(a + 0.9) * 3, ly + Math.sin(a + 0.9) * 3, '#6d8048', 0.5) + line(lx, ly, lx + Math.cos(a - 0.9) * 3, ly + Math.sin(a - 0.9) * 3, '#6d8048', 0.5); }
          if (p.dot) tips += circ(x2, y2, 2, p.dot);
        }
      }
      s += '<g class="ol">' + lines + '</g>' + tips + circ(x, y, r * 0.08, INK);
    } else if (k === 'yucca') {
      sil = blob(x, y, r * 0.92, 14, seed, 1, 1, 0.1);
      s += shadow(sil, r, 0.22) + path(sil, w, null, 0, ' opacity=".5"');
      var yl = '';
      for (i = 0; i < 22; i++) {
        a = i / 22 * Math.PI * 2 + (rnd(seed + i) - 0.5) * 0.25;
        var yr = r * (0.7 + rnd(seed + i * 5) * 0.28), bend = (rnd(seed + i * 2) - 0.5) * 0.5;
        yl += '<path d="M' + P(x + Math.cos(a) * 2, y + Math.sin(a) * 2) + 'Q' + P(x + Math.cos(a + bend) * yr * 0.6, y + Math.sin(a + bend) * yr * 0.6) + ' ' + P(x + Math.cos(a + bend * 0.6) * yr, y + Math.sin(a + bend * 0.6) * yr) + '" stroke="#4f6146" stroke-width="1.05" fill="none" stroke-linecap="round"/>';
      }
      s += '<g class="ol">' + yl + '</g>' + vol(sil);
      for (i = 0; i < 3; i++) { a = -0.6 + i * 1.9 + rnd(seed + 4); var sx2 = x + Math.cos(a) * r * 0.85, sy2 = y + Math.sin(a) * r * 0.85; s += line(x, y, sx2, sy2, '#7a5a3a', 0.6); for (var q2 = 0; q2 < 4; q2++) s += circ(x + Math.cos(a) * r * (0.45 + q2 * 0.13), y + Math.sin(a) * r * (0.45 + q2 * 0.13), 1.5, p.dot, ' stroke="#fff" stroke-width=".3"'); }
      s += circ(x, y, r * 0.07, INK);
    } else if (k === 'grass') {
      sil = blob(x, y, r, 16, seed, 1, 1, 0.08);
      s += shadow(sil, r, 0.22) + path(sil, w, null, 0, ' opacity=".7"') + vol(sil);
      var g = '';
      for (i = 0; i < 52; i++) {
        a = i / 52 * Math.PI * 2 + rnd(seed + i) * 0.1;
        var R = r * (0.72 + rnd(seed + i * 7) * 0.28), cx = x + Math.cos(a + 0.42) * R * 0.55, cy = y + Math.sin(a + 0.42) * R * 0.55;
        g += '<path d="M' + P(x + Math.cos(a) * 2, y + Math.sin(a) * 2) + 'Q' + P(cx, cy) + ' ' + P(x + Math.cos(a) * R, y + Math.sin(a) * R) + '" stroke="#5e6234" stroke-width=".55" fill="none" stroke-linecap="round"/>';
      }
      s += '<g class="ol">' + g + '</g>';
    } else if (k === 'shrub') {
      sil = scallop(x, y, r, Math.max(8, Math.round(r / 3.2)), seed);
      s += shadow(sil, r, 0.26) + '<g class="ol">' + path(sil, w, INK, 1.1, ' stroke-linejoin="round"') + '</g>' + vol(sil);
      s += path(scallop(x, y, r * 0.58, 7, seed + 3), 'none', INK, 0.5, ' opacity=".35"');
      for (i = 0; i < 6; i++) { a = i / 6 * Math.PI * 2 + rnd(seed + 2); s += line(x, y, x + Math.cos(a) * r * 0.46, y + Math.sin(a) * r * 0.46, INK, 0.45, ' opacity=".4"'); }
      if (p.dot) for (i = 0; i < Math.round(r * 0.9); i++) { a = rnd(seed + i * 5) * Math.PI * 2; var dr = r * (0.2 + rnd(seed + i * 11) * 0.68); s += circ(x + Math.cos(a) * dr, y + Math.sin(a) * dr, 1.5, p.dot, ' stroke="#fff" stroke-width=".35"'); }
      s += circ(x, y, 1.4, INK);
    } else if (k === 'flower') {
      sil = scallop(x, y, r, 7, seed);
      s += shadow(sil, r, 0.16) + '<g class="ol">' + path(sil, w, INK, 0.8) + '</g>' + vol(sil);
      for (i = 0; i < 9; i++) { a = i / 9 * Math.PI * 2 + rnd(seed); s += circ(x + Math.cos(a) * r * 0.6, y + Math.sin(a) * r * 0.6, Math.max(1.3, r * 0.17), p.dot, ' stroke="#fff" stroke-width=".4"'); }
      s += circ(x, y, Math.max(1.2, r * 0.16), p.dot);
    } else if (k === 'ground') {
      sil = blob(x, y, r, 11, seed, 1.3, 0.8, 0.16);
      s += shadow(sil, r, 0.08) + '<g class="ol">' + path(sil, w, INK, 0.6, ' stroke-dasharray="2.5 1.8"') + '</g>' + vol(sil);
      for (i = 0; i < Math.round(r * 2.2); i++) {
        a = rnd(seed + i) * Math.PI * 2; var gr = r * Math.sqrt(rnd(seed + i * 3)) * 0.85, gx = x + Math.cos(a) * gr * 1.3, gy = y + Math.sin(a) * gr * 0.8;
        if (p.dot) s += circ(gx, gy, 1.2, p.dot, ' opacity=".9"');
        else { var b = rnd(seed + i * 9) * Math.PI; s += line(gx, gy, gx + Math.cos(b) * 2.6, gy + Math.sin(b) * 2.6, '#47727a', 0.7); }
      }
    } else if (k === 'vine') {
      // trained along the house wall: a band of foliage with bracts, trunk at the base
      var vd = blob(x, y, r, 16, seed, 1, 0.3, 0.1);
      s += shadow(vd, r, 0.06) + '<g class="ol">' + path(vd, w, INK, 0.9) + '</g>' + vol(vd);
      s += path(scallop(x, y, r * 0.9, 12, seed + 1, 0.26), 'none', INK, 0.45, ' opacity=".4"');
      for (i = 0; i < 26; i++) { var vx = x + (rnd(seed + i) - 0.5) * r * 1.7, vy = y + (rnd(seed + i * 4) - 0.5) * r * 0.42; s += circ(vx, vy, 1.6, p.dot, ' stroke="#fff" stroke-width=".35"'); }
      s += circ(x, y + r * 0.24, 2.2, '#6b5038', ' stroke="' + INK + '" stroke-width=".6"');
    } else if (k === 'pads') {
      var pads = '', ar = '';
      var list2 = [[0, 0, 0.34, 0.27, 0.3]];
      for (i = 0; i < 6; i++) { a = i / 6 * Math.PI * 2 + rnd(seed) ; list2.push([Math.cos(a) * r * 0.55, Math.sin(a) * r * 0.55, 0.3 + rnd(seed + i) * 0.06, 0.22, a]); }
      list2.forEach(function (pd, j) {
        var px = x + pd[0], py = y + pd[1], rx = r * pd[2], ry = r * pd[3], rot = pd[4] * 180 / Math.PI;
        var e = '<ellipse cx="' + f(px) + '" cy="' + f(py) + '" rx="' + f(rx) + '" ry="' + f(ry) + '" transform="rotate(' + f(rot) + ' ' + f(px) + ' ' + f(py) + ')"';
        pads += e + ' fill="' + w + '" stroke="' + INK + '" stroke-width=".9"/>' + e + ' fill="url(#vol)"/>';
        for (var u = -1; u <= 1; u++) for (var v = -1; v <= 1; v += 2) { var ox = u * rx * 0.45, oy = v * ry * 0.35, cr = Math.cos(pd[4]), sr = Math.sin(pd[4]); ar += circ(px + ox * cr - oy * sr, py + ox * sr + oy * cr, 0.7, '#5a5a2a'); }
      });
      sil = blob(x, y, r * 0.9, 12, seed, 1, 1, 0.12);
      s += shadow(sil, r, 0.3) + '<g class="ol">' + pads + '</g>' + ar;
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
  function baseSketch() {
    var s = '<defs>' +
      '<filter id="soft" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="1.6"/></filter>' +
      '<radialGradient id="vol" cx=".34" cy=".3" r=".75"><stop offset="0" stop-color="#fff" stop-opacity=".5"/><stop offset=".55" stop-color="#fff" stop-opacity=".06"/><stop offset="1" stop-color="#1d2a20" stop-opacity=".18"/></radialGradient>' +
      '<linearGradient id="rock" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ddd7c9"/><stop offset="1" stop-color="#a59f90"/></linearGradient>' +
      '<pattern id="hatch" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><path d="M0 0V7" stroke="#26322a" stroke-width=".45" opacity=".45"/></pattern>' +
      '<clipPath id="bedclip"><path d="M0 58H760V' + 400 + 'H0Z"/></clipPath>' +
      '</defs>';
    // ground: decomposed granite, an even stipple in three sizes
    s += '<rect x="0" y="58" width="760" height="350" fill="#ebe0c8"/>';
    var st = '';
    for (var gy = 62; gy < 404; gy += 7) for (var gx = 2; gx < 760; gx += 7) {
      var h = gx * 7.13 + gy * 3.71, jx = (rnd(h) - 0.5) * 6, jy = (rnd(h + 1) - 0.5) * 6, rr = rnd(h + 2);
      st += '<circle cx="' + f(gx + jx) + '" cy="' + f(gy + jy) + '" r="' + (rr > 0.93 ? 1.4 : rr > 0.6 ? 0.85 : 0.5) + '"/>';
    }
    s += '<g fill="#a48c63" opacity=".55" clip-path="url(#bedclip)">' + st + '</g>';
    // dry creek of river cobbles across the front of the bed
    var cpts = [], cobbles = '';
    for (var i = 0; i <= 12; i++) { var cx = i / 12 * 600, cy = 368 + Math.sin(i * 0.9 + 0.6) * 10; cpts.push([cx, cy]); }
    var creekTop = cpts.map(function (q) { return [q[0], q[1] - 16 - rnd(q[0]) * 4]; }), creekBot = cpts.map(function (q) { return [q[0], q[1] + 14 + rnd(q[0] + 3) * 4]; }).reverse();
    s += path(smooth(creekTop.concat(creekBot)).replace(/Z$/, 'Z'), '#dcd8cd', null, 0, ' opacity=".9"');
    for (var c = 0; c < 150; c++) {
      var t = rnd(c * 3.3), x0 = t * 600, base = 368 + Math.sin(t * 12 * 0.9 + 0.6) * 10, yy = base + (rnd(c * 5.1) - 0.5) * 30;
      if (x0 > 470 && x0 < 545) continue; // the boulders sit in the creek here
      var rx = 3 + rnd(c * 7.7) * 4.6, ry = rx * (0.62 + rnd(c) * 0.25), rot = rnd(c * 2.2) * 180;
      cobbles += '<ellipse cx="' + f(x0 + 1) + '" cy="' + f(yy + 1) + '" rx="' + f(rx) + '" ry="' + f(ry) + '" transform="rotate(' + f(rot) + ' ' + f(x0 + 1) + ' ' + f(yy + 1) + ')" fill="#1d2a20" opacity=".16"/>' +
        '<ellipse cx="' + f(x0) + '" cy="' + f(yy) + '" rx="' + f(rx) + '" ry="' + f(ry) + '" transform="rotate(' + f(rot) + ' ' + f(x0) + ' ' + f(yy) + ')" fill="' + ['#cfc8b8', '#bdb6a6', '#d8d2c4', '#a9a394'][c % 4] + '" stroke="' + INK + '" stroke-width=".45" stroke-opacity=".6"/>';
    }
    s += '<g>' + cobbles + '</g>';
    // steel edging along the front of the bed (a thin double line)
    s += '<path d="M0 404H606M654 404H760" stroke="' + INK + '" stroke-width="1.3"/><path d="M0 407H606M654 407H760" stroke="#9a4b2a" stroke-width="1.1"/>';
    // sidewalk with control joints
    s += '<rect x="0" y="410" width="760" height="60" fill="#e4e1d8"/><path d="M0 410H760" stroke="' + INK + '" stroke-width="1.3"/>';
    for (var sj = 64; sj < 760; sj += 64) s += line(sj, 410, sj, 470, INK, 0.45, ' opacity=".5"');
    // front walk to the door, joints every 4 ft
    s += '<rect x="606" y="72" width="48" height="338" fill="#e4e1d8" stroke="' + INK + '" stroke-width="1.3"/>';
    for (var wj = 120; wj < 410; wj += 48) s += line(606, wj, 654, wj, INK, 0.45, ' opacity=".55"');
    s += '<rect x="596" y="58" width="68" height="16" fill="#dcd8cc" stroke="' + INK + '" stroke-width="1.3"/>';
    // the house: hatched interior, solid wall poché, windows and a door swing
    s += '<rect x="0" y="0" width="760" height="58" fill="#ddd8ca"/><rect x="0" y="0" width="760" height="50" fill="url(#hatch)"/>';
    s += '<path d="M0 50H120M210 50H360M450 50H612M652 50H760" stroke="' + INK + '" stroke-width="0"/>';
    s += '<rect x="0" y="50" width="760" height="8" fill="#2b332c"/>';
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
    if (cap) cap.innerHTML = 'Photo: ' + esc(v.cap) + '. <a href="' + v.page + '" target="_blank" rel="noopener">' + esc(v.by) + ', ' + esc(v.lic) + '</a>, via Wikimedia Commons. Shown for the area, not a Tierra Verde job.';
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
    var qAll = $$('.qtag', qList), qOpen = false;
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
