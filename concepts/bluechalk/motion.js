/* Bluechalk motion layer (video-skills round). Rules: DESIGN.md > Motion.
   - Lenis smooth scroll (wheel only; touch stays native), driven by the GSAP ticker so ScrollTrigger stays in sync.
   - One cinematic moment: "From hole to gone" (#disappear), pinned for ~1.4 screens and scrubbed by scroll.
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
    cine.classList.add('cine-live');
    /* chapter label (bottom left), progress line (bottom edge), */
    var chap = document.createElement('p'); chap.className = 'cine-chap'; chap.setAttribute('aria-hidden', 'true');
    var line = document.createElement('div'); line.className = 'cine-line'; line.setAttribute('aria-hidden', 'true'); line.innerHTML = '<span></span>';
    cine.appendChild(chap); cine.appendChild(line);
    var lineFill = line.firstChild, last = -1;
    function setChapter(i) {
      if (i === last) return; last = i;
      steps.forEach(function (li, k) { li.classList.toggle('is-on', k === i); li.classList.toggle('is-done', k < i); });
      chap.innerHTML = '<span>' + (i < 9 ? '0' : '') + (i + 1) + '</span> ' + CH[i];
      gsap.fromTo(chap, { autoAlpha: 0, y: 8 }, { autoAlpha: 1, y: 0, duration: 0.25, ease: 'power2.out', overwrite: true });
    }
    gsap.set(figs, { autoAlpha: 0 });
    gsap.set(figs[0], { autoAlpha: 1 });
    /* six chapters, one unit each. r9: something moves on every wheel tick (a slow continuous push-in under
       overlapping crossfades), and the scene ends on the painted wall with no full-screen takeover, so the
       reviews follow straight after the pin. */
    var tl = gsap.timeline({ defaults: { ease: 'none' } });
    tl.fromTo(frame, { scale: 1 }, { scale: 1.08, duration: 5 }, 0)                       /* continuous push-in */
      .fromTo(figs[1], { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.85 }, 0.08)           /* Cut */
      .fromTo(figs[2], { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.45 }, 1.05)           /* Tape: backers */
      .fromTo(figs[3], { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.45 }, 1.5)            /*       new piece, taped */
      .fromTo(figs[4], { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.9 }, 2.05)            /* Mud */
      .fromTo(figs[4].querySelector('img'), { scale: 1 }, { scale: 1.1, duration: 2 }, 3)   /* Texture: a closer look */
      .fromTo(figs[5], { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.9 }, 4.05)            /* Paint */
      .to(cine.querySelectorAll('.cine-tx, .cine-cap'), { autoAlpha: 0.25, duration: 0.6 }, 5.05) /* Gone */
      .to(frame, { scale: 1.16, duration: 0.95 }, 5.05);
    var mm = gsap.matchMedia();
    mm.add({ wide: '(min-width: 700px)', narrow: '(max-width: 699px)' }, function (ctx) {
      ScrollTrigger.create({
        trigger: cine,
        start: 'top top',
        end: ctx.conditions.wide ? '+=160%' : '+=130%',
        pin: true,
        scrub: 0.3,
        animation: tl,
        invalidateOnRefresh: true,
        onUpdate: function (self) {
          setChapter(Math.min(CH.length - 1, Math.floor(self.progress * tl.duration())));
          lineFill.style.transform = 'scaleX(' + self.progress.toFixed(4) + ')';
        }
      });
    });
    setChapter(0);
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
})();

/* ---------- r9: review carousel (About). A native scroll-snap row; buttons step one card; auto-advance every
   6s that pauses on hover, on focus, off screen, in a background tab, or with the Pause button. Under
   reduced motion there is no auto-advance and no smooth scrolling: it is a plain sideways scroll row. ---------- */
(function () {
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  document.querySelectorAll('[data-carousel]').forEach(function (root) {
    var track = root.querySelector('.rv-track'), list = track.querySelector('ul');
    var prev = root.querySelector('.rv-prev'), next = root.querySelector('.rv-next');
    var play = root.querySelector('.rv-play'), pos = root.querySelector('.rv-pos');
    var cards = list.children, timer = 0, hover = false, focus = false, seen = false, paused = false;
    function step() { var c = cards[0], g = parseFloat(getComputedStyle(list).columnGap) || 0; return c ? c.getBoundingClientRect().width + g : track.clientWidth; }
    function atEnd() { return track.scrollLeft + track.clientWidth >= track.scrollWidth - 4; }
    function go(dir) {
      var to = dir > 0 && atEnd() ? 0 : dir < 0 && track.scrollLeft < 4 ? track.scrollWidth : track.scrollLeft + dir * step();
      track.scrollTo({ left: to, behavior: reduce ? 'auto' : 'smooth' });
    }
    function sync() { if (pos) pos.textContent = Math.min(cards.length, Math.round(track.scrollLeft / step()) + 1); }
    track.addEventListener('scroll', function () { window.requestAnimationFrame(sync); }, { passive: true });
    prev.addEventListener('click', function () { go(-1); });
    next.addEventListener('click', function () { go(1); });
    track.addEventListener('keydown', function (e) { if (e.key === 'ArrowRight') { e.preventDefault(); go(1); } if (e.key === 'ArrowLeft') { e.preventDefault(); go(-1); } });
    if (reduce) return;
    function tick() { timer = 0; if (!hover && !focus && seen && !paused && !document.hidden) go(1); arm(); }
    function arm() { if (!timer) timer = setTimeout(tick, 6000); }
    root.addEventListener('pointerenter', function () { hover = true; });
    root.addEventListener('pointerleave', function () { hover = false; });
    root.addEventListener('focusin', function () { focus = true; });
    root.addEventListener('focusout', function () { focus = root.contains(document.activeElement); });
    if (play) {
      play.hidden = false;
      play.addEventListener('click', function () { paused = !paused; play.setAttribute('aria-pressed', paused ? 'true' : 'false'); play.textContent = paused ? 'Play' : 'Pause'; });
    }
    if ('IntersectionObserver' in window) new IntersectionObserver(function (es) { seen = es[0].isIntersecting; }, { threshold: .4 }).observe(root);
    else seen = true;
    arm();
  });
})();
