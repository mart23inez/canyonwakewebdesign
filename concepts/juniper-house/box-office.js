/* Juniper House box office (concept): the seat map. 8 rows x 12 seats, an aisle between 6 and 7.
   Row H seats 1 and 12 are wheelchair spaces, 2 and 11 their companion seats.
   No prices anywhere: "added at launch". A hold request is confirmed in place and sends nothing. */
(function () {
  'use strict';
  var JH = window.JH; if (!JH) return;
  var $ = function (s) { return document.querySelector(s); };
  var $$ = function (s) { return [].slice.call(document.querySelectorAll(s)); };
  var ROWS = 'ABCDEFGH', LIMIT = 4;
  /* one room, one seat colour: the only differences are open, yours, taken, wheelchair space and companion seat.
     The floor is raked: each row is one step up from the row in front of it. */
  var ORD = ['1st', '2nd', '3rd', '4th', '5th', '6th', '7th', '8th'];
  var rowWhere = function (r) { return r === 0 ? 'front row, nearest the stage' : r === 7 ? 'back row, step-free' : ORD[r] + ' row from the stage'; };
  var cap = function (t) { return t.charAt(0).toUpperCase() + t.slice(1); };
  var seats = [];
  for (var r = 0; r < 8; r++) for (var n = 1; n <= 12; n++) {
    var kind = r === 7 && (n === 1 || n === 12) ? 'W' : r === 7 && (n === 2 || n === 11) ? 'C' : '';
    seats.push({ i: seats.length, r: r, n: n, id: ROWS[r] + n, kind: kind });
  }
  var byId = {}; seats.forEach(function (s) { byId[s.id] = s; });

  var params = new URLSearchParams(location.search);
  var show = JH.shows.filter(function (s) { return s.key === params.get('show'); })[0] || JH.shows[0];
  // links from the home page's room explorer arrive with ?zone=: those rows are pointed out, the seats keep one colour
  var ZONE_ROWS = { front: [0, 2, 'Rows A to C are the three nearest the stage.'], middle: [3, 5, 'Rows D to F are the middle of the room.'], back: [6, 7, 'Rows G and H are the top two steps, nearest the bar rail.'], access: [7, 7, 'Row H has the wheelchair spaces (W) and companion seats (C).'] };
  var zoneHint = ZONE_ROWS[params.get('zone')] || null;
  var cart = [], cursor = 0, view = 'map', listLimit = 12;
  var taken = function (s) { return show.taken.indexOf(s.id) > -1; };
  var mine = function (s) { return cart.indexOf(s.id) > -1; };
  var kindName = function (s) { return s.kind === 'W' ? 'wheelchair space' : s.kind === 'C' ? 'companion seat' : ''; };

  /* ---------- night tabs ---------- */
  var tabs = $('#night-tabs');
  tabs.innerHTML = JH.shows.map(function (s) {
    return '<button type="button" role="radio" data-show="' + s.key + '" class="night ' + s.look + '"><span class="nt-date"><b>' + s.date.num + '</b>' + s.date.month + '</span><span class="nt-copy"><b>' + s.name + '</b><small>' + s.date.short + ' · set ' + s.time + ' · ' + s.genre.toLowerCase() + '</small></span></button>';
  }).join('');
  var nightBtns = $$('#night-tabs .night');
  function syncNights() {
    nightBtns.forEach(function (b) { var on = b.dataset.show === show.key; b.setAttribute('aria-checked', String(on)); b.tabIndex = on ? 0 : -1; });
  }
  nightBtns.forEach(function (b, k) {
    b.addEventListener('click', function () { pickShow(b.dataset.show); });
    b.addEventListener('keydown', function (e) {
      var d = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 0;
      if (!d) return; e.preventDefault();
      var nb = nightBtns[(k + d + nightBtns.length) % nightBtns.length]; nb.focus(); pickShow(nb.dataset.show);
    });
  });
  function pickShow(key) {
    if (key === show.key) return;
    var had = cart.length;
    show = JH.shows.filter(function (s) { return s.key === key; })[0];
    cart = [];
    syncNights(); syncAll();
    note(had ? 'Switched to ' + show.name + '. Your seats were cleared because each night has its own map.' : 'Showing seats for ' + show.name + ', ' + show.date.full + '.');
    closeHold();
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
      var off = Math.abs(s.n - 6.5); cell.style.setProperty('--arc', (off * off * .16).toFixed(2) + 'px');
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
      b.textContent = m ? '✓' : t ? '×' : s.kind || '';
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

  /* ---------- find 2 together: the best open pair, near the middle of the room ---------- */
  $('#find-two').addEventListener('click', function () {
    var best = null, bestScore = Infinity;
    seats.forEach(function (a) {
      if (a.n === 12 || a.n === 6) return; // no pairs across the aisle or past the row end
      var b = seats[a.i + 1];
      if ([a, b].some(function (s) { return taken(s) || s.kind === 'W'; })) return;
      var score = Math.abs(a.r - 3.6) * 1.4 + Math.abs(a.n + .5 - 6.5) * .55;
      if (score < bestScore) { bestScore = score; best = [a, b]; }
    });
    if (!best) { note('There are no two open seats side by side on this night. Try another night, or ask the box office.'); return; }
    cart = best.map(function (s) { return s.id; });
    cursor = best[0].i;
    syncAll();
    note('Found ' + best[0].id + ' and ' + best[1].id + ': side by side in the ' + rowWhere(best[0].r) + '.');
    $$('.seat.is-mine').forEach(function (b) { b.classList.add('is-found'); setTimeout(function () { b.classList.remove('is-found'); }, 1300); });
  });

  /* ---------- view ---------- */
  $$('.view-toggle button').forEach(function (b) {
    b.addEventListener('click', function () {
      view = b.dataset.view;
      $$('.view-toggle button').forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); });
      $('#map-view').hidden = view !== 'map'; $('#list-view').hidden = view !== 'list';
      syncAll();
    });
  });
  var listRow = $('#list-row');
  ROWS.split('').forEach(function (c) { var o = document.createElement('option'); o.value = c; o.textContent = 'Row ' + c; listRow.appendChild(o); });
  listRow.addEventListener('change', function () { listLimit = 12; syncList(); });
  $('#list-more').addEventListener('click', function () { listLimit += 12; syncList(); });
  function syncList(focusId) {
    if (view !== 'list') return;
    var items = seats.filter(function (s) { return !taken(s) && (listRow.value === 'all' || ROWS[s.r] === listRow.value); });
    var ul = $('#list-seats');
    ul.innerHTML = items.slice(0, listLimit).map(function (s) {
      var m = mine(s);
      return '<li class="ls' + (m ? ' is-mine' : '') + '"><span class="ls-id">' + s.id + '</span><span class="ls-t"><b>Row ' + ROWS[s.r] + ', seat ' + s.n + '</b><small>' + (s.kind ? cap(kindName(s)) : cap(rowWhere(s.r))) + '</small></span>' +
        '<button type="button" class="ls-btn" data-seat="' + s.id + '" aria-pressed="' + m + '" aria-label="' + (m ? 'Remove' : 'Add') + ' seat ' + s.id + '">' + (m ? 'Remove' : 'Add') + '</button></li>';
    }).join('');
    $('#list-count').textContent = items.length ? 'Showing ' + Math.min(listLimit, items.length) + ' of ' + items.length + ' open seats' : 'No open seats in this row. Try another row or "All rows".';
    $('#list-more').hidden = items.length <= listLimit;
    if (focusId) { var f = ul.querySelector('[data-seat="' + focusId + '"]'); if (f) f.focus({ preventScroll: true }); }
  }
  $('#list-seats').addEventListener('click', function (e) {
    var b = e.target.closest('[data-seat]'); if (!b) return;
    var s = byId[b.dataset.seat]; toggle(s); syncList(s.id);
  });

  /* ---------- your seats (ticket) ---------- */
  function syncTicket() {
    $('#t-show').textContent = show.name + ' · ' + show.date.full + ' · set ' + show.time;
    var list = cart.map(function (id) { return byId[id]; }).sort(function (a, b) { return a.i - b.i; });
    $('#t-seats').innerHTML = list.map(function (s) {
      return '<li><span class="ts-id">' + s.id + '</span><span class="ts-t">Row ' + ROWS[s.r] + ', seat ' + s.n + '<small>' + (s.kind ? kindName(s) : rowWhere(s.r)) + '</small></span><button type="button" class="ts-x" data-x="' + s.id + '" aria-label="Remove seat ' + s.id + '">×</button></li>';
    }).join('');
    $('#t-empty').hidden = !!list.length;
    $('#t-count').textContent = list.length + ' of ' + LIMIT;
    $('#t-go').disabled = !list.length;
    if (window.JHRive) window.JHRive.set('Seat', !!list.length);
  }
  $('#t-seats').addEventListener('click', function (e) {
    var b = e.target.closest('[data-x]'); if (!b) return;
    var s = byId[b.dataset.x]; toggle(s);
    var next = $('#t-seats [data-x]');
    if (next) next.focus(); else { cursor = s.i; syncGrid(); btns[s.i].focus({ preventScroll: true }); }
  });

  function syncAll(focusId) {
    syncGrid(); syncList(focusId); syncTicket();
  }
  var noteEl = $('#map-note');
  function note(t) { noteEl.textContent = t; noteEl.classList.remove('is-pop'); void noteEl.offsetWidth; noteEl.classList.add('is-pop'); }
  function bump() { var c = $('.ticket'); c.classList.remove('is-bump'); void c.offsetWidth; c.classList.add('is-bump'); }

  /* ---------- hold request: opens in place under the ticket ---------- */
  var form = $('#hold-form'), ticket = $('.ticket');
  function openHold() {
    $('#h-show').value = show.key; $('#h-seats').value = cart.join(',');
    form.hidden = false; ticket.classList.add('is-holding');
    form.classList.remove('is-sent'); $('#hold-status').textContent = '';
    $('#h-name').focus({ preventScroll: true });
    var r = form.getBoundingClientRect();
    if (r.top < JH.offset() || r.top > innerHeight * .6) JH.glideTo(r.top + scrollY - JH.offset(), null, 700);
  }
  function closeHold() { form.hidden = true; ticket.classList.remove('is-holding'); }
  $('#t-go').addEventListener('click', openHold);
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
  syncNights(); syncAll();
  if (zoneHint) note(zoneHint[2] + ' Their row letters are lit on the map.');
})();
