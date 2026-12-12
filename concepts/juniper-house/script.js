/* Juniper House (concept). Shared behaviour for both pages: sample shows, eased glides, the phone bar,
   the room explorer, the plan-your-night set list, FAQ "More questions", and in-place form confirmations.
   Nothing is sent anywhere: forms point at FORM_ENDPOINT and are confirmed in place. */
(function () {
  'use strict';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return [].slice.call((r || document).querySelectorAll(s)); };
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)');

  /* ---------------- sample shows (shared with the box office) ---------------- */
  // Dates are relative to today (Pacific) so the samples never look stale. No prices: added at launch.
  var todayStr = new Intl.DateTimeFormat('sv-SE', { timeZone: 'America/Los_Angeles', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
  var today = new Date(todayStr + 'T12:00:00');
  var toFri = (5 - today.getDay() + 7) % 7; // this Friday (today if Friday)
  function dateFor(offset) {
    var d = new Date(today); d.setDate(d.getDate() + toFri + offset);
    var f = function (o) { return new Intl.DateTimeFormat('en-US', o).format(d); };
    return { day: f({ weekday: 'long' }), short: f({ weekday: 'short' }), num: d.getDate(), month: f({ month: 'short' }), monthLong: f({ month: 'long', year: 'numeric' }), full: f({ weekday: 'long', month: 'long', day: 'numeric' }) };
  }
  var SHOWS = [
    { key: 'blue', name: 'The Blue Hour Quartet', genre: 'Late-night jazz', look: 'pa-jazz', photo: 'images/player-sax.webp', offset: 0, time: '7:30 PM',
      desc: 'Brush drums, warm bass and a horn line that hangs in the room.',
      taken: ['A1', 'A2', 'A5', 'A9', 'B4', 'B5', 'C2', 'C7', 'C8', 'D6', 'D7', 'E3', 'F6', 'G5'] },
    { key: 'ridge', name: 'Songs from the Ridge', genre: 'Acoustic double bill', look: 'pa-acoustic', art: 'images/ridge-poster.svg', offset: 1, time: '7:00 PM',
      desc: 'Two songwriters, quiet guitars and the stories between songs.',
      taken: ['A4', 'A5', 'A6', 'A7', 'B2', 'B6', 'B7', 'B8', 'B9', 'C5', 'C6', 'D1', 'D8', 'E1', 'E6', 'E7', 'F3', 'F4', 'G6', 'H1', 'H2'] },
    { key: 'orchard', name: 'Night Orchard', genre: 'Indie soul', look: 'pa-soul', photo: 'images/piano-keys.webp', offset: 7, time: '8:00 PM',
      desc: 'Late-night grooves from a keys-led five-piece.',
      taken: ['A3', 'A4', 'A10', 'B1', 'B2', 'C10', 'D3', 'D9', 'E4', 'E5', 'F8', 'G11', 'H10'] }
  ];
  SHOWS.forEach(function (s) { s.featured = true; });
  // more sample nights so the box office can show a realistic calendar: Thursday, Friday and Saturday for seven weeks.
  // Acts are invented sample listings (the real calendar is added at launch); taken seats come from a seeded shuffle.
  var POOL = [
    { slug: 'standards', name: 'Thursday Standards Trio', genre: 'Jazz standards', look: 'pa-jazz', time: '7:30 PM', desc: 'Piano, upright bass and brushes working through the songbook.' },
    { slug: 'lowlamp', name: 'Low Lamp', genre: 'Folk duo', look: 'pa-acoustic', time: '7:00 PM', desc: 'Two voices and one guitar: close-harmony folk.' },
    { slug: 'velvet', name: 'Velvet Static', genre: 'Soul and R&B', look: 'pa-soul', time: '8:00 PM', desc: 'Slow-burn grooves with a two-horn front line.' },
    { slug: 'blue', name: 'The Blue Hour Quartet', genre: 'Late-night jazz', look: 'pa-jazz', time: '7:30 PM', desc: 'Brush drums, warm bass and a horn line that hangs in the room.' },
    { slug: 'ridge', name: 'Songs from the Ridge', genre: 'Acoustic double bill', look: 'pa-acoustic', time: '7:00 PM', desc: 'Two songwriters, quiet guitars and the stories between songs.' },
    { slug: 'orchard', name: 'Night Orchard', genre: 'Indie soul', look: 'pa-soul', time: '8:00 PM', desc: 'Late-night grooves from a keys-led five-piece.' }
  ];
  function seeded(str) { var h = 2166136261; for (var i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return function () { h ^= h << 13; h ^= h >>> 17; h ^= h << 5; return ((h >>> 0) % 10000) / 10000; }; }
  var used = {}; SHOWS.forEach(function (s) { used[s.offset] = 1; });
  for (var w = 0, k = 0; w < 7; w++) [-1, 0, 1].forEach(function (d) {
    var off = w * 7 + d;
    if (used[off] || toFri + off < 0) return;
    var a = POOL[(k++) % POOL.length], rnd = seeded(a.slug + off), n = 8 + Math.floor(rnd() * 40), ids = [];
    while (ids.length < n) { var id = 'ABCDEFGH'[Math.floor(rnd() * 8)] + (1 + Math.floor(rnd() * 12)); if (ids.indexOf(id) < 0) ids.push(id); }
    SHOWS.push({ key: a.slug + '-' + (off + 1), name: a.name, genre: a.genre, look: a.look, offset: off, time: d === -1 ? '7:30 PM' : a.time, desc: a.desc, taken: ids });
  });
  SHOWS.sort(function (a, b) { return a.offset - b.offset; });
  SHOWS.forEach(function (s) { s.date = dateFor(s.offset); s.days = toFri + s.offset; s.rel = s.days === 0 ? 'Tonight' : s.days === 1 ? 'Tomorrow' : 'Next night'; });
  window.JH = { shows: SHOWS, reduce: reduce, dateFor: dateFor, toFri: toFri };

  function esc(t) { return String(t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  var ICO = {
    cal: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="5" width="17" height="15.5" rx="1.6"/><path d="M3.5 9.8h17M8 3v4M16 3v4"/><path d="M14.6 14.2h2.4v2.4h-2.4z" fill="currentColor" stroke-width="1.2"/></svg>',
    clock: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8.6"/><path d="M12 7.2V12l3.2 2"/><path d="M12 3.4v1.4M20.6 12h-1.4M12 20.6v-1.4M3.4 12h1.4" stroke-width="1.4"/></svg>'
  };

  var row = $('#show-row');
  if (row) {
    row.innerHTML = SHOWS.filter(function (s) { return s.featured; }).map(function (s) {
      var open = 96 - s.taken.length;
      return '<article class="show" role="listitem" data-rv-in data-show="' + s.key + '">' +
        '<div class="poster-art ' + s.look + (s.photo ? ' has-photo' : '') + (s.art ? ' has-art' : '') + '">' + (s.photo ? '<img class="pa-photo" src="' + s.photo + '" alt="" width="1024" height="678" loading="lazy" decoding="async">' : '') + (s.art ? '<img class="pa-art" src="' + s.art + '" alt="" width="640" height="400" loading="lazy" decoding="async">' : '') + '<p class="pa-day"><span>' + esc(s.date.day) + '</span><span>' + esc(s.time) + '</span></p>' +
        '<div><h3 class="pa-name">' + esc(s.name) + '</h3><p class="pa-sub">' + esc(s.genre.toLowerCase()) + '</p></div></div>' +
        '<div class="show-body"><p class="show-meta"><span>' + ICO.cal + esc(s.date.month + ' ' + s.date.num) + '</span><span class="sample-tag owner-note">Sample</span><span>' + ICO.clock + 'Set starts ' + esc(s.time) + '</span></p>' +
        '<p class="show-d">' + esc(s.desc) + '</p>' +
        '<p class="price-slot owner-note"><b>Tickets</b><span>price added at launch</span></p>' +
        '<div class="seat-gauge"><div class="bar" aria-hidden="true"><i style="--open:' + Math.round(open / 96 * 100) + '%"></i></div><small>' + open + ' of 96 seats open<span class="owner-note"> in this sample</span></small></div>' +
        '<a class="tlink show-link" href="box-office.html?show=' + s.key + '"><span class="sl-t">Choose seats for ' + esc(s.name) + '</span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg></a></div></article>';
    }).join('');
  }
  /* phone: the cards scroll sideways by swipe only (Derick's rule: no arrows, pagers or pause buttons) */

  /* ---------------- the hero leads with the next night ---------------- */
  var n0 = SHOWS[0], hd = $('#hero-date'), hn = $('#hero-next'), hc = $('#hero-cta');
  if (hd && hn) {
    hd.innerHTML = esc(n0.rel + ' · ' + n0.date.full) + '<span class="owner-note"> · sample</span>';
    hn.innerHTML = '<span class="hx-k"' + (n0.days === 0 ? ' data-live' : '') + '><i class="live-dot" aria-hidden="true"></i><span data-live-text>' + (n0.days === 0 ? 'On stage tonight' : 'The next night') + '</span></span><b>' + esc(n0.name) + '</b>' +
      '<span class="hx-meta"><span>' + esc(n0.genre) + '</span><span>Set ' + esc(n0.time) + '</span><span>' + (96 - n0.taken.length) + ' of 96 seats open</span><span class="owner-note">Tickets: price added at launch</span></span>';
    if (hc) { hc.href = 'box-office.html?show=' + n0.key; hc.firstChild.textContent = (n0.days === 0 ? 'Choose seats for tonight ' : 'Choose seats '); }
  }
  /* the poster's date stub (decorative: the same night is in #hero-date for screen readers) */
  var stub = $('#gig-stub');
  if (stub) stub.innerHTML = '<small>' + esc(n0.date.short) + '</small><b>' + n0.date.num + '</b><small>' + esc(n0.date.month) + '</small><span>Set ' + esc(n0.time) + '</span>';
  if (window.JHRive) JHRive.set('Lamp', n0.days === 0);
  var mbn = $('#mb-next');
  if (mbn) {
    mbn.href = 'box-office.html?show=' + n0.key;
    mbn.querySelector('.mb-copy').innerHTML = '<small>' + esc(n0.rel) + ' · ' + esc(n0.date.short + ' ' + n0.date.month + ' ' + n0.date.num) + ' · ' + esc(n0.time) + '</small><b>' + esc(n0.name) + '</b>';
    mbn.setAttribute('aria-label', n0.rel + ': ' + n0.name + ', set ' + n0.time + '. Choose seats');
  }
  var cl = $('#cal-list');
  if (cl) {
    cl.innerHTML = SHOWS.slice(0, 6).map(function (s) {
      return '<li class="cal-row" data-show="' + s.key + '"><span class="cal-date ' + s.look + '"><small>' + esc(s.date.short) + '</small><b>' + s.date.num + '</b><small>' + esc(s.date.month) + '</small></span>' +
        '<span class="cal-what">' + (s.days < 2 ? '<em class="sp-stamp">' + esc(s.rel) + '</em>' : '') + '<b>' + esc(s.name) + '</b><span class="cal-genre">' + esc(s.genre) + '</span></span>' +
        '<span class="cal-when">Set ' + esc(s.time) + '<small>' + (96 - s.taken.length) + ' of 96 open</small></span>' +
        '<span class="cal-price owner-note"><b>Tickets</b><small>price added at launch</small></span>' +
        '<a class="cal-go" href="box-office.html?show=' + s.key + '" aria-label="Choose seats for ' + esc(s.name) + ', ' + esc(s.date.full) + '">Seats <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg></a></li>';
    }).join('');
    $('#cal-wrap').hidden = false;
  }

  /* ---------------- tonight: the next sample night, where people choose ---------------- */
  var tn = $('#tonight');
  if (tn) {
    var t0 = SHOWS[0];
    tn.href = 'box-office.html?show=' + t0.key;
    tn.innerHTML = '<span class="tn-stamp">' + esc(t0.rel) + '</span>' +
      '<span class="tn-copy"><small>' + esc(t0.date.full) + ' · set ' + esc(t0.time) + '<span class="owner-note"> · sample</span></small><b>' + esc(t0.name) + '</b>' + (t0.days === 0 ? '<em class="tn-live" data-live><i class="live-dot" aria-hidden="true"></i><span data-live-text>On stage tonight</span></em>' : '') + '<span>' + esc(t0.desc) + '</span></span>' +
      '<span class="tn-open"><b>' + (96 - t0.taken.length) + '</b> of 96 seats open</span>' +
      '<span class="tn-go">Choose seats for ' + (t0.days === 0 ? 'tonight' : 'this night') + ' <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg></span>';
    tn.setAttribute('aria-label', t0.rel + ': ' + t0.name + ', ' + t0.date.full + ', set ' + t0.time + '. ' + (96 - t0.taken.length) + ' of 96 seats open. Choose seats');
    tn.hidden = false;
  }

  var fShow = $('#f-show');
  if (fShow) SHOWS.slice(0, 12).forEach(function (s) { var o = document.createElement('option'); o.value = s.key; o.textContent = s.name + ', ' + s.date.short + ' ' + s.date.month + ' ' + s.date.num; fShow.appendChild(o); });

  /* ---------------- header: the next sample night ---------------- */
  var nx = $('#hdr-next');
  if (nx) {
    var s0 = SHOWS[0];
    nx.href = 'box-office.html?show=' + s0.key;
    nx.innerHTML = '<i class="hn-lamp" aria-hidden="true"></i><span><small>' + esc(s0.rel) + '<span class="owner-note"> · sample</span></small><b>' + esc(s0.date.short + ' ' + s0.date.month + ' ' + s0.date.num) + ' · ' + esc(s0.name) + '</b></span>';
    nx.setAttribute('aria-label', 'Next sample night: ' + s0.name + ', ' + s0.date.full + ', set ' + s0.time + '. Choose seats');
  }

  /* ---------------- live status: where tonight's sample set stands, on Pacific time ----------------
     Works from the sample set time only (door times are added at launch). A sample set is treated as 90 minutes long.
     The words refresh every half minute; the lamp dims once the set is over. */
  (function () {
    var s = SHOWS[0];
    if (s.days !== 0) return;
    var m = /^(\d+):(\d+)\s*(AM|PM)$/i.exec(s.time); if (!m) return;
    var start = (+m[1] % 12 + (/pm/i.test(m[3]) ? 12 : 0)) * 60 + +m[2], LEN = 90;
    function tick() {
      var hm = new Intl.DateTimeFormat('en-GB', { timeZone: 'America/Los_Angeles', hour: '2-digit', minute: '2-digit', hour12: false }).format(new Date()).split(':');
      var now = (+hm[0] % 24) * 60 + +hm[1], left = start - now, state, text;
      if (left > 180) { state = 'later'; text = 'Set at ' + s.time + ' tonight'; }
      else if (left > 60) { state = 'later'; text = 'Set starts in ' + Math.floor(left / 60) + ' h' + (left % 60 ? ' ' + (left % 60) + ' min' : ''); }
      else if (left > 0) { state = 'soon'; text = 'Starting soon: set in ' + left + ' min'; }
      else if (left > -LEN) { state = 'now'; text = 'On stage now'; }
      else { state = 'done'; text = 'Tonight’s set has finished'; }
      $$('[data-live]').forEach(function (el) { el.setAttribute('data-live', state); var t = $('[data-live-text]', el); if (t && t.textContent !== text) t.textContent = text; });
      var lamp = $('#hdr-next'); if (lamp) lamp.setAttribute('data-live', state);
    }
    tick(); setInterval(tick, 30000);
    document.addEventListener('visibilitychange', function () { if (!document.hidden) tick(); });
  })();

  /* ---------------- eased glides ---------------- */
  var header = $('.site-header');
  var nav = $('.nav');
  function offset() {
    var h = header ? header.offsetHeight : 0;
    if (nav && getComputedStyle(nav).position === 'absolute' && nav.offsetParent) h += nav.offsetHeight;
    return h + 16;
  }
  var glideRaf = 0, cancelGlide = null;
  function easeIO(t) { return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
  function glideTo(y, done, dur) {
    y = Math.max(0, Math.min(y, document.documentElement.scrollHeight - innerHeight));
    var start = scrollY, dist = y - start;
    if (cancelGlide) cancelGlide();
    if (reduce.matches || Math.abs(dist) < 2) { if (window.JH.lenis) window.JH.lenis.scrollTo(y, { immediate: true, force: true }); scrollTo(0, y); if (done) done(); return; }
    dur = dur || Math.min(1000, Math.max(700, Math.abs(dist) * .35));
    /* with smooth scroll on, Lenis owns the glide (one scroller, interruptible by the wheel) */
    if (window.JH.lenis) { window.JH.lenis.scrollTo(y, { duration: dur / 1000, easing: easeIO, force: true, onComplete: function () { if (done) done(); } }); return; }
    var t0 = performance.now(), stopped = false;
    var stop = function () { stopped = true; cancelAnimationFrame(glideRaf); off(); cancelGlide = null; };
    var off = function () { ['wheel', 'touchstart', 'keydown'].forEach(function (e) { removeEventListener(e, stop, { passive: true }); }); };
    ['wheel', 'touchstart', 'keydown'].forEach(function (e) { addEventListener(e, stop, { passive: true }); });
    cancelGlide = stop;
    (function step(now) {
      if (stopped) return;
      var p = Math.min(1, (now - t0) / dur);
      scrollTo(0, start + dist * easeIO(p));
      if (p < 1) glideRaf = requestAnimationFrame(step); else { off(); cancelGlide = null; if (done) done(); }
    })(t0);
  }
  window.JH.glideTo = glideTo; window.JH.offset = offset;
  function focusTarget(el) {
    if (!el.hasAttribute('tabindex')) el.setAttribute('tabindex', '-1');
    el.focus({ preventScroll: true });
  }
  document.addEventListener('click', function (e) {
    var a = e.target.closest('a[href^="#"]');
    if (!a || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey) return;
    var id = a.getAttribute('href');
    if (a.hasAttribute('data-glide-top') || id === '#top') {
      e.preventDefault(); glideTo(0, function () { history.replaceState(null, '', location.pathname + location.search); });
      return;
    }
    var el = id.length > 1 && document.getElementById(id.slice(1));
    if (!el) return;
    e.preventDefault();
    glideTo(el.getBoundingClientRect().top + scrollY - offset(), function () { focusTarget(el); history.replaceState(null, '', id); });
  });

  /* ---------------- "number added at launch" links: confirm in place ---------------- */
  $$('[data-no-number]').forEach(function (a) {
    a.addEventListener('click', function (e) {
      e.preventDefault();
      var tip = $('#jh-tip');
      if (!tip) { tip = document.createElement('p'); tip.id = 'jh-tip'; tip.className = 'jh-tip'; tip.setAttribute('role', 'status'); document.body.appendChild(tip); }
      var kind = a.getAttribute('data-no-number'), href = a.getAttribute('href') || '#ask';
      tip.innerHTML = (kind === 'text' ? 'Texting the box office is set up at launch.' : 'The box office number is added at launch.') + ' For now, <a href="' + href + '">write to the box office</a>.';
      var r = a.getBoundingClientRect();
      tip.style.left = Math.max(12, Math.min(r.left + r.width / 2 - 150, innerWidth - 312)) + 'px';
      tip.style.top = (r.top > innerHeight / 2 ? r.top - 76 : r.bottom + 10) + 'px';
      tip.classList.add('is-on');
      clearTimeout(tip._t); tip._t = setTimeout(function () { tip.classList.remove('is-on'); }, 5200);
    });
  });

  /* ---------------- phone bar: out of the way until the hero CTA has scrolled past; never over the form ---------------- */
  var mbar = $('#mbar');
  if (mbar && 'IntersectionObserver' in window) {
    var heroPast = false, overForm = false;
    var sync = function () { mbar.classList.toggle('is-away', !heroPast || overForm); };
    var cta = $('#hero-cta') || $('.bo-head');
    if (cta) new IntersectionObserver(function (es) { es.forEach(function (en) { heroPast = !(en.isIntersecting || en.boundingClientRect.top > 0); }); sync(); }).observe(cta);
    else heroPast = true;
    $$('form.form-card').forEach(function (f) {
      new IntersectionObserver(function (es) { es.forEach(function (en) { overForm = en.isIntersecting; }); sync(); }, { rootMargin: '0px 0px -60px 0px' }).observe(f);
    });
    sync();
  }

  /* ---------------- nav: mark the section in view ---------------- */
  var navLinks = $$('.nav a[data-nav]');
  if (navLinks.length && 'IntersectionObserver' in window) {
    var secIO = new IntersectionObserver(function (es) {
      es.forEach(function (en) {
        if (!en.isIntersecting) return;
        navLinks.forEach(function (a) { var on = NAV_SEC[a.dataset.nav] === en.target.id; a.toggleAttribute('aria-current', on); if (on) a.setAttribute('aria-current', 'true'); });
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    // task links point inside sections: mark the section each belongs to, and nothing while the room or plan is in view
    var NAV_SEC = document.getElementById('bo-stage') ? { calendar: 'bo-top', seats: 'bo-stage' } : { tonight: 'shows', private: 'ask', visit: 'faq' };
    $$('main > section[id]').forEach(function (s) { secIO.observe(s); });
  }

  /* ---------------- the room explorer ---------------- */
  var ZONES = {
    front: { rec: 'Rows A–C · closest to the musicians', short: [['Sound', 'Straight off the stage'], ['View', 'Hands and faces up close'], ['Access', 'Steps down from row H']], h: 'Front', rows: 'Rows A to C · the first three steps', intro: 'The closest you can get without joining the band.', link: 'Find rows A to C on the seat map',
      d: [['Sound', 'Mostly straight off the stage: you hear the instruments before the speakers, with the drums a little forward.'], ['You see', 'Hands on the keys, fingers on the strings and the looks between players.'], ['Feels like', 'Intimate. The players can see you, so you become part of the set.'], ['Suits', 'Listeners who came for one musician in particular, and anyone who likes it up close.'], ['Tip', 'Seats 5 to 8 sit square to the stage; the row ends give an angled view across the band.']] },
    middle: { rec: 'Rows D–F · the most balanced sound', short: [['Sound', 'Stage and speakers in balance'], ['View', 'The whole band in one look'], ['Access', 'Steps down from row H']], h: 'Middle', rows: 'Rows D to F · the middle steps', intro: 'Where the band and the room meet.', link: 'Find rows D to F on the seat map',
      d: [['Sound', 'The most even mix in the room: stage and speakers arrive together.'], ['You see', 'The whole band in one look, a step above the heads in front.'], ['Feels like', 'Settled and balanced, with space to take it all in.'], ['Suits', 'First visits, date nights and anyone who wants the balanced version.'], ['Tip', '"Find 2 together" on the seat map looks here first.']] },
    back: { rec: 'Rows G–H · the whole stage in view', short: [['Sound', 'Full and roomy'], ['View', 'Down over every row'], ['Access', 'Row H is step-free']], h: 'Back', rows: 'Rows G and H · the top steps', intro: 'The whole picture, with a little room to breathe.', link: 'Find rows G and H on the seat map',
      d: [['Sound', 'Fuller and roomier, with more of the room in it.'], ['You see', 'Down over every row to the stage and the light on the band.'], ['Feels like', 'Relaxed: an easy place to settle in, close to the bar rail.'], ['Suits', 'Anyone who likes a little space, and groups who want a row together.'], ['Tip', 'Row H is the step-free row, level with the bar.']] },
    access: { rec: 'Row H ends · step-free, companion beside you', short: [['Sound', 'Full and roomy, like the back rows'], ['View', 'Clear over every row'], ['Access', 'Wheelchair space + companion seat']], h: 'Access', rows: 'Row H, seats 1, 2, 11 and 12', intro: 'Step-free, with a companion seat beside you.', link: 'Find the wheelchair spaces on the map',
      d: [['Spaces', 'Two wheelchair spaces, one at each end of row H.'], ['Beside', 'Each has a companion seat right next to it, so you sit together.'], ['Level', 'Row H is on the same level as the bar: no steps to reach it.'], ['On the map', 'Marked W and C on the seat map.'], ['Ask', 'Mention anything else you need in the hold request.']] },
    bar: { rec: 'Bar rail · standing, at the back', short: [['Sound', 'The room as well as the band'], ['View', 'The whole room'], ['Access', 'Level with row H']], h: 'Bar rail', rows: 'Standing rail at the back', intro: 'Behind the last row, on the top level.', link: 'Ask the box office about the bar',
      d: [['Sound', 'Further from the stage, so it carries the room as well as the band.'], ['You see', 'The whole room and the stage beyond it.'], ['Feels like', 'Social between songs; during the set, the rail listens too.'], ['Note', 'Bar details and whether the rail is ticketed are added at launch.', 1]] }
  };
  var zBody = $('#zone-body'), zLink = $('#zone-link');
  if (zBody) {
    var zTabs = $$('.zone-tabs button'), zShapes = $$('.sv-zone');
    var setZone = function (key, focusShape) {
      var z = ZONES[key]; if (!z) return;
      zTabs.forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.zone === key)); });
      zShapes.forEach(function (g) { g.classList.toggle('is-on', g.dataset.zone === key); g.setAttribute('aria-pressed', String(g.dataset.zone === key)); });
      var render = function () {
        zBody.innerHTML = '<p class="zb-rec">' + z.rec + '</p><dl class="zb-short">' + z.short.map(function (p) { return '<div><dt>' + p[0] + '</dt><dd>' + p[1] + '</dd></div>'; }).join('') + '</dl>' +
          '<div class="zb-full"><h3>' + z.h + '</h3><p class="zb-rows">' + z.rows + '</p><p class="zb-intro">' + z.intro + '</p><dl>' + z.d.map(function (p) { return '<div' + (p[2] ? ' class="owner-note"' : '') + '><dt>' + p[0] + '</dt><dd>' + p[1] + '</dd></div>'; }).join('') + '</dl></div>';
        zLink.innerHTML = '<span class="zl-short">' + (key === 'bar' ? 'Ask about the bar' : 'See these seats') + '</span><span class="zl-full">' + z.link + '</span>';
        zLink.href = key === 'bar' ? '#ask' : 'box-office.html?zone=' + key;
        zBody.classList.remove('is-out');
      };
      if (reduce.matches) render(); else { zBody.classList.add('is-out'); setTimeout(render, 180); }
    };
    /* every zone, stacked unseen under the live one, so the card is always as tall as the longest zone */
    var zHtml = function (z) { return '<p class="zb-rec">' + z.rec + '</p><dl class="zb-short">' + z.short.map(function (p) { return '<div><dt>' + p[0] + '</dt><dd>' + p[1] + '</dd></div>'; }).join('') + '</dl>' +
      '<div class="zb-full"><h3>' + z.h + '</h3><p class="zb-rows">' + z.rows + '</p><p class="zb-intro">' + z.intro + '</p><dl>' + z.d.map(function (p) { return '<div' + (p[2] ? ' class="owner-note"' : '') + '><dt>' + p[0] + '</dt><dd>' + p[1] + '</dd></div>'; }).join('') + '</dl></div>'; };
    var zStack = document.createElement('div'); zStack.className = 'zone-stack';
    zBody.parentNode.insertBefore(zStack, zBody); zStack.appendChild(zBody);
    Object.keys(ZONES).forEach(function (k) { var d = document.createElement('div'); d.className = 'zone-body zone-sizer'; d.setAttribute('aria-hidden', 'true'); d.innerHTML = zHtml(ZONES[k]); zStack.appendChild(d); });
    zTabs.forEach(function (b) { b.addEventListener('click', function () { setZone(b.dataset.zone); }); });
    zShapes.forEach(function (g) {
      g.addEventListener('click', function () { setZone(g.dataset.zone); });
      g.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setZone(g.dataset.zone); } });
    });
    setZone('front');
  }

  /* ---------------- plan your night: a set list ---------------- */
  var PLANS = {
    music: { t: 'just the music', foot: 'Door times and ticket prices: added at launch.', note: 1, s: [
      ['Pick the night', 'Find the show that fits under Shows.'],
      ['Sit rows A to C', 'The front three rows hear the instruments before the speakers.'],
      ['Ask for a hold', 'Send the seats to the box office. Nothing is charged online.']] },
    date: { t: 'a night out for two', foot: 'Bar and menu details: added at launch.', note: 1, s: [
      ['Pick a quieter set', 'The acoustic nights suit talking between songs.'],
      ['Two side by side', 'In List view, Filter shows rows with 2 open together.'],
      ['Middle rows', 'D to F give the most even sound in the room.'],
      ['Hold, then relax', 'The box office confirms by email.']] },
    group: { t: 'bringing a group', foot: 'Group bookings go through <a href="#ask-form" data-topic="group">the box office</a>.', s: [
      ['Hold four online', 'The seat map holds up to four at once.'],
      ['Message the box office', 'Say how many of you there are and which night.'],
      ['Ask for one row', 'Twelve seats a row, so most groups fit side by side.']] },
    access: { t: 'a step-free night', foot: '<a href="#ask-form" data-topic="access">Ask about anything else you need.</a>', s: [
      ['Look for the wheelchair symbol and C', 'On the seat map, in row H, the step-free row.'],
      ['Row H, at the ends', 'Seats 1 and 12 are wheelchair spaces; 2 and 11 sit beside them.'],
      ['Tell the box office', 'Mention any other needs in the hold request.']] }
  };
  var setlist = $('#setlist');
  if (setlist) {
    $$('.plan-pick button').forEach(function (b) {
      b.addEventListener('click', function () {
        $$('.plan-pick button').forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); });
        var p = PLANS[b.dataset.plan];
        setlist.innerHTML = '<h3>Set list: ' + p.t + '</h3><ol>' + p.s.map(function (x, i) { return '<li style="--i:' + i + '"><b>' + x[0] + '</b><span>' + x[1] + '</span></li>'; }).join('') + '</ol><p class="sl-foot' + (p.note ? ' owner-note' : '') + '">' + p.foot + '</p>';
      });
    });
  }

  /* ---------------- FAQ: more questions / fewer (glide to the heading, then collapse) ---------------- */
  var more = $('#q-more'), rest = $('#q-rest');
  if (more && rest) {
    /* round 10: on phones only three questions show; questions 4 to 6 move to the top of the hidden rest (desktop: five show) */
    var qPhone = matchMedia('(max-width: 699px)'), qList = $('#q-list'), qExtra = $$('#q-list > .qa').slice(3);
    var n = 0;
    var qPlace = function () {
      if (qPhone.matches) { for (var i = qExtra.length - 1; i >= 0; i--) rest.insertBefore(qExtra[i], rest.firstChild); }
      else {
        /* polish round: desktop shows five; the sixth leads the hidden rest and "More questions" takes its place in the grid */
        qExtra.slice(0, 2).forEach(function (q) { qList.insertBefore(q, rest); });
        for (var j = qExtra.length - 1; j >= 2; j--) rest.insertBefore(qExtra[j], rest.firstChild);
      }
      n = rest.querySelectorAll(document.documentElement.classList.contains('show-notes') ? '.qa' : '.qa:not(.owner-note)').length; /* launch look: owner-note questions hide unless ?notes=1 */
      if (more.getAttribute('aria-expanded') !== 'true') more.innerHTML = 'More questions <span>(' + n + ')</span>';
    };
    qPlace();
    if (qPhone.addEventListener) qPhone.addEventListener('change', qPlace);
    var anchor = $('.faq-grid') || more;
    more.addEventListener('click', function () {
      var open = more.getAttribute('aria-expanded') === 'true';
      if (!open) {
        rest.hidden = false; more.setAttribute('aria-expanded', 'true');
        more.innerHTML = 'Fewer questions';
        var first = rest.querySelector('summary'); if (first) first.focus({ preventScroll: true });
        return;
      }
      var collapse = function () {
        rest.hidden = true; $$('.qa', rest).forEach(function (d) { d.open = false; });
        more.setAttribute('aria-expanded', 'false'); more.innerHTML = 'More questions <span>(' + n + ')</span>';
        more.focus({ preventScroll: true });
      };
      var top = anchor.getBoundingClientRect().top;
      if (top >= offset() - 20 && top < innerHeight * .5) collapse();
      else glideTo(anchor.getBoundingClientRect().top + scrollY - offset(), collapse, 700);
    });
  }

  /* ---------------- forms: check, then confirm in place (sends nothing) ---------------- */
  function setErr(input, id, msg) {
    var p = document.getElementById(id); if (p) p.textContent = msg || '';
    input.setAttribute('aria-invalid', msg ? 'true' : 'false');
    if (msg) input.setAttribute('aria-describedby', id); else input.removeAttribute('aria-describedby');
    return !msg;
  }
  window.JH.setErr = setErr;
  var ask = $('#ask-form');
  if (ask) {
    /* ---- what's it about: four tiles set the form up (title, message label, group size, date in mind) ---- */
    var TOPICS = {
      question: { title: 'Send a message', label: 'Your question', hint: '' },
      group: { title: 'Group booking', label: 'Tell us about your group', hint: 'Which night, and anything that would make it easier.' },
      'private': { title: 'Private-event enquiry', label: 'What do you have in mind?', hint: 'The occasion, the kind of music, anything else.' },
      access: { title: 'Access request', label: 'What would help?', hint: 'Wheelchair space, companion seat, anything else you need.' }
    };
    var tRadios = $$('input[name="topic"]', ask), party = $('#ask-party'), fNight = $('#fd-night'), fDate = $('#fd-date');
    var setTopic = function (key) {
      var t = TOPICS[key]; if (!t) return;
      tRadios.forEach(function (r) { r.checked = r.value === key; });
      var big = key === 'group' || key === 'private';
      $('#ask-title').textContent = t.title;
      $('#f-msg-label').textContent = t.label;
      $('#f-msg').placeholder = t.hint;
      party.classList.toggle('is-open', big);
      if (big) party.removeAttribute('inert'); else { party.setAttribute('inert', ''); $$('input', party).forEach(function (r) { r.checked = false; }); }
      fNight.hidden = key === 'private'; fDate.hidden = key !== 'private';
      if (key === 'private') $('#f-show').value = ''; else $('#f-date').value = '';
    };
    if (tRadios.length) {
      tRadios.forEach(function (r) { r.addEventListener('change', function () { if (r.checked) setTopic(r.value); }); });
      /* tiles elsewhere on the page (and the "Private events" menu link) arrive with the topic already chosen */
      document.addEventListener('click', function (e) {
        var a = e.target.closest('a[data-topic], a[href$="#private"]'); if (!a) return;
        if (ask.classList.contains('is-sent')) { ask.classList.remove('is-sent'); $('#ask-status').textContent = ''; }
        setTopic(a.getAttribute('data-topic') || 'private');
      });
      setTopic(location.hash === '#private' ? 'private' : 'question');
    }
    ask.addEventListener('submit', function (e) {
      e.preventDefault();
      var name = $('#f-name'), email = $('#f-email'), msg = $('#f-msg');
      var ok = [
        setErr(name, 'e-name', name.value.trim() ? '' : 'Please add your name.'),
        setErr(email, 'e-email', /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.value.trim()) ? '' : 'Please add an email we can reply to.'),
        setErr(msg, 'e-msg', msg.value.trim() ? '' : 'Please write a few words so the box office can help.')
      ];
      var status = $('#ask-status');
      if (ok.indexOf(false) > -1) {
        status.classList.add('is-err'); status.textContent = 'A couple of things need a look before this can go.';
        var bad = ask.querySelector('[aria-invalid="true"]'); if (bad) bad.focus();
        return;
      }
      status.classList.remove('is-err');
      var first = name.value.trim().split(/\s+/)[0];
      ask.classList.add('is-sent');
      status.textContent = 'Thanks, ' + first + '. In the live site this goes straight to the box office; in this concept nothing was sent.';
      status.focus();
    });
    ask.addEventListener('input', function (e) { if (e.target.getAttribute('aria-invalid') === 'true') setErr(e.target, e.target.getAttribute('aria-describedby'), ''); });
  }

  /* ---------------- gentle reveals ---------------- */
  var ins = $$('[data-rv-in]');
  if (ins.length && 'IntersectionObserver' in window && !reduce.matches) {
    var rio = new IntersectionObserver(function (es) { es.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add('is-in'); rio.unobserve(en.target); } }); }, { rootMargin: '0px 0px -8% 0px' });
    ins.forEach(function (el) { rio.observe(el); });
  } else ins.forEach(function (el) { el.classList.add('is-in'); });
})();

