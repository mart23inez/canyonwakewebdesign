/* Ridgeline Mobile Detail concept, round 4: small vanilla script (classic, works from file://).
   Without this file the page still works: every service panel, stop, answer and the form are plain HTML. */
(function () {
  'use strict';
  var rmq = window.matchMedia('(prefers-reduced-motion: reduce)');
  var reduce = rmq.matches;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var header = $('.site-header');
  var hero = $('.hero');

  /* ---------- Header inversion over dark bands ---------- */
  var darks = $$('[data-dark]');
  var queued = false;
  function syncHeader() {
    queued = false;
    var probe = header.getBoundingClientRect().bottom - 2;
    var overDark = false, overHero = false;
    darks.forEach(function (el) {
      var r = el.getBoundingClientRect();
      if (r.top <= probe && r.bottom > probe) { overDark = true; if (el === hero) overHero = true; }
    });
    header.classList.toggle('is-dark', overDark);
    header.classList.toggle('is-top', overHero && window.scrollY < 24);
  }
  window.addEventListener('scroll', function () {
    if (!queued) { queued = true; requestAnimationFrame(syncHeader); }
  }, { passive: true });
  window.addEventListener('resize', syncHeader);
  syncHeader();

  /* ---------- Go to the form and focus a field ---------- */
  var form = $('#detail-form');
  var nameField = $('#f-name');
  function goToForm(focusEl) {
    var target = focusEl || nameField;
    target.focus({ preventScroll: true });
    if (window.RG) window.RG.glideTo(window.RG.yFor(target, 'center'));
    else target.scrollIntoView({ block: 'center' });
  }
  $$('[data-go-form]').forEach(function (a) {
    a.addEventListener('click', function (e) { e.preventDefault(); goToForm(); history.replaceState(null, '', '#request'); });
  });

  /* =========================================================
     SERVICES: showroom
     - No pause button, counter or arrows. The photo runs through the services ONCE (5.5 s each, with progress
       bars), lands back on the first and stops for good (WCAG 2.2.2 without a pause control).
     - Picking a service (tab click, or a swipe on phones, which clicks the tab) shows it and ends the auto-run.
     - While it runs it waits when the pointer is over the photo, while keyboard focus is inside, while a finger
       or mouse button is down on it, when it is off screen, or when the browser tab is hidden.
     - Reduced motion: it never moves on its own.
     ========================================================= */
  var room = $('#showroom');
  if (room) {
    var slides = $$('.sr-frame img', room), tabs = $$('.sr-tab', room), panels = $$('.sr-panel', room);
    var segs = $$('.sr-segs span', room), capEl = $('[data-caption]', room);
    var frame = $('.sr-frame', room);
    var caps = ['hand wash after the foam', 'extracting a fabric seat', 'machine polishing a hood', 'a work pickup, ready for the yard'];
    var DUR = 5500, cur = 0, elapsed = 0, last = 0, hovered = false, kbFocus = false, held = false, inView = false, srDone = false, advances = 0;
    room.setAttribute('data-advances', '0');

    /* Below 1080 the panel stack is sized to the active panel, so an automatic advance would move the content under the reader.
       There it never autoplays; tapping a service still switches it (Art Manager, 2026-12-13, Fresh Eyes site-15). */
    var narrowMQ = window.matchMedia('(max-width: 1079px)');
    var canRun = function () { return !reduce && !srDone && !narrowMQ.matches; };
    var playing = function () { return canRun() && !hovered && !kbFocus && !held && inView && !document.hidden; };
    /* The bars: while it runs, earlier slides are full and the current one fills. Once stopped, only the current one is lit. */
    var srPaint = function () {
      var run = canRun();
      room.classList.toggle('is-paused', !run);
      segs.forEach(function (s, k) { s.querySelector('i').style.transform = (run ? k < cur : k === cur) ? 'scaleX(1)' : 'scaleX(0)'; });
      tabs.forEach(function (t) { t.querySelector('.sr-bar i').style.transform = ''; });
    };
    var show = function (n) {
      cur = (n + slides.length) % slides.length; elapsed = 0;
      slides.forEach(function (img, k) { img.classList.toggle('is-on', k === cur); });
      tabs.forEach(function (t, k) { t.classList.toggle('is-on', k === cur); if (k === cur) t.setAttribute('aria-current', 'true'); else t.removeAttribute('aria-current'); });
      panels.forEach(function (p, k) { p.classList.toggle('is-on', k === cur); p.setAttribute('aria-hidden', k === cur ? 'false' : 'true'); });
      capEl.textContent = 'Illustrative photo: ' + caps[cur];
      srPaint();
    };
    var tick = function (t) {
      var dt = last ? t - last : 0; last = t;
      if (playing()) {
        elapsed += Math.min(dt, 100);
        var f = Math.min(elapsed / DUR, 1);
        segs[cur].querySelector('i').style.transform = 'scaleX(' + f + ')';
        tabs[cur].querySelector('.sr-bar i').style.transform = 'scaleX(' + f + ')';
        if (elapsed >= DUR) {
          advances++;
          if (advances >= slides.length) srDone = true; /* one full pass: back on the first service, and it stays there */
          show(cur + 1);
          room.setAttribute('data-advances', advances);
        }
      }
      if (!srDone) requestAnimationFrame(tick);
    };
    tabs.forEach(function (t) {
      t.addEventListener('click', function (e) {
        e.preventDefault();
        srDone = true; /* the visitor chose a service: it stays on it */
        show(+t.getAttribute('data-i'));
      });
    });
    frame.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') hovered = true; });
    frame.addEventListener('pointerleave', function () { hovered = false; });
    room.addEventListener('pointerdown', function () { held = true; });
    var release = function () { held = false; };
    window.addEventListener('pointerup', release);
    window.addEventListener('pointercancel', release);
    var checkFocus = function () { var a = document.activeElement; kbFocus = !!(a && room.contains(a) && a.matches(':focus-visible')); };
    room.addEventListener('focusin', checkFocus);
    room.addEventListener('focusout', function () { setTimeout(checkFocus, 0); });
    if ('IntersectionObserver' in window) new IntersectionObserver(function (es) { inView = es[0].isIntersecting; }, { threshold: .25 }).observe(frame);
    else inView = true;
    if (narrowMQ.addEventListener) narrowMQ.addEventListener('change', srPaint);
    show(0);
    requestAnimationFrame(tick);
    window.__srState = function () { return { cur: cur, elapsed: elapsed, playing: playing(), hovered: hovered, kbFocus: kbFocus, held: held, inView: inView, done: srDone, advances: advances }; };
    if (rmq.addEventListener) rmq.addEventListener('change', function () { reduce = rmq.matches; srPaint(); });
  }

  /* PROCESS (round 4): a static, centred grid of five steps. No script needed. */

  /* =========================================================
     STAR: the service tag
     ========================================================= */
  var picker = $('#picker');
  var out = {};
  $$('#tag-card [data-out]').forEach(function (el) { out[el.getAttribute('data-out')] = el; });
  var swingEl = $('#tag-swing');
  var tagStatus = $('#tag-status');
  var cond = $('#cond'), condOut = $('[data-cond-out]'), gauge = $('.gauge');
  /* Round 7: the tag adapts to the vehicle. Each vehicle has its own drawing, its own name for the interior and the
     load space (trunk, cargo area, truck bed), its own six "been through" options and its own four parking spots.
     Keys shared between vehicles (paint, glass, wheels, interior, load; dust, swirls...) keep their ticks on a switch. */
  var ISSUES = {
    dust: ['Dust and pollen', 'Dust'], crumbs: ['Crumbs and spills', 'Crumbs'], pets: ['Pet hair', 'Pet hair'],
    swirls: ['Swirls or dull paint', 'Swirls'], spots: ['Hard-water spots', 'Water spots'], mud: ['Jobsite mud', 'Mud'],
    sap: ['Sap and bird droppings', 'Sap'], kids: ['Car-seat crumbs and kid mess', 'Kid mess'], brake: ['Brake dust on the wheels', 'Brake dust'],
    bugs: ['Bugs and road tar', 'Bugs + tar'], grease: ['Grease and grime in the cab', 'Grease']
  };
  var VEH = {
    sedan: { name: 'Daily sedan', inside: 'Interior', load: 'Trunk', issues: ['dust', 'crumbs', 'pets', 'swirls', 'spots', 'sap'], spots: ['Home driveway', 'Office or work lot', 'Apartment or condo lot', 'Home garage'],
      loadNote: 'Empty the trunk first, or say what can stay.' },
    suv: { name: 'SUV or minivan', inside: 'Interior', load: 'Cargo area', issues: ['dust', 'crumbs', 'pets', 'kids', 'swirls', 'spots'], spots: ['Home driveway', 'Office or work lot', 'Apartment or condo lot', 'Home garage'],
      loadNote: 'Clear the cargo area first, and say if the third row folds down.' },
    pickup: { name: 'Pickup truck', inside: 'Cab interior', load: 'Truck bed', issues: ['dust', 'mud', 'crumbs', 'pets', 'swirls', 'spots'], spots: ['Home driveway', 'Jobsite or company yard', 'Office or work lot', 'Apartment or condo lot'],
      loadNote: 'Say if the bed needs washing out, and whether it has a liner or a cover.' },
    van: { name: 'Work van', inside: 'Cab interior', load: 'Cargo area', issues: ['dust', 'mud', 'grease', 'crumbs', 'swirls', 'spots'], spots: ['Company yard', 'Jobsite', 'Home driveway', 'Office or work lot'],
      loadNote: "Say what’s in the cargo area and whether it can be emptied before the visit." },
    coupe: { name: 'Weekend sports car', inside: 'Interior', load: 'Trunk', issues: ['dust', 'brake', 'bugs', 'swirls', 'spots', 'crumbs'], spots: ['Home garage', 'Home driveway', 'Office or work lot', 'Apartment or condo lot'],
      loadNote: 'Empty the trunk first, or say what can stay.' }
  };
  var condNames = ['This month', 'A few months ago', 'Six months or more', "Can’t remember"];
  var times = { 'Maintenance wash': 'About 1 to 2 hours on site', 'Interior deep clean': 'About 2 to 4 hours on site', 'Paint correction + ceramic coating': 'Usually a full day on site', 'Fleet and work trucks': 'Depends on how many vehicles' };
  var spotNotes = {
    'Home driveway': "Driveway or curb both work. You don’t need to leave a hose or an outlet out.",
    'Home garage': 'A garage works if there is room to walk around the car with every door open. It also helps if a coating needs shade to cure.',
    'Office or work lot': 'Say which lot and space in the form, and check your building allows washing on site.',
    'Apartment or condo lot': "Check your lot’s rules first; some HOAs and managers don’t allow washing. Ridgeline asks when it confirms.",
    'Company yard': 'Several vehicles can be done in one visit. List them in the message box.',
    'Jobsite or company yard': 'Several trucks can be done in one visit. Say who on site has the keys, and check the site allows washing.',
    'Jobsite': 'Say the site address and who has the keys, and check the site allows washing on site.'
  };
  var AREAS = ['paint', 'interior', 'wheels', 'glass', 'load'];
  function areaName(k) { var v = VEH[state.veh]; return k === 'interior' ? v.inside : k === 'load' ? v.load : { paint: 'Paint and body', wheels: 'Wheels and tires', glass: 'Glass' }[k]; }
  var state = { veh: 'sedan', vehicle: 'Daily sedan', issues: [], areas: [], cond: 1, spot: 'Home driveway' };

  function suggest(s) {
    var has = function (k) { return s.issues.indexOf(k) > -1; };
    var area = function (k) { return s.areas.indexOf(k) > -1; };
    var work = s.veh === 'pickup' || s.veh === 'van';
    var fleet = ['Company yard', 'Jobsite or company yard', 'Jobsite'].indexOf(s.spot) > -1 || (work && (has('mud') || has('grease')));
    var paint = has('swirls');
    var inside = has('pets') || has('crumbs') || has('kids') || has('grease') || area('interior');
    var service, why, also = [];
    if (fleet) {
      service = 'Fleet and work trucks';
      why = s.veh === 'van' ? 'Cleaned where the vans park, cab and cargo area included, so they stay on the job.' : 'Cleaned where the trucks park, inside and out, so they stay on the job.';
      if (paint) also.push('ask about polishing the worst panels');
    } else if (paint) {
      service = 'Paint correction + ceramic coating';
      why = 'Polishing takes the swirls and dullness out; the coating keeps the paint easier to wash after.';
      if (inside) also.push('add an interior deep clean');
    } else if (inside) {
      service = 'Interior deep clean';
      why = has('pets') ? 'Pet hair needs brushing out of the carpet and seats, not just a vacuum.' : has('kids') ? 'Car seats come out so the rails and the fabric under them get cleaned too.' : has('grease') ? 'Grease and grime get worked out of the seats, mats and touch points, not just wiped over.' : has('crumbs') ? 'Crumbs and spills go deep into the seat rails and seams; this gets them out.' : 'Seats, carpets, vents and seams, cleaned properly rather than wiped.';
      if (has('dust') || has('spots') || has('sap') || has('bugs') || has('brake') || area('paint') || area('wheels')) also.push('add a maintenance wash outside');
    } else if (has('spots')) {
      service = 'Maintenance wash';
      why = 'Fresh water spots often come off with a proper wash. If they have etched into the paint, Ridgeline will say so and suggest polishing.';
    } else if (has('sap') || has('bugs')) {
      service = 'Maintenance wash';
      why = (has('sap') ? 'Sap and droppings' : 'Bugs and tar') + ' are best washed off soon. If they have marked the paint, Ridgeline will say so.';
    } else if (has('brake')) {
      service = 'Maintenance wash';
      why = 'Brake dust builds up fast on performance wheels; wheels, tires and wheel wells are part of every wash.';
    } else if (s.issues.length || s.areas.length) {
      service = 'Maintenance wash';
      why = area('paint') ? 'Dusty paint without swirls usually needs a proper hand wash, not polishing.' : 'A full hand wash, wheels and glass. It keeps a car in good shape looking that way.';
    } else {
      service = 'Maintenance wash';
      why = "Pick the parts and what it’s been through, and the tag will suggest a service.";
    }
    if (also.length) why += ' Also: ' + also.join(', ') + '.';
    if (area('load')) why += ' ' + VEH[s.veh].loadNote;
    if (s.cond >= 2 && (s.issues.length || s.areas.length)) why += " It’s been a while, so expect the longer end of the time.";
    return { service: service, why: why };
  }

  function readPicker() {
    var v = $('input[name=vehicle]:checked', picker), p = $('input[name=spot]:checked', picker);
    if (v) { state.veh = v.getAttribute('data-veh'); state.vehicle = v.value; }
    state.spot = p ? p.value : state.spot;
    state.issues = $$('input[name=issue]:checked', picker).map(function (i) { return i.value; });
    state.areas = $$('input[name=area]:checked', picker).map(function (i) { return i.value; });
    state.cond = +cond.value;
  }

  /* Vehicle switch: rebuild the options that depend on it, keeping every tick that still applies */
  var issueBox = $('#issue-chips'), spotBox = $('#spot-chips'), stageSvg = $('.car-big');
  function chip(type, name, value, text, on) {
    return '<label><input type="' + type + '" name="' + name + '" value="' + value + '"' + (on ? ' checked' : '') + '><span>' + text + '</span></label>';
  }
  function buildOptions(key) {
    var v = VEH[key];
    var keepIssues = $$('input[name=issue]:checked', picker).map(function (i) { return i.value; });
    var spotNow = ($('input[name=spot]:checked', picker) || {}).value;
    issueBox.innerHTML = v.issues.map(function (k) { return chip('checkbox', 'issue', k, ISSUES[k][0], keepIssues.indexOf(k) > -1); }).join('');
    var spot = v.spots.indexOf(spotNow) > -1 ? spotNow : v.spots[0];
    spotBox.innerHTML = v.spots.map(function (p) { return chip('radio', 'spot', p, p, p === spot); }).join('');
    $$('[data-area-label]', picker).forEach(function (el) { el.textContent = el.getAttribute('data-area-label') === 'load' ? v.load : v.inside; });
    $$('.car-big .veh[data-veh="' + key + '"] .z').forEach(function (g) { g.setAttribute('aria-label', areaName(g.getAttribute('data-zone'))); });
  }
  var vehAnimT = 0;
  /* SVG elements have no .hidden property, so the attribute is set directly */
  function svgHide(el, on) { if (on) el.setAttribute('hidden', ''); else el.removeAttribute('hidden'); }
  function showVehicle(key, animate) {
    var now = $('.car-big .veh:not([hidden]):not(.is-leaving)');
    var next = $('.car-big .veh[data-veh="' + key + '"]');
    $$('.car-mini .mini').forEach(function (m) { svgHide(m, m.getAttribute('data-veh') !== key); });
    if (now === next) return;
    clearTimeout(vehAnimT);
    $$('.car-big .veh').forEach(function (g) { g.classList.remove('is-leaving', 'is-arriving'); if (g !== now) svgHide(g, true); });
    svgHide(next, false);
    if (animate && !reduce && now) {
      now.classList.add('is-leaving');
      next.classList.add('is-arriving');
      vehAnimT = setTimeout(function () { svgHide(now, true); now.classList.remove('is-leaving'); next.classList.remove('is-arriving'); }, 900);
    } else if (now) svgHide(now, true);
  }
  function setVehicle(key, animate) {
    state.veh = key;
    buildOptions(key);
    showVehicle(key, animate);
  }

  /* Tag motion: ONE small settle per burst of input. Each change restarts a 260 ms quiet timer; the settle plays
     once the clicks stop. A settle already playing is never restarted. */
  var settleTimer = null, settling = false;
  function queueSettle() {
    if (reduce) return;
    clearTimeout(settleTimer);
    settleTimer = setTimeout(function () {
      if (settling) return;
      settling = true;
      swingEl.classList.add('settle');
      swingEl.setAttribute('data-settles', +swingEl.getAttribute('data-settles') + 1);
    }, 260);
  }
  swingEl.addEventListener('animationend', function (e) { if (e.animationName === 'settle') { swingEl.classList.remove('settle'); settling = false; } });

  var lastService = null, lastIssues = [];
  function render(announce) {
    var s = suggest(state);
    out.vehicle.textContent = state.vehicle;
    out.spot.textContent = state.spot;
    out.areas.textContent = state.areas.length ? state.areas.map(areaName).join(', ') : 'Nothing picked yet';
    out.cond.textContent = condNames[state.cond];
    out.time.textContent = times[s.service];
    out.why.textContent = s.why;
    out.note.textContent = spotNotes[state.spot] || '';
    if (out.service.getAttribute('data-en') !== s.service) {
      out.service.textContent = s.service; out.service.setAttribute('data-en', s.service);
      if (announce && !reduce) { out.service.classList.remove('is-new'); void out.service.offsetWidth; out.service.classList.add('is-new'); }
    }
    AREAS.forEach(function (z) {
      $$('.z-' + z).forEach(function (g) {
        var on = state.areas.indexOf(z) > -1;
        g.classList.toggle('is-on', on);
        if (g.hasAttribute('role')) g.setAttribute('aria-checked', on ? 'true' : 'false');
      });
    });
    $$('#tag-card .stamp').forEach(function (st) {
      var k = st.getAttribute('data-stamp'), on = state.issues.indexOf(k) > -1;
      st.classList.toggle('is-on', on);
      st.classList.toggle('is-new', on && announce && lastIssues.indexOf(k) < 0 && !reduce);
    });
    $('#tag-card .stamps').classList.toggle('has-any', state.issues.length > 0);
    lastIssues = state.issues.slice();
    $$('#tag-card [data-box]').forEach(function (b) { b.classList.toggle('is-x', +b.getAttribute('data-box') === state.cond); });
    if (window.__paintGhost) window.__paintGhost();
    gauge.style.setProperty('--deg', (-90 + state.cond * 60) + 'deg');
    gauge.style.setProperty('--off', (100 - (state.cond + 1) * 25));
    condOut.textContent = condNames[state.cond];
    cond.setAttribute('aria-valuetext', condNames[state.cond]);
    var peekS = $('[data-peek=service]'), peekN = $('[data-peek=count]');
    if (peekS) { peekS.textContent = s.service; peekN.textContent = state.issues.length + (state.issues.length === 1 ? ' stamp' : ' stamps'); }
    if (announce && s.service !== lastService) tagStatus.textContent = 'Tag updated. Best fit: ' + s.service + '.';
    if (announce) queueSettle();
    lastService = s.service;
  }
  picker.addEventListener('change', function () { var ok = $('#clip-ok'); if (ok.classList.contains('is-on')) ok.textContent = 'Changed since clipping. Clip again to update.'; });
  picker.addEventListener('change', function (e) {
    if (e.target.name === 'vehicle') {
      setVehicle(e.target.getAttribute('data-veh'), true);
      tagStatus.textContent = e.target.value + ' picked. The parts, problems and parking spots now match it.';
    }
    readPicker(); render(true);
  });
  cond.addEventListener('input', function () { readPicker(); render(true); });
  /* The drawing's zones are real controls when JS runs: click/tap or Tab + Space/Enter toggles the matching checkbox,
     and the checkbox (the source of truth) drives the zone back through render(). Only the shown vehicle is in the tab order. */
  $$('.car-big .z').forEach(function (g) {
    var zone = g.getAttribute('data-zone');
    var box = $('input[name=area][value=' + zone + ']', picker);
    g.setAttribute('tabindex', '0');
    g.setAttribute('role', 'checkbox');
    g.setAttribute('aria-checked', box.checked ? 'true' : 'false');
    function flip() { box.checked = !box.checked; box.dispatchEvent(new Event('change', { bubbles: true })); }
    g.addEventListener('click', flip);
    g.addEventListener('keydown', function (e) {
      if (e.key === ' ' || e.key === 'Enter' || e.key === 'Spacebar') { e.preventDefault(); flip(); }
    });
  });
  /* checkbox focus lights the zone outline too, so the link between list and drawing is visible */
  picker.addEventListener('focusin', function (e) { if (e.target.name === 'area') $$('.car-big .z-' + e.target.value).forEach(function (g) { g.classList.add('is-hot'); }); });
  picker.addEventListener('focusout', function (e) { if (e.target.name === 'area') $$('.car-big .z-' + e.target.value).forEach(function (g) { g.classList.remove('is-hot'); }); });
  var startVeh = $('input[name=vehicle]:checked', picker);
  setVehicle(startVeh ? startVeh.getAttribute('data-veh') : 'sedan', false);
  readPicker(); render(false);

  /* Phones: one question at a time (every answer stays in the form) */
  var stepMq = window.matchMedia('(max-width: 699px)');
  var qs = $$('.q', picker), stepHead = $('#q-step-head'), stepNav = $('#q-step-nav');
  var stepN = $('[data-step-n]'), dots = $$('.q-dots li'), prevB = $('[data-step-prev]'), nextB = $('[data-step-next]');
  var step = 0;
  qs.forEach(function (q) { q.setAttribute('tabindex', '-1'); });
  function showStep(n, moveFocus) {
    step = Math.max(0, Math.min(qs.length - 1, n));
    qs.forEach(function (q, k) { q.classList.toggle('is-cur', k === step); });
    dots.forEach(function (d, k) { d.classList.toggle('done', k < step); d.classList.toggle('cur', k === step); });
    stepN.textContent = 'Question ' + (step + 1);
    prevB.hidden = step === 0;
    nextB.firstChild.nodeValue = step === qs.length - 1 ? 'See my tag' : 'Next question';
    if (moveFocus) {
      qs[step].focus({ preventScroll: true });
      var hr = stepHead.getBoundingClientRect(), off = window.RG ? window.RG.headerOffset() : header.offsetHeight + 12;
      if (hr.top < off || hr.top > window.innerHeight * .45) {
        if (window.RG) window.RG.glideTo(hr.top + window.scrollY - off - 8); else stepHead.scrollIntoView({ block: 'start' });
      }
    }
  }
  function setStepper() {
    var on = stepMq.matches;
    picker.classList.toggle('is-stepper', on);
    stepHead.hidden = !on; stepNav.hidden = !on;
    if (on) showStep(step, false);
  }
  prevB.addEventListener('click', function () { showStep(step - 1, true); });
  nextB.addEventListener('click', function () {
    if (step < qs.length - 1) { showStep(step + 1, true); return; }
    if (window.RG) window.RG.glideTo(window.RG.yFor($('#tag-card-anchor'))); else $('#tag-card-anchor').scrollIntoView({ block: 'start' });
    $('#clip-tag').focus({ preventScroll: true });
  });
  if (stepMq.addEventListener) stepMq.addEventListener('change', setStepper); else if (stepMq.addListener) stepMq.addListener(setStepper);
  setStepper();
  var peek = $('.tag-peek');
  /* Round 18: the summary bar is shown whenever the step builder is on screen (between the header and the bottom
     bar) and hidden once the steps have left the screen, above or below */
  if (peek && 'IntersectionObserver' in window) {
    var seen = { steps: true }, pickerEl = $('#picker');
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { seen.steps = e.isIntersecting; });
      peek.classList.toggle('is-away', !seen.steps);
    }, { threshold: 0, rootMargin: '-' + Math.round(($('.site-header') || peek).offsetHeight) + 'px 0px -' + Math.round(($('.utility') || peek).offsetHeight) + 'px 0px' });
    if (pickerEl) io.observe(pickerEl);
  }

  /* Service panels preset the tag */
  var presets = {
    wash: { issues: ['dust'], areas: ['paint', 'wheels'], spot: 'Home driveway' },
    interior: { issues: ['crumbs', 'pets'], areas: ['interior'], spot: 'Home driveway', veh: 'suv' },
    paint: { issues: ['swirls'], areas: ['paint'], spot: 'Home driveway' },
    fleet: { issues: ['mud'], areas: ['paint', 'interior', 'wheels', 'load'], spot: 'Jobsite or company yard', veh: 'pickup' }
  };
  $$('[data-tag-preset]').forEach(function (a) {
    a.addEventListener('click', function () {
      var p = presets[a.getAttribute('data-tag-preset')];
      if (p.veh) { $$('input[name=vehicle]', picker).forEach(function (i) { i.checked = i.getAttribute('data-veh') === p.veh; }); setVehicle(p.veh, false); }
      $$('input[name=issue]', picker).forEach(function (i) { i.checked = p.issues.indexOf(i.value) > -1; });
      $$('input[name=area]', picker).forEach(function (i) { i.checked = p.areas.indexOf(i.value) > -1; });
      var spotOk = $$('input[name=spot]', picker).some(function (i) { return i.value === p.spot; });
      if (spotOk) $$('input[name=spot]', picker).forEach(function (i) { i.checked = i.value === p.spot; });
      readPicker(); render(true);
    });
  });

  /* Clip the tag (round 4): the tag becomes a locked, read-only slip clipped to the job box and is sent in a hidden
     field. The textarea holds only the customer's own words, so clearing it can't remove the tag; "Remove tag" can. */
  var msg = $('#f-msg');
  var slotEmpty = $('#slot-empty'), slotTag = $('#slot-tag'), slotCard = $('#slot-card'), slotSvc = $('[data-slot-service]');
  var tagField = $('#f-tag'), jtEmpty = $('#jt-empty'), jtOn = $('#jt-on'), jtText = $('#jt-text'), removeBtn = $('#remove-tag');
  var clipT = 0;
  /* Round 19: the phone bottom bar's third slot says "Service tag" until a tag is clipped, then "Request" and glides
     to the form; removing the tag turns it back */
  var utTag = $('.utility a[href="#tag"]');
  if (utTag) utTag.addEventListener('click', function (e) {
    if (!tagField.value) return;
    e.preventDefault(); goToForm(); history.replaceState(null, '', '#request');
  });
  /* Round 21: until a tag is clipped, the slot shows a faded copy of the tag as it stands. It is stamped
     "Example" before anything is picked and "Not clipped" once the visitor has started filling it in. */
  var slotGhost = $('#slot-ghost'), slotEx = $('#slot-ex');
  function paintGhost() {
    if (!slotGhost || !swingEl) return;
    var copy = swingEl.cloneNode(true);
    copy.removeAttribute('id'); copy.classList.remove('settle');
    $$('[id]', copy).forEach(function (n) { n.removeAttribute('id'); });
    $$('.is-new', copy).forEach(function (n) { n.classList.remove('is-new'); });
    slotGhost.innerHTML = ''; slotGhost.appendChild(copy);
    if (slotEx) slotEx.textContent = (state.areas.length || state.issues.length) ? 'Not clipped' : 'Example';
  }
  window.__paintGhost = paintGhost;
  paintGhost();
  function setTag(text, service) {
    if (utTag) { utTag.textContent = text ? 'Request' : 'Service tag'; utTag.setAttribute('href', text ? '#request' : '#tag'); }
    tagField.value = text;
    jtText.textContent = text;
    jtEmpty.hidden = !!text; jtOn.hidden = !text; removeBtn.hidden = !text;
    slotEmpty.hidden = !!text; slotTag.hidden = !text;
    slotSvc.textContent = text ? 'Best fit: ' + service + '.' : '';
    msg.required = !text; /* with a tag clipped, the job box is optional: the tag already says what the car needs */
    if (!text) slotCard.innerHTML = '';
  }
  $('#clip-tag').addEventListener('click', function (e) {
    e.preventDefault();
    var s = suggest(state);
    var text = state.vehicle + ', parked at ' + state.spot.toLowerCase() + '.' +
      (state.areas.length ? ' Work on: ' + state.areas.map(function (k) { return areaName(k).toLowerCase(); }).join(', ') + '.' : '') +
      (state.issues.length ? ' Dealing with: ' + state.issues.map(function (k) { return ISSUES[k][0].toLowerCase(); }).join(', ') + '.' : '') +
      ' Last proper clean: ' + condNames[state.cond].toLowerCase() + '. Best fit: ' + s.service + '.';
    var copy = swingEl.cloneNode(true);
    copy.removeAttribute('id'); copy.classList.remove('settle');
    $$('[id]', copy).forEach(function (n) { n.removeAttribute('id'); });
    $$('.is-new', copy).forEach(function (n) { n.classList.remove('is-new'); });
    copy.setAttribute('aria-hidden', 'true');
    slotCard.innerHTML = ''; slotCard.appendChild(copy);
    setTag(text, s.service);
    if (!reduce) { slotCard.classList.remove('is-new'); void slotCard.offsetWidth; slotCard.classList.add('is-new'); clearTimeout(clipT); clipT = setTimeout(function () { slotCard.classList.remove('is-new'); }, 800); }
    setErr('f-msg', '');
    var ok = $('#clip-ok');
    ok.textContent = 'Clipped to your request ✓';
    ok.classList.remove('is-on'); void ok.offsetWidth; ok.classList.add('is-on');
    $('#form-status').textContent = 'Service tag clipped to the job box.';
  });
  /* Round 19: the phone bottom bar steps aside while the on-screen keyboard is up, so it never sits over a field.
     Keyboard = the visual viewport has shrunk well below the window (iOS Safari and Chrome 108+ on Android both
     shrink it). Browsers without visualViewport fall back to "a text field has focus on a touch screen". */
  var ut = $('.utility');
  if (ut) {
    var typeField = 'input:not([type=checkbox]):not([type=radio]):not([type=range]):not([type=hidden]):not([type=submit]), textarea, select';
    var coarse = window.matchMedia('(pointer: coarse)');
    var kb = function () {
      var vv = window.visualViewport, a = document.activeElement;
      var shrunk = vv ? vv.height * vv.scale < window.innerHeight - 150 : false;
      ut.classList.toggle('is-kb', vv ? shrunk : !!(a && a.matches && a.matches(typeField) && coarse.matches));
    };
    document.addEventListener('focusin', kb);
    document.addEventListener('focusout', function () { setTimeout(kb, 60); });
    if (window.visualViewport) window.visualViewport.addEventListener('resize', kb);
  }
  removeBtn.addEventListener('click', function () {
    setTag('', '');
    var ok = $('#clip-ok'); ok.textContent = ''; ok.classList.remove('is-on');
    $('#form-status').textContent = 'Service tag removed.';
    msg.focus();
  });

  /* Job box: 1000-character limit (maxlength in the HTML) with a live counter. The counter is read with the field;
     a polite status message is only announced once 50 or fewer characters are left. */
  var msgCount = $('#msg-count'), MAX = +msg.getAttribute('maxlength') || 1000, lastWarn = false;
  function syncCount() {
    var n = msg.value.length, left = MAX - n;
    msgCount.textContent = n + ' / ' + MAX;
    var near = left <= 50;
    msgCount.classList.toggle('is-near', near);
    if (near && !lastWarn) $('#form-status').textContent = left + ' characters left in the job box.';
    lastWarn = near;
  }
  msg.addEventListener('input', syncCount);
  syncCount();

  /* =========================================================
     TOWNS: pick a town, see the real route from Menifee and parking notes. Miles are the same OSM-routed
     figures as round 2; the meter is miles relative to the farthest town (Temecula, 15.9).
     ========================================================= */
  var towns = {
    'Menifee': { mi: 0, drive: 'Starting point. Every distance on this map is measured by road from central Menifee.', route: 'Local streets. Newport Road is the main way across town.', dw: 'Driveway or the curb out front both work, and nothing runs from your house.', lot: 'Business park or office lot: check the property allows washing on site, and say which space.' },
    'Canyon Lake': { mi: 8.5, drive: 'About 8.5 miles, roughly 20 minutes with no traffic.', route: 'Newport Road west, then Canyon Lake Drive North into the community.', dw: "Canyon Lake is a gated community. Send a guest pass or gate instructions with your request, and check your association’s rules on washing in driveways.", lot: 'For anywhere other than your own driveway inside the gates, say exactly where the car will be.' },
    'Lake Elsinore': { mi: 10.3, drive: 'About 10.3 miles, roughly 18 minutes with no traffic.', route: 'Newport Road west to Railroad Canyon Road, then Lakeshore Drive into town.', dw: 'Driveway or curb both work. If the paint has water spots, stamp them on the service tag so it points to the right wash.', lot: 'Apartment or condo lot: many managers have rules about washing cars on site. Check first; Ridgeline asks when it confirms.' },
    'Wildomar': { mi: 11.7, drive: 'About 11.7 miles, roughly 22 minutes with no traffic.', route: 'Newport Road, Murrieta Road south, then Bundy Canyon Road west.', dw: 'Some driveways here are gravel or dirt. Say so in the form so the detailer can plan where to set up.', lot: 'Office or shop lot: say which building and space, and check washing is allowed.' },
    'Murrieta': { mi: 12.4, drive: 'About 12.4 miles, roughly 19 minutes with no traffic.', route: 'I-215 south from Newport Road, off at Los Alamos Road.', dw: "Driveway or curb both work. You don’t need to leave a hose or an outlet out.", lot: 'Office lot: say the building and space. Managed lots may want notice, so check with the property manager first.' },
    'Temecula': { mi: 15.9, drive: 'About 15.9 miles, roughly 22 minutes with no traffic.', route: 'I-215 south from Newport Road until it joins I-15, then off at Rancho California Road.', dw: 'Driveway or curb both work.', lot: "Street parking in Old Town isn’t a workable spot for a detail. A driveway or a private lot is." }
  };
  var tnTabs = $$('.town-tab'), tnDots = $$('.mt'), tnRoutes = $$('.map-routes path');
  var note = $('#town-note'), tnStatus = $('#town-status'), tnBar = $('[data-tn-bar]'), tnGo = $('[data-tn-go]');
  var tn = {}; $$('[data-tn]').forEach(function (el) { tn[el.getAttribute('data-tn')] = el; });
  function pickTown(name, user) {
    var d = towns[name];
    tnTabs.forEach(function (t) { var on = t.getAttribute('data-town') === name; t.classList.toggle('is-on', on); if (on) t.setAttribute('aria-current', 'true'); else t.removeAttribute('aria-current'); });
    tnDots.forEach(function (g) { g.classList.toggle('is-on', g.getAttribute('data-town') === name); });
    tnRoutes.forEach(function (p) {
      var on = p.getAttribute('data-route') === name;
      p.classList.toggle('is-on', on);
      p.classList.remove('draw');
      if (on) { p.setAttribute('pathLength', '1'); if (user && !reduce) { void p.getBoundingClientRect(); p.classList.add('draw'); } }
      else p.removeAttribute('pathLength');
    });
    var tnOk = note.querySelector('.tn-ok'); if (tnOk && user) { tnOk.textContent = ''; tnOk.classList.remove('is-on'); }
    tn.name.textContent = name; tn.drive.textContent = d.drive; tn.route.textContent = d.route; tn['drive-note'].textContent = d.dw; tn['lot-note'].textContent = d.lot;
    tn.miles.textContent = d.mi ? d.mi + ' mi' : 'Start'; tn.go.textContent = name;
    if (tn.stats) { var mins = /roughly (\d+) minutes/.exec(d.drive); tn.stats.textContent = d.mi ? (mins ? 'About ' + mins[1] + ' min' : '') + ' · ' + d.mi + ' mi from Menifee' : 'The starting point'; }
    tnBar.style.setProperty('--m', Math.max(d.mi / 15.9, .03).toFixed(3));
    tnGo.setAttribute('data-fill-town', name);
    if (user) {
      tnStatus.textContent = name + ' selected. ' + d.drive;
      if (!reduce) { note.classList.remove('flash'); void note.offsetWidth; note.classList.add('flash'); }
    }
  }
  tnTabs.forEach(function (t) { t.addEventListener('click', function (e) { e.preventDefault(); pickTown(t.getAttribute('data-town'), true); }); });
  tnDots.forEach(function (g) { g.addEventListener('click', function () { pickTown(g.getAttribute('data-town'), true); }); });
  pickTown('Temecula', false);
  /* "Request a detail in X" / "Put my town in the work order": fill the Town field and focus it */
  var townField = $('#f-town');
  $$('[data-fill-town]').forEach(function (a) {
    a.addEventListener('click', function (e) {
      e.preventDefault();
      var v = a.getAttribute('data-fill-town');
      if (!v) { goToForm(townField); return; }
      townField.value = v; setErr('f-town', '');
      var ok = a.parentNode.querySelector('.tn-ok');
      if (!ok) { ok = document.createElement('p'); ok.className = 'tn-ok'; ok.setAttribute('role', 'status'); a.insertAdjacentElement('afterend', ok); }
      ok.textContent = v + ' added to your request ✓';
      ok.classList.remove('is-on'); void ok.offsetWidth; ok.classList.add('is-on');
    });
  });

  /* Answers: open cards on wider screens; on phones they fold to their questions (the first stays open).
     Without JS every answer is open. */
  var ansMq = window.matchMedia('(max-width: 759px)'), answers = $$('details.ans');
  function setAnswers() { answers.forEach(function (d, k) { d.open = !ansMq.matches || k === 0; }); }
  answers.forEach(function (d) {
    d.querySelector('summary').addEventListener('click', function (e) { if (!ansMq.matches) e.preventDefault(); });
  });
  if (ansMq.addEventListener) ansMq.addEventListener('change', setAnswers); else if (ansMq.addListener) ansMq.addListener(setAnswers);
  setAnswers();

  /* =========================================================
     FORM: name, email and town required; phone optional; the job box is required unless a service tag is clipped. Errors sit under each field and clear as you type.
     ========================================================= */
  var submit = $('[data-enable]', form);
  submit.disabled = false;
  form.noValidate = true; /* JS shows its own messages; without JS the browser's required checks run instead */
  var status = $('#form-status'), done = $('#wo-done'), arrive = $('#before');
  var email = $('#f-email'), phone = $('#f-phone');
  var emailOk = function (v) { return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v); };
  var checks = {
    'f-name': function () { return nameField.value.trim() ? '' : 'Add your name so Ridgeline knows who to ask for!'; },
    /* trades rule (2026-12-12): a phone OR an email, at least one; texting is the trade's main channel */
    'f-email': function () { var v = email.value.trim(), ph = phone.value.replace(/\D/g, ''); if (!v) return ph.length >= 7 ? '' : 'Add a phone or an email so Ridgeline can reply. One is enough!'; return emailOk(v) ? '' : 'Check the email address, like name@example.com!'; },
    'f-town': function () { return townField.value.trim() ? '' : 'Add the town the car will be in. Outside the six is fine!'; },
    'f-msg': function () { return msg.value.trim() || tagField.value ? '' : 'Say what the car needs, or clip a service tag; one line is enough!'; }
  };
  var errFor = { 'f-name': 'e-name', 'f-email': 'e-email', 'f-town': 'e-town', 'f-msg': 'e-msg' };
  function setErr(key, text) {
    var e = document.getElementById(errFor[key]);
    e.textContent = text; e.hidden = !text;
    var el = document.getElementById(key);
    el.closest('.cell').classList.toggle('has-err', !!text);
    el.setAttribute('aria-invalid', text ? 'true' : 'false');
  }
  function run(key) { var t = checks[key](); setErr(key, t); return !t; }
  Object.keys(checks).forEach(function (key) {
    var el = document.getElementById(key);
    el.addEventListener('input', function () { if (!document.getElementById(errFor[key]).hidden) run(key); done.hidden = true; });
  });
  phone.addEventListener('input', function () { done.hidden = true; if (!document.getElementById('e-email').hidden) run('f-email'); });
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var first = null;
    ['f-name', 'f-email', 'f-town', 'f-msg'].forEach(function (k) { if (!run(k) && !first) first = document.getElementById(k); });
    if (first) { done.hidden = true; status.textContent = "A few things are missing. They’re marked on the work order."; first.focus(); return; }
    status.textContent = '';
    done.hidden = false; done.focus();
    arrive.classList.add('is-next');
    $('#arrive-title').textContent = 'Next: before the rig arrives';
  });

  /* ---------- Reveals: content is never hidden; it only pulls in ---------- */
  if (!reduce && 'IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        io.unobserve(en.target);
        en.target.classList.add('arrived');
      });
    }, { threshold: .16 });
    $$('.band-head, .bleed-card, .q, .step').forEach(function (el) { io.observe(el); });
  }

  /* Round 7: one purposeful motion per view, each different (squeegee wipe on the gallery, the rig driving the
     process road, the route drawing on the map, the stamp landing on the work order). [data-inview] gets .is-in once;
     the CSS only animates under prefers-reduced-motion: no-preference, so reduced motion shows the end state. */
  var inv = $$('[data-inview]');
  if (!reduce && 'IntersectionObserver' in window) {
    document.documentElement.classList.add('inview-ready');
    var io2 = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { if (en.isIntersecting) { io2.unobserve(en.target); en.target.classList.add('is-in'); } });
    }, { threshold: .35 });
    inv.forEach(function (el) { io2.observe(el); });
  } else inv.forEach(function (el) { el.classList.add('is-in'); });

  /* =========================================================
     ROUND 20
     ========================================================= */
  /* Phone menu: the door rolls down from the header and the links rise in order; closing is the same CSS
     transition running backwards (the .is-open class comes off), so it can be reversed mid-way. The page behind
     is inert and scroll-locked while it is open. Escape, a link, the logo or the button closes it. */
  var mBtn = $('.menu-btn'), pm = $('#pmenu');
  if (mBtn && pm) {
    mBtn.hidden = false;
    var mLabel = $('.mb-t', mBtn), mT = 0, wideMq = window.matchMedia('(min-width: 900px)');
    var behind = $$('.skip, .notice, main, .footer, .utility');
    var menuOpen = function () { return mBtn.getAttribute('aria-expanded') === 'true'; };
    var setBehind = function (on) { behind.forEach(function (el) { if (on) el.setAttribute('inert', ''); else el.removeAttribute('inert'); }); };
    var openMenu = function () {
      clearTimeout(mT);
      pm.style.setProperty('--pm-top', Math.max(0, Math.round(header.getBoundingClientRect().bottom)) + 'px');
      pm.hidden = false; void pm.offsetWidth;
      pm.classList.add('is-open'); header.classList.add('is-menu');
      document.documentElement.classList.add('menu-open');
      mBtn.setAttribute('aria-expanded', 'true'); mLabel.textContent = 'Close';
      setBehind(true);
    };
    var closeMenu = function (refocus, instant) {
      if (!menuOpen()) return;
      mBtn.setAttribute('aria-expanded', 'false'); mLabel.textContent = 'Menu';
      pm.classList.remove('is-open');
      document.documentElement.classList.remove('menu-open');
      setBehind(false);
      if (refocus) mBtn.focus();
      var end = function () { pm.hidden = true; header.classList.remove('is-menu'); };
      clearTimeout(mT);
      if (instant || reduce) end(); else mT = setTimeout(end, 560);
    };
    mBtn.addEventListener('click', function () { if (menuOpen()) closeMenu(false); else openMenu(); });
    pm.addEventListener('click', function (e) { if (e.target.closest('a')) closeMenu(false); });
    $('.brand', header).addEventListener('click', function () { closeMenu(false); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && menuOpen()) closeMenu(true); });
    var onWide = function () { if (wideMq.matches) closeMenu(false, true); };
    if (wideMq.addEventListener) wideMq.addEventListener('change', onWide); else if (wideMq.addListener) wideMq.addListener(onWide);
  }

  /* Town check: as a town goes into the work order, the form answers straight away. One of the six gets an
     "On route" stamp and the same road miles as the map; anything else gets "Ask first" and is still accepted.
     The six tick boxes fill the field (ticking one again clears it). The typed text is never put into the page. */
  var tPicks = $('#town-picks'), tCheck = $('#town-check');
  if (tPicks && tCheck) {
    tPicks.hidden = false;
    var pickBtns = $$('button', tPicks), tKey = '', tT = 0;
    var matchTown = function (v) {
      v = ' ' + v.toLowerCase().replace(/[^a-z]+/g, ' ').trim() + ' ';
      var hit = '';
      Object.keys(towns).forEach(function (n) { if (v.indexOf(' ' + n.toLowerCase() + ' ') >= 0) hit = n; });
      return hit;
    };
    var el = function (tag, cls, text) { var n = document.createElement(tag); if (cls) n.className = cls; if (text) n.textContent = text; return n; };
    var checkTown = function () {
      clearTimeout(tT);
      var v = townField.value.trim(), name = matchTown(v), key = name || (v.length >= 3 ? '?' : '');
      pickBtns.forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-pick-town') === name ? 'true' : 'false'); });
      if (key === tKey) return;
      tKey = key;
      tCheck.textContent = '';
      if (!key) return;
      var t = el('span', 'tc-t');
      if (name) {
        var d = towns[name], mins = /roughly (\d+) minutes/.exec(d.drive);
        tCheck.appendChild(el('span', 'ink-stamp tc-stamp', 'On route'));
        t.appendChild(el('b', '', name));
        t.appendChild(document.createTextNode(d.mi ? ' is one of the six: about ' + d.mi + ' miles from Menifee' + (mins ? ', roughly ' + mins[1] + ' minutes with no traffic.' : '.') : ' is where the rig starts, so there is no drive to add.'));
      } else {
        tCheck.appendChild(el('span', 'ink-stamp tc-stamp is-ask', 'Ask first'));
        t.appendChild(document.createTextNode('Not one of the six. Send it anyway; Ridgeline replies to say if it can make the drive.'));
      }
      tCheck.appendChild(t);
      tCheck.classList.remove('is-new'); void tCheck.offsetWidth; tCheck.classList.add('is-new');
    };
    townField.addEventListener('input', function () { clearTimeout(tT); tT = setTimeout(checkTown, 350); });
    townField.addEventListener('change', checkTown);
    pickBtns.forEach(function (b) {
      b.addEventListener('click', function () {
        var on = b.getAttribute('aria-pressed') === 'true';
        townField.value = on ? '' : b.getAttribute('data-pick-town');
        if (!on) setErr('f-town', '');
        done.hidden = true;
        checkTown();
      });
    });
    $$('[data-fill-town]').forEach(function (a) { a.addEventListener('click', function () { setTimeout(checkTown, 0); }); });
    checkTown();
  }

  /* Photo picker: the native file input stays in the form (name="photos") but is visually replaced by a
     "Clip on photos" tile and a row of prints, each with its own remove button. Up to four images. The input's
     own file list is kept in step, so a live form would send exactly what is shown. This is a mockup: nothing
     is uploaded, and the status line says so. */
  var ppIn = $('#f-photos'), ppList = $('#pp-list'), ppStatus = $('#pp-status');
  if (ppIn && ppList && ppStatus) {
    var PP_MAX = 4, ppFiles = [];
    var canDT = (function () { try { return !!new DataTransfer(); } catch (err) { return false; } })();
    var isImg = function (f) { return /^image\//.test(f.type) || /\.(heic|heif|jpe?g|png|webp|gif|avif)$/i.test(f.name); };
    var ppSync = function (extra) {
      if (canDT) { var dt = new DataTransfer(); ppFiles.forEach(function (o) { dt.items.add(o.file); }); ppIn.files = dt.files; }
      var n = ppFiles.length;
      ppStatus.textContent = (n ? n + (n === 1 ? ' photo' : ' photos') + ' clipped on. This is a mockup, so nothing is uploaded.' : '') + (extra ? ' ' + extra : '');
    };
    var ppRemove = function (o) {
      var i = ppFiles.indexOf(o); if (i < 0) return;
      ppFiles.splice(i, 1);
      var next = ppFiles[i] || ppFiles[i - 1];
      if (next) next.btn.focus(); else ppIn.focus();
      o.li.classList.add('is-out');
      setTimeout(function () { if (o.li.parentNode) o.li.parentNode.removeChild(o.li); URL.revokeObjectURL(o.url); }, reduce ? 0 : 240);
      ppSync(o.file.name + ' removed.');
    };
    ppIn.addEventListener('change', function () {
      var picked = Array.prototype.slice.call(ppIn.files || []), notImg = 0, over = 0;
      picked.forEach(function (f) {
        if (!isImg(f)) { notImg++; return; }
        if (ppFiles.some(function (o) { return o.file.name === f.name && o.file.size === f.size && o.file.lastModified === f.lastModified; })) return;
        if (ppFiles.length >= PP_MAX) { over++; return; }
        var o = { file: f, url: URL.createObjectURL(f), li: document.createElement('li'), btn: document.createElement('button') };
        var img = document.createElement('img');
        img.alt = 'Photo: ' + f.name; img.width = 80; img.height = 80; img.decoding = 'async';
        img.addEventListener('error', function () { o.li.classList.add('no-prev'); img.remove(); var s = document.createElement('span'); s.className = 'pp-name'; s.textContent = f.name; o.li.insertBefore(s, o.btn); });
        img.src = o.url;
        o.btn.type = 'button'; o.btn.className = 'pp-x'; o.btn.setAttribute('aria-label', 'Remove ' + f.name);
        o.btn.addEventListener('click', function () { ppRemove(o); });
        o.li.className = 'is-in'; o.li.appendChild(img); o.li.appendChild(o.btn);
        ppList.appendChild(o.li); ppFiles.push(o);
      });
      ppSync((over ? 'Four is the limit, so ' + over + (over === 1 ? ' was' : ' were') + ' left off.' : '') + (notImg ? ' Only image files can be clipped on.' : ''));
      done.hidden = true;
    });
  }

  if (rmq.addEventListener) rmq.addEventListener('change', function () { reduce = rmq.matches; });
})();

