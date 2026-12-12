// Paty's Café info icons (upgrade section B3, 2026-12-13): four small Rive marks, artboards PtyStore, PtyCar, PtyPhone,
// PtyCard of rive/paty-icons.riv (source: chatgpt-handoffs/patys-cafe/rive-icons/scene.rml). Separate from paty.riv
// (the approved logo, pin, HOLA sign and pancakes). Personality "a pour settling": soft ease-out, no snap.
// Recipe: chatgpt-handoffs/RIVE-ICONS-TEMPLATE.md; loader copied from the Aguacates mockup (rive/ag-icons.js), stagger fix included.
// - Markup: <span class="pc-rvi" data-rvi="PtyStore"><svg ...poster...></svg></span> in order "Three ways to grab it" and
//   visit "Before you come". The poster IS the rest frame (pixel-checked), so it stays as-is with JS off, on any error,
//   under reduced motion and until the .riv is published.
// - Shares the one self-hosted runtime (rive/vendor/rive.js, @rive-app/canvas-lite) with rive-pieces.js through
//   window.__rvRuntimeP: never loaded twice.
// - The canvas is laid exactly over the poster svg's CONTENT box (the 2.5rem glyph inside the 3.5rem cup-label sticker,
//   which is CSS padding/background on the svg), so the sticker stays as drawn and nothing changes size (no shift);
//   the slot only gets the .rvi class once this loader has taken it on.
// - Loads after load + idle, only for icons near the viewport; "seen" is set once at half visible (entrance plays once),
//   staggered 0/60/100 ms; hover or focus anywhere on the card sets "hover". No idle loops.
// - An instance only renders while it has something to play: it pauses 700 ms after the last change.
(function () {
  var els = [].slice.call(document.querySelectorAll('.pc-rvi[data-rvi]'));
  if (!els.length || !window.fetch || !window.Promise) return;
  var motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  if (motion.matches) return;
  // hover icons: desktop only, as on sites 17 and 18 (Art Manager, 2026-12-13). Phones keep the posters.
  if (!window.matchMedia('(min-width: 1080px) and (hover: hover) and (pointer: fine)').matches) return;
  var RIV = 'rive/paty-icons.riv?v=i1', SRC = 'rive/vendor/rive.js', fileP = null, live = [];
  function runtime() {
    if (!window.__rvRuntimeP) window.__rvRuntimeP = new Promise(function (ok, no) {
      if (window.rive && window.rive.Rive) return ok();
      var s = document.createElement('script'); s.src = SRC; s.onload = ok; s.onerror = no; document.head.appendChild(s);
    }).then(function () { rive.RuntimeLoader.setWasmUrl('rive/vendor/rive.wasm'); if (rive.RuntimeLoader.setWasmFallbackUrl) rive.RuntimeLoader.setWasmFallbackUrl(null); });
    return window.__rvRuntimeP;
  }
  function file() {
    if (!fileP) fileP = runtime().then(function () { return fetch(RIV); }).then(function (r) { if (!r.ok) throw r; return r.arrayBuffer(); })
      .then(function (buf) {
        if (!rive.RiveFile) return { buffer: buf };
        var f = new rive.RiveFile({ buffer: buf });
        return f.init().then(function () { return { riveFile: f }; }, function () { return { buffer: buf }; });
      });
    return fileP;
  }
  // The canvas covers exactly the poster svg's content box (the 40 x 40 glyph inside the 56 px sticker's 8 px padding).
  function place(p) {
    var h = p.el.getBoundingClientRect(), b = p.svg.getBoundingClientRect(), cs = getComputedStyle(p.svg);
    var pl = parseFloat(cs.paddingLeft) || 0, pt = parseFloat(cs.paddingTop) || 0, pr = parseFloat(cs.paddingRight) || 0, pb = parseFloat(cs.paddingBottom) || 0;
    var s = { left: b.left + pl, top: b.top + pt, width: b.width - pl - pr, height: b.height - pt - pb };
    if (s.width <= 0 || s.height <= 0) return;
    var c = p.canvas.style; c.left = (s.left - h.left) + 'px'; c.top = (s.top - h.top) + 'px'; c.width = s.width + 'px'; c.height = s.height + 'px';
    var dpr = window.devicePixelRatio || 1, W = Math.round(s.width * dpr), H = Math.round(s.height * dpr);
    if (p.canvas.width !== W || p.canvas.height !== H) { p.canvas.width = W; p.canvas.height = H; }
    if (p.r) p.r.resizeDrawingSurfaceToCanvas(dpr);
  }
  function start(el) {
    if (el.dataset.rviState) return; el.dataset.rviState = 'loading'; el.classList.add('rvi');
    var svg = el.querySelector('svg'), canvas = document.createElement('canvas');
    canvas.setAttribute('aria-hidden', 'true'); el.appendChild(canvas);
    var p = { el: el, svg: svg, canvas: canvas, r: null, timer: 0 };
    el._rvi = p; place(p);
    p.wake = function () { if (!p.r) return; p.r.play(); clearTimeout(p.timer); p.timer = setTimeout(function () { p.r.pause(); }, 700); };
    // the 0/60/100 ms stagger is applied when "seen" is set, so it survives icons that finish loading together
    p.see = function () { if (!p.seen) { p.pendingSeen = true; return; } if (p.seen.value || p.seeT) return;
      p.seeT = setTimeout(function () { p.seen.value = true; p.wake(); }, p.delay || 0); };
    function fail() { el.dataset.rviState = 'error'; el.classList.remove('rvi', 'is-live'); canvas.remove(); }
    file().then(function (src) {
      var opt = { canvas: canvas, artboard: el.dataset.rvi, stateMachine: 'Main', autoplay: true, autoBind: true,
        layout: new rive.Layout({ fit: rive.Fit.Contain, alignment: rive.Alignment.Center }),
        onLoad: function () {
          var vm = p.r.viewModelInstance; place(p);
          var hover = vm && vm.boolean('hover'); p.seen = vm && vm.boolean('seen');
          var host = el.closest('li') || el;
          var set = function (v) { return function () { if (hover && hover.value !== v) { hover.value = v; p.wake(); } }; };
          host.addEventListener('pointerenter', set(true)); host.addEventListener('pointerleave', set(false));
          host.addEventListener('focusin', set(true)); host.addEventListener('focusout', set(false));
          live.push(p);
          requestAnimationFrame(function () { requestAnimationFrame(function () { el.classList.add('is-live'); el.dataset.rviState = 'live'; }); });
          if ('ResizeObserver' in window) new ResizeObserver(function () { place(p); }).observe(svg);
          if (p.pendingSeen) p.see();
          p.wake();
        },
        onLoadError: fail
      };
      for (var k in src) opt[k] = src[k];
      p.r = new rive.Rive(opt);
    }).catch(fail);
  }
  var GAPS = [0, 60, 100];
  function go() {
    if (!('IntersectionObserver' in window)) return;
    var near = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { near.unobserve(e.target); start(e.target); } }); }, { rootMargin: '200px 0px' });
    var seen = new IntersectionObserver(function (es) {
      var n = 0;
      es.forEach(function (e) {
        if (!e.isIntersecting) return; seen.unobserve(e.target);
        var el = e.target, d = GAPS[Math.min(n++, GAPS.length - 1)];
        if (!el._rvi) start(el); el._rvi.delay = d; el._rvi.see();
      });
    }, { threshold: 0.5 });
    els.forEach(function (el) { near.observe(el); seen.observe(el); });
  }
  if (motion.addEventListener) motion.addEventListener('change', function (e) {
    if (!e.matches) return;
    live.forEach(function (p) { try { p.r.cleanup(); } catch (err) {} p.el.classList.remove('rvi', 'is-live'); p.canvas.remove(); });
  });
  function later() { if ('requestIdleCallback' in window) requestIdleCallback(go, { timeout: 2500 }); else setTimeout(go, 1200); }
  if (document.readyState === 'complete') later(); else window.addEventListener('load', later);
})();
