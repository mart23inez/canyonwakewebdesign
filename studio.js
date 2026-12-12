'use strict';
// Canyon Wake homepage behaviour (2026-12 redesign).
// Everything here is progressive: with JS off the page still reads top to bottom,
// the form shows its email fallback, and the sample previews show their default state.

const root = document.documentElement;
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
if (!reduceMotion.matches) root.classList.add('cw-motion');

const form = document.querySelector('#mockup-form');

// Pricing links and goal cards prefill the real form fields (names unchanged).
document.querySelectorAll('[data-plan]').forEach(link => link.addEventListener('click', () => {
 form.elements.plan.value = link.dataset.plan;
 const more = form.querySelector('.mockup-more'); if (more) more.open = true;
}));
// A field inside the closed "Add details" disclosure (the link, type=url) can block a send with no visible
// message. On its invalid event, open the disclosure and focus the field so the browser's own message shows.
form.addEventListener('invalid', e => {
 const field = e.target, more = field.closest && field.closest('.mockup-more');
 if (!more || form.querySelector(':invalid') !== field) return;
 if (!more.open) more.open = true;
 setTimeout(() => { if (document.activeElement !== field) { field.focus(); field.reportValidity(); } }, 0);
}, true);
const goalLinks = [...document.querySelectorAll('[data-studio-goal]')];
goalLinks.forEach(link => link.addEventListener('click', () => {
 form.elements.action.value = link.dataset.studioGoal;
 goalLinks.forEach(other => other.classList.toggle('is-picked', other === link));
}));

// Hero: the sample-site switcher.
const switcher = document.querySelector('.bench-tabs');
const previews = [...switcher.querySelectorAll('[data-bench]')];
const photo = document.querySelector('#bench-photo');
const business = document.querySelector('#bench-brand');
const feature = document.querySelector('#bench-feature');
const url = document.querySelector('#bench-url');
const action = document.querySelector('#bench-action');
const twoColumns = matchMedia('(max-width: 560px)');

// Every slide gets its own <img> layer, decoded up front, so a slide change is only an
// opacity crossfade on composited layers: no src swap, no decode or layout at change time.
const shot = photo.parentElement;
const layers = new Map();
previews.forEach(b => {
 const name = b.dataset.bench;
 let img = photo;
 if (b.getAttribute('aria-pressed') !== 'true') {
  img = new Image(photo.width, photo.height);
  img.decoding = 'async';
  img.src = 'img/demo-preview-' + name + '.webp';
  img.alt = '';
  img.setAttribute('aria-hidden', 'true');
  shot.append(img);
 }
 img.classList.add('cw-layer');
 img.classList.toggle('is-on', img === photo);
 layers.set(name, img);
});
const layersReady = Promise.all([...layers.values()].map(img => (img.decode ? img.decode() : Promise.resolve()).catch(() => {})));

function showPreview(button) {
 if (button.getAttribute('aria-pressed') === 'true') return;
 for (const preview of previews) preview.setAttribute('aria-pressed', String(preview === button));
 const next = layers.get(button.dataset.bench);
 layers.forEach(img => {
  const on = img === next;
  img.classList.toggle('is-on', on);
  if (on) { img.alt = button.dataset.business + ' website homepage'; img.removeAttribute('aria-hidden'); }
  else { img.alt = ''; img.setAttribute('aria-hidden', 'true'); }
 });
 business.textContent = button.dataset.business;
 feature.textContent = button.dataset.feature;
 url.textContent = button.dataset.url + ' · sample';
 action.textContent = button.dataset.action;
 action.href = button.dataset.link;
}

switcher.addEventListener('click', event => {
 const button = event.target.closest('[data-bench]');
 if (button) showPreview(button);
});
switcher.addEventListener('keydown', event => {
 const current = previews.indexOf(event.target);
 if (current === -1 || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
 const last = previews.length - 1;
 const vertical = twoColumns.matches ? 2 : 0;
 const positions = {
  ArrowLeft: current - 1, ArrowRight: current + 1,
  ArrowUp: vertical ? current - vertical : null, ArrowDown: vertical ? current + vertical : null,
  Home: 0, End: last
 };
 const next = positions[event.key];
 if (next == null) return;
 event.preventDefault();
 const button = previews[(next + previews.length) % previews.length];
 button.focus();
 showPreview(button);
});
switcher.hidden = false;

// Pressed-state button groups (arrow keys move between options).
function pressGroup(group, onChange, multi) {
 const buttons = [...group.querySelectorAll('button')];
 group.addEventListener('click', e => {
  const b = e.target.closest('button');
  if (!b) return;
  if (multi) b.setAttribute('aria-pressed', String(b.getAttribute('aria-pressed') !== 'true'));
  else buttons.forEach(o => o.setAttribute('aria-pressed', String(o === b)));
  onChange(b);
 });
 group.addEventListener('keydown', e => {
  const i = buttons.indexOf(e.target);
  if (i === -1) return;
  const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
  if (!step) return;
  e.preventDefault();
  buttons[(i + step + buttons.length) % buttons.length].focus();
 });
}

// Moneymaker: small working copies of the three approved sample sites' features
// (sample data from those samples; nothing is sent).
const live = () => !reduceMotion.matches;
function replay(el, cls) { if (!live()) return; el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); }
function markTried(el) { el.closest('.cw-spec').classList.add('is-tried'); }

