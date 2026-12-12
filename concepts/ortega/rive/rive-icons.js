// Ortega Street Barbers visit-plate icons (upgrade section B3, 2026-12-13): WalkIn (the door leaf swings on its hinge)
// and BookAhead (today's red square snaps), artboards of rive/ortega-icons.riv (source: chatgpt-handoffs/ortega/rive-icons/
// scene.rml). Copied from the Canyon Wake homepage loader (cw-upgrade-wt/rive/rive-icons.js); only RIV changes.
// Same runtime as rive-pieces.js (@rive-app/canvas-lite 2.58.0 in rive/vendor); the script is shared, never loaded twice
// (both loaders use window.__rvRuntimeP).
// - Markup: <span class="os-rvi" data-rvi="Artboard"> (the loader adds .rvi once it manages the slot)<svg ...poster...></svg></span>. The poster IS the rest frame
//   (pixel-checked), so it stays as-is with JS off, on any error and under reduced motion (runtime never loads).
// - The canvas is laid exactly over the poster's content box, so the steel tile (padding, gradient, bevel) never changes.
// - "seen" is set once, when the icon is half on screen, so the entrance plays one time; the two icons stagger 0/60 ms.
// - Hover AND keyboard focus on the host ([data-rvi-host] = the whole plate column, which holds "Book a time") set "hover".
// - An instance only runs while it has something to play: it pauses 700 ms after the last change.
(function () {
  var els = [].slice.call(document.querySelectorAll('.os-rvi[data-rvi]'));
  if (!els.length) return;
  var motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  if (motion.matches) return;
  var RIV = 'rive/ortega-icons.riv?v=i1', fileP = null, live = [];
  function runtime() {
    if (window.rive && window.rive.Rive) return Promise.resolve();
    if (!window.__rvRuntimeP) window.__rvRuntimeP = new Promise(function (ok, no) {
      var s = document.querySelector('script[src="rive/vendor/rive.js"]') || document.createElement('script');
      if (s.parentNode && window.rive) return ok();
      s.addEventListener('load', ok); s.addEventListener('error', no);
      if (!s.parentNode) { s.src = 'rive/vendor/rive.js'; document.head.appendChild(s); }
    }).then(function () {
      rive.RuntimeLoader.setWasmUrl('rive/vendor/rive.wasm');
      if (rive.RuntimeLoader.setWasmFallbackUrl) rive.RuntimeLoader.setWasmFallbackUrl(null);
    });
    return window.__rvRuntimeP;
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
    var cs = getComputedStyle(p.svg);
    var l = parseFloat(cs.paddingLeft) + parseFloat(cs.borderLeftWidth), t = parseFloat(cs.paddingTop) + parseFloat(cs.borderTopWidth);
    // svg elements have no offsetLeft/Top: measure against the wrapper, undoing any ancestor scale (route nodes grow in from .4)
    var er = p.el.getBoundingClientRect(), sr = p.svg.getBoundingClientRect(), k = (er.width / (parseFloat(getComputedStyle(p.el).width) || er.width)) || 1; // computed width: fractional and transform-free
    // exact (fractional) content size: clientWidth rounds to whole px, which shrinks and shifts the canvas on 18.39 px icons
    var w = sr.width / k - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight) - parseFloat(cs.borderLeftWidth) - parseFloat(cs.borderRightWidth);
    var h = sr.height / k - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom) - parseFloat(cs.borderTopWidth) - parseFloat(cs.borderBottomWidth);
    if (!(w > 0) || !(h > 0)) return;
    var c = p.canvas.style; c.left = ((sr.left - er.left) / k - p.el.clientLeft + l) + 'px'; c.top = ((sr.top - er.top) / k - p.el.clientTop + t) + 'px'; c.width = w + 'px'; c.height = h + 'px';
    var dpr = window.devicePixelRatio || 1, W = Math.round(w * dpr), H = Math.round(h * dpr);
    if (p.canvas.width !== W || p.canvas.height !== H) { p.canvas.width = W; p.canvas.height = H; }
    // not resizeDrawingSurfaceToCanvas: it sizes from getBoundingClientRect, which a scaled ancestor shrinks
    if (p.r) { p.r.resizeToCanvas(); if (p.r.drawFrame) p.r.drawFrame(); }
    ink(p);
  }
  // Artboards whose ink follows the page (TailMark: forest on lime, lime on forest in the phone FAQ layout) bind
  // Icon.ink; copy the svg's computed `color` into it (re-run on resize, which is when the breakpoint flips it).
  function ink(p) {
    var c = p.vm && p.vm.color && p.vm.color('ink'); if (!c) return;
    var m = getComputedStyle(p.svg).color.match(/\d+(\.\d+)?/g); if (!m) return;
    if (c.rgb) c.rgb(+m[0], +m[1], +m[2]); else c.value = ((255 << 24) | (+m[0] << 16) | (+m[1] << 8) | +m[2]) >>> 0;
  }
  function start(el) {
    if (el.dataset.rviState) return; el.dataset.rviState = 'loading'; el.classList.add('rvi'); // managed from here on (the upgrade checker counts .rvi)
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
          var host = el.closest('[data-rvi-host]') || el.closest('a,button,li,article,header,dt,aside,.cw-scope-note,.question-tail') || el;
          var set = function (v) { return function () { if (hover && hover.value !== v) { hover.value = v; p.wake(); } }; };
          host.addEventListener('pointerenter', set(true)); host.addEventListener('pointerleave', set(false));
          host.addEventListener('focusin', set(true)); host.addEventListener('focusout', set(false));
          live.push(p);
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
    // the 0/60/100 ms stagger is applied when "seen" is set, so it survives icons that finish loading together
    p.see = function () { if (!p.seen) { p.pendingSeen = true; return; } if (p.seen.value || p.seeT) return;
      p.seeT = setTimeout(function () { p.seen.value = true; p.wake(); }, p.delay || 0); };
    el._rvi = p;
  }
  var GAPS = [0, 60, 100, 130, 150];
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
  function later() { if ('requestIdleCallback' in window) requestIdleCallback(go, { timeout: 2500 }); else setTimeout(go, 1200); }
  if (document.readyState === 'complete') later(); else window.addEventListener('load', later);
})();
