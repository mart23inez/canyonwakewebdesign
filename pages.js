'use strict';
// Canyon Wake inner pages (pricing, service area, town pages). Small and progressive:
// with JS off every question shows and the header simply stays transparent at the top.

// Sticky header: solid and compact once the page has scrolled a little (same as the homepage).
(() => {
 const bar = document.querySelector('.cw-bar');
 if (!bar) return;
 let queued = false, stuck = null;
 const set = () => { queued = false; const v = scrollY > 24; if (v !== stuck) { stuck = v; bar.classList.toggle('is-stuck', v); } };
 addEventListener('scroll', () => { if (!queued) { queued = true; requestAnimationFrame(set); } }, { passive: true });
 set();
})();

// FAQ: 5 questions on desktop and 3 on phones, then a "More questions" button.
(() => {
 const phone = matchMedia('(max-width: 760px)');
 document.querySelectorAll('.cw-sub-faq .question-group').forEach(g => {
  const total = g.querySelectorAll('details').length;
  if (total <= 3) return;
  const b = document.createElement('button');
  b.type = 'button'; b.className = 'cw-faq-more'; b.setAttribute('aria-expanded', 'false');
  g.classList.add('is-collapsed'); g.append(b);
  const label = () => {
   const open = !g.classList.contains('is-collapsed');
   const hidden = total - (phone.matches ? 3 : 5);
   b.textContent = open ? 'Fewer questions' : 'More questions (' + hidden + ')';
   // On desktop with 5 or fewer questions there is nothing to reveal, so the button hides there.
   b.classList.toggle('is-desktop-empty', total <= 5);
  };
  label();
  phone.addEventListener('change', label);
  b.addEventListener('click', () => {
   const open = g.classList.toggle('is-collapsed') === false;
   b.setAttribute('aria-expanded', String(open)); label();
   if (!open) g.scrollIntoView({ block: 'nearest' });
  });
 });
})();

// FAQ rows open and close with an eased height, like the homepage. Native <details> stays in charge.
(() => {
 const reduce = matchMedia('(prefers-reduced-motion: reduce)');
 document.querySelectorAll('.cw-sub-faq details').forEach(d => {
  const summary = d.querySelector('summary');
  const body = d.querySelector('.answer-content');
  let anim = null;
  summary.addEventListener('click', e => {
   if (reduce.matches || !d.animate) return;
   e.preventDefault();
   const opening = !d.open || d.classList.contains('is-closing');
   const startH = d.offsetHeight;
   if (anim) anim.cancel();
   d.classList.remove('is-closing');
   if (opening) d.open = true; else d.classList.add('is-closing');
   const endH = opening ? d.offsetHeight : summary.offsetHeight + (d.offsetHeight - d.clientHeight);
   d.style.overflow = 'hidden';
   anim = d.animate({ height: [startH + 'px', endH + 'px'] }, { duration: 450, easing: 'cubic-bezier(.22,.61,.36,1)' });
   body.animate({ opacity: opening ? [0, 1] : [1, 0] }, { duration: opening ? 450 : 300, easing: 'ease' });
   anim.onfinish = () => { if (!opening) d.open = false; d.classList.remove('is-closing'); d.style.overflow = ''; anim = null; };
   anim.oncancel = () => { d.style.overflow = ''; };
  });
 });
})();

// Motion is allowed: a class for the few CSS-only flourishes (the receipt seal, the wake ping).
const cwReduce = matchMedia('(prefers-reduced-motion: reduce)');
if (!cwReduce.matches) document.documentElement.classList.add('cw-motion-ok');

