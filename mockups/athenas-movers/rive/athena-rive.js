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

  // ---- Picker icons (section B3, 2026-12-13): 16 small Rive marks over their drawn posters -------------------------
  // Source: chatgpt-handoffs/athenas-movers/rive-icons/scene.rml (artboard per icon, view model Icon: hover, seen, ink).
  // ICON_RIV stays empty until Derick publishes the signed file; until then nothing is fetched and the posters
  // (the pixel-checked rest frames) are the finished icons. After publish: copy build/am-icons.riv to rive/ and set
  // ICON_RIV = 'rive/am-icons.riv?v=i1'. Same runtime as the emblem and helmet (runtime() above): never loaded twice.
  // - The canvas lies exactly over the svg (whole-pixel 18 / 30 px boxes); the poster marks hide once it has drawn.
  // - Loads after load + idle, only for icons near the viewport; the file is fetched once and parsed once.
  // - seen: once, when an icon is half on screen (entrance plays one time), staggered 0/60/100/130/150/160 ms.
  // - hover: pointer or keyboard focus on the tile's label. ink: the tile's native radio/checkbox drives it (cream
  //   while checked, navy otherwise), re-read after every picker change, so "None" clearing other boxes is followed.
  // - An instance runs only while it has something to play: it pauses 700 ms after the last change.
  var ICON_RIV = '';
  var icons = [].slice.call(document.querySelectorAll('.rvi[data-rvi]'));
  if (ICON_RIV && icons.length) (function () {
    var fileP = null, NAVY = [21, 35, 63], CREAM = [251, 246, 236], GAPS = [0, 60, 100, 130, 150, 160];
    function file() {
      if (!fileP) fileP = runtime(ICON_RIV).then(function (buf) {
        if (!rive.RiveFile) return { buffer: buf };
        var f = new rive.RiveFile({ buffer: buf });
        return f.init().then(function () { return { riveFile: f }; }, function () { return { buffer: buf }; });
      });
      return fileP;
    }
    function place(p) {
      var cs = getComputedStyle(p.svg), w = parseFloat(cs.width), h = parseFloat(cs.height); if (!w || !h) return;
      var c = p.canvas.style; c.width = w + 'px'; c.height = h + 'px';
      var d = window.devicePixelRatio || 1, W = Math.round(w * d), H = Math.round(h * d);
      if (p.canvas.width !== W || p.canvas.height !== H) { p.canvas.width = W; p.canvas.height = H; }
      if (p.r) { if (p.r.resizeToCanvas) p.r.resizeToCanvas(); else p.r.resizeDrawingSurfaceToCanvas(d); }
    }
    function ink(p) {
      var c = p.vm && p.vm.color && p.vm.color('ink'); if (!c) return;
      var v = p.input && p.input.checked ? CREAM : NAVY;
      if (c.rgb) c.rgb(v[0], v[1], v[2]); else c.value = ((255 << 24) | (v[0] << 16) | (v[1] << 8) | v[2]) >>> 0;
      p.wake();
    }
    function begin(el) {
      if (el._rvi) return el._rvi; el.dataset.rviState = 'loading';
      var svg = el.querySelector('svg'), canvas = document.createElement('canvas'), host = el.closest('label') || el;
      canvas.setAttribute('aria-hidden', 'true'); el.appendChild(canvas);
      var p = el._rvi = { el: el, svg: svg, canvas: canvas, input: host.querySelector('input'), r: null, vm: null, timer: 0, seen: null, pendingSeen: false };
      p.wake = function () { if (!p.r) return; p.r.play(); clearTimeout(p.timer); p.timer = setTimeout(function () { p.r.pause(); }, 700); };
      p.see = function () { if (!p.seen) { p.pendingSeen = true; return; } if (!p.seen.value) { p.seen.value = true; p.wake(); } };
      place(p);
      file().then(function (src) {
        var opt = { canvas: canvas, artboard: el.dataset.rvi, stateMachines: 'Main', autoplay: true, autoBind: true,
          layout: new rive.Layout({ fit: rive.Fit.Contain, alignment: rive.Alignment.Center }),
          onLoad: function () {
            p.vm = p.r.viewModelInstance; place(p); ink(p);
            var hover = p.vm && p.vm.boolean('hover'); p.seen = p.vm && p.vm.boolean('seen');
            var set = function (v) { return function () { if (hover && hover.value !== v) { hover.value = v; p.wake(); } }; };
            host.addEventListener('pointerenter', set(true)); host.addEventListener('pointerleave', set(false));
            host.addEventListener('focusin', set(true)); host.addEventListener('focusout', set(false));
            requestAnimationFrame(function () { requestAnimationFrame(function () { el.classList.add('is-live'); el.dataset.rviState = 'live'; }); });
            if ('ResizeObserver' in window) new ResizeObserver(function () { place(p); }).observe(svg);
            if (p.pendingSeen) p.see();
            p.wake();
          },
          onLoadError: function () { el.dataset.rviState = 'error'; canvas.remove(); }
        };
        for (var k in src) opt[k] = src[k];
        p.r = new rive.Rive(opt);
      }).catch(function () { el.dataset.rviState = 'error'; canvas.remove(); });
      return p;
    }
    // the native control is the source of truth: re-read every tile after each picker change (and form reset)
    [].slice.call(document.querySelectorAll('[data-picker]')).forEach(function (form) {
      var sync = function () { icons.forEach(function (el) { if (el._rvi && el._rvi.vm) ink(el._rvi); }); };
      form.addEventListener('plan:change', sync); form.addEventListener('reset', function () { setTimeout(sync, 0); });
    });
    function iconsGo() {
      if (!('IntersectionObserver' in window)) return;
      var near = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { near.unobserve(e.target); begin(e.target); } }); }, { rootMargin: '200px 0px' });
      var seen = new IntersectionObserver(function (es) {
        var n = 0;
        es.forEach(function (e) { if (!e.isIntersecting) return; seen.unobserve(e.target); var el = e.target, d = GAPS[Math.min(n++, GAPS.length - 1)];
          setTimeout(function () { begin(el).see(); }, d); });
      }, { threshold: 0.5 });
      icons.forEach(function (el) { near.observe(el); seen.observe(el); });
    }
    var later = function () { if ('requestIdleCallback' in window) requestIdleCallback(iconsGo, { timeout: 2500 }); else setTimeout(iconsGo, 1200); };
    if (document.readyState === 'complete') later(); else window.addEventListener('load', later);
  })();
})();
