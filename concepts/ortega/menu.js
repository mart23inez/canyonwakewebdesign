// Ortega Street: phone menu (960px and under, 2026-12-12, Derick: EN/ES lives inside the opened phone menu).
// The button opens the nav as a panel under the header; it closes with its opening motion reversed,
// on the button, Esc, a link, or a tap outside. Desktop never sees the button.
(function () {
  var btn = document.querySelector('.os-menu-btn'), nav = document.getElementById('os-menu');
  if (!btn || !nav) return;
  var mq = window.matchMedia('(max-width: 960px)'), reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  var label = btn.querySelector('.os-menu-t'), timer = null;
  function isOpen() { return btn.getAttribute('aria-expanded') === 'true'; }
  function open() {
    clearTimeout(timer); nav.classList.remove('is-closing');
    nav.classList.add('is-open'); btn.setAttribute('aria-expanded', 'true');
    if (label) label.textContent = 'Close menu';
    document.documentElement.classList.add('menu-open');
  }
  function close(focusBtn) {
    if (!isOpen()) return;
    btn.setAttribute('aria-expanded', 'false');
    if (label) label.textContent = 'Menu';
    document.documentElement.classList.remove('menu-open');
    if (reduce.matches) nav.classList.remove('is-open');
    else { nav.classList.add('is-closing'); timer = setTimeout(function () { nav.classList.remove('is-open', 'is-closing'); }, 180); }
    if (focusBtn) btn.focus();
  }
  btn.addEventListener('click', function () { if (isOpen()) close(); else open(); });
  nav.addEventListener('click', function (e) { if (e.target.closest('a')) close(); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && isOpen()) close(true); });
  document.addEventListener('click', function (e) { if (isOpen() && !nav.contains(e.target) && !btn.contains(e.target)) close(); });
  mq.addEventListener('change', function () { if (!mq.matches) { close(); nav.classList.remove('is-open', 'is-closing'); } });
})();
