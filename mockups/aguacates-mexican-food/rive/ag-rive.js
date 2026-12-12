// Aguacates concept: Rive pieces. Mark (the logo: avocado half + sombrero), Sign (sun/moon open-closed over the lake),
// Ticket (the order slip hops when a dish is added), Lake (sunset band by the patio).
// Runtime: @rive-app/canvas-lite (MIT), self-hosted in rive/vendor. One local .riv, no scripts.
// Each piece has a drawn poster that stays with JS off, on any load error and under prefers-reduced-motion.
(function () {
  var boxes = [].slice.call(document.querySelectorAll('[data-rive]'));
  if (!boxes.length || !window.fetch || !window.Promise) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var c = navigator.connection;
  if (c && (c.saveData || /2g/.test(c.effectiveType || ''))) return;
  function loadScript(src) {
    return new Promise(function (res, rej) { var s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = rej; document.head.appendChild(s); });
  }
  var ready = null;
  function runtime() {
    // one runtime per page: shared with rive/ag-icons.js (window.__rvRuntimeP), never loaded twice (2026-12-13)
    if (!window.__rvRuntimeP) window.__rvRuntimeP = (window.rive && window.rive.Rive ? Promise.resolve() : loadScript('rive/vendor/rive.js'))
      .then(function () { rive.RuntimeLoader.setWasmUrl('rive/vendor/rive.wasm'); });
    if (!ready) ready = Promise.all([window.__rvRuntimeP, fetch('rive/aguacates.riv').then(function (r) { if (!r.ok) throw r; return r.arrayBuffer(); })])
      .then(function (out) { return out[1]; });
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
    if (box.dataset.riveStarted) return;
    if (!box.getBoundingClientRect().width) return; // hidden at this width
    box.dataset.riveStarted = '1';
    var canvas = box.querySelector('canvas');
    runtime().then(function (buf) {
      var r = new rive.Rive({
        buffer: buf, canvas: canvas, artboard: box.dataset.rive, stateMachines: box.dataset.sm,
        autoplay: true, autoBind: true,
        layout: new rive.Layout({ fit: box.dataset.rive === 'Lake' ? rive.Fit.Cover : rive.Fit.Contain, alignment: box.dataset.rive === 'Lake' ? rive.Alignment.BottomCenter : rive.Alignment.Center }),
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
    var kind = box.dataset.rive;
    if (kind === 'Mark') {
      var h = vm.boolean('hover'), host = box.closest('a') || box;
      ['pointerenter', 'focusin'].forEach(function (ev) { host.addEventListener(ev, function () { h.value = true; }); });
      ['pointerleave', 'focusout'].forEach(function (ev) { host.addEventListener(ev, function () { h.value = false; }); });
    } else if (kind === 'Sign') {
      var o = vm.boolean('open'), cl = vm.boolean('closed');
      var set = function (open) { o.value = !!open; cl.value = !open; };
      set(window.__agOpen);
      document.addEventListener('hours:state', function (e) { set(e.detail); });
    } else if (kind === 'Ticket') {
      var b = vm.boolean('bump'), t = 0;
      document.addEventListener('order:bump', function () { b.value = true; clearTimeout(t); t = setTimeout(function () { b.value = false; }, 700); });
    }
  }
  var lazy = 'IntersectionObserver' in window ? new IntersectionObserver(function (es) {
    es.forEach(function (e) { if (e.isIntersecting) start(e.target); });
  }, { rootMargin: '200px 0px' }) : null;
  // Nothing Rive (runtime, wasm, .riv) downloads at page load. The first interaction (scroll, touch, pointer, key),
  // or an idle moment a few seconds after load, wakes it; each piece then starts when it comes near the screen.
  var evs = ['scroll', 'wheel', 'pointerdown', 'pointermove', 'touchstart', 'keydown'], woke = false;
  function wake(e) {
    if (woke || (e && e.type === 'scroll' && e.target !== document)) return; woke = true;
    evs.forEach(function (ev) { window.removeEventListener(ev, wake, true); });
    boxes.forEach(function (b) { if (lazy) lazy.observe(b); else start(b); });
  }
  function go() {
    evs.forEach(function (ev) { window.addEventListener(ev, wake, { capture: true, passive: true }); });
    setTimeout(function () { (window.requestIdleCallback || function (f) { setTimeout(f, 1); })(function () { wake(); }, { timeout: 2000 }); }, 4000);
  }
  if (document.readyState === 'complete') go(); else window.addEventListener('load', go);
})();
