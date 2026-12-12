// Shoreline Coffee House icon motion (upgrade section B3, 2026-12-13): 13 small Rive marks in three sets, one artboard
// each in rive/shoreline-icons.riv (source: chatgpt-handoffs/shoreline/rive-icons/scene.rml), separate from shoreline.riv.
//   About promises: ValCup ValLake ValLaptop ValReceipt · Work glance list: GlWifi GlOutlet GlQuiet GlPatio
//   Work "How loud it gets": ClkSun Clk1 Clk2 Clk3 Clk4
// Personality "café, warm and soft": a part lifts like steam, settles like a cup, a clock hand ticks. No idle loops.
// Recipe: chatgpt-handoffs/RIVE-ICONS-TEMPLATE.md.
// - Markup: <span class="sl-rvi" data-rvi="ValCup"><svg ...poster...></svg></span>. The poster IS the rest frame
//   (pixel-checked), so it stays as-is with JS off, on any error, under reduced motion and until the .riv is published.
// - Shares the one self-hosted runtime (rive/vendor/rive.js, @rive-app/canvas-lite) with shoreline-rive.js through
//   window.__rvRuntimeP: never loaded twice. It also waits for the same gate (first scroll, tap, key or pointer move,
//   or 4 s after load), then idle, so it never competes with the first screen.
// - The canvas is laid exactly over the poster svg's CONTENT box (the About coaster and the clock face are CSS
//   padding/background on the svg), so tiles stay as drawn and nothing changes size (no shift). Positions are divided
//   by the host's CSS transform scale, so a reveal in progress (.rv press) doesn't skew them.
// - The slot gets the .rvi class (and counts as a Rive piece) only once this loader has taken it on.
// - Loads only for icons near the viewport; "seen" is set once at half visible (entrance plays once), staggered
//   0/60/100/130/150 ms per batch; hover or focus on the whole row (promise, list item, noise row) sets "hover".
// - An instance only renders while it has something to play: it pauses 700 ms after the last change.
(function () {
  var els = [].slice.call(document.querySelectorAll('[data-rvi]'));
  if (!els.length || !window.fetch || !window.Promise) return;
  var motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  if (motion.matches) return;
  var RIV = 'rive/shoreline-icons.riv?v=i1', SRC = 'rive/vendor/rive.js', fileP = null, live = [];
  function runtime() {
    if (!window.__rvRuntimeP) window.__rvRuntimeP = (window.rive && window.rive.Rive ? Promise.resolve() : new Promise(function (ok, no) {
      var s = document.querySelector('script[src="' + SRC + '"]');
      if (!s) { s = document.createElement('script'); s.src = SRC; document.head.appendChild(s); }
      s.addEventListener('load', ok); s.addEventListener('error', no);
    })).then(function () { rive.RuntimeLoader.setWasmUrl('rive/vendor/rive.wasm'); });
    return window.__rvRuntimeP;
  }
  function file() {
    if (!fileP) fileP = runtime().then(function () { return fetch(RIV); }).then(function (r) { if (!r.ok) throw r; return r.arrayBuffer(); })
      .then(function (buf) {
        if (!rive.RiveFile) return { buffer: buf };
        var f = new rive.RiveFile({ buffer: buf });
        return f.init().then(function () { return { riveFile: f }; }, function () { return { buffer: buf }; });
      });
    return fileP;
  }
  // The canvas covers exactly the poster svg's content box, in the host's own (untransformed) CSS pixels.
  function place(p) {
    var h = p.el.getBoundingClientRect(), b = p.svg.getBoundingClientRect(), cs = getComputedStyle(p.svg);
    var k = p.el.offsetWidth ? h.width / p.el.offsetWidth : 1; if (!k) return;
    var pl = parseFloat(cs.paddingLeft) || 0, pt = parseFloat(cs.paddingTop) || 0, pr = parseFloat(cs.paddingRight) || 0, pb = parseFloat(cs.paddingBottom) || 0;
    var x = (b.left - h.left) / k + pl, y = (b.top - h.top) / k + pt, w = b.width / k - pl - pr, hh = b.height / k - pt - pb;
    if (w <= 0 || hh <= 0) return;
    // snap to whole device pixels (position and size), so the bitmap is never resampled: a 37.6 px clock face would
    // otherwise be drawn at 38 device px and scaled, and a fractional left edge blurs every stroke
    var dpr = window.devicePixelRatio || 1, W = Math.round(w * dpr), H = Math.round(hh * dpr);
    var ax = b.left + (x - (b.left - h.left) / k) * k, ay = b.top + (y - (b.top - h.top) / k) * k; // content box, viewport px
    x += (Math.round((ax + (w - W / dpr) / 2) * dpr) / dpr - ax) / k; y += (Math.round((ay + (hh - H / dpr) / 2) * dpr) / dpr - ay) / k;
    w = W / dpr; hh = H / dpr;
    var c = p.canvas.style; c.left = x + 'px'; c.top = y + 'px'; c.width = w + 'px'; c.height = hh + 'px';
    if (p.canvas.width !== W || p.canvas.height !== H) { p.canvas.width = W; p.canvas.height = H; }
    if (p.r) p.r.resizeDrawingSurfaceToCanvas(dpr);
  }
  function start(el) {
    if (el.dataset.rviState) return; el.dataset.rviState = 'loading'; el.classList.add('rvi');
    var svg = el.querySelector('svg'), canvas = document.createElement('canvas');
    canvas.setAttribute('aria-hidden', 'true'); el.appendChild(canvas);
    var p = { el: el, svg: svg, canvas: canvas, r: null, timer: 0 };
    el._rvi = p; place(p);
    p.wake = function () { if (!p.r) return; p.r.play(); clearTimeout(p.timer); p.timer = setTimeout(function () { p.r.pause(); }, 700); };
    // the stagger is applied when "seen" is set (not before start), so icons that finish loading together still step
    p.see = function () { if (!p.seen) { p.pendingSeen = true; return; } if (p.seen.value || p.seeT) return;
      p.seeT = setTimeout(function () { place(p); p.seen.value = true; p.wake(); }, p.delay || 0); };
    function fail() { el.dataset.rviState = 'error'; el.classList.remove('rvi', 'is-live'); canvas.remove(); }
    file().then(function (src) {
      var opt = { canvas: canvas, artboard: el.dataset.rvi, stateMachine: 'Main', autoplay: true, autoBind: true,
        layout: new rive.Layout({ fit: rive.Fit.Contain, alignment: rive.Alignment.Center }),
        onLoad: function () {
          var vm = p.r.viewModelInstance; place(p);
          var hover = vm && vm.boolean('hover'); p.seen = vm && vm.boolean('seen');
          var host = el.closest('.value, li, .noise-row') || el;
          var set = function (v) { return function () { if (hover && hover.value !== v) { hover.value = v; p.wake(); } }; };
          host.addEventListener('pointerenter', set(true)); host.addEventListener('pointerleave', set(false));
          host.addEventListener('focusin', set(true)); host.addEventListener('focusout', set(false));
          live.push(p);
          requestAnimationFrame(function () { requestAnimationFrame(function () { el.classList.add('is-live'); el.dataset.rviState = 'live'; }); });
          if ('ResizeObserver' in window) new ResizeObserver(function () { place(p); }).observe(svg);
          if (p.pendingSeen) p.see();
          p.wake();
        },
        onLoadError: fail
      };
      for (var k in src) opt[k] = src[k];
      p.r = new rive.Rive(opt);
    }).catch(fail);
  }
  var GAPS = [0, 60, 100, 130, 150];
  function go() {
    if (!('IntersectionObserver' in window)) return;
    var near = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { near.unobserve(e.target); start(e.target); } }); }, { rootMargin: '200px 0px' });
    var seen = new IntersectionObserver(function (es) {
      var n = 0;
      es.forEach(function (e) {
        if (!e.isIntersecting) return; seen.unobserve(e.target);
        var el = e.target, d = GAPS[Math.min(n++, GAPS.length - 1)];
        if (!el._rvi) start(el); el._rvi.delay = d; el._rvi.see();
      });
    }, { threshold: 0.5 });
    els.forEach(function (el) { near.observe(el); seen.observe(el); });
  }
  if (motion.addEventListener) motion.addEventListener('change', function (e) {
    if (!e.matches) return;
    live.forEach(function (p) { try { p.r.cleanup(); } catch (err) {} p.el.classList.remove('rvi', 'is-live'); p.canvas.remove(); });
  });
  // same gate as shoreline-rive.js: the first scroll, tap, key or pointer move, or 4 s after load; then idle
  var went = false, evs = ['scroll', 'pointermove', 'pointerdown', 'keydown', 'touchstart'];
  function later() { if ('requestIdleCallback' in window) requestIdleCallback(go, { timeout: 2500 }); else setTimeout(go, 1200); }
  function kick() { if (went) return; went = true; evs.forEach(function (e) { window.removeEventListener(e, kick); }); later(); }
  function arm() { evs.forEach(function (e) { window.addEventListener(e, kick, { passive: true, once: true }); }); setTimeout(kick, 4000); }
  if (document.readyState === 'complete') arm(); else window.addEventListener('load', arm);
})();