/* =========================================================
   COMPARE: uncoated vs coated. The pointer drives the split directly: pointer events only record the latest x,
   and one requestAnimationFrame writes it as exact pixels (no rounding to whole percents, no CSS transition on the
   clip or the handle). Drag anywhere on the photo; mouse users can also just glide across it.
   The range input below is the keyboard and screen-reader control, with 1000 steps.
   ========================================================= */
(function () {
  var cmp = document.getElementById('cmp'), r = document.getElementById('bleed-x');
  if (!cmp || !r) return;
  var w = 0, left = 0, frac = .5, want = null, raf = 0, dragging = false;
  var measure = function () { var b = cmp.getBoundingClientRect(); w = b.width; left = b.left; };
  var apply = function () {
    raf = 0;
    if (want !== null) { frac = want; want = null; }
    var px = frac * w;
    cmp.style.setProperty('--x', px.toFixed(2) + 'px');
    cmp.style.setProperty('--hx', px.toFixed(2) + 'px');
    var v = Math.round(frac * 1000);
    if (+r.value !== v) r.value = v;
    r.setAttribute('aria-valuetext', frac < .2 ? 'Mostly uncoated, water spotted' : frac > .8 ? 'Mostly coated, water beading' : 'Half and half');
  };
  var schedule = function () { if (!raf) raf = requestAnimationFrame(apply); };
  var fromX = function (x) { measure(); want = Math.max(0, Math.min(1, (x - left) / w)); schedule(); };
  cmp.addEventListener('pointerdown', function (e) {
    dragging = true; cmp.classList.add('is-dragging');
    try { cmp.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
    fromX(e.clientX);
  });
  cmp.addEventListener('pointermove', function (e) {
    if (dragging || (e.pointerType === 'mouse' && matchMedia('(hover: hover)').matches)) fromX(e.clientX);
  });
  var end = function () { dragging = false; cmp.classList.remove('is-dragging'); };
  cmp.addEventListener('pointerup', end);
  cmp.addEventListener('pointercancel', end);
  r.addEventListener('input', function () { measure(); want = r.value / 1000; schedule(); });
  window.addEventListener('resize', function () { measure(); schedule(); });
  measure(); apply();
  window.__cmpState = function () { return { frac: frac, x: cmp.style.getPropertyValue('--x') }; };
})();

/* =========================================================
   Round 9: the heading swash spans the heading's own text. Each .sec-h gets --sw = the width of its widest
   rendered line (from the text's client rects, so a wrapped heading measures its longest line, and the gallery
   heading skips its "Gallery" kicker). Re-measured once the fonts load and whenever the heading's box resizes.
   ========================================================= */
(function () {
  var hs = [].slice.call(document.querySelectorAll('.sec-h'));
  if (!hs.length || !document.createRange) return;
  function measure(h) {
    var r = document.createRange();
    r.selectNodeContents(h);
    var k = h.querySelector('.kit-k');
    if (k) r.setStartAfter(k);
    var rects = [].slice.call(r.getClientRects()), box = h.getBoundingClientRect(), lines = {};
    rects.forEach(function (c) {
      if (!c.width) return;
      var y = Math.round(c.bottom);
      var l = lines[y] || (lines[y] = { a: Infinity, b: -Infinity });
      l.a = Math.min(l.a, c.left); l.b = Math.max(l.b, c.right);
    });
    var w = 0;
    Object.keys(lines).forEach(function (y) { w = Math.max(w, lines[y].b - box.left); });
    if (w > 0) h.style.setProperty('--sw', Math.round(w) + 'px');
    clearDescenders(h, rects, box);
  }
  /* Round 16: the swash must sit fully under the text, descenders included. The text's rects are the font's
     content box (its full descent); the real glyph descent for g, j, p, q, y comes from canvas measureText. The
     lowest glyph bottom on any line + a small gap + the stroke height becomes the heading's bottom padding, and the
     stroke (bottom: 0) then always starts below it. */
  var cv = document.createElement('canvas').getContext('2d');
  function clearDescenders(h, rects, box) {
    var cs = getComputedStyle(h), fs = parseFloat(cs.fontSize);
    cv.font = cs.fontStyle + ' ' + cs.fontWeight + ' ' + cs.fontSize + ' ' + cs.fontFamily;
    var m = cv.measureText('gjpqy,'), fDesc = m.fontBoundingBoxDescent, gDesc = m.actualBoundingBoxDescent;
    var lift = (fDesc && gDesc != null) ? Math.max(0, fDesc - gDesc) : 0;
    var bottom = -Infinity;
    rects.forEach(function (c) { if (c.width) bottom = Math.max(bottom, c.bottom - lift); });
    if (!isFinite(bottom)) return;
    var stroke = parseFloat(getComputedStyle(h, '::after').height) || 18;
    var padNow = parseFloat(cs.paddingBottom) || 0, contentBottom = box.bottom - padNow;
    var pad = Math.ceil(Math.max(0, bottom - contentBottom) + fs * .08 + stroke);
    if (Math.abs(pad - padNow) > 0.5) h.style.paddingBottom = pad + 'px';
  }
  function all() { hs.forEach(measure); }
  all();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(all);
  if ('ResizeObserver' in window) { var ro = new ResizeObserver(function (es) { es.forEach(function (e) { measure(e.target); }); }); hs.forEach(function (h) { ro.observe(h); }); }
  else window.addEventListener('resize', all);
})();

/* =========================================================
   Round 11: shorter page, phone pass.
   - FAQ: six answers show; "More questions" reveals the other six (with JS off all twelve show).
   - Comparison: three tap targets (Uncoated / Half and half / Coated) glide the real range input, so the photo,
     the handle and the screen-reader value all follow the one control.
   - Before the rig arrives: on phones the six checks fold behind one button; the success note's link opens them.
   ========================================================= */
(function () {
  var faq = document.querySelector('.faq'), more = document.querySelector('.faq-more');
  if (faq && more) {
    more.hidden = false;
    var busy = false;
    more.addEventListener('click', function () {
      if (busy) return;
      var open = !faq.classList.contains('is-all');
      var setUi = function () {
        more.setAttribute('aria-expanded', String(open));
        more.firstChild.nodeValue = open ? 'Fewer questions ' : 'More questions ';
        more.querySelector('span').hidden = open;
      };
      if (open) {
        var first = [].filter.call(faq.querySelectorAll('.ans'), function (a) { return a.offsetParent === null; })[0];
        faq.classList.add('is-all'); setUi();
        if (first) first.querySelector('summary').focus({ preventScroll: true });
        return;
      }
      /* Round 17: collapse in one smooth movement. First one eased glide (700 ms) up to the FAQ heading, just under
         the header; only then are the extra answers removed. By then they sit below the heading's screen position,
         so the scroll never jumps. If the reader interrupts the glide, it collapses where they are and keeps the
         heading's screen position (the round 16 method). */
      var fh = document.getElementById('faq-title');
      var collapse = function () {
        var before = fh.getBoundingClientRect().top;
        faq.classList.remove('is-all'); setUi();
        var diff = fh.getBoundingClientRect().top - before;
        if (Math.abs(diff) > .5) window.scrollTo(0, window.scrollY + diff);
        more.focus({ preventScroll: true });
        busy = false;
      };
      if (!window.RG) { collapse(); return; }
      busy = true;
      window.RG.glideTo(window.RG.yFor(fh), collapse, 700, collapse);
    });
  }

  var r = document.getElementById('bleed-x');
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  [].forEach.call(document.querySelectorAll('.cmp-taps button'), function (b) {
    b.addEventListener('click', function () {
      if (!r) return;
      var to = +b.dataset.cmp, from = +r.value, t0 = null, dur = reduce.matches ? 0 : 420;
      var set = function (v) { r.value = Math.round(v); r.dispatchEvent(new Event('input', { bubbles: true })); };
      if (!dur) { set(to); return; }
      requestAnimationFrame(function step(ts) {
        if (t0 === null) t0 = ts;
        var k = Math.min(1, (ts - t0) / dur), e = 1 - Math.pow(1 - k, 3);
        set(from + (to - from) * e);
        if (k < 1) requestAnimationFrame(step);
      });
    });
  });

  var arrive = document.getElementById('before'), tg = document.querySelector('.arrive-toggle');
  if (arrive && tg) {
    tg.hidden = false;
    var openArrive = function (open) {
      arrive.classList.toggle('is-open', open);
      tg.setAttribute('aria-expanded', String(open));
      tg.textContent = open ? 'Hide the six checks' : 'Show the six checks';
    };
    tg.addEventListener('click', function () { openArrive(!arrive.classList.contains('is-open')); });
    [].forEach.call(document.querySelectorAll('a[href="#before"]'), function (a) { a.addEventListener('click', function () { openArrive(true); }); });
  }
})();

/* Round 11: on phones the service tabs are a swipe row; keep the active tab in view as the slideshow moves
   (scrolls the row only, never the page). */
(function () {
  var row = document.querySelector('.sr-tabs');
  if (!row || !('MutationObserver' in window)) return;
  var mq = window.matchMedia('(max-width: 699px)');
  new MutationObserver(function () {
    if (!mq.matches || row.scrollWidth <= row.clientWidth || Date.now() - (row._touched || 0) < 6000) return;
    var on = row.querySelector('.sr-tab.is-on');
    if (!on) return;
    var li = on.closest('li') || on, pad = parseFloat(getComputedStyle(row).paddingLeft) || 0;
    row.scrollTo({ left: row.scrollLeft + li.getBoundingClientRect().left - row.getBoundingClientRect().left - pad, behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  }).observe(row, { subtree: true, attributes: true, attributeFilter: ['class'] });
})();

/* =========================================================
   Round 12 (phone only, under 700px): swipe rows that also work with a mouse.
   - drag(row): mouse/pen drag-to-scroll with momentum (touch keeps the browser's own scrolling and momentum);
     a drag never fires the click underneath it.
   - the gallery glide (round 15: marquee(), a transform-based loop below) replaced the round 12 scrollLeft glide.
   ========================================================= */
(function () {
  var phone = window.matchMedia('(max-width: 699px)');
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)');

  function drag(row) {
    var down = false, moved = false, x0 = 0, s0 = 0, lastX = 0, lastT = 0, v = 0, raf = 0;
    row.addEventListener('dragstart', function (e) { if (phone.matches) e.preventDefault(); });
    row.addEventListener('pointerdown', function (e) {
      if (!phone.matches || e.pointerType === 'touch' || e.button !== 0) return;
      cancelAnimationFrame(raf);
      down = true; moved = false; x0 = lastX = e.clientX; s0 = row.scrollLeft; lastT = e.timeStamp; v = 0;
      row._touched = Date.now();
    });
    window.addEventListener('pointermove', function (e) {
      if (!down) return;
      var dx = e.clientX - x0;
      if (!moved && Math.abs(dx) > 5) { moved = true; row.classList.add('is-dragging'); }
      if (!moved) return;
      e.preventDefault();
      row.scrollLeft = s0 - dx;
      if (row._sync) row._sync();
      var dt = Math.max(1, e.timeStamp - lastT);
      v = Math.max(-2.5, Math.min(2.5, 0.8 * ((lastX - e.clientX) / dt) + 0.2 * v));
      lastX = e.clientX; lastT = e.timeStamp;
      row._touched = Date.now();
    }, { passive: false });
    function up() {
      if (!down) return;
      down = false;
      if (!moved) return;
      var t = performance.now();
      (function coast(now) {
        var dt = Math.min(32, now - t); t = now;
        v *= Math.pow(0.94, dt / 16);
        if (Math.abs(v) < 0.02 || reduce.matches) { row.classList.remove('is-dragging'); return; }
        row.scrollLeft += v * dt;
        if (row._sync) row._sync();
        row._touched = Date.now();
        raf = requestAnimationFrame(coast);
      })(t);
    }
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
    row.addEventListener('click', function (e) { if (moved) { e.preventDefault(); e.stopPropagation(); moved = false; } }, true);
  }

  /* Round 15: the gallery glide is a transform, not scrollLeft. One rAF loop moves the rail with a time-based,
     sub-pixel translate3d on its own GPU layer, so it never steps a pixel at a time. The tiles are cloned once for a
     seamless loop. Drag by finger or mouse (with momentum); vertical touch moves stay with the page (pan-y).
     Glides through the set once and then rests (there is no pause control). Until then it waits on hover, keyboard
     focus and for 2.5 s after a touch or drag; arrow keys nudge it; only runs on screen;
     static under reduced motion. Desktop (700px and up) keeps the normal grid: no transform, clones hidden. */
  function marquee(row, speed) {
    var items = [].slice.call(row.children);
    if (!items.length) return;
    items.forEach(function (li) {
      var c = li.cloneNode(true);
      c.classList.add('is-clone');
      c.setAttribute('aria-hidden', 'true');
      c.setAttribute('inert', '');
      [].forEach.call(c.querySelectorAll('[data-rv]'), function (r) { r.removeAttribute('data-rv'); });
      [].forEach.call(c.querySelectorAll('[id]'), function (n) { n.removeAttribute('id'); });
      row.appendChild(c);
    });
    var first = items[0], firstClone = row.children[items.length];
    var x = 0, w = 0, v = 0, last = 0, onScreen = false, hover = false, focus = false, touched = 0, glided = 0;
    var drag = null, moved = false;
    function measure() { w = firstClone.offsetLeft - first.offsetLeft; }
    function apply() {
      if (!phone.matches) { row.style.transform = ''; return; }
      if (w > 0) x = ((x % w) + w) % w;
      row.style.transform = 'translate3d(' + (-x).toFixed(3) + 'px,0,0)';
    }
    row._x = function () { return x; };
    measure();
    window.addEventListener('resize', function () { measure(); apply(); });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(measure);
    row.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') hover = true; });
    row.addEventListener('pointerleave', function () { hover = false; });
    row.addEventListener('focusin', function () { focus = true; });
    row.addEventListener('focusout', function () { focus = false; });
    row.addEventListener('dragstart', function (e) { if (phone.matches) e.preventDefault(); });
    row.addEventListener('keydown', function (e) {
      if (!phone.matches) return;
      if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); v = (e.key === 'ArrowRight' ? 1 : -1) * 1.4; touched = performance.now(); }
    });
    row.addEventListener('pointerdown', function (e) {
      if (!phone.matches || (e.pointerType === 'mouse' && e.button !== 0)) return;
      drag = { id: e.pointerId, x0: e.clientX, y0: e.clientY, s0: x, lx: e.clientX, lt: e.timeStamp, on: false, mouse: e.pointerType !== 'touch' };
      v = 0; moved = false; touched = performance.now();
    });
    window.addEventListener('pointermove', function (e) {
      if (!drag || e.pointerId !== drag.id) return;
      var dx = e.clientX - drag.x0, dy = e.clientY - drag.y0;
      if (!drag.on) {
        if (Math.abs(dx) < 6 || Math.abs(dx) < Math.abs(dy)) return;
        drag.on = true; moved = true; row.classList.add('is-dragging');
      }
      if (drag.mouse) e.preventDefault();
      x = drag.s0 - dx;
      var dt = Math.max(1, e.timeStamp - drag.lt);
      v = Math.max(-2.5, Math.min(2.5, 0.8 * ((drag.lx - e.clientX) / dt) + 0.2 * v));
      drag.lx = e.clientX; drag.lt = e.timeStamp; touched = performance.now();
      apply();
    }, { passive: false });
    function end(e) {
      if (!drag || (e && e.pointerId !== drag.id)) return;
      if (!drag.on) v = 0;
      drag = null; row.classList.remove('is-dragging'); touched = performance.now();
    }
    window.addEventListener('pointerup', end);
    window.addEventListener('pointercancel', end);
    row.addEventListener('click', function (e) { if (moved) { e.preventDefault(); e.stopPropagation(); moved = false; } }, true);
    if ('IntersectionObserver' in window) new IntersectionObserver(function (es) { onScreen = es[0].isIntersecting; if (onScreen) row.classList.add('is-in'); /* the wide rail never reaches the page's 16% reveal threshold */ }, { threshold: 0 }).observe(row);
    else onScreen = true;
    (function tick(now) {
      var dt = last ? Math.min(50, now - last) : 0; last = now;
      if (phone.matches && !drag) {
        if (Math.abs(v) > 0.01) {
          x += v * dt; v *= Math.pow(0.94, dt / 16); if (Math.abs(v) <= 0.01) v = 0;
          apply();
        } else if (!reduce.matches && onScreen && !hover && !focus && !document.hidden && now - touched > 2500 && glided < w) {
          x += speed * dt / 1000; glided += speed * dt / 1000; /* glides through the photos once, then rests; still draggable */
          apply();
        }
      } else if (!phone.matches && row.style.transform) apply();
      requestAnimationFrame(tick);
    })(performance.now());
  }

  var sr = document.querySelector('.sr-tabs');
  if (sr) drag(sr);
  var kit = document.querySelector('.kit-rail');
  if (kit) marquee(kit, 30);
})();

