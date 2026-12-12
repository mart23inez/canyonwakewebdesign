/* Tierra Verde: upgrade 2026-12-12. Lazy section backgrounds, the build drawings, small extras. */
(function () {
  'use strict';
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  /* background photos: add .bg-in when the section is within about one screen */
  var lazyBg = $$('.plants, .close');
  if ('IntersectionObserver' in window) {
    var bio = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('bg-in'); bio.unobserve(e.target); } });
    }, { rootMargin: '900px 0px' });
    lazyBg.forEach(function (el) { bio.observe(el); });
  } else lazyBg.forEach(function (el) { el.classList.add('bg-in'); });
})();

/* Phone menu (addendum 2): Menu button opens the nav panel with the EN/ES switch inside.
   Closes on a link tap, Escape, a tap outside, or when the screen grows past the phone layout.
   Opening and closing play the same clip-path move, one forwards and one back. */
(function () {
  'use strict';
  var header = document.querySelector('.site-header'), btn = document.querySelector('.menu-btn'), nav = document.getElementById('site-nav');
  if (!header || !btn || !nav) return;
  var phone = window.matchMedia('(max-width: 900px)');
  var scrim = document.createElement('div'); scrim.className = 'menu-scrim'; scrim.setAttribute('aria-hidden', 'true');
  header.parentNode.insertBefore(scrim, header.nextSibling);
  var label = btn.querySelector('.mb-t');
  function isOpen() { return header.classList.contains('menu-open'); }
  function setLabel() { if (label) label.textContent = window.TVLang && TVLang.get() === 'es' ? (isOpen() ? 'Cerrar' : 'Menú') : (isOpen() ? 'Close' : 'Menu'); }
  function open() {
    header.classList.add('menu-open'); scrim.classList.add('is-on'); btn.setAttribute('aria-expanded', 'true'); setLabel();
    document.addEventListener('keydown', onKey); document.addEventListener('pointerdown', onOutside, true);
  }
  function close(focusBtn) {
    if (!isOpen()) return;
    header.classList.remove('menu-open'); scrim.classList.remove('is-on'); btn.setAttribute('aria-expanded', 'false'); setLabel();
    document.removeEventListener('keydown', onKey); document.removeEventListener('pointerdown', onOutside, true);
    if (focusBtn) btn.focus();
  }
  function onKey(e) { if (e.key === 'Escape') close(true); }
  function onOutside(e) { if (!header.contains(e.target)) close(false); }
  btn.addEventListener('click', function () { if (isOpen()) close(false); else open(); });
  // a link tap closes the menu first (capture), so the page glides with the header at its closed height
  nav.addEventListener('click', function (e) { if (e.target.closest('a')) close(false); }, true);
  var onBp = function () { if (!phone.matches) close(false); };
  if (phone.addEventListener) phone.addEventListener('change', onBp); else phone.addListener(onBp);
  document.addEventListener('tvlang', setLabel);
  setLabel();
})();