// The three samples' own typefaces, fetched once the page has settled (fallbacks match their metrics).
(() => {
 const load = () => {
  const l = document.createElement('link');
  l.rel = 'stylesheet';
  l.href = 'fonts/minis.css';
  document.head.append(l);
 };
 if (document.readyState === 'complete') setTimeout(load, 300); else addEventListener('load', () => setTimeout(load, 300));
})();

// 1. Ridgeline service tag: tap the parts and what the car has been through; the tag fills in
// and suggests a service, using the Ridgeline sample's own rules for a daily sedan.
(() => {
 const box = document.querySelector('.mm-ridge');
 if (!box) return;
 const tag = box.querySelector('.rg-tag');
 const AREA = { paint: 'Paint and body', interior: 'Interior', wheels: 'Wheels and tyres', glass: 'Glass', load: 'Trunk' };
 const ISSUE = { dust: 'Dust', crumbs: 'Crumbs', pets: 'Pet hair', swirls: 'Swirls', spots: 'Water spots', sap: 'Sap' };
 const TIMES = { 'Maintenance wash': 'About 1 to 2 hours on site', 'Interior deep clean': 'About 2 to 4 hours on site', 'Paint correction + ceramic coating': 'Usually a full day on site' };
 const picked = sel => [...box.querySelectorAll(sel + '[aria-pressed="true"]')];
 function suggest(issues, areas) {
  const has = k => issues.includes(k), area = k => areas.includes(k);
  const paint = has('swirls');
  const inside = has('pets') || has('crumbs') || area('interior');
  let service, why; const also = [];
  if (paint) {
   service = 'Paint correction + ceramic coating';
   why = 'Polishing takes the swirls and dullness out; the coating keeps the paint easier to wash after.';
   if (inside) also.push('add an interior deep clean');
  } else if (inside) {
   service = 'Interior deep clean';
   why = has('pets') ? 'Pet hair needs brushing out of the carpet and seats, not just a vacuum.' : has('crumbs') ? 'Crumbs and spills go deep into the seat rails and seams; this gets them out.' : 'Seats, carpets, vents and seams, cleaned properly rather than wiped.';
   if (has('dust') || has('spots') || has('sap') || area('paint') || area('wheels')) also.push('add a maintenance wash outside');
  } else if (has('spots')) {
   service = 'Maintenance wash';
   why = 'Fresh water spots often come off with a proper wash. If they have etched into the paint, Ridgeline will say so and suggest polishing.';
  } else if (has('sap')) {
   service = 'Maintenance wash';
   why = 'Sap and droppings are best washed off soon. If they have marked the paint, Ridgeline will say so.';
  } else if (issues.length || areas.length) {
   service = 'Maintenance wash';
   why = area('paint') ? 'Dusty paint without swirls usually needs a proper hand wash, not polishing.' : 'A full hand wash, wheels and glass. It keeps a car in good shape looking that way.';
  } else {
   service = 'Maintenance wash';
   why = 'Pick the parts and what it’s been through, and the tag will suggest a service.';
  }
  if (also.length) why += ' Also: ' + also.join(', ') + '.';
  if (area('load')) why += ' Empty the trunk first, or say what can stay.';
  return { service, why };
 }
 const areasEl = box.querySelector('#rg-areas'), stampsEl = box.querySelector('#rg-stamps');
 const serviceEl = box.querySelector('#rg-service'), timeEl = box.querySelector('#rg-time'), whyEl = box.querySelector('#rg-why');
 function paint(changed) {
  const areas = picked('.rg-z').map(b => b.dataset.zone);
  const issues = picked('.rg-chips button').map(b => b.dataset.issue);
  areasEl.innerHTML = areas.length ? '<span>' + areas.map(k => AREA[k]).join(', ') + '</span>' : '<span class="rg-blank">tap the car</span>';
  stampsEl.innerHTML = issues.length ? issues.map((k, i) => '<span class="rg-stamp" style="--r:' + [-6, 4, -3, 7, -8, 3][i % 6] + 'deg">' + ISSUE[k] + '</span>').join('') : '<span class="rg-blank rg-hand">tap a chip</span>';
  const s = suggest(issues, areas);
  if (serviceEl.textContent !== s.service) { serviceEl.textContent = s.service; replay(serviceEl, 'is-writing'); }
  timeEl.textContent = TIMES[s.service];
  whyEl.textContent = s.why;
  if (changed === 'stamp') { const last = stampsEl.lastElementChild; if (last) replay(last, 'is-inked'); }
  replay(tag, 'is-nudged');
 }
 box.querySelector('.rg-zones').addEventListener('click', e => {
  const b = e.target.closest('.rg-z'); if (!b) return;
  b.setAttribute('aria-pressed', String(b.getAttribute('aria-pressed') !== 'true'));
  markTried(box); paint('area');
 });
 pressGroup(box.querySelector('.rg-chips'), () => { markTried(box); paint('stamp'); }, true);
})();

