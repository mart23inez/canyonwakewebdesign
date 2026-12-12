// Canyon Wake's Rive pieces: the logo mark (Derick's emblem since 2026-12-09, round 11), the wake under "Lake Elsinore." and three
// moneymaker icons (tag, cup, palette), all artboards of rive/canyonwake.riv.
// Source: canyonwake-rive/scene.rml (kept outside the repo, in Derick's notes folder).
// Runtime: @rive-app/canvas-lite 2.58.0, self-hosted in rive/vendor (MIT licence, Rive Inc.).
// Built locally with the Rive CLI; the file has no scripts, so it needs no signing.
// - Each piece is <span class="rv" data-rv="Artboard"> holding an inline SVG poster and a canvas.
//   The poster stays with JS off, on any load error, and under reduced motion (the runtime is
//   never loaded then, so nothing moves).
// - Pieces start when they come near the viewport (one .riv fetch, shared).
// - Hover AND keyboard focus on the host ([data-rv-host]) set the artboard's "hover" boolean.
// - The canvas backing store is CSS size x devicePixelRatio, re-set on resize.
(function () {
  var pieces = [].slice.call(document.querySelectorAll('.rv[data-rv]'));
  if (!pieces.length) return;
  var motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  if (motion.matches) return;

  var bufferP = null, runtimeP = null, live = [];
  function loadScript(src) {
    return new Promise(function (resolve, reject) {
      var s = document.createElement('script'); s.src = src; s.onload = resolve; s.onerror = reject;
      document.head.appendChild(s);
    });
  }
  // the runtime promise is shared with rive-icons.js (window.__rvRuntimeP), so rive.js is fetched and run once
  function runtime() {
    if (!runtimeP) runtimeP = window.__rvRuntimeP || (window.__rvRuntimeP = loadScript('rive/vendor/rive.js').then(function () {
      rive.RuntimeLoader.setWasmUrl('rive/vendor/rive.wasm');
      if (rive.RuntimeLoader.setWasmFallbackUrl) rive.RuntimeLoader.setWasmFallbackUrl(null);
    }));
    return runtimeP;
  }
  function riv() {
    if (!bufferP) bufferP = fetch('rive/canyonwake.riv?v=r12').then(function (r) { if (!r.ok) throw r; return r.arrayBuffer(); });
    return bufferP;
  }
  function sizeCanvas(p) {
    if (!p.r) return;
    var rect = p.canvas.getBoundingClientRect();
    if (!rect.width) return;
    var dpr = window.devicePixelRatio || 1;
    var w = Math.round(rect.width * dpr), h = Math.round(rect.height * dpr);
    if (p.canvas.width !== w || p.canvas.height !== h) { p.canvas.width = w; p.canvas.height = h; }
    p.r.resizeDrawingSurfaceToCanvas(dpr);
  }
  function start(el) {
    if (el.dataset.rvState) return;
    el.dataset.rvState = 'loading';
    var canvas = el.querySelector('canvas');
    var p = { el: el, canvas: canvas, r: null };
    Promise.all([runtime(), riv()]).then(function (res) {
      var fit = el.dataset.rv === 'Wake' ? rive.Fit.Fill : rive.Fit.Contain;
      p.r = new rive.Rive({
        buffer: res[1].slice(0), canvas: canvas, artboard: el.dataset.rv, stateMachine: 'Main',
        autoplay: true, autoBind: true,
        layout: new rive.Layout({ fit: fit, alignment: rive.Alignment.Center }),
        onLoad: function () {
          sizeCanvas(p);
          var vmi = p.r.viewModelInstance;
          var hover = vmi && vmi.boolean('hover');
          var host = el.closest('[data-rv-host]') || el;
          var set = function (v) { return function () { if (hover) hover.value = v; }; };
          host.addEventListener('pointerenter', set(true));
          host.addEventListener('pointerleave', set(false));
          host.addEventListener('focusin', set(true));
          host.addEventListener('focusout', set(false));
          live.push(p);
          // Round 6 (perf): a piece renders only while it is on screen and the tab is visible, and it
          // rests (holds its last frame) 5 s after it came into view or was last hovered. Hover wakes it.
          p.onScreen = true; p.hot = false; p.awake = true; p.rest = 0;
          p.sync = function () {
            var run = p.onScreen && !document.hidden && (p.hot || p.awake);
            if (run && p.paused !== false) { p.r.play(); p.paused = false; }
            else if (!run && p.paused !== true) { p.r.pause(); p.paused = true; }
          };
          p.wake = function () { p.awake = true; clearTimeout(p.rest); p.rest = setTimeout(function () { p.awake = false; p.sync(); }, 5000); p.sync(); };
          var heat = function (v) { return function () { p.hot = v; if (!v) p.wake(); else p.sync(); }; };
          host.addEventListener('pointerenter', heat(true)); host.addEventListener('focusin', heat(true));
          host.addEventListener('pointerleave', heat(false)); host.addEventListener('focusout', heat(false));
          p.wake();
          if ('IntersectionObserver' in window) new IntersectionObserver(function (es) { var on = es[es.length - 1].isIntersecting; if (on && !p.onScreen) { p.onScreen = true; p.wake(); } else { p.onScreen = on; p.sync(); } }).observe(el);
          document.addEventListener('visibilitychange', p.sync);
          requestAnimationFrame(function () { el.classList.add('is-live'); el.dataset.rvState = 'live'; });
          if ('ResizeObserver' in window) new ResizeObserver(function () { sizeCanvas(p); }).observe(canvas);
        },
        onLoadError: function () { el.dataset.rvState = 'error'; }
      });
    }).catch(function () { el.dataset.rvState = 'error'; });
  }
  function go() {
    if ('IntersectionObserver' in window) {
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (e) { if (e.isIntersecting) { io.unobserve(e.target); start(e.target); } });
      }, { rootMargin: '300px 0px' });
      pieces.forEach(function (el) { io.observe(el); });
    } else pieces.forEach(start);
  }
  motion.addEventListener('change', function (e) {
    if (!e.matches) return;
    live.forEach(function (p) { try { p.r.cleanup(); } catch (err) {} p.el.classList.remove('is-live'); });
  });
  // Start after the page has loaded AND the browser is idle, so the runtime never delays the first paint of the hero text.
  function later() { if ('requestIdleCallback' in window) requestIdleCallback(go, { timeout: 2500 }); else setTimeout(go, 1200); }
  if (document.readyState === 'complete') later(); else window.addEventListener('load', later);
})();