/* round 12: the set-list handwriting rests ON the ruled lines.
   Every line box is one rule tall, so only the baseline inside the box differs by font size.
   We measure each baseline (layout offsets, so the note's tilt doesn't matter), put a rule under
   the heading's baseline, and nudge each other line onto the nearest rule. */
(function () {
  var sl = document.getElementById('setlist');
  if (!sl) return;
  function baseOf(el) {
    var m = document.createElement('i');
    m.style.cssText = 'display:inline-block;width:0;height:0;vertical-align:baseline';
    el.insertBefore(m, el.firstChild);
    var y = m.offsetHeight, n = m;
    while (n && n !== sl) { y += n.offsetTop; n = n.offsetParent; }
    el.removeChild(m);
    return y;
  }
  function align() {
    var rule = parseFloat(getComputedStyle(sl).getPropertyValue('--rule')) || 40;
    var h3 = sl.querySelector('h3'); if (!h3) return;
    var parts = [].slice.call(sl.querySelectorAll('li, li > span, .sl-foot'));
    parts.forEach(function (p) { p.style.top = ''; });
    var line = baseOf(h3) + 2;              /* the rule sits just under the heading's letters */
    sl.style.setProperty('--rule-y', (((line - rule + 1) % rule) + rule) % rule + 'px');
    function snap(base) { return line + Math.round((base + 2 - line) / rule) * rule - 2 - base; }
    [].slice.call(sl.querySelectorAll('li')).forEach(function (li) {
      var b = li.querySelector('b'), s = li.querySelector('span');
      var sb = b ? snap(baseOf(b)) : 0;
      li.style.top = sb.toFixed(1) + 'px';
      if (s) s.style.top = snap(baseOf(s)).toFixed(1) + 'px';
    });
    var f = sl.querySelector('.sl-foot');
    if (f) f.style.top = snap(baseOf(f)).toFixed(1) + 'px';
    sl.classList.add('is-ruled');
  }
  window.JHalignSetlist = align;
  new MutationObserver(function () { requestAnimationFrame(align); }).observe(sl, { childList: true });
  addEventListener('resize', function () { requestAnimationFrame(align); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(align);
  addEventListener('load', align);
  align();
})();