// 2. Shoreline order board + ticket: + / − on the board prints lines on the ticket, the estimate counts up.
(() => {
 const box = document.querySelector('.mm-shore');
 if (!box) return;
 const picks = [...box.querySelectorAll('.sh-picks li')];
 const qty = new Map();
 const money = n => '$' + n.toFixed(2);
 picks.forEach(li => {
  const name = li.dataset.item;
  li.insertAdjacentHTML('beforeend', '<span class="sh-qty"><button type="button" class="sh-minus" aria-label="One less ' + name + '" disabled>−</button><output aria-live="off">0</output><button type="button" class="sh-plus" aria-label="One more ' + name + '">+</button></span>');
 });
 pressGroup(box.querySelector('.sh-tabs'), b => { picks.forEach(li => { li.hidden = li.dataset.sec !== b.dataset.sec; }); });
 const lines = box.querySelector('#sh-lines'), countEl = box.querySelector('#sh-count'), totalEl = box.querySelector('#sh-total');
 const empty = lines.innerHTML;
 let shown = 0, anim = 0;
 function countTo(target) {
  cancelAnimationFrame(anim);
  if (!live()) { shown = target; totalEl.textContent = money(target); return; }
  const from = shown, t0 = performance.now();
  const step = now => { const k = Math.min(1, (now - t0) / 420); shown = from + (target - from) * (1 - Math.pow(1 - k, 3)); totalEl.textContent = money(shown); if (k < 1) anim = requestAnimationFrame(step); else shown = target; };
  anim = requestAnimationFrame(step);
 }
 function render(changed) {
  let n = 0, total = 0; const rows = [];
  picks.forEach(li => {
   const q = qty.get(li.dataset.item) || 0;
   li.querySelector('output').textContent = q;
   li.querySelector('.sh-minus').disabled = !q;
   li.classList.toggle('is-on', q > 0);
   if (!q) return;
   n += q; total += q * +li.dataset.price;
   rows.push('<p class="sh-rc-line' + (li.dataset.item === changed ? ' is-new' : '') + '"><span>' + q + '</span><span>' + li.dataset.item + '</span><span>' + money(q * +li.dataset.price) + '</span></p>');
  });
  lines.innerHTML = rows.length ? rows.join('') : empty;
  countEl.textContent = n;
  countTo(total);
 }
 box.querySelector('.sh-picks').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  const li = b.closest('li'), k = li.dataset.item;
  qty.set(k, Math.max(0, Math.min(9, (qty.get(k) || 0) + (b.classList.contains('sh-plus') ? 1 : -1))));
  markTried(box); render(k);
  if (b.disabled) li.querySelector('.sh-plus').focus();
 });
})();

