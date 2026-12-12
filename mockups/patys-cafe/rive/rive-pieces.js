// Paty's Café Rive pieces: the logo mark (pink cup, steam curls, bean), the heart-pancake stack by the breakfast list,
// the map pin in Visit and the hanging HOLA sign by the hours. All artboards of rive/paty.riv
// (source: ../rive-paty/gen.py; the posters are the same SVG art). Loader adapted from the Ortega mockup.
// Runtime: @rive-app/canvas-lite 2.58.0, self-hosted in rive/vendor (MIT). Built locally with the Rive CLI; no scripts, so no signing.
// - Each piece is <span class="rv" data-rv="Artboard"> holding a poster (img) and a canvas. The poster shows first and stays
//   with JS off, on any load error, and under reduced motion (the runtime is never loaded then).
// - Pieces start near the viewport (one shared .riv fetch) and pause when they scroll away.
// - Hover AND keyboard focus on the host ([data-rv-host]) set the artboard's "hover" view-model boolean. A tap counts as a hover.
// - Canvas backing store = CSS size x devicePixelRatio, re-set on resize and DPR change.
(function () {
  var live = [];
  var pieces = [].slice.call(document.querySelectorAll('.rv[data-rv]'));
    var wanted = {};
  window.PatyRive = { set: function (name, v) { wanted[name] = v; live.forEach(function (p) { if (p.el.dataset.rv === name && p.hover) p.hover.value = v; }); } };
  if (!pieces.length) return;
  var motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  if (motion.matches) return; // posters only

  var bufferP = null;
  function loadScript(src) {
    return new Promise(function (resolve, reject) {
      var s = document.createElement('script'); s.src = src; s.onload = resolve; s.onerror = reject;
      document.head.appendChild(s);
    });
  }
  // one runtime per page, shared with rive/paty-icons.js through window.__rvRuntimeP (section B3, 2026-12-13)
  function runtime() {
    if (!window.__rvRuntimeP) window.__rvRuntimeP = (window.rive && window.rive.Rive ? Promise.resolve() : loadScript('rive/vendor/rive.js')).then(function () {
      rive.RuntimeLoader.setWasmUrl('rive/vendor/rive.wasm');
      if (rive.RuntimeLoader.setWasmFallbackUrl) rive.RuntimeLoader.setWasmFallbackUrl(null);
    });
    return window.__rvRuntimeP;
  }
  function riv() {
    if (!bufferP) bufferP = fetch('rive/paty.riv?v=1').then(function (r) { if (!r.ok) throw r; return r.arrayBuffer(); });
    return bufferP;
  }

  function sizeCanvas(p) {
    if (!p.r) return;
    var rect = p.canvas.getBoundingClientRect();
    if (!rect.width) return;
    var dpr = window.devicePixelRatio || 1;
    var w = Math.round(rect.width * dpr), h = Math.round(rect.height * dpr);
    if (p.canvas.width !== w || p.canvas.height !== h) { p.canvas.width = w; p.canvas.height = h; }
    if (p.r.resizeToCanvas) p.r.resizeToCanvas(); else p.r.resizeDrawingSurfaceToCanvas(dpr);
  }
  function watchDpr() {
    var mq = window.matchMedia('(resolution: ' + (window.devicePixelRatio || 1) + 'dppx)');
    var on = function () { mq.removeEventListener('change', on); live.forEach(sizeCanvas); watchDpr(); };
    mq.addEventListener('change', on);
  }

  function start(el) {
    if (el.dataset.rvState) return;
    el.dataset.rvState = 'loading';
    var canvas = el.querySelector('canvas');
    var p = { el: el, canvas: canvas, r: null, hover: null };
    Promise.all([runtime(), riv()]).then(function (res) {
      p.r = new rive.Rive({
        buffer: res[1].slice(0), canvas: canvas, artboard: el.dataset.rv, stateMachine: 'Main',
        autoplay: true, autoBind: true,
        layout: new rive.Layout({ fit: rive.Fit.Contain, alignment: rive.Alignment.Center }),
        onLoad: function () {
          sizeCanvas(p);
          var vmi = p.r.viewModelInstance;
          p.hover = vmi && vmi.boolean('hover');
          if (el.dataset.rv in wanted && p.hover) p.hover.value = wanted[el.dataset.rv];
          var host = el.closest('[data-rv-host]');
          if (host) {
          var set = function (v) { return function () { if (p.hover) p.hover.value = v; }; };
          host.addEventListener('pointerenter', set(true));
          host.addEventListener('pointerleave', set(false));
          host.addEventListener('focusin', set(true));
          host.addEventListener('focusout', set(false));
          host.addEventListener('touchstart', function () { if (p.hover) { p.hover.value = true; clearTimeout(p.t); p.t = setTimeout(function () { p.hover.value = false; }, 1400); } }, { passive: true });
          }
          live.push(p);
          requestAnimationFrame(function () { el.classList.add('is-live'); el.dataset.rvState = 'live'; });
          if ('ResizeObserver' in window) new ResizeObserver(function () { sizeCanvas(p); }).observe(canvas);
          if ('IntersectionObserver' in window) new IntersectionObserver(function (es) { es.forEach(function (e) { try { if (e.isIntersecting) p.r.play(); else p.r.pause(); } catch (err) {} }); }).observe(el);
        },
        onLoadError: function () { el.dataset.rvState = 'error'; }
      });
    }).catch(function () { el.dataset.rvState = 'error'; });
  }

  function go() {
    if ('IntersectionObserver' in window) {
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (e) { if (e.isIntersecting) { io.unobserve(e.target); start(e.target); } });
      }, { rootMargin: '300px 0px' });
      pieces.forEach(function (el) { io.observe(el); });
    } else pieces.forEach(start);
    window.addEventListener('resize', function () { live.forEach(sizeCanvas); });
    watchDpr();
  }
  // a reader who switches reduced motion on mid-visit: stop and fall back to the posters
  motion.addEventListener('change', function (e) {
    if (!e.matches) return;
    live.forEach(function (p) { try { p.r.cleanup(); } catch (err) {} p.el.classList.remove('is-live'); });
  });
  if (document.readyState === 'complete') go(); else window.addEventListener('load', go);
})();
