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
  function runtime() {
    if (!ready) ready = Promise.all([loadScript('rive/vendor/rive.js'), fetch('rive/mesa.riv').then(function (r) { if (!r.ok) throw r; return r.arrayBuffer(); })])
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
  boxes.forEach(start);
})();