// Round 3: the homepage's own motion. studio.js (homepage only) adds .cw-motion and reveals every
// [data-reveal] block once as it comes into view; home.css then gives the plan cards their settle-in,
// the raised Full site card, the lift on hover and the Care ring and beat. Same code here.
(() => {
 const root = document.documentElement;
 const blocks = document.querySelectorAll('[data-reveal]');
 if (!cwReduce.matches) root.classList.add('cw-motion');
 if (root.classList.contains('cw-motion') && 'IntersectionObserver' in window) {
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -10% 0px', threshold: 0 });
  blocks.forEach(el => io.observe(el));
 } else blocks.forEach(el => el.classList.add('is-in'));
 cwReduce.addEventListener('change', e => { if (e.matches) { root.classList.remove('cw-motion'); blocks.forEach(el => el.classList.add('is-in')); } });
 // Smaller pieces that also rise into view, in step with their siblings (tiles, stops, notes).
 document.querySelectorAll('.cw-stop-card, .cw-paystrip, .cw-channels > li, .cw-towns > li, .cw-samples > li, .cw-price-tag, .cw-straight, .cw-close-in')
  .forEach(el => el.setAttribute('data-rise', ''));
})();

// Pricing, "How payment works": a wake line drawn through the five stops. It fills as the trail
// scrolls through the screen, and each stop switches on when the line reaches it. Under reduced
// motion the line is simply drawn in full. Without JS the dashed CSS line stays.
(() => {
 const ol = document.querySelector('[data-wake-trail]');
 if (!ol || !window.SVGPathElement) return;
 const NS = 'http://www.w3.org/2000/svg';
 const mk = (tag, cls) => { const e = document.createElementNS(NS, tag); if (cls) e.setAttribute('class', cls); return e; };
 const svg = mk('svg', 'cw-wake-svg'); svg.setAttribute('aria-hidden', 'true'); svg.setAttribute('focusable', 'false');
 const base = mk('path', 'cw-wake-base'), ink = mk('path', 'cw-wake-ink'), probe = mk('path');
 const headG = mk('g'), ring = mk('circle', 'cw-wake-ring'), head = mk('circle', 'cw-wake-head');
 ring.setAttribute('r', '7'); head.setAttribute('r', '6');
 headG.append(ring, head); probe.setAttribute('fill', 'none'); probe.setAttribute('stroke', 'none');
 svg.append(base, ink, probe, headG);
 const items = [...ol.querySelectorAll(':scope > li')];
 const dots = items.map(li => li.querySelector('.cw-stop-dot'));
 if (dots.some(d => !d)) return;
 ol.append(svg); ol.classList.add('has-wake');
 let len = 0, marks = [], vertical = false, queued = false;

 const wave = (pts, amp) => {
  let d = 'M' + pts[0][0].toFixed(1) + ' ' + pts[0][1].toFixed(1);
  for (let i = 1; i < pts.length; i++) {
   const [ax, ay] = pts[i - 1], [bx, by] = pts[i], mx = (ax + bx) / 2, my = (ay + by) / 2;
   const dx = bx - ax, dy = by - ay;
   // Two half-waves per gap, bulging across the direction of travel, like a boat's wake.
   const ox = vertical ? amp : 0, oy = vertical ? 0 : amp;
   const c = (x, y) => x.toFixed(1) + ' ' + y.toFixed(1);
   d += ' C' + c(ax + dx / 6 - ox, ay + dy / 6 - oy) + ' ' + c(ax + dx / 3 - ox, ay + dy / 3 - oy) + ' ' + c(mx, my);
   d += ' C' + c(mx + dx / 6 + ox, my + dy / 6 + oy) + ' ' + c(mx + dx / 3 + ox, my + dy / 3 + oy) + ' ' + c(bx, by);
  }
  return d;
 };
 const build = () => {
  const r = ol.getBoundingClientRect();
  if (!r.width) return;
  svg.setAttribute('width', r.width); svg.setAttribute('height', r.height);
  svg.setAttribute('viewBox', '0 0 ' + r.width + ' ' + r.height);
  const pts = dots.map(d => { const b = d.getBoundingClientRect(); return [b.left - r.left + b.width / 2, b.top - r.top + b.height / 2]; });
  vertical = Math.abs(pts[1][1] - pts[0][1]) > Math.abs(pts[1][0] - pts[0][0]);
  const amp = vertical ? 9 : 14;
  const d = wave(pts, amp);
  base.setAttribute('d', d); ink.setAttribute('d', d);
  len = ink.getTotalLength();
  ink.style.strokeDasharray = len + ' ' + len;
  marks = pts.map((p, i) => { if (!i) return 0; probe.setAttribute('d', wave(pts.slice(0, i + 1), amp)); return probe.getTotalLength() / len; });
  update();
 };
 const update = () => {
  queued = false;
  if (!len) return;
  let p = 1;
  if (!cwReduce.matches) {
   const r = ol.getBoundingClientRect(), vh = innerHeight;
   p = vertical ? (vh * .72 - r.top) / r.height : (vh * .88 - r.top) / (vh * .5);
   p = Math.min(1, Math.max(0, p));
  }
  ink.style.strokeDashoffset = String(len * (1 - p));
  const pt = ink.getPointAtLength(len * p);
  headG.setAttribute('transform', 'translate(' + pt.x.toFixed(1) + ' ' + pt.y.toFixed(1) + ')');
  headG.style.opacity = p > 0 && p < 1 ? '1' : '0';
  items.forEach((li, i) => li.classList.toggle('is-reached', p >= marks[i] - .004));
 };
 addEventListener('scroll', () => { if (!queued) { queued = true; requestAnimationFrame(update); } }, { passive: true });
 if ('ResizeObserver' in window) new ResizeObserver(build).observe(ol); else addEventListener('resize', build);
 cwReduce.addEventListener('change', update);
 if (document.fonts && document.fonts.ready) document.fonts.ready.then(build);
 build();
})();