// 3. Tierra Verde plant tags + plan sheet: Tag it puts the plant on the plan and in the schedule, in the order tagged.
(() => {
 const box = document.querySelector('.mm-tierra');
 if (!box) return;
 const DATA = {
  deergrass: { key: 'A', name: 'Deer grass', row: 'Back of the bed', water: 'Low' },
  spoon: { key: 'B', name: 'Desert spoon', row: 'Back of the bed', water: 'Very low' },
  sage: { key: 'C', name: 'Autumn sage', row: 'Front edge', water: 'Low' },
  penstemon: { key: 'D', name: 'Parry’s penstemon', row: 'Front edge', water: 'Low' }
 };
 const order = [];
 const sched = box.querySelector('#tv-sched'), count = box.querySelector('#tv-count'), emptyNote = box.querySelector('#tv-empty');
 function render(added) {
  box.querySelectorAll('.tv-sym').forEach(g => g.classList.toggle('on', order.includes(g.dataset.sym)));
  sched.querySelectorAll('li').forEach(li => {
   const id = li.dataset.row, on = order.includes(id), d = DATA[id];
   li.classList.toggle('on', on);
   li.querySelector('.tv-s-name').textContent = on ? d.name : '';
   li.querySelector('small').textContent = on ? d.row + ' · ' + d.water + ' water' : '';
   if (id === added) replay(li, 'is-new');
  });
  count.textContent = order.length ? order.length + (order.length === 1 ? ' plant' : ' plants') + ' tagged' : 'No plants yet';
  emptyNote.hidden = order.length > 0;
  if (added) { const g = box.querySelector('.tv-sym[data-sym="' + added + '"]'); replay(g, 'is-drop'); }
 }
 box.querySelector('.tv-rack').addEventListener('click', e => {
  const b = e.target.closest('.tv-btn'); if (!b) return;
  const id = b.closest('.tv-ptag').dataset.plant, on = b.getAttribute('aria-pressed') !== 'true';
  b.setAttribute('aria-pressed', String(on));
  b.querySelector('.tv-btn-t').textContent = on ? 'On the plan' : 'Tag it';
  b.closest('.tv-ptag').classList.toggle('is-on', on);
  if (on) order.push(id); else order.splice(order.indexOf(id), 1);
  markTried(box); render(on ? id : null);
 });
 render();

 // Drag a plant card onto the plan (mouse, pen or finger). Dropping tags it exactly like "Tag it",
 // which stays the keyboard and screen-reader path. On touch the card is touch-action: pan-y, so a
 // vertical swipe still scrolls the page; a mostly sideways or diagonal move, or a press-and-hold
 // (350 ms), picks the card up. While a card is held, touchmove is cancelled so the page stays put.
 const sheet = box.querySelector('.tv-sheet');
 const HOLD_MS = 350, START_PX = 8;
 let drag = null, justDragged = false;
 // 1:1 tracking (r4): the sheet's rect is read once at lift (and again only if the page scrolls),
 // pointermove only stores the position, and one requestAnimationFrame per frame writes a
 // translate3d to the ghost, which has no transitions. will-change is set only while dragging.
 let sheetRect = null, frame = 0;
 const readSheet = () => { sheetRect = sheet.getBoundingClientRect(); };
 const overSheet = (x, y) => { const r = sheetRect || sheet.getBoundingClientRect(); return x >= r.left && x <= r.right && y >= r.top && y <= r.bottom; };
 function paint() {
  frame = 0;
  const d = drag; if (!d || !d.active) return;
  d.ghost.style.transform = 'translate3d(' + (d.x - d.dx) + 'px,' + (d.y - d.dy) + 'px,0) rotate(-3deg) scale(1.04)';
  const over = overSheet(d.x, d.y);
  if (over !== d.over) { d.over = over; sheet.classList.toggle('is-target', over); }
 }
 const place = () => { if (!frame) frame = requestAnimationFrame(paint); };
 function lift(d) {
  d.active = true;
  clearTimeout(d.hold);
  const r = d.card.getBoundingClientRect();
  const g = d.card.cloneNode(true);
  g.classList.add('tv-ghost'); g.removeAttribute('data-plant'); g.setAttribute('aria-hidden', 'true');
  g.querySelectorAll('button').forEach(b => { b.tabIndex = -1; });
  g.style.width = r.width + 'px';
  g.style.willChange = 'transform';
  d.dx = d.x0 - r.left; d.dy = d.y0 - r.top; d.over = false;
  document.body.append(g); d.ghost = g; // body, not box: the .mm container would contain a fixed child
  d.card.classList.add('is-lifted');
  box.classList.add('is-dragging');
  readSheet(); addEventListener('scroll', readSheet, { passive: true });
  try { d.card.setPointerCapture(d.id); } catch (err) {}
  paint();
 }
 function end(d, dropped) {
  clearTimeout(d.hold);
  if (frame) { cancelAnimationFrame(frame); frame = 0; }
  removeEventListener('scroll', readSheet);
  if (d.active) {
   d.ghost.remove();
   d.card.classList.remove('is-lifted');
   box.classList.remove('is-dragging');
   sheet.classList.remove('is-target');
   const b = d.card.querySelector('.tv-btn');
   if (dropped && b.getAttribute('aria-pressed') !== 'true') b.click();
   // swallow the click the browser fires after a drag that ends over a card
   justDragged = true; setTimeout(() => { justDragged = false; }, 0);
  }
  drag = null;
 }
 box.querySelectorAll('.tv-ptag').forEach(card => {
  card.addEventListener('dragstart', e => e.preventDefault());
  card.addEventListener('pointerdown', e => {
   if (drag || (e.pointerType === 'mouse' && e.button !== 0) || e.target.closest('.tv-btn')) return;
   const d = drag = { card, id: e.pointerId, type: e.pointerType, x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY, active: false };
   if (e.pointerType !== 'mouse') d.hold = setTimeout(() => { if (drag === d && !d.active) lift(d); }, HOLD_MS);
  });
 });
 addEventListener('pointermove', e => {
  const d = drag; if (!d || e.pointerId !== d.id) return;
  d.x = e.clientX; d.y = e.clientY;
  if (!d.active) {
   const mx = Math.abs(d.x - d.x0), my = Math.abs(d.y - d.y0);
   if (Math.max(mx, my) < START_PX) return;
   // mouse: any direction; touch and pen: only a sideways or diagonal move (a vertical one is a page scroll)
   if (d.type === 'mouse' || mx >= my * .6) lift(d); else { end(d, false); return; }
  }
  place();
 });
 addEventListener('pointerup', e => { if (drag && e.pointerId === drag.id) end(drag, drag.active && overSheet(e.clientX, e.clientY)); });
 addEventListener('pointercancel', e => { if (drag && e.pointerId === drag.id) end(drag, false); });
 box.querySelector('.tv-rack').addEventListener('touchmove', e => { if (drag && drag.active && e.cancelable) e.preventDefault(); }, { passive: false });
 box.querySelector('.tv-rack').addEventListener('click', e => { if (justDragged) { e.preventDefault(); e.stopPropagation(); } }, true);
})();


