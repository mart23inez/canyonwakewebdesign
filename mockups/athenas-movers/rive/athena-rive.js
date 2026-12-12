// Athena's Movers concept: Rive pieces (header box mark, planner box that packs itself, dolly that rolls in).
// Runtime: @rive-app/canvas-lite (MIT), self-hosted in rive/vendor. One local .riv, no scripts.
// Every piece has a drawn SVG poster (the dolly is decorative only) that stays with JS off,
// on any load error and under prefers-reduced-motion.
(function () {
  var boxes = [].slice.call(document.querySelectorAll('[data-rive]'));
  if (!boxes.length || !window.fetch || !window.Promise) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  function loadScript(src) {
    return new Promise(function (res, rej) { var s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = rej; document.head.appendChild(s); });
  }
  var ready = null;
  function runtime() {
    if (!ready) ready = Promise.all([loadScript('rive/vendor/rive.js'), fetch('rive/athena.riv').then(function (r) { if (!r.ok) throw r; return r.arrayBuffer(); })])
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
        buffer: buf, canvas: canvas, artboard: box.dataset.rive, stateMachines: [box.dataset.sm],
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
  // native HTML drives the Rive inputs, so nothing depends on hover alone
  function wire(box, vm) {
    if (!vm) return;
    var kind = box.dataset.sm;
    if (kind === 'Mark') {
      var h = vm.boolean('hover'), host = box.closest('a') || box;
      ['pointerenter', 'focusin'].forEach(function (ev) { host.addEventListener(ev, function () { h.value = true; }); });
      ['pointerleave', 'focusout'].forEach(function (ev) { host.addEventListener(ev, function () { h.value = false; }); });
    } else if (kind === 'Box') {
      // the planner box hops on every choice and folds shut, taped, once all 4 steps are answered
      var packed = vm.boolean('packed'), bump = vm.boolean('bump'), t = 0;
      var form = box.closest('form');
      if (form) form.addEventListener('plan:change', function (e) {
        packed.value = !!e.detail.packed;
        if (e.detail.bump && !e.detail.packed) { bump.value = true; clearTimeout(t); t = setTimeout(function () { bump.value = false; }, 120); }
      });
    } else if (kind === 'Dolly') {
      var a = vm.boolean('active');
      if ('IntersectionObserver' in window) new IntersectionObserver(function (es, io) { es.forEach(function (e) { if (e.isIntersecting) { io.disconnect(); a.value = true; } }); }, { threshold: .6 }).observe(box);
      else a.value = true;
    }
  }
  var lazy = 'IntersectionObserver' in window ? new IntersectionObserver(function (es, io) {
    es.forEach(function (e) { if (e.isIntersecting) { io.unobserve(e.target); start(e.target); } });
  }, { rootMargin: '200px 0px' }) : null;
  function go() { boxes.forEach(function (b) { if (!lazy) start(b); else lazy.observe(b); }); } // all pieces wait until near the viewport (keeps the 1.4 MB runtime off first load)
  if (document.readyState === 'complete') go(); else window.addEventListener('load', go);
})();