// Pricing, Full site card: the emerald shine always glides all the way across and finishes, even if the
// pointer leaves early. It starts on hover or keyboard focus, and (as on the homepage) runs on its own
// every 3.6 s while the card is on screen. None under reduced motion.
(() => {
 const card = document.querySelector('.cw-plans-4 .cw-plan-full');
 if (!card) return;
 let busy = false, seen = false, guard = 0;
 const done = () => { busy = false; clearTimeout(guard); card.classList.remove('is-shining'); };
 const sweep = () => {
  if (busy || cwReduce.matches) return;
  busy = true; card.classList.remove('is-shining'); void card.offsetWidth; card.classList.add('is-shining');
  guard = setTimeout(done, 2100);
 };
 card.addEventListener('animationend', e => { if (e.animationName === 'cw-shine-pass') done(); });
 card.addEventListener('pointerenter', sweep);
 card.addEventListener('focusin', sweep);
 if ('IntersectionObserver' in window) new IntersectionObserver(es => { seen = es[0].isIntersecting; }).observe(card);
 setInterval(() => { if (seen && !document.hidden) sweep(); }, 3600);
})();

// Inner pages: cards and panels marked data-rise fade up as they come into view (siblings stagger a
// little). Nothing is hidden unless this script runs and motion is allowed.
(() => {
 const els = [...document.querySelectorAll('[data-rise]')];
 if (!els.length || cwReduce.matches || !('IntersectionObserver' in window)) return;
 document.documentElement.classList.add('cw-rise-on');
 els.forEach(el => {
  const host = el.matches('.cw-stop-card') ? el.parentElement : el; // payment stops stagger by their place on the trail
  const sibs = [...host.parentElement.children].filter(c => c === host || c.hasAttribute('data-rise') || (host !== el && c.tagName === 'LI'));
  el.style.setProperty('--rise-d', (Math.max(0, sibs.indexOf(host)) * 0.09).toFixed(2) + 's');
 });
 const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { const t = e.target; t.classList.add('is-up'); io.unobserve(t); setTimeout(() => t.removeAttribute('data-rise'), 1100 + parseFloat(t.style.getPropertyValue('--rise-d')) * 1000); } }), { rootMargin: '0px 0px -8% 0px' });
 els.forEach(el => io.observe(el));
})();
