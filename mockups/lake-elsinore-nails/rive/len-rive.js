// Lake Elsinore Nails concept: Rive logo mark (almond nail draws itself, two lake waves ripple in, hover sets them drifting).
// Runtime: @rive-app/canvas-lite (MIT), self-hosted in rive/vendor. One local .riv, no scripts.
// The drawn SVG poster stays with JS off, on any load error and under prefers-reduced-motion.
(function () {
  var boxes = [].slice.call(document.querySelectorAll('[data-rive]'));
  if (!boxes.length || !window.fetch || !window.Promise) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  function loadScript(src) {
    return new Promise(function (res, rej) { var s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = rej; document.head.appendChild(s); });
  }
  var ready = null;
  function runtime() {
    // one runtime per page: shared with rive/len-icons.js (window.__rvRuntimeP), never loaded twice (2026-12-13)
    if (!window.__rvRuntimeP) window.__rvRuntimeP = (window.rive && window.rive.Rive ? Promise.resolve() : loadScript('rive/vendor/rive.js'))
      .then(function () { rive.RuntimeLoader.setWasmUrl('rive/vendor/rive.wasm'); });
    if (!ready) ready = Promise.all([window.__rvRuntimeP, fetch('rive/lenails.riv').then(function (r) { if (!r.ok) throw r; return r.arrayBuffer(); })])
      .then(function (out) { return out[1]; });
    return ready;
  }
  function sizer(canvas, r) {
    return function () {
      var b = canvas.getBoundingClientRect(); if (!b.width) return;
      var d = window.devicePixelRatio || 1, w = Math.round(b.width * d), h = Math.round(b.height * d);
      if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
      r.resizeDrawingSurfaceToCanvas(d);
    };
  }
  function whenSeen(el, fn, threshold) {
    if (!('IntersectionObserver' in window)) return fn();
    new IntersectionObserver(function (es, io) { es.forEach(function (e) { if (e.isIntersecting) { io.disconnect(); fn(); } }); }, { threshold: threshold || .5 }).observe(el);
  }
  function start(box) {
    var canvas = box.querySelector('canvas');
    runtime().then(function (buf) {
      var r = new rive.Rive({
        buffer: buf, canvas: canvas, artboard: box.dataset.rive, stateMachine: box.dataset.sm,
        autoplay: true, autoBind: true,
        layout: new rive.Layout({ fit: rive.Fit.Contain, alignment: rive.Alignment.Center }),
        onLoad: function () {
          var size = sizer(canvas, r); size();
          if ('ResizeObserver' in window) new ResizeObserver(size).observe(canvas); else window.addEventListener('resize', size);
          wire(box, r.viewModelInstance);
          requestAnimationFrame(function () { box.classList.add('is-live'); });
          if ('IntersectionObserver' in window) new IntersectionObserver(function (es) { es.forEach(function (e) { e.isIntersecting ? r.startRendering() : r.stopRendering(); }); }).observe(box);
        },
        onLoadError: function () {}
      });
    }).catch(function () {});
  }
  function wire(box, vm) {
    if (!vm) return;
    var play = vm.boolean('play'), hover = vm.boolean('hover');
    setTimeout(function () { play.value = true; }, 300);
    // hovering or focusing the brand sets the little lake rippling
    var brand = box.closest('.brand');
    function on() { hover.value = true; } function off() { hover.value = false; }
    brand.addEventListener('pointerenter', on); brand.addEventListener('pointerleave', off);
    brand.addEventListener('focus', on); brand.addEventListener('blur', off);
  }
  // Deferred: the SVG poster shows first. The 1.4 MB runtime loads on the first interaction
  // (scroll, touch, pointer, key) or when the browser is idle a few seconds after load,
  // and never on Save-Data or 2G connections.
  var c = navigator.connection;
  if (c && (c.saveData || /2g/.test(c.effectiveType || ''))) return;
  var started = false, evs = ['scroll', 'pointerdown', 'pointermove', 'touchstart', 'keydown', 'wheel'];
  function go() {
    if (started) return; started = true;
    evs.forEach(function (e) { window.removeEventListener(e, go, true); });
    boxes.forEach(function (box) { whenSeen(box, function () { start(box); }, .01); });
  }
  evs.forEach(function (e) { window.addEventListener(e, go, { capture: true, passive: true }); });
  function idle() {
    setTimeout(function () { (window.requestIdleCallback || function (f) { setTimeout(f, 1); })(go, { timeout: 2000 }); }, 4000);
  }
  if (document.readyState === 'complete') idle(); else window.addEventListener('load', idle);
})();
