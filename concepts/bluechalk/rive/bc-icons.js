// Bluechalk trust-strip and worry-card icons (upgrade section B3, 2026-12-13): eight small Rive marks, artboards
// TrHome, TrEstimate, TrTexture, TrFloor, WoDust, WoPatch, WoRoller, WoClock of rive/bc-icons.riv
// (source: chatgpt-handoffs/bluechalk/rive-icons/scene.rml). Personality: a trade crew, crisp and physical, chalk-snap.
// Recipe: chatgpt-handoffs/RIVE-ICONS-TEMPLATE.md. Separate from rive/bluechalk.riv (Logo, Steps, Feather, Rake), which is untouched.
// - Markup: <span class="bc-rvi" data-rvi="TrHome"><svg ...the approved glyph, unchanged...></svg></span>. The wrapper is
//   display:contents, so the svg stays the flex/grid item it always was (no layout change). The poster IS the rest frame
//   (pixel-checked), so it stays as-is with JS off, on any error, under reduced motion and until the .riv is published.
// - Shares the one self-hosted runtime (rive/vendor/rive.js, @rive-app/canvas-lite) with rive-pieces.js through
//   window.__rvRuntimeP, and waits for the same first scroll / pointer / touch / key (or 7 s) before loading anything.
// - The canvas is laid exactly over the svg's CONTENT box (inside the CSS tile's padding), positioned in the card (li),
//   so the tile, its hard shadow and its hover colour stay CSS and nothing changes size (no shift).
// - The trust glyphs draw themselves on in CSS when their cell arrives; a trust slot goes live only after that draw-on
//   has finished, so the canvas never replaces a half-drawn poster.
// - "seen" is set once at half visible (entrance plays once), staggered 0/60/100/130 ms when set (not at start()), so
//   icons that finish loading together still stagger. Hover or focus anywhere on the card sets "hover". No idle loops.
// - An instance only renders while it has something to play: it pauses 700 ms after the last change.
(function () {
  var els = [].slice.call(document.querySelectorAll('.bc-rvi[data-rvi]'));
  if (!els.length || !window.fetch || !window.Promise) return;
  var motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  if (motion.matches) return;
  // hover icons: desktop only, as on the other sites (Art Manager, 2026-12-13). Phones keep the posters.
  if (!window.matchMedia('(min-width: 1080px) and (hover: hover) and (pointer: fine)').matches) return;
  var RIV = 'rive/bc-icons.riv?v=i1', SRC = 'rive/vendor/rive.js', fileP = null, live = [];
  function runtime() {
    if (!window.__rvRuntimeP) window.__rvRuntimeP = (window.rive && window.rive.Rive ? Promise.resolve() : new Promise(function (ok, no) {
      var s = document.createElement('script'); s.src = SRC; s.onload = ok; s.onerror = no; document.head.appendChild(s);
    })).then(function () { rive.RuntimeLoader.setWasmUrl('rive/vendor/rive.wasm'); rive.RuntimeLoader.setWasmFallbackUrl(null); });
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
  // canvas = the svg's content box, measured from the card (the canvas's containing block), inside the card's border
  function place(p) {
    var host = p.canvas.offsetParent || p.host, h = host.getBoundingClientRect(), hs = getComputedStyle(host);
    var b = p.svg.getBoundingClientRect(), cs = getComputedStyle(p.svg);
    var pl = parseFloat(cs.paddingLeft) || 0, pt = parseFloat(cs.paddingTop) || 0, pr = parseFloat(cs.paddingRight) || 0, pb = parseFloat(cs.paddingBottom) || 0;
    var w = b.width - pl - pr, ht = b.height - pt - pb;
    if (w <= 0 || ht <= 0) return;
    var c = p.canvas.style;
    c.left = (b.left + pl - h.left - (parseFloat(hs.borderLeftWidth) || 0)) + 'px';
    c.top = (b.top + pt - h.top - (parseFloat(hs.borderTopWidth) || 0)) + 'px';
    c.width = w + 'px'; c.height = ht + 'px';
    var dpr = window.devicePixelRatio || 1, W = Math.round(w * dpr), H = Math.round(ht * dpr);
    if (p.canvas.width !== W || p.canvas.height !== H) { p.canvas.width = W; p.canvas.height = H; }
    if (p.r) p.r.resizeDrawingSurfaceToCanvas(dpr);
  }
  // a trust cell draws its glyph on in CSS once it has .is-in: go live only after that has finished
  function drawn(p) {
    return new Promise(function (ok) {
      var cell = p.svg.closest('.trust li');
      function settle() {
        requestAnimationFrame(function () {
          var an = p.svg.getAnimations ? p.svg.getAnimations({ subtree: true }) : [];
          Promise.all(an.map(function (a) { return a.finished.catch(function () {}); })).then(function () { ok(); });
        });
      }
      if (!cell || cell.classList.contains('is-in') || !document.documentElement.classList.contains('js')) return settle();
      var mo = new MutationObserver(function () { if (cell.classList.contains('is-in')) { mo.disconnect(); settle(); } });
      mo.observe(cell, { attributes: true, attributeFilter: ['class'] });
    });
  }
  function start(el) {
    if (el.dataset.rviState) return; el.dataset.rviState = 'loading';
    var svg = el.querySelector('svg'), canvas = document.createElement('canvas');
    canvas.setAttribute('aria-hidden', 'true'); el.appendChild(canvas);
    var p = { el: el, svg: svg, canvas: canvas, host: el.closest('li') || el.parentNode, r: null, timer: 0 };
    el._rvi = p; place(p);
    p.wake = function () { if (!p.r) return; p.r.play(); clearTimeout(p.timer); p.timer = setTimeout(function () { p.r.pause(); }, 700); };
    p.see = function () { if (!p.seen) { p.pendingSeen = true; return; } if (p.seen.value || p.seeT) return;
      p.seeT = setTimeout(function () { p.seen.value = true; p.wake(); }, p.delay || 0); };
    function fail() { el.dataset.rviState = 'error'; el.classList.remove('rvi', 'is-live'); canvas.remove(); }
    Promise.all([file(), drawn(p)]).then(function (res) {
      var src = res[0];
      var opt = { canvas: canvas, artboard: el.dataset.rvi, stateMachine: 'Main', autoplay: true, autoBind: true,
        layout: new rive.Layout({ fit: rive.Fit.Contain, alignment: rive.Alignment.Center }),
        onLoad: function () {
          var vm = p.r.viewModelInstance; place(p);
          var hover = vm && vm.boolean('hover'); p.seen = vm && vm.boolean('seen');
          var set = function (v) { return function () { if (hover && hover.value !== v) { hover.value = v; p.wake(); } }; };
          p.host.addEventListener('pointerenter', set(true)); p.host.addEventListener('pointerleave', set(false));
          p.host.addEventListener('focusin', set(true)); p.host.addEventListener('focusout', set(false));
          live.push(p);
          requestAnimationFrame(function () { requestAnimationFrame(function () { el.classList.add('rvi', 'is-live'); el.dataset.rviState = 'live'; }); });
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
  var GAPS = [0, 60, 100, 130, 150];
  function go() {
    if (!('IntersectionObserver' in window)) return;
    var near = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { near.unobserve(e.target); start(e.target._slot); } }); }, { rootMargin: '200px 0px' });
    var seen = new IntersectionObserver(function (es) {
      var n = 0;
      es.forEach(function (e) {
        if (!e.isIntersecting) return; seen.unobserve(e.target);
        var el = e.target._slot, d = GAPS[Math.min(n++, GAPS.length - 1)];
        if (!el._rvi) start(el); el._rvi.delay = d; el._rvi.see();
      });
    }, { threshold: 0.5 });
    // a display:contents wrapper has no box to observe, so both observers watch the svg and map back to its slot
    els.forEach(function (el) { var t = el.querySelector('svg'); t._slot = el; near.observe(t); seen.observe(t); });
  }
  if (motion.addEventListener) motion.addEventListener('change', function (e) {
    if (!e.matches) return;
    live.forEach(function (p) { try { p.r.cleanup(); } catch (err) {} p.el.classList.remove('rvi', 'is-live'); p.canvas.remove(); });
  });
  // same gate as rive-pieces.js: nothing loads before the first scroll, pointer move, touch, key or wheel (or 7 s), then idle
  var armed = false, EV = ['scroll', 'pointermove', 'touchstart', 'keydown', 'wheel'];
  function arm() {
    if (armed) return; armed = true;
    EV.forEach(function (t) { window.removeEventListener(t, arm, true); });
    if ('requestIdleCallback' in window) requestIdleCallback(go, { timeout: 2500 }); else setTimeout(go, 600);
  }
  function wait() { EV.forEach(function (t) { window.addEventListener(t, arm, { capture: true, passive: true }); }); setTimeout(arm, 7000); }
  if (document.readyState === 'complete') wait(); else window.addEventListener('load', wait);
})();
