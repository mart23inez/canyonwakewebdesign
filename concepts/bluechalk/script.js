/* Bluechalk Drywall & Texture: concept site script (home, services, about).
   No libraries. Everything is progressive: with JS off the pages read top to bottom, all FAQ answers show,
   the menu is a plain list and the form posts to FORM_ENDPOINT. */
(function () {
  'use strict';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return [].slice.call((r || document).querySelectorAll(s)); };
  var reduceQ = window.matchMedia('(prefers-reduced-motion: reduce)');
  var finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');

  /* =========================================================
     TEXTURE ENGINE
     A height map per texture, turned into surface normals once, then lit by a point light held close to the wall
     (raking light). Re-lighting only needs one dot product per pixel, so the light can follow the pointer.
     Sizes are in "wall units": 1 unit is about 1 CSS px on a 1000px-wide wall, so a texture looks the same size
     whatever the canvas resolution.
     ========================================================= */
  var TEX = (function () {
    var P = new Uint8Array(512), G = new Float32Array(256);
    var seed = 1337;
    function rnd() { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }
    for (var i = 0; i < 256; i++) { P[i] = i; G[i] = rnd(); }
    for (i = 255; i > 0; i--) { var j = Math.floor(rnd() * (i + 1)), t = P[i]; P[i] = P[j]; P[j] = t; }
    for (i = 0; i < 256; i++) P[i + 256] = P[i];
    function noise(x, y) {
      var xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
      var X = xi & 255, Y = yi & 255;
      var a = G[P[P[X] + Y]], b = G[P[P[X + 1] + Y]], c = G[P[P[X] + Y + 1]], d = G[P[P[X + 1] + Y + 1]];
      var u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
      return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
    }
    function fbm(x, y, oct) {
      var s = 0, amp = .5, f = 1, n = 0;
      for (var o = 0; o < oct; o++) { s += amp * noise(x * f + o * 17.3, y * f - o * 9.1); n += amp; amp *= .5; f *= 2.03; }
      return s / n;
    }
    function sstep(a, b, x) { var t = (x - a) / (b - a); t = t < 0 ? 0 : t > 1 ? 1 : t; return t * t * (3 - 2 * t); }
    /* splat field: each cell of size `cell` holds up to two splats of radius r0..r1, with wobbly edges and flattened
       tops (the trowel "knocks down" each splat), so they read as separate islands rather than a maze */
    function hash(i, j, k) { return G[P[(P[(i & 255)] + (j & 255)) & 511] ^ (k * 37 & 255)]; }
    function splats(X, Y, cell, r0, r1, dens) {
      var cx = Math.floor(X / cell), cy = Math.floor(Y / cell), best = 0;
      var wob = (noise(X / 3.2, Y / 3.2) - .5) * 3.2;
      for (var j = -1; j <= 1; j++) for (var i = -1; i <= 1; i++) {
        var gx = cx + i, gy = cy + j;
        for (var k = 0; k < 2; k++) {
          if (hash(gx, gy, k + 3) > dens) continue;
          var sx = (gx + hash(gx, gy, k)) * cell, sy = (gy + hash(gx, gy, k + 7)) * cell;
          var r = r0 + (r1 - r0) * hash(gx, gy, k + 11);
          var dx = (X - sx) / (1 + .35 * hash(gx, gy, k + 13)), dy = Y - sy;
          var d = Math.sqrt(dx * dx + dy * dy) + wob;
          if (d < r + 2) { var v = sstep(r + 1.6, r - 1.8, d) * (.85 + .15 * hash(gx, gy, k + 17)); if (v > best) best = v; }
        }
      }
      return best * (1 + .06 * noise(X / 2.4, Y / 2.4)) + fbm(X / 4.5, Y / 4.5, 2) * .07;
    }
    /* knockdown: compound splattered on, then knocked flat with a trowel. Few, large, irregular islands with flat
       tops and soft low edges, lots of plain wall between them; under raking light only one edge shades. */
    function knock(X, Y) {
      var cell = 64, cx = Math.floor(X / cell), cy = Math.floor(Y / cell), best = 0;
      var wob = (noise(X / 9, Y / 9) - .5) * 2 + (noise(X / 4.5, Y / 4.5) - .5) * .22;
      for (var j = -1; j <= 1; j++) for (var i = -1; i <= 1; i++) {
        var gx = cx + i, gy = cy + j;
        if (hash(gx, gy, 5) > .5) continue;
        var sx = (gx + .15 + .7 * hash(gx, gy, 1)) * cell, sy = (gy + .15 + .7 * hash(gx, gy, 8)) * cell;
        var r = 13 + 14 * hash(gx, gy, 12);
        var ang = hash(gx, gy, 14) * 3.14, ca = Math.cos(ang), sa = Math.sin(ang), el = 1 + .45 * hash(gx, gy, 15);
        var ux = X - sx, uy = Y - sy, ax = (ux * ca + uy * sa) / el, ay = -ux * sa + uy * ca;
        var d = Math.sqrt(ax * ax + ay * ay) * (1 + wob * .28);
        if (d < r + 7) { var v = sstep(r + 6.5, r - 7, d) * (.8 + .2 * hash(gx, gy, 18)); if (v > best) best = v; }
      }
      return best * (.92 + .08 * noise(X / 6, Y / 6)) + fbm(X / 6, Y / 6, 2) * .025;
    }
    /* height at wall-unit coords */
    var H = {
      orange: function (X, Y) { return fbm(X / 4.2, Y / 4.2, 3) * .75 + fbm(X / 13, Y / 13, 2) * .3; },
      knockdown: function (X, Y) { return knock(X, Y); },
      skip: function (X, Y) { return splats(X * .62, Y * 1.25, 30, 7, 15, .42) + fbm(X / 4, Y / 4, 2) * .05; },
      smooth: function (X, Y) { return fbm(X / 90, Y / 90, 2) * .35 + noise(X / 160, Y / 7) * .06; },
      popcorn: function (X, Y) { var n = fbm(X / 2.3, Y / 2.3, 3) * 1.1 + fbm(X / 7.5, Y / 7.5, 2) * .9; return Math.pow(n, 1.6) * 1.6; }
    };
    var K = { orange: 1.05, knockdown: .62, skip: 1.2, smooth: 1.4, popcorn: 1.5 };

    /* surface: {w, h, nx, ny, nz, alb} */
    function surface(type, w, h, unit, mod) {
      var n = w * h, ht = new Float32Array(n), f = H[type] || H.orange, x, y, i;
      for (y = 0; y < h; y++) for (x = 0; x < w; x++) ht[y * w + x] = f(x * unit + 31.7, y * unit + 12.9);
      var alb = new Float32Array(n); alb.fill(1);
      if (mod) mod(ht, alb, w, h, unit);
      var nx = new Float32Array(n), ny = new Float32Array(n), nz = new Float32Array(n), k = (K[type] || 1.5) / unit * .5;
      for (y = 0; y < h; y++) {
        var y0 = y > 0 ? y - 1 : y, y1 = y < h - 1 ? y + 1 : y;
        for (x = 0; x < w; x++) {
          i = y * w + x;
          var x0 = x > 0 ? x - 1 : x, x1 = x < w - 1 ? x + 1 : x;
          var dx = (ht[y * w + x1] - ht[y * w + x0]) * k, dy = (ht[y1 * w + x] - ht[y0 * w + x]) * k;
          var inv = 1 / Math.sqrt(dx * dx + dy * dy + 1);
          nx[i] = -dx * inv; ny[i] = -dy * inv; nz[i] = inv;
        }
      }
      return { w: w, h: h, nx: nx, ny: ny, nz: nz, alb: alb, ht: ht };
    }
    /* light: {x, y, z} in canvas px; base: [r,g,b].
       The relief is shaded relative to a flat wall under the same light, so the wall keeps its own colour and only
       the bumps darken or catch the light; a soft glow falls off away from the lamp. */
    function shade(ctx, s, L, base, img) {
      var w = s.w, h = s.h, d = img || ctx.createImageData(w, h), px = d.data;
      var R2 = (w * w + h * h) * (L.reach || .55), br = base[0], bg = base[1], bb = base[2];
      var gain = L.gain || 2.4, lo = L.lo == null ? .8 : L.lo, z2 = L.z * L.z;
      for (var y = 0, i = 0, p = 0; y < h; y++) {
        var ly = L.y - y, ly2 = ly * ly;
        for (var x = 0; x < w; x++, i++, p += 4) {
          var lx = L.x - x, d2 = lx * lx + ly2 + z2, inv = 1 / Math.sqrt(d2);
          var flat = L.z * inv, dif = (s.nx[i] * lx + s.ny[i] * ly + s.nz[i] * L.z) * inv;
          var rel = (dif - flat) * gain * (L.calm ? L.calm[0] + (1 - L.calm[0]) * sstep(L.calm[1], L.calm[2], x / w) : 1);
          if (rel < -.62) rel = -.62;
          var tone = lo + (1 - lo) * (R2 / (R2 + d2 - z2)) ;
          var I = tone * (1 + rel) * s.alb[i];
          px[p] = br * I; px[p + 1] = bg * I; px[p + 2] = bb * I * (.99 - .03 * (1 - tone)); px[p + 3] = 255;
        }
      }
      ctx.putImageData(d, 0, 0);
      return d;
    }
    return { surface: surface, shade: shade, fbm: fbm, noise: noise, sstep: sstep };
  })();
  window.BCTEX = TEX;

  function fitCanvas(c, scale, maxW) {
    var r = c.getBoundingClientRect();
    var w = Math.max(40, Math.round(Math.min(r.width * scale, maxW || 99999)));
    var h = Math.max(30, Math.round(w * r.height / Math.max(1, r.width)));
    if (c.width !== w || c.height !== h) { c.width = w; c.height = h; return true; }
    return false;
  }

  /* =========================================================
     MATCH YOUR TEXTURE: one wall, two states. The "before" canvas (a door-handle hole) is clipped to the left of
     the line; the "after" canvas (the same wall, repaired and textured) shows to its right. Dragging the line
     patches the hole. The chosen texture can be dropped into the estimate form in place.
     ========================================================= */
  var mt = $('#mt-stage');
  if (mt) {
    var cB = $('#mt-before'), cA = $('#mt-after'), rng = $('#mt-range');
    var NAMES = { orange: 'Orange peel', knockdown: 'Knockdown', skip: 'Skip trowel', smooth: 'Smooth', popcorn: 'Popcorn' };
    var checkedTex = $('input[name="mt-tex"]:checked');
    var mtTex = checkedTex ? checkedTex.value : 'knockdown', mtCache = {}, mtReady = false, demoRaf = 0;
    var HX = .34, HY = .5;
    var holeMod = function (ht, alb, w, h, unit) {
      var cx = w * HX, cy = h * HY, hole = h * .12;
      var x0 = Math.max(0, Math.floor(cx - hole * 1.6)), x1 = Math.min(w, Math.ceil(cx + hole * 1.6));
      var y0 = Math.max(0, Math.floor(cy - hole * 1.6)), y1 = Math.min(h, Math.ceil(cy + hole * 1.6));
      for (var y = y0; y < y1; y++) for (var x = x0; x < x1; x++) {
        var i = y * w + x, dx = x - cx, dy = y - cy, X = x * unit, Y = y * unit;
        var rr = hole * (1 + (TEX.noise(Math.atan2(dy, dx) * 3 + 5, 2) - .5) * .5), dist = Math.sqrt(dx * dx + dy * dy), q = dist / rr;
        if (q < 1) { ht[i] = -2.4 - 1.6 * (1 - q * q); alb[i] = .18 + .16 * q * q + (TEX.noise(X / 9, Y / 9) - .5) * .06 + (dx > 0 ? .05 : 0) * q; }
        else if (q < 1.12) { ht[i] = ht[i] * .3 - .2; alb[i] = 1.05 + (TEX.noise(X / 4, Y / 4) - .5) * .05; }
        else if (q < 1.45) { var k = (q - 1.12) / .33; ht[i] -= (1 - k) * .7; alb[i] = .88 + k * .12 + (TEX.noise(X / 3, Y / 3) - .5) * .05; }
      }
    };
    var mtLight = function (c) { return { x: -c.width * .14, y: c.height * .22, z: c.width * .11 }; };
    var renderMt = function () {
      var phone = window.innerWidth < 700;
      fitCanvas(cA, Math.min(phone ? 1.6 : 1.2, window.devicePixelRatio || 1), 1000);
      if (cB.width !== cA.width || cB.height !== cA.height) { cB.width = cA.width; cB.height = cA.height; }
      var key = mtTex + ':' + cA.width + 'x' + cA.height;
      if (!mtCache[key]) {
        var u = (mtTex === 'knockdown' ? 1100 : 760) / cA.width;
        mtCache[key] = { a: TEX.surface(mtTex, cA.width, cA.height, u), b: TEX.surface(mtTex, cA.width, cA.height, u, holeMod) };
      }
      var L = mtLight(cA);
      TEX.shade(cA.getContext('2d'), mtCache[key].a, L, [236, 232, 224]);
      TEX.shade(cB.getContext('2d'), mtCache[key].b, L, [236, 232, 224]);
    };
    var setX = function (v) {
      mt.style.setProperty('--x', v + '%');
      rng.setAttribute('aria-valuetext', v >= 42 ? v + '%: the hole is showing' : v <= 26 ? v + '%: patched, the hole is gone' : v + '%: half patched');
    };
    var stopDemo = function () { if (demoRaf) { cancelAnimationFrame(demoRaf); demoRaf = 0; } };
    rng.addEventListener('input', function () { stopDemo(); setX(+rng.value); });
    rng.addEventListener('pointerdown', stopDemo);
    /* one slow pass on arrival: the line glides over the hole and back, so the idea is shown, not explained */
    var demo = function () {
      if (reduceQ.matches) return;
      var keys = [[0, 62], [1300, 18], [2600, 48]], t0 = null;
      var step = function (t) {
        if (t0 === null) t0 = t;
        var e = t - t0, v;
        if (e >= keys[2][0]) { v = keys[2][1]; demoRaf = 0; }
        else {
          var s = e < keys[1][0] ? 0 : 1, a = keys[s], b = keys[s + 1], k = (e - a[0]) / (b[0] - a[0]);
          k = k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
          v = a[1] + (b[1] - a[1]) * k;
        }
        v = Math.round(v); rng.value = v; setX(v);
        if (demoRaf) demoRaf = requestAnimationFrame(step);
      };
      demoRaf = requestAnimationFrame(step);
    };
    var swatches = $$('.mt-sw canvas');
    var drawSwatches = function () {
      swatches.forEach(function (c) {
        fitCanvas(c, Math.min(2, window.devicePixelRatio || 1), 280);
        var t = c.getAttribute('data-tex'), cw = c.getBoundingClientRect().width || 80;
        var s = TEX.surface(t, c.width, c.height, (t === 'knockdown' ? 1.5 : .62) * (110 / cw) * cw / c.width);
        TEX.shade(c.getContext('2d'), s, { x: -c.width * .15, y: c.height * .2, z: c.width * .12 }, [236, 232, 224]);
      });
    };
    var mtName = $('#mt-name'), mtOk = $('#mt-ok'), fTex = $('#f-tex');
    $$('input[name="mt-tex"]').forEach(function (r) {
      r.addEventListener('change', function () {
        mtTex = r.value;
        mtName.textContent = NAMES[mtTex].toLowerCase();
        mtOk.textContent = (fTex && fTex.value === NAMES[mtTex]) ? 'In your estimate ✓' : '';
        if (reduceQ.matches) { renderMt(); return; }
        mt.classList.add('is-busy');
        requestAnimationFrame(function () { setTimeout(function () { renderMt(); mt.classList.remove('is-busy'); }, 60); });
      });
    });
    $('#mt-add').addEventListener('click', function () {
      if (fTex) { fTex.value = NAMES[mtTex]; fTex.closest('.field').classList.add('field-tex-on'); }
      mtOk.textContent = 'Added to your estimate form ✓';
    });
    var mio = new IntersectionObserver(function (es) {
      if (!es[0].isIntersecting || mtReady) return;
      mtReady = true; renderMt(); drawSwatches(); mio.disconnect();
      var dio = new IntersectionObserver(function (d) { if (d[0].intersectionRatio > .6) { demo(); dio.disconnect(); } }, { threshold: [.6] });
      dio.observe(mt);
    }, { rootMargin: '500px 0px' });
    mio.observe(mt);
    var mlastW = window.innerWidth, mT = 0;
    window.addEventListener('resize', function () {
      if (Math.abs(window.innerWidth - mlastW) < 2 || !mtReady) return;
      mlastW = window.innerWidth;
      clearTimeout(mT); mT = setTimeout(function () { mtCache = {}; renderMt(); drawSwatches(); }, 200);
    });
  }

  /* =========================================================
     ESTIMATE FORM: validate in place, show the ready panel in place
     ========================================================= */
  var form = $('#est-form'), nameField = $('#f-name');
  function goToForm() {
    if (!nameField) return;
    nameField.focus({ preventScroll: true });
    if (window.RG) window.RG.glideTo(window.RG.yFor(nameField, 'center')); else nameField.scrollIntoView({ block: 'center' });
  }
  $$('[data-go-form]').forEach(function (a) {
    a.addEventListener('click', function (e) { e.preventDefault(); goToForm(); history.replaceState(null, '', '#estimate'); });
  });
  function setErr(id, text) {
    var f = document.getElementById(id), e = document.getElementById('e-' + id.slice(2));
    if (!f || !e) return;
    e.textContent = text;
    if (text) f.setAttribute('aria-invalid', 'true'); else f.removeAttribute('aria-invalid');
  }
  var checks = {
    'f-name': function (v) { return v.trim() ? '' : 'Add your name so Bluechalk knows who to reply to.'; },
    'f-email': function (v) { return !v.trim() ? 'Add an email for the reply.' : /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim()) ? '' : 'That email looks incomplete, for example name@example.com.'; },
    'f-town': function (v) { return v.trim() ? '' : 'Add your town, so the visit can be planned.'; },
    'f-msg': function (v) { return v.trim() ? '' : 'Say what needs fixing, for example "a door-handle hole in the hallway".'; }
  };
  function run(id) { var t = checks[id](document.getElementById(id).value); setErr(id, t); return !t; }
  if (form) {
    Object.keys(checks).forEach(function (id) {
      var f = document.getElementById(id);
      f.addEventListener('input', function () { if (f.getAttribute('aria-invalid')) run(id); });
      f.addEventListener('blur', function () { if (f.value) run(id); });
    });
    var phIn = $('#f-photos'), phS = $('#ph-s'), phDef = phS.textContent;
    phIn.addEventListener('change', function () {
      var n = phIn.files.length;
      phIn.closest('.field-photos').classList.toggle('has-files', n > 0);
      phS.textContent = n ? (n === 1 ? phIn.files[0].name : n + ' photos added') + '. Tap to change.' : phDef;
    });
    var fTexSel = $('#f-tex');
    if (fTexSel) fTexSel.addEventListener('change', function () { fTexSel.closest('.field').classList.remove('field-tex-on'); });
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var first = null;
      Object.keys(checks).forEach(function (id) { if (!run(id) && !first) first = document.getElementById(id); });
      var done = $('#est-done'), status = $('#est-status');
      if (first) { done.hidden = true; status.textContent = 'A few things are missing. They are marked above.'; first.focus(); return; }
      status.textContent = '';
      done.hidden = false; done.focus({ preventScroll: true });
      if (window.RG) window.RG.glideTo(window.RG.yFor(done, 'center'));
    });
  }

  /* =========================================================
     FAQ: most-asked first, then "More questions (n)". Fewer glides up first, then collapses.
     ========================================================= */
  var faq = $('.faq'), more = $('.faq-more');
  if (faq && more) {
    more.hidden = false;
    var busy = false;
    more.addEventListener('click', function () {
      if (busy) return;
      var open = !faq.classList.contains('is-all');
      var setUi = function () {
        more.setAttribute('aria-expanded', String(open));
        more.firstChild.nodeValue = open ? 'Fewer questions ' : 'More questions ';
        more.querySelector('span').hidden = open;
      };
      if (open) {
        faq.classList.add('is-all'); setUi();
        var first = $('.ans-x summary', faq); if (first) first.focus({ preventScroll: true });
        return;
      }
      var fh = $('#faq-title');
      var collapse = function () {
        var before = fh.getBoundingClientRect().top;
        faq.classList.remove('is-all'); setUi();
        var diff = fh.getBoundingClientRect().top - before;
        if (Math.abs(diff) > .5) window.scrollTo(0, window.scrollY + diff);
        more.focus({ preventScroll: true });
        busy = false;
      };
      if (!window.RG) { collapse(); return; }
      busy = true;
      window.RG.glideTo(window.RG.yFor(fh), collapse, 700, collapse);
    });
  }

  /* =========================================================
     Header menu (phones), reveals, the phone bottom bar and the keyboard
     ========================================================= */
  var header = $('.site-header');
  var onScroll = function () { header.classList.toggle('is-scrolled', window.scrollY > 8); };
  window.addEventListener('scroll', onScroll, { passive: true }); onScroll();
  var mb = $('.menu-b'), nav = $('#nav');
  if (mb && nav) {
    var setMenu = function (o) { mb.setAttribute('aria-expanded', String(o)); nav.classList.toggle('is-open', o); };
    mb.addEventListener('click', function () { setMenu(mb.getAttribute('aria-expanded') !== 'true'); });
    nav.addEventListener('click', function (e) { if (e.target.closest('a')) setMenu(false); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && mb.getAttribute('aria-expanded') === 'true') { setMenu(false); mb.focus(); } });
  }
  if ('IntersectionObserver' in window) {
    var rio = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('is-in'); rio.unobserve(e.target); } });
    }, { threshold: .2 });
    $$('[data-rise]').forEach(function (el) { rio.observe(el); });
  } else $$('[data-rise]').forEach(function (el) { el.classList.add('is-in'); });

  var ut = $('.utility');
  if (ut && window.visualViewport) {
    var kb = function () { var vv = window.visualViewport; ut.classList.toggle('is-kb', vv.height * vv.scale < window.innerHeight - 150); };
    window.visualViewport.addEventListener('resize', kb);
  }
})();