/* =========================================================
   Round 14 (phones, under 700px): swipe the services slide itself. A horizontal swipe or mouse drag on the
   photo or the service panel moves to the next / previous service by clicking the matching tab, so the tabs,
   the timer and the panel all stay in sync. Vertical moves are left to the page (touch-action: pan-y in CSS),
   so it never traps scrolling.
   ========================================================= */
(function () {
  var room = document.getElementById('showroom');
  if (!room) return;
  var phone = window.matchMedia('(max-width: 699px)');
  var tabs = [].slice.call(room.querySelectorAll('.sr-tab'));
  var parts = [room.querySelector('.sr-frame'), room.querySelector('.sr-panels')].filter(Boolean);
  if (tabs.length < 2 || !parts.length) return;
  var st = null, swallow = false;
  function curIdx() { for (var i = 0; i < tabs.length; i++) if (tabs[i].classList.contains('is-on')) return i; return 0; }
  function setX(x, anim) { parts.forEach(function (p) { p.style.transition = anim ? 'transform .25s ease-out' : 'none'; p.style.transform = x ? 'translateX(' + x + 'px)' : ''; }); }
  parts.forEach(function (el) {
    el.addEventListener('pointerdown', function (e) {
      if (!phone.matches || (e.pointerType === 'mouse' && e.button !== 0)) return;
      st = { x: e.clientX, y: e.clientY, id: e.pointerId, on: false, dead: false, mouse: e.pointerType !== 'touch' };
    });
    el.addEventListener('dragstart', function (e) { if (phone.matches) e.preventDefault(); });
    el.addEventListener('click', function (e) { if (swallow) { e.preventDefault(); e.stopPropagation(); swallow = false; } }, true);
  });
  window.addEventListener('pointermove', function (e) {
    if (!st || e.pointerId !== st.id || st.dead) return;
    var dx = e.clientX - st.x, dy = e.clientY - st.y;
    if (!st.on) {
      if (Math.abs(dy) > 10 && Math.abs(dy) > Math.abs(dx)) { st.dead = true; return; }
      if (Math.abs(dx) > 12 && Math.abs(dx) > Math.abs(dy) * 1.2) { st.on = true; room.classList.add('is-swiping'); }
      else return;
    }
    if (st.mouse) e.preventDefault();
    setX(dx * 0.35, false);
  }, { passive: false });
  function end(e) {
    if (!st || (e && e.pointerId !== st.id)) return;
    var s = st; st = null;
    room.classList.remove('is-swiping');
    if (!s.on) return;
    swallow = true; setTimeout(function () { swallow = false; }, 400);
    var dx = (e ? e.clientX : s.x) - s.x;
    setX(0, true);
    if (Math.abs(dx) > 48) {
      var n = (curIdx() + (dx < 0 ? 1 : -1) + tabs.length) % tabs.length;
      tabs[n].click();
    }
  }
  window.addEventListener('pointerup', end);
  window.addEventListener('pointercancel', function (e) { if (st && e.pointerId === st.id) { st = null; room.classList.remove('is-swiping'); setX(0, true); } });
})();

