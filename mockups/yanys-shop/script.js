// Yany's Shop concept: menu, Square Text us widget, loteria draw, FAQ, shop filters, custom-order form, reveals.
(function () {
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return [].slice.call((r || document).querySelectorAll(s)); };
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var desktop = window.matchMedia('(min-width: 900px) and (hover: hover)');
  // EN / ES: i18n.js swaps the HTML copy; strings built here read the language through L() and redraw via I.on()
  var I = window.CWI18N || { lang: 'en', on: function () {} };
  function L(en, es) { return I.lang === 'es' ? es : en; }

  /* ---- menu ---- */
  var menuBtn = $('.menu-btn'), drawer = $('#drawer');
  if (menuBtn && drawer) {
    var mbUse = $('use', menuBtn), mbLabel = $('.mb-l', menuBtn);
    var setMenu = function (open) {
      drawer.classList.toggle('open', open);
      menuBtn.setAttribute('aria-expanded', open);
      if (mbUse) mbUse.setAttribute('href', open ? '#i-close' : '#i-menu');
      if (mbLabel) mbLabel.textContent = open ? L('Close', 'Cerrar') : L('Menu', 'Menú');
    };
    var paintMenu = function () { if (mbLabel) mbLabel.textContent = drawer.classList.contains('open') ? L('Close', 'Cerrar') : L('Menu', 'Menú'); };
    I.on(paintMenu); paintMenu();
    menuBtn.addEventListener('click', function () { setMenu(!drawer.classList.contains('open')); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && drawer.classList.contains('open')) { setMenu(false); menuBtn.focus(); } });
    $$('a', drawer).forEach(function (a) { a.addEventListener('click', function () { if (a.hash && a.pathname === location.pathname) setMenu(false); }); });
  }

  /* ---- Text us = Square's own Messages widget (the one on yanysshop.square.site).
         Nothing loads until a Text us button is pressed. The script is Square's public plugin,
         keyed to her Square location (seller key L9EV5KB111HBT). Without JS, or if Square fails
         to load within 10 s, the link opens her Square site in a new tab, where the same widget lives. ---- */
  var SELLER = 'L9EV5KB111HBT', SQ_SRC = 'https://conversations-production-f.squarecdn.com/v2/messages-plugin.js';
  var sq = null, sqState = 'idle', waiting = [], tbtn = $('#textus-btn');
  function sqOpen() {
    sq.show();
    // Square's dialog throws (setFocus on null) if openForm runs in the same tick as show
    setTimeout(function () { sq.openForm(); }, 120);
    var w = document.getElementById('textus'); if (w) w.classList.add('sq-open');  // Square's own pill replaces ours while open
    if (tbtn) tbtn.setAttribute('aria-expanded', 'true');
  }
  function loadSquare(onFail) {
    if (sqState === 'ready') return sqOpen();
    waiting.push(onFail);
    if (sqState === 'loading') return;
    sqState = 'loading';
    if (tbtn) tbtn.setAttribute('aria-busy', 'true');
    var fail = setTimeout(function () { sqState = 'idle'; var w = waiting; waiting = []; w.forEach(function (f) { f(); }); if (tbtn) tbtn.removeAttribute('aria-busy'); }, 10000);
    window.addEventListener('MessagesPluginReady', function () {
      clearTimeout(fail);
      try {
        sq = new window.MessagesPlugin({ color: '#A3195F', businessName: 'Yany\u2019s Shop' });
        // Square shows its own launcher pill while open; hide it again on close so only our button remains
        sq.addEventListener('FormClosed', function () {
          // let Square finish its own close (it refocuses its launcher) before hiding that launcher
          setTimeout(function () { sq.hide(); var w = document.getElementById('textus'); if (w) w.classList.remove('sq-open'); if (tbtn) { tbtn.setAttribute('aria-expanded', 'false'); tbtn.focus(); } }, 350);
        });
        sqState = 'ready'; waiting = []; if (tbtn) tbtn.removeAttribute('aria-busy');
        sqOpen();
      } catch (err) { sqState = 'idle'; var w = waiting; waiting = []; w.forEach(function (f) { f(); }); }
    }, { once: true });
    var sc = document.createElement('script');
    sc.id = 'sq-messages-plugin'; sc.src = SQ_SRC; sc.async = true;
    sc.dataset.autoShow = 'false'; sc.dataset.sellerKey = SELLER;
    document.body.appendChild(sc);
  }
  $$('[data-textus]').forEach(function (a) {
    a.addEventListener('click', function (e) {
      e.preventDefault();
      loadSquare(function () { window.open(a.href, '_blank', 'noopener'); });
    });
  });
  if (tbtn) tbtn.setAttribute('aria-expanded', 'false');
  var panel = null;

  /* ---- keep the floating Text us off other CTAs: tuck it while a CTA row or the footer is on screen,
         and on phones while scrolling down (it returns on scroll up) ---- */
  var tu = $('#textus');
  if (tu && 'IntersectionObserver' in window) {
    var seen = [], down = false, lastY = window.scrollY, over = false;
    var upd = function () { tu.classList.toggle('tucked', (seen.length > 0 || over || (down && !desktop.matches)) && !(panel && panel.classList.contains('open'))); };
    var cio = new IntersectionObserver(function (es) {
      es.forEach(function (e) { var i = seen.indexOf(e.target); if (e.isIntersecting && i < 0) seen.push(e.target); if (!e.isIntersecting && i > -1) seen.splice(i, 1); });
      upd();
    });
    $$('.hero-actions, .draw-row, .custom-actions, .contact-card, .order-form button[type=submit], .confirm, .alt-contact, .site-footer, .follow-strip').forEach(function (el) { cio.observe(el); });
    window.addEventListener('scroll', function () { var y = window.scrollY; if (Math.abs(y - lastY) > 12) { down = y > lastY && y > 300; lastY = y; upd(); } }, { passive: true });
    /* upgrade A (2026-12-13): on desktop, also tuck the pill while any page text sits under it, so it never covers words;
       it comes back in the gaps. The box is measured untucked (offset size + its fixed right/bottom), so the tuck can't flicker. */
    var cands = $$('main p, main h1, main h2, main h3, main h4, main li, main figcaption, main label, main summary, main span, main b, main small, main a, main dd, main dt, main td');
    var hitText = function (el, z) {
      var w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT), n, rg = document.createRange();
      while ((n = w.nextNode())) {
        if (!n.data.trim()) continue;
        rg.selectNodeContents(n);
        var rs = rg.getClientRects();
        for (var i = 0; i < rs.length; i++) { var q = rs[i]; if (q.width > 1 && q.height > 1 && q.left < z.R && q.right > z.L && q.top < z.B && q.bottom > z.T) return true; }
      }
      return false;
    };
    var chk = function () {
      var o = false;
      if (desktop.matches) {
        var cs = getComputedStyle(tu), R = window.innerWidth - parseFloat(cs.right), B = window.innerHeight - parseFloat(cs.bottom);
        var z = { L: R - tu.offsetWidth - 12, T: B - tu.offsetHeight - 12, R: R + 4, B: B + 4 };
        for (var i = 0; i < cands.length && !o; i++) {
          var r = cands[i].getBoundingClientRect();
          if (r.width > 1 && r.top < z.B && r.bottom > z.T && r.left < z.R && r.right > z.L) o = hitText(cands[i], z);
        }
      }
      if (o !== over) { over = o; upd(); }
    };
    I.on(function () { setTimeout(chk, 0); });
    var chkQ = false, chkT = 0;
    window.addEventListener('scroll', function () { if (!chkQ) { chkQ = true; requestAnimationFrame(function () { chkQ = false; chk(); }); } clearTimeout(chkT); chkT = setTimeout(chk, 700); }, { passive: true });  /* the late check catches cards that slide in on reveal */
    window.addEventListener('resize', chk); chk();
  }

  /* ---- loteria: draw a card ---- */
  var drawBtn = $('#draw-btn'), card = $('#caller-card'), tiles = $$('#tabla-list .tile');
  if (drawBtn && card && tiles.length) {
    drawBtn.hidden = false;
    var info = $('#called-info'), count = $('#tabla-count'), win = $('#loteria-win'), front = $('.face-front', card);
    var called = [], busy = false, lastT = null;
    var hint = $('#called-hint');
    function paintDraw() {
      if (hint) hint.textContent = L('Tap “Draw a card” to call the first one.', 'Toca “Sacar una carta” para cantar la primera.');
      count.textContent = L(called.length + ' of 9 called', called.length + ' de 9 cantadas');
      if (!called.length) { drawBtn.lastChild.textContent = L('Draw a card', 'Sacar una carta'); return; }
      count.textContent = L(called.length + ' of 9 called', called.length + ' de 9 cantadas');
      drawBtn.lastChild.textContent = called.length === tiles.length ? L('Shuffle and play again', 'Revolver y jugar otra vez') : L('Draw another card', 'Sacar otra carta');
      if (lastT) fillInfo(lastT);
    }
    function fillInfo(t) {
      var was = t.dataset.was ? '<s aria-hidden="true">' + t.dataset.was + '</s>' : '';
      info.innerHTML = '<p class="price">' + was + t.dataset.price + '</p>' +
        '<a class="textlink" href="' + t.href + '">' + L('Shop ' + t.dataset.title, 'Comprar ' + t.dataset.title) + ' <svg aria-hidden="true"><use href="#i-arrow"/></svg></a>' +
        '<p class="count">' + L('Card ' + t.dataset.n + ' called. ' + called.length + ' of 9 on the tabla.', 'Carta ' + t.dataset.n + ' cantada. ' + called.length + ' de 9 en la tabla.') + '</p>';
    }
    function pick() {
      var left = tiles.filter(function (t) { return called.indexOf(t) < 0; });
      if (!left.length) { called = []; tiles.forEach(function (t) { t.classList.remove('called', 'just-called'); }); win.classList.remove('show'); left = tiles.slice(); }
      return left[Math.floor(Math.random() * left.length)];
    }
    function fill(t) {
      $('[data-f="n"]', front).textContent = t.dataset.n;
      var img = $('[data-f="img"]', front); img.src = t.dataset.img; img.alt = '';
      $('[data-f="title"]', front).textContent = t.dataset.title;
      $('[data-f="name"]', front).textContent = t.dataset.name;
      lastT = t; fillInfo(t);
    }
    function mark(t) {
      tiles.forEach(function (x) { x.classList.remove('just-called'); });
      t.classList.add('called', 'just-called');
      count.textContent = L(called.length + ' of 9 called', called.length + ' de 9 cantadas');
      if (called.length === tiles.length) { win.classList.add('show'); drawBtn.lastChild.textContent = L('Shuffle and play again', 'Revolver y jugar otra vez'); }
      else drawBtn.lastChild.textContent = L('Draw another card', 'Sacar otra carta');
      document.dispatchEvent(new CustomEvent('yany:draw'));
    }
    paintDraw(); I.on(paintDraw);
    drawBtn.addEventListener('click', function () {
      if (busy) return;
      var t = pick(); called.push(t);
      if (reduce || !card.classList.contains('flipped')) {
        fill(t); card.classList.add('flipped'); mark(t); return;
      }
      // flip back to the deck, swap the face, flip forward again
      busy = true; card.classList.remove('flipped');
      setTimeout(function () { fill(t); card.classList.add('flipped'); mark(t); setTimeout(function () { busy = false; }, 320); }, 330);
    });
  }

  /* ---- FAQ: 3 on phone, 5 on desktop, then "More questions" ---- */
  var more = $('#more-q'), list = $('#faq-list');
  if (more && list) more.addEventListener('click', function () {
    var all = list.classList.toggle('all');
    more.setAttribute('aria-expanded', all);
    paintMore();
  });
  function paintMore() { if (more) more.firstChild.textContent = list.classList.contains('all') ? L('Fewer questions ', 'Menos preguntas ') : L('More questions ', 'Más preguntas '); }
  if (more && list) I.on(paintMore);

  /* ---- shop: filter chips + sort ---- */
  var grid = $('#pgrid');
  if (grid) {
    var cards = $$('.pcard', grid), chips = $$('.chip'), sortSel = $('#sort'), rc = $('#result-count'), filter = 'all';
    // shelf notes: only facts from Yany's own Square listings and policy
    var NOTES_EN = {
      all: 'Every item links to its page on Yany’s Square store for options and checkout.',
      sale: 'Marked down on Yany’s Square store right now. Sale prices can end at any time.',
      'card-skin-covers': 'Skins for your debit or credit card. They work best on flat, non-embossed cards with chip and tap to pay. Message Yany for a personalized or different design.',
      'phone-cases': 'For a custom case, send Yany your idea and phone model before you buy.',
      drinkware: 'Tumblers, Libbey cups, shot glasses and mugs. Shot glasses and Libbey cups can be personalized.',
      'paper-crafts': 'Cardstock lyric boxes, gift boxes, paper hats and paper ramos. Mini ramo colors are customizable.',
      loterias: 'Laminated sets with 10 tablas and a full deck. The Karol G and Rebelde sets include a free card skin.',
      'digital-files': 'Templates you download: an SVG for Cricut and Silhouette, and printable PDF or PNG files. No shipping needed.'
    };
    var NOTES_ES = {
      all: 'Cada artículo lleva a su página en la tienda Square de Yany para ver opciones y pagar.',
      sale: 'Con descuento ahorita en la tienda Square de Yany. Los precios de oferta pueden terminar en cualquier momento.',
      'card-skin-covers': 'Forros para tu tarjeta de débito o crédito. Funcionan mejor en tarjetas planas, sin relieve, con chip y pago sin contacto. Escríbele a Yany para un diseño personalizado o distinto.',
      'phone-cases': 'Para una funda personalizada, mándale a Yany tu idea y el modelo de tu celular antes de comprar.',
      drinkware: 'Tumblers, vasos Libbey, caballitos y tazas. Los caballitos y los vasos Libbey se pueden personalizar.',
      'paper-crafts': 'Cajas de cartulina para letras de canciones, cajas de regalo, sombreros de papel y ramos de papel. Los colores de los mini ramos se pueden elegir.',
      loterias: 'Juegos laminados con 10 tablas y una baraja completa. Los juegos de Karol G y Rebelde incluyen un forro de tarjeta gratis.',
      'digital-files': 'Plantillas para descargar: un SVG para Cricut y Silhouette, y archivos PDF o PNG para imprimir. No lleva envío.'
    };
    var NOTES = NOTES_EN;
    var cbName = $('#cb-name'), cbCount = $('#cb-count'), cbFrom = $('#cb-from'), cbNote = $('#cb-note'), fan = $$('#cb-fan img').map(function (im) { im.dataset.home = im.getAttribute('src'); return im; }), chipBox = $('#chips'), body = $('.shop-body');
    function apply() {
      var n = 0, lo = Infinity, pics = [];
      cards.forEach(function (c) {
        var show = filter === 'all' || (filter === 'sale' ? c.dataset.sale === '1' : c.dataset.cat === filter);
        c.hidden = !show;
        if (show) { n++; lo = Math.min(lo, +c.dataset.price); var im = $('img', c); if (im && pics.length < fan.length) pics.push(im.getAttribute('src')); }
      });
      NOTES = I.lang === 'es' ? NOTES_ES : NOTES_EN;
      rc.textContent = n + (I.lang === 'es' ? (n === 1 ? ' artículo' : ' artículos') : (n === 1 ? ' item' : ' items'));
      if (cbName) {
        var chip = chips.filter(function (x) { return x.dataset.filter === filter; })[0];
        cbName.textContent = filter === 'all' ? L('Everything', 'Todo') : chip.firstChild.textContent.trim();
        cbCount.textContent = rc.textContent;
        cbFrom.textContent = L('from $', 'desde $') + lo;
        cbNote.textContent = NOTES[filter] || NOTES.all;
        // the photo fan shows the first pieces on the chosen shelf
        fan.forEach(function (img, i) {
          var src = filter === 'all' ? img.dataset.home : pics[i % Math.max(1, pics.length)];
          if (!src || img.getAttribute('src') === src) return;
          if (reduce) { img.src = src; return; }
          img.parentNode.classList.add('swap');
          setTimeout(function () { img.src = src; img.parentNode.classList.remove('swap'); }, 180 + i * 60);
        });
      }
    }
    function choose(f, push) {
      var ch = chips.filter(function (x) { return x.dataset.filter === f; })[0];
      if (!ch) return;
      filter = f;
      chips.forEach(function (x) { x.setAttribute('aria-pressed', x === ch); });
      apply();
      // phones: the chip row is one swipe row; slide the chosen chip into view without moving the page
      if (chipBox && chipBox.scrollWidth > chipBox.clientWidth) chipBox.scrollTo({ left: Math.max(0, ch.offsetLeft - 16), behavior: push && !reduce ? 'smooth' : 'auto' });
      if (push && window.history && history.replaceState) history.replaceState(null, '', f === 'all' ? location.pathname : '?cat=' + f);
      // picked from the sticky bar deep in the grid: jump back to the top of the new shelf
      if (push && body && window.scrollY > body.offsetTop + 10) window.scrollTo({ top: body.offsetTop - 70, behavior: reduce ? 'auto' : 'smooth' });
    }
    chips.forEach(function (ch) { ch.addEventListener('click', function () { choose(ch.dataset.filter, true); }); });
    var SORT_ES = { featured: 'Destacados', low: 'Precio: de menor a mayor', high: 'Precio: de mayor a menor', az: 'De la A a la Z' };
    var SORT_EN = { featured: 'Featured', low: 'Price: low to high', high: 'Price: high to low', az: 'A to Z' };
    function paintSort() { $$('option', sortSel).forEach(function (o) { o.textContent = (I.lang === 'es' ? SORT_ES : SORT_EN)[o.value] || o.textContent; }); }
    paintSort(); I.on(function () { paintSort(); apply(); });
    var m = /[?&]cat=([a-z-]+)/.exec(location.search);
    choose(m ? m[1] : 'all', false);
    sortSel.addEventListener('change', function () {
      var v = sortSel.value, key = function (c) { return v === 'featured' ? +c.dataset.rank : v === 'az' ? c.dataset.name : +c.dataset.price; };
      cards.sort(function (a, b) { var x = key(a), y = key(b); var r = x < y ? -1 : x > y ? 1 : 0; return v === 'high' ? -r : r; });
      cards.forEach(function (c) { grid.appendChild(c); });
    });
  }

  /* ---- custom order form: inline errors, placeholder endpoint ---- */
  var form = $('#custom-form');
  if (form) {
    var tagsBox = $('#tags'), startIn = $('#f-start'), picks = $$('.pick'), chosen = [];
    var syncTags = function () {
      tagsBox.innerHTML = '';
      chosen.forEach(function (name) {
        var t = document.createElement('span'); t.className = 'tag';
        var mm = /^(.*) (\(.*\))$/.exec(name);
        t.appendChild(document.createTextNode(mm ? mm[1] : name));
        if (mm) { var pr = document.createElement('span'); pr.className = 't-pr'; pr.textContent = mm[2]; t.appendChild(pr); }
        var x = document.createElement('button'); x.type = 'button'; x.setAttribute('aria-label', L('Remove ', 'Quitar ') + name);
        x.innerHTML = '<svg aria-hidden="true"><use href="#i-close"/></svg>';
        x.addEventListener('click', function () { toggle(name); $('#f-msg').focus(); });
        t.appendChild(x); tagsBox.appendChild(t);
      });
      startIn.value = chosen.join('; ');
      picks.forEach(function (p) {
        var on = chosen.indexOf(p.dataset.pick) > -1;
        p.setAttribute('aria-pressed', on); p.textContent = on ? L('Clipped on ✓', 'Enganchado ✓') : L('Start with this', 'Empezar con esto');
        p.closest('.slip').classList.toggle('is-picked', on);
      });
    };
    I.on(function () { syncTags(); });
    var toggle = function (name) { var i = chosen.indexOf(name); if (i > -1) chosen.splice(i, 1); else chosen.push(name); syncTags(); };
    picks.forEach(function (p) {
      p.setAttribute('aria-pressed', 'false');
      p.addEventListener('click', function () {
        if (chosen.indexOf(p.dataset.pick) > -1) { toggle(p.dataset.pick); return; }
        // bring the message box itself to the middle of the screen, then clip the tag on so it is seen landing
        var box = $('.msg-box'), r = box.getBoundingClientRect(), far = r.top < 70 || r.bottom > innerHeight;
        var done = false, go = function () { if (done) return; done = true; toggle(p.dataset.pick); };
        if (!far) return go();
        box.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'center' });
        if (reduce) return go();
        if ('onscrollend' in window) window.addEventListener('scrollend', go, { once: true });
        setTimeout(go, 1100);
      });
    });
    var confState = null;
    function paintConfirm() {
      if (!confState) return;
      var rows = [[L('Name', 'Nombre'), confState.name], [L('Reply to', 'Responder a'), confState.email], [L('Starting point', 'Punto de partida'), confState.start], [L('Needed by', 'Para cuándo'), confState.date], [L('Your idea', 'Tu idea'), confState.msg]];
      var dl = $('#confirm-list'); dl.innerHTML = '';
      rows.forEach(function (r) {
        if (!r[1]) return;
        var d = document.createElement('div'), dt = document.createElement('dt'), dd = document.createElement('dd');
        dt.textContent = r[0]; dd.textContent = r[1]; d.appendChild(dt); d.appendChild(dd); dl.appendChild(d);
      });
      $('#confirm-phone').textContent = confState.phone ? L(' or text', ' o por texto') : '';
    }
    I.on(paintConfirm);
    form.addEventListener('submit', function (e) {
      var ok = true;
      $$('[required]', form).forEach(function (f) {
        var bad = !f.value.trim() || (f.type === 'email' && !/^\S+@\S+\.\S+$/.test(f.value.trim()));
        var fl = f.closest('.field'); if (fl) fl.classList.toggle('bad', bad); f.setAttribute('aria-invalid', bad);
        if (bad && ok) { f.focus(); ok = false; }
      });
      if (!ok) { e.preventDefault(); return; }
      if (form.getAttribute('action') !== 'FORM_ENDPOINT') return;
      // mockup: nothing is sent; show the confirmation card instead
      e.preventDefault();
      var v = function (id) { return $(id).value.trim(); };
      confState = { name: v('#f-name'), email: v('#f-email'), start: chosen.join(', '), date: v('#f-date'), msg: v('#f-msg'), phone: v('#f-phone') };
      paintConfirm();
      var cf = $('#confirm'); form.hidden = true; cf.hidden = false; cf.focus();
    });
    $$('#custom-form input, #custom-form textarea').forEach(function (f) {
      f.addEventListener('input', function () { var fl = f.closest('.field'); // the style checkboxes sit in .slip, not .field
        if (fl && fl.classList.contains('bad') && f.value.trim()) { fl.classList.remove('bad'); f.removeAttribute('aria-invalid'); } });
    });
    var again = $('#confirm-again');
    if (again) again.addEventListener('click', function () {
      form.reset(); chosen = []; syncTags(); $('#confirm').hidden = true; form.hidden = false; $('#f-name').focus();
    });
  }

  /* ---- about: drag-to-scroll strip; drifts once when first seen, stops for good on any touch ---- */
  var strip = $('#strip');
  if (strip) {
    var dragOn = false, sx = 0, sl = 0, moved = false, drift = 0, stopped = false;
    var stopDrift = function () { stopped = true; cancelAnimationFrame(drift); strip.style.scrollSnapType = ''; };
    strip.addEventListener('pointerdown', function (e) {
      stopDrift();
      if (e.pointerType !== 'mouse') return;   // touch uses native swipe
      dragOn = true; moved = false; sx = e.clientX; sl = strip.scrollLeft;
    });
    window.addEventListener('pointermove', function (e) {
      if (!dragOn) return;
      var dx = e.clientX - sx; if (Math.abs(dx) > 4) { moved = true; strip.classList.add('dragging'); }
      strip.scrollLeft = sl - dx;
    });
    window.addEventListener('pointerup', function () { if (!dragOn) return; dragOn = false; setTimeout(function () { strip.classList.remove('dragging'); }, 0); });
    strip.addEventListener('click', function (e) { if (moved) { e.preventDefault(); e.stopPropagation(); } }, true);
    ['wheel', 'touchstart', 'keydown', 'focusin', 'mouseenter'].forEach(function (ev) { strip.addEventListener(ev, stopDrift, { passive: true }); });
    if (!reduce && 'IntersectionObserver' in window) {
      new IntersectionObserver(function (es, o) {
        es.forEach(function (en) {
          if (!en.isIntersecting || stopped) return;
          o.disconnect();
          var max = strip.scrollWidth - strip.clientWidth, target = Math.min(max, strip.clientWidth * .9), t0 = 0;
          if (target <= 0) return;
          strip.style.scrollSnapType = 'none';
          var step = function (t) {
            if (stopped) return;
            if (!t0) t0 = t;
            var p = Math.min(1, (t - t0) / 5200), e2 = p < .5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
            strip.scrollLeft = target * e2;
            if (p < 1) drift = requestAnimationFrame(step); else strip.style.scrollSnapType = '';
          };
          drift = requestAnimationFrame(step);
        });
      }, { threshold: .5 }).observe(strip);
    }
  }

  /* ---- reveals ---- */
  var rv = $$('.rv');
  if ('IntersectionObserver' in window && !reduce) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
    }, { rootMargin: '0px 0px -8% 0px' });
    rv.forEach(function (el, i) { el.style.transitionDelay = (i % 4) * 70 + 'ms'; io.observe(el); });
    // safety net: anything already above the fold line (fast scroll, jump links) shows at once
    var tick = 0;
    window.addEventListener('scroll', function () {
      if (tick) return; tick = requestAnimationFrame(function () {
        tick = 0; rv.forEach(function (el) { if (!el.classList.contains('in') && el.getBoundingClientRect().top < innerHeight) el.classList.add('in'); });
      });
    }, { passive: true });
  } else rv.forEach(function (el) { el.classList.add('in'); });
})();

/* Round 3: on phones the FAQ questions come first; the policy cards follow them, then return beside the title on desktop */
(function () {
  var rows = document.querySelector('.faq-hero .ticket-row'), k = document.querySelector('.faq-hero .pol-k'), more = document.getElementById('more-q');
  if (!rows || !k || !more) return;
  var home = rows.parentNode, kHome = k.parentNode, mq = window.matchMedia('(max-width: 999px)');
  function place() {
    if (mq.matches) { more.after(k); k.after(rows); }
    else { home.appendChild(rows); kHome.appendChild(k); }
  }
  place(); mq.addEventListener ? mq.addEventListener('change', place) : mq.addListener(place);
})();
