// Paty's Café mockup: header state, phone menu, the order slip (shared across pages), latte builder,
// order-ahead page, story flip cards, open-now chip, FAQ "More questions", Text us card, menu-page section chips.
(function () {
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return [].slice.call((r || document).querySelectorAll(s)); };
  var money = function (n) { return '$' + n.toFixed(2); };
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
    $$('[data-ocount]').forEach(function (el) { el.hidden = !n; el.textContent = n; el.setAttribute('aria-label', n + (n === 1 ? ' item' : ' items') + ' on your slip'); });
  }
  function linePrice(l) { var d = byId[l.id]; if (!d) return 0; return (l.size === 'l' && d.l ? d.l : d.s) * l.qty; }
  function lineLabel(l) {
    var d = byId[l.id]; if (!d) return '';
    var bits = [];
    if (d.temp) bits.push(l.temp === 'hot' ? 'Hot' : 'Iced');
    if (d.l) bits.push(l.size === 'l' ? 'Large' : 'Small');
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
    toast(d.name + (lineLabel({ id: id, size: size, temp: temp }) ? ' (' + lineLabel({ id: id, size: size, temp: temp }).toLowerCase() + ')' : '') + ' is on your slip.');
  }
  window.PatySlip = { add: addItem };
  counts();

  // toast: bottom-left, clear of the Text us button
  var toastEl = null, toastT = null;
  function toast(msg) {
    if (!toastEl) {
      toastEl = document.createElement('div'); toastEl.className = 'toast'; toastEl.setAttribute('role', 'status'); toastEl.setAttribute('aria-live', 'polite');
      document.body.appendChild(toastEl);
    }
    var onOrder = document.body.classList.contains('pg-order');
    toastEl.innerHTML = '<svg aria-hidden="true" viewBox="0 0 24 24"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg><span>' + esc(msg) + '</span>' + (onOrder ? '' : '<a href="order.html">See slip</a>');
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
      sum.textContent = T + ' ' + d.name + ', ' + S.toLowerCase() + ' (' + (size === 'l' ? oz[1] : oz[0]) + ' oz)';
      price.textContent = money(size === 'l' ? d.l : d.s);
      link.href = d.url;
      note.innerHTML = 'Square opens this drink. Choose ' + (d.hot ? '<strong>' + T + '</strong> and ' : '') + '<strong>' + S + '</strong> there, then check out with card, Apple Pay, Google Pay or Cash App.';
      if (photo && photo.getAttribute('src') !== 'images/' + d.img) { photo.src = 'images/' + d.img; photo.alt = 'Paty’s Café ' + d.name; }
      var key = d.id + temp;
      if (e && key !== last && !reduce.matches) { cup.classList.remove('is-pouring'); void cup.getBoundingClientRect(); cup.classList.add('is-pouring'); }
      last = key;
    }
    form.addEventListener('change', update);
    form.addEventListener('submit', function (e) { e.preventDefault(); window.open(link.href, '_blank', 'noopener'); });
    update();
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
    var SEC = { lattes: 'Specialty latte', seasonal: 'Seasonal latte', coffee: 'Coffee', frozen: 'Frappe & smoothie', pancakes: 'Pancakes', food: 'Breakfast & food', drinks: 'Drinks' };
    function renderPicker() {
      var q = (psearch.value || '').trim().toLowerCase();
      var items = MENU.filter(function (d) { return q ? (d.name + ' ' + SEC[d.sec] + ' ' + d.id).toLowerCase().indexOf(q) > -1 : (sec === 'all' || d.sec === sec); });
      ptabs.classList.toggle('is-searching', !!q);
      var plabel = document.getElementById('plabel');
      if (plabel) { plabel.hidden = !q; plabel.textContent = 'All results for “' + psearch.value.trim() + '” · ' + items.length + (items.length === 1 ? ' item' : ' items'); }
      plist.innerHTML = items.map(function (d) {
        return '<li class="pitem"><img src="images/' + d.img + '" width="400" height="400" alt="" loading="lazy" decoding="async">' +
          '<span class="pitem__t"><b>' + esc(d.name) + '</b><small>' + SEC[d.sec] + '</small></span>' +
          '<span class="pitem__p">' + money(d.s) + (d.l ? ' / ' + money(d.l) : '') + '</span>' +
          '<button type="button" class="pitem__add" data-add="' + d.id + '" aria-label="Add ' + esc(d.name) + ' to your slip"><svg aria-hidden="true" viewBox="0 0 24 24"><path class="pl" d="M12 6v12M6 12h12"/><path class="ck" d="m6.5 12.5 3.5 3.5 7.5-8"/></svg></button></li>';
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

    var lines = document.getElementById('slip-lines'), empty = document.getElementById('slip-empty'), ssum = document.getElementById('slip-sum');
    var quick = document.getElementById('slip-quick');
    quick.innerHTML = ['hello-kitty-latte', 'dub-i-latte', 'hello-kitty-pancakes', 'tamal-1-'].filter(function (id) { return byId[id]; }).map(function (id) {
      return '<button type="button" class="qchip" data-add="' + id + '"><img src="images/' + byId[id].img + '" alt="" width="40" height="40">' + esc(byId[id].name) + '</button>';
    }).join('');
    function seg(l, name, opts) {
      return '<div class="lseg" role="group" aria-label="' + name + '">' + opts.map(function (o) {
        return '<button type="button" data-k="' + l.k + '" data-set="' + name.toLowerCase() + '" data-v="' + o[0] + '" aria-pressed="' + (l[name.toLowerCase()] === o[0]) + '">' + o[1] + '</button>';
      }).join('') + '</div>';
    }
    function renderSlip() {
      var anyNew = false;
      lines.innerHTML = slip.map(function (l) {
        var d = byId[l.id];
        var opts = '';
        if (d.temp) opts += seg(l, 'Temp', [['hot', 'Hot'], ['iced', 'Iced']]);
        if (d.l) opts += seg(l, 'Size', [['s', 'Small · ' + money(d.s)], ['l', 'Large · ' + money(d.l)]]);
        if (d.iced) opts += '<span class="lnote">Made iced</span>';
        return '<li class="sline" data-k="' + l.k + '"><img src="images/' + d.img + '" alt="" width="400" height="400">' +
          '<div class="sline__main"><div class="sline__top"><b>' + esc(d.name) + '</b><span class="sline__p">' + money(linePrice(l)) + '</span></div>' +
          (opts ? '<div class="sline__opts">' + opts + '</div>' : '') +
          '<div class="sline__qty"><div class="qty" role="group" aria-label="Quantity of ' + esc(d.name) + '"><button type="button" data-k="' + l.k + '" data-q="-1" aria-label="One less">−</button><output>' + l.qty + '</output><button type="button" data-k="' + l.k + '" data-q="1" aria-label="One more">+</button></div>' +
          '<button type="button" class="sline__rm" data-k="' + l.k + '" data-rm>Remove</button></div></div></li>';
      }).join('');
      empty.hidden = slip.length > 0;
      var t = slip.reduce(function (n, l) { return n + linePrice(l); }, 0);
      ssum.textContent = money(t);
      var pj = document.getElementById('pjump-n'); if (pj) { var n = count(); pj.textContent = n ? n + (n === 1 ? ' item' : ' items') + ' · ' + money(t) : 'is empty'; }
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
    renderSlip();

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
      document.getElementById('c-phone').textContent = phone ? ' or a text to ' + phone : '';
      var total = slip.reduce(function (n, l) { return n + linePrice(l); }, 0);
      document.getElementById('c-lines').innerHTML = slip.map(function (l) {
        return '<li><span>' + l.qty + ' × ' + esc(byId[l.id].name) + (lineLabel(l) ? ' <small>' + lineLabel(l) + '</small>' : '') + '</span><b>' + money(linePrice(l)) + '</b></li>';
      }).join('') + '<li class="oconf__sum"><span>Subtotal before tax</span><b>' + money(total) + '</b></li>';
      var body = 'Hi Paty’s Café! Order for ' + name + ', pickup ' + when + ': ' + slip.map(function (l) { return l.qty + ' ' + byId[l.id].name + (lineLabel(l) ? ' (' + lineLabel(l).toLowerCase() + ')' : ''); }).join(', ') + '.';
      document.getElementById('c-sms').href = 'sms:+17044491257?&body=' + encodeURIComponent(body);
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
    var msg = open ? (900 - mins <= 45 ? 'Open now · closing soon, at 3pm' : 'Open now · until 3pm today')
      : (mins < 450 ? 'Closed now · opens at 7:30am today' : 'Closed now · opens at 7:30am tomorrow');
    opens.forEach(function (el) { el.textContent = msg; el.classList.add(open ? 'is-open' : 'is-closed'); });
    // the hanging sign says HOLA only while open; closed, it becomes a static CERRADO sign (Rive never starts for it)
    if (!open) document.querySelectorAll('.rv[data-rv="Sign"]').forEach(function (el) {
      el.removeAttribute('data-rv'); el.classList.add('rv--closed');
      var im = el.querySelector('img'); im.src = 'rive/poster-sign-closed.svg'; im.alt = 'Cerrado: closed now';
      var cv = el.querySelector('canvas'); if (cv) cv.remove();
    });
    if (week) { var tr = week.querySelector('tr[data-d="' + day + '"]'); if (tr) { tr.classList.add('is-today'); var th = tr.querySelector('th'); th.firstChild.after(Object.assign(document.createElement('span'), { className: 'today', textContent: 'Today' })); } }
  }

  // ---------- FAQ: 3 on phone, 5 on desktop, then "More questions" ----------
  var list = document.getElementById('faq-list'), more = document.getElementById('faq-more');
  if (list && more) {
    more.hidden = false;
    more.addEventListener('click', function () {
      var first = list.querySelectorAll('details')[window.matchMedia('(min-width: 900px)').matches ? 5 : 3];
      list.classList.remove('is-short'); more.hidden = true;
      if (first) first.querySelector('summary').focus();
    });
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
      var done = function () { status.textContent = 'Copied ' + num; };
      if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(num).then(done, function () { status.textContent = 'Number: ' + num; });
      else { var t = document.createElement('textarea'); t.value = num; document.body.appendChild(t); t.select(); try { document.execCommand('copy'); done(); } catch (err) { status.textContent = 'Number: ' + num; } t.remove(); }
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
