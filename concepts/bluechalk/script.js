/* Bluechalk Drywall & Texture: concept site script (home, services, about).
   No libraries. Everything is progressive: with JS off the pages read top to bottom, all FAQ answers show,
   the menu is a plain list and the form posts to FORM_ENDPOINT. */
(function () {
  'use strict';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return [].slice.call((r || document).querySelectorAll(s)); };
  var reduceQ = window.matchMedia('(prefers-reduced-motion: reduce)');

  /* =========================================================
     SERVICE AREA: a town tile and its pin light up together (hover, focus or tap)
     ========================================================= */
  var map = $('.map:not(.map-mini)');
  if (map && $('.area-list')) {
    var list = $('.area-list'), tiles = $$('[data-town]', list);
    var hot = function (id) {
      tiles.forEach(function (t) { t.classList.toggle('is-hot', t.getAttribute('data-town') === id); });
      $$('.m-town', map).forEach(function (g) { g.classList.toggle('is-hot', g.getAttribute('data-town') === id); });
    };
    tiles.forEach(function (t) {
      t.setAttribute('tabindex', '0');
      var id = t.getAttribute('data-town');
      t.addEventListener('pointerenter', function () { hot(id); });
      t.addEventListener('focus', function () { hot(id); });
      t.addEventListener('click', function () { hot(id); });
    });
    list.addEventListener('pointerleave', function () { if (!list.contains(document.activeElement)) hot(null); });
    list.addEventListener('focusout', function (e) { if (!list.contains(e.relatedTarget)) hot(null); });
    $$('.m-town', map).forEach(function (g) {
      g.addEventListener('pointerenter', function () { hot(g.getAttribute('data-town')); });
      g.addEventListener('pointerleave', function () { hot(null); });
    });
  }

  /* =========================================================
     ESTIMATE FORM: validate in place, show the ready panel in place
     ========================================================= */
  var form = $('#est-form'), nameField = $('#f-name');
  function goToForm() {
    if (!nameField) return;
    nameField.focus({ preventScroll: true });
    if (window.RG) window.RG.glideTo(window.RG.yFor(nameField, 'center')); else nameField.scrollIntoView({ block: 'center' });
  }
  $$('[data-go-form]').forEach(function (a) {
    a.addEventListener('click', function (e) { e.preventDefault(); goToForm(); history.replaceState(null, '', '#estimate'); });
  });
  function setErr(id, text) {
    var f = document.getElementById(id), e = document.getElementById('e-' + id.slice(2));
    if (!f || !e) return;
    e.textContent = text;
    if (text) f.setAttribute('aria-invalid', 'true'); else f.removeAttribute('aria-invalid');
  }
  var checks = {
    'f-name': function (v) { return v.trim() ? '' : 'Add your name so Bluechalk knows who to reply to.'; },
    'f-email': function (v) { return !v.trim() ? 'Add an email for the reply.' : /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim()) ? '' : 'That email looks incomplete, for example name@example.com.'; },
    'f-town': function (v) { return v.trim() ? '' : 'Add your town, so the visit can be planned.'; },
    'f-msg': function (v) { return v.trim() ? '' : 'Say what needs fixing, for example "a door-handle hole in the hallway".'; }
  };
  function run(id) { var t = checks[id](document.getElementById(id).value); setErr(id, t); return !t; }
  if (form) {
    Object.keys(checks).forEach(function (id) {
      var f = document.getElementById(id);
      f.addEventListener('input', function () { if (f.getAttribute('aria-invalid')) run(id); });
      f.addEventListener('blur', function () { if (f.value) run(id); });
    });
    var phIn = $('#f-photos'), phS = $('#ph-s'), phDef = phS.textContent;
    phIn.addEventListener('change', function () {
      var n = phIn.files.length;
      phIn.closest('.field-photos').classList.toggle('has-files', n > 0);
      phS.textContent = n ? (n === 1 ? phIn.files[0].name : n + ' photos added') + '. Tap to change.' : phDef;
    });
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var first = null;
      Object.keys(checks).forEach(function (id) { if (!run(id) && !first) first = document.getElementById(id); });
      var done = $('#est-done'), status = $('#est-status');
      if (first) { done.hidden = true; status.textContent = 'A few things are missing. They are marked above.'; first.focus(); return; }
      status.textContent = '';
      var sb = form.querySelector('.btn-submit');
      if (sb.getAttribute('aria-busy') === 'true') return;
      sb.setAttribute('aria-busy', 'true'); status.classList.add('is-busy'); status.textContent = 'Sending…';
      setTimeout(function () {
        sb.removeAttribute('aria-busy'); status.classList.remove('is-busy'); status.textContent = '';
        done.hidden = false; done.focus({ preventScroll: true });
        if (window.RG) window.RG.glideTo(window.RG.yFor(done, 'center'));
      }, 650);
    });
  }

  /* =========================================================
     FAQ: most-asked first, then "More questions (n)". Fewer glides up first, then collapses.
     ========================================================= */
  var faq = $('.faq'), more = $('.faq-more');
  if (faq && more) {
    more.hidden = false;
    var busy = false;
    more.addEventListener('click', function () {
      if (busy) return;
      var open = !faq.classList.contains('is-all');
      var setUi = function () {
        more.setAttribute('aria-expanded', String(open));
        more.firstChild.nodeValue = open ? 'Fewer questions ' : 'More questions ';
        more.querySelector('span').hidden = open;
      };
      if (open) {
        faq.classList.add('is-all'); setUi();
        var first = window.innerWidth < 768 ? faq.querySelectorAll('#answers > details')[3] : faq.querySelector('.ans-x'); first = first && first.querySelector('summary'); if (first) first.focus({ preventScroll: true });
        return;
      }
      var fh = $('#faq-title');
      var collapse = function () {
        var before = fh.getBoundingClientRect().top;
        faq.classList.remove('is-all'); setUi();
        var diff = fh.getBoundingClientRect().top - before;
        if (Math.abs(diff) > .5) { if (window.__lenis) window.__lenis.scrollTo(window.scrollY + diff, { immediate: true, force: true }); else window.scrollTo(0, window.scrollY + diff); }
        more.focus({ preventScroll: true });
        busy = false;
      };
      if (!window.RG) { collapse(); return; }
      busy = true;
      window.RG.glideTo(window.RG.yFor(fh), collapse, 700, collapse);
    });
  }

  /* =========================================================
     Header menu (phones), reveals, the phone bottom bar and the keyboard
     ========================================================= */
  var header = $('.site-header');
  var onScroll = function () { header.classList.toggle('is-scrolled', window.scrollY > 8); };
  window.addEventListener('scroll', onScroll, { passive: true }); onScroll();
  var mb = $('.menu-b'), nav = $('#nav');
  if (mb && nav) {
    /* r11: the phone menu is a full-height sheet under the header; page scroll is held while it's open */
    var setMenu = function (o) {
      if (o) nav.style.setProperty('--hdr-b', Math.round(header.getBoundingClientRect().bottom) + 'px');
      mb.setAttribute('aria-expanded', String(o)); nav.classList.toggle('is-open', o);
      document.documentElement.classList.toggle('menu-open', o);
      if (window.__lenis) { if (o) window.__lenis.stop(); else window.__lenis.start(); }
    };
    window.addEventListener('resize', function () { if (window.innerWidth >= 900 && mb.getAttribute('aria-expanded') === 'true') setMenu(false); });
    mb.addEventListener('click', function () { setMenu(mb.getAttribute('aria-expanded') !== 'true'); });
    nav.addEventListener('click', function (e) { if (e.target.closest('a')) setMenu(false); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && mb.getAttribute('aria-expanded') === 'true') { setMenu(false); mb.focus(); } });
  }
  /* soft fade-in: headings, leads and cards settle in as they scroll into view. A safety timer shows everything
     after a few seconds anyway, so nothing stays hidden (print, capture tools, slow observers). */
  $$('.lede, .svc-lead, .pts li, .ways li, .town-list li, .check-list li, .seq li, .area-list li, .tex-guide li, .deep, .faq-list, .est-sheet, .trust li').forEach(function (el, i) {
    if (!el.hasAttribute('data-fade')) { el.setAttribute('data-fade', ''); }
  });
  $$('.svc-ph, .seq figure, .ex').forEach(function (el) { el.setAttribute('data-wipe', ''); });
  ['.rv-cards', '.wo-list', '.ways', '.tex-guide', '.area-list', '.town-list', '.pts'].forEach(function (sel) {
    $$(sel).forEach(function (list) { [].forEach.call(list.children, function (li, i) { if (!li.style.getPropertyValue('--d')) li.style.setProperty('--d', (i * 0.06).toFixed(2) + 's'); }); });
  });
  var revealAll = function () { $$('[data-rise], [data-fade], [data-wipe]').forEach(function (el) { el.classList.add('is-in'); }); };
  if ('IntersectionObserver' in window && !reduceQ.matches) {
    var rio = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('is-in'); rio.unobserve(e.target); } });
    }, { threshold: .12, rootMargin: '0px 0px -4% 0px' });
    $$('[data-rise], [data-fade], [data-wipe]').forEach(function (el) { rio.observe(el); });
    setTimeout(revealAll, 4000);
  } else revealAll();

  var ut = $('.utility');
  if (ut && window.visualViewport) {
    var kb = function () { var vv = window.visualViewport; ut.classList.toggle('is-kb', vv.height * vv.scale < window.innerHeight - 150); };
    window.visualViewport.addEventListener('resize', kb);
  }
})();

