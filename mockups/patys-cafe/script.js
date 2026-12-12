// Paty's Café mockup: header state, phone menu, the order slip (shared across pages), latte builder,
// order-ahead page, story flip cards, open-now chip, FAQ "More questions", Text us card, menu-page section chips.
(function () {
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return [].slice.call((r || document).querySelectorAll(s)); };
  var money = function (n) { return '$' + n.toFixed(2); };
  // EN / ES: i18n.js swaps the HTML copy; strings built here read the language through L() and redraw via I.on()
  var I = window.CWI18N || { lang: 'en', on: function () {} };
  function L(en, es) { return I.lang === 'es' ? es : en; }
  var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };

  // header shadow once the page scrolls
  var hdr = document.getElementById('hdr');
  var onScroll = function () { if (hdr) hdr.classList.toggle('is-scrolled', window.scrollY > 8); };
  window.addEventListener('scroll', onScroll, { passive: true }); onScroll();

  // ---------- phone menu: opens with a drop + fade, closes with the same motion reversed ----------
  var mbtn = $('.menu-btn'), mnav = document.getElementById('mnav');
  if (mbtn && mnav) {
    var closeT = null;
    var setMenu = function (open) {
      mbtn.setAttribute('aria-expanded', String(open));
      document.body.style.overflow = open ? 'hidden' : '';
      clearTimeout(closeT);
      if (open) {
        mnav.hidden = false;
        void mnav.offsetWidth; // start from the closed pose
        mnav.classList.add('is-open');
        var f = mnav.querySelector('a'); if (f) f.focus({ preventScroll: true });
      } else {
        mnav.classList.remove('is-open');
        if (reduce.matches) mnav.hidden = true;
        else closeT = setTimeout(function () { mnav.hidden = true; }, 380);
      }
    };
    mbtn.addEventListener('click', function () { setMenu(mbtn.getAttribute('aria-expanded') !== 'true'); });
    mnav.addEventListener('click', function (e) { if (e.target.closest('a')) setMenu(false); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && mbtn.getAttribute('aria-expanded') === 'true') { setMenu(false); mbtn.focus(); } });
    window.matchMedia('(min-width: 960px)').addEventListener('change', function (e) { if (e.matches) setMenu(false); });
  }

  // ---------- the order slip, kept in localStorage so every page shares it ----------
  var MENU = window.PATY_MENU || [];
  var byId = {}; MENU.forEach(function (d) { byId[d.id] = d; });
  var KEY = 'patys-slip-v1';
  var slip = [];
  try { slip = JSON.parse(localStorage.getItem(KEY)) || []; } catch (e) { slip = []; }
  slip = slip.filter(function (l) { return !MENU.length || byId[l.id]; });
  var listeners = [];
  function save() { try { localStorage.setItem(KEY, JSON.stringify(slip)); } catch (e) {} counts(); listeners.forEach(function (f) { f(); }); }
  function count() { return slip.reduce(function (n, l) { return n + l.qty; }, 0); }
  function counts() {
    var n = count();
    $$('[data-ocount]').forEach(function (el) { el.hidden = !n; el.textContent = n; el.setAttribute('aria-label', L(n + (n === 1 ? ' item' : ' items') + ' on your slip', n + (n === 1 ? ' platillo' : ' platillos') + ' en tu nota')); });
  }
  function linePrice(l) { var d = byId[l.id]; if (!d) return 0; return (l.size === 'l' && d.l ? d.l : d.s) * l.qty; }
  function lineLabel(l) {
    var d = byId[l.id]; if (!d) return '';
    var bits = [];
    if (d.temp) bits.push(l.temp === 'hot' ? L('Hot', 'Caliente') : L('Iced', 'Helado'));
    if (d.l) bits.push(l.size === 'l' ? L('Large', 'Grande') : L('Small', 'Chico'));
    return bits.join(', ');
  }
  function addItem(id, opts) {
    var d = byId[id]; if (!d) return;
    opts = opts || {};
    var size = d.l ? (opts.size || 'l') : null;
    var temp = d.temp ? (opts.temp || 'iced') : null;
    var hit = slip.filter(function (l) { return l.id === id && l.size === size && l.temp === temp; })[0];
    if (hit) hit.qty = Math.min(hit.qty + 1, 20);
    else slip.push({ k: id + '-' + Date.now().toString(36), id: id, size: size, temp: temp, qty: 1 });
    save();
    toast(d.name + (lineLabel({ id: id, size: size, temp: temp }) ? ' (' + lineLabel({ id: id, size: size, temp: temp }).toLowerCase() + ')' : '') + L(' is on your slip.', ' ya está en tu nota.'));
  }
  window.PatySlip = { add: addItem };
  counts(); I.on(counts);

  // toast: bottom-left, clear of the Text us button
  var toastEl = null, toastT = null;
  function toast(msg) {
    if (!toastEl) {
      toastEl = document.createElement('div'); toastEl.className = 'toast'; toastEl.setAttribute('role', 'status'); toastEl.setAttribute('aria-live', 'polite');
      document.body.appendChild(toastEl);
    }
    var onOrder = document.body.classList.contains('pg-order');
    toastEl.innerHTML = '<svg aria-hidden="true" viewBox="0 0 24 24"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg><span>' + esc(msg) + '</span>' + (onOrder ? '' : '<a href="order.html">' + L('See slip', 'Ver nota') + '</a>');
    toastEl.classList.remove('is-on'); void toastEl.offsetWidth; toastEl.classList.add('is-on');
    clearTimeout(toastT); toastT = setTimeout(function () { toastEl.classList.remove('is-on'); }, 3600);
  }

  // any [data-add] button (menu cards, story flip cards)
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-add]'); if (!b) return;
    e.preventDefault(); e.stopPropagation();
    addItem(b.getAttribute('data-add'));
    b.classList.add('is-added'); clearTimeout(b._t); b._t = setTimeout(function () { b.classList.remove('is-added'); }, 1600);
  });

  // ---------- latte builder (home) ----------
  var form = document.getElementById('build');
  var dataEl = document.getElementById('builder-data');
  if (form && dataEl) {
    var drinks = JSON.parse(dataEl.textContent);
    var bId = {}; drinks.forEach(function (d) { bId[d.id] = d; });
    var cup = document.getElementById('cup'), photo = document.getElementById('cup-photo');
    var sum = document.getElementById('sum'), price = document.getElementById('price');
    var link = document.getElementById('order-it'), note = document.getElementById('order-note');
    var stepTemp = document.getElementById('step-temp'), served = document.getElementById('served');
    var ozS = document.getElementById('oz-s'), ozL = document.getElementById('oz-l');
    var last = null;
    var val = function (n) { var el = form.querySelector('input[name="' + n + '"]:checked'); return el ? el.value : null; };
    function update(e) {
      var d = bId[val('flavor')]; if (!d) return;
      var temp = d.hot ? val('temp') : 'iced', size = val('size');
      stepTemp.hidden = !d.hot; served.hidden = d.hot;
      var oz = temp === 'hot' ? [12, 16] : [16, 20];
      ozS.textContent = oz[0] + ' oz · ' + money(d.s); ozL.textContent = oz[1] + ' oz · ' + money(d.l);
      cup.dataset.temp = temp; cup.dataset.size = size;
      cup.style.setProperty('--c1', d.c[0]); cup.style.setProperty('--c2', d.c[1]); cup.style.setProperty('--c3', d.c[2]);
      var T = temp === 'hot' ? 'Hot' : 'Iced', S = size === 'l' ? 'Large' : 'Small';
      var Tes = temp === 'hot' ? 'caliente' : 'helado', Ses = size === 'l' ? 'grande' : 'chico';
      sum.textContent = L(T + ' ' + d.name + ', ' + S.toLowerCase(), d.name + ' ' + Tes + ', ' + Ses) + ' (' + (size === 'l' ? oz[1] : oz[0]) + ' oz)';
      price.textContent = money(size === 'l' ? d.l : d.s);
      link.href = d.url;
      note.innerHTML = L('Square opens this drink. Choose ' + (d.hot ? '<strong>' + T + '</strong> and ' : '') + '<strong>' + S + '</strong> there, then check out with card, Apple Pay, Google Pay or Cash App.',
        'Square abre esta bebida. Elige ' + (d.hot ? '<strong>' + T + '</strong> (' + Tes + ') y ' : '') + '<strong>' + S + '</strong> (' + Ses + ') ahí, y paga con tarjeta, Apple Pay, Google Pay o Cash App.');
      if (photo && photo.getAttribute('src') !== 'images/' + d.img) { photo.src = 'images/' + d.img; }
      if (photo) photo.alt = L('Paty’s Café ' + d.name, d.name + ' de Paty’s Café');
      var key = d.id + temp;
      if (e && key !== last && !reduce.matches) { cup.classList.remove('is-pouring'); void cup.getBoundingClientRect(); cup.classList.add('is-pouring'); }
      last = key;
    }
    form.addEventListener('change', update);
    form.addEventListener('submit', function (e) { e.preventDefault(); window.open(link.href, '_blank', 'noopener'); });
    update(); I.on(function () { update(); });
    var badd = document.getElementById('builder-add'), blink = document.getElementById('builder-slip-link');
    if (badd) badd.addEventListener('click', function () {
      var d = bId[val('flavor')]; if (!d) return;
      addItem(d.id, { size: val('size'), temp: d.hot ? val('temp') : 'iced' });
      if (!reduce.matches) { cup.classList.remove('is-slipping'); void cup.getBoundingClientRect(); cup.classList.add('is-slipping'); }
      badd.classList.add('is-added'); setTimeout(function () { badd.classList.remove('is-added'); }, 1600);
      if (blink) blink.hidden = false;
    });
  }

  // ---------- order-ahead page ----------
  var plist = document.getElementById('plist');
  if (plist && MENU.length) {
    var psearch = document.getElementById('psearch'), ptabs = document.getElementById('ptabs'), pempty = document.getElementById('pempty');
    var sec = window.matchMedia('(max-width: 999px)').matches ? 'lattes' : 'all';
    $$('button', ptabs).forEach(function (x) { x.setAttribute('aria-pressed', String(x.getAttribute('data-sec') === sec)); });
    var SEC_EN = { lattes: 'Specialty latte', seasonal: 'Seasonal latte', coffee: 'Coffee', frozen: 'Frappe & smoothie', pancakes: 'Pancakes', food: 'Breakfast & food', drinks: 'Drinks' };
    var SEC_ES = { lattes: 'Latte especial', seasonal: 'Latte de temporada', coffee: 'Café', frozen: 'Frappé y smoothie', pancakes: 'Hotcakes', food: 'Desayuno y comida', drinks: 'Bebidas' };
    var SEC = {}; function setSec() { var src = I.lang === 'es' ? SEC_ES : SEC_EN; for (var k in src) SEC[k] = src[k]; } setSec();
    function renderPicker() {
      var q = (psearch.value || '').trim().toLowerCase();
      var items = MENU.filter(function (d) { return q ? (d.name + ' ' + SEC_EN[d.sec] + ' ' + SEC_ES[d.sec] + ' ' + d.id).toLowerCase().indexOf(q) > -1 : (sec === 'all' || d.sec === sec); });
      ptabs.classList.toggle('is-searching', !!q);
      var plabel = document.getElementById('plabel');
      if (plabel) { plabel.hidden = !q; plabel.textContent = L('All results for “' + psearch.value.trim() + '” · ' + items.length + (items.length === 1 ? ' item' : ' items'), 'Todos los resultados para “' + psearch.value.trim() + '” · ' + items.length + (items.length === 1 ? ' platillo' : ' platillos')); }
      plist.innerHTML = items.map(function (d) {
        return '<li class="pitem"><img src="images/' + d.img + '" width="400" height="400" alt="" loading="lazy" decoding="async">' +
          '<span class="pitem__t"><b>' + esc(d.name) + '</b><small>' + SEC[d.sec] + '</small></span>' +
          '<span class="pitem__p">' + money(d.s) + (d.l ? ' / ' + money(d.l) : '') + '</span>' +
          '<button type="button" class="pitem__add" data-add="' + d.id + '" aria-label="' + L('Add ' + esc(d.name) + ' to your slip', 'Agregar ' + esc(d.name) + ' a tu nota') + '"><svg aria-hidden="true" viewBox="0 0 24 24"><path class="pl" d="M12 6v12M6 12h12"/><path class="ck" d="m6.5 12.5 3.5 3.5 7.5-8"/></svg></button></li>';
      }).join('');
      pempty.hidden = items.length > 0;
    }
    psearch.addEventListener('input', renderPicker);
    ptabs.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return;
      sec = b.getAttribute('data-sec'); psearch.value = '';
      $$('button', ptabs).forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); });
      renderPicker();
    });
    renderPicker();
    I.on(function () { setSec(); renderPicker(); });

    var lines = document.getElementById('slip-lines'), empty = document.getElementById('slip-empty'), ssum = document.getElementById('slip-sum');
    var quick = document.getElementById('slip-quick');
    quick.innerHTML = ['hello-kitty-latte', 'dub-i-latte', 'hello-kitty-pancakes', 'tamal-1-'].filter(function (id) { return byId[id]; }).map(function (id) {
      return '<button type="button" class="qchip" data-add="' + id + '"><img src="images/' + byId[id].img + '" alt="" width="40" height="40">' + esc(byId[id].name) + '</button>';
    }).join('');
    function seg(l, name, opts, label) {
      return '<div class="lseg" role="group" aria-label="' + (label || name) + '">' + opts.map(function (o) {
        return '<button type="button" data-k="' + l.k + '" data-set="' + name.toLowerCase() + '" data-v="' + o[0] + '" aria-pressed="' + (l[name.toLowerCase()] === o[0]) + '">' + o[1] + '</button>';
      }).join('') + '</div>';
    }
    function renderSlip() {
      var anyNew = false;
      lines.innerHTML = slip.map(function (l) {
        var d = byId[l.id];
        var opts = '';
        if (d.temp) opts += seg(l, 'Temp', [['hot', L('Hot', 'Caliente')], ['iced', L('Iced', 'Helado')]], L('Temp', 'Temperatura'));
        if (d.l) opts += seg(l, 'Size', [['s', L('Small', 'Chico') + ' · ' + money(d.s)], ['l', L('Large', 'Grande') + ' · ' + money(d.l)]], L('Size', 'Tamaño'));
        if (d.iced) opts += '<span class="lnote">' + L('Made iced', 'Se hace helado') + '</span>';
        return '<li class="sline" data-k="' + l.k + '"><img src="images/' + d.img + '" alt="" width="400" height="400">' +
          '<div class="sline__main"><div class="sline__top"><b>' + esc(d.name) + '</b><span class="sline__p">' + money(linePrice(l)) + '</span></div>' +
          (opts ? '<div class="sline__opts">' + opts + '</div>' : '') +
          '<div class="sline__qty"><div class="qty" role="group" aria-label="' + L('Quantity of ', 'Cantidad de ') + esc(d.name) + '"><button type="button" data-k="' + l.k + '" data-q="-1" aria-label="' + L('One less', 'Uno menos') + '">−</button><output>' + l.qty + '</output><button type="button" data-k="' + l.k + '" data-q="1" aria-label="' + L('One more', 'Uno más') + '">+</button></div>' +
          '<button type="button" class="sline__rm" data-k="' + l.k + '" data-rm>' + L('Remove', 'Quitar') + '</button></div></div></li>';
      }).join('');
      empty.hidden = slip.length > 0;
      var t = slip.reduce(function (n, l) { return n + linePrice(l); }, 0);
      ssum.textContent = money(t);
      var pj = document.getElementById('pjump-n'); if (pj) { var n = count(); pj.textContent = n ? n + (n === 1 ? L(' item', ' platillo') : L(' items', ' platillos')) + ' · ' + money(t) : L('is empty', 'está vacía'); }
      document.getElementById('slip').classList.toggle('has-lines', slip.length > 0);
      if (slip.length) document.getElementById('err-slip').hidden = true;
    }
    lines.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return;
      var l = slip.filter(function (x) { return x.k === b.getAttribute('data-k'); })[0]; if (!l) return;
      if (b.hasAttribute('data-rm')) slip = slip.filter(function (x) { return x !== l; });
      else if (b.hasAttribute('data-q')) { l.qty += +b.getAttribute('data-q'); if (l.qty < 1) slip = slip.filter(function (x) { return x !== l; }); if (l.qty > 20) l.qty = 20; }
      else if (b.hasAttribute('data-set')) l[b.getAttribute('data-set')] = b.getAttribute('data-v');
      var focusSel = b.hasAttribute('data-rm') ? null : '[data-k="' + l.k + '"][' + (b.hasAttribute('data-q') ? 'data-q="' + b.getAttribute('data-q') + '"' : 'data-set="' + b.getAttribute('data-set') + '"][data-v="' + b.getAttribute('data-v') + '"') + ']';
      save();
      var nf = focusSel && lines.querySelector(focusSel); if (nf) nf.focus(); else if (!slip.length) document.getElementById('psearch').focus();
    });
    listeners.push(renderSlip);
    renderSlip(); I.on(renderSlip);

    // form
    var of = document.getElementById('oform'), conf = document.getElementById('oconf');
    var fields = [
      { el: document.getElementById('o-name'), err: document.getElementById('e-name'), ok: function (v) { return v.trim().length > 0; } },
      { el: document.getElementById('o-email'), err: document.getElementById('e-email'), ok: function (v) { return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim()); } },
      { el: document.getElementById('o-when'), err: document.getElementById('e-when'), ok: function (v) { return v.trim().length > 1; } }
    ];
    function check(f) { var good = f.ok(f.el.value); f.err.hidden = good; f.el.setAttribute('aria-invalid', String(!good)); f.el.closest('.field').classList.toggle('is-bad', !good); return good; }
    fields.forEach(function (f) {
      f.el.addEventListener('blur', function () { if (f.el.value) check(f); });
      f.el.addEventListener('input', function () { if (f.el.getAttribute('aria-invalid') === 'true') check(f); });
    });
    var confState = null;
    function paintConf() {
      if (!confState) return;
      document.getElementById('c-name').textContent = confState.name;
      document.getElementById('c-when').textContent = confState.when;
      document.getElementById('c-phone').textContent = confState.phone ? L(' or a text to ', ' o por texto al ') + confState.phone : '';
      var total = confState.snap.reduce(function (n, l) { return n + linePrice(l); }, 0);
      document.getElementById('c-lines').innerHTML = confState.snap.map(function (l) {
        return '<li><span>' + l.qty + ' × ' + esc(byId[l.id].name) + (lineLabel(l) ? ' <small>' + lineLabel(l) + '</small>' : '') + '</span><b>' + money(linePrice(l)) + '</b></li>';
      }).join('') + '<li class="oconf__sum"><span>' + L('Subtotal before tax', 'Subtotal antes de impuestos') + '</span><b>' + money(total) + '</b></li>';
      var body = L('Hi Paty’s Café! Order for ', '¡Hola Paty’s Café! Pedido para ') + confState.name + L(', pickup ', ', para recoger ') + confState.when + ': ' + confState.snap.map(function (l) { return l.qty + ' ' + byId[l.id].name + (lineLabel(l) ? ' (' + lineLabel(l).toLowerCase() + ')' : ''); }).join(', ') + '.';
      document.getElementById('c-sms').href = 'sms:+17044491257?&body=' + encodeURIComponent(body);
    }
    I.on(paintConf);
    of.addEventListener('submit', function (e) {
      e.preventDefault();
      var bad = fields.filter(function (f) { return !check(f); });
      var eslip = document.getElementById('err-slip'); eslip.hidden = slip.length > 0;
      if (!slip.length) { document.getElementById('psearch').focus(); return; }
      if (bad.length) { bad[0].el.focus(); return; }
      // build the confirmation; nothing is sent anywhere
      var name = fields[0].el.value.trim(), when = fields[2].el.value.trim(), phone = document.getElementById('o-phone').value.trim();
      document.getElementById('c-name').textContent = name;
      document.getElementById('c-when').textContent = when;
      confState = { name: name, when: when, phone: phone, snap: slip.map(function (l) { return { id: l.id, qty: l.qty, size: l.size, temp: l.temp }; }) };
      paintConf();
      of.hidden = true; conf.hidden = false;
      conf.classList.remove('is-in'); void conf.offsetWidth; conf.classList.add('is-in');
      conf.focus({ preventScroll: true });
      conf.scrollIntoView({ behavior: reduce.matches ? 'auto' : 'smooth', block: 'center' });
    });
    document.getElementById('c-again').addEventListener('click', function () {
      slip = []; save(); of.reset(); fields.forEach(function (f) { f.err.hidden = true; f.el.removeAttribute('aria-invalid'); f.el.closest('.field').classList.remove('is-bad'); });
      conf.hidden = true; of.hidden = false; document.getElementById('psearch').focus();
    });
  }

  // ---------- story: flip cards (hover on desktop, tap/keys everywhere) ----------
  $$('.flip').forEach(function (card) {
    var btn = $('.flip__btn', card);
    var set = function (on) { card.classList.toggle('is-flipped', on); btn.setAttribute('aria-expanded', String(on)); };
    var hoverAt = 0;
    btn.addEventListener('click', function () { if (Date.now() - hoverAt < 600) return; set(!card.classList.contains('is-flipped')); });
    if (window.matchMedia('(hover: hover)').matches) {
      card.addEventListener('mouseenter', function () { hoverAt = Date.now(); set(true); });
      card.addEventListener('mouseleave', function () { set(false); });
    }
  });

  // ---------- open-now chip + today's row (Kannapolis time, 7:30am to 3pm every day) ----------
  var opens = $$('[data-open]'), week = document.getElementById('week');
  if (opens.length || week) {
    var now = new Date(new Date().toLocaleString('en-US', { timeZone: 'America/New_York' }));
    var mins = now.getHours() * 60 + now.getMinutes(), day = now.getDay();
    var open = mins >= 450 && mins < 900;
    function openMsg() {
      return open ? (900 - mins <= 45 ? L('Open now · closing soon, at 3pm', 'Abierto ahora · cierra pronto, a las 3pm') : L('Open now · until 3pm today', 'Abierto ahora · hasta las 3pm hoy'))
        : (mins < 450 ? L('Closed now · opens at 7:30am today', 'Cerrado ahora · abre hoy a las 7:30am') : L('Closed now · opens at 7:30am tomorrow', 'Cerrado ahora · abre mañana a las 7:30am'));
    }
    opens.forEach(function (el) { el.textContent = openMsg(); el.classList.add(open ? 'is-open' : 'is-closed'); });
    I.on(function () { opens.forEach(function (el) { el.textContent = openMsg(); }); document.querySelectorAll('.rv--closed img').forEach(function (im) { im.alt = L('Cerrado: closed now', 'Cerrado ahora'); }); });
    // the hanging sign says HOLA only while open; closed, it becomes a static CERRADO sign (Rive never starts for it)
    if (!open) document.querySelectorAll('.rv[data-rv="Sign"]').forEach(function (el) {
      el.removeAttribute('data-rv'); el.classList.add('rv--closed');
      var im = el.querySelector('img'); im.src = 'rive/poster-sign-closed.svg'; im.alt = L('Cerrado: closed now', 'Cerrado ahora');
      var cv = el.querySelector('canvas'); if (cv) cv.remove();
      var sw = el.querySelector('.sign-word'); if (sw) sw.textContent = 'CERRADO';
    });
    if (week) {
      var tr = week.querySelector('tr[data-d="' + day + '"]');
      if (tr) {
        tr.classList.add('is-today');
        var paintToday = function () {
          var th = tr.querySelector('th'), old = th.querySelector('.today');
          if (th.firstChild && th.firstChild.nodeType === 3 && !/\s$/.test(th.firstChild.textContent)) th.firstChild.textContent += ' ';
          if (!old) { th.firstChild.after(Object.assign(document.createElement('span'), { className: 'today' })); old = th.querySelector('.today'); }
          old.textContent = L('Today', 'Hoy');
        };
        paintToday(); I.on(paintToday);
      }
    }
  }

  // ---------- FAQ: 3 on phone, 5 on desktop, then "More questions" <-> "Fewer questions" ----------
  // Counts only the questions on show: an .owner-note item is skipped unless ?notes=1 has set html.show-notes.
  var list = document.getElementById('faq-list'), more = document.getElementById('faq-more');
  if (list && more) {
    var wide = window.matchMedia('(min-width: 900px)'), notes = document.documentElement.classList.contains('show-notes');
    var shown = function () { return $$('details', list).filter(function (d) { return notes || !d.classList.contains('owner-note'); }); };
    var setMoreText = function (open) {
      var en = open ? 'Fewer questions' : 'More questions', es = open ? 'Menos preguntas' : 'Más preguntas';
      more.setAttribute('data-en', en); more.setAttribute('data-es', es); more.textContent = L(en, es);
    };
    var mark = function () {
      var keep = wide.matches ? 5 : 3, items = shown();
      items.forEach(function (d, i) { d.classList.toggle('is-over', i >= keep); });
      list.classList.add('is-counted');
      more.hidden = items.length <= keep;
    };
    var setOpen = function (open, byUser) {
      list.classList.toggle('is-short', !open);
      more.setAttribute('aria-expanded', String(open));
      setMoreText(open);
      if (!open && byUser) {
        $$('details.is-over', list).forEach(function (d) { d.open = false; });
        var r = more.getBoundingClientRect();
        if (r.top < 80 || r.bottom > window.innerHeight) more.scrollIntoView({ block: 'center' });
      }
    };
    mark(); setOpen(false);
    if (wide.addEventListener) wide.addEventListener('change', mark);
    more.addEventListener('click', function () { setOpen(more.getAttribute('aria-expanded') !== 'true', true); });
  }

  // ---------- Text us (desktop card with number + copy) ----------
  var tbtn = $('.textus__btn.is-desk'), card = document.getElementById('textus-card');
  if (tbtn && card) {
    var setCard = function (open) { tbtn.setAttribute('aria-expanded', String(open)); card.hidden = !open; };
    tbtn.addEventListener('click', function () { setCard(card.hidden); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !card.hidden) { setCard(false); tbtn.focus(); } });
    document.addEventListener('click', function (e) { if (!card.hidden && !e.target.closest('#textus')) setCard(false); });
    var copy = card.querySelector('[data-copy]'), status = card.querySelector('.textus__status');
    copy.addEventListener('click', function () {
      var num = copy.getAttribute('data-copy');
      var done = function () { status.textContent = L('Copied ', 'Copiado ') + num; };
      if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(num).then(done, function () { status.textContent = L('Number: ', 'Número: ') + num; });
      else { var t = document.createElement('textarea'); t.value = num; document.body.appendChild(t); t.select(); try { document.execCommand('copy'); done(); } catch (err) { status.textContent = L('Number: ', 'Número: ') + num; } t.remove(); }
    });
  }

  // ---------- menu page: highlight the section chip in view ----------
  var chips = $$('.jump a');
  if (chips.length && 'IntersectionObserver' in window) {
    var map = {}; chips.forEach(function (a) { map[a.getAttribute('href').slice(1)] = a; });
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (!e.isIntersecting) return;
        chips.forEach(function (a) { a.classList.remove('is-on'); a.removeAttribute('aria-current'); });
        var a = map[e.target.id]; if (!a) return;
        a.classList.add('is-on'); a.setAttribute('aria-current', 'true');
        var bar = a.closest('ul'); bar.scrollTo({ left: a.offsetLeft - 16, behavior: reduce.matches ? 'auto' : 'smooth' });
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    Object.keys(map).forEach(function (id) { var s = document.getElementById(id); if (s) io.observe(s); });
  }
})();