/* =========================================================
   Round 15: one eased scroll for the whole page.
   glideTo(y): rAF, easeInOutCubic, 700-1000 ms by distance; instant under reduced motion. A wheel, touch or key
   press from the reader cancels it. Every in-page link (#...) uses it with the sticky-header offset, then moves
   focus to the target without a second jump. The logo glides to the top and focuses the header.
   ========================================================= */
(function () {
  var reduceQ = window.matchMedia('(prefers-reduced-motion: reduce)');
  var raf = 0, onCancel = null;
  function cancel() { if (raf) { cancelAnimationFrame(raf); raf = 0; var f = onCancel; onCancel = null; if (f) f(); } }
  ['wheel', 'touchstart', 'keydown'].forEach(function (t) { window.addEventListener(t, cancel, { passive: true }); });
  function headerOffset() {
    var h = document.querySelector('.site-header');
    return (h ? h.getBoundingClientRect().height : 0) + 12;
  }
  /* glideTo(y, done, dur, cancelled): dur overrides the distance-based time; cancelled runs if the reader interrupts */
  function glideTo(y, done, durOverride, cancelled) {
    cancel();
    var max = document.documentElement.scrollHeight - window.innerHeight;
    y = Math.max(0, Math.min(max, Math.round(y)));
    var from = window.scrollY, dist = y - from;
    if (reduceQ.matches || Math.abs(dist) < 2) { window.scrollTo(0, y); if (done) done(); return; }
    var dur = durOverride || Math.max(700, Math.min(1000, 600 + Math.abs(dist) * 0.08)), t0 = null;
    onCancel = cancelled || null;
    raf = requestAnimationFrame(function step(t) {
      if (t0 === null) t0 = t;
      var k = Math.min(1, (t - t0) / dur);
      var e = k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
      window.scrollTo(0, from + dist * e);
      if (k < 1) raf = requestAnimationFrame(step); else { raf = 0; onCancel = null; if (done) done(); }
    });
  }
  function yFor(el, mode) {
    var r = el.getBoundingClientRect(), top = r.top + window.scrollY;
    if (mode === 'center') return top - Math.max(headerOffset(), (window.innerHeight - r.height) / 2);
    return top - headerOffset();
  }
  function focusQuiet(el) {
    if (!el) return;
    if (!el.matches('a[href], button, input, select, textarea, [tabindex]')) el.setAttribute('tabindex', '-1');
    el.focus({ preventScroll: true });
  }
  window.RG = { glideTo: glideTo, yFor: yFor, focusQuiet: focusQuiet, headerOffset: headerOffset };

  document.addEventListener('click', function (e) {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    var a = e.target.closest && e.target.closest('a[href^="#"]');
    if (!a) return;
    var id = a.getAttribute('href').slice(1);
    if (!id) return;
    if (id === 'top') {
      e.preventDefault();
      glideTo(0, function () { focusQuiet(document.getElementById('top')); });
      history.replaceState(null, '', location.pathname + location.search);
      return;
    }
    var t = document.getElementById(id);
    if (!t) return;
    e.preventDefault();
    glideTo(yFor(t), function () { focusQuiet(t); });
    history.replaceState(null, '', '#' + id);
  });
})();