/* =========================================================
   One eased scroll for the whole site (same behaviour Derick signed off on Ridgeline).
   glideTo(y): rAF easeInOutCubic, 700-1000 ms by distance, instant under reduced motion; a wheel, touch or key
   press cancels it. Every in-page link glides with the header offset, then focuses its target without a jump.
   Contact is not a page: on the home page it glides to the estimate form; from the other pages it goes home
   (a cross-page fade where supported) and then glides down to the form.
   ========================================================= */
(function () {
  var reduceQ = window.matchMedia('(prefers-reduced-motion: reduce)');
  var raf = 0, onCancel = null;
  function cancel() { if (raf) { cancelAnimationFrame(raf); raf = 0; var f = onCancel; onCancel = null; if (f) f(); } }
  ['wheel', 'touchstart', 'keydown'].forEach(function (t) { window.addEventListener(t, cancel, { passive: true }); });
  function headerOffset() { var h = document.querySelector('.site-header'); return (h ? h.getBoundingClientRect().height : 0) + 12; }
  function glideTo(y, done, durOverride, cancelled) {
    cancel();
    var max = document.documentElement.scrollHeight - window.innerHeight;
    y = Math.max(0, Math.min(max, Math.round(y)));
    var from = window.scrollY, dist = y - from;
    if (Math.abs(dist) < 2 || reduceQ.matches) { window.scrollTo(0, y); if (done) done(); return; }
    var dur = durOverride || Math.max(700, Math.min(1100, 600 + Math.abs(dist) * 0.08)), t0 = null;
    if (window.__lenis) {
      /* Lenis owns the scroll: hand it the same curve and length. A wheel/touch/key takes over from it. */
      var fired = false, fin = function () { if (!fired) { fired = true; if (done) done(); } };
      window.__lenis.scrollTo(y, { duration: dur / 1000, easing: function (k) { return k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2; }, force: true, onComplete: fin });
      setTimeout(fin, dur + 400);
      return;
    }
    onCancel = cancelled || null;
    function step(t) {
      if (t0 === null) t0 = t;
      var k = Math.min(1, (t - t0) / dur), e = k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
      window.scrollTo(0, from + dist * e);
      if (k < 1) raf = requestAnimationFrame(step); else { raf = 0; onCancel = null; if (done) done(); }
    }
    raf = requestAnimationFrame(step);
  }
  function yFor(el, mode) {
    var r = el.getBoundingClientRect(), top = r.top + window.scrollY;
    if (mode === 'center') return top - Math.max(headerOffset(), (window.innerHeight - r.height) / 2);
    return top - headerOffset();
  }
  function focusQuiet(el) {
    if (!el) return;
    if (!el.matches('a[href], button, input, select, textarea, [tabindex]')) el.setAttribute('tabindex', '-1');
    el.focus({ preventScroll: true });
  }
  window.RG = { glideTo: glideTo, yFor: yFor, focusQuiet: focusQuiet, headerOffset: headerOffset };
  var isHome = document.body.classList.contains('page-home');
  document.addEventListener('click', function (e) {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    var c = e.target.closest && e.target.closest('a[data-contact]');
    if (c && !isHome) { e.preventDefault(); window.location.href = 'index.html?to=estimate'; return; }
    var a = e.target.closest && e.target.closest('a[href^="#"]');
    if (!a) return;
    var id = a.getAttribute('href').slice(1);
    if (!id) return;
    if (id === 'top') {
      e.preventDefault();
      glideTo(0, function () { focusQuiet(document.getElementById('top')); });
      history.replaceState(null, '', location.pathname + location.search);
      return;
    }
    var t = document.getElementById(id);
    if (!t) return;
    e.preventDefault();
    glideTo(yFor(t), function () { focusQuiet(t); });
    history.replaceState(null, '', '#' + id);
  });
  /* arriving from another page's Contact link: start at the top, then glide down to the form */
  if (isHome && /[?&]to=estimate\b/.test(location.search)) {
    history.replaceState(null, '', location.pathname + '#estimate');
    var est = document.getElementById('estimate');
    if (est) setTimeout(function () { glideTo(yFor(est), function () { focusQuiet(est); }, 1100); }, reduceQ.matches ? 0 : 450);
  }
})();

