// CP Elite Painting concept: Rive pieces (hero roller that paints the stripe, paint-chip fan in Services).
// Runtime: @rive-app/canvas-lite (MIT), self-hosted in rive/vendor. One local .riv, no scripts.
// Each piece has a drawn SVG poster that stays with JS off, on any load error and under prefers-reduced-motion.
(function () {
  var boxes = [].slice.call(document.querySelectorAll('[data-rive]'));
  if (!boxes.length || !window.fetch || !window.Promise) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  function loadScript(src) {
    return new Promise(function (res, rej) { var s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = rej; document.head.appendChild(s); });
  }
  var ready = null;
  function runtime() {
    if (!ready) ready = Promise.all([loadScript('rive/vendor/rive.js'), fetch('rive/cpe.riv?v=5').then(function (r) { if (!r.ok) throw r; return r.arrayBuffer(); })])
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
  function whenSeen(el, fn, threshold) {
    if (!('IntersectionObserver' in window)) return fn();
    new IntersectionObserver(function (es, io) { es.forEach(function (e) { if (e.isIntersecting) { io.disconnect(); fn(); } }); }, { threshold: threshold || .6 }).observe(el);
  }
  function start(box) {
    var canvas = box.querySelector('canvas');
    runtime().then(function (buf) {
      var r = new rive.Rive({
        buffer: buf, canvas: canvas, artboard: box.dataset.rive, stateMachine: box.dataset.sm,
        autoplay: true, autoBind: true,
        layout: new rive.Layout({ fit: rive.Fit.Contain, alignment: box.dataset.rive === "Roller" ? rive.Alignment.TopLeft : rive.Alignment.Center }),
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
    if (box.dataset.sm === 'Roller') {
      var a = vm.boolean('active');
      setTimeout(function () { whenSeen(box, function () { a.value = true; }, .5); }, 350);
    } else if (box.dataset.sm === 'Fan') {
      var o = vm.boolean('open');
      whenSeen(box, function () { o.value = true; }, .6);
      // the fan closes and re-opens when hovered, like flicking through a chip deck
      var t = 0;
      box.closest('.sec-head').addEventListener('pointerenter', function () { o.value = false; clearTimeout(t); t = setTimeout(function () { o.value = true; }, 420); });
    }
  }
  // Load the runtime only once a piece is actually on screen (keeps the 1.46 MB runtime out of the first load at every width), and never before the page has finished loading (keeps it off the LCP path).
  function go() { boxes.forEach(function (box) { whenNear(box, function () { start(box); }); }); }
  function whenNear(el, fn) {
    if (!('IntersectionObserver' in window)) return fn();
    new IntersectionObserver(function (es, io) { es.forEach(function (e) { if (e.isIntersecting) { io.disconnect(); fn(); } }); }, { rootMargin: '0px 0px -12% 0px' }).observe(el);
  }
  if (document.readyState === 'complete') go(); else window.addEventListener('load', go);
})();
