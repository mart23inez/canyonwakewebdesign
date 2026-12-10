// Ortega Street Barbers (concept): page behaviour. Vanilla JS, no dependencies.
// Home: catalogue filter + mini fade charts, the cut card builder (chart, lines, "say it like this"), filing the card
// for booking (sessionStorage, nothing is sent), the show-at-the-chair view, FAQ "More questions", logo to top.
// Book: barber-first booking and the front-desk question mode in one form (action="FORM_ENDPOINT", sends nothing).
(function () {
  'use strict';
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return [].slice.call((r || document).querySelectorAll(s)); };
  var glide = function (el, block) { if (el) el.scrollIntoView({ behavior: reduce.matches ? 'auto' : 'smooth', block: block || 'start' }); };
  var KEY = 'ortega-cut-card';

  // ---------- shared cut vocabulary ----------
  var GUARD_MM = { '0': 0, '0.5': 1.5, '1': 3, '2': 6, '3': 10 };
  var GUARD_SAY = { '0': 'bare skin', '0.5': 'a half guard', '1': 'a number one', '2': 'a number two', '3': 'a number three' };
  var GUARD_TAG = { '0': 'bare', '0.5': '#½', '1': '#1', '2': '#2', '3': '#3' };
  var SIDES_SAY = { '2': 'number one', '6': 'number two', '10': 'number three', '13': 'number four', '19': 'scissors' };
  var SIDES_TAG = { '2': '#1', '6': '#2', '10': '#3', '13': '#4', '19': 'scissors' };
  var TOP_MM = { short: 20, mid: 50, long: 85 };
  var TOP_SAY = { short: 'under an inch on top', mid: 'about two inches on top', long: 'over three inches on top', same: 'the same length on top' };
  var TOP_TAG = { short: 'Under an inch', mid: '1 to 3 inches', long: 'Over 3 inches', same: 'Same as the sides' };
  var FIN_SAY = { textured: 'textured', 'side-part': 'with a side part', slick: 'combed back', fringe: 'fringe pushed forward', natural: 'left natural' };
  var FIN_TAG = { textured: 'textured', 'side-part': 'side part', slick: 'combed back', fringe: 'fringe forward', natural: 'natural' };
  var NECK_TAG = { tapered: 'Tapered', blocked: 'Squared', rounded: 'Rounded' };
  var FADE_NAME = { skin: 'Skin fade', low: 'Low fade', mid: 'Mid fade', high: 'High fade', taper: 'Taper', scissor: 'Scissors only', even: 'One length' };
  var BAND = { skin: [0.03, 0.3], low: [0.03, 0.17], mid: [0.03, 0.32], high: [0.03, 0.46], taper: [0, 0.09], scissor: [0, 0.14] };

  function nearest(map, v) { var best = null; Object.keys(map).forEach(function (k) { if (best === null || Math.abs(+k - v) < Math.abs(+best - v)) best = k; }); return best; }
  function ease(x) { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); }
  // length in mm at t (0 = neckline, 1 = front hairline)
  function lengthAt(c, t) {
    var sides = +c.sides, start = GUARD_MM[c.start] != null ? GUARD_MM[c.start] : +c.start;
    var top = c.top === 'same' ? sides : TOP_MM[c.top];
    if (c.fade === 'even') return sides;
    if (c.fade === 'scissor') start = Math.max(start, sides * 0.45);
    var b = BAND[c.fade] || BAND.mid, L;
    if (t <= b[0]) L = start;
    else if (t < b[1]) L = start + (sides - start) * ease((t - b[0]) / (b[1] - b[0]));
    else L = sides;
    if (t > 0.5) L = L + (top - L) * ease((t - 0.5) / 0.16);
    if (c.finish === 'fringe' && t > 0.88) L *= 1 + 0.12 * ease((t - 0.88) / 0.12);
    return L;
  }

  // ---------- chart drawing ----------
  var NS = 'http://www.w3.org/2000/svg';
  function el(tag, attrs, parent) { var n = document.createElementNS(NS, tag); for (var k in attrs) n.setAttribute(k, attrs[k]); if (parent) parent.appendChild(n); return n; }
  function chartPaths(c, x0, x1, base, h) {
    var y = function (mm) { return base - h * Math.sqrt(Math.min(mm, 100) / 100); };
    var d = '', n = 64;
    for (var i = 0; i <= n; i++) { var t = i / n; d += (i ? 'L' : 'M') + (x0 + (x1 - x0) * t).toFixed(1) + ' ' + y(lengthAt(c, t)).toFixed(1); }
    return { edge: d, area: d + 'L' + x1 + ' ' + base + 'L' + x0 + ' ' + base + 'Z', y: y };
  }

  function bigChart(svg, c) {
    var X0 = 52, X1 = 408, BASE = 172, H = 150;
    if (!svg.dataset.ready) {
      svg.dataset.ready = '1';
      var g = el('g', { 'class': 'grid' }, svg);
      [[0, 'Skin'], [3, '#1'], [6, '#2'], [13, '#4'], [25, '1 in'], [76, '3 in']].forEach(function (r) {
        var yy = BASE - H * Math.sqrt(r[0] / 100);
        el('line', { x1: X0, x2: X1, y1: yy, y2: yy }, g);
        el('text', { x: X0 - 8, y: yy + 3.5, 'text-anchor': 'end' }, g).textContent = r[1];
      });
      el('rect', { 'class': 'fade-band', y: 14, height: BASE - 14, x: X0, width: 10 }, svg);
      el('text', { 'class': 'fade-lbl', y: 26, x: X0 + 6 }, svg).textContent = 'FADE';
      el('path', { 'class': 'area' }, svg); el('path', { 'class': 'edge' }, svg);
      var z = el('g', { 'class': 'zones' }, svg);
      [[0, 'Neck', 'start'], [0.27, 'Sides', 'middle'], [0.55, 'Crown', 'middle'], [0.8, 'Top', 'middle'], [1, 'Front', 'end']].forEach(function (r) {
        el('text', { x: X0 + (X1 - X0) * r[0], y: 198, 'text-anchor': r[2] }, z).textContent = r[1];
      });
    }
    var p = chartPaths(c, X0, X1, BASE, H);
    svg.querySelector('.area').setAttribute('d', p.area);
    svg.querySelector('.edge').setAttribute('d', p.edge);
    var band = svg.querySelector('.fade-band'), lbl = svg.querySelector('.fade-lbl'), b = BAND[c.fade];
    if (b) {
      var bx = X0 + (X1 - X0) * b[0], bw = Math.max(8, (X1 - X0) * (b[1] - b[0]));
      band.setAttribute('x', bx.toFixed(1)); band.setAttribute('width', bw.toFixed(1)); band.style.display = '';
      lbl.setAttribute('x', (bx + 5).toFixed(1)); lbl.textContent = c.fade === 'taper' ? 'TAPER' : c.fade === 'scissor' ? 'SCISSORS' : 'FADE'; lbl.style.display = '';
    } else { band.style.display = 'none'; lbl.style.display = 'none'; }
    svg.querySelector('desc').textContent = describe(c);
  }

  function describe(c) {
    var t = [0, 0.27, 0.8].map(function (x) { return Math.round(lengthAt(c, x)); });
    return 'About ' + t[0] + ' mm at the neckline, ' + t[1] + ' mm on the sides and ' + t[2] + ' mm on top.';
  }

  // ---------- words for the card ----------
  function lines(c) {
    var sides;
    if (c.fade === 'even') sides = 'One length all over, ' + SIDES_TAG[c.sides];
    else if (c.fade === 'scissor') sides = 'Scissors over comb, no clipper line';
    else if (c.fade === 'taper') sides = 'Taper at the neck and sideburns, ' + SIDES_TAG[c.sides] + ' above';
    else sides = FADE_NAME[c.fade] + ' from ' + GUARD_TAG[c.start] + ', ' + SIDES_TAG[c.sides] + ' above';
    var top = c.fade === 'even' ? 'Same as the sides' : TOP_TAG[c.top] + ', ' + FIN_TAG[c.finish];
    return { sides: sides, top: top, neck: NECK_TAG[c.neck], extras: c.extras.length ? c.extras.join(', ') : 'None' };
  }
  function say(c) {
    var s;
    if (c.fade === 'even') s = 'A ' + SIDES_SAY[c.sides] + ' all over, edged up';
    else {
      if (c.fade === 'scissor') s = 'Scissors only on the sides';
      else if (c.fade === 'taper') s = 'A taper at the neckline and sideburns, ' + SIDES_SAY[c.sides] + ' on the sides';
      else s = FADE_NAME[c.fade] + (c.fade === 'skin' ? '' : ' from ' + GUARD_SAY[c.start]) + ', ' + SIDES_SAY[c.sides] + ' on the sides';
      s += ', ' + TOP_SAY[c.top] + ', ' + FIN_SAY[c.finish];
    }
    s += (c.fade === 'taper' && c.neck === 'tapered') ? '.' : ', ' + NECK_TAG[c.neck].toLowerCase() + ' at the neck.';
    if (c.extras.length) s += ' Plus ' + c.extras.map(function (e) { return e.toLowerCase(); }).join(' and ') + '.';
    return s.charAt(0).toUpperCase() + s.slice(1);
  }

  // ---------- logo goes to the top ----------
  $$('[data-top]').forEach(function (a) {
    a.addEventListener('click', function (e) {
      if (location.pathname.split('/').pop() === a.getAttribute('href') || a.getAttribute('href') === '#top' || (/index\.html$|\/$/.test(location.pathname) && a.getAttribute('href') === 'index.html')) {
        e.preventDefault(); window.scrollTo({ top: 0, behavior: reduce.matches ? 'auto' : 'smooth' });
        history.replaceState(null, '', location.pathname);
      }
    });
  });

  // ---------- reveal-on-view for the full-bleed photo ----------
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); } }); }, { threshold: 0.2 });
    $$('.bleed').forEach(function (b) { io.observe(b); });
  } else $$('.bleed').forEach(function (b) { b.classList.add('is-in'); });

  // ======================================================= HOME =======================================================
  var form = $('#cut-form');
  if (form) {
    var card = $('#the-card'), status = $('#cc-status'), chart = $('#fade-chart');
    var read = function () {
      var c = {}; ['fade', 'start', 'sides', 'top', 'finish', 'neck'].forEach(function (n) { var i = form.querySelector('input[name="' + n + '"]:checked'); c[n] = i ? i.value : ''; });
      c.extras = $$('input[name="extra"]:checked', form).map(function (i) { return i.value; });
      return c;
    };
    var setRadio = function (n, v) { var i = form.querySelector('input[name="' + n + '"][value="' + v + '"]'); if (i) i.checked = true; };
    var lastLines = {};
    var render = function (animate) {
      var c = read(), l = lines(c);
      bigChart(chart, c);
      Object.keys(l).forEach(function (k) {
        var dd = card.querySelector('[data-cc="' + k + '"]');
        if (dd.textContent !== l[k]) { dd.textContent = l[k]; if (animate) { dd.classList.remove('is-new'); void dd.offsetWidth; dd.classList.add('is-new'); } }
      });
      $('#cc-say').innerHTML = '<span>Say it like this:</span> “' + say(c) + '”';
      // the start-point row only matters for fades
      $$('.punch-row', form)[1].style.opacity = /skin|low|mid|high/.test(c.fade) ? '' : '.45';
      lastLines = l;
      return c;
    };
    var filed = false;
    form.addEventListener('change', function (e) {
      var t = e.target;
      if (t.name === 'fade' && t.value === 'skin') setRadio('start', '0');
      if (t.name === 'start' && t.value !== '0' && read().fade === 'skin') setRadio('fade', 'mid');
      if (t.name === 'fade' && t.value === 'even') setRadio('top', 'same');
      if (t.name === 'top' && t.value !== 'same' && read().fade === 'even') setRadio('fade', 'taper');
      render(true);
      if (filed) { filed = false; card.classList.remove('is-filed'); status.innerHTML = 'Changed since you filed it. File it again to keep the new version.'; }
    });
    // restore a card filed earlier this visit
    try {
      var saved = JSON.parse(sessionStorage.getItem(KEY) || 'null');
      if (saved && saved.c) {
        ['fade', 'start', 'sides', 'top', 'finish', 'neck'].forEach(function (n) { setRadio(n, saved.c[n]); });
        $$('input[name="extra"]', form).forEach(function (i) { i.checked = saved.c.extras.indexOf(i.value) > -1; });
        filed = true; card.classList.add('is-filed');
        status.innerHTML = 'This card is on file for your booking. <a href="book.html">Book a chair</a>';
      }
    } catch (err) {}
    render(false);

    $('#cc-file').addEventListener('click', function () {
      var c = read();
      try { sessionStorage.setItem(KEY, JSON.stringify({ c: c, lines: lines(c), say: say(c) })); } catch (err) {}
      filed = true;
      card.classList.remove('is-filed'); void card.offsetWidth; card.classList.add('is-filed');
      status.innerHTML = 'Filed. It is attached when you book, and kept on this device only. <a href="book.html">Book a chair</a>';
    });

    // ---- show it at the chair ----
    var sheet = $('#show-card'), slot = $('#show-slot'), dock = $('.dock'), opener = null;
    var close = function () {
      sheet.hidden = true; slot.innerHTML = ''; document.body.style.overflow = '';
      if (dock) dock.classList.remove('is-away');
      if (opener) opener.focus();
    };
    $('#cc-show').addEventListener('click', function () {
      opener = this;
      var copy = card.cloneNode(true);
      copy.removeAttribute('id'); copy.removeAttribute('aria-labelledby');
      $$('[id]', copy).forEach(function (n) { n.removeAttribute('id'); });
      copy.setAttribute('aria-label', 'Your cut card');
      slot.appendChild(copy);
      sheet.hidden = false; document.body.style.overflow = 'hidden';
      if (dock) dock.classList.add('is-away');
      $('#show-close').focus();
    });
    $('#show-close').addEventListener('click', close);
    sheet.addEventListener('click', function (e) { if (e.target === sheet) close(); });
    document.addEventListener('keydown', function (e) {
      if (sheet.hidden) return;
      if (e.key === 'Escape') { e.preventDefault(); close(); }
      if (e.key === 'Tab') { e.preventDefault(); $('#show-close').focus(); } // the only control inside
    });

    // ---- the catalogue: mini charts, "put this on my card", filter chips ----
    $$('.cut').forEach(function (li) {
      var p = li.dataset.profile.split(','), body = $('.cut-body', li), kind = li.dataset.kind;
      var name = $('h3', li).textContent;
      if (kind !== 'beard') {
        var c = { fade: p[0], start: nearest(GUARD_MM, +p[1]), sides: p[2], top: p[3], finish: p[4], neck: p[5], extras: [] };
        // the mini chart stretches to fill a taller card (non-scaling strokes keep the lines crisp)
        var svg = el('svg', { 'class': 'mini', viewBox: '0 0 240 54', preserveAspectRatio: 'none', role: 'img', 'aria-label': 'Length from neckline to front: ' + describe(c) });
        [0.27, 0.55, 0.8].forEach(function (x) { el('line', { 'class': 'tick', x1: 240 * x, x2: 240 * x, y1: 0, y2: 50 }, svg); });
        el('line', { 'class': 'base', x1: 0, x2: 240, y1: 50, y2: 50 }, svg);
        var mp = chartPaths(c, 0, 240, 50, 44);
        el('path', { 'class': 'area', d: mp.area }, svg); el('path', { 'class': 'edge', d: mp.edge }, svg);
        body.insertBefore(svg, $('.ask', body));
        var axis = document.createElement('p'); axis.className = 'mini-axis'; axis.setAttribute('aria-hidden', 'true');
        axis.innerHTML = '<span>Neck</span><span>Sides</span><span>Top</span><span>Front</span>';
        body.insertBefore(axis, $('.ask', body));
      }
      var b = document.createElement('button');
      b.type = 'button'; b.className = 'use-cut';
      b.innerHTML = '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M10 4v12M4 10h12"/></svg>' + (kind === 'beard' ? 'Add to my cut card' : 'Put this on my cut card');
      b.setAttribute('aria-label', (kind === 'beard' ? 'Add ' : 'Put ') + name + ' on my cut card');
      body.appendChild(b);
      b.addEventListener('click', function () {
        if (kind === 'beard') {
          var want = p[0] === 'shave' ? 'Hot-towel shave' : 'Beard trim';
          var box = form.querySelector('input[name="extra"][value="' + want + '"]'); if (box) box.checked = true;
        } else {
          setRadio('fade', p[0]);
          setRadio('start', nearest(GUARD_MM, +p[1]));
          setRadio('sides', nearest(SIDES_SAY, +p[2]));
          setRadio('top', p[3]); setRadio('finish', p[4]); setRadio('neck', p[5]);
        }
        render(true);
        filed = false; card.classList.remove('is-filed');
        status.textContent = name + (kind === 'beard' ? ' is added to your card.' : ' is on your card. Change anything you like.');
        card.classList.remove('is-bump'); void card.offsetWidth; card.classList.add('is-bump');
        glide(window.innerWidth < 1000 ? card : $('#cut-card'), window.innerWidth < 1000 ? 'center' : 'start');
      });
    });

    var chips = $$('.chip'), cuts = $$('.cut'), cStatus = $('.cuts-status');
    var LABEL = { all: 'all 14 cuts', fade: 'fades', taper: 'tapers', scissor: 'scissor cuts', clipper: 'clipper cuts', beard: 'beard and shave' };
    chips.forEach(function (chip) {
      chip.addEventListener('click', function () {
        var f = chip.dataset.filter, n = 0;
        chips.forEach(function (c) { c.setAttribute('aria-pressed', String(c === chip)); });
        cuts.forEach(function (li) {
          var on = f === 'all' || li.dataset.kind === f;
          li.hidden = !on;
          if (on) { n++; li.classList.remove('is-in'); void li.offsetWidth; li.classList.add('is-in'); }
        });
        var list = $('#cut-list'); if (list.scrollLeft) list.scrollTo({ left: 0, behavior: reduce.matches ? 'auto' : 'smooth' });
        cStatus.textContent = f === 'all' ? 'Showing all 14 cuts.' : 'Showing ' + n + ' ' + LABEL[f] + '.';
      });
    });
  }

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

  // ======================================================= BOOK =======================================================
  var bf = $('#book-form');
  if (bf) {
    var page = document.body, sum = {}, modeBtns = $$('.mode button');
    $$('[data-sum]').forEach(function (d) { sum[d.dataset.sum] = d; });
    var put = function (k, v) { var d = sum[k]; if (d && d.textContent !== v) { d.textContent = v; d.classList.remove('is-new'); void d.offsetWidth; d.classList.add('is-new'); } };
    var setMode = function (desk, focus) {
      page.classList.toggle('is-desk', desk);
      modeBtns.forEach(function (b) { b.setAttribute('aria-pressed', String((b.dataset.mode === 'desk') === desk)); });
      $$('.booking-only input, .booking-only textarea').forEach(function (i) { i.disabled = desk; });
      $('#f-kind').value = desk ? 'Front desk question' : 'Booking request';
      $('#submit-label').textContent = desk ? 'Send my question' : 'Request this chair';
      put('mode', desk ? 'A question for the front desk' : 'A booking request');
      if (focus) { var f = desk ? $('#f-question') : $('input[name="barber"]:checked') || $('input[name="barber"]'); if (f) f.focus({ preventScroll: true }); }
    };
    modeBtns.forEach(function (b) { b.addEventListener('click', function () { setMode(b.dataset.mode === 'desk', true); history.replaceState(null, '', b.dataset.mode === 'desk' ? '#front-desk' : location.pathname + location.search); }); });

    var barberName = { mateo: 'Mateo Ruiz, chair 1', jordan: 'Jordan Ellis, chair 2', alex: 'Alex Rivera, chair 3', any: 'First free barber' };
    var update = function () {
      var b = $('input[name="barber"]:checked'), d = $('input[name="day"]:checked'), t = $('input[name="time"]:checked');
      put('barber', b ? barberName[b.value] : 'Not picked yet');
      put('when', d ? d.dataset.label + (t ? ', ' + t.value.toLowerCase() : '') : 'Not picked yet');
    };
    bf.addEventListener('change', update);
    bf.addEventListener('input', function (e) { var f = e.target.closest('.field'); if (f && e.target.value.trim()) { f.classList.remove('is-bad'); e.target.removeAttribute('aria-invalid'); } });
    bf.addEventListener('change', function (e) { if (e.target.name === 'barber') $('#barber-err').hidden = true; });

    // build the next 14 days (dates only: the shop's real days and hours replace this at launch)
    var days = $('#days'), names = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'], months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    for (var i = 0; i < 14; i++) {
      var dt = new Date(); dt.setDate(dt.getDate() + i);
      var lab = document.createElement('label');
      var label = (i === 0 ? 'Today' : i === 1 ? 'Tomorrow' : names[dt.getDay()]) + ' ' + months[dt.getMonth()] + ' ' + dt.getDate();
      lab.innerHTML = '<input type="radio" name="day" value="' + dt.toISOString().slice(0, 10) + '" data-label="' + label + '"><span><small>' + (i === 0 ? 'Today' : names[dt.getDay()]) + '</small><b>' + dt.getDate() + '</b><small>' + months[dt.getMonth()] + '</small></span>';
      $('input', lab).setAttribute('aria-label', label);
      days.appendChild(lab);
    }

    // ?barber= from the barbers' "Book with" links
    var want = new URLSearchParams(location.search).get('barber');
    if (want) { var r = $('input[name="barber"][value="' + want + '"]'); if (r) r.checked = true; }
    if (location.hash === '#front-desk') setMode(true, false); else setMode(false, false);
    window.addEventListener('hashchange', function () { if (location.hash === '#front-desk') { setMode(true, true); glide($('.mode')); } });
    update();

    // the cut card filed on the home page, attached as a locked chip
    var chip = $('#card-chip'), cardField = $('#f-card');
    var showChip = function () {
      var saved = null; try { saved = JSON.parse(sessionStorage.getItem(KEY) || 'null'); } catch (err) {}
      if (saved && saved.say) {
        chip.classList.remove('is-empty');
        chip.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="6" width="18" height="13" rx="1.5"/><circle cx="12" cy="9" r="1.2"/><path d="M7 13h10M7 16h6"/></svg><div><b>Your cut card is attached</b><p>“' + saved.say + '”</p></div><button type="button" id="chip-drop">Remove</button>';
        cardField.value = saved.say; cardField.disabled = false;
        put('card', saved.lines.sides);
        $('#chip-drop').addEventListener('click', function () { try { sessionStorage.removeItem(KEY); } catch (err) {} showChip(); $('#f-notes').focus(); });
      } else {
        chip.classList.add('is-empty');
        chip.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="6" width="18" height="13" rx="1.5"/><circle cx="12" cy="9" r="1.2"/><path d="M7 13h10M7 16h6"/></svg><div><b>No cut card yet</b><p>Describe the cut below, or <a href="index.html#cut-card">write a cut card</a> first. It takes a minute.</p></div>';
        cardField.value = ''; cardField.disabled = true;
        put('card', 'None attached');
      }
    };
    showChip();

    // validation in place, then an in-place confirmation (nothing is sent: action is FORM_ENDPOINT)
    bf.addEventListener('submit', function (e) {
      e.preventDefault();
      var desk = page.classList.contains('is-desk'), bad = null;
      var need = desk ? ['#f-name', '#f-contact', '#f-question'] : ['#f-name', '#f-contact'];
      $$('.field', bf).forEach(function (f) { f.classList.remove('is-bad'); });
      need.forEach(function (s) { var i = $(s); if (!i.value.trim()) { i.closest('.field').classList.add('is-bad'); i.setAttribute('aria-invalid', 'true'); bad = bad || i; } else i.removeAttribute('aria-invalid'); });
      if (!desk && !$('input[name="barber"]:checked')) { bad = bad || $('input[name="barber"]'); $('#barber-err').hidden = false; } else $('#barber-err').hidden = true;
      if (bad) { glide(bad.closest('.step') || bad, 'center'); bad.focus({ preventScroll: true }); return; }
      var done = $('#done');
      $('#done-h').textContent = desk ? 'Question sent to the front desk.' : 'Chair requested.';
      $('#done-p').textContent = desk
        ? 'In the real site this goes to the shop, and they reply by email or text. This concept sends nothing.'
        : 'In the real site the shop confirms the time by email' + (cardField.value ? ', with your cut card attached' : '') + '. This concept sends nothing.';
      bf.hidden = true; done.classList.add('is-on');
      glide(done, 'center'); done.focus({ preventScroll: true });
    });
    $('#done-again').addEventListener('click', function () { $('#done').classList.remove('is-on'); bf.hidden = false; glide(bf); });
  }
})();
