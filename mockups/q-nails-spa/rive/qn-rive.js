// Q Nails & Spa concept: Rive pieces (logo mark that draws itself, hero polish bottle that paints a swatch).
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
    if (!ready) ready = Promise.all([loadScript('rive/vendor/rive.js'), fetch('rive/qnails.riv').then(function (r) { if (!r.ok) throw r; return r.arrayBuffer(); })])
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
    if (box.dataset.sm === 'Mark') {
      var play = vm.boolean('play'), hover = vm.boolean('hover');
      setTimeout(function () { play.value = true; }, 250);
      var brand = box.closest('.brand');
      brand.addEventListener('pointerenter', function () { hover.value = true; });
      brand.addEventListener('pointerleave', function () { hover.value = false; });
      brand.addEventListener('focus', function () { hover.value = true; });
      brand.addEventListener('blur', function () { hover.value = false; });
    } else if (box.dataset.sm === 'Icon') {
      // perk icons: Wi-Fi waves light up, steam rises (gentle loop), the check draws on; hovering a card replays it
      var on = vm.boolean('play');
      whenSeen(box, function () { setTimeout(function () { on.value = true; }, 150 + 220 * [].indexOf.call(document.querySelectorAll('.picon'), box)); }, .8);
      var card = box.closest('.perk');
      if (card && box.dataset.rive !== 'Cup' && window.matchMedia('(hover: hover)').matches) card.addEventListener('pointerenter', function () {
        if (!on.value) return;
        on.value = false;
        setTimeout(function () { on.value = true; }, 300);
      });
    } else if (box.dataset.sm === 'Bottle') {
      var a = vm.boolean('active'), busy = false;
      function paint() {
        if (busy) return; busy = true;
        a.value = false;
        requestAnimationFrame(function () { requestAnimationFrame(function () { a.value = true; }); });
        setTimeout(function () { busy = false; }, 4000);
      }
      setTimeout(function () { whenSeen(box, paint, .5); }, 600);
      // hovering the hero photos repaints the swatch, like testing a new shade
      var art = box.closest('.hero-art');
      if (art && window.matchMedia('(hover: hover)').matches) art.addEventListener('pointerenter', paint);
    }
  }
  // the runtime (~1.5 MB) waits for the first sign of a person (scroll, pointer, touch, key) or ~3.5 s of quiet after load,
  // so it never competes with the first paint; the drawn posters cover the gap
  var started = false, evs = ['scroll', 'pointerdown', 'pointermove', 'touchstart', 'keydown', 'wheel'];
  function go() {
    if (started) return; started = true;
    evs.forEach(function (e) { window.removeEventListener(e, go, { passive: true }); });
    boxes.forEach(start);
  }
  function arm() {
    evs.forEach(function (e) { window.addEventListener(e, go, { passive: true }); });
    setTimeout(go, 3500);
  }
  if (document.readyState === 'complete') arm(); else window.addEventListener('load', arm);
})();
