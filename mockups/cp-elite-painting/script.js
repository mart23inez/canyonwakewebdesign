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

  /* ---- header scroll state + the phone bar (shows once the first screen has scrolled away) ---- */
  var head = $('.site-head'), bar = $('.call-bar'), first = $('.hero') || $('.page-top');
  function onScroll() {
    var y = window.scrollY || 0;
    if (head) head.classList.toggle('is-scrolled', y > 8);
    if (bar && first) bar.classList.toggle('show', reduce || y > first.offsetTop + first.offsetHeight * .6);
  }
  window.addEventListener('scroll', onScroll, { passive: true }); onScroll();

  /* ---- footer language links: mark the one in use ---- */
  function markLang() { var l = document.documentElement.lang === 'es' ? 'es' : 'en'; $$('.foot-lang a').forEach(function (a) { a.setAttribute('aria-current', a.lang === l ? 'true' : 'false'); }); }
  markLang(); document.addEventListener('cwlang', markLang);
  $$('.foot-lang a').forEach(function (a) { a.addEventListener('click', function (e) { if (window.CW && CW.set) { e.preventDefault(); CW.set(a.lang, true); } }); });

  /* ---- reveals ---- */
  var revs = $$('.reveal, .map');
  if ('IntersectionObserver' in window && !reduce) {
    var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }); }, { rootMargin: '0px 0px -8% 0px', threshold: .12 });
    revs.forEach(function (el) { io.observe(el); });
  } else revs.forEach(function (el) { el.classList.add('in'); });

  /* ---- hero (layout C, 2026-12-12): the before/after drag slider. Pointer: press anywhere on the photos and drag.
     Touch: a sideways swipe moves the seam, an up/down swipe still scrolls the page, a tap glides the seam there.
     Keyboard: the round handle is a slider (arrows 5%, Page Up/Down 20%, Home/End). ---- */
  var hx = $('.hx-stage');
  if (hx) {
    var hKnob = $('.hx-knob', hx), hp = 50, hDown = null, hx0 = 0, hy0 = 0, hMoved = false, hGlideT = 0;
    var hRender = function (v) {
      hp = Math.max(0, Math.min(100, v));
      hx.style.setProperty('--p', hp.toFixed(2));
      var r = Math.round(hp);
      hKnob.setAttribute('aria-valuenow', r);
      hKnob.setAttribute('aria-valuetext', T('Before') + ' ' + r + '%, ' + T('After') + ' ' + (100 - r) + '%');
      hx.classList.toggle('no-b', hp < 14);
      hx.classList.toggle('no-a', hp > 86);
    };
    var hGlide = function (v) {
      clearTimeout(hGlideT);
      if (!reduce) { hx.classList.add('glide'); hGlideT = setTimeout(function () { hx.classList.remove('glide'); }, 480); }
      hRender(v);
    };
    var hAt = function (e) { var r = hx.getBoundingClientRect(); return (e.clientX - r.left) / r.width * 100; };
    hx.addEventListener('pointerdown', function (e) {
      if (e.button !== 0 || e.target.closest('a')) return;
      hDown = e.pointerType; hx0 = e.clientX; hy0 = e.clientY; hMoved = false;
      clearTimeout(hGlideT); hx.classList.remove('glide');
      // mouse and pen grab at once; a finger waits to see if the swipe is sideways (so the page can still scroll)
      if (e.pointerType !== 'touch' || e.target === hKnob) { hMoved = true; hx.classList.add('dragging'); try { hx.setPointerCapture(e.pointerId); } catch (er) {} if (e.target === hKnob) e.preventDefault(); else hGlide(hAt(e)); }
    });
    hx.addEventListener('pointermove', function (e) {
      if (!hDown) return;
      if (!hMoved) {
        var dx = Math.abs(e.clientX - hx0), dy = Math.abs(e.clientY - hy0);
        if (dx > 6 && dx > dy) { hMoved = true; hx.classList.add('dragging'); try { hx.setPointerCapture(e.pointerId); } catch (er) {} }
        else return;
      }
      hRender(hAt(e));
    });
    var hEnd = function (e) {
      if (!hDown) return;
      if (!hMoved && e.type === 'pointerup') hGlide(hAt(e)); // a tap: glide the seam to the finger
      hDown = null; hMoved = false; hx.classList.remove('dragging');
    };
    hx.addEventListener('pointerup', hEnd);
    hx.addEventListener('pointercancel', hEnd);
    hx.addEventListener('dragstart', function (e) { e.preventDefault(); });
    hKnob.addEventListener('keydown', function (e) {
      var k = e.key, v;
      if (k === 'ArrowLeft' || k === 'ArrowDown') v = hp - 5; else if (k === 'ArrowRight' || k === 'ArrowUp') v = hp + 5;
      else if (k === 'PageDown') v = hp - 20; else if (k === 'PageUp') v = hp + 20;
      else if (k === 'Home') v = 0; else if (k === 'End') v = 100; else return;
      e.preventDefault(); hGlide(Math.round(v));
    });
    document.addEventListener('cwlang', function () { hRender(hp); });
    hRender(50);
  }

  /* ---- before -> prep -> after: the work goes on as you drag ----
     t runs 0..2. 0 = before, 1 = prep, 2 = after. Between stages the next photo is laid on from the left through a
     roller-edge mask (images/paint-edge.webp), and the tool for that pass rides the wet edge: a taping knife for the
     patch pass, a roller for the paint pass. Drag the photo (the edge follows your finger), drag the track, tap a step
     or use the arrow keys. Letting go finishes the pass or rolls it back. Shown once on its own the first time it is seen. */
  var steps = $('#steps');
  if (steps) {
    var stage = $('.step-stage', steps), track = $('.track', steps), thumb = $('.track-thumb', steps), tag = $('.st-tag', steps);
    var knife = $('.st-knife', steps), roller = $('.st-roller', steps), hint = $('.sh-t', steps);
    var tls = $$('.tl', steps);
    var btns = $$('.step-btn', steps), names = ['Before', 'Prep', 'After'], t = 0, anim = 0, moving = false, touched = false;
    var EDGE = .08; // width of the roller edge in the mask, as a share of the stage width (matches paint-edge.webp)
    var HINTS = ['Drag right to patch', 'Drag right to paint', 'Drag left to go back'];
    var clamp = function (x) { return Math.max(0, Math.min(1, x)); };
    function place(tool, p, anchor, on) {
      var W = stage.clientWidth, seam = W * ((1 + EDGE) * p - EDGE / 2);
      tool.style.transform = 'translate3d(' + (seam - anchor * tool.offsetWidth).toFixed(1) + 'px,-50%,0)';
      tool.style.opacity = on ? Math.min(1, p * 9, (1 - p) * 9).toFixed(2) : 0;
    }
    function render(v) {
      t = Math.max(0, Math.min(2, v));
      var p1 = clamp(t), p2 = clamp(t - 1);
      steps.style.setProperty('--t', t.toFixed(4));
      steps.style.setProperty('--p1', p1.toFixed(4));
      steps.style.setProperty('--p2', p2.toFixed(4));
      place(knife, p1, .947, moving && t < 1);
      place(roller, p2, .72, moving && t > 1);
      var i = Math.round(t);
      tag.textContent = T(names[i]); tag.classList.toggle('is-after', i === 2);
      hint.textContent = T(HINTS[i]); stage.classList.toggle('hint-back', i === 2);
      thumb.setAttribute('aria-valuenow', i); thumb.setAttribute('aria-valuetext', T(names[i]));
      btns.forEach(function (b, k) { b.setAttribute('aria-pressed', k === i ? 'true' : 'false'); });
      tls.forEach(function (b, k) { b.setAttribute('aria-pressed', k === i ? 'true' : 'false'); });
    }
    function setMoving(on) { moving = on; stage.classList.toggle('is-moving', on); }
    // a pass is a deliberate stroke, so it eases in and out; under reduced motion the stage just changes
    function go(target, dur) {
      cancelAnimationFrame(anim);
      target = Math.max(0, Math.min(2, target));
      if (reduce || Math.abs(target - t) < .001) { setMoving(false); return render(target); }
      var from = t, start = performance.now(); dur = dur || 520 + 520 * Math.abs(target - from);
      setMoving(true);
      (function step(now) {
        var k = Math.min(1, (now - start) / dur), e = k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
        render(from + (target - from) * e);
        if (k < 1) anim = requestAnimationFrame(step); else { setMoving(false); render(target); }
      })(start);
    }
    function userAct() { touched = true; clearTimeout(demoT); }
    // track drag
    var tDrag = false;
    function fromTrack(e) { var r = track.getBoundingClientRect(); return (e.clientX - r.left) / r.width * 2; }
    track.addEventListener('pointerdown', function (e) { if (e.button !== 0) return; userAct(); tDrag = true; cancelAnimationFrame(anim); setMoving(true); track.setPointerCapture(e.pointerId); render(fromTrack(e)); thumb.focus({ preventScroll: true }); });
    track.addEventListener('pointermove', function (e) { if (tDrag) render(fromTrack(e)); });
    function tEnd() { if (!tDrag) return; tDrag = false; go(Math.round(t)); }
    track.addEventListener('pointerup', tEnd); track.addEventListener('pointercancel', tEnd);
    // drag on the photo: the wet edge follows the finger (right = the next stage goes on, left = back)
    var sDrag = false, sx = 0, st0 = 0, moved = false;
    stage.addEventListener('pointerdown', function (e) { if (e.button !== 0) return; userAct(); sDrag = true; moved = false; sx = e.clientX; st0 = t; cancelAnimationFrame(anim); stage.setPointerCapture(e.pointerId); stage.classList.add('dragging'); });
    stage.addEventListener('pointermove', function (e) {
      if (!sDrag) return; var dx = e.clientX - sx;
      if (!moved && Math.abs(dx) > 5) { moved = true; setMoving(true); }
      if (moved) render(st0 + dx / (stage.clientWidth * (1 + EDGE)));
    });
    function sEnd() {
      if (!sDrag) return; sDrag = false; stage.classList.remove('dragging');
      if (!moved) return go(Math.round(t) === 2 ? 0 : Math.round(t) + 1); // a tap lays on the next stage
      var d = t - st0; go(Math.abs(d) > .22 ? (d > 0 ? Math.ceil(st0 + .01) : Math.floor(st0 - .01)) : Math.round(st0));
    }
    stage.addEventListener('pointerup', sEnd); stage.addEventListener('pointercancel', function () { sDrag = false; stage.classList.remove('dragging'); go(Math.round(t)); });
    thumb.addEventListener('keydown', function (e) {
      var k = e.key, i = Math.round(t), v;
      if (k === 'ArrowLeft' || k === 'ArrowDown' || k === 'PageDown') v = i - 1; else if (k === 'ArrowRight' || k === 'ArrowUp' || k === 'PageUp') v = i + 1;
      else if (k === 'Home') v = 0; else if (k === 'End') v = 2; else return;
      e.preventDefault(); userAct(); go(v);
    });
    btns.forEach(function (b) { b.addEventListener('click', function () { userAct(); go(+b.dataset.i); }); });
    tls.forEach(function (b) { b.addEventListener('click', function () { userAct(); go(+b.dataset.i); }); });
    window.addEventListener('resize', function () { render(t); });
    render(0);
    document.addEventListener('cwlang', function () { render(t); });
    // first look: the crew's two passes play once on their own (never under reduced motion, never after a touch)
    var demoT = 0;
    if (!reduce && 'IntersectionObserver' in window) {
      new IntersectionObserver(function (es, io) {
        if (!es[0].isIntersecting) return; io.disconnect();
        // wait until all three photos are decoded, so the passes never lay on an empty frame
        Promise.all($$('.st-img', stage).map(function (im) { return im.decode ? im.decode().catch(function () {}) : 0; })).then(function () {
          demoT = setTimeout(function () { if (touched) return; go(1, 1500);
            demoT = setTimeout(function () { if (touched) return; go(2, 1500); }, 2700);
          }, 700);
        });
      }, { threshold: .6 }).observe(stage);
    }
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
  /* cabinets and patch stills: tap swaps before and after (hover does it with a mouse) */
  function swapLabel(b, on) { var w = b.classList.contains('swap-patch') ? 'Patch work' : 'Cabinets'; return T(w + (on ? ': show the before photo' : ': show the after photo')); }
  $$('.swap').forEach(function (b) {
    b.addEventListener('click', function () {
      var on = b.getAttribute('aria-pressed') !== 'true';
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
      b.setAttribute('aria-label', swapLabel(b, on));
    });
  });

  document.addEventListener('cwlang', function () { $$('.swap').forEach(function (b) { b.setAttribute('aria-label', swapLabel(b, b.getAttribute('aria-pressed') === 'true')); }); });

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
      var paused = false, held = false, dir = 1, acc = 0, visible = false, t0 = performance.now() + 3000;
      // one small, quiet pause control (WCAG 2.2.2); no arrows, no pager
      var pb = $('.rev-pause', row.parentNode);
      function syncPause() { if (!pb) return; pb.setAttribute('aria-pressed', held ? 'true' : 'false'); $('.rp-t', pb).textContent = T(held ? 'Play the reviews' : 'Pause the reviews'); }
      if (pb) { pb.hidden = false; pb.addEventListener('click', function () { held = !held; syncPause(); }); document.addEventListener('cwlang', syncPause); }
      ['pointerenter', 'focusin', 'touchstart', 'pointerdown'].forEach(function (ev) { row.addEventListener(ev, function () { paused = true; }, { passive: true }); });
      ['pointerleave', 'focusout'].forEach(function (ev) { row.addEventListener(ev, function () { paused = false; }); });
      row.addEventListener('touchend', function () { setTimeout(function () { paused = false; }, 2500); }, { passive: true });
      if ('IntersectionObserver' in window) new IntersectionObserver(function (es) { visible = es[0].isIntersecting; }).observe(row);
      (function tick() {
        if (!paused && !held && visible && !down && performance.now() > t0) {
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
  var form = $('#est-form'), done = $('#est-done'), lastPicked = [], lastVia = 'by email at';
  function showVia() { var v = done && $('[data-out="via"]', done); if (v) v.textContent = T(lastVia); }
  document.addEventListener('cwlang', showVia);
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
      // trade rule: email OR phone. Email is optional, but if one is typed it has to look like an email
      ['f-email', 'err-email', function (v) { return !v.trim() || /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim()); }]
    ];
    var fEmail = document.getElementById('f-email'), fPhone = document.getElementById('f-phone'), cErr = document.getElementById('err-contact');
    function hasContact() { return fEmail.value.trim().length > 0 || fPhone.value.replace(/\D/g, '').length >= 7; }
    function checkContact(show) {
      var ok = hasContact();
      if (show || !cErr.hidden) {
        cErr.hidden = ok;
        if (ok) fPhone.removeAttribute('aria-invalid'); else fPhone.setAttribute('aria-invalid', 'true');
        if (!ok) fEmail.setAttribute('aria-invalid', 'true'); else if (document.getElementById('err-email').hidden) fEmail.removeAttribute('aria-invalid');
      }
      return ok;
    }
    [fEmail, fPhone].forEach(function (f) { f.addEventListener('input', function () { checkContact(false); }); });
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
      if (!checkContact(true) && !bad) bad = fEmail;
      if (bad) { bad.focus(); return; }
      lastPicked = picked; showProject();
      $('[data-out="name"]', done).textContent = document.getElementById('f-name').value.trim().split(/\s+/)[0];
      $('[data-out="town"]', done).textContent = document.getElementById('f-town').value.trim();
      var em = fEmail.value.trim(); lastVia = em ? 'by email at' : 'by phone at';
      $('[data-out="email"]', done).textContent = em || fPhone.value.trim(); showVia();
      form.hidden = true; done.hidden = false; done.focus();
    });
    $('#est-again').addEventListener('click', function () { form.reset(); cErr.hidden = true; fPhone.removeAttribute('aria-invalid'); rules.forEach(function (r) { document.getElementById(r[0]).removeAttribute('aria-invalid'); document.getElementById(r[1]).hidden = true; }); done.hidden = true; form.hidden = false; boxes[0].focus(); });
  }
})();
