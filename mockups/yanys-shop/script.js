// Yany's Shop concept: menu, Square Text us widget, loteria draw, FAQ, shop filters, custom-order form, reveals.
(function () {
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return [].slice.call((r || document).querySelectorAll(s)); };
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var desktop = window.matchMedia('(min-width: 900px) and (hover: hover)');

  /* ---- menu ---- */
  var menuBtn = $('.menu-btn'), drawer = $('#drawer');
  if (menuBtn && drawer) menuBtn.addEventListener('click', function () {
    var open = drawer.classList.toggle('open');
    menuBtn.setAttribute('aria-expanded', open);
  });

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
    var seen = [], down = false, lastY = window.scrollY;
    var upd = function () { tu.classList.toggle('tucked', (seen.length > 0 || (down && !desktop.matches)) && !(panel && panel.classList.contains('open'))); };
    var cio = new IntersectionObserver(function (es) {
      es.forEach(function (e) { var i = seen.indexOf(e.target); if (e.isIntersecting && i < 0) seen.push(e.target); if (!e.isIntersecting && i > -1) seen.splice(i, 1); });
      upd();
    });
    $$('.hero-actions, .draw-row, .custom-actions, .contact-card, .order-form button[type=submit], .site-footer, .follow-strip').forEach(function (el) { cio.observe(el); });
    window.addEventListener('scroll', function () { var y = window.scrollY; if (Math.abs(y - lastY) > 12) { down = y > lastY && y > 300; lastY = y; upd(); } }, { passive: true });
  }

  /* ---- loteria: draw a card ---- */
  var drawBtn = $('#draw-btn'), card = $('#caller-card'), tiles = $$('#tabla-list .tile');
  if (drawBtn && card && tiles.length) {
    drawBtn.hidden = false;
    var info = $('#called-info'), count = $('#tabla-count'), win = $('#loteria-win'), front = $('.face-front', card);
    var called = [], busy = false;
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
      var was = t.dataset.was ? '<s aria-hidden="true">' + t.dataset.was + '</s>' : '';
      info.innerHTML = '<p class="price">' + was + t.dataset.price + '</p>' +
        '<a class="textlink" href="' + t.href + '">Shop ' + t.dataset.title + ' <svg aria-hidden="true"><use href="#i-arrow"/></svg></a>' +
        '<p class="count">Card ' + t.dataset.n + ' called. ' + called.length + ' of 9 on the tabla.</p>';
    }
    function mark(t) {
      tiles.forEach(function (x) { x.classList.remove('just-called'); });
      t.classList.add('called', 'just-called');
      count.textContent = called.length + ' of 9 called';
      if (called.length === tiles.length) { win.classList.add('show'); drawBtn.lastChild.textContent = 'Shuffle and play again'; }
      else drawBtn.lastChild.textContent = 'Draw another card';
      document.dispatchEvent(new CustomEvent('yany:draw'));
    }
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
    more.firstChild.textContent = all ? 'Fewer questions ' : 'More questions ';
  });

  /* ---- shop: filter chips + sort ---- */
  var grid = $('#pgrid');
  if (grid) {
    var cards = $$('.pcard', grid), chips = $$('.chip'), sortSel = $('#sort'), rc = $('#result-count'), filter = 'all';
    function apply() {
      var n = 0;
      cards.forEach(function (c) {
        var show = filter === 'all' || (filter === 'sale' ? c.dataset.sale === '1' : c.dataset.cat === filter);
        c.hidden = !show; if (show) n++;
      });
      rc.textContent = n + (n === 1 ? ' item' : ' items');
    }
    chips.forEach(function (ch) {
      ch.addEventListener('click', function () {
        filter = ch.dataset.filter;
        chips.forEach(function (x) { x.setAttribute('aria-pressed', x === ch); });
        apply();
      });
    });
    sortSel.addEventListener('change', function () {
      var v = sortSel.value, key = function (c) { return v === 'featured' ? +c.dataset.rank : v === 'az' ? c.dataset.name : +c.dataset.price; };
      cards.sort(function (a, b) { var x = key(a), y = key(b); var r = x < y ? -1 : x > y ? 1 : 0; return v === 'high' ? -r : r; });
      cards.forEach(function (c) { grid.appendChild(c); });
    });
    var tog = $('#chips-toggle'), chipBox = $('#chips');
    if (tog) tog.addEventListener('click', function () {
      var c = chipBox.classList.toggle('collapsed');
      tog.setAttribute('aria-expanded', !c);
      tog.firstChild.textContent = c ? 'All categories ' : 'Fewer categories ';
    });
  }

  /* ---- custom order form: inline errors, placeholder endpoint ---- */
  var form = $('#custom-form');
  if (form) form.addEventListener('submit', function (e) {
    var ok = true;
    $$('[required]', form).forEach(function (f) {
      var bad = !f.value.trim() || (f.type === 'email' && !/^\S+@\S+\.\S+$/.test(f.value));
      f.closest('.field').classList.toggle('bad', bad); f.setAttribute('aria-invalid', bad);
      if (bad && ok) { f.focus(); ok = false; }
    });
    if (!ok) { e.preventDefault(); return; }
    if (form.getAttribute('action') === 'FORM_ENDPOINT') {
      e.preventDefault(); $('.form-status', form).textContent = 'Mockup only: on the live site this sends your request to Yany.';
    }
  });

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