/* =========================================================
   One eased scroll for the whole site (same behaviour Derick signed off on Ridgeline).
   glideTo(y): rAF easeInOutCubic, 700-1000 ms by distance, instant under reduced motion; a wheel, touch or key
   press cancels it. Every in-page link glides with the header offset, then focuses its target without a jump.
   Contact is not a page: on the home page it glides to the estimate form; from the other pages it goes home
   (a cross-page fade where supported) and then glides down to the form.
   ========================================================= */
(function () {
  var reduceQ = window.matchMedia('(prefers-reduced-motion: reduce)');
  var raf = 0, onCancel = null;
  function cancel() { if (raf) { cancelAnimationFrame(raf); raf = 0; var f = onCancel; onCancel = null; if (f) f(); } }
  ['wheel', 'touchstart', 'keydown'].forEach(function (t) { window.addEventListener(t, cancel, { passive: true }); });
  function headerOffset() { var h = document.querySelector('.site-header'); return (h ? h.getBoundingClientRect().height : 0) + 12; }
  function glideTo(y, done, durOverride, cancelled) {
    cancel();
    var max = document.documentElement.scrollHeight - window.innerHeight;
    y = Math.max(0, Math.min(max, Math.round(y)));
    var from = window.scrollY, dist = y - from;
    if (Math.abs(dist) < 2 || reduceQ.matches) { window.scrollTo(0, y); if (done) done(); return; }
    var dur = durOverride || Math.max(700, Math.min(1100, 600 + Math.abs(dist) * 0.08)), t0 = null;
    onCancel = cancelled || null;
    function step(t) {
      if (t0 === null) t0 = t;
      var k = Math.min(1, (t - t0) / dur), e = k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
      window.scrollTo(0, from + dist * e);
      if (k < 1) raf = requestAnimationFrame(step); else { raf = 0; onCancel = null; if (done) done(); }
    }
    raf = requestAnimationFrame(step);
  }
  function yFor(el, mode) {
    var r = el.getBoundingClientRect(), top = r.top + window.scrollY;
    if (mode === 'center') return top - Math.max(headerOffset(), (window.innerHeight - r.height) / 2);
    return top - headerOffset();
  }
  function focusQuiet(el) {
    if (!el) return;
    if (!el.matches('a[href], button, input, select, textarea, [tabindex]')) el.setAttribute('tabindex', '-1');
    el.focus({ preventScroll: true });
  }
  window.RG = { glideTo: glideTo, yFor: yFor, focusQuiet: focusQuiet, headerOffset: headerOffset };
  var isHome = document.body.classList.contains('page-home');
  document.addEventListener('click', function (e) {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    var c = e.target.closest && e.target.closest('a[data-contact]');
    if (c && !isHome) { e.preventDefault(); window.location.href = 'index.html?to=estimate'; return; }
    var a = e.target.closest && e.target.closest('a[href^="#"]');
    if (!a) return;
    var id = a.getAttribute('href').slice(1);
    if (!id) return;
    if (id === 'top') {
      e.preventDefault();
      glideTo(0, function () { focusQuiet(document.getElementById('top')); });
      history.replaceState(null, '', location.pathname + location.search);
      return;
    }
    var t = document.getElementById(id);
    if (!t) return;
    e.preventDefault();
    glideTo(yFor(t), function () { focusQuiet(t); });
    history.replaceState(null, '', '#' + id);
  });
  /* arriving from another page's Contact link: start at the top, then glide down to the form */
  if (isHome && /[?&]to=estimate\b/.test(location.search)) {
    history.replaceState(null, '', location.pathname + '#estimate');
    var est = document.getElementById('estimate');
    if (est) setTimeout(function () { glideTo(yFor(est), function () { focusQuiet(est); }, 1100); }, reduceQ.matches ? 0 : 450);
  }
})();
