// Cali Fades concept: Rive pieces (palm-pole logo mark, tall barber pole beside the cut chooser).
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
    if (!ready) ready = Promise.all([loadScript('rive/vendor/rive.js'), fetch('rive/califades.riv').then(function (r) { if (!r.ok) throw r; return r.arrayBuffer(); })])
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
    if (!box.getBoundingClientRect().width) return; // hidden (e.g. the pole on phones)
    runtime().then(function (buf) {
      var r = new rive.Rive({
        buffer: buf, canvas: canvas, artboard: box.dataset.rive, stateMachines: box.dataset.sm,
        autoplay: true, autoBind: true,
        layout: new rive.Layout({ fit: rive.Fit.Contain, alignment: rive.Alignment.Center }),
        onLoad: function () {
          var size = sizer(canvas, r); size();
          if ('ResizeObserver' in window) new ResizeObserver(size).observe(canvas); else window.addEventListener('resize', size);
          wire(box, r.viewModelInstance);
          requestAnimationFrame(function () { box.classList.add('is-live'); box.dataset.riveLive = '1'; });
          if ('IntersectionObserver' in window) new IntersectionObserver(function (es) { es.forEach(function (e) { e.isIntersecting ? r.startRendering() : r.stopRendering(); }); }).observe(box);
        },
        onLoadError: function () {}
      });
    }).catch(function () {});
  }
  // native HTML drives the Rive inputs
  function wire(box, vm) {
    if (!vm) return;
    if (box.dataset.sm === 'Mark') {
      var h = vm.boolean('hover'), host = box.closest('a') || box;
      ['pointerenter', 'focusin'].forEach(function (ev) { host.addEventListener(ev, function () { h.value = true; }); });
      ['pointerleave', 'focusout'].forEach(function (ev) { host.addEventListener(ev, function () { h.value = false; }); });
    } else if (box.dataset.sm === 'Pole') {
      // picking a cut spins the pole up for a moment, then it rolls back to its idle pace
      var f = vm.boolean('fast'), t = 0;
      document.addEventListener('cut:pick', function () { f.value = true; clearTimeout(t); t = setTimeout(function () { f.value = false; }, 1100); });
    }
  }
  var lazy = 'IntersectionObserver' in window ? new IntersectionObserver(function (es, io) {
    es.forEach(function (e) { if (e.isIntersecting) { io.unobserve(e.target); start(e.target); } });
  }, { rootMargin: '300px 0px' }) : null;
  function go() { boxes.forEach(function (b) { if (b.dataset.sm === 'Mark' || !lazy) start(b); else lazy.observe(b); }); }
  if (document.readyState === 'complete') go(); else window.addEventListener('load', go);
})();
