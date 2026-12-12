/* Juniper House, upgrade pass 2026-12-12.
   Reviews glide: the sample-review row runs as a seamless, endless glide (Derick's rule, 2026-12-12:
   review rows glide with no arrows, pager or pause button). It pauses while a pointer is over it,
   while anything inside has keyboard focus, and while a finger is on it (plus 2.5 s after).
   Under reduced motion nothing is cloned and the row stays the still grid it was before. */
(function () {
  var list = document.querySelector('.rev-list');
  if (!list) return;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  if (reduce.matches) return;
  var items = [].slice.call(list.children);
  var track = document.createElement('div');
  track.className = 'rev-glide';
  list.parentNode.insertBefore(track, list);
  track.appendChild(list);
  // one copy of the cards after the originals: hidden from screen readers and from Tab
  items.forEach(function (li) {
    var c = li.cloneNode(true);
    c.setAttribute('aria-hidden', 'true');
    c.setAttribute('inert', '');
    c.classList.add('is-clone');
    list.appendChild(c);
  });
  list.classList.add('is-gliding');
  // speed: about 34 px a second whatever the card width
  function tune() {
    var w = list.scrollWidth / 2;
    list.style.setProperty('--glide-dur', Math.max(30, Math.round(w / 34)) + 's');
  }
  tune();
  window.addEventListener('resize', tune);
  var t = 0;
  track.addEventListener('touchstart', function () { clearTimeout(t); track.classList.add('is-held'); }, { passive: true });
  track.addEventListener('touchend', function () { clearTimeout(t); t = setTimeout(function () { track.classList.remove('is-held'); }, 2500); }, { passive: true });
  reduce.addEventListener && reduce.addEventListener('change', function (e) { if (e.matches) list.classList.remove('is-gliding'); });
})();
