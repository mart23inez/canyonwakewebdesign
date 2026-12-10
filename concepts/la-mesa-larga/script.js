/* La Mesa Larga concept: small vanilla enhancements shared by the four pages.
   Every page reads and works without it (the order form still posts its fields). */
(function () {
  var doc = document.documentElement;
  doc.classList.add('js');
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  /* ---------- eased in-page glide (anchors, logo, FAQ) ---------- */
  var glideRaf = 0;
  function stickyOffset() {
    var h = $('[data-header]'), off = (h ? h.offsetHeight : 70) + 16;
    var cn = $('.cat-nav');
    if (cn && getComputedStyle(cn).position === 'sticky' && cn.offsetWidth > window.innerWidth * .8) off += cn.offsetHeight;
    return off;
  }
  function glideY(el) {
    if (el === 0) return 0;
    return Math.max(0, Math.round(el.getBoundingClientRect().top + window.scrollY - stickyOffset()));
  }
  function stopGlide() { if (glideRaf) cancelAnimationFrame(glideRaf); glideRaf = 0; }
  ['wheel', 'touchstart', 'keydown'].forEach(function (ev) { window.addEventListener(ev, function (e) { if (glideRaf && !(ev === 'keydown' && e.key === 'Tab')) stopGlide(); }, { passive: true }); });
  function glide(el, opts) {
    opts = opts || {};
    stopGlide();
    var y0 = window.scrollY, done = function () {
      if (opts.focus && el && el.focus) {
        if (!el.matches('a, button, input, select, textarea, summary, [tabindex]')) el.setAttribute('tabindex', '-1');
        el.focus({ preventScroll: true });
      }
      if (opts.then) opts.then();
    };
    if (reduce.matches) { window.scrollTo({ top: glideY(el), behavior: 'instant' }); done(); return; }
    var dist = Math.abs(glideY(el) - y0), dur = Math.max(450, Math.min(1000, 500 + dist / 6)), t0 = 0;
    function ease(t) { return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
    (function step(t) {
      if (!t0) t0 = t;
      var k = Math.min(1, (t - t0) / dur), y1 = glideY(el);
      window.scrollTo({ top: y0 + (y1 - y0) * ease(k), behavior: 'instant' });
      if (k < 1) glideRaf = requestAnimationFrame(step); else { glideRaf = 0; done(); }
    })(performance.now());
  }

  /* ---------- reveals: start at 45%, play once the element is properly in view ---------- */
  var rv = $$('.rv');
  if ('IntersectionObserver' in window && !reduce.matches) {
    rv.forEach(function (el) { if (el.getBoundingClientRect().top < window.innerHeight * .85) el.classList.add('is-in'); });
    doc.classList.add('reveal-on');
    var io = new IntersectionObserver(function (es) {
      var batch = es.filter(function (e) { return e.isIntersecting; }).map(function (e) { return e.target; });
      batch.forEach(function (el, i) {
        io.unobserve(el);
        var delay = Math.min(i, 5) * 90;
        el.style.transitionDelay = delay + 'ms';
        el.classList.add('rv-run');
        requestAnimationFrame(function () { el.classList.add('is-in'); });
        setTimeout(function () { el.classList.remove('rv-run'); el.style.transitionDelay = ''; }, delay + 1300);
      });
    }, { rootMargin: '0px 0px -10% 0px', threshold: 0 });
    rv.forEach(function (el) { if (!el.classList.contains('is-in')) io.observe(el); });
  } else rv.forEach(function (el) { el.classList.add('is-in'); });

  /* ---------- page menu: close after a pick or an outside tap ---------- */
  var mnav = $('.mnav');
  if (mnav) {
    document.addEventListener('click', function (e) { if (mnav.open && !mnav.contains(e.target)) mnav.open = false; });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && mnav.open) { mnav.open = false; $('summary', mnav).focus(); } });
  }

  /* ---------- swipe rows: mouse drag with momentum (touch stays native), no click after a drag ---------- */
  function swipeRow(row, mq) {
    if (!row) return;
    var down = false, sx = 0, sl = 0, lastX = 0, lastT = 0, vel = 0, moved = 0, raf = 0, eat = false;
    function stop() { if (raf) cancelAnimationFrame(raf); raf = 0; row.classList.remove('sw-drag'); }
    row.addEventListener('pointerdown', function (e) {
      if (!mq.matches || e.pointerType === 'touch' || e.button !== 0 || row.scrollWidth <= row.clientWidth + 2) return;
      stop(); down = true; moved = 0; vel = 0; sx = lastX = e.clientX; sl = row.scrollLeft; lastT = performance.now();
    });
    row.addEventListener('pointermove', function (e) {
      if (!down) return;
      var dx = e.clientX - sx;
      if (!moved && Math.abs(dx) < 5) return;
      if (!moved) { row.classList.add('sw-drag'); try { row.setPointerCapture(e.pointerId); } catch (err) {} }
      moved = Math.max(moved, Math.abs(dx));
      var now = performance.now(), dt = Math.max(1, now - lastT);
      vel = .8 * ((lastX - e.clientX) / dt) + .2 * vel; lastX = e.clientX; lastT = now;
      row.scrollLeft = sl - dx; e.preventDefault();
    });
    function up(e) {
      if (!down) return; down = false;
      try { row.releasePointerCapture(e.pointerId); } catch (err) {}
      if (moved < 5) { row.classList.remove('sw-drag'); return; }
      eat = true; setTimeout(function () { eat = false; }, 0);
      var v = reduce.matches ? 0 : vel * 16, prev = performance.now();
      (function coast(t) {
        var k = Math.min(3, (t - prev) / 16); prev = t;
        if (Math.abs(v) < .4) { stop(); return; }
        row.scrollLeft += v * k; v *= Math.pow(.92, k);
        raf = requestAnimationFrame(coast);
      })(prev);
    }
    row.addEventListener('pointerup', up); row.addEventListener('pointercancel', up);
    row.addEventListener('click', function (e) { if (eat) { e.preventDefault(); e.stopPropagation(); eat = false; } }, true);
    row.addEventListener('dragstart', function (e) { if (mq.matches) e.preventDefault(); });
    row.addEventListener('wheel', stop, { passive: true });
  }
  var phone = window.matchMedia('(max-width: 760px)'), tablet = window.matchMedia('(max-width: 1080px)');
  swipeRow($('.ways-grid'), phone);
  swipeRow($('.dishes-grid'), phone);
  swipeRow($('.cat-nav .cat-list'), tablet);

  /* ---------- the order store (menu lines), shared by Menu and Order ---------- */
  var KEY = 'mesa-larga-order';
  function load() { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } }
  function save(o) { try { localStorage.setItem(KEY, JSON.stringify(o)); } catch (e) {} paintCounts(); }
  function lineCount(o) { var n = 0; Object.keys(o).forEach(function (k) { n += o[k].q; }); return n; }
  function paintCounts() {
    var n = lineCount(load());
    $$('[data-order-count]').forEach(function (b) { b.textContent = n; b.hidden = !n; });
    var pn = $('[data-pill-n]'), ps = $('[data-pill-sub]');
    if (pn) { pn.textContent = n; ps.textContent = n ? (n === 1 ? '1 dish, ready to send' : n + ' dishes, ready to send') : 'Nothing added yet'; }
  }
  paintCounts();

  /* ---------- Menu: Add buttons ---------- */
  var toast = $('[data-toast]'), toastT = 0;
  function showToast(msg) {
    if (!toast) return;
    $('[data-toast-msg]', toast).textContent = msg;
    toast.classList.add('is-on'); clearTimeout(toastT);
    toastT = setTimeout(function () { toast.classList.remove('is-on'); }, 3200);
  }
  function paintAdds() {
    var o = load();
    $$('.add[data-add]').forEach(function (b) {
      var l = o[b.dataset.add], q = $('.q', b), lbl = $('.lbl', b);
      b.classList.toggle('is-in', !!l);
      q.hidden = !l; q.textContent = l ? l.q : '';
      lbl.textContent = l ? 'Added' : 'Add';
    });
  }
  if ($('.add[data-add]')) {
    paintAdds();
    document.addEventListener('click', function (e) {
      var b = e.target.closest && e.target.closest('.add[data-add]'); if (!b) return;
      var o = load(), id = b.dataset.add;
      o[id] = o[id] || { name: b.dataset.name, q: 0 }; o[id].q = Math.min(30, o[id].q + 1);
      save(o); paintAdds();
      showToast(b.dataset.name + (o[id].q > 1 ? ' ×' + o[id].q : '') + ' added to your order');
    });
  }

  /* Menu: section chips follow what you're reading (desktop side list only) */
  var catLinks = $$('.cat-nav a[href^="#"]');
  if (catLinks.length) {
    var secs = catLinks.map(function (a) { return document.getElementById(a.getAttribute('href').slice(1)); });
    var spyRaf = 0, lastOn = null;
    var spy = function () {
      spyRaf = 0;
      var line = window.innerHeight * .35, cur = secs[0];
      secs.forEach(function (s) { if (s && s.getBoundingClientRect().top < line) cur = s; });
      if (cur === lastOn) return; lastOn = cur;
      catLinks.forEach(function (a) { var on = a.getAttribute('href') === '#' + cur.id; a.classList.toggle('is-on', on); a.toggleAttribute('aria-current', on); });
      /* on tablets and phones the chip row scrolls itself so the lit chip stays in view */
      var row = $('.cat-nav .cat-list'), chip = $('.cat-nav a.is-on');
      if (row && chip && tablet.matches && row.scrollWidth > row.clientWidth) {
        row.scrollTo({ left: chip.offsetLeft - (row.clientWidth - chip.offsetWidth) / 2, behavior: reduce.matches ? 'auto' : 'smooth' });
      }
    };
    window.addEventListener('scroll', function () { if (!spyRaf) spyRaf = requestAnimationFrame(spy); }, { passive: true });
    spy();
  }

  /* ---------- the table: one renderer for the Home preview and the Order page ---------- */
  var SWATCH = {
    'Carne asada': '#6B3A22', 'Pollo asado': '#C9873A', 'Al pastor': '#B8461F', 'Carnitas': '#A8723E', 'Birria': '#7E2416', 'Chile verde': '#5E7A2C', 'Enchiladas rojas': '#9E2A1C', 'Rajas con queso': '#8FA548',
    'Pico de gallo': '#D8452E', 'Salsa verde': '#7C9A3B', 'Salsa roja': '#9E2A1C', 'Chile de árbol': '#7A1E12', 'Guacamole': '#9DBB5A', 'Crema': '#F4EEDF', 'Onion and cilantro': '#E1E8D2', 'Limes': '#86B23C',
    'Horchata': '#F1E7D2', 'Jamaica': '#8E1B3C', 'Tamarindo': '#8A5A2E', 'Churros': '#C88A3E', 'Flan': '#E7B04E', 'Arroz con leche': '#F2E9D6', 'Tres leches': '#F7F0E2'
  };
  /* one dish = one pan on the table, however much of it there is: the lid says how many pans (1/2, 1, 1 1/2...) */
  function panOf(name, halves) {
    var whole = Math.floor(halves / 2), half = halves % 2;
    var amt = halves === 1 ? '½ pan' : (whole + (half ? '½' : '') + (halves === 2 ? ' full pan' : ' pans'));
    return { kind: 'pan', full: halves >= 2, stack: halves >= 3, name: name, amt: amt };
  }
  function plan(s) {
    var n = s.people, cat = s.mode === 'catering', out = [];
    var meatHalves = cat ? Math.max(s.mains.length, Math.ceil(n / 12)) : 0;
    s.mains.forEach(function (m, i) {
      if (!cat) { out.push({ kind: 'pan', name: m, amt: 'Tray for ' + n }); return; }
      var h = Math.floor(meatHalves / s.mains.length) + (i < meatHalves % s.mains.length ? 1 : 0);
      out.push(panOf(m, h));
    });
    s.sides.forEach(function (m) {
      if (!cat) { out.push({ kind: 'pan', name: m, amt: 'Side for ' + n }); return; }
      out.push(panOf(m, Math.max(1, Math.ceil(n / 25))));
    });
    if (s.tortillas) out.push({ kind: 'basket', name: s.tortillas === 'Half and half' ? 'Corn & flour' : s.tortillas, amt: Math.max(1, Math.ceil(n * 3 / 12)) + ' doz' });
    s.extras.forEach(function (m) { out.push({ kind: 'tub', name: m, amt: cat ? Math.max(1, Math.ceil(n / 12)) + ' pt' : (n > 6 ? 'pint' : 'cup') }); });
    s.drinks.forEach(function (m) { out.push({ kind: 'jug', name: m, amt: cat ? Math.max(1, Math.ceil(n / 14)) + ' gal' : (n > 6 ? '1 gal' : '½ gal') }); });
    s.dessert.forEach(function (m) { out.push({ kind: 'plate', name: m, amt: n + ' pcs' }); });
    (s.lines || []).forEach(function (l) { out.push({ kind: 'plate', name: l.name, amt: '×' + l.q, c: '#E6B566' }); });
    return out;
  }
  function itemHTML(it) {
    var c = it.c || SWATCH[it.name] || '#C9A46A';
    if (it.kind === 'pan') return '<div class="pan' + (it.full ? ' pan--full' : '') + (it.stack ? ' pan--stack' : '') + '"><span class="lbl"><b>' + esc(it.name) + '</b><i>' + esc(it.amt) + '</i></span></div>';
    if (it.kind === 'basket') return '<div class="round round--basket"><span class="lbl">' + esc(it.name) + ' &middot; ' + esc(it.amt) + '</span></div>';
    if (it.kind === 'tub') return '<div class="round round--tub" style="background:' + c + '"><span class="lbl">' + esc(it.name.split(' ')[0] === 'Onion' ? 'Onion' : it.name.replace('Salsa ', '')) + '</span></div>';
    if (it.kind === 'jug') return '<div class="round round--jug" style="background:radial-gradient(circle at 38% 34%, hsl(0 0% 100% / .5) 0 14%, transparent 15%),' + c + '"><span class="lbl">' + esc(it.name) + ' &middot; ' + esc(it.amt) + '</span></div>';
    return '<div class="round round--plate" style="--c:' + c + '"><span class="lbl">' + esc(it.name) + ' ' + esc(it.amt) + '</span></div>';
  }
  function renderTable(el, s, prev) {
    var items = plan(s), key = items.map(function (i) { return i.kind + i.name + i.amt; });
    var box = $('.runner-items', el), old = prev || [];
    if (!items.length) box.innerHTML = '<p class="runner-empty">The table is empty. Pick a few things and they land here.</p>';
    else {
      box.innerHTML = items.map(itemHTML).join('');
      /* only the new arrivals drop in; what was already there stays still */
      $$('.runner-items > *', el).forEach(function (n, i) { if (old.indexOf(key[i]) !== -1 || reduce.matches) n.style.animation = 'none'; else n.style.animationDelay = Math.min(6, i) * 0 + 'ms'; });
    }
    var seats = Math.min(s.people, tablet.matches && phone.matches ? 12 : 20), top = Math.ceil(seats / 2);
    function row(k) { var h = ''; for (var i = 0; i < k; i++) h += '<span class="plate"></span>'; return h; }
    $('.place-row--top', el).innerHTML = row(top);
    $('.place-row--bot', el).innerHTML = row(seats - top);
    return key;
  }

  /* ---------- Home: the table preview follows the headcount slider ---------- */
  var tp = $('#t-people'), prevTable = $('[data-preview]');
  if (tp && prevTable) {
    var tKey = null;
    var paintPreview = function () {
      var n = +tp.value, halves = Math.max(2, Math.ceil(n / 12));
      $('#t-out').innerHTML = n + '<small>people</small>';
      tp.style.setProperty('--p', ((n - tp.min) / (tp.max - tp.min) * 100) + '%');
      $('#t-sum').innerHTML = 'For <b>' + n + ' people</b>, a starting table is about <b>' + halves + ' half pans</b> of meat, ' + (n > 25 ? Math.ceil(n / 25) + ' half pans' : 'a half pan') + ' each of rice and beans, and <b>' + Math.ceil(n * 3 / 12) + ' dozen</b> tortillas.';
      var a = $('#t-link'); a.href = 'order.html?mode=catering&people=' + n + '#table'; a.textContent = 'Set the whole table for ' + n;
      tKey = renderTable(prevTable, { mode: 'catering', people: n, mains: ['Carne asada', 'Pollo asado'], sides: ['Arroz rojo', 'Frijoles refritos'], tortillas: 'Corn', extras: ['Pico de gallo', 'Salsa verde'], drinks: n >= 30 ? ['Horchata'] : [], dessert: [] }, tKey);
    };
    tp.addEventListener('input', paintPreview);
    paintPreview();
  }

  /* ---------- Home: salsa guide ---------- */
  var SALSA = [
    ['Pico de gallo', 'Fresh tomato, onion and cilantro', 'Chopped with lime and a little jalapeño. More crunch than heat, so it goes on everything.', 'Carne asada, fish tacos, chips', 'Mild'],
    ['Salsa verde', 'Roasted tomatillo and green chile', 'Tart and bright, with garlic and cilantro. The everyday salsa for pork and eggs.', 'Carnitas, chilaquiles, huevos rancheros', 'Mild to medium'],
    ['Salsa de aguacate', 'Tomatillo blended with avocado', 'Smooth and cool, with a slow green-chile warmth behind it.', 'Al pastor, quesadillas, chips', 'Mild to medium'],
    ['Salsa roja', 'Guajillo chile and tomato', 'Dried chiles toasted and blended with tomato and garlic. Smoky and rounded.', 'Enchiladas, tacos, eggs', 'Medium'],
    ['Chile de árbol', 'Toasted árbol chiles and garlic', 'Thin, red and sharp. A few drops go a long way.', 'Birria, al pastor, pozole', 'Hot'],
    ['Habanero', 'Habanero, onion and lime', 'Bright and fruity, then very hot. For the person who asks for the hottest one.', 'Fish tacos, cochinita, the brave', 'Hottest']
  ];
  var heatBtns = $$('.heat-btn'), sCard = $('.salsa-card');
  if (heatBtns.length && sCard) {
    var swap = $('.salsa-swap', sCard), swapT = 0;
    var pickSalsa = function (i) {
      heatBtns.forEach(function (b, j) { b.setAttribute('aria-pressed', i === j ? 'true' : 'false'); });
      var d = SALSA[i];
      document.dispatchEvent(new CustomEvent('mesa:heat', { detail: { level: [1, 2, 2, 3, 4, 5][i] } }));
      $('[data-heat-word]', sCard).textContent = d[4];
      clearTimeout(swapT);
      swap.classList.add('is-swapping');
      swapT = setTimeout(function () {
        $('[data-s="name"]', sCard).textContent = d[0]; $('[data-s="gl"]', sCard).textContent = d[1];
        $('[data-s="desc"]', sCard).textContent = d[2]; $('[data-s="with"]', sCard).textContent = d[3];
        swap.classList.remove('is-swapping');
      }, reduce.matches ? 0 : 220);
    };
    heatBtns.forEach(function (b, i) { b.addEventListener('click', function () { pickSalsa(i); }); });
  }

  /* ---------- Visit: mark today in the hours table ---------- */
  var today = $('[data-hours] tr[data-d="' + new Date().getDay() + '"]');
  if (today) today.classList.add('is-today');

  /* ---------- Order: set your table ---------- */
  var form = $('#order-form'), live = $('[data-live-table]');
  if (form && live) {
    var peopleIn = $('#people'), linesBox = $('[data-menu-lines]'), summary = $('[data-summary]'), liveKey = null, firstPaint = true;
    var q = new URLSearchParams(location.search);
    if (q.get('mode') === 'catering') $('#m-catering').checked = true;
    var mode = function () { return $('input[name="mode"]:checked', form).value; };
    var limits = function () { return mode() === 'catering' ? [10, 150] : [2, 12]; };
    var clampPeople = function (v) { var l = limits(); v = parseInt(v, 10); if (isNaN(v)) v = l[0]; return Math.min(l[1], Math.max(l[0], v)); };
    if (q.get('people')) peopleIn.value = q.get('people');
    if (mode() === 'catering' && !q.get('people') ) peopleIn.value = 20;
    var vals = function (n) { return $$('input[name="' + n + '"]:checked', form).map(function (i) { return i.value; }); };
    var state = function () {
      var o = load();
      return { mode: mode(), people: clampPeople(peopleIn.value), mains: vals('mains'), sides: vals('sides'), tortillas: vals('tortillas')[0] || '', extras: vals('extras'), drinks: vals('drinks'), dessert: vals('dessert'),
        lines: Object.keys(o).map(function (k) { return { id: k, name: o[k].name, q: o[k].q }; }) };
    };
    var paintLines = function (s) {
      linesBox.innerHTML = s.lines.map(function (l) {
        return '<li data-id="' + esc(l.id) + '"><b>' + esc(l.name) + '</b><span class="mini-step"><button type="button" data-q="-1" aria-label="One fewer ' + esc(l.name) + '"><svg viewBox="0 0 16 16"><path d="M3 8h10"/></svg></button><output aria-label="Quantity">' + l.q + '</output><button type="button" data-q="1" aria-label="One more ' + esc(l.name) + '"><svg viewBox="0 0 16 16"><path d="M3 8h10M8 3v10"/></svg></button></span><button type="button" class="rm" data-rm aria-label="Remove ' + esc(l.name) + '"><svg viewBox="0 0 16 16"><path d="M4 4l8 8M12 4l-8 8"/></svg></button></li>';
      }).join('');
      $('[data-menu-empty]').hidden = !!s.lines.length;
      $('[data-menu-field]').value = s.lines.map(function (l) { return l.q + ' x ' + l.name; }).join('; ');
    };
    var paintSummary = function (s) {
      var chip = function (label, field, value) {
        return '<li class="chip">' + esc(label) + '<button type="button" class="x" data-uncheck="' + esc(field) + '" data-val="' + esc(value) + '" aria-label="Remove ' + esc(label) + '"><svg viewBox="0 0 12 12"><path d="M3 3l6 6M9 3l-6 6"/></svg></button></li>';
      };
      var h = '<li class="chip chip--lock">' + s.people + ' people &middot; ' + (s.mode === 'catering' ? 'catering' : 'family meal') + '</li>';
      ['mains', 'sides', 'extras', 'drinks', 'dessert'].forEach(function (f) { s[f].forEach(function (v) { h += chip(v, f, v); }); });
      if (s.tortillas) h += '<li class="chip chip--lock">' + esc(s.tortillas) + ' tortillas</li>';
      s.lines.forEach(function (l) { h += chip(l.name + ' ×' + l.q, 'line', l.id); });
      summary.innerHTML = h;
    };
    var paint = function () {
      var s = state(), l = limits();
      peopleIn.min = l[0]; peopleIn.max = l[1];
      $('[data-people-hint]').textContent = s.mode === 'catering' ? 'Catering: 10 to 150' : 'Family meals: 2 to 12';
      $('[data-people-note]').textContent = s.mode === 'catering' ? 'Pans are split across the meats you pick.' : 'Each tray is sized for your whole group.';
      $('[data-table-line]').innerHTML = s.people + ' people &middot; ' + (s.mode === 'catering' ? 'catering' : 'family meal');
      var before = liveKey ? liveKey.length : 0;
      liveKey = renderTable(live, s, firstPaint ? null : liveKey);
      if (!firstPaint && liveKey.length !== before) document.dispatchEvent(new CustomEvent('mesa:pan', { detail: { up: liveKey.length > before } }));
      firstPaint = false;
      $('[data-table-sr]').textContent = 'Your table: ' + plan(s).map(function (i) { return i.name + ' ' + i.amt; }).join(', ') + '.';
      paintLines(s); paintSummary(s);
    };
    form.addEventListener('change', function (e) {
      if (e.target.name === 'mode') peopleIn.value = clampPeople(mode() === 'catering' ? Math.max(20, +peopleIn.value) : Math.min(+peopleIn.value, 8));
      if (e.target === peopleIn) peopleIn.value = clampPeople(peopleIn.value);
      paint();
    });
    peopleIn.addEventListener('input', function () { if (peopleIn.value !== '') paint(); });
    $$('[data-step]', form).forEach(function (b) {
      b.addEventListener('click', function () {
        var step = mode() === 'catering' ? 5 : 1;
        peopleIn.value = clampPeople(+peopleIn.value + step * (+b.dataset.step)); paint();
      });
    });
    linesBox.addEventListener('click', function (e) {
      var li = e.target.closest('li[data-id]'); if (!li) return;
      var o = load(), id = li.dataset.id; if (!o[id]) return;
      var bq = e.target.closest('[data-q]');
      if (bq) { o[id].q += +bq.dataset.q; if (o[id].q < 1) delete o[id]; }
      else if (e.target.closest('[data-rm]')) delete o[id];
      else return;
      save(o); paint();
      var again = $('li[data-id="' + id + '"] [data-q="' + (bq ? bq.dataset.q : '1') + '"]', linesBox);
      if (again) again.focus(); else (($('li [data-q]', linesBox)) || $('#s-menu')).focus && (($('li [data-q]', linesBox)) || $('#s-menu')).focus();
    });
    summary.addEventListener('click', function (e) {
      var x = e.target.closest('[data-uncheck]'); if (!x) return;
      if (x.dataset.uncheck === 'line') { var o = load(); delete o[x.dataset.val]; save(o); }
      else { var box = $$('input[name="' + x.dataset.uncheck + '"]', form).filter(function (i) { return i.value === x.dataset.val; })[0]; if (box) box.checked = false; }
      paint();
      var first = $('.x', summary); (first || $('[data-summary]')).focus && (first ? first.focus() : null);
    });

    /* contact fields: validate on submit, clear an error as soon as it's fixed */
    var notes = $('#f-notes'), cnt = $('#c-notes');
    notes.addEventListener('input', function () { cnt.textContent = notes.value.length + ' / 500'; });
    var dateIn = $('#f-date'), d0 = new Date(); d0.setMinutes(d0.getMinutes() - d0.getTimezoneOffset());
    dateIn.min = d0.toISOString().slice(0, 10);
    var checks = {
      'f-name': function (v) { return v.trim() ? '' : 'Please add your name.'; },
      'f-email': function (v) { return !v.trim() ? 'Please add an email so the kitchen can reply.' : (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim()) ? '' : 'That email looks incomplete.'); },
      'f-date': function (v) { return v ? '' : 'Which day is it for?'; }
    };
    var setErr = function (id, msg) {
      var f = document.getElementById(id), e = document.getElementById('e-' + id.slice(2));
      e.textContent = msg; if (msg) f.setAttribute('aria-invalid', 'true'); else f.removeAttribute('aria-invalid');
    };
    Object.keys(checks).forEach(function (id) {
      var f = document.getElementById(id);
      f.addEventListener('input', function () { if (f.getAttribute('aria-invalid')) setErr(id, checks[id](f.value)); });
    });
    var sent = $('[data-sent]'), panel = $('[data-panel]'), status = $('[data-status]');
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var bad = null;
      Object.keys(checks).forEach(function (id) { var m = checks[id](document.getElementById(id).value); setErr(id, m); if (m && !bad) bad = id; });
      var s = state(), items = plan(s);
      if (!items.length && !bad) { status.textContent = 'The table is empty: pick at least one thing to eat.'; glide($('[data-group="mains"]'), { focus: true }); return; }
      if (bad) { status.textContent = 'A couple of things are missing; they are marked above.'; var b = document.getElementById(bad); glide(b, { then: function () { b.focus({ preventScroll: true }); } }); return; }
      status.textContent = '';
      $('[data-sent-email]').textContent = $('#f-email').value.trim();
      $('[data-sent-list]').innerHTML = '<li><b>' + s.people + ' people, ' + (s.mode === 'catering' ? 'catering' : 'family meal') + '</b>, ' + esc(dateIn.value) + ($('#f-time').value ? ' at ' + esc($('#f-time').value) : '') + '</li>' + items.map(function (i) { return '<li>' + esc(i.name) + ': ' + esc(i.amt) + '</li>'; }).join('');
      panel.hidden = true; sent.hidden = false; $('.side-jump').hidden = true;
      glide(sent, { focus: true });
    });
    $('[data-edit]').addEventListener('click', function () { sent.hidden = true; panel.hidden = false; $('.side-jump').hidden = false; glide(panel, { then: function () { $('#f-name').focus({ preventScroll: true }); } }); });

    /* phones: the bottom bar steps aside while you fill in the form */
    var util = $('.util'), sendBox = $('#send');
    if (util && sendBox && 'IntersectionObserver' in window) new IntersectionObserver(function (es) { util.classList.toggle('is-hidden', es[0].isIntersecting); }, { rootMargin: '0px 0px -30% 0px' }).observe(sendBox);
    window.addEventListener('storage', paint);
    paint();
    if (location.hash === '#table' && q.get('mode')) setTimeout(function () { window.scrollTo({ top: glideY($('#table')), behavior: 'instant' }); }, 0);
  }

  /* ---------- every same-page link glides; the logo glides home ---------- */
  document.addEventListener('click', function (e) {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    var a = e.target.closest && e.target.closest('a[href]'); if (!a || a.target === '_blank') return;
    var url; try { url = new URL(a.href, location.href); } catch (err) { return; }
    var same = url.origin === location.origin && url.pathname.replace(/index\.html$/, '') === location.pathname.replace(/index\.html$/, '');
    if (!same) return;
    if (a.classList.contains('wordmark')) {
      e.preventDefault();
      if (location.hash) history.pushState(null, '', location.pathname + location.search);
      var h1 = $('main h1');
      glide(0, { then: function () { if (h1) { h1.setAttribute('tabindex', '-1'); h1.focus({ preventScroll: true }); } } });
      return;
    }
    if (!url.hash || url.hash === '#' || url.search !== location.search) return;
    var t = document.getElementById(decodeURIComponent(url.hash.slice(1)));
    if (!t || !t.getClientRects().length) return;
    e.preventDefault();
    if (mnav) mnav.open = false;
    if (location.hash !== url.hash) history.pushState(null, '', url.hash);
    glide(t, { focus: true });
  });

  /* closing "More questions" brings the FAQ heading back if it scrolled away */
  var faqMore = $('.faq-more'), faqHead = $('.faq-head');
  if (faqMore && faqHead) faqMore.addEventListener('toggle', function () {
    if (!faqMore.open && faqHead.getBoundingClientRect().top < stickyOffset() - 4) glide(faqHead);
  });
})();
