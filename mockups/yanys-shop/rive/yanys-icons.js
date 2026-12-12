// Yany's Shop icons in cards, tickets and fact slots (upgrade section B3, 2026-12-13): artboards of rive/yanys-icons.riv
// (source: chatgpt-handoffs/yanys-shop/rive-icons/scene.rml). Recipe: chatgpt-handoffs/RIVE-ICONS-TEMPLATE.md.
//   ShieldT PinT HeartT CardT  the FAQ policy tickets (faq.html)       PinC  the Talk to Yany card's Charlotte line (faq.html)
//   PinF ShieldF CardF         the facts strip (index.html)            Step1-3  the "From Charlotte to your door" stamps (index.html)
// Personality: stamped, picked up and set down. Never spun or bounced, no idle loops.
// - Markup: <span data-rvi="PinT"><svg ...poster...></svg></span>. The poster IS the rest frame (pixel-checked), so it
//   stays as-is with JS off, on any error, under reduced motion and until the .riv is published.
// - Shares the one self-hosted runtime (rive/vendor/rive.js, canvas-lite) with yany-rive.js via window.__rvRuntimeP.
// - Icon artboards are the 24 grid padded 48/11 units a side, so the canvas is laid over the poster svg's box grown by
//   4 px on every side at the 22 px slot size (whole device pixels, same phase as the poster): the slot itself never changes size (no shift), the moving part has 3-4 px to travel.
//   Stamp artboards (44) match their svg box exactly.
// - Loads after load + idle, only near the viewport; "seen" is set once at half visible (the entrance plays once),
//   staggered 0/60/100/130 ms (the step stamps 0/120/200, stamped in order). Hover or focus on the ticket, fact line or
//   step row sets "hover". An instance renders only while it has something to play: it pauses 700 ms after the last change.
(function () {
  var els = [].slice.call(document.querySelectorAll('[data-rvi]'));
  if (!els.length || !window.fetch || !window.Promise) return;
  var motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  if (motion.matches) return;
  // hover icons: desktop only (Art Manager, 2026-12-13, Fresh Eyes site-18). Phones and touch keep the posters and never load the runtime for them.
  if (!window.matchMedia('(min-width: 1080px) and (hover: hover) and (pointer: fine)').matches) return;
  var cn = navigator.connection; // posters only on Save-Data or 2G
  if (cn && (cn.saveData || /2g/.test(cn.effectiveType || ''))) return;
  var RIV = 'rive/yanys-icons.riv?v=1', SRC = 'rive/vendor/rive.js', fileP = null, live = [];
  function runtime() {
    if (window.rive && window.rive.Rive) return Promise.resolve();
    if (!window.__rvRuntimeP) window.__rvRuntimeP = new Promise(function (ok, no) {
      var s = document.querySelector('script[src="' + SRC + '"]');
      if (!s) { s = document.createElement('script'); s.src = SRC; document.head.appendChild(s); }
      s.addEventListener('load', ok); s.addEventListener('error', no);
    }).then(function () { rive.RuntimeLoader.setWasmUrl('rive/vendor/rive.wasm'); });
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
  function stamp(el) { return /^Step/.test(el.dataset.rvi); }
  // The canvas covers the poster svg's box, grown by the artboard padding (4 px a side for icons, none for stamps).
  function place(p) {
    var h = p.el.getBoundingClientRect(), s = p.svg.getBoundingClientRect();
    if (!s.width || !s.height) return;
    var g = stamp(p.el) ? 0 : s.width * 2 / 11; // 48/11 of 24 units = 4 px at 22 px
    // absolute offsets start inside the host's border (the ticket discs have a 1.5 px ring)
    var cs = getComputedStyle(p.el), bl = parseFloat(cs.borderLeftWidth) || 0, bt = parseFloat(cs.borderTopWidth) || 0;
    var c = p.canvas.style; c.left = (s.left - h.left - bl - g) + 'px'; c.top = (s.top - h.top - bt - g) + 'px';
    c.width = (s.width + 2 * g) + 'px'; c.height = (s.height + 2 * g) + 'px';
    var dpr = window.devicePixelRatio || 1, W = Math.round((s.width + 2 * g) * dpr), H = Math.round((s.height + 2 * g) * dpr);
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
    // the stagger is applied when "seen" is set, so it survives icons that finish loading together
    p.see = function () { if (!p.seen) { p.pendingSeen = true; return; } if (p.seen.value || p.seeT) return;
      p.seeT = setTimeout(function () { p.seen.value = true; p.wake(); }, p.delay || 0); };
    function fail() { el.dataset.rviState = 'error'; el.classList.remove('rvi', 'is-live'); canvas.remove(); }
    file().then(function (src) {
      var opt = { canvas: canvas, artboard: el.dataset.rvi, stateMachines: 'Main', autoplay: true, autoBind: true,
        layout: new rive.Layout({ fit: rive.Fit.Contain, alignment: rive.Alignment.Center }),
        onLoad: function () {
          var vm = p.r.viewModelInstance; place(p);
          var hover = vm && vm.boolean('hover'); p.seen = vm && vm.boolean('seen');
          var host = el.closest('li, p') || el;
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
  var GAPS = [0, 60, 100, 130, 150], STAMPS = [0, 120, 200];
  function go() {
    if (!('IntersectionObserver' in window)) return;
    var near = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { near.unobserve(e.target); start(e.target); } }); }, { rootMargin: '200px 0px' });
    var seen = new IntersectionObserver(function (es) {
      var n = 0, m = 0;
      es.forEach(function (e) {
        if (!e.isIntersecting) return; seen.unobserve(e.target);
        var el = e.target, d = stamp(el) ? STAMPS[Math.min(m++, 2)] : GAPS[Math.min(n++, GAPS.length - 1)];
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
