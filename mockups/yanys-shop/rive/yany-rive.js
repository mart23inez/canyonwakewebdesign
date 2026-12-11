// Yany's Shop concept: Rive pieces (header mark, loteria bean, reviews corazon, custom-order rose).
// Runtime: @rive-app/canvas-lite (MIT), self-hosted in rive/vendor. One local .riv, no scripts.
// Every piece except the bean has a drawn SVG poster that shows first and stays with JS off,
// on any load error, and under prefers-reduced-motion. The bean is extra delight on top of the CSS bean marks.
(function () {
  var boxes = [].slice.call(document.querySelectorAll('[data-rive]'));
  if (!boxes.length || !window.fetch || !window.Promise) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  function loadScript(src) {
    return new Promise(function (res, rej) { var s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = rej; document.head.appendChild(s); });
  }
  var ready = null;
  function runtime() {
    if (!ready) ready = Promise.all([loadScript('rive/vendor/rive.js'), fetch('rive/yany.riv').then(function (r) { if (!r.ok) throw r; return r.arrayBuffer(); })])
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
  function hoverWire(prop, host) {
    host.addEventListener('pointerenter', function () { prop.value = true; });
    host.addEventListener('pointerleave', function () { prop.value = false; });
    host.addEventListener('focusin', function () { prop.value = true; });
    host.addEventListener('focusout', function () { prop.value = false; });
  }
  function wire(box, vm) {
    if (!vm) return;
    var kind = box.dataset.sm;
    if (kind === 'Mark') hoverWire(vm.boolean('hover'), box.closest('a') || box);
    else if (kind === 'Corazon') {
      var h = vm.boolean('hover'); hoverWire(h, box.closest('section') || box);
      // one love-beat when the section first comes into view, so touch screens see it too
      if ('IntersectionObserver' in window) new IntersectionObserver(function (es, io) { es.forEach(function (e) { if (e.isIntersecting) { io.disconnect(); h.value = true; setTimeout(function () { h.value = false; }, 1600); } }); }, { threshold: .6 }).observe(box);
    } else if (kind === 'Rose') {
      var a = vm.boolean('active');
      if ('IntersectionObserver' in window) new IntersectionObserver(function (es, io) { es.forEach(function (e) { if (e.isIntersecting) { io.disconnect(); a.value = true; } }); }, { threshold: .5 }).observe(box);
      else a.value = true;
    } else if (kind === 'Bean') {
      var drop = vm.boolean('drop'), t = 0;
      // a bean drops onto the caller card each time a card is drawn
      document.addEventListener('yany:draw', function () {
        drop.value = false; clearTimeout(t);
        t = setTimeout(function () { drop.value = true; }, 380);
      });
    }
  }
  var lazy = 'IntersectionObserver' in window ? new IntersectionObserver(function (es, io) {
    es.forEach(function (e) { if (e.isIntersecting) { io.unobserve(e.target); start(e.target); } });
  }, { rootMargin: '200px 0px' }) : null;
  function go() { boxes.forEach(function (b) { if (b.dataset.sm === 'Mark' || !lazy) start(b); else lazy.observe(b); }); }
  if (document.readyState === 'complete') go(); else window.addEventListener('load', go);
})();
