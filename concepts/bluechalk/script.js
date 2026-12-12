/* Bluechalk Drywall & Texture: concept site script (home, services, about).
   No libraries. Everything is progressive: with JS off the pages read top to bottom, all FAQ answers show,
   the menu is a plain list and the form posts to FORM_ENDPOINT. */
var T = function (en, es) { return window.CWI18N ? window.CWI18N.t(en, es) : en; };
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
  // Trade form (upgrade 2026-12-12): name + town + phone OR email (at least one) + the open box.
  var val = function (id) { var f = document.getElementById(id); return f ? f.value.trim() : ''; };
  var checks = {
    'f-name': function (v) { return v.trim() ? '' : T('Add your name so Bluechalk knows who to reply to.', 'Escriba su nombre para saber a quién responderle.'); },
    'f-town': function (v) { return v.trim() ? '' : T('Add your town, so the visit can be planned.', 'Escriba su ciudad para poder planear la visita.'); },
    'f-phone': function (v) { v = v.trim(); return !v || v.replace(/\D/g, '').length >= 10 ? '' : T('That number looks short. Include the area code, for example 951.', 'Ese número parece incompleto. Incluya el código de área, por ejemplo 951.'); },
    'f-email': function (v) { v = v.trim(); return !v || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v) ? '' : T('That email looks incomplete, for example name@example.com.', 'Ese correo parece incompleto, por ejemplo nombre@example.com.'); },
    'f-msg': function (v) { return v.trim() ? '' : T('Say what needs fixing, for example "a door-handle hole in the hallway".', 'Cuéntenos qué hay que arreglar, por ejemplo "un hoyo de la manija en el pasillo".'); }
  };
  function reach() {
    var e = document.getElementById('e-reach'); if (!e) return true;
    var ok = !!(val('f-phone') || val('f-email'));
    e.textContent = ok ? '' : T('Add a phone number or an email, so Bluechalk can reply.', 'Deje un teléfono o un correo para poder responderle.');
    ['f-phone', 'f-email'].forEach(function (id) { var f = document.getElementById(id); if (!ok) f.setAttribute('aria-invalid', 'true'); else if (!document.getElementById('e-' + id.slice(2)).textContent) f.removeAttribute('aria-invalid'); });
    return ok;
  }
  function run(id) { var t = checks[id](document.getElementById(id).value); setErr(id, t); if ((id === 'f-phone' || id === 'f-email') && document.getElementById('e-reach') && document.getElementById('e-reach').textContent) reach(); return !t; }
  if (form) {
    Object.keys(checks).forEach(function (id) {
      var f = document.getElementById(id);
      f.addEventListener('input', function () { if (f.getAttribute('aria-invalid')) run(id); });
      f.addEventListener('blur', function () { if (f.value) run(id); });
    });
    var phIn = $('#f-photos'), phS = $('#ph-s'), phDef = function () { return T(phS0, phS.getAttribute('data-es') || phS0); }, phS0 = phS.getAttribute('data-en') || phS.textContent;
    /* r14: chosen photos show as small square thumbnails under the picker (first six, then "+n"); "Remove photos"
       fades them out and empties the input. Nothing is uploaded: the previews are local object URLs. */
    var phBox = $('#ph-thumbs'), phList = phBox && $('ul', phBox), phClear = $('#ph-clear'), phUrls = [], phT = 0;
    var phDraw = function () {
      var n = phIn.files.length;
      phIn.closest('.field-photos').classList.toggle('has-files', n > 0);
      phS.textContent = n ? (n === 1 ? phIn.files[0].name : T(n + ' photos added', n + ' fotos agregadas')) + T('. Tap to change.', '. Toque para cambiar.') : phDef();
      if (!phBox || !window.URL || !URL.createObjectURL) return;
      clearTimeout(phT);
      var wipe = function () { phUrls.forEach(function (u) { URL.revokeObjectURL(u); }); phUrls = []; phList.textContent = ''; };
      if (!n) {
        phBox.classList.remove('is-on');
        phT = setTimeout(function () { wipe(); phBox.hidden = true; }, reduceQ.matches ? 0 : 260);
        return;
      }
      wipe();
      [].slice.call(phIn.files, 0, 6).forEach(function (f, i) {
        var li = document.createElement('li'), im = document.createElement('img'), u = URL.createObjectURL(f);
        phUrls.push(u); im.src = u; im.alt = T('Photo ', 'Foto ') + (i + 1) + ': ' + f.name; im.width = 56; im.height = 56;
        li.style.setProperty('--i', i); li.appendChild(im); phList.appendChild(li);
      });
      if (n > 6) { var m = document.createElement('li'); m.className = 'ph-more'; m.style.setProperty('--i', 6); m.textContent = '+' + (n - 6); phList.appendChild(m); }
      phBox.hidden = false; void phBox.offsetWidth; phBox.classList.add('is-on');
    };
    phIn.addEventListener('change', phDraw);
    if (phClear) phClear.addEventListener('click', function () { phIn.value = ''; phDraw(); phIn.focus(); });
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var first = null;
      Object.keys(checks).forEach(function (id) { if (!run(id) && !first) first = document.getElementById(id); });
      if (!reach() && (!first || first.id === 'f-msg')) first = document.getElementById('f-phone');
      var done = $('#est-done'), status = $('#est-status');
      if (first) { done.hidden = true; status.textContent = T('A few things are missing. They are marked above.', 'Faltan algunos datos. Están marcados arriba.'); first.focus(); return; }
      status.textContent = '';
      var sb = form.querySelector('.btn-submit');
      if (sb.getAttribute('aria-busy') === 'true') return;
      sb.setAttribute('aria-busy', 'true'); status.classList.add('is-busy'); status.textContent = T('Sending…', 'Enviando…');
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
        more.firstChild.nodeValue = open ? T('Fewer questions ', 'Menos preguntas ') : T('More questions ', 'Más preguntas ');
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
    /* r15: wait for the page to finish loading (the pinned scene adds its height then), aim at the form sheet when a
       topic was carried over so its "This request is about" strip is in view, and correct once if the page moved. */
    var land = function () {
      var topic = document.getElementById('est-about'), sheet = document.querySelector('.est-sheet');
      var t = topic && !topic.hidden && sheet && window.innerWidth < 1000 ? sheet : est;
      glideTo(yFor(t), function () {
        focusQuiet(est);
        var y2 = yFor(t), max = document.documentElement.scrollHeight - window.innerHeight;
        if (Math.abs(Math.min(max, y2) - window.scrollY) > 24) glideTo(y2, null, 500);
      }, 1100);
    };
    var arrive = function () { setTimeout(land, reduceQ.matches ? 0 : 450); };
    if (est) { if (document.readyState === 'complete') arrive(); else window.addEventListener('load', arrive); }
  }
})();

