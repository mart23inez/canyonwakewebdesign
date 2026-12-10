// Ortega Street Barbers (concept), round 2: one page that points people to a barber. Vanilla JS, no dependencies.
// - The barbers' work: four tabs (one per barber), arrow-key tablist, synced with "See their work" links.
// - Booking pop-up: a native <dialog> (modal), opened by any [data-book] (value = barber to preselect) or #book.
//   Tab is kept inside, Esc closes, focus goes back to whatever opened it. The form posts to FORM_ENDPOINT
//   in the real site; this concept validates in place and shows a confirmation, sending nothing.
// - FAQ "More questions", the logo back to the top, the shop-floor photo's reveal and gentle parallax.
(function () {
  'use strict';
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return [].slice.call((r || document).querySelectorAll(s)); };
  var glide = function (el, block) { if (el) el.scrollIntoView({ behavior: reduce.matches ? 'auto' : 'smooth', block: block || 'start' }); };

  // ---------- logo goes to the top ----------
  $$('[data-top]').forEach(function (a) {
    a.addEventListener('click', function (e) {
      e.preventDefault(); window.scrollTo({ top: 0, behavior: reduce.matches ? 'auto' : 'smooth' });
      history.replaceState(null, '', location.pathname + location.search);
    });
  });

  // ---------- pull up a chair: reveal, then a slow parallax on the photo ----------
  var bleed = $('.bleed'), bimg = $('.bleed-img');
  if (bleed) {
    if ('IntersectionObserver' in window) {
      var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { bleed.classList.add('is-in'); io.disconnect(); } }); }, { threshold: 0.25 });
      io.observe(bleed);
    } else bleed.classList.add('is-in');
    if (!reduce.matches && bimg) {
      var ticking = false;
      var move = function () {
        ticking = false;
        var r = bleed.getBoundingClientRect(), vh = window.innerHeight;
        if (r.bottom < 0 || r.top > vh) return;
        var p = (r.top + r.height / 2 - vh / 2) / (vh + r.height); // -0.5 .. 0.5
        bimg.style.transform = 'translate3d(0,' + (p * -60).toFixed(1) + 'px,0) scale(1.04)';
      };
      window.addEventListener('scroll', function () { if (!ticking) { ticking = true; requestAnimationFrame(move); } }, { passive: true });
      move();
    }
  }

  // ---------- the barbers' work: tabs ----------
  var tabs = $$('.work-tabs [role="tab"]'), workBook = $('#work-book');
  var NAMES = { mateo: 'Mateo', jordan: 'Jordan', alex: 'Alex', nico: 'Nico' };
  function selectTab(tab, focus) {
    tabs.forEach(function (t) {
      var on = t === tab;
      t.setAttribute('aria-selected', String(on)); t.tabIndex = on ? 0 : -1;
      $('#' + t.getAttribute('aria-controls')).hidden = !on;
    });
    var key = tab.id.replace('wt-', '');
    if (workBook) { workBook.dataset.book = key; workBook.textContent = 'Book with ' + NAMES[key]; }
    if (focus) tab.focus();
  }
  tabs.forEach(function (t, i) {
    t.addEventListener('click', function () { selectTab(t); });
    t.addEventListener('keydown', function (e) {
      var n = null;
      if (e.key === 'ArrowRight') n = tabs[(i + 1) % tabs.length];
      else if (e.key === 'ArrowLeft') n = tabs[(i - 1 + tabs.length) % tabs.length];
      else if (e.key === 'Home') n = tabs[0];
      else if (e.key === 'End') n = tabs[tabs.length - 1];
      if (n) { e.preventDefault(); selectTab(n, true); }
    });
  });
  $$('[data-work]').forEach(function (a) {
    a.addEventListener('click', function (e) {
      var t = $('#wt-' + a.dataset.work); if (!t) return;
      e.preventDefault(); selectTab(t); glide($('#work')); t.focus({ preventScroll: true });
    });
  });

  // ---------- FAQ: most asked first, then "More questions (n)" ----------
  var more = $('#faq-more');
  if (more) {
    var extra = $$('.t-more');
    more.hidden = false;
    more.addEventListener('click', function () {
      extra.forEach(function (d, i) { d.classList.add('is-shown', 'is-new'); d.style.animationDelay = (i * 40) + 'ms'; });
      more.setAttribute('aria-expanded', 'true'); more.hidden = true;
      var s = $('summary', extra[0]); if (s) s.focus({ preventScroll: true });
    });
  }

  // ======================================================= BOOKING POP-UP =======================================================
  var dlg = $('#book'), form = $('#book-form');
  if (!dlg || !form || typeof dlg.showModal !== 'function') return;
  var done = $('#bk-done'), sum = $('#bk-sum'), opener = null;

  // the next 14 days (dates only: the shop's real days and hours replace these at launch)
  var days = $('#days'), DN = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'], MN = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  for (var i = 0; i < 14; i++) {
    var dt = new Date(); dt.setDate(dt.getDate() + i);
    var label = (i === 0 ? 'Today' : i === 1 ? 'Tomorrow' : DN[dt.getDay()]) + ' ' + MN[dt.getMonth()] + ' ' + dt.getDate();
    var lab = document.createElement('label');
    lab.innerHTML = '<input type="radio" name="day"><span><small></small><b></b><small></small></span>';
    var inp = $('input', lab);
    inp.value = dt.getFullYear() + '-' + String(dt.getMonth() + 1).padStart(2, '0') + '-' + String(dt.getDate()).padStart(2, '0');
    inp.dataset.label = label; inp.setAttribute('aria-label', label);
    var sm = $$('small', lab); sm[0].textContent = i === 0 ? 'Today' : DN[dt.getDay()]; sm[1].textContent = MN[dt.getMonth()];
    $('b', lab).textContent = dt.getDate();
    days.appendChild(lab);
  }

  var val = function (n) { var r = form.querySelector('input[name="' + n + '"]:checked'); return r ? r : null; };
  function update() {
    var b = val('barber'), s = val('service'), d = val('day'), t = val('time'), bits = [];
    if (b) bits.push(b.value); if (s) bits.push(s.value);
    if (d) bits.push(d.dataset.label + (t ? ', ' + t.value.toLowerCase() : ''));
    sum.textContent = bits.length ? bits.join(' · ') : 'Nothing picked yet';
    $('#st-barber').classList.toggle('is-done', !!b);
    $('#st-service').classList.toggle('is-done', !!s);
    $('#st-when').classList.toggle('is-done', !!d);
  }
  form.addEventListener('change', function (e) {
    update();
    if (e.target.name === 'barber') $('#barber-err').hidden = true;
    if (e.target.name === 'service') $('#service-err').hidden = true;
    if (e.target.name === 'day') $('#when-err').hidden = true;
  });
  form.addEventListener('input', function (e) {
    var f = e.target.closest('.field'); if (!f) return;
    if (e.target.value.trim()) { f.classList.remove('is-bad'); e.target.removeAttribute('aria-invalid'); }
    if (e.target.id === 'f-email' || e.target.id === 'f-phone') ['#f-email', '#f-phone'].forEach(function (s) { var x = $(s); if (e.target.value.trim()) { x.closest('.field').classList.remove('is-bad'); x.removeAttribute('aria-invalid'); } });
  });

  function open(barber, from) {
    opener = from || document.activeElement;
    if (barber) { var r = form.querySelector('input[name="barber"][data-key="' + barber + '"]'); if (r) r.checked = true; }
    form.hidden = false; done.hidden = true; update();
    document.documentElement.classList.add('is-locked');
    dlg.showModal();
    var first = barber ? $('input[name="service"]:checked', form) || $('input[name="service"]', form) : $('input[name="barber"]:checked', form) || $('input[name="barber"]', form);
    if (first) first.focus({ preventScroll: true });
    $('.bk-body', dlg).scrollTop = 0;
  }
  function shut() { if (dlg.open) dlg.close(); }
  dlg.addEventListener('close', function () {
    document.documentElement.classList.remove('is-locked');
    if (location.hash === '#book') history.replaceState(null, '', location.pathname + location.search);
    if (opener && document.contains(opener)) opener.focus({ preventScroll: true });
    opener = null;
  });
  // Esc: the dialog's own cancel event closes it (and our close handler restores focus)
  // click on the backdrop closes too
  dlg.addEventListener('click', function (e) { if (e.target === dlg) shut(); });
  $$('[data-close]', dlg).forEach(function (b) { b.addEventListener('click', shut); });
  // keep Tab inside the dialog
  dlg.addEventListener('keydown', function (e) {
    if (e.key !== 'Tab') return;
    var f = $$('button, [href], input, textarea, select, [tabindex]:not([tabindex="-1"])', dlg).filter(function (n) {
      if (n.disabled || n.closest('[hidden]')) return false;
      if (n.type === 'radio' && !n.checked && form.querySelector('input[name="' + n.name + '"]:checked')) return false;
      if (n.type === 'radio' && !n.checked && form.querySelector('input[name="' + n.name + '"]') !== n) return false;
      return n.getClientRects().length > 0;
    });
    if (!f.length) return;
    var a = f[0], z = f[f.length - 1];
    if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); }
    else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); }
  });

  $$('[data-book]').forEach(function (b) {
    b.addEventListener('click', function (e) { e.preventDefault(); open(b.dataset.book || null, b); });
  });
  if (location.hash === '#book') open(null, null);
  window.addEventListener('hashchange', function () { if (location.hash === '#book' && !dlg.open) open(null, null); });

  // validation in place, then a confirmation (nothing is sent: the action is FORM_ENDPOINT)
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var bad = null, mark = function (sel, on) { var i = $(sel), f = i.closest('.field'); f.classList.toggle('is-bad', on); if (on) { i.setAttribute('aria-invalid', 'true'); bad = bad || i; } else i.removeAttribute('aria-invalid'); };
    if (!val('barber')) { $('#barber-err').hidden = false; bad = bad || $('input[name="barber"]', form); }
    if (!val('service')) { $('#service-err').hidden = false; bad = bad || $('input[name="service"]', form); }
    if (!val('day')) { $('#when-err').hidden = false; bad = bad || $('input[name="day"]', form); }
    mark('#f-name', !$('#f-name').value.trim());
    var em = $('#f-email').value.trim(), ph = $('#f-phone').value.trim();
    var emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(em);
    if (!em && !ph) { mark('#f-email', true); mark('#f-phone', true); }
    else if (em && !emailOk) { $('#f-email').closest('.field').querySelector('.err').textContent = 'Check the email address.'; mark('#f-email', true); mark('#f-phone', false); }
    else { mark('#f-email', false); mark('#f-phone', false); }
    if (bad) { (bad.closest('.step') || bad).scrollIntoView({ behavior: reduce.matches ? 'auto' : 'smooth', block: 'center' }); bad.focus({ preventScroll: true }); return; }
    var b = val('barber').value, d = val('day').dataset.label;
    $('#bk-done-p').textContent = 'In the real site this goes to the shop, and they confirm ' + (b === 'Any barber' ? 'your barber and time' : 'your time with ' + b.split(' ')[0]) + ' for ' + d + ' by ' + (em ? 'email' : 'text') + '. This concept sends nothing.';
    form.hidden = true; done.hidden = false; done.focus();
  });
})();
