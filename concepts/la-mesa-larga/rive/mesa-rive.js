// La Mesa Larga concept: Rive pieces (header mark: the long table setting itself; salsa chile heat meter; foil pan on the order page).
// Runtime: @rive-app/canvas-lite 2.58.0 (MIT), self-hosted in rive/vendor. One .riv, no scripts (unsigned is correct).
// Every piece has a drawn SVG poster that shows first and stays with JS off, on any load error and under reduced motion.
(function () {
  var boxes = [].slice.call(document.querySelectorAll('[data-rive]'));
  if (!boxes.length || !window.fetch || !window.Promise) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  function loadScript(src) {
    return new Promise(function (res, rej) { var s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = rej; document.head.appendChild(s); });
  }
  var ready = null;
  // round 7 (item 21, Menu/Order lag): canvas-lite builds a hidden high-performance WebGL2 context the moment it loads,
  // only to draw image meshes. This .riv has none (all vector), and that context cost ~1 s of main thread on a cold load
  // (and can wake a laptop's discrete GPU). The runtime's own fallback ("No WebGL support. Image mesh will not be drawn.")
  // is used instead: only that exact hidden-context request is declined; every other getContext call is untouched.
  (function () {
    var gc = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (type, opts) {
      if ((type === 'webgl2' || type === 'webgl') && opts && opts.renderViaOffscreenBackBuffer && opts.powerPreference === 'high-performance' && !this.isConnected) return null;
      return gc.apply(this, arguments);
    };
    var log = console.log;
    console.log = function (m) { if (m === 'No WebGL support. Image mesh will not be drawn.') return; return log.apply(console, arguments); };
  })();
  function runtime() {
    if (!ready) ready = Promise.all([loadScript('rive/vendor/rive.js'), fetch('rive/mesa.riv?v=3').then(function (r) { if (!r.ok) throw r; return r.arrayBuffer(); })])
      .then(function (out) { rive.RuntimeLoader.setWasmUrl('rive/vendor/rive.wasm'); return out[1]; });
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
  function start(box) {
    var canvas = box.querySelector('canvas');
    runtime().then(function (buf) {
      var r = new rive.Rive({
        buffer: buf, canvas: canvas, artboard: box.dataset.rive, stateMachines: box.dataset.sm,
        autoplay: true, autoBind: true,
        layout: new rive.Layout({ fit: rive.Fit.Contain, alignment: rive.Alignment.Center }),
        onLoad: function () {
          var size = sizer(canvas, r); size();
          if ('ResizeObserver' in window) new ResizeObserver(size).observe(canvas); else window.addEventListener('resize', size);
          (function watchDpr() { var mq = matchMedia('(resolution: ' + (window.devicePixelRatio || 1) + 'dppx)'); if (!mq.addEventListener) return; mq.addEventListener('change', function once() { mq.removeEventListener('change', once); size(); watchDpr(); }); })();
          wire(box, r.viewModelInstance);
          requestAnimationFrame(function () { box.classList.add('is-live'); });
          if ('IntersectionObserver' in window) new IntersectionObserver(function (es) { es.forEach(function (e) { e.isIntersecting ? r.startRendering() : r.stopRendering(); }); }).observe(box);
        },
        onLoadError: function () {}
      });
    }).catch(function () {});
  }
  // native HTML drives the Rive inputs, so nothing depends on hover alone
  function wire(box, vm) {
    if (!vm) return;
    var kind = box.dataset.sm;
    if (kind === 'Mark') {
      var hover = vm.boolean('hover'), host = box.closest('a') || box;
      ['pointerenter', 'focus'].forEach(function (ev) { host.addEventListener(ev, function () { hover.value = true; }); });
      ['pointerleave', 'blur'].forEach(function (ev) { host.addEventListener(ev, function () { hover.value = false; }); });
    } else if (kind === 'Chile' || kind === 'Pan') {
      // a one-shot: flip the boolean on, then off before the shot ends so it plays once per change
      var flag = vm.boolean(kind === 'Chile' ? 'pulse' : 'pop'), t = 0, off = 0;
      document.addEventListener(kind === 'Chile' ? 'mesa:heat' : 'mesa:pan', function () {
        clearTimeout(t); clearTimeout(off);
        t = setTimeout(function () { flag.value = true; off = setTimeout(function () { flag.value = false; }, 160); }, kind === 'Pan' ? 120 : 0);
      });
    }
  }
  // round 7 (item 21): the runtime (570 KB JS + 920 KB wasm) waits until the page has loaded and the browser is idle,
  // so it never competes with the first paint or the first scroll; the SVG posters show until then
  // r16 (weight): the runtime (570 KB JS + 920 KB wasm, ~500 KB gzipped) is no longer part of the first load at all.
  // The header mark wakes on the visitor's first scroll, touch, pointer move or key; the chile meter and the foil pan wake
  // when they come near the screen. The drawn SVG posters show until then, so nothing looks different on arrival.
  function once(box) { if (box._riveOn) return; box._riveOn = 1; start(box); }
  var marks = boxes.filter(function (b) { return b.dataset.sm === 'Mark'; });
  var rest = boxes.filter(function (b) { return b.dataset.sm !== 'Mark'; });
  var evs = ['scroll', 'pointermove', 'pointerdown', 'touchstart', 'keydown', 'wheel'];
  function wake() { evs.forEach(function (e) { window.removeEventListener(e, wake, true); }); marks.forEach(once); }
  if (marks.length) evs.forEach(function (e) { window.addEventListener(e, wake, { capture: true, passive: true }); });
  if (rest.length) {
    if ('IntersectionObserver' in window) {
      var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { io.unobserve(e.target); once(e.target); } }); }, { rootMargin: '300px 0px' });
      rest.forEach(function (b) { io.observe(b); });
    } else rest.forEach(once);
  }
})();