/* round 7: damage chips write into the one open message box; phone-bar Call/Text explain the launch placeholder */
(function () {
  var msg = document.getElementById('f-msg');
  var chips = document.querySelectorAll('.dmg .chip');
  if (msg && chips.length) {
    var PRE = T('Where: ', 'Dónde: ');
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
      var k = a.getAttribute('data-ph');
      note.textContent = k === 'social' ? T('Sample link. Bluechalk\u2019s real Instagram, Facebook and Google pages are linked here at launch.', 'Enlace de muestra. Las p\u00e1ginas reales de Bluechalk en Instagram, Facebook y Google se enlazan aqu\u00ed al lanzar el sitio.') : (k === 'text' ? T('Texting goes live at launch, once the real number is added. The estimate form works now.', 'Los mensajes de texto se activan al lanzar el sitio, con el n\u00famero real. El formulario de presupuesto ya funciona.') : T('Calling goes live at launch, once the real number is added. The estimate form works now.', 'Las llamadas se activan al lanzar el sitio, con el n\u00famero real. El formulario de presupuesto ya funciona.'));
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

/* r14: (1) "Do you cover my town?" check: type a town or ZIP, get a plain answer with a way forward every time.
   On the Services page a covered town also lights its tile and its pin on the map.
   (2) Service links on the Services page carry their topic to the estimate form, and the town check carries the town.
   Both travel in sessionStorage (same tab only), so nothing is put in the address bar and nothing is sent anywhere. */
(function () {
  var reduceQ = window.matchMedia('(prefers-reduced-motion: reduce)');
  var isHome = document.body.classList.contains('page-home');
  var store = { get: function (k) { try { return sessionStorage.getItem(k); } catch (e) { return null; } },
                set: function (k, v) { try { sessionStorage.setItem(k, v); } catch (e) {} },
                del: function (k) { try { sessionStorage.removeItem(k); } catch (e) {} } };
  /* open/close helper: [hidden] off, then .is-on (the CSS row grows); closing runs the same transition backwards */
  function show(el) { clearTimeout(el._t); el.hidden = false; void el.offsetWidth; el.classList.add('is-on'); }
  function hide(el, done) {
    clearTimeout(el._t); el.classList.remove('is-on');
    el._t = setTimeout(function () { el.hidden = true; if (done) done(); }, reduceQ.matches ? 0 : 280);
  }

  /* ---- the estimate form picks up a topic and a town (home page) ---- */
  var about = document.getElementById('est-about'), aName = document.getElementById('ea-name'),
      aField = document.getElementById('f-service'), aX = document.getElementById('ea-x'), townF = document.getElementById('f-town');
  function prefill() {
    var job = store.get('bc-job'), town = store.get('bc-town');
    if (job && about) { aName.textContent = job; aField.value = job; show(about); store.del('bc-job'); }
    if (town && townF) { if (!townF.value.trim() || townF.getAttribute('data-auto')) { townF.value = town; townF.setAttribute('data-auto', '1'); townF.dispatchEvent(new Event('input')); } store.del('bc-town'); }
  }
  if (townF) townF.addEventListener('input', function (e) { if (e.isTrusted) townF.removeAttribute('data-auto'); });
  if (aX) aX.addEventListener('click', function () {
    aField.value = '';
    hide(about, function () { aName.textContent = ''; });
    var n = document.getElementById('f-name'); if (n) n.focus({ preventScroll: true });
  });
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[data-job], a[data-town-fill]');
    if (!a) return;
    if (a.hasAttribute('data-job')) { var JES = { 'Holes, dents & cracks': 'Hoyos, golpes y grietas', 'Texture matching': 'Igualar la textura', 'Ceilings & water damage': 'Techos y daños por agua', 'Rooms & remodels': 'Cuartos y remodelaciones' }; var jb = a.getAttribute('data-job'); store.set('bc-job', T(jb, JES[jb] || jb)); }
    if (a.hasAttribute('data-town-fill')) store.set('bc-town', a.getAttribute('data-town-fill'));
    if (isHome) prefill();
  }, true);
  if (isHome) prefill();

  /* ---- town / ZIP check ---- */
  var IN = {
    'lake-elsinore': { n: 'Lake Elsinore', z: ['92530', '92531', '92532'], a: ['lake elsinore', 'elsinore', 'lakeland village'] },
    'canyon-lake': { n: 'Canyon Lake', z: ['92587'], a: ['canyon lake'] },
    'menifee': { n: 'Menifee', z: ['92584', '92585', '92586'], a: ['menifee', 'sun city', 'quail valley', 'romoland'] },
    'wildomar': { n: 'Wildomar', z: ['92595'], a: ['wildomar'] },
    'murrieta': { n: 'Murrieta', z: ['92562', '92563', '92564'], a: ['murrieta', 'murietta', 'murrietta'] },
    'temecula': { n: 'Temecula', z: ['92589', '92590', '92591', '92592', '92593'], a: ['temecula'] }
  };
  var NEAR = [
    { n: 'Perris', z: ['92570', '92571'] }, { n: 'Winchester', z: ['92596'], a: ['french valley'] },
    { n: 'Temescal Valley', z: ['92883'], a: ['corona'] }, { n: 'Hemet', z: ['92543', '92544', '92545'] },
    { n: 'Homeland', z: ['92548'] }, { n: 'Nuevo', z: ['92567'] }, { n: 'Fallbrook', z: ['92028'], a: ['rainbow'] },
    { n: 'San Jacinto', z: ['92582', '92583'] }
  ];
  function find(raw) {
    var q = raw.toLowerCase().replace(/[^a-z0-9]+/g, ' ').replace(/\b(ca|california)\b/g, ' ').replace(/\s+/g, ' ').trim();
    if (!q) return { k: 'empty' };
    var zip = (q.match(/\b\d{5}\b/) || [])[0], id, i;
    if (/\d/.test(q) && !zip) return { k: 'empty' };
    for (id in IN) if (zip ? IN[id].z.indexOf(zip) > -1 : IN[id].a.indexOf(q) > -1) return { k: 'in', id: id, n: IN[id].n };
    for (i = 0; i < NEAR.length; i++) {
      var t = NEAR[i];
      if (zip ? t.z.indexOf(zip) > -1 : (t.n.toLowerCase() === q || (t.a || []).indexOf(q) > -1)) return { k: 'near', n: t.n };
    }
    return { k: 'out', n: zip || raw.trim().slice(0, 40) };
  }
  [].forEach.call(document.querySelectorAll('[data-tcheck]'), function (f) {
    var inp = f.querySelector('input'), out = f.querySelector('.tc-out'), body = f.querySelector('.tc-in'),
        scope = f.closest('section') || document;
    var light = function (id) {
      [].forEach.call(scope.querySelectorAll('[data-town]'), function (el) { el.classList.toggle('is-hot', !!id && el.getAttribute('data-town') === id); });
    };
    var line = function (cls, text) { var p = document.createElement('p'); if (cls) p.className = cls; p.textContent = text; body.appendChild(p); return p; };
    var link = function (text, town) {
      var p = document.createElement('p'), a = document.createElement('a');
      a.className = 'text-link'; a.href = isHome ? '#estimate' : 'index.html#estimate'; a.setAttribute('data-contact', '');
      if (town) a.setAttribute('data-town-fill', town);
      a.textContent = text; p.appendChild(a); body.appendChild(p);
    };
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      var r = find(inp.value);
      body.textContent = ''; out.className = 'tc-out tc-k-' + r.k + (out.classList.contains('is-on') ? ' is-on' : '');
      light(r.k === 'in' ? r.id : null);
      if (r.k === 'empty') line('tc-h', T('Type a town or a 5-digit ZIP code.', 'Escriba una ciudad o un código postal de 5 dígitos.'));
      else if (r.k === 'in') { line('tc-h', T('Yes, ' + r.n + ' is covered.', 'Sí, ' + r.n + ' está dentro del área.')); line('', T('It is one of the six towns Bluechalk works in.', 'Es una de las seis ciudades donde trabaja Bluechalk.')); link(T('Start an estimate for ', 'Pedir un presupuesto en ') + r.n, r.n); }
      else if (r.k === 'near') { line('tc-h', T(r.n + ' is just outside.', r.n + ' queda justo afuera.')); line('', T('It sits next to the shaded area, so ask anyway: you get a straight yes or no with the reply.', 'Está junto a la zona sombreada, así que pregunte de todos modos: la respuesta le dice claramente sí o no.')); link(T('Ask about a job in ', 'Preguntar por un trabajo en ') + r.n, r.n); }
      else { line('tc-h', T('Not one of the six towns.', 'No es una de las seis ciudades.')); line('', T('“' + r.n + '” isn’t on the list. If you are close to one of the towns above, ask anyway.', '“' + r.n + '” no está en la lista. Si está cerca de alguna de las ciudades de arriba, pregunte de todos modos.')); link(T('Ask in an estimate request', 'Pregunte en su solicitud de presupuesto'),/^\d+$/.test(r.n) ? '' : r.n); }
      show(out);
    });
    inp.addEventListener('input', function () { if (!inp.value.trim() && out.classList.contains('is-on')) { light(null); hide(out, function () { body.textContent = ''; }); } });
  });
})();

