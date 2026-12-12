// Juniper House plan-your-night icons (upgrade section B3, 2026-12-13): four small Rive marks, artboards PlanMusic,
// PlanDate, PlanGroup, PlanAccess of rive/jh-icons.riv (source: chatgpt-handoffs/juniper-house/rive-icons/scene.rml).
// Personality "stage lights coming up": warm ease-out, things rise into the light and settle. Recipe:
// chatgpt-handoffs/RIVE-ICONS-TEMPLATE.md. NOT LOADED until the .riv is published (the script tag in index.html is
// commented out); the page is complete with the posters alone.
// - Markup: <span class="pp-ico"><span class="jh-rvi" data-rvi="PlanMusic"><svg ...poster...></svg></span></span>.
//   The poster IS the rest frame (pixel-checked for both inks), so it stays as-is with JS off, on any error, under
//   reduced motion and until the .riv is published. The slot only gets .rvi once this loader has taken it on.
// - Shares the one self-hosted runtime (rive/vendor/rive.js, @rive-app/canvas-lite) with rive-pieces.js through
//   window.__rvRuntimeP: never loaded twice. Same gate as the pieces: the first scroll, tap, key or pointer move
//   (or 8 s of quiet), then idle.
// - The canvas is laid exactly over the 22 px svg (the 44 px tile is the .pp-ico span around it), so nothing changes size.
// - Ink: the strokes follow the native button. On the picked night (aria-pressed="true") the page CSS turns the poster's
//   stroke #20140a on the amber tile; the loader copies the svg's computed stroke into Icon.ink whenever aria-pressed changes.
// - "seen" is set once at half visible (entrance plays once), staggered 0/60/100/130 ms from the moment "seen" is written
//   (Aguacates fix: icons that finish loading together still start apart); hover or focus on the night's button sets
//   "hover". No idle loops. An instance renders only while it has something to play: it pauses 700 ms after the last change.
(function () {
  var els = [].slice.call(document.querySelectorAll('.jh-rvi[data-rvi]'));
  if (!els.length || !window.fetch || !window.Promise) return;
  var motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  if (motion.matches) return;
  // hover icons: desktop only, as on the other sites (Art Manager, 2026-12-13). Phones keep the posters.
  if (!window.matchMedia('(min-width: 1080px) and (hover: hover) and (pointer: fine)').matches) return;
  var RIV = 'rive/jh-icons.riv?v=i1', SRC = 'rive/vendor/rive.js', fileP = null, live = [];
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
  // canvas over the svg box (SVGElement has no offsetLeft: place from the two rects)
  function place(p) {
    var h = p.el.getBoundingClientRect(), b = p.svg.getBoundingClientRect();
    if (b.width <= 0 || b.height <= 0) return;
    var c = p.canvas.style; c.left = (b.left - h.left) + 'px'; c.top = (b.top - h.top) + 'px'; c.width = b.width + 'px'; c.height = b.height + 'px';
    var dpr = window.devicePixelRatio || 1, W = Math.round(b.width * dpr), H = Math.round(b.height * dpr);
    if (p.canvas.width !== W || p.canvas.height !== H) { p.canvas.width = W; p.canvas.height = H; }
    if (p.r) { if (p.r.resizeToCanvas) p.r.resizeToCanvas(); else p.r.resizeDrawingSurfaceToCanvas(dpr); }
  }
  function ink(p) {
    var c = p.vm && p.vm.color && p.vm.color('ink'); if (!c) return;
    var m = getComputedStyle(p.svg).stroke.match(/\d+(\.\d+)?/g); if (!m || m.length < 3) return;
    var v = [+m[0], +m[1], +m[2]];
    if (c.rgb) c.rgb(v[0], v[1], v[2]); else c.value = ((255 << 24) | (v[0] << 16) | (v[1] << 8) | v[2]) >>> 0;
    p.wake();
  }
  function start(el) {
    if (el._rvi) return el._rvi;
    el.dataset.rviState = 'loading'; el.classList.add('rvi');
    var svg = el.querySelector('svg'), canvas = document.createElement('canvas'), host = el.closest('button') || el;
    canvas.setAttribute('aria-hidden', 'true'); el.appendChild(canvas);
    var p = el._rvi = { el: el, svg: svg, canvas: canvas, r: null, vm: null, timer: 0, seen: null, delay: 0 };
    place(p);
    p.wake = function () { if (!p.r) return; p.r.play(); clearTimeout(p.timer); p.timer = setTimeout(function () { p.r.pause(); }, 700); };
    // the stagger is applied when "seen" is written, so it survives icons that finish loading together
    p.see = function () { if (!p.seen) { p.pendingSeen = true; return; } if (p.seen.value || p.seeT) return;
      p.seeT = setTimeout(function () { p.seen.value = true; p.wake(); }, p.delay || 0); };
    function fail() { el.dataset.rviState = 'error'; el.classList.remove('rvi', 'is-live'); canvas.remove(); }
    file().then(function (src) {
      var opt = { canvas: canvas, artboard: el.dataset.rvi, stateMachines: 'Main', autoplay: true, autoBind: true,
        layout: new rive.Layout({ fit: rive.Fit.Contain, alignment: rive.Alignment.Center }),
        onLoad: function () {
          p.vm = p.r.viewModelInstance; place(p); ink(p);
          var hover = p.vm && p.vm.boolean('hover'); p.seen = p.vm && p.vm.boolean('seen');
          var set = function (v) { return function () { if (hover && hover.value !== v) { hover.value = v; p.wake(); } }; };
          host.addEventListener('pointerenter', set(true)); host.addEventListener('pointerleave', set(false));
          host.addEventListener('focusin', set(true)); host.addEventListener('focusout', set(false));
          // picked night: follow the native aria-pressed state (the page's own click handler sets it)
          if ('MutationObserver' in window) new MutationObserver(function () { requestAnimationFrame(function () { ink(p); }); })
            .observe(host, { attributes: true, attributeFilter: ['aria-pressed'] });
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
    return p;
  }
  var GAPS = [0, 60, 100, 130];
  function go() {
    if (!('IntersectionObserver' in window)) return;
    var near = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { near.unobserve(e.target); start(e.target); } }); }, { rootMargin: '200px 0px' });
    var seen = new IntersectionObserver(function (es) {
      var n = 0;
      es.forEach(function (e) {
        if (!e.isIntersecting) return; seen.unobserve(e.target);
        var p = start(e.target); p.delay = GAPS[Math.min(n++, GAPS.length - 1)]; p.see();
      });
    }, { threshold: 0.5 });
    els.forEach(function (el) { near.observe(el); seen.observe(el); });
    window.addEventListener('resize', function () { live.forEach(place); });
  }
  if (motion.addEventListener) motion.addEventListener('change', function (e) {
    if (!e.matches) return;
    live.forEach(function (p) { try { p.r.cleanup(); } catch (err) {} p.el.classList.remove('rvi', 'is-live'); p.canvas.remove(); });
  });
  // the same gate as rive-pieces.js: first scroll / tap / key / pointer move, or 8 s of quiet, then idle
  var armed = false, evs = ['scroll', 'pointermove', 'pointerdown', 'touchstart', 'keydown', 'wheel'];
  function arm() {
    if (armed) return; armed = true;
    evs.forEach(function (n) { window.removeEventListener(n, arm, true); });
    if ('requestIdleCallback' in window) requestIdleCallback(go, { timeout: 2500 }); else setTimeout(go, 1200);
  }
  function wait() { evs.forEach(function (n) { window.addEventListener(n, arm, { capture: true, passive: true }); }); setTimeout(arm, 8000); }
  if (document.readyState === 'complete') wait(); else window.addEventListener('load', wait);
})();
