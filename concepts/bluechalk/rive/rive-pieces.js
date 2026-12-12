// Bluechalk's Rive pieces (r10), all artboards of rive/bluechalk.riv: the logo mark; Feather (a taping knife
// beds tape and feathers a seam away, Services 01); Rake (a flashlight held flat finds a smooth patch in real
// knockdown, Services 02); Steps (the estimate stepper, Home). Story pieces play once in view; hover/focus replays.
// Runtime: @rive-app/canvas-lite 2.58.0, self-hosted in rive/vendor (MIT). Built locally with the Rive CLI;
// the file has no scripts, so it needs no signing.
// - Each piece is <span class="rv" data-rv="Artboard"> holding a poster (img or svg) and a canvas.
//   The poster shows first and stays with JS off, on any load error, and under reduced motion
//   (the runtime is never loaded then, so nothing moves).
// - Pieces start when they come near the viewport (one .riv fetch, shared).
// - Hover AND keyboard focus on the piece's host ([data-rv-host], e.g. a visit step or the logo link)
//   set the artboard's "hover" view-model boolean, so nothing depends on a mouse. A host with the
//   class is-on (the current visit step) keeps it on, so the slider drives the tools too.
// - The canvas backing store is CSS size x devicePixelRatio, re-set on resize and on DPR change.
(function () {
  var pieces = [].slice.call(document.querySelectorAll('.rv[data-rv]'));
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
  // one runtime per page: shared with rive/bc-icons.js (the B3 icons) through window.__rvRuntimeP, so it's never loaded twice
  function runtime() {
    if (!runtimeP) runtimeP = window.__rvRuntimeP || (window.__rvRuntimeP = loadScript('rive/vendor/rive.js').then(function () {
      rive.RuntimeLoader.setWasmUrl('rive/vendor/rive.wasm');
      rive.RuntimeLoader.setWasmFallbackUrl(null);
    }));
    return runtimeP;
  }
  function riv() {
    if (!bufferP) bufferP = fetch('rive/bluechalk.riv').then(function (r) { if (!r.ok) throw r; return r.arrayBuffer(); });
    return bufferP;
  }

  var live = [];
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
          var host = el.closest('[data-rv-host]') || el;
          var over = false;
          var sync = function () { if (p.hover) p.hover.value = over || host.classList.contains('is-on'); };
          var set = function (v) { return function () { over = v; sync(); }; };
          sync();
          if ('MutationObserver' in window) new MutationObserver(sync).observe(host, { attributes: true, attributeFilter: ['class'] });
          host.addEventListener('pointerenter', set(true));
          host.addEventListener('pointerleave', set(false));
          host.addEventListener('focusin', set(true));
          host.addEventListener('focusout', set(false));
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
      // story pieces (data-rv-wait) play once on arrival, so they start only when properly in view
      var iw = new IntersectionObserver(function (entries) {
        entries.forEach(function (e) { if (e.isIntersecting) { iw.unobserve(e.target); start(e.target); } });
      }, { threshold: 0.45 });
      pieces.forEach(function (el) { (el.hasAttribute('data-rv-wait') ? iw : io).observe(el); });
    } else pieces.forEach(start);
    window.addEventListener('resize', function () { live.forEach(sizeCanvas); });
    watchDpr();
  }
  // a reader who switches reduced motion on mid-visit: stop and fall back to the posters
  motion.addEventListener('change', function (e) {
    if (!e.matches) return;
    live.forEach(function (p) { try { p.r.cleanup(); } catch (err) {} p.el.classList.remove('is-live'); });
  });
  // Upgrade 2026-12-12 (weight): the runtime is ~1.4 MB raw (~0.5 MB gzipped), so it no longer rides the
  // first load. The posters show the same artwork; the runtime is fetched on the visitor's first scroll,
  // touch, pointer move or key press, or after 7 s of idle, whichever comes first.
  var armed = false;
  function arm() {
    if (armed) return; armed = true;
    ['scroll', 'pointermove', 'touchstart', 'keydown', 'wheel'].forEach(function (t) { window.removeEventListener(t, arm, true); });
    go();
  }
  function wait() {
    ['scroll', 'pointermove', 'touchstart', 'keydown', 'wheel'].forEach(function (t) { window.addEventListener(t, arm, { capture: true, passive: true }); });
    setTimeout(arm, 7000);
  }
  if (document.readyState === 'complete') wait(); else window.addEventListener('load', wait);
})();
