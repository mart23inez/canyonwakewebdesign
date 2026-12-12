/* Juniper House box office (concept): the seat map. 8 rows x 12 seats, an aisle between 6 and 7.
   One room, one seat colour: the only differences are open, yours, taken, wheelchair space (W) and companion seat (C).
   Row H seats 1 and 12 are wheelchair spaces, 2 and 11 their companion seats. The floor is raked: one step per row.
   No prices anywhere: "added at launch". A hold request is confirmed in place and sends nothing. */
(function () {
  'use strict';
  var JH = window.JH; if (!JH) return;
  var $ = function (s) { return document.querySelector(s); };
  var $$ = function (s) { return [].slice.call(document.querySelectorAll(s)); };
  var ROWS = 'ABCDEFGH', LIMIT = 4;
  var ORD = ['1st', '2nd', '3rd', '4th', '5th', '6th', '7th', '8th'];
  var rowWhere = function (r) { return r === 0 ? 'front row, nearest the stage' : r === 7 ? 'back row, step-free' : ORD[r] + ' row from the stage'; };
  var cap = function (t) { return t.charAt(0).toUpperCase() + t.slice(1); };
  var esc = function (t) { return String(t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var seats = [];
  for (var r = 0; r < 8; r++) for (var n = 1; n <= 12; n++) {
    var kind = r === 7 && (n === 1 || n === 12) ? 'W' : r === 7 && (n === 2 || n === 11) ? 'C' : '';
    seats.push({ i: seats.length, r: r, n: n, id: ROWS[r] + n, kind: kind });
  }
  var byId = {}; seats.forEach(function (s) { byId[s.id] = s; });

  var params = new URLSearchParams(location.search);
  var show = JH.shows.filter(function (s) { return s.key === params.get('show'); })[0] || JH.shows[0];
  // links from the home page's room explorer arrive with ?zone=: those rows are pointed out, the seats keep one colour
  var ZONE_ROWS = { front: [0, 2, 'Rows A to C are the three nearest the stage.'], middle: [3, 5, 'Rows D to F are the middle of the room.'], back: [6, 7, 'Rows G and H are the top two steps, nearest the bar rail.'], access: [7, 7, 'Row H has the wheelchair spaces (H1, H12) and companion seats (H2, H11).'] };
  var zoneHint = ZONE_ROWS[params.get('zone')] || null;
  var phone = window.matchMedia('(max-width: 699px)').matches;
  var cart = [], cursor = 0, view = phone && !zoneHint ? 'list' : 'map', rowsShown = 3;
  var phoneMQ = window.matchMedia('(max-width: 699px)');
  var WC = '<svg class="wc-ico" viewBox="0 0 24 24" aria-hidden="true"><circle cx="11.2" cy="3.9" r="2"/><path d="M10.6 7.4v6.4h5.4l2.8 5.8M10.6 10.2h5"/><path d="M7.2 12.2a5 5 0 1 0 7.9 5.8"/></svg>';
  var taken = function (s) { return show.taken.indexOf(s.id) > -1; };
  var mine = function (s) { return cart.indexOf(s.id) > -1; };
  var kindName = function (s) { return s.kind === 'W' ? 'wheelchair space' : s.kind === 'C' ? 'companion seat' : ''; };
  var openCount = function (sh) { return 96 - sh.taken.length; };

  /* ---------- the show picker: scales to any number of nights ---------- */
  var spBtn = $('#sp-btn'), spPanel = $('#sp-panel'), spList = $('#sp-list'), look = 'all';
  function dateChip(s) { return '<span class="nt-date ' + s.look + '"><b>' + s.date.num + '</b>' + esc(s.date.month) + '</span>'; }
  /* the sample months, from the first night's month to the last night's month (no sample data before December) */
  var calMonths = (function () {
    var out = [], first = JH.shows[0].offset, last = JH.shows[JH.shows.length - 1].offset;
    var off = first - (JH.dateFor(first).num - 1);
    while (off <= last) {
      var lab = JH.dateFor(off).monthLong, end = off;
      while (JH.dateFor(end + 1).monthLong === lab) end++;
      out.push({ label: lab, start: off, end: end });
      off = end + 1;
    }
    return out;
  })();
  var monthOf = function (s) { for (var i = 0; i < calMonths.length; i++) if (s.offset >= calMonths[i].start && s.offset <= calMonths[i].end) return i; return 0; };
  var calM = monthOf(show);
  function setMonth(i, keepFocus) {
    i = Math.max(0, Math.min(calMonths.length - 1, i));
    if (i === calM) return;
    calM = i; renderPicker();
    if (keepFocus) { var o = spList.querySelector('.sp-opt:not(.is-other)') || spList.querySelector('.sp-opt'); if (o) o.focus({ preventScroll: true }); }
  }
  function renderPicker() {
    spBtn.innerHTML = dateChip(show) + '<span class="sp-copy">' + (show.days < 2 ? '<em class="sp-stamp">' + esc(show.rel) + '</em>' : '') + '<small>' + esc(show.date.full) + ' · set ' + esc(show.time) + '</small><b>' + esc(show.name) + '</b><span>' + esc(show.genre) + ' · ' + openCount(show) + ' of 96 seats open</span></span><svg class="sp-chev" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>';
    spBtn.setAttribute('aria-label', 'Night: ' + show.name + ', ' + show.date.full + ', set ' + show.time + '. Choose another night');
    var k = JH.shows.indexOf(show);
    $('#sp-prev').disabled = k === 0; $('#sp-next').disabled = k === JH.shows.length - 1;
    /* round 10: ONE month at a time (Sunday to Saturday rows). Days outside the month are shown dim, as on a
       wall calendar; Sun to Wed are dark nights, Thu to Sat carry the sample shows */
    var byOff = {}, html = '', M = calMonths[calM];
    JH.shows.forEach(function (s) { byOff[s.offset] = s; });
    var DOWS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    var sun0 = M.start - DOWS.indexOf(JH.dateFor(M.start).short);
    for (var sun = sun0; sun <= M.end; sun += 7) {
      var cells = '', thu = JH.dateFor(sun + 4);
      for (var d = 0; d < 7; d++) {
        var off = sun + d, dt = JH.dateFor(off), past = JH.toFri + off < 0, s = byOff[off], other = off < M.start || off > M.end;
        if (d < 4) { cells += '<li class="cal-off' + (past ? ' is-past' : '') + (other ? ' is-other' : '') + '" aria-hidden="true">' + dt.num + '</li>'; continue; }
        if (s && (look === 'all' || s.look === look)) {
          var on = s === show;
          cells += '<li role="option" class="sp-opt' + (other ? ' is-other' : '') + '" tabindex="-1" data-show="' + s.key + '" aria-selected="' + on + '" aria-label="' + esc(s.name + ', ' + s.date.full + ', set ' + s.time + ', ' + openCount(s) + ' of 96 open') + '">' +
            '<span class="sp-dnum">' + dt.num + (s.days < 2 ? '<em class="sp-stamp">' + esc(s.rel) + '</em>' : '<small>' + esc(s.date.short) + '</small>') + '</span>' +
            '<span class="sp-o-copy"><b>' + esc(s.name) + '</b><small>set ' + esc(s.time) + ' · ' + esc(s.genre.toLowerCase()) + '</small><span class="sp-open">' + openCount(s) + ' of 96 open</span></span></li>';
        } else {
          cells += '<li class="cal-filler' + (past ? ' is-past' : '') + (other ? ' is-other' : '') + '" aria-hidden="true"><span class="sp-dnum">' + dt.num + '<small>' + esc(dt.short) + '</small></span></li>';
        }
      }
      html += '<li class="sp-week" role="group" aria-label="' + esc('Week of ' + thu.month + ' ' + thu.num) + '"><ul class="sp-wkrow" role="presentation">' + cells + '</ul></li>';
    }
    $('#cal-mtitle').textContent = M.label;
    $('#cal-mprev').disabled = calM === 0; $('#cal-mnext').disabled = calM === calMonths.length - 1;
    $('#cal-mprev').setAttribute('aria-label', calM > 0 ? 'Previous month, ' + calMonths[calM - 1].label : 'Previous month');
    $('#cal-mnext').setAttribute('aria-label', calM < calMonths.length - 1 ? 'Next month, ' + calMonths[calM + 1].label : 'Next month');
    spList.innerHTML = html;
    var last = JH.shows[JH.shows.length - 1];
    $('#sp-count').innerHTML = JH.shows.length + ' nights, through ' + last.date.month + ' ' + last.date.num + '.<span class="owner-note"> Sample nights; the real calendar is added at launch.</span>';
  }
  /* anything that opens also closes with its opening motion reversed: the element keeps its place while
     .is-closing fades it back out (styles.css), then it is hidden. Opening again mid-close simply cancels the close. */
  function shut(el) {
    if (el.hidden || el.classList.contains('is-closing')) return;
    if (JH.reduce.matches) { el.hidden = true; return; }
    el.classList.add('is-closing');
    el._shut = setTimeout(function () { el.hidden = true; el.classList.remove('is-closing'); }, 220);
  }
  function unshut(el) { clearTimeout(el._shut); el.classList.remove('is-closing'); el.hidden = false; }
  function isOpen(el) { return !el.hidden && !el.classList.contains('is-closing'); }
  function openPicker() {
    if (calM !== monthOf(show)) { calM = monthOf(show); renderPicker(); }
    var bar = $('.sp-bar'); spPanel.style.top = phoneMQ.matches ? '' : (bar.offsetTop + bar.offsetHeight + 10) + 'px';
    if (phoneMQ.matches) { document.documentElement.classList.add('modal-open'); if (window.JH && JH.lenis) JH.lenis.stop(); }
    unshut(spPanel); spBtn.setAttribute('aria-expanded', 'true'); unshut($('#sp-scrim'));
    var sel = spList.querySelector('[aria-selected="true"]') || spList.querySelector('.sp-opt');
    if (sel) { sel.focus({ preventScroll: true }); sel.scrollIntoView({ block: 'nearest' }); }
  }
  function closePicker(focusBtn) { document.documentElement.classList.remove('modal-open'); if (window.JH && JH.lenis) JH.lenis.start(); shut(spPanel); shut($('#sp-scrim')); spBtn.setAttribute('aria-expanded', 'false'); if (focusBtn) spBtn.focus(); }
  $('#sp-scrim').addEventListener('click', function () { closePicker(true); });
  $('#cal-mprev').addEventListener('click', function () { setMonth(calM - 1); });
  $('#cal-mnext').addEventListener('click', function () { setMonth(calM + 1); });
  /* phones: swipe the month sideways */
  (function () {
    var x0 = null, y0 = 0;
    spList.addEventListener('touchstart', function (e) { x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; }, { passive: true });
    spList.addEventListener('touchend', function (e) {
      if (x0 === null) return;
      var dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0; x0 = null;
      if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.5) setMonth(calM + (dx < 0 ? 1 : -1));
    }, { passive: true });
  })();
  spBtn.addEventListener('click', function () { isOpen(spPanel) ? closePicker() : openPicker(); });
  spList.addEventListener('click', function (e) { var o = e.target.closest('.sp-opt'); if (o) { pickShow(o.dataset.show); closePicker(true); } });
  spList.addEventListener('keydown', function (e) {
    var opts = [].slice.call(spList.querySelectorAll('.sp-opt')), k = opts.indexOf(document.activeElement);
    if (e.key === 'PageUp' || e.key === 'PageDown') { e.preventDefault(); setMonth(calM + (e.key === 'PageDown' ? 1 : -1), true); return; }
    if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && k > -1) {
      var cell = opts[k], col = [].indexOf.call(cell.parentNode.children, cell), wkEl = cell.closest('.sp-week'), dir = e.key === 'ArrowDown' ? 'nextElementSibling' : 'previousElementSibling';
      for (var g = wkEl[dir]; g; g = g[dir]) { var row = g.querySelector && g.querySelector('.sp-wkrow'); var hit = row && row.children[col]; if (hit && hit.classList.contains('sp-opt')) { e.preventDefault(); hit.focus(); hit.scrollIntoView({ block: 'nearest' }); return; } }
    }
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp' || e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); var nx = opts[Math.max(0, Math.min(opts.length - 1, k + (e.key === 'ArrowDown' || e.key === 'ArrowRight' ? 1 : -1)))]; if (nx) nx.focus(); }
    else if (e.key === 'Home' || e.key === 'End') { e.preventDefault(); opts[e.key === 'Home' ? 0 : opts.length - 1].focus(); }
    else if ((e.key === 'Enter' || e.key === ' ') && k > -1) { e.preventDefault(); pickShow(opts[k].dataset.show); closePicker(true); }
  });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && isOpen(spPanel)) { e.preventDefault(); closePicker(true); } });
  document.addEventListener('click', function (e) { if (isOpen(spPanel) && !e.target.closest('#show-picker')) closePicker(); });
  $$('.sp-filter button').forEach(function (b) {
    b.addEventListener('click', function () {
      look = b.dataset.look;
      $$('.sp-filter button').forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); });
      renderPicker();
    });
  });
  function step(d) { var k = JH.shows.indexOf(show) + d; if (JH.shows[k]) pickShow(JH.shows[k].key); }
  $('#sp-prev').addEventListener('click', function () { step(-1); });
  $('#sp-next').addEventListener('click', function () { step(1); });
  function pickShow(key) {
    if (key === show.key) return;
    var had = cart.length;
    show = JH.shows.filter(function (s) { return s.key === key; })[0];
    cart = [];
    if (view === 'list') { $$('.view-toggle button').forEach(function (x) { x.setAttribute('aria-pressed', String(x.dataset.view === 'list')); }); $('#map-view').hidden = true; $('#list-view').hidden = false; }
  renderPicker(); syncAll();
    note(had ? 'Switched to ' + show.name + ', ' + show.date.full + '. Your seats were cleared because each night has its own map.' : 'Showing seats for ' + show.name + ', ' + show.date.full + '.');
    closeHold();
    var u = new URL(location.href); u.searchParams.set('show', show.key); u.searchParams.delete('zone'); history.replaceState(null, '', u);
  }

  /* ---------- the grid ---------- */
  var grid = $('#seat-grid'), btns = [];
  for (var rr = 0; rr < 8; rr++) {
    var line = document.createElement('div'); line.className = 'seat-row' + (zoneHint && rr >= zoneHint[0] && rr <= zoneHint[1] ? ' is-hint' : ''); line.setAttribute('role', 'row'); line.style.setProperty('--r', rr);
    var tag = document.createElement('span'); tag.className = 'row-tag'; tag.setAttribute('role', 'rowheader'); tag.textContent = ROWS[rr]; line.appendChild(tag);
    seats.slice(rr * 12, rr * 12 + 12).forEach(function (s) {
      if (s.n === 7) { var gap = document.createElement('span'); gap.className = 'aisle-gap'; gap.setAttribute('aria-hidden', 'true'); line.appendChild(gap); }
      var cell = document.createElement('span'); cell.setAttribute('role', 'gridcell'); cell.className = 'cell';
      // a gentle arc: seats further from the centre sit slightly lower, like rows that curve to face the stage
      var off = Math.abs(s.n - 6.5); cell.style.setProperty('--arc', (off * off * .12).toFixed(2) + 'px');
      var b = document.createElement('button'); b.type = 'button'; b.className = 'seat'; b.dataset.i = s.i;
      cell.appendChild(b); line.appendChild(cell); btns.push(b);
    });
    var tag2 = tag.cloneNode(true); tag2.setAttribute('aria-hidden', 'true'); tag2.removeAttribute('role'); tag2.className = 'row-tag row-tag-r'; line.appendChild(tag2);
    grid.appendChild(line);
  }
  function syncGrid() {
    seats.forEach(function (s) {
      var b = btns[s.i], t = taken(s), m = mine(s);
      b.className = 'seat' + (t ? ' is-taken' : '') + (m ? ' is-mine' : '') + (s.kind ? ' is-' + s.kind.toLowerCase() : '');
      b.innerHTML = '<span class="sl">' + ROWS[s.r] + s.n + '</span>' + (m ? '<i class="mk">✓</i>' : t ? '<i class="mk">×</i>' : s.kind === 'W' ? '<i class="mk mk-w">' + WC + '</i>' : s.kind === 'C' ? '<i class="mk">C</i>' : '');
      b.setAttribute('aria-label', 'Row ' + ROWS[s.r] + ' seat ' + s.n + (s.kind ? ', ' + kindName(s) : '') + (t ? ', taken' : m ? ', yours' : ', open'));
      b.setAttribute('aria-pressed', String(m));
      b.setAttribute('aria-disabled', String(t));
      b.tabIndex = s.i === cursor ? 0 : -1;
    });
  }
  grid.addEventListener('click', function (e) {
    var b = e.target.closest('.seat'); if (!b) return;
    cursor = +b.dataset.i; toggle(seats[cursor]);
  });
  grid.addEventListener('keydown', function (e) {
    var s = seats[cursor], nr = s.r, nn = s.n;
    if (e.key === 'ArrowRight') nn = Math.min(12, nn + 1);
    else if (e.key === 'ArrowLeft') nn = Math.max(1, nn - 1);
    else if (e.key === 'ArrowDown') nr = Math.min(7, nr + 1);
    else if (e.key === 'ArrowUp') nr = Math.max(0, nr - 1);
    else if (e.key === 'Home') nn = 1;
    else if (e.key === 'End') nn = 12;
    else return;
    e.preventDefault();
    cursor = nr * 12 + nn - 1; syncGrid(); btns[cursor].focus();
  });

  function toggle(s) {
    if (taken(s)) { note('Row ' + ROWS[s.r] + ' seat ' + s.n + ' is taken. The seats either side are shown on the map.'); return; }
    if (mine(s)) { cart.splice(cart.indexOf(s.id), 1); note('Removed ' + s.id + '.'); }
    else {
      if (cart.length >= LIMIT) { note('That\'s four seats, the most one hold can take. Remove one to choose another, or ask the box office about a group.'); bump(); return; }
      cart.push(s.id);
      note('Added ' + s.id + (s.kind ? ', a ' + kindName(s) : '') + '. ' + (LIMIT - cart.length ? (LIMIT - cart.length) + ' more allowed.' : 'That\'s the four-seat limit.'));
    }
    syncAll(s.id);
  }

  /* ---------- pairs: the best open pair near the middle of the room ---------- */
  function pairsIn(rowIdx) {
    var out = [];
    seats.forEach(function (a) {
      if (rowIdx != null && a.r !== rowIdx) return;
      if (a.n === 12 || a.n === 6) return; // no pairs across the aisle or past the row end
      var b = seats[a.i + 1];
      if ([a, b].some(function (s) { return taken(s) || s.kind === 'W'; })) return;
      out.push([a, b]);
    });
    return out;
  }
  function bestPair(list) {
    var best = null, bestScore = Infinity;
    list.forEach(function (p) { var a = p[0], score = Math.abs(a.r - 3.6) * 1.4 + Math.abs(a.n + .5 - 6.5) * .55; if (score < bestScore) { bestScore = score; best = p; } });
    return best;
  }
  function takePair(best) {
    cart = best.map(function (s) { return s.id; });
    cursor = best[0].i;
    syncAll();
    note('Found ' + best[0].id + ' and ' + best[1].id + ': side by side in the ' + rowWhere(best[0].r) + '.');
    $$('#seat-grid .seat.is-mine').forEach(function (b) { b.classList.add('is-found'); setTimeout(function () { b.classList.remove('is-found'); }, 1300); });
  }
  if ($('#find-two')) $('#find-two').addEventListener('click', function () {
    var best = bestPair(pairsIn(null));
    if (!best) { note('There are no two open seats side by side on this night. Try another night, or ask the box office.'); return; }
    takePair(best);
  });

  /* ---------- view toggle ---------- */
  $$('.view-toggle button').forEach(function (b) {
    b.addEventListener('click', function () {
      view = b.dataset.view;
      $$('.view-toggle button').forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); });
      $('#map-view').hidden = view !== 'map'; $('#list-view').hidden = view !== 'list';
      syncAll();
    });
  });

  /* ---------- list view: the accessible alternative, row by row ---------- */
  var listRow = $('#list-row'), listAccess = $('#list-access'), listPairs = $('#list-pairs');
  ROWS.split('').forEach(function (c, i) { var o = document.createElement('option'); o.value = c; o.textContent = 'Row ' + c + ' (' + rowWhere(i) + ')'; listRow.appendChild(o); });
  [listRow, listAccess, listPairs].forEach(function (el) { el.addEventListener('change', function () { rowsShown = 3; syncList(); }); });
  /* the row choice is nine tap-sized tiles; the (hidden) select above stays as the value everything else reads */
  var rowChips = $('#row-chips');
  if (rowChips) {
    rowChips.innerHTML = '<button type="button" class="row-chip row-all" data-row="all" aria-pressed="true">All rows</button>' + ROWS.split('').map(function (c, i) {
      return '<button type="button" class="row-chip" data-row="' + c + '" aria-pressed="false" aria-label="Row ' + c + ', ' + rowWhere(i) + '">' + c + '</button>'; }).join('');
    var chipSync = function () {
      [].forEach.call(rowChips.children, function (b) { b.setAttribute('aria-pressed', String(b.dataset.row === listRow.value)); });
      $('#row-where').textContent = listRow.value === 'all' ? 'All eight rows' : cap(rowWhere(ROWS.indexOf(listRow.value)));
    };
    rowChips.addEventListener('click', function (e) {
      var b = e.target.closest('.row-chip'); if (!b) return;
      listRow.value = b.dataset.row; listRow.dispatchEvent(new Event('change', { bubbles: true }));
    });
    listRow.addEventListener('change', chipSync); chipSync();
  }
  $('#list-more').addEventListener('click', function () {
    var all = rowsShown >= 8;
    rowsShown = all ? 3 : 8; syncList();
    var target = all ? $('#list-rows .lr') : $('#list-rows .lr:nth-child(4) .ls-seat');
    if (all) { var lv = $('#list-view'); var top = lv.getBoundingClientRect().top; if (top < JH.offset()) JH.glideTo(top + scrollY - JH.offset(), null, 600); }
    if (target && target.focus) target.focus({ preventScroll: all });
  });
  function syncSummary() {
    var groups = [['Front', 'Rows A–C', 0, 2], ['Middle', 'Rows D–F', 3, 5], ['Back', 'Rows G–H', 6, 7]];
    var html = groups.map(function (g) {
      var open = seats.filter(function (s) { return s.r >= g[2] && s.r <= g[3] && !taken(s); }).length, all = (g[3] - g[2] + 1) * 12;
      return '<li><b>' + open + '<small> / ' + all + '</small></b><span>' + g[0] + ' open</span><em>' + g[1] + '</em></li>';
    }).join('');
    var acc = seats.filter(function (s) { return s.kind && !taken(s); });
    html += '<li><b>' + acc.filter(function (s) { return s.kind === 'W'; }).length + ' W · ' + acc.filter(function (s) { return s.kind === 'C'; }).length + ' C</b><span>Step-free open</span><em>Row H</em></li>';
    $('#list-summary').innerHTML = html;
  }
  function syncList(focusId) {
    if (view !== 'list') return;
    syncSummary();
    var rows = [];
    for (var i = 0; i < 8; i++) {
      if (listRow.value !== 'all' && ROWS[i] !== listRow.value) continue;
      var open = seats.filter(function (s) { return s.r === i && !taken(s) && (!listAccess.checked || s.kind); });
      var pairs = pairsIn(i);
      if (!open.length || (listPairs.checked && !pairs.length)) continue;
      rows.push({ r: i, open: open, pair: bestPair(pairs) });
    }
    var shown = rows.slice(0, phoneMQ.matches ? rows.length : rowsShown), seatTotal = rows.reduce(function (t, x) { return t + x.open.length; }, 0);
    $('#list-rows').innerHTML = shown.map(function (x) {
      return '<section class="lr" style="--r:' + x.r + '" aria-labelledby="lr-' + x.r + '"><header><h3 id="lr-' + x.r + '"><span class="lr-letter">' + ROWS[x.r] + '</span>Row ' + ROWS[x.r] + '</h3><p>' + cap(rowWhere(x.r)) + ' · ' + x.open.length + ' of 12 open</p>' +
        (x.pair ? '<button type="button" class="lr-pair" data-pair="' + x.pair[0].id + ',' + x.pair[1].id + '">Take ' + x.pair[0].id + ' + ' + x.pair[1].id + '</button>' : '<span class="lr-nopair">No pair together</span>') + '</header>' +
        '<ul role="list">' + x.open.map(function (s) {
          var m = mine(s);
          return '<li><button type="button" class="ls-seat' + (m ? ' is-mine' : '') + (s.kind ? ' is-' + s.kind.toLowerCase() : '') + '" data-seat="' + s.id + '" aria-pressed="' + m + '" aria-label="Row ' + ROWS[s.r] + ' seat ' + s.n + (s.kind ? ', ' + kindName(s) : '') + (m ? ', yours. Remove' : ', open. Add') + '">' + (m ? '<span class="ls-mark" aria-hidden="true">✓</span>' : '') + s.n + (s.kind === 'W' ? WC : s.kind ? '<small>' + s.kind + '</small>' : '') + '</button></li>';
        }).join('') + '</ul></section>';
    }).join('');
    $('#list-count').textContent = rows.length ? 'Showing ' + shown.length + ' of ' + rows.length + ' rows · ' + seatTotal + ' open seats match' : 'No seats match these choices. Try "All rows", or clear a tick box.';
    var more = $('#list-more');
    more.hidden = phoneMQ.matches || rows.length <= 3;
    more.textContent = rowsShown >= 8 ? 'Show fewer rows' : 'Show all ' + rows.length + ' rows';
    more.setAttribute('aria-expanded', String(rowsShown >= 8));
    if (focusId) { var f = $('#list-rows [data-seat="' + focusId + '"]'); if (f) f.focus({ preventScroll: true }); }
  }
  $('#list-rows').addEventListener('click', function (e) {
    var p = e.target.closest('[data-pair]');
    if (p) { var ids = p.dataset.pair.split(','); takePair([byId[ids[0]], byId[ids[1]]]); var f = $('#list-rows [data-seat="' + ids[0] + '"]'); if (f) f.focus({ preventScroll: true }); return; }
    var b = e.target.closest('[data-seat]'); if (!b) return;
    var s = byId[b.dataset.seat]; toggle(s);
  });

  /* ---------- your seats ---------- */
  function syncTicket() {
    $('#t-show').textContent = show.name + ' · ' + show.date.full + ' · set ' + show.time;
    var list = cart.map(function (id) { return byId[id]; }).sort(function (a, b) { return a.i - b.i; });
    $('#t-seats').innerHTML = list.map(function (s) {
      return '<li><span class="ts-id">' + s.id + '</span><span class="ts-t">Row ' + ROWS[s.r] + ', seat ' + s.n + '<small>' + cap(s.kind ? kindName(s) : rowWhere(s.r)) + '</small></span><button type="button" class="ts-x" data-x="' + s.id + '" aria-label="Remove seat ' + s.id + '">×</button></li>';
    }).join('');
    $('#t-empty').hidden = !!list.length;
    $('#t-count').textContent = list.length + ' of ' + LIMIT;
    $('#t-go').disabled = !list.length; $('#sel-go').disabled = !list.length;
    var byRow = {}; list.forEach(function (s) { (byRow[ROWS[s.r]] = byRow[ROWS[s.r]] || []).push(s.n); });
    $('#sel-sum').innerHTML = list.length ? '<b>' + (Object.keys(byRow).length === 1 ? 'Row ' + Object.keys(byRow)[0] + ' · ' + byRow[Object.keys(byRow)[0]].join(', ') : list.map(function (s) { return ROWS[s.r] + s.n; }).join(', ')) + '</b><span>' + list.length + ' of ' + LIMIT + ' seats</span>' : '<b>No seats yet</b><span>0 of ' + LIMIT + ' · tap a seat</span>';
    $('#t-clear').hidden = !list.length;
    $$('#t-pips i').forEach(function (p, k) { p.classList.toggle('is-on', k < list.length); });
    var rowsOn = list.map(function (s) { return s.r; });
    $$('#t-rake i').forEach(function (p, k) { p.classList.toggle('is-on', rowsOn.indexOf(k) > -1); });
    if (window.JHRive) window.JHRive.set('Seat', !!list.length);
    var seatArt = document.querySelector('.rv-seat'); if (seatArt) seatArt.classList.toggle('is-down', !!list.length);
  }
  $('#t-seats').addEventListener('click', function (e) {
    var b = e.target.closest('[data-x]'); if (!b) return;
    var s = byId[b.dataset.x]; toggle(s);
    var next = $('#t-seats [data-x]');
    if (next) next.focus(); else { cursor = s.i; syncGrid(); btns[s.i].focus({ preventScroll: true }); }
  });
  $('#t-clear').addEventListener('click', function () { cart = []; syncAll(); closeHold(); note('Seats cleared.'); btns[cursor].focus({ preventScroll: true }); });

  function syncAll(focusId) { syncGrid(); syncList(focusId); syncTicket(); }
  var noteEl = $('#map-note');
  function note(t) { noteEl.textContent = t; noteEl.classList.remove('is-pop'); void noteEl.offsetWidth; noteEl.classList.add('is-pop'); }
  function bump() { var c = $('.ticket'); c.classList.remove('is-bump'); void c.offsetWidth; c.classList.add('is-bump'); }

  /* ---------- hold request: opens in place under the ticket ---------- */
  var form = $('#hold-form'), ticket = $('.ticket');
  function openHold() {
    $('#h-show').value = show.key; $('#h-seats').value = cart.join(',');
    unshut(form); ticket.classList.add('is-holding');
    form.classList.remove('is-sent'); $('#hold-status').textContent = '';
    $('#h-name').focus({ preventScroll: true });
    var r = form.getBoundingClientRect();
    if (r.top < JH.offset() || r.top > innerHeight * .6) JH.glideTo(r.top + scrollY - JH.offset(), null, 700);
  }
  function closeHold() { shut(form); ticket.classList.remove('is-holding'); }
  $('#t-go').addEventListener('click', openHold);
  $('#sel-go').addEventListener('click', openHold);
  $('#h-back').addEventListener('click', function () { closeHold(); var a = $('#seat-map'); JH.glideTo(a.getBoundingClientRect().top + scrollY - JH.offset(), function () { btns[cursor].focus({ preventScroll: true }); }, 700); });
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var name = $('#h-name'), email = $('#h-email'), st = $('#hold-status');
    var ok = [JH.setErr(name, 'eh-name', name.value.trim() ? '' : 'Please add your name.'),
      JH.setErr(email, 'eh-email', /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.value.trim()) ? '' : 'Please add an email for the confirmation.')];
    if (ok.indexOf(false) > -1) { st.classList.add('is-err'); st.textContent = 'Almost: two details need a look.'; form.querySelector('[aria-invalid="true"]').focus(); return; }
    st.classList.remove('is-err');
    var list = cart.slice().sort(function (a, b) { return byId[a].i - byId[b].i; });
    form.classList.add('is-sent');
    st.textContent = 'Hold request ready: ' + list.join(', ') + ' for ' + show.name + ', ' + show.date.full + '. In the live site the box office would email ' + email.value.trim() + ' to confirm. In this concept nothing was sent.';
    st.focus();
  });
  form.addEventListener('input', function (e) { if (e.target.getAttribute('aria-invalid') === 'true') JH.setErr(e.target, e.target.getAttribute('aria-describedby'), ''); });

  if (zoneHint) {
    var first = seats.filter(function (s) { return s.r >= zoneHint[0] && s.r <= zoneHint[1] && !taken(s) && (params.get('zone') !== 'access' || s.kind); })[0];
    if (first) cursor = first.i;
  }
  if (view === 'list') { $$('.view-toggle button').forEach(function (x) { x.setAttribute('aria-pressed', String(x.dataset.view === 'list')); }); $('#map-view').hidden = true; $('#list-view').hidden = false; }
  renderPicker(); syncAll();
  /* round 10: the list follows the breakpoint (phones list every row in a short inner scroller) */
  if (phoneMQ.addEventListener) phoneMQ.addEventListener('change', function () { syncList(); });
  /* a small popover helper: one button, one panel; Escape or a click outside closes it */
  function pop(btn, panel) {
    var set = function (open) { if (open) unshut(panel); else shut(panel); btn.setAttribute('aria-expanded', String(open)); };
    btn.addEventListener('click', function (e) { e.stopPropagation(); set(!isOpen(panel)); });
    panel.addEventListener('keydown', function (e) { if (e.key === 'Escape') { e.preventDefault(); set(false); btn.focus(); } });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && isOpen(panel)) { e.preventDefault(); set(false); btn.focus(); } });
    document.addEventListener('click', function (e) { if (isOpen(panel) && !panel.contains(e.target) && e.target !== btn) set(false); });
    var x = panel.querySelector('.pop-x'); if (x) x.addEventListener('click', function () { set(false); btn.focus(); });
  }
  /* the seat key lives behind a "Key" button beside Map / List */
  var keyBtn = $('#key-btn'), keyPop = $('#key-pop');
  if (keyBtn && keyPop) pop(keyBtn, keyPop);
  /* phones: the two tick boxes sit behind one "Filter" button */
  var fBtn = $('#filter-btn'), fPanel = $('#list-filters');
  if (fBtn && fPanel) {
    /* Filter sits beside Map / List / Key; from the map it switches to the list first */
    fBtn.addEventListener('click', function () { if ($('#list-view').hidden) $('.view-toggle [data-view="list"]').click(); });
    pop(fBtn, fPanel);
    var fSync = function () { var n = [listAccess, listPairs].filter(function (c) { return c.checked; }).length + (listRow.value !== 'all' ? 1 : 0); fBtn.querySelector('.f-n').textContent = n ? ' (' + n + ')' : ''; };
    [listAccess, listPairs, listRow].forEach(function (c) { c.addEventListener('change', fSync); }); fSync();
  }
  /* "Calendar" in the menu opens the night picker in place */
  function calHash() {
    if (location.hash !== '#calendar') return;
    openPicker();
    var sp = $('#show-picker');
    if (sp && JH.glideTo) JH.glideTo(sp.getBoundingClientRect().top + scrollY - JH.offset());
  }
  addEventListener('hashchange', calHash);
  document.addEventListener('click', function (e) {
    var l = e.target.closest('a[href$="#calendar"]');
    if (l && location.hash === '#calendar') { e.preventDefault(); calHash(); }
  });
  calHash();
  if (zoneHint) note(zoneHint[2] + ' Their row letters are lit on the map.');
})();
