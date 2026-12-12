// Shoreline concept: Rive pieces (header mark, hero wave, the receipt stamp's espresso drip, three menu icons).
// Runtime: @rive-app/canvas-lite 2.58.0 (MIT), self-hosted in rive/vendor. One .riv, no scripts (unsigned is correct).
// Every piece has a drawn SVG poster that shows first and stays with JS off, on any load error, and under
// prefers-reduced-motion. The drip has no poster: it is an extra drop over the stamp, not a replacement for it.
(function () {
  var boxes = [].slice.call(document.querySelectorAll('[data-rive]'));
  if (!boxes.length || !window.fetch || !window.Promise) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  function loadScript(src) {
    return new Promise(function (res, rej) { var s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = rej; document.head.appendChild(s); });
  }
  var ready = null;
  function runtime() {
    // one runtime per page: shared with rive/sl-icons.js (window.__rvRuntimeP), never loaded twice (upgrade B3, 2026-12-13)
    if (!window.__rvRuntimeP) window.__rvRuntimeP = (window.rive && window.rive.Rive ? Promise.resolve() : loadScript('rive/vendor/rive.js'))
      .then(function () { rive.RuntimeLoader.setWasmUrl('rive/vendor/rive.wasm'); });
    if (!ready) ready = Promise.all([window.__rvRuntimeP, fetch('rive/shoreline.riv').then(function (r) { if (!r.ok) throw r; return r.arrayBuffer(); })])
      .then(function (out) { return out[1]; });
    return ready;
  }

  // crisp at any devicePixelRatio: backing store = CSS size x DPR, re-set on resize or DPR change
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
    if (kind === 'Mark' || kind === 'Wave') {
      var hover = vm.boolean('hover'), host = kind === 'Mark' ? (box.closest('a') || box) : (box.closest('h1') || box);
      host.addEventListener('pointerenter', function () { hover.value = true; });
      host.addEventListener('pointerleave', function () { hover.value = false; });
      host.addEventListener('focus', function () { hover.value = true; });
      host.addEventListener('blur', function () { hover.value = false; });
    } else if (kind === 'Icon') {
      var active = vm.boolean('active'), board = box.closest('section') || box, shown = false;
      var on = function () { active.value = true; }, off = function () { active.value = false; };
      board.addEventListener('pointerenter', on); board.addEventListener('pointerleave', off);
      board.addEventListener('focusin', on); board.addEventListener('focusout', function (e) { if (!board.contains(e.relatedTarget)) off(); });
      // play once when the board first comes into view, so touch screens see it too
      if ('IntersectionObserver' in window) new IntersectionObserver(function (es, io) { es.forEach(function (e) { if (e.isIntersecting && !shown) { shown = true; io.disconnect(); on(); setTimeout(off, 1300); } }); }, { threshold: 0.4 }).observe(box);
    } else if (kind === 'Drip') {
      var drip = vm.boolean('drip'), lines = document.querySelector('[data-rc-lines]'), t = 0;
      if (!lines || !window.MutationObserver) return;
      // a drop falls into the stamp whenever a line is added to the ticket or its quantity changes
      new MutationObserver(function (ms) {
        var hit = ms.some(function (m) { return m.type === 'attributes' && /\bis-(in|tick)\b/.test(m.target.className); });
        if (!hit) return;
        drip.value = true; clearTimeout(t); t = setTimeout(function () { drip.value = false; }, 400);
      }).observe(lines, { subtree: true, attributes: true, attributeFilter: ['class'] });
    }
  }

  // header mark starts at once; everything else when it nears the viewport
  var lazy = 'IntersectionObserver' in window ? new IntersectionObserver(function (es, io) {
    es.forEach(function (e) { if (e.isIntersecting) { io.unobserve(e.target); start(e.target); } });
  }, { rootMargin: '200px 0px' }) : null;
  function go() { boxes.forEach(function (b) { if (b.dataset.sm === 'Mark' || !lazy) start(b); else lazy.observe(b); }); }
  // Upgrade 2026-12-12: the runtime (about 1.4 MB before compression) waits for the visitor's first
  // scroll, tap, key or pointer move, or 4 s of quiet after load, so it never competes with the first
  // screen. The drawn posters show until then, exactly as before.
  var went = false, evs = ['scroll', 'pointermove', 'pointerdown', 'keydown', 'touchstart'];
  function kick() { if (went) return; went = true; evs.forEach(function (e) { window.removeEventListener(e, kick); }); go(); }
  function arm() { evs.forEach(function (e) { window.addEventListener(e, kick, { passive: true, once: true }); }); setTimeout(kick, 4000); }
  if (document.readyState === 'complete') arm(); else window.addEventListener('load', arm);
})();
