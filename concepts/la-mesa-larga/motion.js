/* La Mesa Larga: scroll motion (video-skills round, 2026-12-10).
   Lenis smooth scroll + GSAP ScrollTrigger, all local files in vendor/. Rules (outputs/DESIGN.md, Motion):
   transform/opacity/clip-path only, ease-out, interruptible, scrubbed scroll tied to the wheel,
   and nothing at all under prefers-reduced-motion. */
(function () {
  'use strict';
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  var fine = window.matchMedia('(hover: hover) and (pointer: fine)');
  var hasGsap = window.gsap && window.ScrollTrigger;
  var lenis = null;

  /* ---------- 1. smooth scroll: wheel and trackpad only (touch keeps native scrolling) ---------- */
  /* round 7 (item 21): Menu and Order scroll natively. Smoothing trails the wheel on purpose (lerp), and on these two
     long, picture-heavy pages that trailing read as lag; they have no pinned scene that needs it. Home keeps it. */
  /* round 9 (items 1, 2): every page scrolls natively now. Measured on Home and Visit, the smoothing added 108-156 ms
     (median) between a wheel tick and the page moving; that delay is the lag Derick felt. The pinned table scene still scrubs. */
  var nativeScroll = true;
  if (window.Lenis && hasGsap && !reduce.matches && !nativeScroll) {
    gsap.registerPlugin(ScrollTrigger);
    var hdr = document.querySelector('.site-header');
    lenis = new Lenis({
      lerp: 0.12,
      anchors: { offset: -((hdr ? hdr.offsetHeight : 90) + 16) },
      prevent: function (node) { return node.closest && node.closest('.cat-nav, .gal-view, .gal-track, .dishes-grid, .mnav, dialog, [data-lenis-prevent]'); }
    });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add(function (t) { lenis.raf(t * 1000); });
    gsap.ticker.lagSmoothing(0);
    window.mesaLenis = lenis;
  } else if (hasGsap) {
    gsap.registerPlugin(ScrollTrigger);
  }

  /* ---------- 2. the long table gets set (Home, desktop and tablet) ---------- */
  var section = document.querySelector('.teaser');
  var scene = section && section.querySelector('.table-scene[data-preview]');
  if (hasGsap && scene && !reduce.matches) {
    var mm = gsap.matchMedia();
    mm.add('(min-width: 900px) and (min-height: 640px)', function () {
      var cloth = scene.querySelector('.cloth');
      var settings = gsap.utils.toArray(scene.querySelectorAll('.place-row .setting'));
      var dishes = gsap.utils.toArray(scene.querySelectorAll('.runner-items > *'));
      var decos = gsap.utils.toArray(scene.querySelectorAll('.deco'));
      var copy = section.querySelector('.teaser-grid > div:first-child');
      var sign = copy && copy.querySelector('.sign');
      var rest = copy ? gsap.utils.toArray(copy.children).filter(function (n) { return n !== sign && !n.classList.contains('cine-hud'); }) : [];
      /* plates land in seat order, alternating sides of the table, like someone walking round it */
      var top = settings.filter(function (s) { return s.closest('.place-row--top'); });
      var bot = settings.filter(function (s) { return s.closest('.place-row--bot'); });
      var order = [];
      for (var i = 0; i < Math.max(top.length, bot.length); i++) { if (top[i]) order.push(top[i]); if (bot[i]) order.push(bot[i]); }

      /* round 6, item 9: smoother scrub (0.6s catch-up), and the dishes only move and fade (no scale, so the drawn SVGs are never re-rasterised mid-scroll) */
      scene.classList.add('cine');
      var grid = section.querySelector('.teaser-grid');
      /* the guided tour: a chapter label at the bottom left and a thin progress line along the bottom of the pinned
         scene (decorative, hidden from screen readers; the table itself says the same thing) */
      var hud = document.createElement('div');
      hud.className = 'cine-hud'; hud.setAttribute('aria-hidden', 'true');
      var words = [
        ['La mesa', 'The cloth goes down the whole length of the table.', 'Primero'],
        ['Los platos', 'A place for every chair, one by one.', 'Luego'],
        ['La comida', 'Pans of meat, rice, beans, tortillas and salsas.', 'Después'],
        ['¡Provecho!', 'Twenty people, one long table.', 'Y listo']
      ];
      hud.innerHTML = '<ol class="cine-ch">' + words.map(function (w, i) { return '<li><span class="cine-n">' + w[2] + '</span><span class="cine-w">' + w[0] + '</span><span class="cine-s">' + w[1] + '</span></li>'; }).join('') +
        '</ol><div class="cine-line"><i></i></div>';
      /* the tour is the caption of the left column: it sits under the "Feeding twenty?" sign, in the space the copy
         and slider take once the table is set, so the left wall is never blank */
      grid.classList.add('has-hud'); copy.appendChild(hud);
      var placeHud = function () {
        /* centred in the space the copy and slider will fill, so the column reads as full the whole time */
        var top = sign.offsetTop + sign.offsetHeight, room = copy.offsetHeight - top;
        hud.style.top = (top + Math.max(32, (room - hud.offsetHeight) / 2)) + 'px';
      };
      placeHud(); ScrollTrigger.addEventListener('refreshInit', placeHud);
      var ch = gsap.utils.toArray(hud.querySelectorAll('.cine-ch li'));
      var bar = hud.querySelector('.cine-line i');
      /* labels swap through a clipped line: the old one slides up and out while the new one slides up in below it,
         so at any scroll position only one label (and one numeral, which travels with its label) is on show */
      gsap.set(ch, { yPercent: 110 }); gsap.set(ch[0], { yPercent: 0 });

      var tl = gsap.timeline({
        defaults: { ease: 'power2.out' },
        /* the grid is pinned, not the section, so the wall, its chair rail and its tile course stay in the page flow */
        scrollTrigger: { trigger: grid, start: 'center 56%', end: '+=130%', pin: true, scrub: 0.6, anticipatePin: 1, invalidateOnRefresh: true }
      });
      var chapter = function (i, at) {
        if (i === 0) return;
        tl.fromTo(ch[i - 1], { yPercent: 0 }, { yPercent: -110, duration: 0.16, ease: 'power2.in', immediateRender: false }, at)
          .fromTo(ch[i], { yPercent: 110 }, { yPercent: 0, duration: 0.16, ease: 'power2.out', immediateRender: false }, '>');
      };
      tl.addLabel('mesa', 0);
      chapter(0, 'mesa');
      /* the clip reaches past the cloth top and bottom so the chairs, which stand off the cloth, are drawn out with it */
      tl.fromTo(cloth, { clipPath: 'inset(-140px 100% -140px -60px)' }, { clipPath: 'inset(-140px -60px -140px -60px)', duration: 1, ease: 'power1.inOut' }, 'mesa')
        .addLabel('platos', '>-0.1');
      chapter(1, 'platos');
      tl.fromTo(order, { opacity: 0, y: -12 }, { opacity: 1, y: 0, duration: 0.35, stagger: 0.06, force3D: true }, 'platos')
        .addLabel('comida', '>-0.05');
      chapter(2, 'comida');
      tl.fromTo(dishes, { opacity: 0, y: -16 }, { opacity: 1, y: 0, duration: 0.4, stagger: 0.08, force3D: true }, 'comida')
        .fromTo(decos, { opacity: 0 }, { opacity: 1, duration: 0.3 }, '<0.2')
        .addLabel('provecho'); /* no position = the end of the timeline, after the last dish has landed */
      chapter(3, 'provecho');
      /* "¡Provecho!" holds for a beat, then the tour steps aside before the real copy and controls come back under it */
      /* the sign stays up the whole time; only the copy and the slider arrive, as the caption hands over to them */
      tl.to(hud, { opacity: 0, y: -8, duration: 0.18 }, 'provecho+=0.4')
        .fromTo(rest, { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: 0.35, stagger: 0.06 }, '>-0.06')
        .to({}, { duration: 0.3 });                          /* a beat to look at the set table before the page moves on */
      scene.mesaTimeline = tl; /* handle for screenshots and debugging */
      /* the progress line runs the whole length of the scene, linear, straight from the scroll position */
      tl.fromTo(bar, { scaleX: 0 }, { scaleX: 1, ease: 'none', duration: tl.duration() }, 0);
      /* keyboard users must never land on the slider while it is still hidden: focusing anything in the section
         finishes the scene by moving the page to the end of the pinned stretch */
      var finish = function () {
        var st = tl.scrollTrigger;
        if (st && tl.progress() < 1) { if (lenis) lenis.scrollTo(st.end + 1, { immediate: true }); else window.scrollTo(0, st.end + 1); }
      };
      section.addEventListener('focusin', finish);
      return function () { scene.classList.remove('cine'); grid.classList.remove('has-hud'); hud.remove(); ScrollTrigger.removeEventListener('refreshInit', placeHud); section.removeEventListener('focusin', finish); };
    });
  }

  /* ---------- 3. magnetic pull on the one primary button (Home hero), fine pointers only ---------- */
  var cta = document.querySelector('.hero .btn');
  if (hasGsap && cta && fine.matches && !reduce.matches) {
    var mx = gsap.quickTo(cta, 'x', { duration: 0.25, ease: 'power3.out' });
    var my = gsap.quickTo(cta, 'y', { duration: 0.25, ease: 'power3.out' });
    cta.addEventListener('pointermove', function (e) {
      var r = cta.getBoundingClientRect();
      var dx = (e.clientX - (r.left + r.width / 2)) / (r.width / 2);
      var dy = (e.clientY - (r.top + r.height / 2)) / (r.height / 2);
      mx(gsap.utils.clamp(-1, 1, dx) * 6); my(gsap.utils.clamp(-1, 1, dy) * 4);
    });
    cta.addEventListener('pointerleave', function () { gsap.to(cta, { x: 0, y: 0, duration: 0.35, ease: 'power3.out', overwrite: true }); });
  }

  /* ---------- 4. (round 6, item 19: removed) the 3D lean re-rasterised the photo every frame, so the edges shimmered. Frames now change shadow only. ---------- */
  if (false) {
    document.querySelectorAll('.dishes .dish .fr').forEach(function (fr) {
      gsap.set(fr, { transformPerspective: 900 });
      var rx = gsap.quickTo(fr, 'rotationX', { duration: 0.3, ease: 'power3.out' });
      var ry = gsap.quickTo(fr, 'rotationY', { duration: 0.3, ease: 'power3.out' });
      var host = fr.closest('.dish') || fr;
      host.addEventListener('pointermove', function (e) {
        var r = fr.getBoundingClientRect();
        var px = (e.clientX - r.left) / r.width - 0.5, py = (e.clientY - r.top) / r.height - 0.5;
        ry(gsap.utils.clamp(-2, 2, px * 4)); rx(gsap.utils.clamp(-2, 2, -py * 4));
      });
      host.addEventListener('pointerleave', function () { gsap.to(fr, { rotationX: 0, rotationY: 0, duration: 0.4, ease: 'power3.out', overwrite: true }); });
    });
  }

  /* ---------- 5. back to top: a small Talavera tile that shows after two screens ---------- */
  var up = document.querySelector('.to-top');
  if (up) {
    up.hidden = false;
    var shown = false, atFoot = false;
    var check = function () {
      var y = lenis ? lenis.scroll : window.scrollY;
      var on = y > window.innerHeight * 2 && !atFoot;
      if (on !== shown) { shown = on; up.classList.toggle('is-on', on); up.tabIndex = on ? 0 : -1; up.setAttribute('aria-hidden', on ? 'false' : 'true'); }
    };
    up.tabIndex = -1; up.setAttribute('aria-hidden', 'true');
    if (lenis) lenis.on('scroll', check); else window.addEventListener('scroll', check, { passive: true });
    check();
    /* r15: the tile steps aside once the footer is on screen, so it never sits on the credits line */
    var foot = document.querySelector('.footer');
    if (foot && 'IntersectionObserver' in window) new IntersectionObserver(function (es) { atFoot = es[0].isIntersecting; check(); }, { rootMargin: '0px 0px -40px 0px' }).observe(foot);
    up.addEventListener('click', function () {
      if (lenis) lenis.scrollTo(0, { duration: 0.9 }); else window.scrollTo({ top: 0, behavior: reduce.matches ? 'auto' : 'smooth' });
      var skip = document.querySelector('.skip'); if (skip) skip.focus({ preventScroll: true });
    });
  }

  /* fonts and images change heights after load: re-measure the pinned scene once everything is in */
  if (hasGsap) window.addEventListener('load', function () { ScrollTrigger.refresh(); });
})();