// Phone and tablet: the three cards sit in a swipe row, one at a time. The switch above jumps
// to a card; swiping updates the switch.
(() => {
 const row = document.querySelector('.cw-specimens'), sw = document.querySelector('.mm-switch');
 if (!row || !sw) return;
 const cards = [...row.children], buttons = [...sw.querySelectorAll('button')];
 const narrow = matchMedia('(max-width: 1100px)');
 let current = 0;
 // The row takes the height of the card in view, so a short card never leaves a gap under it.
 // Round 8: the height is never changed while the row is moving. A height change mid-swipe made the
 // browser re-snap the row against the finger (the "sticky, pushes back" feel); now it waits until the
 // swipe has settled, so touch scrolling is fully native: momentum plus the CSS snap.
 let moving = false, settle = 0;
 row.addEventListener('scroll', () => { moving = true; clearTimeout(settle); settle = setTimeout(() => { moving = false; fit(); }, 160); }, { passive: true });
 row.addEventListener('scrollend', () => { clearTimeout(settle); moving = false; fit(); });
 const fit = () => { if (moving) return; row.style.height = narrow.matches ? (cards[current].offsetHeight + parseFloat(getComputedStyle(row).paddingTop) + parseFloat(getComputedStyle(row).paddingBottom)) + 'px' : ''; };
 const mark = i => { current = i; buttons.forEach((b, n) => b.setAttribute('aria-pressed', String(n === i))); fit(); };
 narrow.addEventListener('change', fit);
 if ('ResizeObserver' in window) { const ro = new ResizeObserver(fit); ro.observe(row.parentElement); cards.forEach(c => ro.observe(c)); } // cards grow when fonts load or lines are added
 cards.forEach(c => c.addEventListener('click', () => requestAnimationFrame(fit)));
 fit();
 // While a switch click is scrolling the row, cards passed on the way (Café, going Detailer to
 // Landscaper) must not light up their button: the observer is ignored until the scroll settles.
 let jumping = 0;
 buttons.forEach((b, i) => b.addEventListener('click', () => {
  mark(i);
  clearTimeout(jumping); jumping = setTimeout(() => { jumping = 0; }, 900);
  row.scrollTo({ left: cards[i].offsetLeft - cards[0].offsetLeft, behavior: live() ? 'smooth' : 'auto' });
 }));
 row.addEventListener('scrollend', () => { clearTimeout(jumping); jumping = 0; });
 if ('IntersectionObserver' in window) {
  const io = new IntersectionObserver(es => es.forEach(e => { if (!jumping && e.intersectionRatio > .6) mark(cards.indexOf(e.target)); }), { root: row, threshold: [.6] });
  cards.forEach(c => io.observe(c));
 }
})();

// Entrances: each block reveals once, the first time it comes into view.
const revealables = document.querySelectorAll('[data-reveal], .cw-trail');
if (root.classList.contains('cw-motion') && 'IntersectionObserver' in window) {
 const io = new IntersectionObserver(entries => entries.forEach(e => {
  if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); }
 }), { rootMargin: '0px 0px -10% 0px', threshold: 0 }); // threshold 0: tall cards on phones reveal as soon as they enter
 revealables.forEach(el => io.observe(el));
} else revealables.forEach(el => el.classList.add('is-in'));
reduceMotion.addEventListener('change', e => {
 if (e.matches) { root.classList.remove('cw-motion'); revealables.forEach(el => el.classList.add('is-in')); }
});

// ---------------------------------------------------------------------------------------
// Round 2: shared pause-button wiring
// The button's visible label says what it will do ("Pause slideshow" / "Play slideshow"), so it
// carries no aria-pressed (a pressed state plus a changing label reads twice to screen readers).
// data-paused drives the icon. setPaused() lets a script change the state (the hero's idle start).
function wirePause(button, onToggle) {
 if (!button) return () => {}; // Derick 2026-12-10: no pause/play buttons; hover, focus and reduced motion still hold the motion
 const noun = button.dataset.pauseFor === 'hero' ? 'slideshow' : 'carousel';
 const set = paused => {
  button.dataset.paused = String(paused);
  button.querySelector('.cw-pause-label').textContent = (paused ? 'Play ' : 'Pause ') + noun;
 };
 button.hidden = false;
 set(button.dataset.paused === 'true');
 button.addEventListener('click', () => {
  const paused = button.dataset.paused !== 'true';
  set(paused);
  onToggle(paused, true);
 });
 return set;
}
function onScreen(el, cb) {
 if (!('IntersectionObserver' in window)) { cb(true); return; }
 new IntersectionObserver(es => es.forEach(e => cb(e.isIntersecting)), { threshold: .2 }).observe(el);
}

