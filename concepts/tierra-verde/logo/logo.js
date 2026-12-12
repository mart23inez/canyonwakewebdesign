// Animated Tierra Verde logo: @rive-app/canvas-lite 2.58.0, self-hosted in logo/vendor (MIT).
// Poster shows first and stays with JS off or on any load error.
(function () {
  var box = document.querySelector('.rive-logo');
  if (!box) return;
  var canvas = box.querySelector('canvas');
  var motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  function loadScript(src) {
    return new Promise(function (resolve, reject) {
      var s = document.createElement('script'); s.src = src; s.onload = resolve; s.onerror = reject;
      document.head.appendChild(s);
    });
  }
  // Round 4: the backing store is set explicitly to the CSS size x devicePixelRatio, rounded to whole
  // pixels, and re-set when the box or the screen's pixel ratio changes, so the mark is crisp at DPR 1, 2 and 3.
  var r = null;
  function sizeCanvas() {
    if (!r) return;
    // round 9: the layout size (offsetWidth), not the on-screen rect, so the header's scale transform
    // never re-sizes (and so never clears and redraws) the canvas mid-transition
    var cw = canvas.offsetWidth, ch = canvas.offsetHeight;
    if (!cw) return; // hidden (display: none): nothing to size
    var dpr = window.devicePixelRatio || 1;
    var w = Math.round(cw * dpr), h = Math.round(ch * dpr);
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    if (r.resizeToCanvas) r.resizeToCanvas(); else r.resizeDrawingSurfaceToCanvas(dpr);
  }
  function watchDpr() {
    var mq = window.matchMedia('(resolution: ' + (window.devicePixelRatio || 1) + 'dppx)');
    var on = function () { mq.removeEventListener('change', on); sizeCanvas(); watchDpr(); };
    mq.addEventListener('change', on);
  }
  function start() {
    // upgrade B3 (2026-12-13): one shared runtime promise, so the service-medallion loader (logo/icons.js, after the
    // icons .riv is published) never fetches or runs rive.js a second time
    if (!window.__rvRuntimeP) window.__rvRuntimeP = loadScript('logo/vendor/rive.js');
    window.__rvRuntimeP.then(function () {
      rive.RuntimeLoader.setWasmUrl('logo/vendor/rive.wasm');
      rive.RuntimeLoader.setWasmFallbackUrl(null);
      r = new rive.Rive({
        src: 'logo/tierra-verde-logo.riv', canvas: canvas, artboard: 'Lockup', stateMachine: 'Logo',
        autoplay: true, autoBind: true,
        layout: new rive.Layout({ fit: rive.Fit.Contain, alignment: rive.Alignment.Center }),
        onLoad: function () {
          sizeCanvas();
          var vmi = r.viewModelInstance, reduce = vmi && vmi.boolean('prefersReducedMotion');
          if (reduce) { reduce.value = motion.matches; motion.addEventListener('change', function (e) { reduce.value = e.matches; }); }
          requestAnimationFrame(function () { box.classList.add('is-live'); });
        },
        onLoadError: function () {}
      });
      if ('ResizeObserver' in window) new ResizeObserver(sizeCanvas).observe(canvas);
      else window.addEventListener('resize', sizeCanvas);
      watchDpr();
    }).catch(function () {});
  }
  // upgrade 2026-12-12: the runtime (about 1.4 MB) loads on the visitor's first scroll, tap, key or pointer move,
  // so it is not part of the first page load. The poster is the same drawing, so nothing jumps.
  var evs = ['pointerdown', 'pointermove', 'keydown', 'touchstart', 'scroll', 'wheel'], started = false;
  function go() { if (started) return; started = true; evs.forEach(function (e) { window.removeEventListener(e, go, true); }); start(); }
  function arm() { evs.forEach(function (e) { window.addEventListener(e, go, { capture: true, passive: true }); }); }
  if (document.readyState === 'complete') arm(); else window.addEventListener('load', arm);
})();
