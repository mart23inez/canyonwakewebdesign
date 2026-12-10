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
    /* chapter label (bottom left), progress line (bottom edge), and the cover the wall becomes */
    var chap = document.createElement('p'); chap.className = 'cine-chap'; chap.setAttribute('aria-hidden', 'true');
    var line = document.createElement('div'); line.className = 'cine-line'; line.setAttribute('aria-hidden', 'true'); line.innerHTML = '<span></span>';
    var cover = document.createElement('div'); cover.className = 'cine-cover'; cover.setAttribute('aria-hidden', 'true');
    cine.appendChild(chap); cine.appendChild(line); cine.appendChild(cover);
    var lineFill = line.firstChild, last = -1;
    function setChapter(i) {
      if (i === last) return; last = i;
      steps.forEach(function (li, k) { li.classList.toggle('is-on', k === i); li.classList.toggle('is-done', k < i); });
      chap.innerHTML = '<span>' + (i < 9 ? '0' : '') + (i + 1) + '</span> ' + CH[i];
      gsap.fromTo(chap, { autoAlpha: 0, y: 8 }, { autoAlpha: 1, y: 0, duration: 0.25, ease: 'power2.out', overwrite: true });
    }
    /* how far the frame must grow to fill the pinned scene (it is off-centre on desktop) */
    function coverScale() {
      var sr = cine.getBoundingClientRect(), fr = frame.getBoundingClientRect();
      var cx = fr.left + fr.width / 2 - sr.left, cy = fr.top + fr.height / 2 - sr.top, vh = window.innerHeight;
      return 1.04 * Math.max(2 * Math.max(cx, sr.width - cx) / fr.width, 2 * Math.max(cy, vh - cy) / fr.height);
    }
    gsap.set(figs, { autoAlpha: 0 });
    gsap.set(figs[0], { autoAlpha: 1 });
    /* six chapters, one unit each: Cut, Tape, Mud, Texture, Paint, Gone */
    var tl = gsap.timeline({ defaults: { ease: 'none' } });
    tl.fromTo(figs[1], { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.45 }, 0.4)            /* Cut: damage -> squared off */
      .fromTo(figs[2], { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.4 }, 1.0)             /* Tape: backers in */
      .fromTo(figs[3], { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.4 }, 1.5)             /*       new piece, taped */
      .fromTo(figs[4], { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.5 }, 2.2)             /* Mud */
      .fromTo([figs[4], figs[5]], { scale: 1 }, { scale: 1.08, duration: 0.9 }, 3.0)       /* Texture: a closer look */
      .fromTo(figs[5], { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.7 }, 4.1)             /* Paint */
      .to(cine.querySelectorAll('.cine-tx, .cine-cap'), { autoAlpha: 0, duration: 0.3 }, 5.0) /* Gone: push into the wall */
      .fromTo(frame, { scale: 1 }, { scale: coverScale, duration: 0.75, ease: 'power1.in' }, 5.05)
      .fromTo(cover, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.3 }, 5.65)
      .to({}, { duration: 0.05 }, 5.95);
    var mm = gsap.matchMedia();
    mm.add({ wide: '(min-width: 700px)', narrow: '(max-width: 699px)' }, function (ctx) {
      ScrollTrigger.create({
        trigger: cine,
        start: 'top top',
        end: ctx.conditions.wide ? '+=150%' : '+=130%',
        pin: true,
        scrub: 0.5,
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
