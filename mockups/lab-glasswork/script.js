/* Glasswork — concept site by Canyon Wake Web Design. Vanilla JS, no dependencies. */
(() => {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const easeOut = t => 1 - Math.pow(1 - t, 3);
  const easeInOut = t => (t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  const seg = (p, a, b) => clamp((p - a) / (b - a));
  // EN / ES: i18n.js swaps the HTML copy; strings built here read the language through L() and redraw via I.on()
  const I = window.CWI18N || { lang: 'en', on() {} };
  const L = (en, es) => (I.lang === 'es' ? es : en);
  const RM = window.matchMedia('(prefers-reduced-motion: reduce)');
  let reduced = RM.matches;
  const DPR = () => Math.min(window.devicePixelRatio || 1, 2);
  let vw = window.innerWidth, vh = window.innerHeight;

  /* seeded random so the swirl pattern is identical after a resize */
  function rng(seed) {
    return function () {
      seed |= 0; seed = (seed + 0x6D2B79F5) | 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  /* ---------- swirl / hologram layer (shared by the polish demo and the before/after) ---------- */
  function drawSwirls(ctx, w, h, o) {
    const r = rng(o.seed || 7);
    const d = o.dpr || 1;
    const cx = o.cx * w, cy = o.cy * h;
    const R = Math.hypot(w, h) * 0.62;
    ctx.save();
    ctx.clearRect(0, 0, w, h);
    // overall dullness: the milky film defects put over black paint
    ctx.fillStyle = `rgba(190,200,215,${o.haze ?? 0.05})`;
    ctx.fillRect(0, 0, w, h);
    const hg = ctx.createRadialGradient(cx, cy, 0, cx, cy, R * 0.62);
    hg.addColorStop(0, `rgba(230,236,245,${o.glow ?? 0.22})`);
    hg.addColorStop(0.25, `rgba(210,218,230,${(o.glow ?? 0.22) * 0.45})`);
    hg.addColorStop(1, 'rgba(200,210,225,0)');
    ctx.fillStyle = hg; ctx.fillRect(0, 0, w, h);

    // swirl marks: fine arcs concentric to the light source
    const n = Math.round((o.density || 1) * (w * h) / (900 * d * d) * 1.4);
    ctx.lineCap = 'round';
    for (let i = 0; i < n; i++) {
      const rad = R * Math.pow(r(), 1.35) + 4 * d;
      const th = r() * Math.PI * 2;
      const len = (0.025 + r() * 0.16) * (r() < 0.3 ? 0.45 : 1);
      const fall = Math.exp(-rad / (R * 0.26));
      const a = (0.04 + 0.62 * fall) * (0.35 + r() * 0.65) * (o.alpha || 1);
      ctx.strokeStyle = `rgba(255,255,255,${a.toFixed(3)})`;
      ctx.lineWidth = (0.45 + r() * 0.75) * d;
      ctx.beginPath();
      ctx.arc(cx, cy, rad, th, th + len);
      ctx.stroke();
    }

    // holograms (buffer trails): soft rainbow bands
    const trails = o.trails ?? 5;
    for (let k = 0; k < trails; k++) {
      const y0 = h * (0.15 + r() * 0.7), amp = h * (0.04 + r() * 0.08), fr = 1.5 + r() * 2.5, ph = r() * 6;
      const x0 = -w * 0.05, x1 = w * (0.55 + r() * 0.5);
      const grad = ctx.createLinearGradient(x0, 0, x1, 0);
      const hue = r() * 360;
      for (let s = 0; s <= 6; s++) grad.addColorStop(s / 6, `hsla(${(hue + s * 55) % 360},90%,72%,${(0.05 + 0.05 * Math.sin(s)) * (o.alpha || 1)})`);
      ctx.strokeStyle = grad;
      ctx.lineWidth = (8 + r() * 10) * d;
      ctx.filter = `blur(${2.5 * d}px)`;
      ctx.beginPath();
      for (let x = x0; x <= x1; x += 8 * d) {
        const y = y0 + Math.sin((x / w) * fr * Math.PI + ph) * amp;
        x === x0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
      }
      ctx.stroke();
      ctx.filter = 'none';
      ctx.lineWidth = 0.7 * d;
      ctx.strokeStyle = `rgba(255,255,255,${0.08 * (o.alpha || 1)})`;
      for (let m = -2; m <= 2; m++) {
        ctx.beginPath();
        for (let x = x0; x <= x1; x += 8 * d) {
          const y = y0 + m * 3 * d + Math.sin((x / w) * fr * Math.PI + ph) * amp;
          x === x0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
        }
        ctx.stroke();
      }
    }

    // random deep-ish scratches (RIDS)
    for (let k = 0; k < (o.rids ?? 10); k++) {
      const x = r() * w, y = r() * h, L = (40 + r() * 160) * d, ang = r() * Math.PI;
      ctx.strokeStyle = `rgba(255,255,255,${(0.08 + r() * 0.16) * (o.alpha || 1)})`;
      ctx.lineWidth = 0.8 * d;
      ctx.beginPath(); ctx.moveTo(x, y);
      ctx.quadraticCurveTo(x + Math.cos(ang) * L * 0.5 + 6 * d, y + Math.sin(ang) * L * 0.5, x + Math.cos(ang) * L, y + Math.sin(ang) * L);
      ctx.stroke();
    }
    // water spots
    for (let k = 0; k < (o.spots ?? 26); k++) {
      const x = r() * w, y = r() * h, rr = (3 + r() * 9) * d;
      ctx.strokeStyle = `rgba(235,240,248,${(0.05 + r() * 0.08) * (o.alpha || 1)})`;
      ctx.lineWidth = 1.1 * d;
      ctx.beginPath(); ctx.ellipse(x, y, rr, rr * (0.7 + r() * 0.3), r() * 3, 0, Math.PI * 2); ctx.stroke();
    }
    ctx.restore();
  }

  /* ---------- glossy black hood, drawn procedurally ---------- */
  function drawGloss(ctx, w, h, t, d, sun) {
    ctx.save();
    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, '#0d1014'); bg.addColorStop(0.45, '#050608'); bg.addColorStop(1, '#090a0c');
    ctx.fillStyle = bg; ctx.fillRect(0, 0, w, h);
    // crown of the hood
    const cr = ctx.createRadialGradient(w * 0.5, h * 0.2, 0, w * 0.5, h * 0.2, Math.max(w, h) * 0.7);
    cr.addColorStop(0, 'rgba(110,130,160,.10)'); cr.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = cr; ctx.fillRect(0, 0, w, h);
    // cowl / windshield gap at the top
    const cw = ctx.createLinearGradient(0, 0, 0, h * 0.12);
    cw.addColorStop(0, 'rgba(0,0,0,.85)'); cw.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = cw; ctx.fillRect(0, 0, w, h * 0.12);

    // character lines
    const crease = (x0, x1, bend) => {
      ctx.beginPath(); ctx.moveTo(w * x0, -4 * d); ctx.quadraticCurveTo(w * (x0 + bend), h * 0.5, w * x1, h + 4 * d);
    };
    ctx.lineWidth = 4 * d; ctx.strokeStyle = 'rgba(0,0,0,.65)';
    crease(0.2, 0.1, -0.02); ctx.stroke(); crease(0.8, 0.9, 0.02); ctx.stroke();
    ctx.lineWidth = 1.2 * d; ctx.strokeStyle = 'rgba(190,205,225,.16)';
    ctx.translate(2 * d, 0); crease(0.2, 0.1, -0.02); ctx.stroke(); ctx.translate(-4 * d, 0); crease(0.8, 0.9, 0.02); ctx.stroke(); ctx.translate(2 * d, 0);

    // studio strip-light reflections, drifting slowly
    const bars = [
      { x: 0.3, tilt: 0.1, wdt: 0.012, a: 0.95, sp: 1 },
      { x: 0.47, tilt: 0.06, wdt: 0.008, a: 0.75, sp: -0.7 },
      { x: 0.68, tilt: -0.05, wdt: 0.016, a: 0.9, sp: 0.8 }
    ];
    ctx.lineCap = 'round';
    bars.forEach((b, i) => {
      const off = Math.sin(t * 0.00035 * b.sp + i * 1.7) * 0.05 + Math.sin(t * 0.0002 + i) * 0.02;
      const xa = w * (b.x + off), xb = w * (b.x + off + b.tilt);
      const g = ctx.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, `rgba(235,242,255,${b.a * 0.15})`);
      g.addColorStop(0.3, `rgba(240,245,255,${b.a})`);
      g.addColorStop(0.75, `rgba(230,238,250,${b.a * 0.55})`);
      g.addColorStop(1, 'rgba(220,230,245,0)');
      const path = () => { ctx.beginPath(); ctx.moveTo(xa, -10 * d); ctx.bezierCurveTo(xa + w * 0.02, h * 0.35, xb - w * 0.03, h * 0.7, xb, h + 10 * d); };
      // halo
      ctx.globalAlpha = 0.07; ctx.strokeStyle = g; ctx.lineWidth = w * b.wdt * 6; path(); ctx.stroke();
      ctx.globalAlpha = 0.22; ctx.lineWidth = w * b.wdt * 2.2; path(); ctx.stroke();
      ctx.globalAlpha = 1; ctx.lineWidth = Math.max(2 * d, w * b.wdt); path(); ctx.stroke();
    });
    ctx.globalAlpha = 1;
    // the "sun": a crisp point light reflection
    const sx = sun.x * w, sy = sun.y * h;
    const sg = ctx.createRadialGradient(sx, sy, 0, sx, sy, 60 * d);
    sg.addColorStop(0, 'rgba(255,255,255,1)'); sg.addColorStop(0.12, 'rgba(255,250,240,.9)'); sg.addColorStop(0.35, 'rgba(255,220,190,.18)'); sg.addColorStop(1, 'rgba(255,200,160,0)');
    ctx.fillStyle = sg; ctx.beginPath(); ctx.arc(sx, sy, 60 * d, 0, Math.PI * 2); ctx.fill();
    // bottom falloff (hood curving away)
    const fo = ctx.createLinearGradient(0, h * 0.7, 0, h);
    fo.addColorStop(0, 'rgba(0,0,0,0)'); fo.addColorStop(1, 'rgba(0,0,0,.45)');
    ctx.fillStyle = fo; ctx.fillRect(0, h * 0.7, w, h * 0.3);
    ctx.restore();
  }

  /* =================== HEADER =================== */
  const head = $('#siteHead');
  /* =================== HERO =================== */
  const hero = $('#top'), heroMedia = $('#heroMedia'), sweep = $('#heroSweep'), shade = $('#heroShade');
  const wordsA = $$('#hlA .w'), wordsB = $$('#hlB .w'), heroFoot = $('#heroFoot'), heroMeter = $('#heroMeter'), heroMeterLabel = $('#heroMeterLabel');
  const hlB = $('#hlB'), eyebrow = $('#heroEyebrow'), cue = $('#scrollCue');
  const note = $('.concept-note');
  const setNote = () => document.documentElement.style.setProperty('--noteH', note.offsetHeight + 'px');
  setNote();
  let introStart = 0;

  function heroUpdate(now) {
    if (reduced) return;
    const r = hero.getBoundingClientRect();
    const p = clamp(-r.top / (r.height - vh));
    const z = easeInOut(p);
    heroMedia.style.transform = `translate3d(0,${(-2.5 * z).toFixed(3)}%,0) scale(${(1.04 + 0.3 * z).toFixed(4)})`;
    // light bar: intro pass on load, then scroll-driven
    let s;
    if (p < 0.01) s = clamp((now - introStart) / 2600);
    else s = seg(p, 0.04, 0.62);
    const tx = (-0.75 + 1.55 * easeInOut(s)) * vw;
    sweep.style.transform = `translate3d(${tx.toFixed(1)}px,0,0)`;
    // headline A out, headline B in
    wordsA.forEach((w, i) => {
      if (p < 0.005) { w.style.opacity = ''; w.style.transform = ''; return; }
      const k = seg(p, 0.22 + i * 0.03, 0.4 + i * 0.03);
      w.style.animation = 'none';
      w.style.opacity = (1 - k).toFixed(3);
      w.style.transform = `translate3d(0,${(-0.35 * k).toFixed(3)}em,0)`;
    });
    const f = seg(p, 0.12, 0.3);
    heroFoot.style.opacity = (1 - f).toFixed(3);
    heroFoot.style.transform = `translate3d(0,${(-20 * f).toFixed(1)}px,0)`;
    heroFoot.style.visibility = f >= 1 ? 'hidden' : '';
    const ef = seg(p, 0.3, 0.45);
    if (p > 0.005) { eyebrow.style.animation = 'none'; }
    eyebrow.style.opacity = p > 0.005 ? (1 - ef).toFixed(3) : '';
    cue.style.opacity = (1 - seg(p, 0, 0.08)).toFixed(3);
    wordsB.forEach((w, i) => {
      const k = easeOut(seg(p, 0.44 + i * 0.045, 0.6 + i * 0.045));
      w.style.opacity = k.toFixed(3);
      w.style.transform = `translate3d(0,${(0.35 * (1 - k)).toFixed(3)}em,0)`;
    });
    hlB.setAttribute('aria-hidden', p > 0.6 ? 'false' : 'true');
    shade.style.setProperty('--fade', (seg(p, 0.86, 1) * 0.9).toFixed(3));
    const m = seg(p, 0.3, 0.8);
    heroMeter.style.transform = `scaleX(${(1 - m).toFixed(3)})`;
    mKey = m > 0.95 ? 'corrected' : m > 0.02 ? 'correcting' : 'visible';
    paintMeter();
  }
  const MLAB = { corrected: ['Corrected', 'Corregido'], correcting: ['Correcting', 'Corrigiendo'], visible: ['Swirls visible', 'Remolinos visibles'] };
  let mKey = 'visible';
  function paintMeter() { heroMeterLabel.textContent = L(MLAB[mKey][0], MLAB[mKey][1]); }
  paintMeter(); I.on(paintMeter);

  /* =================== POLISH DEMO =================== */
  const panel = $('#panel'), gC = $('#glossCanvas'), sC = $('#swirlCanvas'), puck = $('#puck');
  const gx = gC.getContext('2d'), sx = sC.getContext('2d');
  const pctNum = $('#pctNum'), pctBar = $('#pctBar');
  const SUN = { x: 0.62, y: 0.34 };
  const pol = { w: 0, h: 0, d: 1, R: 50, cols: 40, rows: 25, grid: null, done: 0, dabs: [], px: 0, py: 0, tx: 0, ty: 0, down: false, used: false, visible: false, last: null, pct: 0, hover: false };

  function polishLayout() {
    const rect = panel.getBoundingClientRect();
    const d = DPR();
    pol.w = rect.width; pol.h = rect.height; pol.d = d;
    [gC, sC].forEach(c => { c.width = Math.round(rect.width * d); c.height = Math.round(rect.height * d); });
    pol.R = clamp(Math.min(rect.width, rect.height) * 0.085, 30, 64);
    panel.style.setProperty('--puck', `${Math.round(pol.R * 2 + 6)}px`);
    pol.rows = Math.max(12, Math.round(pol.cols * rect.height / rect.width));
    const oldGrid = pol.grid;
    pol.grid = new Uint8Array(pol.cols * pol.rows);
    drawSwirls(sx, sC.width, sC.height, { seed: 11, dpr: d, cx: SUN.x, cy: SUN.y, density: 2.2, haze: 0.075, glow: 0.3 });
    // replay what was already polished
    pol.done = 0;
    pol.dabs.forEach(([nx, ny]) => dab(nx * pol.w, ny * pol.h, false));
    if (!pol.used) { pol.px = pol.tx = pol.w * 0.32; pol.py = pol.ty = pol.h * 0.64; }
    else { pol.px = pol.tx = clamp(pol.px, 0, pol.w); pol.py = pol.ty = clamp(pol.py, 0, pol.h); }
    placePuck();
    drawGloss(gx, gC.width, gC.height, performance.now(), d, SUN);
    void oldGrid;
  }

  function dab(x, y, record = true) {
    const d = pol.d, R = pol.R * d, X = x * d, Y = y * d;
    sx.save();
    sx.globalCompositeOperation = 'destination-out';
    const g = sx.createRadialGradient(X, Y, 0, X, Y, R);
    g.addColorStop(0, 'rgba(0,0,0,.6)'); g.addColorStop(0.55, 'rgba(0,0,0,.5)'); g.addColorStop(1, 'rgba(0,0,0,0)');
    sx.fillStyle = g; sx.beginPath(); sx.arc(X, Y, R, 0, Math.PI * 2); sx.fill();
    sx.restore();
    // coverage grid
    const cw = pol.w / pol.cols, ch = pol.h / pol.rows, rr = pol.R * 0.78;
    const c0 = Math.max(0, Math.floor((x - rr) / cw)), c1 = Math.min(pol.cols - 1, Math.floor((x + rr) / cw));
    const r0 = Math.max(0, Math.floor((y - rr) / ch)), r1 = Math.min(pol.rows - 1, Math.floor((y + rr) / ch));
    for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) {
      const i = r * pol.cols + c;
      if (pol.grid[i] >= 2) continue;
      const ccx = (c + 0.5) * cw, ccy = (r + 0.5) * ch;
      if ((ccx - x) ** 2 + (ccy - y) ** 2 <= rr * rr) { pol.grid[i]++; if (pol.grid[i] === 2) pol.done++; }
    }
    if (record) pol.dabs.push([x / pol.w, y / pol.h]);
  }

  function stroke(x0, y0, x1, y1) {
    const dist = Math.hypot(x1 - x0, y1 - y0), step = pol.R * 0.2;
    const n = Math.max(1, Math.ceil(dist / step));
    for (let i = 1; i <= n; i++) dab(lerp(x0, x1, i / n), lerp(y0, y1, i / n));
  }

  function placePuck() { puck.style.transform = `translate3d(${pol.px.toFixed(1)}px,${pol.py.toFixed(1)}px,0)`; }

  function updatePct() {
    const pct = Math.round((pol.done / (pol.cols * pol.rows)) * 100);
    if (pct !== pol.pct) {
      pol.pct = pct;
      pctNum.textContent = pct;
      pctBar.style.transform = `scaleX(${pct / 100})`;
      panel.classList.toggle('is-done', pct >= 92);
    }
  }

  function localXY(e) { const r = panel.getBoundingClientRect(); return [clamp(e.clientX - r.left, 0, r.width), clamp(e.clientY - r.top, 0, r.height)]; }
  panel.addEventListener('pointerdown', e => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    e.preventDefault();
    panel.setPointerCapture(e.pointerId);
    const [x, y] = localXY(e);
    pol.down = true; pol.tx = x; pol.ty = y;
    if (e.pointerType !== 'mouse') { pol.px = x; pol.py = y; }
    pol.last = [pol.px, pol.py];
    markUsed();
    panel.classList.add('is-drag'); puck.classList.add('is-spin');
    kick();
  });
  panel.addEventListener('pointermove', e => {
    if (!pol.down && e.pointerType !== 'mouse') return;
    const [x, y] = localXY(e);
    pol.tx = x; pol.ty = y;
    kick();
  });
  const endDrag = () => { pol.down = false; pol.last = null; panel.classList.remove('is-drag'); puck.classList.remove('is-spin'); };
  panel.addEventListener('pointerup', endDrag);
  panel.addEventListener('pointercancel', endDrag);
  panel.addEventListener('lostpointercapture', endDrag);
  panel.addEventListener('keydown', e => {
    const k = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
    if (!k) return;
    e.preventDefault();
    markUsed();
    const stepPx = pol.R * 0.7;
    const x0 = pol.px, y0 = pol.py;
    pol.px = pol.tx = clamp(pol.px + k[0] * stepPx, 0, pol.w);
    pol.py = pol.ty = clamp(pol.py + k[1] * stepPx, 0, pol.h);
    stroke(x0, y0, pol.px, pol.py); dab(pol.px, pol.py);
    placePuck(); updatePct();
  });
  function markUsed() { if (!pol.used) { pol.used = true; puck.classList.remove('is-idle'); puck.classList.add('is-used'); } }

  let polRaf = 0;
  function kick() { if (!polRaf) polRaf = requestAnimationFrame(polishFrame); }
  function polishFrame(now) {
    polRaf = 0;
    const k = pol.down ? 0.45 : 0.25;
    const nx = lerp(pol.px, pol.tx, k), ny = lerp(pol.py, pol.ty, k);
    if (pol.down) {
      const [lx, ly] = pol.last || [pol.px, pol.py];
      stroke(lx, ly, nx, ny);
      pol.last = [nx, ny];
      updatePct();
    }
    pol.px = nx; pol.py = ny; placePuck();
    if (pol.visible && !reduced) drawGloss(gx, gC.width, gC.height, now, pol.d, SUN);
    const moving = Math.abs(pol.tx - pol.px) + Math.abs(pol.ty - pol.py) > 0.3;
    if (pol.down || moving || (pol.visible && !reduced)) kick();
  }
  $('#resetPanel').addEventListener('click', () => {
    pol.dabs = []; pol.used = false; pol.pct = -1;
    puck.classList.add('is-idle'); puck.classList.remove('is-used');
    polishLayout(); updatePct();
  });
  puck.classList.add('is-idle');
  new IntersectionObserver(es => { pol.visible = es[0].isIntersecting; if (pol.visible) kick(); }, { rootMargin: '100px' }).observe(panel);

  /* =================== CLEAR COAT =================== */
  const lFig = $('#layersFig');
  const lyrs = ['#lyMetal', '#lyPrimer', '#lyBase', '#lyClear'].map(s => $(s));
  const clearOld = $('#clearOld'), clearOldEdge = $('#clearOldEdge');
  const clipOld = $('#clipOldRect'), clipNew = $('#clipNewRect');
  const pad = $('#pad'), defect = $('#defectLine'), glint = $('#glint');
  const setT = (els, v) => els.forEach(e => { e.textContent = v; });
  const vClear = $$('.vClear'), vBase = $$('.vBase'), vPrimer = $$('.vPrimer');
  const xsvg = $('.xsec-svg');
  const fitX = () => xsvg.setAttribute('viewBox', vw < 700 ? '50 40 780 530' : '0 0 1000 600');
  fitX();
  const valRemoved = $('#valRemoved'), valLeft = $('#valLeft');
  const labels = ['#lbMetal', '#lbPrimer', '#lbBase', '#lbClear'].map(s => $(s));
  (function buildClear() {
    const r = rng(3);
    let top = 'M60 120', x = 60;
    while (x < 800) {
      const gap = 18 + r() * 46; x += gap;
      if (x > 790) break;
      const wd = 6 + r() * 12, dep = 5 + r() * 9;
      top += ` L${x.toFixed(1)} 120 L${(x + wd / 2).toFixed(1)} ${(120 + dep).toFixed(1)} L${(x + wd).toFixed(1)} 120`;
      x += wd;
    }
    top += ' L820 120';
    clearOld.setAttribute('d', top + ' L820 290 L60 290 Z');
    clearOldEdge.setAttribute('d', top);
  })();
  let clearDone = -1;
  function clearUpdate() {
    const r = lFig.getBoundingClientRect();
    const p = reduced ? 1 : clamp((vh * 0.88 - r.top) / (vh * 0.78));
    if (Math.abs(p - clearDone) < 0.0005) return;
    clearDone = p;
    lyrs.forEach((g, i) => {
      const k = easeOut(seg(p, 0.02 + i * 0.07, 0.16 + i * 0.07));
      g.style.opacity = k.toFixed(3);
      g.style.transform = `translateY(${(-50 * (1 - k)).toFixed(1)}px)`;
      labels[i].style.opacity = k.toFixed(3);
    });
    const cnt = easeOut(seg(p, 0.08, 0.36));
    setT(vPrimer, Math.round(25 * cnt));
    setT(vBase, Math.round(15 * cnt));
    const dl = seg(p, 0.36, 0.46);
    defect.setAttribute('opacity', dl.toFixed(3));
    const sweepP = easeInOut(seg(p, 0.48, 0.84));
    const padX = 60 + 760 * sweepP;
    pad.setAttribute('opacity', (seg(p, 0.44, 0.5) * (1 - seg(p, 0.86, 0.92))).toFixed(3));
    pad.setAttribute('transform', `translate(${padX.toFixed(1)} 0)`);
    clipNew.setAttribute('width', (padX - 60).toFixed(1));
    clipOld.setAttribute('x', padX.toFixed(1));
    clipOld.setAttribute('width', (820 - padX).toFixed(1));
    const removed = 3 * sweepP;
    const clear = p < 0.48 ? Math.round(40 * easeOut(seg(p, 0.18, 0.42))) : Math.round(40 - removed);
    setT(vClear, clear);
    valRemoved.textContent = removed.toFixed(1);
    valLeft.textContent = p < 0.3 ? '—' : (40 - removed).toFixed(1);
    const gl = seg(p, 0.86, 1);
    glint.setAttribute('opacity', (Math.sin(gl * Math.PI) * 0.9).toFixed(3));
    glint.setAttribute('x', (60 + 640 * gl).toFixed(1));
  }

  /* =================== PROCESS =================== */
  const proc = $('#process'), steps = $$('.step'), track = $$('.step-track i');
  const needle = $('#gaugeNeedle'), arc = $('#gaugeArc'), gaugeNum = $('#gaugeNum'), irNum = $('#irNum');
  const passes = $$('.pass'), sheen = $('.sheen i'), irFx = $('.ir');
  (function ticks() {
    const g = $('#gaugeTicks');
    let s = '';
    for (let i = 0; i <= 10; i++) {
      const a = Math.PI + (i / 10) * Math.PI;
      const r1 = 80, r2 = i % 5 === 0 ? 68 : 73;
      s += `<path d="M${(120 + Math.cos(a) * r1).toFixed(1)} ${(130 + Math.sin(a) * r1).toFixed(1)}L${(120 + Math.cos(a) * r2).toFixed(1)} ${(130 + Math.sin(a) * r2).toFixed(1)}"/>`;
    }
    g.innerHTML = s;
  })();
  let curStep = 0;
  function processUpdate() {
    if (reduced) return;
    const r = proc.getBoundingClientRect();
    if (r.bottom < -50 || r.top > vh + 50) return;
    const p = clamp(-r.top / (r.height - vh));
    const q = p * 4;
    const idx = Math.min(3, Math.floor(q));
    const local = clamp(q - idx);
    if (idx !== curStep) { steps.forEach((s, i) => s.classList.toggle('is-on', i === idx)); curStep = idx; }
    track.forEach((t, i) => t.style.setProperty('--f', clamp(q - i).toFixed(3)));
    steps[idx].querySelector('.step-media img').style.setProperty('--z', (1.12 - 0.07 * local).toFixed(4));
    // gauge
    const g = idx > 0 ? 1 : easeOut(seg(local, 0.05, 0.6));
    const val = 118 * g;
    needle.setAttribute('transform', `rotate(${(-90 + 180 * (val / 250)).toFixed(2)} 120 130)`);
    arc.setAttribute('stroke-dashoffset', (100 - (val / 250) * 100).toFixed(2));
    gaugeNum.textContent = Math.round(val);
    // passes
    const lp = idx > 1 ? 1 : idx < 1 ? 0 : local;
    passes.forEach(el => el.classList.toggle('on', lp >= parseFloat(el.dataset.at)));
    // sheen
    const sp = idx > 2 ? 1 : idx < 2 ? 0 : local;
    sheen.style.setProperty('--sx', `${(-110 + 380 * sp).toFixed(1)}%`);
    // IR
    const ir = idx < 3 ? 0 : easeOut(seg(local, 0.0, 0.7));
    irFx.style.setProperty('--ir', ir.toFixed(3));
    irNum.textContent = Math.round(21 + 39 * ir);
  }
  if (reduced) {
    steps.forEach(s => s.classList.add('is-on'));
    needle.setAttribute('transform', `rotate(${(-90 + 180 * (118 / 250)).toFixed(2)} 120 130)`);
    arc.setAttribute('stroke-dashoffset', (100 - (118 / 250) * 100).toFixed(2));
    gaugeNum.textContent = '118'; passes.forEach(el => el.classList.add('on'));
    irFx.style.setProperty('--ir', '1'); irNum.textContent = '60';
  }

  /* =================== BEFORE / AFTER =================== */
  const baFrame = $('#baFrame'), baBefore = $('#baBefore'), baHandle = $('#baHandle'), baC = $('#baSwirl');
  let baX = 50, baDrag = false;
  function setBA(v) {
    baX = clamp(v, 0, 100);
    baFrame.style.setProperty('--x', `${baX.toFixed(2)}%`);
    baHandle.setAttribute('aria-valuenow', Math.round(baX));
    baHandle.setAttribute('aria-valuetext', L(`${Math.round(baX)}% before`, `${Math.round(baX)}% antes`));
  }
  function baLayout() {
    const r = baFrame.getBoundingClientRect(), d = DPR();
    baC.width = Math.round(r.width * d); baC.height = Math.round(r.height * d);
    drawSwirls(baC.getContext('2d'), baC.width, baC.height, { seed: 5, dpr: d, cx: 0.6, cy: 0.33, density: 1.6, haze: 0.08, glow: 0.24, alpha: 1, trails: 4, rids: 8 });
  }
  const baPos = e => { const r = baFrame.getBoundingClientRect(); return ((e.clientX - r.left) / r.width) * 100; };
  baFrame.addEventListener('pointerdown', e => { baDrag = true; baFrame.setPointerCapture(e.pointerId); setBA(baPos(e)); });
  baFrame.addEventListener('pointermove', e => { if (baDrag) setBA(baPos(e)); });
  ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(t => baFrame.addEventListener(t, () => { baDrag = false; }));
  baHandle.addEventListener('keydown', e => {
    const step = e.shiftKey ? 10 : 4;
    if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') { e.preventDefault(); setBA(baX - step); }
    if (e.key === 'ArrowRight' || e.key === 'ArrowUp') { e.preventDefault(); setBA(baX + step); }
    if (e.key === 'Home') { e.preventDefault(); setBA(0); }
    if (e.key === 'End') { e.preventDefault(); setBA(100); }
  });
  setBA(50);
  if (!reduced) {
    const io = new IntersectionObserver(es => {
      if (!es[0].isIntersecting) return;
      io.disconnect();
      const t0 = performance.now();
      const tick = now => {
        if (baDrag) return;
        const k = clamp((now - t0) / 1600);
        setBA(lerp(78, 50, easeInOut(k)));
        if (k < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    }, { threshold: 0.5 });
    io.observe(baFrame);
  }

  /* =================== REVIEWS: duplicate for a seamless glide =================== */
  const rt = $('#reviewsTrack');
  $$('li', rt).forEach(li => { const c = li.cloneNode(true); c.setAttribute('aria-hidden', 'true'); rt.appendChild(c); });
  // one small pause control (2026-12-13): touch and keyboard users can stop the glide too
  const rvPause = $('#rvPause'), rvStrip = $('.reviews-strip');
  const paintPause = () => rvPause.setAttribute('aria-label', rvStrip.classList.contains('is-paused') ? L('Play reviews', 'Reproducir reseñas') : L('Pause reviews', 'Pausar reseñas'));
  rvPause.addEventListener('click', () => { rvPause.classList.toggle('is-paused', rvStrip.classList.toggle('is-paused')); paintPause(); });
  paintPause(); I.on(paintPause);

  /* =================== PHONE BAR (2026-12-13): Call · Text, in after the hero =================== */
  const mbar = $('#mbar'), mbarText = $('#mbarText');
  const paintMbar = () => { mbarText.href = 'sms:+19515550186?&body=' + encodeURIComponent(L("Hi Glasswork, can I get a price? I'll text a photo of the paint.", 'Hola Glasswork, ¿me pueden dar un precio? Les mando una foto de la pintura.')); };
  paintMbar(); I.on(paintMbar);
  // header "Text for a price" texts too (2026-12-13): a link that says Text opens sms:, never the form
  const headText = $('#headText');
  const paintHeadText = () => { headText.href = 'sms:+19515550186?&body=' + encodeURIComponent(L('Hi Glasswork, can I get a price?', 'Hola Glasswork, ¿me pueden dar un precio?')); };
  paintHeadText(); I.on(paintHeadText);
  // menu "Text" link: same body as the header, in the page language (Fresh Eyes site-10, 2026-12-13)
  const pmText = $('#pmText');
  const paintPmText = () => { if (pmText) pmText.href = 'sms:+19515550186?&body=' + encodeURIComponent(L('Hi Glasswork, can I get a price?', 'Hola Glasswork, ¿me pueden dar un precio?')); };
  paintPmText(); I.on(paintPmText);
  const mbarUpdate = () => mbar.classList.toggle('is-on', reduced || hero.getBoundingClientRect().bottom < vh * 0.6);
  document.addEventListener('focusin', ev => { if (ev.target.matches('input, textarea')) mbar.classList.add('is-kb'); });
  document.addEventListener('focusout', ev => { if (ev.target.matches('input, textarea')) mbar.classList.remove('is-kb'); });

  /* =================== FAQ =================== */
  const faqList = $('#faqList'), faqMore = $('#faqMore');
  faqMore.addEventListener('click', () => {
    const all = faqList.classList.toggle('is-all');
    paintFaq();
    faqMore.setAttribute('aria-expanded', String(all));
  });
  function paintFaq() { faqMore.textContent = faqList.classList.contains('is-all') ? L('Fewer questions', 'Menos preguntas') : L('More questions', 'Más preguntas'); }
  I.on(paintFaq);

  /* =================== QUOTE BY TEXT =================== */
  const car = $('#car'), notes = $('#notes'), pills = $$('.pill'), smsBtn = $('#smsBtn'), preview = $('#smsPreview'), carErr = $('#carErr');
  function body() {
    const picked = pills.filter(p => p.getAttribute('aria-pressed') === 'true').map(p => p.textContent.trim());
    const c = car.value.trim();
    let s = L(`Hi Glasswork, I'd like a price for ${c ? 'my ' + c : 'my car'}.`, `Hola Glasswork, quisiera un precio para ${c ? 'mi ' + c : 'mi carro'}.`);
    if (picked.length) s += L(` Interested in: ${picked.join(', ')}.`, ` Me interesa: ${picked.join(', ')}.`);
    const n = notes.value.trim();
    if (n) s += ` ${n}`;
    return s;
  }
  function syncSms() {
    const s = body();
    preview.textContent = s;
    preview.classList.remove('bump'); void preview.offsetWidth; preview.classList.add('bump');
    setTimeout(() => preview.classList.remove('bump'), 200);
    const sep = /iPhone|iPad|Macintosh/.test(navigator.userAgent) ? '&' : '?';
    smsBtn.href = `sms:+19515550186${sep}body=${encodeURIComponent(s)}`;
  }
  pills.forEach(p => p.addEventListener('click', () => { p.setAttribute('aria-pressed', String(p.getAttribute('aria-pressed') !== 'true')); syncSms(); }));
  car.addEventListener('input', () => { if (car.value.trim()) { carErr.hidden = true; car.removeAttribute('aria-invalid'); } syncSms(); });
  notes.addEventListener('input', syncSms);
  smsBtn.addEventListener('click', e => {
    if (!car.value.trim()) { e.preventDefault(); carErr.hidden = false; car.setAttribute('aria-invalid', 'true'); car.setAttribute('aria-describedby', 'carErr'); car.focus(); }
  });
  $('#quoteForm').addEventListener('submit', e => e.preventDefault());
  $$('[data-pick]').forEach(a => a.addEventListener('click', () => {
    const want = a.dataset.pick.toLowerCase();
    pills.forEach(p => { if ((p.dataset.v || p.textContent).trim().toLowerCase() === want) p.setAttribute('aria-pressed', 'true'); });
    syncSms();
  }));
  syncSms();
  I.on(() => syncSms());

  /* =================== RAIL =================== */
  const rail = $('#rail'), railFill = $('#railFill'), railLinks = $$('a', rail);
  const railSecs = railLinks.map(a => document.getElementById(a.dataset.for));
  function railUpdate() {
    if (vw < 1100) return;
    const first = railSecs[0].getBoundingClientRect().top + window.scrollY;
    const lastR = railSecs[railSecs.length - 1];
    const end = lastR.getBoundingClientRect().top + window.scrollY + lastR.offsetHeight - vh;
    const p = clamp((window.scrollY - first + vh * 0.5) / (end - first + vh * 0.5));
    railFill.parentElement.style.setProperty('--rp', p.toFixed(4));
    rail.classList.toggle('is-show', window.scrollY > first - vh * 0.6);
    let active = -1;
    railSecs.forEach((s, i) => { if (s.getBoundingClientRect().top < vh * 0.5) active = i; });
    railLinks.forEach((a, i) => { a.classList.toggle('is-active', i === active); if (i === active) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); });
  }

  /* =================== REVEALS =================== */
  const rvTargets = $$('.sec-head, .polish-stage, .xsec, .xsec-side, .ba, .reviews-head, .pkg, .faq-grid > div, .quote-intro, .quote-form, .foot-grid');
  if (!reduced && 'IntersectionObserver' in window) {
    rvTargets.forEach(el => el.classList.add('rv'));
    const rio = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); rio.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px' });
    rvTargets.forEach(el => rio.observe(el));
  }

  /* =================== LOOP =================== */
  let ticking = false;
  function frame(now) {
    ticking = false;
    head.classList.toggle('is-solid', window.scrollY > 40);
    heroUpdate(now);
    clearUpdate();
    processUpdate();
    railUpdate();
    mbarUpdate();
  }
  const req = () => { if (!ticking) { ticking = true; requestAnimationFrame(frame); } };
  window.addEventListener('scroll', req, { passive: true });
  let rzT;
  window.addEventListener('resize', () => {
    vw = window.innerWidth; vh = window.innerHeight; setNote(); fitX(); clearDone = -1;
    clearTimeout(rzT); rzT = setTimeout(() => { polishLayout(); baLayout(); req(); }, 120);
    req();
  });
  RM.addEventListener?.('change', () => location.reload());

  // intro light sweep (runs before any scrolling)
  introStart = performance.now() + 500;
  if (!reduced) {
    const intro = now => { req(); if (now - introStart < 2700 && window.scrollY < 5) requestAnimationFrame(intro); };
    requestAnimationFrame(intro);
  }
  polishLayout(); baLayout(); updatePct(); req();
})();

// Phone menu (2026-12-12): the Menu button opens the panel under the bar (sections + EN | ES).
// Closes on a link, Escape (focus back to the button), a tap outside, or growing to desktop width.
(function () {
  var btn = document.querySelector('.menu-btn'), panel = document.getElementById('phoneMenu');
  if (!btn || !panel) return;
  var head = btn.closest('.site-head');
  function open(v) { btn.setAttribute('aria-expanded', String(v)); panel.hidden = !v; head.classList.toggle('menu-open', v); }
  btn.addEventListener('click', function () { open(panel.hidden); });
  panel.addEventListener('click', function (e) { if (e.target.closest('a')) open(false); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !panel.hidden) { open(false); btn.focus(); } });
  document.addEventListener('click', function (e) { if (!panel.hidden && !head.contains(e.target)) open(false); });
  var mq = window.matchMedia('(min-width: 1024px)');
  (mq.addEventListener ? mq.addEventListener.bind(mq, 'change') : mq.addListener.bind(mq))(function (e) { if (e.matches) open(false); });
})();