/* Upgrade 2026-12-12: review rows glide as one seamless loop (Derick's rule for review rows), with one quiet
   pause control (trade rule, WCAG 2.2.2). Drag with the mouse or swipe with a thumb, with a little momentum.
   The row stops while hovered, focused, touched or off screen, and in a background tab. Under reduced motion
   nothing moves: the row is a plain sideways-scrolling list with no clones and no pause button. */
(function () {
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  [].forEach.call(document.querySelectorAll('[data-glide]'), function (root) {
    var list = root.querySelector('ul'), btn = root.parentNode.querySelector('.rv-pause');
    if (!list) return;
    if (reduce.matches) { root.classList.add('is-still'); if (btn) btn.hidden = true; return; }
    var originals = [].slice.call(list.children);
    originals.forEach(function (li) { var c = li.cloneNode(true); c.setAttribute('aria-hidden', 'true'); c.setAttribute('inert', ''); c.classList.add('is-clone'); list.appendChild(c); });
    root.classList.add('is-gliding');
    var x = 0, half = 1, last = 0, speed = 26, v = 0, hover = false, focus = false, touch = false, user = false, seen = true, drag = null, resume = 0;
    function measure() { half = list.scrollWidth / 2 || 1; }
    measure(); window.addEventListener('resize', measure);
    if (window.CWI18N) window.CWI18N.on(function () { setTimeout(measure, 50); });
    function paused() { return hover || focus || touch || user || !seen || document.hidden; }
    function frame(t) {
      var dt = last ? Math.min(0.05, (t - last) / 1000) : 0; last = t;
      if (!drag) {
        if (Math.abs(v) > 4) { x += v * dt; v *= Math.pow(0.04, dt); }
        else { v = 0; if (!paused()) x -= speed * dt; }
      }
      x = ((x % half) - half) % half;
      list.style.transform = 'translate3d(' + x.toFixed(2) + 'px,0,0)';
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
    root.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') hover = true; });
    root.addEventListener('pointerleave', function (e) { if (e.pointerType === 'mouse') hover = false; });
    root.addEventListener('focusin', function () { focus = true; });
    root.addEventListener('focusout', function (e) { if (!root.contains(e.relatedTarget)) focus = false; });
    if ('IntersectionObserver' in window) new IntersectionObserver(function (es) { seen = es[0].isIntersecting; }).observe(root);
    root.addEventListener('pointerdown', function (e) {
      if (e.button !== 0) return;
      clearTimeout(resume); if (e.pointerType !== 'mouse') touch = true;
      drag = { x0: e.clientX, y0: e.clientY, start: x, id: e.pointerId, moved: false, lx: e.clientX, lt: performance.now() }; v = 0;
    });
    root.addEventListener('pointermove', function (e) {
      if (!drag || e.pointerId !== drag.id) return;
      var dx = e.clientX - drag.x0, dy = e.clientY - drag.y0;
      if (!drag.moved) {
        if (Math.abs(dy) > Math.abs(dx) && Math.abs(dy) > 6) { drag = null; return; } // vertical page scroll wins
        if (Math.abs(dx) < 5) return;
        drag.moved = true; root.classList.add('is-dragging'); try { root.setPointerCapture(drag.id); } catch (err) {}
      }
      var now = performance.now(), ddt = Math.max(1, now - drag.lt);
      v = (e.clientX - drag.lx) / ddt * 1000; drag.lx = e.clientX; drag.lt = now;
      x = drag.start + dx;
    });
    function end(e) {
      if (!drag || (e && e.pointerId !== drag.id)) return;
      var moved = drag.moved; drag = null; root.classList.remove('is-dragging');
      if (!moved) v = 0;
      if (moved) { root.__justDragged = true; setTimeout(function () { root.__justDragged = false; }, 0); }
      resume = setTimeout(function () { touch = false; }, 2600);
    }
    root.addEventListener('pointerup', end); root.addEventListener('pointercancel', end);
    root.addEventListener('click', function (e) { if (root.__justDragged) { e.preventDefault(); e.stopPropagation(); } }, true);
    root.addEventListener('dragstart', function (e) { e.preventDefault(); });
    root.addEventListener('keydown', function (e) {
      if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
      e.preventDefault(); var c = list.children[0]; var st = c ? c.getBoundingClientRect().width + 20 : 300;
      v = (e.key === 'ArrowRight' ? -1 : 1) * st * 3.2;
    });
    if (btn) {
      var lbl = btn.querySelector('.rv-pause-t');
      var paint = function () {
        btn.setAttribute('aria-pressed', String(user));
        lbl.textContent = user ? T('Play reviews', 'Reanudar reseñas') : T('Pause reviews', 'Pausar reseñas');
      };
      btn.addEventListener('click', function () { user = !user; paint(); });
      if (window.CWI18N) window.CWI18N.on(paint);
      paint();
    }
    reduce.addEventListener('change', function (e) { if (e.matches) user = true; });
  });
})();

/* Hero rebuild 2026-12-12 (layout C): the before/after slider. Pointer (mouse/pen: press anywhere on the wall;
   touch: drag sideways, vertical swipes still scroll), keyboard on the handle (arrows, PageUp/Down, Home/End).
   Position moves by transform + clip-path only. One hint on load (the handle eases out and back once, after the
   art has decoded), skipped under reduced motion and cancelled by any touch of the slider. */
(function () {
  var ba = document.querySelector('[data-ba]');
  if (!ba) return;
  var stage = ba.querySelector('.ba-stage'), before = ba.querySelector('.ba-before'),
      knob = ba.querySelector('.ba-knob'), line = ba.querySelector('.ba-line'),
      tagB = ba.querySelector('.ba-tag-b'), tagA = ba.querySelector('.ba-tag-a');
  var p = 50, w = stage.clientWidth, raf = 0, drag = null, used = false, hint = 0;
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  function T(en, es) { return window.CWI18N ? CWI18N.t(en, es) : en; }
  function say() {
    var n = Math.round(p);
    knob.setAttribute('aria-valuenow', n);
    knob.setAttribute('aria-valuetext', T('Divider at ' + n + '%. Before on the left, after on the right.', 'Divisor al ' + n + '%. Antes a la izquierda, después a la derecha.'));
  }
  function paint() {
    raf = 0;
    var x = w * p / 100;
    before.style.clipPath = 'inset(0 ' + (100 - p) + '% 0 0)';
    line.style.transform = knob.style.transform = 'translateX(' + x + 'px)';
    tagB.classList.toggle('is-off', p < 14);
    tagA.classList.toggle('is-off', p > 86);
  }
  function set(v, quiet) {
    p = Math.max(0, Math.min(100, v));
    if (!raf) raf = requestAnimationFrame(paint);
    if (!quiet) say();
  }
  function stopHint() { used = true; if (hint) { cancelAnimationFrame(hint); hint = 0; } }
  function fromX(cx) { var r = stage.getBoundingClientRect(); return (cx - r.left) / r.width * 100; }

  stage.addEventListener('pointerdown', function (e) {
    if (e.button !== 0 || (e.target.closest && e.target.closest('.ba-chip'))) return;
    stopHint();
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY, live: e.pointerType !== 'touch' || e.target === knob || knob.contains(e.target) };
    if (drag.live) { try { stage.setPointerCapture(e.pointerId); } catch (er) {} ba.classList.add('is-drag'); set(fromX(e.clientX)); }
  });
  stage.addEventListener('pointermove', function (e) {
    if (!drag || e.pointerId !== drag.id) return;
    if (!drag.live) { // touch on the wall: only a sideways drag takes over; a vertical one is left to the page scroll
      if (Math.abs(e.clientX - drag.x) < 6 || Math.abs(e.clientX - drag.x) < Math.abs(e.clientY - drag.y)) return;
      drag.live = true; try { stage.setPointerCapture(e.pointerId); } catch (er) {} ba.classList.add('is-drag');
    }
    set(fromX(e.clientX));
  });
  function end(e) { if (drag && e.pointerId === drag.id) { drag = null; ba.classList.remove('is-drag'); } }
  stage.addEventListener('pointerup', end);
  stage.addEventListener('pointercancel', end);

  knob.addEventListener('keydown', function (e) {
    var k = e.key, v = null;
    if (k === 'ArrowLeft' || k === 'ArrowDown') v = p - 5;
    else if (k === 'ArrowRight' || k === 'ArrowUp') v = p + 5;
    else if (k === 'PageDown') v = p - 20;
    else if (k === 'PageUp') v = p + 20;
    else if (k === 'Home') v = 0;
    else if (k === 'End') v = 100;
    if (v === null) return;
    e.preventDefault(); stopHint(); set(v);
  });

  if ('ResizeObserver' in window) new ResizeObserver(function () { w = stage.clientWidth; paint(); }).observe(stage);
  else window.addEventListener('resize', function () { w = stage.clientWidth; paint(); });
  if (window.CWI18N && CWI18N.on) CWI18N.on(say);
  paint(); say();

  // the one entrance cue: once both pictures have decoded and the headline has settled, the line eases right
  // (more of the patched wall) and back to the middle. Explanation only; it never runs twice.
  if (reduce) return;
  var imgs = [].map.call(ba.querySelectorAll('img'), function (i) { return i.decode ? i.decode().catch(function () {}) : null; });
  Promise.all(imgs).then(function () {
    setTimeout(function () {
      if (used) return;
      var t0 = 0, D = 1500;
      function ease(t) { return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
      function step(ts) {
        if (used) return;
        if (!t0) t0 = ts;
        var t = Math.min(1, (ts - t0) / D), s = t < .5 ? ease(t * 2) : ease((1 - t) * 2);
        p = 50 + 16 * s; paint();
        hint = t < 1 ? requestAnimationFrame(step) : 0;
        if (t === 1) { p = 50; paint(); }
      }
      hint = requestAnimationFrame(step);
    }, 500);
  });
})();

/* sms links: the prefilled body follows the page language (Art Manager, 2026-12-13, Fresh Eyes site-03) */
(function () {
  var I = window.CWI18N; if (!I) return;
  var links = [].slice.call(document.querySelectorAll('a[href^="sms:+19515550129"]'));
  function paint() { var b = I.t('Hi Bluechalk, I have a drywall repair to ask about: ', 'Hola Bluechalk, tengo una reparación de drywall que quiero consultar: ');
    links.forEach(function (a) { a.setAttribute('href', 'sms:+19515550129?&body=' + encodeURIComponent(b)); }); }
  paint(); I.on(paint);
})();
