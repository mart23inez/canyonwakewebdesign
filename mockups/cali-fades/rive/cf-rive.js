// Cali Fades concept: Rive pieces (roundel logo with crossed shears, the shop's hex light grid over the chooser card).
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
        layout: new rive.Layout({ fit: box.dataset.rive === 'Hex' ? rive.Fit.Cover : rive.Fit.Contain, alignment: rive.Alignment.Center }),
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
    } else if (box.dataset.sm === 'Hex') {
      // picking a cut lights the whole hex grid for a moment, then the slow wave returns
      var f = vm.boolean('pulse'), t = 0;
      document.addEventListener('cut:pick', function () { f.value = true; clearTimeout(t); t = setTimeout(function () { f.value = false; }, 900); });
    }
  }
  var lazy = 'IntersectionObserver' in window ? new IntersectionObserver(function (es, io) {
    es.forEach(function (e) { if (e.isIntersecting) { io.unobserve(e.target); start(e.target); } });
  }, { rootMargin: '300px 0px' }) : null;
  // Round 4: nothing Rive (runtime, wasm, .riv) downloads at page load. The header roundel waits for the
  // visitor's first interaction (scroll, touch, pointer, key); the hex strip waits until it nears the viewport.
  // The SVG posters stay visible until each piece is live.
  var evs = ['scroll', 'wheel', 'pointerdown', 'pointermove', 'touchstart', 'keydown'], woke = false;
  function wake(e) {
    // ignore scripted scrolls inside the page (review strip, etc.); only the visitor scrolling the page counts
    if (woke || (e && (e.type === 'scroll') && e.target !== document)) return; woke = true;
    evs.forEach(function (ev) { window.removeEventListener(ev, wake, true); });
    boxes.forEach(function (b) { if (b.dataset.sm === 'Mark' || !lazy) start(b); });
  }
  function go() {
    evs.forEach(function (ev) { window.addEventListener(ev, wake, { capture: true, passive: true }); });
    if (lazy) boxes.forEach(function (b) { if (b.dataset.sm !== 'Mark') lazy.observe(b); });
  }
  if (document.readyState === 'complete') go(); else window.addEventListener('load', go);
})();
