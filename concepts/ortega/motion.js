// Ortega Street Barbers (concept): motion layer, video-skills round (2026-12-10).
// Uses the local GSAP 3.15.1 + ScrollTrigger and Lenis 1.3 in vendor/. Rules: DESIGN.md "Motion".
// - Lenis smooth scroll (wheel only; touch stays native), wired to ScrollTrigger. Off under reduced motion.
// - (Removed in round 7: the cinematic moment, where the Work section pinned for about 1.4 screens and the reel of cuts
//   slides past with the scroll, Mateo's chair to Nico's, like walking along the four chairs. A barber-pole rail turns with the scroll
//   and names the chair you're passing. The hero's pole rail also turns with the scroll (no endless loop).
//   Phones, short screens and reduced motion keep the normal reel, which is already complete and readable.
// - The compact header slides down after the full header scrolls away (solid, no frosted glass).
// - Back to the top appears after about two screens; on phones it sits above the phone bar.
// - Magnetic pull on the one solid hero button (fine pointers only, 6px at most, eased return).
// - Cursor spotlight on the dark barber cards (fine pointers only): a lamp-warm light on the nearest edges.
// Everything animates transform or opacity, and every tween can be interrupted by the next input.
(function () {
  'use strict';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return [].slice.call((r || document).querySelectorAll(s)); };
  var reduceQ = window.matchMedia('(prefers-reduced-motion: reduce)');
  var fineQ = window.matchMedia('(hover: hover) and (pointer: fine)');
  var hasGsap = typeof window.gsap !== 'undefined' && typeof window.ScrollTrigger !== 'undefined';
  var mini = $('#os-mini'), head = $('.os-bar');

  // break-ui (slow or failed network): a photo that fails hides its broken-image icon; the dark plate behind it stays
  var hideBroken = function (img) { img.classList.add('is-broken'); };
  $$('img').forEach(function (img) { if (img.complete && img.naturalWidth === 0 && img.getAttribute('src')) hideBroken(img); });
  document.addEventListener('error', function (e) { if (e.target && e.target.tagName === 'IMG') hideBroken(e.target); }, true);

  // ---------- Lenis smooth scroll ----------
  var lenis = null;
  if (!reduceQ.matches && typeof window.Lenis === 'function') {
    lenis = new window.Lenis({ lerp: 0.12, wheelMultiplier: 1, autoRaf: !hasGsap });
    document.documentElement.classList.add('has-lenis');
    if (hasGsap) {
      lenis.on('scroll', window.ScrollTrigger.update);
      window.gsap.ticker.add(function (t) { lenis.raf(t * 1000); });
      window.gsap.ticker.lagSmoothing(0);
    }
  }
  // the offset keeps a section's heading clear of the compact bar when it is showing (wide screens)
  function headOffset() { return window.matchMedia('(min-width: 961px)').matches ? -78 : -12; }
  function focusAfter(el) {
    if (!el || typeof el === 'number' || el === document.body) return;
    if (!el.hasAttribute('tabindex')) el.setAttribute('tabindex', '-1');
    el.focus({ preventScroll: true });
  }
  window.OrtegaScroll = {
    to: function (target) {
      var top = target === 0 || target === '#top';
      if (lenis) {
        lenis.scrollTo(top ? 0 : target, { offset: top ? 0 : headOffset(), duration: 1.1, onComplete: function () { if (!top) focusAfter(target); } });
      } else if (top) {
        window.scrollTo({ top: 0, behavior: reduceQ.matches ? 'auto' : 'smooth' });
      } else {
        var y = target.getBoundingClientRect().top + window.scrollY + headOffset();
        window.scrollTo({ top: y, behavior: reduceQ.matches ? 'auto' : 'smooth' });
        focusAfter(target);
      }
    }
  };
  // in-page links (nav, the mini bar, the call placeholders) go through the same path; other handlers win if they already acted
  document.addEventListener('click', function (e) {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey) return;
    var a = e.target.closest && e.target.closest('a[href^="#"]');
    if (!a || a.hasAttribute('data-book') || a.hasAttribute('data-top')) return;
    var id = a.getAttribute('href').slice(1); if (!id) return;
    var el = document.getElementById(id); if (!el) return;
    e.preventDefault();
    history.pushState(null, '', '#' + id);
    window.OrtegaScroll.to(el);
  });

  // the booking pop-up scrolls on its own: the page stays still behind it
  var dlg = $('#book');
  if (dlg && lenis && 'MutationObserver' in window) {
    new MutationObserver(function () { if (dlg.open) lenis.stop(); else lenis.start(); }).observe(dlg, { attributes: true, attributeFilter: ['open'] });
  }

  // ---------- compact header + back to the top ----------
  var toTop = $('#to-top');
  function setMini(show) {
    if (!mini) return;
    mini.classList.toggle('is-on', show);
    mini.inert = !show;
  }
  var pinnedNow = false, headGone = false;
  if (head && 'IntersectionObserver' in window) {
    new IntersectionObserver(function (es) { headGone = !es[0].isIntersecting; setMini(headGone && !pinnedNow); }, { threshold: 0 }).observe(head);
  }
  // r15: the key shows only while the page is being scrolled back up (past two screens), so it never sits on what is being read
  var lastY = window.scrollY, goingUp = false;
  function onScroll() {
    if (!toTop) return;
    var y = window.scrollY;
    if (y < lastY - 6) { goingUp = true; lastY = y; } else if (y > lastY + 6) { goingUp = false; lastY = y; }
    var show = goingUp && y > window.innerHeight * 2;
    if (show === toTop.classList.contains('is-on')) return;
    toTop.classList.toggle('is-on', show);
    toTop.setAttribute('aria-hidden', String(!show));
    toTop.tabIndex = show ? 0 : -1;
  }
  if (lenis) lenis.on('scroll', onScroll); else window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  // ---------- magnetic pull: the one solid hero button ----------
  var mag = $('.hero .btn');
  if (mag && fineQ.matches && !reduceQ.matches) {
    var MAX = 6;
    mag.classList.add('is-magnetic');
    mag.addEventListener('pointermove', function (e) {
      if (e.pointerType !== 'mouse') return;
      var r = mag.getBoundingClientRect();
      var dx = (e.clientX - (r.left + r.width / 2)) / (r.width / 2), dy = (e.clientY - (r.top + r.height / 2)) / (r.height / 2);
      mag.style.translate = (dx * MAX).toFixed(1) + 'px ' + (dy * MAX * 0.6).toFixed(1) + 'px';
    });
    mag.addEventListener('pointerleave', function () { mag.style.translate = '0px 0px'; });
  }

  // ---------- cursor spotlight on the barber cards ----------
  var crew = $('.crew');
  if (crew && fineQ.matches) {
    var cards = $$('.barber', crew), raf = 0, px = 0, py = 0;
    var paintLight = function () {
      raf = 0;
      cards.forEach(function (c) {
        var r = c.getBoundingClientRect();
        c.style.setProperty('--mx', (px - r.left).toFixed(0) + 'px');
        c.style.setProperty('--my', (py - r.top).toFixed(0) + 'px');
      });
    };
    crew.addEventListener('pointermove', function (e) { px = e.clientX; py = e.clientY; crew.classList.add('is-lit'); if (!raf) raf = requestAnimationFrame(paintLight); });
    crew.addEventListener('pointerleave', function () { crew.classList.remove('is-lit'); });
  }

  if (!hasGsap) return;
  var gsap = window.gsap, ST = window.ScrollTrigger;
  gsap.registerPlugin(ST);
  var mm = gsap.matchMedia();

  // ---------- the hero's pole rail turns with the scroll ----------
  mm.add('(prefers-reduced-motion: no-preference)', function () {
    var stripe = $('.rail-stripe'), hero = $('.hero');
    if (!stripe || !hero) return;
    gsap.fromTo(stripe, { y: 0 }, { y: -181, ease: 'none', scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom top', scrub: true } });
  });

  // Round 7 (Derick): the pinned, scroll-driven reel is gone; Work is an auto-advancing slideshow again (script.js).

  // refresh once fonts and images have settled the page height
  window.addEventListener('load', function () { ST.refresh(); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { ST.refresh(); });
})();
