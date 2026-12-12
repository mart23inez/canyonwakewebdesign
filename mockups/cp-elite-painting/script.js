// CP Elite Painting concept: menu, reveals, before/during/after slider, drag rows, FAQ, estimate form.
(function () {
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return [].slice.call((r || document).querySelectorAll(s)); };
  // EN/ES: lang.js swaps static text; strings built here go through T() and are redrawn on the 'cwlang' event
  var T = function (s) { return window.CW ? CW.t(s) : s; };

  /* ---- phone menu: opens with a clip wipe, closes with the same motion reversed ---- */
  var btn = $('.menu-btn'), drawer = $('#drawer'), closeT = 0;
  function setMenu(open, focusBack) {
    clearTimeout(closeT);
    btn.setAttribute('aria-expanded', open ? 'true' : 'false');
    if (open) {
      drawer.hidden = false;
      requestAnimationFrame(function () { requestAnimationFrame(function () { drawer.classList.add('open'); }); });
    } else {
      drawer.classList.remove('open');
      closeT = setTimeout(function () { drawer.hidden = true; }, reduce ? 0 : 480);
      if (focusBack) btn.focus();
    }
  }
  if (btn && drawer) {
    btn.addEventListener('click', function () { setMenu(btn.getAttribute('aria-expanded') !== 'true'); });
    drawer.addEventListener('click', function (e) { if (e.target.closest('a')) setMenu(false); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && btn.getAttribute('aria-expanded') === 'true') setMenu(false, true); });
    document.addEventListener('click', function (e) { if (btn.getAttribute('aria-expanded') === 'true' && !e.target.closest('.site-head')) setMenu(false); });
    window.matchMedia('(min-width: 1080px)').addEventListener('change', function (m) { if (m.matches) { setMenu(false); } });
  }

  /* ---- logo: on the home page, glide back to the very top (the sticky header is #top, so the hash alone would not move) ---- */
  var brand = $('.brand');
  if (brand && $('.hero')) brand.addEventListener('click', function (e) {
    e.preventDefault(); if (btn && btn.getAttribute('aria-expanded') === 'true') setMenu(false);
    window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' });
    if (history.replaceState) history.replaceState(null, '', location.pathname + '#top');
  });

  /* ---- reveals ---- */
  var revs = $$('.reveal, .map');
  if ('IntersectionObserver' in window && !reduce) {
    var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }); }, { rootMargin: '0px 0px -8% 0px', threshold: .12 });
    revs.forEach(function (el) { io.observe(el); });
  } else revs.forEach(function (el) { el.classList.add('in'); });

  /* ---- before -> prep -> after step viewer ----
     t runs 0..2. 0 = before, 1 = prep, 2 = after; in between, the next photo crossfades in.
     Drag the roller on the track, swipe the photo, tap a stage, or use the arrow keys. Releasing snaps to the nearest stage. */
  var steps = $('#steps');
  if (steps) {
    var stage = $('.step-stage', steps), track = $('.track', steps), thumb = $('.track-thumb', steps), tag = $('.st-tag', steps);
    var tls = $$('.tl', steps);
    var btns = $$('.step-btn', steps), names = ['Before', 'Prep', 'After'], t = 0, anim = 0;
    function render(v) {
      t = Math.max(0, Math.min(2, v));
      steps.style.setProperty('--t', t.toFixed(3));
      steps.style.setProperty('--o1', Math.max(0, Math.min(1, t)).toFixed(3));
      steps.style.setProperty('--o2', Math.max(0, Math.min(1, t - 1)).toFixed(3));
      var i = Math.round(t);
      tag.textContent = T(names[i]); tag.classList.toggle('is-after', i === 2);
      thumb.setAttribute('aria-valuenow', i); thumb.setAttribute('aria-valuetext', T(names[i]));
      btns.forEach(function (b, k) { b.setAttribute('aria-pressed', k === i ? 'true' : 'false'); });
      tls.forEach(function (b, k) { b.setAttribute('aria-pressed', k === i ? 'true' : 'false'); });
    }
    function go(target) {
      cancelAnimationFrame(anim);
      target = Math.max(0, Math.min(2, target));
      if (reduce) return render(target);
      var from = t, start = performance.now(), dur = 420 + 180 * Math.abs(target - from);
      (function step(now) {
        var k = Math.min(1, (now - start) / dur), e = 1 - Math.pow(1 - k, 3);
        render(from + (target - from) * e);
        if (k < 1) anim = requestAnimationFrame(step);
      })(start);
    }
    // track drag
    var tDrag = false;
    function fromTrack(e) { var r = track.getBoundingClientRect(); return (e.clientX - r.left) / r.width * 2; }
    track.addEventListener('pointerdown', function (e) { if (e.button !== 0) return; tDrag = true; cancelAnimationFrame(anim); track.setPointerCapture(e.pointerId); render(fromTrack(e)); thumb.focus({ preventScroll: true }); });
    track.addEventListener('pointermove', function (e) { if (tDrag) render(fromTrack(e)); });
    function tEnd() { if (!tDrag) return; tDrag = false; go(Math.round(t)); }
    track.addEventListener('pointerup', tEnd); track.addEventListener('pointercancel', tEnd);
    // swipe / drag on the photo: dragging left moves forward
    var sDrag = false, sx = 0, st0 = 0, moved = false;
    stage.addEventListener('pointerdown', function (e) { if (e.button !== 0) return; sDrag = true; moved = false; sx = e.clientX; st0 = t; cancelAnimationFrame(anim); stage.setPointerCapture(e.pointerId); stage.classList.add('dragging'); });
    stage.addEventListener('pointermove', function (e) { if (!sDrag) return; var dx = e.clientX - sx; if (Math.abs(dx) > 4) moved = true; render(st0 - dx / stage.clientWidth * 1.6); });
    function sEnd() {
      if (!sDrag) return; sDrag = false; stage.classList.remove('dragging');
      if (!moved) return go(Math.round(t) === 2 ? 0 : Math.round(t) + 1); // a tap moves to the next stage
      var d = t - st0; go(Math.abs(d) > .18 ? (d > 0 ? Math.ceil(st0 + .01) : Math.floor(st0 - .01)) : Math.round(st0));
    }
    stage.addEventListener('pointerup', sEnd); stage.addEventListener('pointercancel', function () { sDrag = false; stage.classList.remove('dragging'); go(Math.round(t)); });
    thumb.addEventListener('keydown', function (e) {
      var k = e.key, i = Math.round(t), v;
      if (k === 'ArrowLeft' || k === 'ArrowDown' || k === 'PageDown') v = i - 1; else if (k === 'ArrowRight' || k === 'ArrowUp' || k === 'PageUp') v = i + 1;
      else if (k === 'Home') v = 0; else if (k === 'End') v = 2; else return;
      e.preventDefault(); go(v);
    });
    btns.forEach(function (b) { b.addEventListener('click', function () { go(+b.dataset.i); }); });
    tls.forEach(function (b) { b.addEventListener('click', function () { go(+b.dataset.i); }); });
    render(0);
    document.addEventListener('cwlang', function () { render(t); });
  }


  /* ---- inline video: plays muted while on screen, pauses off screen; sound + pause toggles in the corner.
     Reduced motion: never autoplays; the poster shows with a play button that plays inline. ---- */
  var vbox = $('#vid');
  if (vbox) {
    var v = $('video', vbox), vPlay = $('.vc-play', vbox), vSnd = $('.vc-snd', vbox), big = $('.vid-big', vbox);
    var userPaused = reduce, onScreen = false;
    function syncV() {
      var paused = v.paused;
      vPlay.setAttribute('aria-pressed', paused ? 'true' : 'false');
      vPlay.setAttribute('aria-label', T(paused ? 'Play the video' : 'Pause the video'));
      big.hidden = !(paused && userPaused);
    }
    function tryPlay() { var pr = v.play(); if (pr && pr.catch) pr.catch(function () { userPaused = true; syncV(); }); }
    v.addEventListener('play', syncV); v.addEventListener('pause', syncV);
    vPlay.addEventListener('click', function () { if (v.paused) { userPaused = false; tryPlay(); } else { userPaused = true; v.pause(); } });
    big.addEventListener('click', function () { userPaused = false; tryPlay(); });
    if (vSnd) vSnd.addEventListener('click', function () {
      v.muted = !v.muted;
      vSnd.setAttribute('aria-pressed', v.muted ? 'false' : 'true');
      vSnd.setAttribute('aria-label', T(v.muted ? 'Turn sound on' : 'Turn sound off'));
      if (!v.muted && v.paused) { userPaused = false; tryPlay(); }
    });
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (es) {
        onScreen = es[0].isIntersecting;
        if (onScreen && !userPaused) tryPlay(); else if (!onScreen && !v.paused) v.pause();
      }, { threshold: .4 }).observe(vbox);
    }
    syncV();
    document.addEventListener('cwlang', function () { syncV(); if (vSnd) vSnd.setAttribute('aria-label', T(v.muted ? 'Turn sound on' : 'Turn sound off')); });
  }
  /* cabinets still: tap swaps before and after (hover does it with a mouse) */
  $$('.swap').forEach(function (b) {
    b.addEventListener('click', function () {
      var on = b.getAttribute('aria-pressed') !== 'true';
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
      b.setAttribute('aria-label', T(on ? 'Cabinets: show the before photo' : 'Cabinets: show the after photo'));
    });
  });

  document.addEventListener('cwlang', function () { $$('.swap').forEach(function (b) { b.setAttribute('aria-label', T(b.getAttribute('aria-pressed') === 'true' ? 'Cabinets: show the before photo' : 'Cabinets: show the after photo')); }); });

  /* ---- drag-to-scroll rows (mouse); touch uses native swipe. Reviews drift slowly, pausing on hover, focus, touch and drag ---- */
  $$('.drag-row').forEach(function (row) {
    var down = false, sx = 0, sl = 0, moved = 0, vel = 0, lastX = 0, lastT = 0, raf = 0;
    row.addEventListener('pointerdown', function (e) {
      if (e.pointerType !== 'mouse' || e.button !== 0) return;
      down = true; moved = 0; sx = lastX = e.clientX; sl = row.scrollLeft; lastT = performance.now(); cancelAnimationFrame(raf);
    });
    window.addEventListener('pointermove', function (e) {
      if (!down) return;
      var dx = e.clientX - sx; moved = Math.max(moved, Math.abs(dx));
      if (moved > 5) { row.classList.add('is-drag'); row.scrollLeft = sl - dx; }
      var t = performance.now(); vel = (e.clientX - lastX) / Math.max(1, t - lastT); lastX = e.clientX; lastT = t;
    });
    window.addEventListener('pointerup', function () {
      if (!down) return; down = false;
      setTimeout(function () { row.classList.remove('is-drag'); }, 0);
      if (reduce) return;
      var v = vel * 16;
      (function glide() { if (Math.abs(v) < .4) return; row.scrollLeft -= v; v *= .94; raf = requestAnimationFrame(glide); })();
    });
    row.addEventListener('click', function (e) { if (moved > 5) { e.preventDefault(); e.stopPropagation(); } }, true);
    row.addEventListener('dragstart', function (e) { e.preventDefault(); });

    if (row.hasAttribute('data-drift') && !reduce) {
      var paused = false, dir = 1, acc = 0, visible = false, t0 = performance.now() + 3000;
      ['pointerenter', 'focusin', 'touchstart', 'pointerdown'].forEach(function (ev) { row.addEventListener(ev, function () { paused = true; }, { passive: true }); });
      ['pointerleave', 'focusout'].forEach(function (ev) { row.addEventListener(ev, function () { paused = false; }); });
      row.addEventListener('touchend', function () { setTimeout(function () { paused = false; }, 2500); }, { passive: true });
      if ('IntersectionObserver' in window) new IntersectionObserver(function (es) { visible = es[0].isIntersecting; }).observe(row);
      (function tick() {
        if (!paused && visible && !down && performance.now() > t0) {
          var max = row.scrollWidth - row.clientWidth;
          if (max > 2) {
            acc += .35 * dir;
            if (Math.abs(acc) >= 1) { row.scrollLeft += Math.trunc(acc); acc -= Math.trunc(acc); }
            if (row.scrollLeft >= max - 1) dir = -1; else if (row.scrollLeft <= 0) dir = 1;
          }
        }
        requestAnimationFrame(tick);
      })();
    }
  });

  /* ---- FAQ: 3 on phone, 5 on desktop, then More ---- */
  var more = $('.faq-more');
  if (more) more.addEventListener('click', function () {
    var list = more.closest('.faq-list'); list.classList.add('all'); more.setAttribute('aria-expanded', 'true');
    var first = $$('.q', list).filter(function (q) { return q.offsetParent !== null; })[window.innerWidth >= 900 ? 5 : 3];
    if (first) $('summary', first).focus();
  });

  /* ---- estimate form: inline errors, confirmation card, nothing is sent ---- */
  var form = $('#est-form'), done = $('#est-done'), lastPicked = [];
  // the job types read back in the confirmation ("interior and exterior" / "interior y exterior")
  var PROJ_ES = { 'interior': 'interior', 'exterior': 'exterior', 'cabinets': 'gabinetes', 'popcorn ceiling': 'techo popcorn', 'bathroom / shower': 'baño / regadera', 'commercial': 'comercial' };
  function showProject() {
    var out = $('[data-out="project"]', done); if (!out || !lastPicked.length) return;
    var es = window.CW && CW.lang() === 'es', p = lastPicked.map(function (x) { return es ? (PROJ_ES[x] || x) : x; });
    out.textContent = p.length > 1 ? p.slice(0, -1).join(', ') + (es ? ' y ' : ' and ') + p[p.length - 1] : p[0];
  }
  document.addEventListener('cwlang', showProject);
  if (form) {
    var rules = [
      ['f-town', 'err-town', function (v) { return v.trim().length > 1; }],
      ['f-name', 'err-name', function (v) { return v.trim().length > 0; }],
      ['f-email', 'err-email', function (v) { return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim()); }]
    ];
    function check(id, errId, ok, show) {
      var el = document.getElementById(id), err = document.getElementById(errId), good = ok(el.value);
      if (show || el.getAttribute('aria-invalid') === 'true') { el.setAttribute('aria-invalid', good ? 'false' : 'true'); err.hidden = good; }
      return good;
    }
    rules.forEach(function (r) {
      var el = document.getElementById(r[0]);
      el.addEventListener('input', function () { check(r[0], r[1], r[2], false); });
      el.addEventListener('blur', function () { if (el.value) check(r[0], r[1], r[2], true); });
    });
    var boxes = $$('input[name="project"]', form), pErr = $('#err-project');
    boxes.forEach(function (b) { b.addEventListener('change', function () { if (boxes.some(function (x) { return x.checked; })) pErr.hidden = true; }); });
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var picked = boxes.filter(function (b) { return b.checked; }).map(function (b) { return b.value.toLowerCase(); });
      pErr.hidden = picked.length > 0;
      var bad = null;
      if (!picked.length) bad = boxes[0];
      rules.forEach(function (r) { if (!check(r[0], r[1], r[2], true) && !bad) bad = document.getElementById(r[0]); });
      if (bad) { bad.focus(); return; }
      lastPicked = picked; showProject();
      $('[data-out="name"]', done).textContent = document.getElementById('f-name').value.trim().split(/\s+/)[0];
      $('[data-out="town"]', done).textContent = document.getElementById('f-town').value.trim();
      $('[data-out="email"]', done).textContent = document.getElementById('f-email').value.trim();
      form.hidden = true; done.hidden = false; done.focus();
    });
    $('#est-again').addEventListener('click', function () { form.reset(); rules.forEach(function (r) { document.getElementById(r[0]).removeAttribute('aria-invalid'); document.getElementById(r[1]).hidden = true; }); done.hidden = true; form.hidden = false; boxes[0].focus(); });
  }
})();