/* Upgrade 2026-12-12: sample reviews glide as one seamless loop (Derick, 2026-12-12). It pauses on hover, focus
   and touch, and one small Pause button stops it for good (WCAG 2.2.2; trades rule). No arrows, no pager.
   Under reduced motion, or with JS off, the row stays a plain swipe/scroll row. */
(function () {
  var row = document.querySelector('.rv-grid'); if (!row) return;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  if (reduce.matches) return;
  var cards = [].slice.call(row.children);
  cards.forEach(function (li) {
    var c = li.cloneNode(true); c.setAttribute('aria-hidden', 'true'); c.setAttribute('inert', ''); c.classList.add('rv-clone');
    row.appendChild(c);
  });
  var vp = document.createElement('div'); vp.className = 'rv-viewport';
  row.parentNode.insertBefore(vp, row); vp.appendChild(row);
  row.classList.add('is-glide'); row.removeAttribute('tabindex');
  row.setAttribute('aria-label', 'Sample reviews');
  var btn = document.createElement('button');
  btn.type = 'button'; btn.className = 'rv-pause'; btn.setAttribute('aria-pressed', 'false');
  btn.innerHTML = '<svg viewBox="0 0 16 16" aria-hidden="true"><path class="i-pause" d="M5 3.5v9M11 3.5v9"/><path class="i-play" d="M5 3.2v9.6L13 8z"/></svg><span class="rv-pause-t">Pause reviews</span>';
  var head = document.querySelector('.rv-head');
  if (head) head.appendChild(btn); else vp.parentNode.insertBefore(btn, vp.nextSibling);
  var label = btn.querySelector('.rv-pause-t');
  var setLabel = function () {
    var es = document.documentElement.lang === 'es', off = btn.getAttribute('aria-pressed') === 'true';
    label.textContent = off ? (es ? 'Mover reseñas' : 'Play reviews') : (es ? 'Pausar reseñas' : 'Pause reviews');
  };
  btn.addEventListener('click', function () {
    var off = btn.getAttribute('aria-pressed') !== 'true';
    btn.setAttribute('aria-pressed', String(off)); row.classList.toggle('is-stopped', off); setLabel();
  });
  if (window.CWI18N) window.CWI18N.on(setLabel);
  /* touch holds it still; it carries on a moment after the finger lifts */
  var t = 0;
  vp.addEventListener('touchstart', function () { clearTimeout(t); row.classList.add('is-held'); }, { passive: true });
  vp.addEventListener('touchend', function () { clearTimeout(t); t = setTimeout(function () { row.classList.remove('is-held'); }, 2400); }, { passive: true });
  /* speed: about 38 px a second, whatever the card count or language */
  var speed = function () { var w = row.scrollWidth / 2; row.style.setProperty('--rv-dur', Math.max(30, Math.round(w / 38)) + 's'); };
  speed(); window.addEventListener('resize', speed);
  reduce.addEventListener && reduce.addEventListener('change', function (e) { if (e.matches) { row.classList.add('is-stopped'); } });
})();