// Hero slideshow: cycles the four sample sites.
// One requestAnimationFrame clock drives both the progress bar and the advance, so they can't
// drift apart. "Held" is recomputed from live state every frame (pause button, real mouse hover,
// keyboard focus, on screen, tab visible), never from enter/leave flags.
// Round 5 hardening: the next frame is booked BEFORE any work, so an error in a slide change can
// never end the loop; a 1 s watchdog restarts the clock if frames stop arriving while it should
// run; and the state is exposed on window.__cwSlideState for debugging.
(() => {
 const stage = document.querySelector('.cw-stage');
 const bar = stage.querySelector('.cw-slide-progress span');
 const button = stage.querySelector('[data-pause-for="hero"]');
 const SLIDE_MS = 5500;
 const realHover = matchMedia('(hover: hover) and (pointer: fine)');
 const log = window.__cwSlideLog = [];
 const errors = [];
 if (reduceMotion.matches) return;
 // Review 2026-12-10: the first sample stays still on arrival. The slideshow starts when the visitor
 // presses Play, or by itself after IDLE_MS of the hero sitting on screen untouched. Picking a tab
 // (the visitor is looking) cancels the idle start; Play still works.
 const IDLE_MS = 15000;
 let elapsed = 0, last = 0, raf = 0, userPaused = true, waiting = true, idle = 0, inView = true, lastTickAt = 0, why = '';
 function heldReason() {
  if (userPaused) return 'button';
  if (document.hidden) return 'tab-hidden';
  if (!inView) return 'off-screen';
  if (reduceMotion.matches) return 'reduced-motion';
  if (realHover.matches && stage.matches(':hover')) return 'hover';
  const a = document.activeElement;
  if (a && a !== document.body && stage.contains(a) && a.matches(':focus-visible')) return 'keyboard-focus';
  return '';
 }
 // Round 6 (perf): the bar is a compositor animation (WAAPI) that follows the clock. It is only
 // touched when the clock and the bar disagree (pause/resume, a slide change, a tab click), so a
 // running slide costs no style or paint work per frame. The rAF clock stays the single source of truth.
 const barAnim = bar.animate([{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }], { duration: SLIDE_MS, fill: 'both' });
 barAnim.pause();
 let barRunning = false;
 function paint() {
  const run = !why;
  if (run !== barRunning || Math.abs((barAnim.currentTime || 0) - elapsed) > 200) {
   barAnim.currentTime = Math.min(elapsed, SLIDE_MS);
   if (run) barAnim.play(); else barAnim.pause();
   barRunning = run;
  }
 }
 function advance() {
  const i = previews.findIndex(b => b.getAttribute('aria-pressed') === 'true');
  const next = previews[(i + 1) % previews.length];
  log.push({ t: Math.round(performance.now()), to: next.dataset.bench });
  try { showPreview(next); } catch (err) { errors.push(String(err)); }
 }
 function tick(now) {
  raf = 0;
  lastTickAt = performance.now();
  // book the next frame first, so nothing below can end the loop
  if (inView && !document.hidden) raf = requestAnimationFrame(tick);
  // dt cap was 100 ms: when the browser throttles rAF to ~1 fps (window behind another, still 'visible')
  // the clock crawled at a tenth of real time and the bar looked stuck. Count real time up to 1 s per frame.
  const dt = last ? Math.min(now - last, 1000) : 0;
  last = raf ? now : 0;
  const was = why;
  why = heldReason();
  if (why !== was) { // write classes only when the reason changes (no per-frame style invalidation)
   stage.classList.toggle('is-paused', !!why);
   stage.classList.toggle('is-looking', why === 'hover' || why === 'keyboard-focus');
  }
  if (!why) { elapsed += dt; if (elapsed >= SLIDE_MS) { elapsed = 0; advance(); } }
  else if (waiting && why === 'button' && !heldBesidesButton()) { idle += dt; if (idle >= IDLE_MS) autoStart(); }
  paint();
 }
 function heldBesidesButton() { const u = userPaused; userPaused = false; const r = heldReason(); userPaused = u; return r; }
 function autoStart() { waiting = false; userPaused = false; elapsed = 0; setButton(false); }
 function start() { if (!raf) { last = 0; raf = requestAnimationFrame(tick); } }
 // a manual pick (click or arrow keys) restarts the clock for the new slide
 const restart = e => { if (e.target.closest('[data-bench]')) { if (button) waiting = false; else idle = 0; elapsed = 0; paint(); } };
 switcher.addEventListener('click', restart);
 switcher.addEventListener('keydown', restart);
 const setButton = wirePause(button, p => { waiting = false; userPaused = p; start(); });
 onScreen(stage, v => { inView = v; if (v) start(); });
 document.addEventListener('visibilitychange', () => { if (!document.hidden) start(); });
 addEventListener('pageshow', start);
 addEventListener('focus', start);
 // watchdog: if it should be running but no frame has arrived for 1.5 s, restart the clock
 setInterval(() => {
  if (document.hidden || !inView) return;
  if (performance.now() - lastTickAt > 1500) {
   // frames are starved (seen in the soak: a visible-but-backgrounded window got no rAF for 4 s).
   // Restart the loop, and move the clock forward from this timer so the slide can never sit on a full bar.
   cancelAnimationFrame(raf); raf = 0; start();
   why = heldReason();
   if (!why) { elapsed += 1000; if (elapsed >= SLIDE_MS) { elapsed = 0; advance(); } paint(); }
   else if (waiting && why === 'button' && !heldBesidesButton()) { idle += 1000; if (idle >= IDLE_MS) autoStart(); }
  }
 }, 1000);
 window.__cwSlideState = () => ({ elapsed: Math.round(elapsed), raf: !!raf, held: why, inView, hidden: document.hidden, userPaused, waiting, idle: Math.round(idle), sinceTick: Math.round(performance.now() - lastTickAt), slide: previews.find(b => b.getAttribute('aria-pressed') === 'true').dataset.bench, errors });
 layersReady.then(start);
 start();
})();

