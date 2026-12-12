// Tierra Verde service medallions (2026-12-13, upgrade pass B3): four small Rive marks, artboards of
// logo/tierra-verde-icons.riv (source: chatgpt-handoffs/tierra-verde/rive-icons/scene.rml). Built from the Canyon Wake
// homepage loader (rive/rive-icons.js). Same runtime as logo/logo.js (@rive-app/canvas-lite 2.58.0 in logo/vendor):
// both go through window.__rvRuntimeP, so rive.js is fetched and run once.
// - Markup: <span class="tv-rvi" data-rvi="Artboard"><svg ...poster...></svg></span> inside .svc-ico. The poster IS the
//   rest frame (pixel-checked), so it stays as-is with JS off, on any error and under reduced motion (nothing loads).
//   This script adds the class "rvi" to each slot it manages (the upgrade checker counts .rvi as Rive pieces).
// - The canvas is laid exactly over the svg's box (27 px), so the medallion never changes. Once the first frame is
//   drawn, the poster's marks hide.
// - Nothing loads until the visitor's first scroll, tap, key or pointer move (the same gate as the logo), then idle,
//   and only for medallions near the viewport (they are display:none under 900 px, so phones never load the file).
// - "seen" is set once, when a medallion is half on screen: the entrance plays one time; stagger 0/60/100/130 ms.
// - Hover AND keyboard focus on the service row (li.svc, the row is the control) set "hover".
// - Ink: the svg's computed `stroke` is copied into Icon.ink (#56604f, or #fbf3e6 on the active row's rust
//   medallion), every frame while the CSS stroke transition runs.
// - An instance only runs while it has something to play: it pauses 700 ms after the last change.
(function () {
  var els = [].slice.call(document.querySelectorAll('[data-rvi]'));
  if (!els.length) return;
  var motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  if (motion.matches) return;
  var RIV = 'logo/tierra-verde-icons.riv?v=i1', VENDOR = 'logo/vendor/', fileP = null, live = [];
  function runtime() {
    if (window.rive && window.rive.Rive) return Promise.resolve();
    if (!window.__rvRuntimeP) window.__rvRuntimeP = new Promise(function (ok, no) {
      var s = document.createElement('script'); s.src = VENDOR + 'rive.js';
      s.addEventListener('load', ok); s.addEventListener('error', no); document.head.appendChild(s);
    });
    // the logo may have made the promise; setting the wasm URL again is harmless and makes the order not matter
    return window.__rvRuntimeP.then(function () {
      rive.RuntimeLoader.setWasmUrl(VENDOR + 'rive.wasm');
      if (rive.RuntimeLoader.setWasmFallbackUrl) rive.RuntimeLoader.setWasmFallbackUrl(null);
    });
  }
  function file() {
    if (!fileP) fileP = runtime().then(function () { return fetch(RIV); }).then(function (r) { if (!r.ok) throw r; return r.arrayBuffer(); })
      .then(function (buf) {
        if (!rive.RiveFile) return { buffer: buf };
        var f = new rive.RiveFile({ buffer: buf });
        return new Promise(function (ok) { f.on && f.on(rive.EventType.Load, function () { ok({ riveFile: f }); }); f.init().then(function () { ok({ riveFile: f }); }, function () { ok({ buffer: buf }); }); });
      });
    return fileP;
  }
  function place(p) {
    // svg elements have no offsetLeft/Top: measure against the wrapper; computed width is fractional and transform-free
    var er = p.el.getBoundingClientRect(), sr = p.svg.getBoundingClientRect(), k = (er.width / (parseFloat(getComputedStyle(p.el).width) || er.width)) || 1;
    var w = sr.width / k, h = sr.height / k;
    if (!(w > 0) || !(h > 0)) return;
    var c = p.canvas.style; c.left = ((sr.left - er.left) / k - p.el.clientLeft) + 'px'; c.top = ((sr.top - er.top) / k - p.el.clientTop) + 'px'; c.width = w + 'px'; c.height = h + 'px';
    var dpr = window.devicePixelRatio || 1, W = Math.round(w * dpr), H = Math.round(h * dpr);
    if (p.canvas.width !== W || p.canvas.height !== H) { p.canvas.width = W; p.canvas.height = H; }
    if (p.r) { p.r.resizeToCanvas(); if (p.r.drawFrame) p.r.drawFrame(); }
    ink(p);
  }
  function ink(p) {
    var c = p.vm && p.vm.color && p.vm.color('ink'); if (!c) return;
    var m = getComputedStyle(p.svg).stroke.match(/\d+(\.\d+)?/g); if (!m || m.length < 3) return;
    var r = Math.round(+m[0]), g = Math.round(+m[1]), b = Math.round(+m[2]);
    if (c.rgb) c.rgb(r, g, b); else c.value = ((255 << 24) | (r << 16) | (g << 8) | b) >>> 0;
  }
  // the active row's medallion turns rust and its stroke fades to cream over .45 s: follow it frame by frame
  function follow(p) {
    var on = false;
    function tick() { ink(p); if (p.r && p.r.drawFrame) p.r.drawFrame(); if (on) requestAnimationFrame(tick); }
    p.svg.addEventListener('transitionrun', function (e) { if (e.propertyName !== 'stroke' || on) return; on = true; p.wake(); requestAnimationFrame(tick); });
    var stop = function (e) { if (e.propertyName !== 'stroke') return; on = false; ink(p); p.wake(); };
    p.svg.addEventListener('transitionend', stop); p.svg.addEventListener('transitioncancel', stop);
  }
  function start(el) {
    if (el.dataset.rviState) return; el.dataset.rviState = 'loading'; el.classList.add('rvi');
    var svg = el.querySelector('svg'), canvas = document.createElement('canvas');
    canvas.setAttribute('aria-hidden', 'true'); el.appendChild(canvas);
    var p = { el: el, svg: svg, canvas: canvas, r: null, vm: null, timer: 0 };
    place(p);
    file().then(function (src) {
      var opt = { canvas: canvas, artboard: el.dataset.rvi, stateMachine: 'Main', autoplay: true, autoBind: true,
        layout: new rive.Layout({ fit: rive.Fit.Contain, alignment: rive.Alignment.Center }),
        onLoad: function () {
          p.vm = p.r.viewModelInstance; place(p);
          var hover = p.vm && p.vm.boolean('hover'); p.seen = p.vm && p.vm.boolean('seen');
          var host = el.closest('[data-rvi-host]') || el.closest('li') || el;
          var set = function (v) { return function () { if (hover && hover.value !== v) { hover.value = v; p.wake(); } }; };
          host.addEventListener('pointerenter', set(true)); host.addEventListener('pointerleave', set(false));
          host.addEventListener('focusin', set(true)); host.addEventListener('focusout', set(false));
          follow(p); live.push(p);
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
    p.wake = function () { if (!p.r) return; p.r.play(); clearTimeout(p.timer); p.timer = setTimeout(function () { p.r.pause(); }, 700); };
    p.see = function () { if (!p.seen) { p.pendingSeen = true; return; } if (p.seen.value || p.seeT) return;
      p.seeT = setTimeout(function () { p.seen.value = true; p.wake(); }, p.delay || 0); };
    el._rvi = p;
  }
  var GAPS = [0, 60, 100, 130];
  function go() {
    if (!('IntersectionObserver' in window)) return;
    var near = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { near.unobserve(e.target); start(e.target); } }); }, { rootMargin: '200px 0px' });
    var seen = new IntersectionObserver(function (es) {
      var n = 0;
      es.forEach(function (e) { if (!e.isIntersecting) return; seen.unobserve(e.target); var el = e.target, d = GAPS[Math.min(n++, GAPS.length - 1)];
        if (!el._rvi) start(el); el._rvi.delay = d; el._rvi.see(); });
    }, { threshold: 0.5 });
    els.forEach(function (el) { near.observe(el); seen.observe(el); });
  }
  motion.addEventListener('change', function (e) {
    if (!e.matches) return;
    live.forEach(function (p) { try { p.r.cleanup(); } catch (err) {} p.el.classList.remove('is-live'); p.canvas.remove(); });
  });
  // the logo's gate: nothing until the first scroll, tap, key or pointer move, then idle
  var evs = ['pointerdown', 'pointermove', 'keydown', 'touchstart', 'scroll', 'wheel'], armed = false;
  function later() { if (armed) return; armed = true; evs.forEach(function (e) { window.removeEventListener(e, later, true); });
    if ('requestIdleCallback' in window) requestIdleCallback(go, { timeout: 2500 }); else setTimeout(go, 1200); }
  function arm() { evs.forEach(function (e) { window.addEventListener(e, later, { capture: true, passive: true }); }); }
  if (document.readyState === 'complete') arm(); else window.addEventListener('load', arm);
})();
