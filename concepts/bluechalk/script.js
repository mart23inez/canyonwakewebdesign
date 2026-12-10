/* Bluechalk Drywall & Texture: concept homepage script.
   No libraries. Everything here is progressive: with JS off the page reads top to bottom, the services list is open,
   all FAQ answers show and the form posts to FORM_ENDPOINT. */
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
     HERO: knockdown wall; the work light follows the pointer (fine pointers), sweeps once on load otherwise
     ========================================================= */
  var hero = $('.hero'), hc = $('#hero-canvas');
  if (hero && hc && hc.getContext) {
    var hctx = hc.getContext('2d'), hs = null, himg = null, lamp = $('#hero-lamp');
    var L = { x: 0, y: 0, z: 0 }, target = null, raf = 0, hScale = 1;
    var base = [238, 233, 224];
    function defaultLight() { return { x: -hc.width * .06, y: hc.height * .28, z: hc.width * .2 }; }
    function buildHero() {
      var phone = window.innerWidth < 700;
      hScale = phone ? Math.min(1.5, window.devicePixelRatio || 1) : .72;
      fitCanvas(hc, hScale, phone ? 900 : 1500);
      var unit = (phone ? .85 : 1) / hScale;
      hs = TEX.surface('knockdown', hc.width, hc.height, unit);
      himg = null;
      var d = defaultLight(); L.x = d.x; L.y = d.y; L.z = d.z;
      /* calmer relief behind the headline: lower gain, and on wide screens the left side fades further */
      /* the sample sits in its own pane of the sheet now, so it can carry full relief */
      L.gain = 1.9; L.lo = .84; L.calm = null;
      himg = TEX.shade(hctx, hs, L, base);
    }
    function frame() {
      raf = 0;
      if (!target) return;
      var k = .16;
      L.x += (target.x - L.x) * k; L.y += (target.y - L.y) * k; L.z += (target.z - L.z) * k;
      himg = TEX.shade(hctx, hs, L, base, himg);
      if (lamp) { lamp.style.transform = 'translate(' + (L.x / hScale) + 'px,' + (L.y / hScale) + 'px)'; }
      if (Math.abs(target.x - L.x) + Math.abs(target.y - L.y) + Math.abs(target.z - L.z) > 1) raf = requestAnimationFrame(frame);
    }
    function aim(x, y, z) { target = { x: x, y: y, z: z }; if (!raf) raf = requestAnimationFrame(frame); }
    buildHero();
    hero.classList.add('is-on');
    if (!reduceQ.matches) {
      /* one slow sweep, like someone walking a work light along the wall, then back to rest */
      var t0 = null, dur = 2200;
      var sweep = function (t) {
        if (t0 === null) t0 = t;
        var k = Math.min(1, (t - t0) / dur), e = k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
        var a = defaultLight();
        L.x = a.x + (hc.width * .9 - a.x) * Math.sin(e * Math.PI) ; L.y = a.y + hc.height * .25 * Math.sin(e * Math.PI); L.z = a.z;
        if (k >= 1) { L.x = a.x; L.y = a.y; }
        himg = TEX.shade(hctx, hs, L, base, himg);
        if (k < 1 && !target) requestAnimationFrame(sweep);
      };
      requestAnimationFrame(sweep);
      if (finePointer.matches) {
        hero.addEventListener('pointermove', function (e) {
          var r = hc.getBoundingClientRect();
          hero.classList.add('has-lamp');
          aim((e.clientX - r.left) * hScale, (e.clientY - r.top) * hScale, hc.width * .07);
        });
        hero.addEventListener('pointerleave', function () { hero.classList.remove('has-lamp'); var d = defaultLight(); aim(d.x, d.y, d.z); });
      }
    }
    var rzT = 0, lastW = window.innerWidth;
    window.addEventListener('resize', function () {
      if (Math.abs(window.innerWidth - lastW) < 2) return; /* phone toolbars change only the height */
      lastW = window.innerWidth;
      clearTimeout(rzT); rzT = setTimeout(buildHero, 200);
    });
  }

  /* LANES: real photos now; nothing to draw */

  /* =========================================================
     SERVICES: one open at a time; the open service lights up its layers of the wall
     ========================================================= */
  var layers = $('#layers');
  if (layers) {
    var svcs = $$('.svc', layers), lx = $$('.lx-l', layers);
    var openSvc = function (li) {
      svcs.forEach(function (s) { var on = s === li; $('.svc-b', s).setAttribute('aria-expanded', String(on)); });
      var ls = li ? li.getAttribute('data-layers').split(' ') : [];
      if (li) layers.setAttribute('data-on', ''); else layers.removeAttribute('data-on');
      lx.forEach(function (g) { g.classList.toggle('is-on', ls.indexOf(g.getAttribute('data-l')) > -1); });
    };
    svcs.forEach(function (s) {
      var b = $('.svc-b', s);
      b.addEventListener('click', function () { openSvc(b.getAttribute('aria-expanded') === 'true' ? null : s); });
      if (finePointer.matches) b.addEventListener('mouseenter', function () { if (b.getAttribute('aria-expanded') !== 'true') { lx.forEach(function (g) { g.classList.toggle('is-on', s.getAttribute('data-layers').split(' ').indexOf(g.getAttribute('data-l')) > -1); }); layers.setAttribute('data-on', ''); } });
    });
    $('.svc-list', layers).addEventListener('mouseleave', function () { var o = svcs.filter(function (s) { return $('.svc-b', s).getAttribute('aria-expanded') === 'true'; })[0]; openSvc(o || null); });
    openSvc(svcs[0]);
    /* first item opens, but the drawing starts undimmed so the full build reads */
    layers.removeAttribute('data-on'); lx.forEach(function (g) { g.classList.remove('is-on'); });
  }

  /* =========================================================
     A-501 SECTION CUT: the joint builds one layer at a time as the drawing travels up the screen.
     Nothing is pinned; the layers simply arrive in order. On phones the sheet zooms to the joint.
     ========================================================= */
  var asSvg = $('#as-svg');
  if (asSvg && layers) {
    var vbFull = asSvg.getAttribute('viewBox'), vbPhone = asSvg.getAttribute('data-vb-phone');
    var phoneQ = window.matchMedia('(max-width: 699px)');
    var setVb = function () { asSvg.setAttribute('viewBox', phoneQ.matches ? vbPhone : vbFull); };
    setVb(); phoneQ.addEventListener('change', setVb);
    var asL = $$('.lx-l', asSvg), asN = $('#as-n'), asName = $('#as-name');
    var NAMES = ['Studs', 'Board', 'Tape', 'Three coats', 'Texture', 'Primer & paint'];
    var built = -1;
    var setBuilt = function (n) {
      if (n === built) return; built = n;
      asL.forEach(function (g, i) { g.classList.toggle('is-b', i < n); });
      layers.classList.toggle('is-built', n >= asL.length);
      asN.textContent = n; asName.textContent = n ? NAMES[n - 1] : 'Scroll to build';
    };
    if (reduceQ.matches || !('IntersectionObserver' in window)) setBuilt(asL.length);
    else {
      var asTick = 0;
      var measure = function () {
        asTick = 0;
        var r = asSvg.getBoundingClientRect(), vh = window.innerHeight;
        /* 0 when the drawing's top reaches 85% down the screen, 1 when its middle passes 35% */
        var p = (vh * .85 - r.top) / Math.max(1, vh * .5 + r.height * .5);
        p = Math.max(0, Math.min(1, p));
        if (built >= asL.length) return;
        setBuilt(Math.max(built, Math.min(asL.length, Math.floor(p * (asL.length + .6)))));
      };
      setBuilt(0);
      window.addEventListener('scroll', function () { if (!asTick) asTick = requestAnimationFrame(measure); }, { passive: true });
      window.addEventListener('resize', measure);
      measure();
    }
  }

  /* =========================================================
     MARK YOUR WALL
     ========================================================= */
  var wall = $('#wm-wall'), wc = $('#wm-canvas');
  var SIZES = {
    pop: { name: 'Nail pops', short: 'Nail pops', d: .06 },
    fist: { name: 'Fist-size hole', short: 'Hole', d: .075 },
    foot: { name: 'Hole up to 1 ft', short: 'Up to 1 ft', d: .13 },
    crack: { name: 'Crack', short: 'Crack', d: .15 },
    water: { name: 'Water damage', short: 'Water', d: .22 }
  };
  var TEXNAME = { orange: 'Orange peel', knockdown: 'Knockdown', skip: 'Skip trowel', smooth: 'Smooth', popcorn: 'Popcorn', unsure: 'Not sure of the texture' };
  var W = { tex: 'orange', surf: 'Wall', room: 'Living room', size: 'pop', paint: "I'll paint it myself", marks: [] };
  var wctx = wc && wc.getContext ? wc.getContext('2d') : null, wsurf = null, wimg = null, wTex = null;
  var form = $('#wm-form'), angle = $('#wm-angle');
  function wallLight() {
    var t = angle ? +angle.value / 100 : .18, a = Math.PI + t * Math.PI, w = wc.width, h = wc.height;
    return { x: w / 2 + Math.cos(a) * w * .62, y: h * .55 + Math.sin(a) * h * .9, z: w * .1, amb: .36 };
  }
  function renderWall(rebuild) {
    if (!wctx) return;
    var tex = W.tex === 'unsure' ? 'orange' : W.tex;
    if (rebuild || fitCanvas(wc, Math.min(1.5, window.devicePixelRatio || 1), 1400) || wTex !== tex) {
      wTex = tex; wimg = null;
      wsurf = TEX.surface(tex, wc.width, wc.height, .95 * wc.getBoundingClientRect().width / wc.width);
    }
    wimg = TEX.shade(wctx, wsurf, wallLight(), [236, 232, 224], wimg);
    wc.style.filter = W.tex === 'unsure' ? 'blur(2px) saturate(.6)' : '';
  }
  var marksEl = $('#wm-marks'), listEl = $('#mark-list'), sumEl = $('#wm-sum');
  var DEFAULT_SPOTS = [[.3, .42], [.55, .3], [.42, .66], [.18, .3], [.62, .58], [.28, .8], [.5, .14], [.12, .62]];
  function markSVG(m) {
    var s = '';
    if (m.size === 'pop') s = '<circle class="mk-dmg" cx="38" cy="44" r="3.2"/><circle class="mk-dmg" cx="56" cy="52" r="3.2"/><circle class="mk-dmg" cx="47" cy="62" r="3"/>';
    else if (m.size === 'fist' || m.size === 'foot') s = '<path class="mk-dmg" d="M34 40l9-7 12 3 8 9-2 12-9 8-13-1-8-9z" transform="scale(.9) translate(6 6)"/><path d="M36 46l8-6" stroke="rgb(255 255 255 / .5)" stroke-width="1.5" fill="none"/>';
    else if (m.size === 'crack') s = '<path d="M20 30l10 8 6-2 8 12 9 1 6 10 9 3 10 10" stroke="rgb(40 34 28 / .7)" stroke-width="2" fill="none" stroke-linejoin="round"/>';
    else s = '<ellipse cx="50" cy="50" rx="40" ry="34" fill="rgb(150 115 60 / .18)" stroke="rgb(140 100 45 / .45)" stroke-width="2.5" stroke-dasharray="7 3 2 3"/><ellipse cx="46" cy="52" rx="26" ry="22" fill="rgb(150 115 60 / .14)"/>';
    return '<svg viewBox="0 0 100 100" aria-hidden="true" focusable="false">' + s +
      '<path class="mk-ring" d="M50 6C76 5 95 24 94 50S74 95 48 94 5 74 6 48 28 8 56 7"/></svg>';
  }
  function drawMarks() {
    if (!marksEl) return;
    var r = wall.getBoundingClientRect();
    marksEl.innerHTML = '';
    listEl.innerHTML = '';
    W.marks.forEach(function (m, i) {
      var d = Math.max(30, SIZES[m.size].d * r.width);
      var el = document.createElement('div');
      el.className = 'mk' + (m.fx > .78 ? ' is-flip' : '');
      el.style.left = (m.fx * 100) + '%'; el.style.top = (m.fy * 100) + '%'; el.style.setProperty('--d', d + 'px');
      el.innerHTML = markSVG(m) + '<span class="mk-l">' + (i + 1) + ' ' + SIZES[m.size].short + '</span>';
      if (!m.fresh) $('.mk-ring', el).style.animation = 'none', $('.mk-ring', el).style.strokeDashoffset = '0';
      m.fresh = false;
      marksEl.appendChild(el);
      var li = document.createElement('li');
      li.innerHTML = '<span>' + (i + 1) + '. ' + SIZES[m.size].name + '</span><button type="button" aria-label="Remove mark ' + (i + 1) + ', ' + SIZES[m.size].name + '"><svg viewBox="0 0 14 14" aria-hidden="true"><path d="M2 2l10 10M12 2L2 12"/></svg></button>';
      $('button', li).addEventListener('click', function () {
        W.marks.splice(i, 1); drawMarks(); changed();
        var next = $$('button', listEl)[Math.min(i, W.marks.length - 1)];
        (next || $('#wm-hit')).focus();
      });
      listEl.appendChild(li);
    });
    wall.classList.toggle('has-marks', W.marks.length > 0);
  }
  function sketchText() {
    var counts = {};
    W.marks.forEach(function (m) { counts[m.size] = (counts[m.size] || 0) + 1; });
    var parts = Object.keys(counts).map(function (k) { return counts[k] + ' × ' + SIZES[k].name.toLowerCase(); });
    return W.room + ' ' + W.surf.toLowerCase() + ', ' + (W.tex === 'unsure' ? 'texture not sure yet' : TEXNAME[W.tex].toLowerCase() + ' texture') + '. ' +
      (parts.length ? 'Marked: ' + parts.join(', ') + '.' : 'No damage marked.') + ' After the repair: ' + (/^I'/.test(W.paint) ? W.paint : W.paint.charAt(0).toLowerCase() + W.paint.slice(1)) + '.';
  }
  function summary() {
    if (!sumEl) return;
    var n = W.marks.length;
    sumEl.innerHTML = '<b>' + TEXNAME[W.tex] + '</b> · ' + W.room.toLowerCase() + ' ' + W.surf.toLowerCase() + ' · ' + (n ? n + (n === 1 ? ' mark' : ' marks') : 'no marks yet');
  }
  var clipped = '';
  function changed() {
    summary();
    var ok = $('#wm-ok');
    if (clipped && ok) { ok.textContent = clipped === sketchText() ? 'Attached to your request ✓' : 'Changed since attaching. Attach again to update.'; }
  }
  if (wall && wctx) {
    renderWall(true);
    summary();
    form.addEventListener('change', function (e) {
      var t = e.target;
      if (t.name === 'tex') { W.tex = t.value; renderWall(); }
      if (t.name === 'surf') { W.surf = t.value; wall.classList.toggle('is-ceiling', t.value === 'Ceiling'); }
      if (t.name === 'room') W.room = t.value;
      if (t.name === 'size') W.size = t.value;
      if (t.name === 'paint') W.paint = t.value;
      changed();
    });
    var lraf = 0;
    angle.addEventListener('input', function () {
      var v = +angle.value;
      angle.setAttribute('aria-valuetext', 'Light from the ' + (v < 34 ? 'left' : v < 67 ? 'top' : 'right'));
      if (!lraf) lraf = requestAnimationFrame(function () { lraf = 0; renderWall(); });
    });
    $('#wm-hit').addEventListener('click', function (e) {
      if (W.marks.length >= 8) { $('#wm-ok').textContent = 'Eight marks is plenty: describe the rest in your request.'; return; }
      var fx, fy, r = wall.getBoundingClientRect();
      if (e.detail && e.clientX) { fx = (e.clientX - r.left) / r.width; fy = (e.clientY - r.top) / r.height; }
      else { var sp = DEFAULT_SPOTS[W.marks.length % DEFAULT_SPOTS.length]; fx = sp[0]; fy = sp[1]; }
      fx = Math.min(.95, Math.max(.05, fx)); fy = Math.min(.93, Math.max(.07, fy));
      W.marks.push({ fx: fx, fy: fy, size: W.size, fresh: !reduceQ.matches });
      drawMarks(); changed();
    });
    /* pre-filled example so the wall isn't empty on arrival */
    W.marks.push({ fx: .3, fy: .44, size: 'fist' });
    drawMarks();
    summary();
    var swatches = $$('.tex-sw');
    var drawSwatches = function () {
      swatches.forEach(function (c) {
        fitCanvas(c, Math.min(2, window.devicePixelRatio || 1), 360);
        var s = TEX.surface(c.getAttribute('data-tex'), c.width, c.height, (c.getAttribute('data-tex') === 'knockdown' ? 1.5 : .62) * c.getBoundingClientRect().width / c.width);
        TEX.shade(c.getContext('2d'), s, { x: -c.width * .15, y: c.height * .2, z: c.width * .12, amb: .36 }, [236, 232, 224]);
      });
    };
    /* defer the swatches and the wall until the section is near, so the hero gets the first frames */
    var wallReady = false;
    var wio = new IntersectionObserver(function (es) {
      if (!es[0].isIntersecting || wallReady) return;
      wallReady = true; drawSwatches(); renderWall(true); wio.disconnect();
    }, { rootMargin: '400px 0px' });
    wio.observe(wall);
    var wlastW = window.innerWidth, wT = 0;
    window.addEventListener('resize', function () {
      if (Math.abs(window.innerWidth - wlastW) < 2) return;
      wlastW = window.innerWidth;
      clearTimeout(wT); wT = setTimeout(function () { renderWall(true); drawMarks(); if (wallReady) drawSwatches(); }, 200);
    });
  }

  /* =========================================================
     VISITS: one doorknob-hole patch, lit from the side, scrubbed through the stages
     ========================================================= */
  var vc = $('#vs-canvas'), vr = $('#vs-range');
  if (vc && vr && vc.getContext) {
    var vctx = vc.getContext('2d'), vcache = {}, vReady = false;
    var STAMPS = ['Before', 'Visit 1', 'Visit 2', 'Visit 3', 'After paint'];
    var VT = ['Before: the hole', 'Visit 1: new board, taped, first coat', 'Visit 2: second coat, feathered', 'Visit 3: sanded and textured', 'After paint: the patch is gone'];
    var stageMod = function (st) {
      return function (ht, alb, w, h, unit) {
        var cx = w * .5, cy = h * .52, S = h * .17, hole = h * .085;
        for (var y = 0; y < h; y++) for (var x = 0; x < w; x++) {
          var i = y * w + x, dx = x - cx, dy = y - cy, ax = Math.abs(dx), ay = Math.abs(dy), X = x * unit, Y = y * unit;
          var box = Math.max(ax, ay);
          if (st === 0) {
            var rr = hole * (1 + (TEX.noise(Math.atan2(dy, dx) * 3 + 5, 2) - .5) * .5), dist = Math.sqrt(dx * dx + dy * dy);
            var q = dist / rr;
            if (q < 1) { ht[i] = -2.4 - 1.6 * (1 - q * q); alb[i] = .2 + .16 * q * q + (TEX.noise(X / 9, Y / 9) - .5) * .06 + (dx > 0 ? .05 : 0) * q; }
            else if (q < 1.12) { ht[i] = ht[i] * .3 - .2; alb[i] = 1.04 + (TEX.noise(X / 4, Y / 4) - .5) * .05; }
            else if (q < 1.4) { var k = (q - 1.12) / .28; ht[i] -= (1 - k) * .6; alb[i] = .9 + k * .1 + (TEX.noise(X / 3, Y / 3) - .5) * .05; }
          } else if (st === 1) {
            if (box < S) { ht[i] = .2; alb[i] = .955; }
            if (Math.abs(box - S) < 1.6 * (1 / unit) * .6) { ht[i] = -.6; alb[i] = .82; }
            var tape = Math.abs(box - S) < S * .2;
            var feather = TEX.sstep(S * .34, S * .18, Math.abs(box - S));
            if (feather > 0) { ht[i] = ht[i] * (1 - feather) + (.9 + TEX.fbm(X / 6, Y / 30, 2) * .8) * feather; alb[i] = alb[i] * (1 - feather) + .975 * feather; }
            if (tape && feather > .9) alb[i] = .985;
          } else if (st === 2) {
            var f2 = TEX.sstep(S * 1.75, S * .9, box);
            if (f2 > 0) { ht[i] = ht[i] * (1 - f2) + (.6 + TEX.fbm(X / 40, Y / 40, 2) * .35) * f2; alb[i] = 1 - .03 * f2; }
            var rim = Math.abs(box - S * 1.62) / (S * .08); if (rim < 1) ht[i] += .1 * (1 - rim * rim);
          } else if (st === 3) {
            var f3 = TEX.sstep(S * 1.9, S * 1.2, box);
            alb[i] = 1 + .045 * f3;
          }
        }
      };
    };
    var renderStage = function (st) {
      fitCanvas(vc, Math.min(1.5, window.devicePixelRatio || 1), 1100);
      var key = st + ':' + vc.width;
      if (!vcache[key]) vcache[key] = TEX.surface('orange', vc.width, vc.height, .9 * vc.getBoundingClientRect().width / vc.width, stageMod(st));
      TEX.shade(vctx, vcache[key], { x: -vc.width * .12, y: vc.height * .3, z: vc.width * .09, amb: .38 }, [236, 232, 224]);
    };
    var stamp = $('#vs-stamp'), ticks = $$('.vs-ticklabels li'), steps = $$('.vs-step');
    var setStage = function (st, fade) {
      if (fade && !reduceQ.matches && vc.width) {
        var ghost = document.createElement('canvas'); ghost.width = vc.width; ghost.height = vc.height;
        ghost.getContext('2d').drawImage(vc, 0, 0);
        ghost.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;transition:opacity .45s ease;';
        vc.parentNode.insertBefore(ghost, vc.nextSibling);
        requestAnimationFrame(function () { requestAnimationFrame(function () { ghost.style.opacity = '0'; }); });
        setTimeout(function () { ghost.remove(); }, 520);
      }
      renderStage(st);
      stamp.textContent = STAMPS[st];
      vr.setAttribute('aria-valuetext', VT[st]);
      ticks.forEach(function (t, i) { t.classList.toggle('is-on', i === st); });
      steps.forEach(function (s) { s.classList.toggle('is-on', +s.getAttribute('data-s') === st); });
    };
    vr.addEventListener('input', function () { setStage(+vr.value, true); });
    steps.forEach(function (s) {
      s.addEventListener('click', function () { vr.value = s.getAttribute('data-s'); setStage(+vr.value, true); });
    });
    var vio = new IntersectionObserver(function (es) {
      if (!es[0].isIntersecting || vReady) return;
      vReady = true; setStage(+vr.value, false); vio.disconnect();
    }, { rootMargin: '300px 0px' });
    vio.observe(vc);
    var vlastW = window.innerWidth;
    window.addEventListener('resize', function () { if (Math.abs(window.innerWidth - vlastW) < 2 || !vReady) return; vlastW = window.innerWidth; vcache = {}; setStage(+vr.value, false); });
  }

  /* =========================================================
     REQUEST FORM: attach the wall sketch, validate, show the ready panel in place
     ========================================================= */
  var rq = $('#rq-form'), msg = $('#f-msg'), nameField = $('#f-name');
  function goToForm(focusEl) {
    var t = focusEl || nameField;
    t.focus({ preventScroll: true });
    if (window.RG) window.RG.glideTo(window.RG.yFor(t, 'center')); else t.scrollIntoView({ block: 'center' });
  }
  $$('[data-go-form]').forEach(function (a) {
    a.addEventListener('click', function (e) { e.preventDefault(); goToForm(); history.replaceState(null, '', '#request'); });
  });
  var utWall = $('#ut-wall');
  if (utWall) utWall.addEventListener('click', function (e) {
    if (!$('#f-sketch').value) return;
    e.preventDefault(); goToForm(); history.replaceState(null, '', '#request');
  });
  function setSketch(text) {
    $('#f-sketch').value = text;
    $('#ss-empty').hidden = !!text; $('#ss-on').hidden = !text;
    $('#ss-text').textContent = text;
    msg.required = !text;
    $('#msg-req').hidden = !!text;
    if (utWall) { utWall.textContent = text ? 'Request' : 'Mark my wall'; utWall.setAttribute('href', text ? '#request' : '#wall'); }
    if (text) {
      var th = $('#ss-thumb'), r = th.getBoundingClientRect();
      th.width = Math.round((r.width || 112) * 2); th.height = Math.round(th.width * .6);
      var c = th.getContext('2d');
      c.drawImage(wc, 0, 0, th.width, th.height);
      c.strokeStyle = '#B8432F'; c.lineWidth = 2.4;
      W.marks.forEach(function (m) { c.beginPath(); c.arc(m.fx * th.width, m.fy * th.height, Math.max(7, SIZES[m.size].d * th.width / 2), 0, Math.PI * 2); c.stroke(); });
      var slot = $('#sketch-slot');
      if (!reduceQ.matches) { slot.classList.remove('is-new'); void slot.offsetWidth; slot.classList.add('is-new'); }
    }
  }
  var clipBtn = $('#wm-clip');
  if (clipBtn) clipBtn.addEventListener('click', function () {
    var t = sketchText();
    clipped = t;
    setSketch(t);
    setErr('f-msg', '');
    var ok = $('#wm-ok'); ok.textContent = 'Attached to your request ✓';
    ok.classList.remove('is-on'); void ok.offsetWidth; ok.classList.add('is-on');
  });
  var ssRemove = $('#ss-remove');
  if (ssRemove) ssRemove.addEventListener('click', function () {
    clipped = ''; setSketch('');
    var ok = $('#wm-ok'); if (ok) ok.textContent = '';
    $('#rq-status').textContent = '';
    msg.focus();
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
    'f-town': function (v) { return v.trim() ? '' : 'Add your town, so the walkthrough can be planned.'; },
    'f-msg': function (v) { return (v.trim() || $('#f-sketch').value) ? '' : 'Say what needs doing, or attach your wall sketch above.'; }
  };
  function run(id) { var t = checks[id](document.getElementById(id).value); setErr(id, t); return !t; }
  if (rq) {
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
    rq.addEventListener('submit', function (e) {
      e.preventDefault();
      var first = null;
      Object.keys(checks).forEach(function (id) { if (!run(id) && !first) first = document.getElementById(id); });
      var done = $('#rq-done'), status = $('#rq-status');
      if (first) { done.hidden = true; status.textContent = 'A few things are missing. They are marked above.'; first.focus(); return; }
      status.textContent = '';
      done.hidden = false; done.focus({ preventScroll: true });
      if (window.RG) window.RG.glideTo(window.RG.yFor(done, 'center'));
    });
  }

  /* =========================================================
     FAQ: most-asked first, then "More questions (n)". Fewer glides up first, then collapses below the fold.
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
     Header, reveals, the phone bottom bar and the keyboard
     ========================================================= */
  var header = $('.site-header');
  var onScroll = function () { header.classList.toggle('is-scrolled', window.scrollY > 8); };
  window.addEventListener('scroll', onScroll, { passive: true }); onScroll();
  if ('IntersectionObserver' in window) {
    var rio = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('is-in'); rio.unobserve(e.target); } });
    }, { threshold: .25 });
    $$('.sec-h, [data-rise]').forEach(function (el) { rio.observe(el); });
  } else $$('.sec-h, [data-rise]').forEach(function (el) { el.classList.add('is-in'); });

  var ut = $('.utility');
  if (ut && window.visualViewport) {
    var kb = function () { var vv = window.visualViewport; ut.classList.toggle('is-kb', vv.height * vv.scale < window.innerHeight - 150); };
    window.visualViewport.addEventListener('resize', kb);
  } else if (ut) {
    var fieldSel = 'input:not([type=radio]):not([type=range]):not([type=hidden]), textarea, select';
    document.addEventListener('focusin', function (e) { ut.classList.toggle('is-kb', e.target.matches(fieldSel) && window.matchMedia('(pointer: coarse)').matches); });
    document.addEventListener('focusout', function () { setTimeout(function () { var a = document.activeElement; ut.classList.toggle('is-kb', !!(a && a.matches && a.matches(fieldSel) && window.matchMedia('(pointer: coarse)').matches)); }, 60); });
  }
})();

/* =========================================================
   One eased scroll for the whole page (same behaviour Derick signed off on Ridgeline).
   glideTo(y): rAF easeInOutCubic, 700-1000 ms by distance, instant under reduced motion; a wheel, touch or key
   press cancels it. Every in-page link glides with the header offset, then focuses its target without a jump.
   The logo glides to the top.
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
    var dur = durOverride || Math.max(700, Math.min(1000, 600 + Math.abs(dist) * 0.08)), t0 = null;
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
  document.addEventListener('click', function (e) {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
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
})();