// Examples spotlight: one card wide, the rest narrow. Auto-advances every ~2 s in a loop;
// hover or keyboard focus walks the spotlight card by card to the one you point at.
// Works with any number of cards. Reduced motion or narrow screens = the static grid.
(() => {
 const work = document.querySelector('.cw-work');
 const track = work.querySelector('.cw-demos');
 const cards = [...track.querySelectorAll('.cw-demo')];
 const button = work.querySelector('[data-pause-for="spot"]');
 const wide = matchMedia('(min-width: 900px)');
 const AUTO_MS = 2000, STEP_MS = 280;
 let active = 0, target = null, stepTimer = 0, autoTimer = 0, userPaused = false, hover = false, visible = false, on = false;

 function setActive(i) { active = i; cards.forEach((c, n) => c.classList.toggle('is-active', n === i)); }
 function walkTo(i) {
  target = i; clearTimeout(stepTimer);
  const step = () => {
   if (active === target) { target = null; return; }
   setActive(active + (target > active ? 1 : -1));
   stepTimer = setTimeout(step, STEP_MS);
  };
  step();
 }
 function auto() {
  clearTimeout(autoTimer);
  if (!on || userPaused || hover || !visible) return;
  autoTimer = setTimeout(() => { if (target == null) setActive((active + 1) % cards.length); auto(); }, AUTO_MS);
 }
 // Upgrade A5 (2026-12-13): when the cards sit in the static 4-column grid (wide screen, reduced motion),
 // 7 cards leave an empty eighth cell, so the existing scope note moves into it. The same node moves back
 // under the grid for the spotlight row and the phone swipe row; nothing is duplicated.
 const scope = work.querySelector('.demo-scope'), foot = work.querySelector('.cw-work-foot');
 function placeScope() {
  if (!scope || !foot) return;
  const inGrid = !on && wide.matches && cards.length % 4 === 3;
  if (inGrid && scope.parentNode !== track) track.append(scope);
  else if (!inGrid && scope.parentNode === track) foot.prepend(scope);
  work.classList.toggle('has-scope-cell', inGrid);
 }
 function enable() {
  on = wide.matches && !reduceMotion.matches;
  placeScope();
  track.classList.toggle('is-spot', on);
  work.classList.toggle('has-spot', on);
  if (on) { setActive(active); auto(); } else { clearTimeout(autoTimer); clearTimeout(stepTimer); cards.forEach(c => c.classList.remove('is-active')); }
 }
 // Round 6: the spotlight moves only once the pointer rests on a card for a moment (90 ms), straight to
 // that card. Fast sweeps across the row no longer flash every card in between open and shut.
 let dwell = 0;
 cards.forEach((card, i) => {
  card.addEventListener('pointerenter', () => { if (!on) return; hover = true; clearTimeout(autoTimer); clearTimeout(dwell); clearTimeout(stepTimer); target = null; dwell = setTimeout(() => setActive(i), 90); });
  card.addEventListener('focusin', () => { if (!on) return; hover = true; clearTimeout(autoTimer); clearTimeout(stepTimer); target = null; setActive(i); });
 });
 track.addEventListener('pointerleave', () => { clearTimeout(dwell); hover = false; auto(); });
 track.addEventListener('focusout', e => { if (!track.contains(e.relatedTarget)) { hover = false; auto(); } });
 wirePause(button, p => { userPaused = p; auto(); });
 onScreen(track, v => { visible = v; auto(); });
 wide.addEventListener('change', enable);
 reduceMotion.addEventListener('change', enable);
 enable();
})();

// FAQ: smooth, moderate open/close (eased height + fade, ~450 ms). Native <details> stays the
// source of truth, so it still works without JS and with reduced motion (instant).
document.querySelectorAll('.cw-faq details').forEach(d => {
 const summary = d.querySelector('summary');
 const body = d.querySelector('.answer-content');
 let anim = null;
 summary.addEventListener('click', e => {
  if (reduceMotion.matches || !d.animate) return;
  e.preventDefault();
  const opening = !d.open || d.classList.contains('is-closing');
  const startH = d.offsetHeight;
  if (anim) anim.cancel();
  d.classList.remove('is-closing');
  if (opening) d.open = true; else d.classList.add('is-closing');
  const endH = opening ? d.offsetHeight : summary.offsetHeight + (d.offsetHeight - d.clientHeight);
  d.style.overflow = 'hidden';
  anim = d.animate({ height: [startH + 'px', endH + 'px'] }, { duration: 450, easing: 'cubic-bezier(.22,.61,.36,1)' });
  body.animate({ opacity: opening ? [0, 1] : [1, 0], transform: opening ? ['translateY(-6px)', 'none'] : ['none', 'translateY(-6px)'] }, { duration: opening ? 450 : 300, easing: 'ease', fill: 'none' });
  anim.onfinish = () => { if (!opening) d.open = false; d.classList.remove('is-closing'); d.style.overflow = ''; anim = null; };
  anim.oncancel = () => { d.style.overflow = ''; };
 });
});

// FAQ (review 2026-12-10): the Round 5 topic switcher is retired. Both question groups,
// "Getting started" and "After launch", show side by side so neither is hidden behind a tab.

