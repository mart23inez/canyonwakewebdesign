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
