/* Bluechalk motion layer (video-skills round). Rules: DESIGN.md > Motion.
   - Lenis smooth scroll (wheel only; touch stays native), driven by the GSAP ticker so ScrollTrigger stays in sync.
   - One cinematic moment: "From hole to gone" (#disappear), held on screen by CSS sticky inside a tall track and scrubbed by scroll.
   - Micro-interactions: magnetic hero CTA, cursor spotlight on navy card sets, header that tightens, back-to-top.
   Everything is skipped under prefers-reduced-motion; the page is complete without any of it. */
(function () {
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  var hasGsap = typeof window.gsap !== 'undefined' && typeof window.ScrollTrigger !== 'undefined';
  var header = document.querySelector('.site-header');

  /* ---------- Lenis + ScrollTrigger ---------- */
  if (!reduce && hasGsap) gsap.registerPlugin(ScrollTrigger);
  if (!reduce && typeof window.Lenis !== 'undefined') {
    var lenis = new Lenis({ autoRaf: false, anchors: false, smoothWheel: true, syncTouch: false, lerp: 0.12 });
    window.__lenis = lenis;
    if (hasGsap) {
      lenis.on('scroll', ScrollTrigger.update);
      gsap.ticker.add(function (t) { lenis.raf(t * 1000); });
      gsap.ticker.lagSmoothing(0);
    } else {
      (function loop(t) { lenis.raf(t); requestAnimationFrame(loop); })(performance.now());
    }
    var nav = document.getElementById('nav');
    if (nav) nav.setAttribute('data-lenis-prevent', '');
  }

  /* ---------- the cinematic moment: one hole, cut -> backed -> taped -> textured -> painted ---------- */
  var cine = document.getElementById('disappear');
  if (cine && hasGsap && !reduce && window.innerHeight >= 560) {   /* short screens (200% zoom, landscape phones) keep the static grid */
    var figs = cine.querySelectorAll('.cine-f');
    var steps = cine.querySelectorAll('.cine-steps li');
    var frame = cine.querySelector('.cine-frame');
    var CH = ['Cut', 'Tape', 'Mud', 'Texture', 'Paint', 'Gone'];
    /* A0 (2026-12-13): no JS pin. The scene sits in a tall track and sticks with CSS (position: sticky), so it never
       swaps between fixed and in-flow position (that swap scored a 1.0 layout shift at each end of the old pin).
       The track only exists with motion on; reduced motion keeps the plain section and its still grid. */
    var track = document.createElement('div'); track.className = 'cine-track';
    cine.parentNode.insertBefore(track, cine); track.appendChild(cine);
    cine.classList.add('cine-live');
    /* r13: the stage photos were lazy and hidden until their step, so a fast jump could land on a frame whose photo
       hadn't loaded (a near-black frame). Load + decode them all now, and keep the frame's own background set to the
       photo currently showing, so there is always a real picture behind the crossfades. */
    figs.forEach(function (f) { var im = f.querySelector('img'); if (!im) return; im.loading = 'eager'; if (im.decode) im.decode().catch(function () {}); });
    var bgFig = -1;
    function syncBg() {
      var k = 0;
      for (var j = figs.length - 1; j >= 0; j--) { if (gsap.getProperty(figs[j], 'opacity') > 0.5) { k = j; break; } }
      if (k === bgFig) return; bgFig = k;
      var im = figs[k].querySelector('img');
      if (im) frame.style.backgroundImage = 'url("' + (im.currentSrc || im.src) + '")';
    }
    /* chapter label (bottom left), progress line (bottom edge), */
    var chap = document.createElement('p'); chap.className = 'cine-chap'; chap.setAttribute('aria-hidden', 'true');
    var line = document.createElement('div'); line.className = 'cine-line'; line.setAttribute('aria-hidden', 'true'); line.innerHTML = '<span></span>';
    frame.appendChild(chap); cine.appendChild(line);   /* r11: chapter label lives inside the frame */
    /* phones and tablets hide the step list, so the active step's line shows under the photo (Art Manager, 2026-12-13, Fresh Eyes site-03) */
    var say = document.createElement('p'); say.className = 'cine-say'; say.setAttribute('aria-hidden', 'true');
    frame.parentNode.insertBefore(say, frame.nextSibling);
    var lineFill = line.firstChild, last = -1;
    /* A0 item 2: in a short scene the active step still looks taller, but no row changes size or reflows. Every row
       keeps one box (the active row's height) and is placed with transforms; inactive rows show a one-unit
       window centred on their title. Transforms aren't layout, so switching chapters can't shift anything. */
    var list = cine.querySelector('.cine-steps'), placeQ = 0;
    function placeSteps() {
      placeQ = 0;
      if (!list || !steps.length) return;
      if (getComputedStyle(steps[0]).position !== 'absolute') {   /* tall scene: plain equal rows, nothing to place */
        list.style.removeProperty('--ha');
        steps.forEach(function (li) { ['--ty', '--nb', '--lb'].forEach(function (p) { li.style.removeProperty(p); }); });
        return;
      }
      /* the same sizes the old flex rows had: each row is its padding + 1px rule (p) plus a share of the rest,
         one share for a resting row and 2.3 for the active one */
      var cs = getComputedStyle(steps[0]), p = parseFloat(cs.paddingTop) + parseFloat(cs.paddingBottom) + 1;
      var g = (list.clientHeight - steps.length * p) / (steps.length - 1 + 2.3), hI = p + g, hA = p + 2.3 * g, on = Math.max(0, last);
      list.style.setProperty('--ha', hA.toFixed(2) + 'px');
      steps.forEach(function (li, k) {
        var st = li.querySelector('strong'), b = li.querySelector('b');
        var tc = st.offsetTop + st.offsetHeight / 2, bc = b.offsetTop + b.offsetHeight / 2;
        var top = k * hI + (k > on ? hA - hI : 0), half = (hI - 1) / 2;
        var ty = k === on ? top : top + half - tc;
        li.style.setProperty('--ty', ty.toFixed(2) + 'px');
        li.style.setProperty('--nb', (k === on ? 0 : tc - bc).toFixed(2) + 'px');
        li.style.setProperty('--lb', (k === on ? hA - 1 : tc + half).toFixed(2) + 'px');
      });
    }
    function queuePlace() { if (!placeQ) placeQ = requestAnimationFrame(placeSteps); }
    window.addEventListener('resize', queuePlace);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(queuePlace);
    function setChapter(i) {
      if (i === last) return; last = i;
      steps.forEach(function (li, k) { li.classList.toggle('is-on', k === i); li.classList.toggle('is-done', k < i); });
      placeSteps();
      var CHES = ['Cortar', 'Cinta', 'Masilla', 'Textura', 'Pintura', 'Listo'];
      chap.innerHTML = '<span>' + (i < 9 ? '0' : '') + (i + 1) + '</span> ' + (window.CWI18N && window.CWI18N.lang === 'es' ? CHES[i] : CH[i]);
      var sp = steps[i] && steps[i].querySelector('span'), st = sp && sp.querySelector('strong');
      if (sp) say.textContent = sp.textContent.slice(st ? st.textContent.length : 0).trim();
      gsap.fromTo(chap, { autoAlpha: 0, y: 8 }, { autoAlpha: 1, y: 0, duration: 0.25, ease: 'power2.out', overwrite: true });
    }
    gsap.set(figs, { autoAlpha: 0 });
    gsap.set(figs[0], { autoAlpha: 1 });
    /* six chapters, one unit each. r9: something moves on every wheel tick (a slow continuous push-in under
       overlapping crossfades), and the scene ends on the painted wall with no full-screen takeover, so the
       reviews follow straight after the pin. */
    var tl = gsap.timeline({ defaults: { ease: 'none' } });
    /* r11: the push-in scales the photos inside the clipped frame, never the frame, so it can't grow over the heading or credit */
    tl.fromTo(figs, { scale: 1 }, { scale: 1.08, duration: 5 }, 0)                        /* continuous push-in */
      .fromTo(figs[1], { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.85 }, 0.08)           /* Cut */
      .fromTo(figs[2], { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.45 }, 1.05)           /* Tape: backers */
      .fromTo(figs[3], { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.45 }, 1.5)            /*       new piece, taped */
      .fromTo(figs[4], { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.9 }, 2.05)            /* Mud */
      .fromTo(figs[4].querySelector('img'), { scale: 1 }, { scale: 1.1, duration: 2 }, 3)   /* Texture: a closer look */
      .fromTo(figs[5], { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.9 }, 4.05)            /* Paint */
      .to([].slice.call(steps, 0, steps.length - 1), { autoAlpha: 0.25, duration: 0.6 }, 5.05) /* Gone: earlier steps dim, the active one stays lit (Fresh Eyes site-03) */
      .to(figs, { scale: 1.14, duration: 0.95 }, 5.05);
    var mm = gsap.matchMedia();
    /* the scroll length lives in CSS now (.cine-track: 160% of the screen at 700px and up, 130% below); the trigger
       only scrubs the timeline across the track, with the same scrub feel as before */
    mm.add({ wide: '(min-width: 700px)', narrow: '(max-width: 699px)' }, function () {
      ScrollTrigger.create({
        trigger: track,
        start: 'top top',
        end: 'bottom bottom',
        scrub: 0.3,
        animation: tl,
        invalidateOnRefresh: true,
        onUpdate: function (self) {
          setChapter(Math.min(CH.length - 1, Math.floor(self.progress * tl.duration())));
          lineFill.style.transform = 'scaleX(' + self.progress.toFixed(4) + ')';
          syncBg();
        }
      });
    });
    setChapter(0); syncBg();
  }

  /* ---------- magnetic pull: the one primary CTA, fine pointers only, max 6px, eased return ---------- */
  var cta = document.querySelector('.hero .btn');
  if (cta && fine && !reduce && hasGsap) {
    var qx = gsap.quickTo(cta, 'x', { duration: 0.3, ease: 'power3.out' });
    var qy = gsap.quickTo(cta, 'y', { duration: 0.3, ease: 'power3.out' });
    var zone = cta.parentElement;
    zone.addEventListener('pointermove', function (e) {
      var r = cta.getBoundingClientRect();
      var dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2);
      var reach = Math.max(r.width, r.height);
      if (Math.abs(dx) > reach || Math.abs(dy) > reach) { qx(0); qy(0); return; }
      qx(Math.max(-6, Math.min(6, dx * 0.12)));
      qy(Math.max(-6, Math.min(6, dy * 0.2)));
    });
    zone.addEventListener('pointerleave', function () { qx(0); qy(0); });
  }

  /* ---------- cursor spotlight on navy card sets: light the card edges near the pointer ---------- */
  if (fine && !reduce) {
    document.querySelectorAll('[data-spot]').forEach(function (set) {
      var cards = set.children, raf = 0, ev = null;
      function paint() {
        raf = 0;
        for (var i = 0; i < cards.length; i++) {
          var r = cards[i].getBoundingClientRect();
          cards[i].style.setProperty('--mx', (ev.clientX - r.left).toFixed(0) + 'px');
          cards[i].style.setProperty('--my', (ev.clientY - r.top).toFixed(0) + 'px');
        }
      }
      set.addEventListener('pointermove', function (e) { ev = e; if (!raf) raf = requestAnimationFrame(paint); });
      set.addEventListener('pointerenter', function () { set.classList.add('is-lit'); });
      set.addEventListener('pointerleave', function () { set.classList.remove('is-lit'); });
    });
  }

  /* ---------- header tightens after the first screen (transform only: no layout shift) ---------- */
  var toTop = document.querySelector('.to-top');
  var ticking = false;
  function onScroll() {
    ticking = false;
    var y = window.scrollY, vh = window.innerHeight;
    if (header) header.classList.toggle('is-tight', y > 160);
    if (toTop) toTop.classList.toggle('is-on', y > vh * 2);
  }
  window.addEventListener('scroll', function () { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
  onScroll();
  /* r16: the Top button fades out while the footer is on screen, so it never sits over footer text */
  var foot = document.querySelector('.site-footer');
  if (toTop && foot && 'IntersectionObserver' in window) new IntersectionObserver(function (es) { toTop.classList.toggle('at-foot', es[0].isIntersecting); }).observe(foot);
})();

/* ---------- r11: review carousel (About). A native scroll-snap row: swipe on touch, drag with the mouse, arrow keys
   when focused. No arrow or pause buttons (Derick's rule for every site). Auto-advance every 6s pauses on hover,
   drag, focus, off screen and in a background tab, and ends after one pass; under reduced motion there is no auto-advance and no smooth
   scrolling. ---------- */
(function () {
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  document.querySelectorAll('[data-carousel]').forEach(function (root) {
    var track = root.querySelector('.rv-track'), list = track.querySelector('ul'), pos = root.querySelector('.rv-pos');
    var cards = list.children, timer = 0, hover = false, focus = false, seen = false, drag = null;
    function step() { var c = cards[0], g = parseFloat(getComputedStyle(list).columnGap) || 0; return c ? c.getBoundingClientRect().width + g : track.clientWidth; }
    function atEnd() { return track.scrollLeft + track.clientWidth >= track.scrollWidth - 4; }
    function go(dir) {
      var to = dir > 0 && atEnd() ? 0 : dir < 0 && track.scrollLeft < 4 ? track.scrollWidth : track.scrollLeft + dir * step();
      track.scrollTo({ left: to, behavior: reduce ? 'auto' : 'smooth' });
    }
    function sync() { if (pos) pos.textContent = Math.min(cards.length, Math.round(track.scrollLeft / step()) + 1); }
    track.addEventListener('scroll', function () { window.requestAnimationFrame(sync); }, { passive: true });
    track.addEventListener('keydown', function (e) { if (e.key === 'ArrowRight') { e.preventDefault(); go(1); } if (e.key === 'ArrowLeft') { e.preventDefault(); go(-1); } });
    /* mouse drag-to-scroll (touch and pens keep the native swipe) */
    track.addEventListener('pointerdown', function (e) {
      if (e.pointerType !== 'mouse' || e.button !== 0) return;
      drag = { x: e.clientX, left: track.scrollLeft, moved: false, id: e.pointerId };
    });
    track.addEventListener('pointermove', function (e) {
      if (!drag || e.pointerId !== drag.id) return;
      var dx = e.clientX - drag.x;
      if (!drag.moved && Math.abs(dx) > 4) { drag.moved = true; track.setPointerCapture(drag.id); root.classList.add('is-dragging'); }
      if (drag.moved) { e.preventDefault(); track.scrollLeft = drag.left - dx; }
    });
    function endDrag(e) {
      if (!drag || (e && e.pointerId !== drag.id)) return;
      var moved = drag.moved, from = drag.left; drag = null;
      if (!moved) return;
      root.classList.remove('is-dragging');
      var s = step(), i = Math.round(track.scrollLeft / s);
      if (Math.abs(track.scrollLeft - from) > s * 0.15) i = track.scrollLeft > from ? Math.ceil(track.scrollLeft / s - 0.15) : Math.floor(track.scrollLeft / s + 0.15);
      track.scrollTo({ left: i * s, behavior: reduce ? 'auto' : 'smooth' });
      justDragged = true; setTimeout(function () { justDragged = false; }, 0);
    }
    var justDragged = false;
    track.addEventListener('click', function (ev) { if (justDragged) { ev.preventDefault(); ev.stopPropagation(); } }, true);
    track.addEventListener('pointerup', endDrag);
    track.addEventListener('pointercancel', endDrag);
    track.addEventListener('dragstart', function (e) { e.preventDefault(); });
    if (reduce) return;
    /* r15: the row advances on its own for one pass only. It stops for good at the last card, or as soon as the
       reader drags, swipes or uses the arrow keys; it never loops back to the start by itself. */
    var auto = true;
    function stopAuto() { auto = false; clearTimeout(timer); timer = 0; }
    track.addEventListener('pointerdown', stopAuto); track.addEventListener('touchstart', stopAuto, { passive: true }); track.addEventListener('keydown', stopAuto);
    function tick() { timer = 0; if (!auto) return; if (atEnd()) { stopAuto(); return; } if (!hover && !focus && !drag && seen && !document.hidden) go(1); arm(); }
    function arm() { if (auto && !timer) timer = setTimeout(tick, 6000); }
    root.addEventListener('pointerenter', function () { hover = true; });
    root.addEventListener('pointerleave', function () { hover = false; });
    root.addEventListener('focusin', function () { focus = true; });
    root.addEventListener('focusout', function () { focus = root.contains(document.activeElement); });
    if ('IntersectionObserver' in window) new IntersectionObserver(function (es) { seen = es[0].isIntersecting; }, { threshold: .4 }).observe(root);
    else seen = true;
    arm();
  });
})();