// Sticky header (Round 5): solid and compact once the page has scrolled a little.
(() => {
 const bar = document.querySelector('.cw-bar');
 if (!bar) return;
 let queued = false;
 let stuck = null;
 const set = () => { queued = false; const v = scrollY > 24; if (v !== stuck) { stuck = v; bar.classList.toggle('is-stuck', v); } };
 addEventListener('scroll', () => { if (!queued) { queued = true; requestAnimationFrame(set); } }, { passive: true });
 set();
})();

// Round 6 (perf): CSS animations in a section that is off screen are paused, so the page does no
// per-frame style/paint work for things nobody can see (marquee, drifts, shine, rings, pulses...).
(() => {
 if (!('IntersectionObserver' in window)) return;
 const io = new IntersectionObserver(es => es.forEach(e => e.target.toggleAttribute('data-off', !e.isIntersecting)), { rootMargin: '120px 0px' });
 document.querySelectorAll('main > *, .cw-footer, .cw-spec').forEach(el => io.observe(el));
})();

// Round 6: mouse drag for the swipe rows (examples and moneymakers when they scroll sideways).
// Touch already swipes natively; this adds click-and-drag for a mouse, and a drag never fires a click.
function dragRow(row) {
 if (!row) return;
 let x0 = 0, s0 = 0, down = false, moved = false;
 row.addEventListener('pointerdown', e => {
  if (e.pointerType !== 'mouse' || e.button !== 0 || row.scrollWidth <= row.clientWidth + 2) return;
  if (e.target.closest('button, select, input, label')) return;
  down = true; moved = false; x0 = e.clientX; s0 = row.scrollLeft;
 });
 addEventListener('pointermove', e => {
  if (!down) return;
  const dx = e.clientX - x0;
  if (!moved && Math.abs(dx) > 6) { moved = true; row.classList.add('is-dragging'); }
  if (moved) row.scrollLeft = s0 - dx;
 });
 addEventListener('pointerup', () => {
  if (!down) return; down = false;
  if (!moved) return;
  row.classList.remove('is-dragging');
  // settle on the nearest card
  const cards = [...row.children], left = row.scrollLeft;
  const best = cards.reduce((a, c) => Math.abs(c.offsetLeft - cards[0].offsetLeft - left) < Math.abs(a.offsetLeft - cards[0].offsetLeft - left) ? c : a, cards[0]);
  row.scrollTo({ left: best.offsetLeft - cards[0].offsetLeft, behavior: live() ? 'smooth' : 'auto' });
 });
 row.addEventListener('click', e => { if (moved) { e.preventDefault(); e.stopPropagation(); moved = false; } }, true);
 row.addEventListener('dragstart', e => e.preventDefault());
}
dragRow(document.querySelector('.cw-demos'));
dragRow(document.querySelector('.cw-specimens'));

// Round r2: the extra demos open from a disclosure; make sure their entrance runs (and never stays
// at opacity 0) the moment it opens.
(() => {
 const more = document.querySelector('.cw-more-demos');
 if (more) more.addEventListener('toggle', () => { if (more.open) more.querySelectorAll('[data-reveal]').forEach(el => el.classList.add('is-in')); });
})();

// Phone FAQ (r4): each group shows its first 3 questions, then a "More questions" button.
// The CSS only hides questions below 760px, so desktop always shows every question.
document.querySelectorAll('.cw-faq .question-group').forEach(g => {
 const extra = g.querySelectorAll('details').length - 3;
 if (extra < 1) return;
 const b = document.createElement('button');
 b.type = 'button'; b.className = 'cw-faq-more'; b.setAttribute('aria-expanded', 'false');
 const label = open => open ? 'Fewer questions' : 'More questions (' + extra + ')';
 b.textContent = label(false);
 g.classList.add('is-collapsed'); g.append(b);
 b.addEventListener('click', () => {
  const open = g.classList.toggle('is-collapsed') === false;
  b.setAttribute('aria-expanded', String(open)); b.textContent = label(open);
  if (!open) g.scrollIntoView({ block: 'nearest' });
 });
});

// Phone menu (2026-12-12): the Menu button opens the panel under the bar (links, socials, EN | ES).
// Closes on a link, Escape, a tap outside, or when the window grows past phone width.
(() => {
 const btn = document.querySelector('.cw-pm-btn'), panel = document.getElementById('cw-pm');
 if (!btn || !panel) return;
 const bar = btn.closest('.cw-bar');
 const open = v => { btn.setAttribute('aria-expanded', String(v)); panel.hidden = !v; bar.classList.toggle('menu-open', v); };
 btn.addEventListener('click', () => open(panel.hidden));
 panel.addEventListener('click', e => { if (e.target.closest('a')) open(false); });
 addEventListener('keydown', e => { if (e.key === 'Escape' && !panel.hidden) { open(false); btn.focus(); } });
 document.addEventListener('click', e => { if (!panel.hidden && !bar.contains(e.target)) open(false); });
 matchMedia('(min-width: 761px)').addEventListener('change', e => { if (e.matches) open(false); });
})();
