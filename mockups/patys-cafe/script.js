// Paty's Café mockup: header state, phone menu, latte builder, FAQ "More questions", Text us card, menu-page section chips.
(function () {
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)');

  // header shadow once the page scrolls
  var hdr = document.getElementById('hdr');
  var onScroll = function () { if (hdr) hdr.classList.toggle('is-scrolled', window.scrollY > 8); };
  window.addEventListener('scroll', onScroll, { passive: true }); onScroll();

  // phone menu
  var mbtn = document.querySelector('.menu-btn'), mnav = document.getElementById('mnav');
  if (mbtn && mnav) {
    var setMenu = function (open) {
      mbtn.setAttribute('aria-expanded', String(open)); mnav.hidden = !open;
      document.body.style.overflow = open ? 'hidden' : '';
      if (open) { var f = mnav.querySelector('a'); if (f) f.focus(); }
    };
    mbtn.addEventListener('click', function () { setMenu(mbtn.getAttribute('aria-expanded') !== 'true'); });
    mnav.addEventListener('click', function (e) { if (e.target.closest('a')) setMenu(false); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !mnav.hidden) { setMenu(false); mbtn.focus(); } });
    window.matchMedia('(min-width: 960px)').addEventListener('change', function (e) { if (e.matches) setMenu(false); });
  }

  // ---------- latte builder ----------
  var form = document.getElementById('build');
  var dataEl = document.getElementById('builder-data');
  if (form && dataEl) {
    var drinks = JSON.parse(dataEl.textContent);
    var byId = {}; drinks.forEach(function (d) { byId[d.id] = d; });
    var cup = document.getElementById('cup'), photo = document.getElementById('cup-photo');
    var sum = document.getElementById('sum'), price = document.getElementById('price');
    var link = document.getElementById('order-it'), note = document.getElementById('order-note');
    var stepTemp = document.getElementById('step-temp'), served = document.getElementById('served');
    var ozS = document.getElementById('oz-s'), ozL = document.getElementById('oz-l');
    var last = null;
    var money = function (n) { return '$' + n.toFixed(2); };
    var val = function (n) { var el = form.querySelector('input[name="' + n + '"]:checked'); return el ? el.value : null; };
    function update(e) {
      var d = byId[val('flavor')]; if (!d) return;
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
      // pour again when the flavour (or hot/iced) changes
      var key = d.id + temp;
      if (e && key !== last && !reduce.matches) { cup.classList.remove('is-pouring'); void cup.getBoundingClientRect(); cup.classList.add('is-pouring'); }
      last = key;
    }
    form.addEventListener('change', update);
    form.addEventListener('submit', function (e) { e.preventDefault(); window.open(link.href, '_blank', 'noopener'); });
    update();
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
  var tbtn = document.querySelector('.textus__btn.is-desk'), card = document.getElementById('textus-card');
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
  var chips = [].slice.call(document.querySelectorAll('.jump a'));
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
  // ---------- keep the floating Text us button off the page's own buttons ----------
  var tu = document.getElementById('textus');
  if (tu) {
    var btns = [].slice.call(document.querySelectorAll('main .btn, main .seg, .ftr .btn, .ftr .social a'));
    var ticking = false;
    var check = function () {
      ticking = false;
      if (tu.querySelector('.textus__card:not([hidden])')) { tu.classList.remove('is-tucked'); return; }
      var t = tu.getBoundingClientRect(); var pad = 12;
      // on a phone, wait until the hero has been scrolled a little so the button never sits on the first screen's CTA or proof line
      var hit = window.innerWidth < 900 && window.scrollY < window.innerHeight * .45;
      for (var i = 0; i < btns.length && !hit; i++) {
        var r = btns[i].getBoundingClientRect();
        if (r.bottom > t.top - pad && r.top < t.bottom + pad && r.right > t.left - pad && r.left < t.right + pad) hit = true;
      }
      tu.classList.toggle('is-tucked', hit);
    };
    var req = function () { if (!ticking) { ticking = true; requestAnimationFrame(check); } };
    window.addEventListener('scroll', req, { passive: true }); window.addEventListener('resize', req); check();
  }
})();
