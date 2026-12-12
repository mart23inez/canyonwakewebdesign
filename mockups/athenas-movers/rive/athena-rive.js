// Athena's Movers concept: Rive pieces (header box mark, planner box that packs itself, dolly that rolls in).
// Runtime: @rive-app/canvas-lite (MIT), self-hosted in rive/vendor. One local .riv, no scripts.
// Every piece has a drawn SVG poster (the dolly is decorative only) that stays with JS off,
// on any load error and under prefers-reduced-motion.
(function () {
  var boxes = [].slice.call(document.querySelectorAll('[data-rive]'));
  var emblems = [].slice.call(document.querySelectorAll('[data-kind^="Emblem"][data-riv]'));
  if ((!boxes.length && !emblems.length) || !window.fetch || !window.Promise) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  function loadScript(src) {
    return new Promise(function (res, rej) { var s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = rej; document.head.appendChild(s); });
  }
  // one runtime per page; each .riv (data-riv on the emblem boxes, else athena.riv) is fetched once
  var rt = null, files = {};
  function runtime(src) {
    src = src || 'rive/athena.riv';
    if (!rt) rt = loadScript('rive/vendor/rive.js').then(function () { rive.RuntimeLoader.setWasmUrl('rive/vendor/rive.wasm'); });
    if (!files[src]) files[src] = Promise.all([rt, fetch(src).then(function (r) { if (!r.ok) throw r; return r.arrayBuffer(); })]).then(function (out) { return out[1]; });
    return files[src];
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
  // Emblem (2026-12-12): an overlay on the webp, never a swap. The canvas is transparent at rest.
  // Header (Mark): nothing loads until the first hover or keyboard focus on the brand link.
  // Footer (Once): after load + idle, when the footer emblem is 60% in view, it loads and plays its intro once.
  function emblem(box) {
    if (box.dataset.rvState) return; box.dataset.rvState = 'loading';
    var canvas = document.createElement('canvas'); canvas.setAttribute('aria-hidden', 'true'); box.appendChild(canvas);
    runtime(box.dataset.riv + '?v=1').then(function (buf) {
      var r = new rive.Rive({
        buffer: buf, canvas: canvas, artboard: 'Emblem', stateMachines: [box.dataset.sm], autoplay: true, autoBind: true,
        layout: new rive.Layout({ fit: rive.Fit.Contain, alignment: rive.Alignment.Center }),
        onLoad: function () {
          var size = sizer(canvas, r); size();
          if ('ResizeObserver' in window) new ResizeObserver(size).observe(canvas); else window.addEventListener('resize', size);
          var vm = r.viewModelInstance; box.dataset.rvState = 'live';
          requestAnimationFrame(function () { box.classList.add('is-live'); });
          if (!vm) return;
          if (box.dataset.sm === 'Mark') {
            var h = vm.boolean('hover'), host = box.closest('a') || box;
            h.value = !!box._inside; // the pointer may still be on the link from the hover that loaded it
            ['pointerenter', 'focusin'].forEach(function (ev) { host.addEventListener(ev, function () { h.value = true; }); });
            ['pointerleave', 'focusout'].forEach(function (ev) { host.addEventListener(ev, function () { h.value = false; }); });
          } else {
            vm.boolean('active').value = true;
          }
        },
        onLoadError: function () { canvas.remove(); }
      });
    }).catch(function () { canvas.remove(); });
  }
  emblems.forEach(function (box) {
    if (box.dataset.sm !== 'Mark') return;
    var host = box.closest('a') || box;
    var first = function () { box._inside = true; emblem(box); };
    host.addEventListener('pointerenter', first, { once: true }); host.addEventListener('focusin', first, { once: true });
    host.addEventListener('pointerleave', function () { box._inside = false; }); host.addEventListener('focusout', function () { box._inside = false; });
  });
  function footer() {
    var once = emblems.filter(function (b) { return b.dataset.sm === 'Once'; });
    if (!once.length || !('IntersectionObserver' in window)) return;
    var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { io.unobserve(e.target); emblem(e.target); } }); }, { threshold: 0.6 });
    once.forEach(function (b) { io.observe(b); });
  }
  function idle() { if ('requestIdleCallback' in window) requestIdleCallback(footer, { timeout: 2000 }); else setTimeout(footer, 2000); }
  if (document.readyState === 'complete') idle(); else window.addEventListener('load', idle);

  var lazy = 'IntersectionObserver' in window ? new IntersectionObserver(function (es, io) {
    es.forEach(function (e) { if (e.isIntersecting) { io.unobserve(e.target); start(e.target); } });
  }, { rootMargin: '200px 0px' }) : null;
  function go() { boxes.forEach(function (b) { if (!lazy) start(b); else lazy.observe(b); }); } // all pieces wait until near the viewport (keeps the 1.4 MB runtime off first load)
  if (document.readyState === 'complete') go(); else window.addEventListener('load', go);
})();
