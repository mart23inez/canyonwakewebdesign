/* Juniper House: motion layer (video-skills round)
   - Lenis smooth scroll wired to GSAP ScrollTrigger (off under reduced motion; touch stays native)
   - the cinematic moment: the house lights go down over the room
   - sticky header that shrinks (transform only, solid), magnetic hero CTA, cursor spotlight, back-to-top
   Rules (DESIGN.md / Emil): transform + opacity only, ease-out entrances, interruptible, nothing on constant controls. */
(function () {
  'use strict';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var reduce = matchMedia('(prefers-reduced-motion: reduce)');
  var fine = matchMedia('(hover: hover) and (pointer: fine)');
  var hasGsap = window.gsap && window.ScrollTrigger;
  var JH = window.JH = window.JH || {};

  /* inner scrollers keep their own wheel */
  $$('.sp-list').forEach(function (el) { el.setAttribute('data-lenis-prevent', ''); });

  /* ---------------- Lenis + ScrollTrigger ---------------- */
  var lenis = null;
  if (hasGsap) gsap.registerPlugin(ScrollTrigger);
  function startLenis() {
    if (lenis || reduce.matches || !window.Lenis) return;
    lenis = new Lenis({ lerp: 0.12, smoothWheel: true, anchors: false, autoRaf: false });
    JH.lenis = lenis;
    if (hasGsap) {
      lenis.on('scroll', ScrollTrigger.update);
      gsap.ticker.add(JH._lenisTick = function (t) { lenis.raf(t * 1000); });
      gsap.ticker.lagSmoothing(0);
    } else {
      (function raf(t) { if (!lenis) return; lenis.raf(t); requestAnimationFrame(raf); })(performance.now());
    }
  }
  function stopLenis() {
    if (!lenis) return;
    if (hasGsap && JH._lenisTick) gsap.ticker.remove(JH._lenisTick);
    lenis.destroy(); lenis = null; JH.lenis = null;
  }
  startLenis();
  reduce.addEventListener('change', function () { if (reduce.matches) stopLenis(); else startLenis(); });

  /* ---------------- sticky header that shrinks: transform only, so nothing below moves ---------------- */
  var hdr = $('.site-header');
  if (hdr) {
    var shrunk = false;
    var onScroll = function () {
      var y = window.scrollY || 0;
      var want = y > 140;
      if (want !== shrunk) { shrunk = want; hdr.classList.toggle('is-shrunk', want); }
      if (toTop) {
        toTop.classList.toggle('is-on', y > innerHeight * 2);
        /* review round: step aside once the footer is on screen */
        if (foot) toTop.classList.toggle('is-foot', foot.getBoundingClientRect().top < innerHeight - 40);
      }
    };
    var toTop = null, foot = $('.site-footer');
    /* back-to-top: a small brass plaque, after about two screens; it sits above the phone bar */
    toTop = document.createElement('a');
    toTop.className = 'to-top'; toTop.href = '#top'; toTop.setAttribute('data-glide-top', '');
    toTop.setAttribute('aria-label', 'Back to the top of the page');
    toTop.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 19V6M6 11l6-6 6 6"/></svg><span>Top</span>';
    document.body.appendChild(toTop);
    addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }

  /* ---------------- magnetic pull: the one primary CTA, fine pointers only, 6px max ---------------- */
  var cta = $('#hero-cta');
  if (cta && hasGsap) {
    var mx = gsap.quickTo(cta, 'x', { duration: 0.3, ease: 'power3.out' });
    var my = gsap.quickTo(cta, 'y', { duration: 0.3, ease: 'power3.out' });
    var zone = cta.parentElement;
    zone.addEventListener('pointermove', function (e) {
      if (!fine.matches || reduce.matches || e.pointerType !== 'mouse') return;
      var b = cta.getBoundingClientRect();
      var dx = e.clientX - (b.left + b.width / 2), dy = e.clientY - (b.top + b.height / 2);
      var d = Math.hypot(dx, dy), reach = Math.max(b.width, b.height) * 0.9;
      if (d > reach) { mx(0); my(0); return; }
      /* the pull grows toward the button's edge and eases off at its centre: at most 6px */
      var pull = 6 * Math.min(1, d / (reach * 0.5)) * (1 - Math.max(0, d - reach * 0.5) / (reach * 0.5));
      mx(dx / Math.max(d, 1) * pull);
      my(dy / Math.max(d, 1) * pull);
    });
    zone.addEventListener('pointerleave', function () { mx(0); my(0); });
  }

  /* ---------------- cursor spotlight: lights the near edges of dark card sets ---------------- */
  function spotlight(container, cardSel) {
    if (!container) return;
    var cards = function () { return $$(cardSel, container); };
    var raf = 0, px = 0, py = 0;
    var paint = function () {
      raf = 0;
      cards().forEach(function (c) {
        if (!c.querySelector(':scope > .spot')) { var sp = document.createElement('span'); sp.className = 'spot'; sp.setAttribute('aria-hidden', 'true'); c.appendChild(sp); }
        var b = c.getBoundingClientRect();
        c.style.setProperty('--mx', (px - b.left) + 'px');
        c.style.setProperty('--my', (py - b.top) + 'px');
      });
    };
    container.addEventListener('pointermove', function (e) {
      if (!fine.matches || e.pointerType !== 'mouse') return;
      px = e.clientX; py = e.clientY;
      container.classList.add('is-spot');
      if (!raf) raf = requestAnimationFrame(paint);
    });
    container.addEventListener('pointerleave', function () { container.classList.remove('is-spot'); });
  }
  spotlight($('#show-row'), '.show');
  spotlight($('#cal-list'), '.cal-row');
  spotlight($('.bo-grid'), '.map-card, .ticket');

  /* ---------------- the cinematic moment: the house lights go down ---------------- */
  var room = $('#room'), grid = room && $('.room-grid', room), dim = $('#house-dim'), svg = grid && $('.section-view svg', grid);
  if (hasGsap && grid && dim && svg) {
    var steps = $$('.sv-step', svg), letters = $$('.sv-row', svg), beams = $$('.sv-beams path', svg), pool = $('.sv-poolglow', svg);
    var call = $('#house-call');
    var mm = gsap.matchMedia();
    mm.add({ wide: '(min-width: 700px) and (prefers-reduced-motion: no-preference)', narrow: '(max-width: 699px) and (prefers-reduced-motion: no-preference)' }, function (ctx) {
      var hdrH = hdr ? hdr.getBoundingClientRect().height : 80;
      var wide = ctx.conditions.wide;
      /* round 10: the room's heading pins with the drawing, so "Every seat is a good one" stays up while the scene plays */
      var stage = $('.room-stage', room) || grid;
      room.classList.add('is-cine');
      room.classList.toggle('is-pinned', !!wide);
      var pin = wide && stage.offsetHeight < innerHeight - hdrH - 16;
      if (!pin) room.classList.toggle('is-pinned', false);
      gsap.set(steps, { opacity: 0 });
      gsap.set(letters, { opacity: 0.3 });
      gsap.set(beams, { opacity: 0.2 });
      gsap.set(pool, { opacity: 0.25 });
      gsap.set(call, wide ? { opacity: 0, y: 10 } : { opacity: 1, y: 0 });
      var labels = $$('.cine-label span', grid), bar = $('.cine-progress b', grid);
      /* chapter waypoints on the timeline: House lights, The stage, Row A ... Row H */
      var marks = [0, 0.35].concat(steps.map(function (_, i) { return 1.0 + i * 0.2; }));
      var cur = -1;
      var chapter = function (t) {
        var k = 0;
        for (var i = 0; i < marks.length; i++) if (t >= marks[i] - 0.001) k = i;
        if (k === cur) return;
        if (labels[cur]) labels[cur].classList.toggle('is-on', false);
        cur = k;
        if (labels[k]) labels[k].classList.toggle('is-on', true);
      };
      var tl = gsap.timeline({
        defaults: { ease: 'none' },
        paused: !wide,
        scrollTrigger: !wide ? undefined : pin
          ? { trigger: stage, start: function () { return 'center ' + Math.round(hdrH + (innerHeight - hdrH) / 2) + 'px'; }, end: '+=' + Math.round(innerHeight * 1.2), pin: true, scrub: 0.7, anticipatePin: 1, invalidateOnRefresh: true }
          : { trigger: svg, start: 'top 80%', end: 'bottom 35%', scrub: 0.6, invalidateOnRefresh: true },
        onUpdate: function () { chapter(tl.time()); if (bar) bar.style.transform = 'scaleX(' + tl.progress().toFixed(4) + ')'; }
      });
      chapter(0);
      /* 1. the house lights go down, 2. the stage lamps come up, 3. step lights row by row to H, 4. the call.
         eased, overlapping phases plus scrub smoothing, so every wheel tick reads as one continuous fade */
      if (wide) tl.to(dim, { opacity: 0.66, duration: 1.1, ease: 'sine.inOut' }, 0);
      tl.to(beams, { opacity: 1, duration: 0.9, ease: 'sine.inOut' }, 0.3)
        .to(pool, { opacity: 1, duration: 0.9, ease: 'sine.inOut' }, 0.3);
      steps.forEach(function (s, i) {
        tl.to([s, letters[i]], { opacity: 1, duration: 0.5, ease: 'sine.out' }, 0.95 + i * 0.2);
      });
      if (wide) tl.to(call, { opacity: 1, y: 0, duration: 0.45, ease: 'power2.out' }, '>-0.05');
      var up = null, tabs = null;
      if (wide) {
        /* the lights come back up as the room leaves */
        up = gsap.fromTo(dim, { opacity: 0.66 }, {
          opacity: 0, ease: 'none', immediateRender: false,
          scrollTrigger: { start: function () { return tl.scrollTrigger.end; }, end: function () { return tl.scrollTrigger.end + innerHeight * 0.45; }, scrub: 0.6, invalidateOnRefresh: true }
        });
      } else {
        /* round 10, phones: no scroll-scrub. The whole drawing fits the width and four row bands are tabs;
           tap one, or swipe the drawing sideways, and the step lights come up to that band */
        var view = svg.closest('.section-view');
        var BANDS = [['Rows A–C', 0.95 + 2 * 0.2 + 0.5, 'front'], ['Rows D–F', 0.95 + 5 * 0.2 + 0.5, 'middle'], ['Rows G–H', 0.95 + 7 * 0.2 + 0.5, 'back'], ['The Rail', tl.duration(), 'bar']];
        tabs = document.createElement('div');
        tabs.className = 'scene-tabs'; tabs.setAttribute('role', 'group'); tabs.setAttribute('aria-label', 'Light the room up to');
        tabs.innerHTML = BANDS.map(function (b, i) { return '<button type="button" data-band="' + i + '" aria-pressed="false"><b>' + (i + 1) + '</b>' + b[0] + '</button>'; }).join('');
        view.parentNode.insertBefore(tabs, view.nextSibling);
        var band = -1;
        var go = function (i, fromSwipe) {
          i = Math.max(0, Math.min(BANDS.length - 1, i)); band = i;
          $$('button', tabs).forEach(function (b, k) { b.setAttribute('aria-pressed', String(k === i)); });
          tl.tweenTo(BANDS[i][1], { duration: 0.55, ease: 'power2.out' });
          var zt = $('.zone-tabs [data-zone="' + BANDS[i][2] + '"]');
          if (zt && zt.getAttribute('aria-pressed') !== 'true') zt.click();
        };
        tabs.addEventListener('click', function (e) { var b = e.target.closest('button'); if (b) go(+b.dataset.band); });
        var x0 = null, y0 = 0;
        view.addEventListener('touchstart', function (e) { x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; }, { passive: true });
        view.addEventListener('touchend', function (e) {
          if (x0 === null) return;
          var dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0; x0 = null;
          if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.5) go(band + (dx < 0 ? 1 : -1), true);
        }, { passive: true });
      }
      return function () {
        room.classList.toggle('is-cine', false); room.classList.toggle('is-pinned', false);
        if (up) up.kill();
        if (tabs) tabs.remove();
      };
    });
    /* fonts and Rive posters settle the layout late: re-measure once everything is in */
    addEventListener('load', function () { ScrollTrigger.refresh(); });
  }
})();
