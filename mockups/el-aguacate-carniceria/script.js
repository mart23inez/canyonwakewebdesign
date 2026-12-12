// El Aguacate Carniceria concept: language toggle (ES first), phone menu, live hours, counter ticket, glides, FAQ, reveals.
(function () {
  var doc = document.documentElement;
  doc.classList.add('js');
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var lang = 'es';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return [].slice.call((r || document).querySelectorAll(s)); };

  /* ---------- Strings used by scripts ---------- */
  var T = {
    es: {
      title: 'Carnicería en Fontana | El Aguacate Carniceria Meat Market',
      menu: 'Menú', close: 'Cerrar',
      openNow: function (c) { return 'Abierto ahora · hasta las ' + c; },
      closedNow: function (n) { return 'Cerrado ahora · abre ' + n; },
      today8: 'hoy a las 8 am', tomorrow8: 'mañana a las 8 am',
      signOpen: 'Abierto', signClosed: 'Cerrado',
      visitOpen: function (c) { return 'Abierto ahora, hasta las ' + c; },
      more: 'Más preguntas', fewer: 'Menos preguntas',
      scale: function (w) { return 'Báscula: ' + w; },
      copied: 'Pedido copiado', copy: 'Copiar pedido',
      hello: 'Hola, quisiera pedir para recoger: ',
      pickup: function (w) { return ' Paso ' + w + '.'; },
      name: function (n) { return ' A nombre de ' + n + '.'; },
      empty: 'Hola, quisiera pedir para recoger… (escoja algo arriba y toque «Agregar al ticket»)',
      remove: function (x) { return 'Quitar ' + x; },
      as: 'como viene'
    },
    en: {
      title: 'Butcher Shop in Fontana | El Aguacate Carniceria Meat Market',
      menu: 'Menu', close: 'Close',
      openNow: function (c) { return 'Open now · until ' + c; },
      closedNow: function (n) { return 'Closed now · opens ' + n; },
      today8: 'today at 8 am', tomorrow8: 'tomorrow at 8 am',
      signOpen: 'Open', signClosed: 'Closed',
      visitOpen: function (c) { return 'Open now, until ' + c; },
      more: 'More questions', fewer: 'Fewer questions',
      scale: function (w) { return 'Scale: ' + w; },
      copied: 'Order copied', copy: 'Copy order',
      hello: "Hi, I'd like to order for pickup: ",
      pickup: function (w) { return " I'll come by " + w + '.'; },
      name: function (n) { return " The name's " + n + '.'; },
      empty: "Hi, I'd like to order for pickup… (pick something above and tap “Add to ticket”)",
      remove: function (x) { return 'Remove ' + x; },
      as: 'as is'
    }
  };

  /* ---------- Language toggle: Spanish is the page's own HTML; English lives in data-en ---------- */
  var orig = new Map();
  function setLang(l, save) {
    if (l !== 'es' && l !== 'en') l = 'es';
    lang = l; doc.lang = l;
    $$('[data-en]').forEach(function (el) {
      if (!orig.has(el)) orig.set(el, el.innerHTML);
      el.innerHTML = l === 'en' ? el.getAttribute('data-en') : orig.get(el);
    });
    ['aria-label', 'alt', 'title'].forEach(function (a) {
      $$('[data-en-' + a + ']').forEach(function (el) {
        var k = 'data-es-' + a;
        if (!el.hasAttribute(k)) el.setAttribute(k, el.getAttribute(a) || '');
        el.setAttribute(a, l === 'en' ? el.getAttribute('data-en-' + a) : el.getAttribute(k));
      });
    });
    $$('.lang-btn').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.lang === l)); });
    document.title = T[l].title;
    var mb = $('.mb-label'); if (mb) mb.textContent = btn && btn.getAttribute('aria-expanded') === 'true' ? T[l].close : T[l].menu;
    if (save) try { localStorage.setItem('ag-lang', l); } catch (e) {}
    paintHours(); faqLabel(); buildCounter(true);
  }
  $$('.lang-btn').forEach(function (b) { b.addEventListener('click', function () { setLang(b.dataset.lang, true); }); });

  /* ---------- Phone menu ---------- */
  var btn = $('.menu-btn'), drawer = $('#drawer'), closeT = 0;
  function openMenu() {
    clearTimeout(closeT); drawer.hidden = false;
    requestAnimationFrame(function () { requestAnimationFrame(function () { drawer.classList.add('is-open'); }); });
    btn.setAttribute('aria-expanded', 'true'); $('.mb-label').textContent = T[lang].close;
  }
  function closeMenu(focusBtn) {
    if (btn.getAttribute('aria-expanded') !== 'true') return;
    drawer.classList.remove('is-open'); btn.setAttribute('aria-expanded', 'false'); $('.mb-label').textContent = T[lang].menu;
    closeT = setTimeout(function () { drawer.hidden = true; }, reduce ? 0 : 460);
    if (focusBtn) btn.focus();
  }
  btn.addEventListener('click', function () { btn.getAttribute('aria-expanded') === 'true' ? closeMenu() : openMenu(); });
  drawer.addEventListener('click', function (e) { if (e.target.closest('a')) closeMenu(); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeMenu(true); });
  window.matchMedia('(min-width: 1180px)').addEventListener('change', function (m) { if (m.matches) closeMenu(); });

  /* ---------- Live hours (store time, America/Los_Angeles). Mon–Sat 8–7:30, Sun 8–7 ---------- */
  function storeNow() {
    try {
      var p = new Intl.DateTimeFormat('en-US', { timeZone: 'America/Los_Angeles', weekday: 'short', hour: 'numeric', minute: 'numeric', hourCycle: 'h23' }).formatToParts(new Date());
      var o = {}; p.forEach(function (x) { o[x.type] = x.value; });
      return { d: { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 }[o.weekday], m: (+o.hour % 24) * 60 + (+o.minute) };
    } catch (e) { var n = new Date(); return { d: n.getDay(), m: n.getHours() * 60 + n.getMinutes() }; }
  }
  var isOpen = false;
  function paintHours() {
    var t = storeNow(), close = t.d === 0 ? 1140 : 1170, closeTxt = t.d === 0 ? '7 pm' : '7:30 pm';
    isOpen = t.m >= 480 && t.m < close;
    var next = t.m < 480 ? T[lang].today8 : T[lang].tomorrow8;
    var live = $('[data-live]');
    if (live) { live.classList.toggle('is-open', isOpen); $('[data-live-text]', live).textContent = isOpen ? T[lang].openNow(closeTxt) : T[lang].closedNow(next); }
    var on = $('[data-open]');
    if (on) { on.classList.toggle('is-open', isOpen); $('[data-open-text]', on).textContent = isOpen ? T[lang].visitOpen(closeTxt) : T[lang].closedNow(next); }
    $$('.hours tr').forEach(function (r) { r.classList.toggle('today', +r.dataset.day === t.d); });
    var neon = $('.hero-neon'); if (neon) neon.classList.toggle('is-open', isOpen);
    var sign = $('[data-sign-state]'); // the hero sign's open/closed word (hero layout G, 2026-12-12)
    if (sign) { sign.hidden = false; sign.classList.toggle('is-open', isOpen); sign.textContent = isOpen ? T[lang].signOpen : T[lang].signClosed; }
    document.dispatchEvent(new CustomEvent('ag:open', { detail: isOpen }));
  }
  window.agIsOpen = function () { return isOpen; };

  /* ---------- El mostrador: counter ticket ---------- */
  var BEEF = ['asis', 'thin', 'tacos'], CHX = ['asis', 'pieces', 'fillet'];
  var PREP = {
    asis: { es: 'Como viene', en: 'As is' },
    thin: { es: 'Bistec delgado', en: 'Thin steaks' },
    tacos: { es: 'Picada para tacos', en: 'Chopped for tacos' },
    ground: { es: 'Molida', en: 'Ground' },
    pieces: { es: 'En piezas', en: 'In pieces' },
    fillet: { es: 'Fileteado', en: 'Filleted' }
  };
  var CUTS = [
    { id: 'asada', img: 'asada-560', es: 'Carne asada', en: 'Carne asada', es2: 'La favorita', en2: 'The favorite', prep: BEEF },
    { id: 'ranchera', img: 'grill-640', es: 'Ranchera marinada', en: 'Marinated ranchera', es2: 'De la casa', en2: 'House marinade', prep: BEEF },
    { id: 'diezmillo', img: 'diezmillo-640', es: 'Diezmillo marinado', en: 'Marinated diezmillo', es2: 'De la casa', en2: 'House marinade', prep: BEEF },
    { id: 'pollo', img: 'pollo-640', es: 'Pollo marinado', en: 'Marinated chicken', es2: 'Original', en2: 'Original', prep: CHX },
    { id: 'mango', img: 'pollo-640', es: 'Pollo mango habanero', en: 'Mango habanero chicken', es2: 'Con picor', en2: 'With a kick', prep: CHX },
    { id: 'tomahawk', img: 'tomahawk-640', es: 'Tomahawk marinado', en: 'Marinated tomahawk', es2: 'Para presumir', en2: 'The showpiece', prep: ['asis'] },
    { id: 'pulpa', img: 'cortes-640', es: 'Pulpa de res', en: 'Beef round (pulpa)', es2: 'Sin hueso', en2: 'Boneless', prep: ['asis', 'thin', 'tacos', 'ground'] },
    { id: 'cecina', img: 'cortes-640', es: 'Cecina', en: 'Cecina', es2: 'Salada, delgadita', en2: 'Salted, thin', prep: ['asis'] },
    { id: 'chorizo', img: 'chorizo-640', es: 'Chorizo', en: 'Chorizo', es2: 'Seco', en2: 'Dry-cured', prep: ['asis'] },
    { id: 'carnitas', img: 'carnitas-560', es: 'Carnitas', en: 'Carnitas', es2: 'Para tacos', en2: 'For tacos', prep: ['asis'] },
    { id: 'chicharron', img: 'tacos-640', es: 'Chicharrón con carne', en: 'Chicharrón with meat', es2: 'Crujiente', en2: 'Crispy', prep: ['asis'] }
  ];
  var WHEN = [
    { id: 'hour', es: 'hoy, en una hora', en: 'today, in about an hour', esL: 'Hoy, en 1 hora', enL: 'Today, in 1 hour' },
    { id: 'later', es: 'hoy más tarde', en: 'later today', esL: 'Hoy más tarde', enL: 'Later today' },
    { id: 'tomorrow', es: 'mañana', en: 'tomorrow', esL: 'Mañana', enL: 'Tomorrow' }
  ];
  var state = { cut: 'asada', prep: 'asis', lbs: 1, when: 'hour', lines: [] };
  var cutsEl = $('#cuts'), prepEl = $('#prep'), whenEl = $('#when'), range = $('#lbs'), out = $('#lbs-out');
  var linesEl = $('#tk-lines'), emptyEl = $('#tk-empty'), scriptEl = $('#tk-script'), who = $('#who'), scaleBox = $('#scale');
  function cutById(id) { for (var i = 0; i < CUTS.length; i++) if (CUTS[i].id === id) return CUTS[i]; }
  function frac(w) { var whole = Math.floor(w), half = w - whole >= .5; return (whole ? whole : '') + (half ? '½' : ''); }
  function wLabel(w) { return frac(w) + ' lb'; }
  function wSpoken(w) {
    var whole = Math.floor(w), half = w - whole >= .5;
    if (lang === 'es') {
      if (!whole) return 'media libra';
      return whole + (whole === 1 ? ' libra' : ' libras') + (half ? ' y media' : '');
    }
    if (!whole) return 'half a pound';
    return whole + (half ? '½' : '') + (whole === 1 && !half ? ' pound' : ' pounds');
  }
  function lineText(l) {
    var c = cutById(l.cut), name = c[lang].toLowerCase(), p = l.prep !== 'asis' ? ', ' + PREP[l.prep][lang].toLowerCase() : '';
    if (lang === 'es') return wSpoken(l.lbs) + ' de ' + name + p;
    return wSpoken(l.lbs) + ' of ' + name + p;
  }
  // radio groups with roving tabindex + arrow keys
  function radios(group, items, sel, onPick) {
    var btns = $$('[role=radio]', group);
    btns.forEach(function (b, i) {
      var on = b.dataset.v === sel;
      b.setAttribute('aria-checked', String(on)); b.tabIndex = on ? 0 : -1;
      b.onclick = function () { onPick(b.dataset.v); var nb = $('[data-v="' + b.dataset.v + '"]', group); if (nb) nb.focus(); };
      b.onkeydown = function (e) {
        var k = e.key, n = null;
        if (k === 'ArrowRight' || k === 'ArrowDown') n = btns[(i + 1) % btns.length];
        else if (k === 'ArrowLeft' || k === 'ArrowUp') n = btns[(i - 1 + btns.length) % btns.length];
        else if (k === 'Home') n = btns[0]; else if (k === 'End') n = btns[btns.length - 1];
        if (n) { e.preventDefault(); onPick(n.dataset.v); var nb = $('[data-v="' + n.dataset.v + '"]', group); if (nb) nb.focus(); }
      };
    });
  }
  function renderCuts() {
    cutsEl.innerHTML = CUTS.map(function (c) {
      return '<button type="button" role="radio" class="cut" data-v="' + c.id + '"><img src="images/' + c.img + '.webp" width="46" height="46" alt="" loading="lazy" decoding="async"><span><b>' + c[lang] + '</b><small>' + c[lang + '2'] + '</small></span></button>';
    }).join('');
    radios(cutsEl, CUTS, state.cut, function (v) {
      state.cut = v; var c = cutById(v); if (c.prep.indexOf(state.prep) < 0) state.prep = 'asis';
      renderCuts(); renderPrep();
    });
  }
  function renderPrep() {
    var c = cutById(state.cut);
    prepEl.innerHTML = c.prep.map(function (p) { return '<button type="button" role="radio" class="chip" data-v="' + p + '">' + PREP[p][lang] + '</button>'; }).join('');
    radios(prepEl, c.prep, state.prep, function (v) { state.prep = v; renderPrep(); });
  }
  function renderWhen() {
    whenEl.innerHTML = WHEN.map(function (w) { return '<button type="button" role="radio" class="chip" data-v="' + w.id + '">' + w[lang + 'L'] + '</button>'; }).join('');
    radios(whenEl, WHEN, state.when, function (v) { state.when = v; renderWhen(); renderTicket(); });
  }
  function setWeight(w, announce) {
    w = Math.max(.5, Math.min(5, Math.round(w * 2) / 2)); state.lbs = w;
    range.value = w; out.textContent = wLabel(w);
    range.style.setProperty('--fill', ((w - .5) / 4.5 * 100) + '%');
    range.setAttribute('aria-valuetext', wLabel(w));
    if (scaleBox) {
      scaleBox.setAttribute('aria-label', T[lang].scale(wLabel(w)));
      scaleBox.style.setProperty('--ang', (-2.1 + w / 5 * 4.2) + 'rad');
    }
    document.dispatchEvent(new CustomEvent('ag:weight', { detail: w }));
  }
  range.addEventListener('input', function () { setWeight(+range.value); });
  $$('.wbtn').forEach(function (b) { b.addEventListener('click', function () { setWeight(state.lbs + (+b.dataset.step)); }); });
  function renderTicket() {
    linesEl.innerHTML = state.lines.map(function (l, i) {
      var c = cutById(l.cut);
      return '<li class="tk-line"><span class="tk-q">' + wLabel(l.lbs) + '</span><span class="tk-what"><b>' + c[lang] + '</b><small>' + PREP[l.prep][lang] + '</small></span>' +
        '<button type="button" class="tk-del" data-i="' + i + '" aria-label="' + T[lang].remove(c[lang]) + '"><svg width="16" height="16" aria-hidden="true" focusable="false"><use href="#i-x"/></svg></button></li>';
    }).join('');
    emptyEl.hidden = state.lines.length > 0;
    $$('.tk-del', linesEl).forEach(function (b) {
      b.addEventListener('click', function () {
        state.lines.splice(+b.dataset.i, 1); renderTicket();
        var nb = $$('.tk-del', linesEl)[Math.min(+b.dataset.i, state.lines.length - 1)]; (nb || $('#add')).focus();
      });
    });
    scriptEl.textContent = scriptText();
  }
  function scriptText() {
    if (!state.lines.length) return T[lang].empty;
    var w = WHEN.filter(function (x) { return x.id === state.when; })[0];
    var items = state.lines.map(lineText), last = items.pop();
    var list = items.length ? items.join('; ') + (lang === 'es' ? '; y ' : '; and ') + last : last;
    var n = (who.value || '').trim();
    return T[lang].hello + list + '.' + T[lang].pickup(w[lang]) + (n ? T[lang].name(n) : '');
  }
  $('#add').addEventListener('click', function (e) {
    var same = state.lines.filter(function (l) { return l.cut === state.cut && l.prep === state.prep; })[0];
    if (same) same.lbs = Math.min(20, same.lbs + state.lbs); else state.lines.push({ cut: state.cut, prep: state.prep, lbs: state.lbs });
    renderTicket();
    var b = e.currentTarget; b.classList.remove('is-bump'); void b.offsetWidth; b.classList.add('is-bump');
    document.dispatchEvent(new CustomEvent('ag:add'));
  });
  who.addEventListener('input', function () { scriptEl.textContent = scriptText(); });
  var copyBtn = $('#tk-copy'), copyT = 0;
  copyBtn.addEventListener('click', function () {
    var txt = scriptText(), lab = $('span', copyBtn);
    var done = function () { lab.textContent = T[lang].copied; clearTimeout(copyT); copyT = setTimeout(function () { lab.textContent = T[lang].copy; }, 2200); };
    if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(txt).then(done, done); else done();
  });
  function buildCounter() { renderCuts(); renderPrep(); renderWhen(); setWeight(state.lbs); renderTicket(); }

  /* ---------- Glides: seamless infinite marquees, no controls; pause on hover, focus or touch ---------- */
  $$('[data-glide]').forEach(function (g) {
    var track = $('.glide-track', g);
    if (!reduce) {
      $$(':scope > li', track).forEach(function (li) {
        var c = li.cloneNode(true); c.setAttribute('aria-hidden', 'true');
        $$('img', c).forEach(function (im) { im.alt = ''; im.removeAttribute('data-en-alt'); });
        $$('[data-en]', c).forEach(function (el) { el.removeAttribute('data-en'); });
        c.classList.add('is-clone'); track.appendChild(c);
      });
      var w = track.scrollWidth / 2; track.style.setProperty('--dur', Math.max(30, w / 38) + 's');
    }
    var t = 0;
    g.addEventListener('touchstart', function () { g.classList.add('is-paused'); clearTimeout(t); }, { passive: true });
    g.addEventListener('touchend', function () { t = setTimeout(function () { g.classList.remove('is-paused'); }, 3500); }, { passive: true });
  });
  // keep clones in the current language
  function syncClones() {
    $$('[data-glide] .glide-track').forEach(function (track) {
      var items = $$(':scope > li:not(.is-clone)', track), clones = $$(':scope > li.is-clone', track);
      clones.forEach(function (c, i) { if (items[i]) { var n = items[i].cloneNode(true); n.setAttribute('aria-hidden', 'true'); n.classList.add('is-clone'); $$('img', n).forEach(function (im) { im.alt = ''; }); $$('[data-en]', n).forEach(function (el) { el.removeAttribute('data-en'); }); track.replaceChild(n, c); } });
    });
  }

  /* ---------- FAQ: 3 on phone, 5 on desktop, then More / Fewer ---------- */
  var list = $('[data-faq]'), more = list && $('.faq-more', list), qs = list ? $$('.q', list).filter(function (q) { return !q.classList.contains('owner-note') || doc.classList.contains('show-notes'); }) : [], mq = window.matchMedia('(min-width: 761px)');
  function layoutFaq() {
    if (!list || list.classList.contains('show-all')) return;
    var n = mq.matches ? 5 : 3;
    qs.forEach(function (q, i) { q.classList.toggle('is-extra', i >= n); });
    more.hidden = qs.length <= n;
  }
  function faqLabel() {
    if (!more) return; var open = list.classList.contains('show-all');
    $('.fm-t', more).textContent = open ? T[lang].fewer : T[lang].more;
    $('.fm-i', more).textContent = open ? '−' : '+';
  }
  if (list) {
    layoutFaq(); mq.addEventListener('change', layoutFaq);
    more.addEventListener('click', function () {
      var open = !list.classList.contains('show-all');
      list.classList.toggle('show-all', open); more.setAttribute('aria-expanded', String(open)); faqLabel();
      if (open) { var first = $('.q.is-extra summary', list); if (first) first.focus(); }
      else { layoutFaq(); more.focus(); list.scrollIntoView({ block: 'nearest', behavior: reduce ? 'auto' : 'smooth' }); }
    });
  }

  /* ---------- Reveals: alternate left / right ---------- */
  if (!reduce && 'IntersectionObserver' in window) {
    var els = $$('.vt-head, .d, .ct-head, .tq-copy, .ev-head, .ev, .hours-card, .map-card, .rv-head, .faq-side, .q');
    els.forEach(function (el, i) { el.classList.add('rv-in'); if (i % 2) el.classList.add('rv-r'); });
    var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }); }, { rootMargin: '0px 0px -6% 0px', threshold: .06 });
    els.forEach(function (el) { io.observe(el); });
  }

  /* ---------- Start ---------- */
  var saved = null; try { saved = localStorage.getItem('ag-lang'); } catch (e) {}
  var q = /[?&]lang=(en|es)/.exec(location.search);
  if (q) saved = q[1];
  setLang(saved || 'es', false);
  syncClones();
  setInterval(paintHours, 60000);
  document.addEventListener('ag:langsync', syncClones);
  $$('.lang-btn').forEach(function (b) { b.addEventListener('click', syncClones); });
})();