/* round 7: damage chips write into the one open message box; phone-bar Call/Text explain the launch placeholder */
(function () {
  var msg = document.getElementById('f-msg');
  var chips = document.querySelectorAll('.dmg .chip');
  if (msg && chips.length) {
    var PRE = 'Where: ';
    var sync = function () {
      var on = [];
      chips.forEach(function (c) { if (c.getAttribute('aria-pressed') === 'true') on.push(c.textContent); });
      var lines = msg.value.split('\n');
      var rest = lines[0].indexOf(PRE) === 0 ? lines.slice(1).join('\n') : msg.value;
      msg.value = on.length ? PRE + on.join(', ') + '\n' + rest : rest;
      msg.dispatchEvent(new Event('input'));
    };
    chips.forEach(function (c) {
      c.addEventListener('click', function () {
        c.setAttribute('aria-pressed', String(c.getAttribute('aria-pressed') !== 'true'));
        sync();
      });
    });
  }
  var note = null, timer = 0;
  document.querySelectorAll('[data-ph]').forEach(function (a) {
    a.addEventListener('click', function (e) {
      e.preventDefault();
      if (!note) {
        note = document.createElement('p');
        note.className = 'ph-note';
        note.setAttribute('role', 'status');
        document.body.appendChild(note);
      }
      note.textContent = (a.getAttribute('data-ph') === 'text' ? 'Texting' : 'Calling') + ' goes live at launch, once the real number is added. The estimate form works now.';
      note.classList.add('is-on');
      clearTimeout(timer);
      timer = setTimeout(function () { note.classList.remove('is-on'); }, 4200);
    });
  });
})();

/* r11 item 8: the phone bar enters with a slide-up + fade once the page has settled, and still steps aside while a
   hero button is on screen (round 7 rule). It starts hidden (CSS), so it never pops in. Reduced motion: no slide. */
(function () {
  var ut = document.querySelector('.utility');
  if (!ut) return;
  var cta = document.querySelector('.hero .btn, .page-hero .btn'), ready = false, heroOn = false;
  function apply() { ut.classList.toggle('is-shown', ready && !heroOn); }
  if (cta && 'IntersectionObserver' in window) new IntersectionObserver(function (es) { heroOn = es[0].isIntersecting; apply(); }).observe(cta);
  function go() { setTimeout(function () { ready = true; apply(); }, 450); }
  if (document.readyState === 'complete') go(); else window.addEventListener('load', go);
})();
