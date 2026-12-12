// El Aguacate concept: Rive pieces (logo roundel, the counter's dial scale, the window's ABIERTO/OPEN neon).
// Runtime: @rive-app/canvas-lite (MIT), self-hosted in rive/vendor. One local .riv, no scripts.
// Each piece has a drawn SVG poster that stays with JS off, on any load error and under prefers-reduced-motion
// (the scale poster's needle still follows the weight through CSS).
(function () {
  var boxes = [].slice.call(document.querySelectorAll('[data-rive]'));
  if (!boxes.length || !window.fetch || !window.Promise) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  function loadScript(src) {
    return new Promise(function (res, rej) { var s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = rej; document.head.appendChild(s); });
  }
  var ready = null;
  function runtime() {
    if (!ready) ready = Promise.all([loadScript('rive/vendor/rive.js'), fetch('rive/elaguacate.riv?v=2').then(function (r) { if (!r.ok) throw r; return r.arrayBuffer(); })])
      .then(function (out) { rive.RuntimeLoader.setWasmUrl('rive/vendor/rive.wasm'); return out[1]; });
    return ready;
  }
  function sizer(canvas, r) {
    return function () {
      var b = canvas.getBoundingClientRect(); if (!b.width) return;
      var d = Math.min(window.devicePixelRatio || 1, 2), w = Math.round(b.width * d), h = Math.round(b.height * d);
      if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
      r.resizeDrawingSurfaceToCanvas(d);
    };
  }
  function start(box) {
    if (box.dataset.riveStarted) return; box.dataset.riveStarted = '1';
    var canvas = box.querySelector('canvas');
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
        onLoadError: function () { box.dataset.riveError = '1'; }
      });
    }).catch(function () { box.dataset.riveError = '1'; });
  }
  // native HTML drives the Rive inputs
  function wire(box, vm) {
    if (!vm) return;
    var sm = box.dataset.sm;
    if (sm === 'Mark') {
      var h = vm.boolean('hover'), host = box.closest('a') || box;
      ['pointerenter', 'focusin'].forEach(function (ev) { host.addEventListener(ev, function () { h.value = true; }); });
      ['pointerleave', 'focusout'].forEach(function (ev) { host.addEventListener(ev, function () { h.value = false; }); });
    } else if (sm === 'Scale') {
      var lbs = vm.number('lbs'), cur = +(document.getElementById('lbs') || { value: 1 }).value || 1;
      lbs.value = 0; setTimeout(function () { lbs.value = cur; }, 250); // the needle swings up from zero once
      document.addEventListener('ag:weight', function (e) { lbs.value = e.detail; });
      document.addEventListener('ag:add', function () { var v = lbs.value; lbs.value = 0; setTimeout(function () { lbs.value = v; }, 380); });
    } else if (sm === 'Neon') {
      var o = vm.boolean('open');
      o.value = !!(window.agIsOpen && window.agIsOpen());
      document.addEventListener('ag:open', function (e) { o.value = !!e.detail; });
    }
  }
  var lazy = 'IntersectionObserver' in window ? new IntersectionObserver(function (es, io) {
    es.forEach(function (e) { if (e.isIntersecting) { io.unobserve(e.target); start(e.target); } });
  }, { rootMargin: '300px 0px' }) : null;
  // Nothing Rive (runtime, wasm, .riv) downloads at page load. Pieces near the first screen (logo, neon) wait for the
  // visitor's first interaction; the scale waits until it nears the viewport. The SVG posters show until each is live.
  var evs = ['scroll', 'wheel', 'pointerdown', 'pointermove', 'touchstart', 'keydown'], woke = false;
  function wake(e) {
    if (woke || (e && e.type === 'scroll' && e.target !== document)) return; woke = true;
    evs.forEach(function (ev) { window.removeEventListener(ev, wake, true); });
    boxes.forEach(function (b) { if (b.dataset.sm !== 'Scale') { if (lazy) lazy.observe(b); else start(b); } else if (lazy) lazy.observe(b); else start(b); });
  }
  function go() { evs.forEach(function (ev) { window.addEventListener(ev, wake, { capture: true, passive: true }); }); }
  if (document.readyState === 'complete') go(); else window.addEventListener('load', go);
})();
