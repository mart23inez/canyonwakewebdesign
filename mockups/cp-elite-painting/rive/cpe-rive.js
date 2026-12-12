// CP Elite Painting concept: Rive pieces (hero roller that paints the stripe, paint-chip fan in Services) and the logo shine.
// Runtime: @rive-app/canvas-lite (MIT), self-hosted in rive/vendor, loaded once and shared by every .riv.
// Each piece has a drawn SVG poster that stays with JS off, on any load error and under prefers-reduced-motion.
// The logo shine is an overlay: the logo <img> always shows and the canvas over it is fully transparent at rest.
(function () {
  var boxes = [].slice.call(document.querySelectorAll('[data-rive]'));
  var headLogo = document.querySelector('.brand .logo-shine[data-riv]');
  var footLogo = document.querySelector('.foot-brand .logo-shine[data-riv]');
  if (!boxes.length && !headLogo && !footLogo) return;
  if (!window.fetch || !window.Promise) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  function loadScript(src) {
    return new Promise(function (res, rej) { var s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = rej; document.head.appendChild(s); });
  }
  // one promise for the JS + wasm, one per .riv file
  var lib = null, bufs = {};
  function runtime(src) {
    if (!lib) lib = loadScript('rive/vendor/rive.js').then(function () { rive.RuntimeLoader.setWasmUrl('rive/vendor/rive.wasm'); });
    if (!bufs[src]) bufs[src] = fetch(src).then(function (r) { if (!r.ok) throw r; return r.arrayBuffer(); });
    return Promise.all([lib, bufs[src]]).then(function (out) { return out[1]; });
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
    runtime('rive/cpe.riv?v=5').then(function (buf) {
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
  // the logo overlay: artboard Logo, view model booleans hover / active. Resolves with the view model instance.
  function startLogo(box) {
    if (box.__rv) return box.__rv;
    var canvas = box.querySelector('canvas');
    box.__rv = runtime(box.dataset.riv + '?v=1').then(function (buf) {
      return new Promise(function (res) {
        var r = new rive.Rive({
          buffer: buf, canvas: canvas, artboard: 'Logo', stateMachine: box.dataset.sm, autoplay: true, autoBind: true,
          layout: new rive.Layout({ fit: rive.Fit.Contain, alignment: rive.Alignment.Center }),
          onLoad: function () {
            var size = sizer(canvas, r); size(); box.__size = size; box.classList.add('is-live'); // marker only: the logo img stays, the canvas is already shown
            if ('ResizeObserver' in window) new ResizeObserver(size).observe(canvas); else window.addEventListener('resize', size);
            res(r.viewModelInstance);
          },
          onLoadError: function () { res(null); }
        });
      });
    });
    return box.__rv;
  }
  // header: nothing loads at page load; the first hover or keyboard focus loads it, then hover/focus = shine.
  // A shine always plays to the end; a new one needs leave and re-enter.
  if (headLogo) {
    var brand = headLogo.closest('.brand'), hover = null, want = false;
    var set = function (v) { want = v; if (hover) hover.value = v; };
    var arm = function () {
      if (headLogo.__size) headLogo.__size(); // the box may have changed scale (scrolled header) since the last shine
      startLogo(headLogo).then(function (vm) { if (!vm || hover) return; hover = vm.boolean('hover'); if (hover) hover.value = want; }).catch(function () {});
    };
    brand.addEventListener('pointerenter', function () { set(true); arm(); });
    brand.addEventListener('pointerleave', function () { set(false); });
    brand.addEventListener('focusin', function () { set(true); arm(); });
    brand.addEventListener('focusout', function () { set(false); });
  }
  // footer: once, after the page is idle, the first time it is 60% in view.
  function footer() {
    var idle = window.requestIdleCallback || function (f) { setTimeout(f, 2000); };
    idle(function () {
      whenSeen(footLogo, function () {
        startLogo(footLogo).then(function (vm) { var a = vm && vm.boolean('active'); if (a) a.value = true; }).catch(function () {});
      }, .6);
    }, { timeout: 2000 });
  }
  // Load the runtime only once a piece is actually on screen (keeps the 1.46 MB runtime out of the first load at every width), and never before the page has finished loading (keeps it off the LCP path).
  function go() {
    boxes.forEach(function (box) { whenNear(box, function () { start(box); }); });
    if (footLogo) footer();
  }
  function whenNear(el, fn) {
    if (!('IntersectionObserver' in window)) return fn();
    new IntersectionObserver(function (es, io) { es.forEach(function (e) { if (e.isIntersecting) { io.disconnect(); fn(); } }); }, { rootMargin: '0px 0px -12% 0px' }).observe(el);
  }
  if (document.readyState === 'complete') go(); else window.addEventListener('load', go);
})();
