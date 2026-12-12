// Juniper House Rive pieces: the logo (sprig and berries), the level meter in the hero card and the flip seat
// on the seat-map ticket, all artboards of rive/juniper.riv. JHRive.set(name, bool) lets the page drive a piece.
// Runtime: @rive-app/canvas-lite 2.58.0, self-hosted in rive/vendor (MIT). Built locally with the Rive CLI;
// the file has no scripts, so it needs no signing.
// - Each piece is <span class="rv" data-rv="Artboard"> holding a poster (img or svg) and a canvas.
//   The poster shows first and stays with JS off, on any load error, and under reduced motion
//   (the runtime is never loaded then, so nothing moves).
// - Pieces start when they come near the viewport (one .riv fetch, shared).
// - Hover AND keyboard focus on the piece's host ([data-rv-host], e.g. a photo tile or the logo link)
//   set the artboard's "hover" view-model boolean, so nothing depends on a mouse.
// - The canvas backing store is CSS size x devicePixelRatio, re-set on resize and on DPR change.
(function () {
  var live = [];
  var pieces = [].slice.call(document.querySelectorAll('.rv[data-rv]'));
  // page-driven state: JHRive.set('Seat', true) flips the seat down; remembered until the piece is live
  var wanted = {};
  window.JHRive = { set: function (name, v) { wanted[name] = v; live.forEach(function (p) { if (p.el.dataset.rv === name && p.hover) p.hover.value = v; }); } };
  if (!pieces.length) return;
  var motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  if (motion.matches) return; // posters only

  var bufferP = null, runtimeP = null;
  function loadScript(src) {
    return new Promise(function (resolve, reject) {
      var s = document.createElement('script'); s.src = src; s.onload = resolve; s.onerror = reject;
      document.head.appendChild(s);
    });
  }
  // one runtime per page (2026-12-13): shared with rive/jh-icons.js through window.__rvRuntimeP, never loaded twice
  function runtime() {
    if (!runtimeP) runtimeP = window.__rvRuntimeP || (window.__rvRuntimeP = (window.rive && window.rive.Rive ? Promise.resolve() : loadScript('rive/vendor/rive.js')).then(function () {
      rive.RuntimeLoader.setWasmUrl('rive/vendor/rive.wasm');
      rive.RuntimeLoader.setWasmFallbackUrl(null);
    }));
    return runtimeP;
  }
  function riv() {
    if (!bufferP) bufferP = fetch('rive/juniper.riv').then(function (r) { if (!r.ok) throw r; return r.arrayBuffer(); });
    return bufferP;
  }

  function sizeCanvas(p) {
    if (!p.r) return;
    var rect = p.canvas.getBoundingClientRect();
    if (!rect.width) return;
    var dpr = window.devicePixelRatio || 1;
    var w = Math.round(rect.width * dpr), h = Math.round(rect.height * dpr);
    if (p.canvas.width !== w || p.canvas.height !== h) { p.canvas.width = w; p.canvas.height = h; }
    if (p.r.resizeToCanvas) p.r.resizeToCanvas(); else p.r.resizeDrawingSurfaceToCanvas(dpr);
  }
  function watchDpr() {
    var mq = window.matchMedia('(resolution: ' + (window.devicePixelRatio || 1) + 'dppx)');
    var on = function () { mq.removeEventListener('change', on); live.forEach(sizeCanvas); watchDpr(); };
    mq.addEventListener('change', on);
  }

  function start(el) {
    if (el.dataset.rvState) return;
    el.dataset.rvState = 'loading';
    var canvas = el.querySelector('canvas');
    var p = { el: el, canvas: canvas, r: null, hover: null };
    Promise.all([runtime(), riv()]).then(function (res) {
      p.r = new rive.Rive({
        buffer: res[1].slice(0), canvas: canvas, artboard: el.dataset.rv, stateMachine: 'Main',
        autoplay: true, autoBind: true,
        layout: new rive.Layout({ fit: rive.Fit.Contain, alignment: rive.Alignment.Center }),
        onLoad: function () {
          sizeCanvas(p);
          var vmi = p.r.viewModelInstance;
          p.hover = vmi && vmi.boolean('hover');
          if (el.dataset.rv in wanted && p.hover) p.hover.value = wanted[el.dataset.rv];
          var host = el.closest('[data-rv-host]');
          if (host) {
          var set = function (v) { return function () { if (p.hover) p.hover.value = v; }; };
          host.addEventListener('pointerenter', set(true));
          host.addEventListener('pointerleave', set(false));
          host.addEventListener('focusin', set(true));
          host.addEventListener('focusout', set(false));
          }
          live.push(p);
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
    window.addEventListener('resize', function () { live.forEach(sizeCanvas); });
    watchDpr();
  }
  // a reader who switches reduced motion on mid-visit: stop and fall back to the posters
  motion.addEventListener('change', function (e) {
    if (!e.matches) return;
    live.forEach(function (p) { try { p.r.cleanup(); } catch (err) {} p.el.classList.remove('is-live'); });
  });
  // upgrade 2026-12-12: the runtime (about 1.4 MB raw) waits for the visitor's first scroll, touch, pointer move
  // or key press, or 8 s of quiet, so it is not part of the first load. The drawn posters are on screen meanwhile.
  var armed = false, evs = ['scroll', 'pointermove', 'pointerdown', 'touchstart', 'keydown', 'wheel'];
  function arm() {
    if (armed) return; armed = true;
    evs.forEach(function (n) { window.removeEventListener(n, arm, true); });
    go();
  }
  function wait() {
    evs.forEach(function (n) { window.addEventListener(n, arm, { capture: true, passive: true }); });
    setTimeout(arm, 8000);
  }
  if (document.readyState === 'complete') wait(); else window.addEventListener('load', wait);
})();
