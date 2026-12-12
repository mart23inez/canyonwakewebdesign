/* Shoreline Coffee House concept: small vanilla enhancements shared by all five pages.
   Every page still reads and works without it. */
(function () {
  var doc = document.documentElement;
  doc.classList.add('js');
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }

  /* Round 17: one eased scroll for every in-page move (anchors, logo, folded sections, FAQ).
     ~800 ms ease-in-out, offset for the sticky header (and the menu's chip row), recomputed each
     frame so late layout can't make it miss. Any wheel, touch or key stops it. Instant under
     reduced motion. */
  var glideRaf = 0;
  function stickyOffset() {
    var h = $('[data-header]'), off = (h ? h.offsetHeight : 70) + 16;
    var cn = $('.cat-nav');
    if (cn && getComputedStyle(cn).position === 'sticky' && cn.offsetHeight) off += cn.offsetHeight;
    return off;
  }
  function glideY(el) {
    if (el === 0) return 0;
    var sm = parseFloat(getComputedStyle(el).scrollMarginTop) || 0;
    return Math.max(0, Math.round(el.getBoundingClientRect().top + window.scrollY - Math.max(stickyOffset(), sm)));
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

  /* Header: hairline after scroll, turns dark over dark bands. Util bar hides over the order form. */
  var header = $('[data-header]');
  var darks = $$('[data-dark]');
  var util = $('.util');
  var orderSec = document.getElementById('order');
  /* Round 8: the receipt sticks beside the long order board. When it is taller than the window,
     it sticks by its bottom instead (negative sticky top), so "Send" is never stuck below the fold. */
  var receiptEl = $('.receipt');
  var wideOrder = window.matchMedia('(min-width: 981px)');
  function fitReceipt() {
    if (!receiptEl) return;
    if (!wideOrder.matches) { receiptEl.style.top = ''; return; }
    var head = header ? header.offsetHeight + 20 : 96;
    var room = window.innerHeight - head - 16;
    receiptEl.style.top = receiptEl.offsetHeight > room ? (window.innerHeight - receiptEl.offsetHeight - 16) + 'px' : '';
  }
  function onScroll() {
    drawRoute(); spy(); fitReceipt();
    if (!header) return;
    header.classList.toggle('is-scrolled', window.scrollY > 8);
    var probe = header.getBoundingClientRect().bottom - 2;
    header.classList.toggle('is-dark', darks.some(function (el) { var r = el.getBoundingClientRect(); return r.top <= probe && r.bottom >= probe; }));
    if (util && orderSec) {
      var r = orderSec.getBoundingClientRect();
      util.classList.toggle('is-hidden', r.top < window.innerHeight * .7 && r.bottom > 0);
    }
  }

  /* Reveal (round 5: slower, staggered, later). Content waits at low opacity (never fully hidden) and
     plays as soon as its top is a little way into the viewport (finish pass: was 18%, which read as late). Elements that arrive together play one after another,
     110ms apart (max 5 steps). The long transition only runs during the reveal (.rv-run), so hover lifts
     afterwards keep their own quick timing. Reduced motion or no IntersectionObserver: everything shows at once. */
  var rv = $$('.rv, [data-rv]');
  var REVEAL_MS = 1400, STAGGER_MS = 110;
  if ('IntersectionObserver' in window && !reduce.matches) {
    /* whatever is already on screen at load shows at full strength (no fade-in flash between pages) */
    rv.forEach(function (el) { if (el.getBoundingClientRect().top < window.innerHeight * .82) el.classList.add('is-in'); });
    doc.classList.add('reveal-on');
    var io = new IntersectionObserver(function (es) {
      var batch = es.filter(function (e) { return e.isIntersecting && !e.target.classList.contains('is-in'); }).map(function (e) { return e.target; });
      batch.sort(function (a, b) { return a.compareDocumentPosition(b) & 4 ? -1 : 1; });
      batch.forEach(function (el, i) {
        io.unobserve(el);
        var delay = Math.min(i, 5) * STAGGER_MS;
        el.style.transitionDelay = delay + 'ms';
        el.classList.add('rv-run');
        requestAnimationFrame(function () { el.classList.add('is-in'); });
        setTimeout(function () { el.classList.remove('rv-run'); el.style.transitionDelay = ''; }, delay + REVEAL_MS + 120);
      });
    }, { rootMargin: '0px 0px -6% 0px', threshold: 0 });
    rv.forEach(function (el) { if (!el.classList.contains('is-in')) io.observe(el); });
  } else { rv.forEach(function (el) { el.classList.add('is-in'); }); }

  /* Close the mobile page menu after a pick or an outside tap */
  var mnav = $('.mnav');
  /* Upgrade 1: the page menu closes with its opening motion reversed (it used to snap shut).
     Escape closes it too and hands focus back to the Pages button. Reduced motion: it just closes. */
  if (mnav) {
    var msum = $('summary', mnav), mlist = $('ul', mnav), mTimer = 0;
    var closeNav = function (refocus) {
      if (!mnav.open || mnav.classList.contains('is-closing')) return;
      if (refocus && msum) msum.focus();
      if (reduce.matches || !mlist) { mnav.open = false; return; }
      var done = function () { clearTimeout(mTimer); mlist.removeEventListener('animationend', done); mnav.classList.remove('is-closing'); mnav.open = false; };
      mnav.classList.add('is-closing');
      mlist.addEventListener('animationend', done);
      mTimer = setTimeout(done, 280);
    };
    if (msum) msum.addEventListener('click', function (e) { if (mnav.open) { e.preventDefault(); closeNav(); } });
    document.addEventListener('click', function (e) { if (mnav.open && !mnav.contains(e.target)) closeNav(); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && mnav.open) closeNav(mnav.contains(document.activeElement)); });
  }

  /* Filmstrip ("Mornings at the counter"), round 3.
     - Glides left to right on its own for ONE full pass of the photos, then eases to rest (no pause button:
       Derick's carousel rule, so the strip has to stop by itself, WCAG 2.2.2). A drag, swipe or arrow key starts another pass.
     - Press and hold (mouse, pen or touch) on a photo and drag to scrub the strip; on release it glides on from there.
     - Arrow keys scrub too when the strip has keyboard focus; keyboard focus pauses the glide.
     - Hover, touch and keyboard focus hold it. Reduced motion: no clones and no glide, just a scrollable row you can drag.
     - Without JS it is a plain horizontally scrollable row. */
  /* Upgrade 2026-12-12: the glide is shared by the filmstrip and the sample-review rail, and it now
     runs on without stopping (Derick, 2026-12-12: photo strips and review rows glide infinitely,
     pausing on hover, focus or touch; still under reduced motion). */
  function glideRow(film, track, itemSel, secs, onMove) {
    $$('img', track).forEach(function (i) { i.loading = 'eager'; i.draggable = false; });
    /* Round 12: on phones the strip is a plain swipe row (native scroll, snap), not a moving belt */
    /* Round 17: the strip glides by itself on every width (left to right), time-based, sub-pixel
       translate3d. It eases to a stop on hover, touch or keyboard focus and eases back afterwards;
       a finger or mouse drag moves it directly and hands its speed back to the glide.
       Reduced motion: no glide; phones get the plain swipe row, wider screens a scrollable strip. */
    var phoneFilm = window.matchMedia('(max-width: 760px)').matches;
    var moving = !reduce.matches;
    if (!moving && phoneFilm) { film.classList.add('is-swipe'); var hint = $('[data-film-hint]'); if (hint && itemSel === '.frame') hint.textContent = 'Swipe or drag the strip for more.'; }
    var x = 0, half = 0, speed = 0, last = 0, travelled = 0, focusPaused = false, dragging = false, visible = true;
    var hoverPaused = false, touchHold = 0, vel = 0, dragV = 0, lastMoveX = 0, lastMoveT = 0;
    /* 2026-12-12: one pass, then it stops for good (Derick's run-once rule, WCAG 2.2.2). Any drag,
       touch, key or focus also stops it at once; after that the row moves only by hand. */
    var stopped = false;
    function stopGlide() { stopped = true; film.classList.add('is-stopped'); pbSet(); }
    var startX = 0, startOff = 0, startScroll = 0, moved = 0;
    if (moving) {
      $$(itemSel, track).forEach(function (f) { var c = f.cloneNode(true); c.setAttribute('aria-hidden', 'true'); c.removeAttribute('data-rv'); c.classList.add('is-in', 'is-clone'); $$('img', c).forEach(function (i) { i.alt = ''; i.draggable = false; }); $$('a,button,[tabindex]', c).forEach(function (a) { a.setAttribute('tabindex', '-1'); }); track.appendChild(c); });
      film.classList.add('is-moving'); if (onMove) onMove();
    }
    function measure() { half = track.scrollWidth / 2; speed = half / secs; if (x <= -half || x > 0) x = -half / 2; }
    function wrapX(v) { if (!half) return v; while (v > 0) v -= half; while (v <= -half) v += half; return v; }
    function paint() { track.style.transform = 'translate3d(' + x.toFixed(2) + 'px,0,0)'; }
    function tick(t) {
      if (!last) last = t;
      var dt = Math.min(64, t - last); last = t;
      if (!dragging && visible && !document.hidden) {
        var held = focusPaused || hoverPaused || (touchHold && t < touchHold);
        var target = (held || stopped) ? 0 : speed / 1000;       /* px per ms */
        vel += (target - vel) * Math.min(1, dt / (held ? 220 : stopped ? 300 : 650)); /* ease to a stop, ease back */
        if (stopped && Math.abs(vel) < .004) vel = 0;
        if (Math.abs(vel) > .0005) { x = wrapX(x + vel * dt); if (!stopped) { travelled += Math.abs(vel * dt); if (half && travelled >= half) stopGlide(); } paint(); }
      }
      requestAnimationFrame(tick);
    }
    if (moving) {
      measure(); x = -half / 2; vel = speed / 1000; paint();
      window.addEventListener('resize', function () { var p = half ? x / half : -.5; measure(); x = wrapX(p * half); paint(); });
      window.addEventListener('load', function () { var p = half ? x / half : -.5; measure(); x = wrapX(p * half); paint(); });
      if ('IntersectionObserver' in window) new IntersectionObserver(function (es) { visible = es[0].isIntersecting; }).observe(film);
      requestAnimationFrame(tick);
    }
    film.addEventListener('pointerdown', function (e) {
      if (e.button !== 0 || (!moving && phoneFilm)) return; /* phones: the swipe-row helper below handles it */
      if (moving) stopGlide();
      dragging = true; moved = 0; startX = lastMoveX = e.clientX; lastMoveT = performance.now(); dragV = 0; startOff = x; startScroll = film.scrollLeft;
      film.classList.add('is-dragging');
      try { film.setPointerCapture(e.pointerId); } catch (err) {}
    });
    film.addEventListener('pointermove', function (e) {
      if (!dragging) return;
      var dx = e.clientX - startX; moved = Math.max(moved, Math.abs(dx));
      var nowT = performance.now(); if (nowT > lastMoveT) { dragV = .7 * ((e.clientX - lastMoveX) / (nowT - lastMoveT)) + .3 * dragV; lastMoveX = e.clientX; lastMoveT = nowT; }
      if (moving) { x = wrapX(startOff + dx); paint(); } else { film.scrollLeft = startScroll - dx; }
    });
    function endDrag(e) {
      if (!dragging) return;
      dragging = false; last = 0; film.classList.remove('is-dragging');
      if (moving) { vel = Math.max(-2, Math.min(2, dragV)); }  /* the fling coasts to a stop */
      try { film.releasePointerCapture(e.pointerId); } catch (err) {}
    }
    film.addEventListener('dragstart', function (e) { e.preventDefault(); });
    film.addEventListener('pointerup', endDrag);
    film.addEventListener('pointercancel', endDrag);
    film.addEventListener('lostpointercapture', function () { dragging = false; film.classList.remove('is-dragging'); });
    film.addEventListener('keydown', function (e) {
      if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
      e.preventDefault();
      var step = (e.key === 'ArrowRight' ? -1 : 1) * 160;
      if (moving) { stopGlide(); vel = 0; x = wrapX(x + step); paint(); } else { film.scrollLeft -= step; }
    });
    film.addEventListener('focus', function () { if (film.matches(':focus-visible')) { focusPaused = true; if (moving) stopGlide(); } });
    /* trackpad sideways scroll (or shift + wheel) moves the row by hand */
    film.addEventListener('wheel', function (e) {
      if (!moving) return;
      var d = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : (e.shiftKey ? e.deltaY : 0);
      if (!d) return;
      e.preventDefault(); stopGlide(); vel = 0; x = wrapX(x - d); paint();
    }, { passive: false });
    film.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') hoverPaused = true; });
    film.addEventListener('pointerleave', function (e) { if (e.pointerType === 'mouse') hoverPaused = false; });
    film.addEventListener('touchstart', function () { if (moving) stopGlide(); }, { passive: true });
    film.addEventListener('blur', function () { focusPaused = false; });
    /* upgrade A (2026-12-13): one tiny pause/play control (WCAG 2.2.2), the Q Nails review-row pattern:
       no arrows, no pager. It shows only while the row can glide (JS on, motion allowed). Pause stops
       the glide as a drag or key does; Play starts a fresh pass. The label follows EN / ES. */
    var pb = moving && film.id ? $('button[aria-controls="' + film.id + '"]') : null;
    function pbSet() {
      if (!pb) return;
      var en = stopped ? 'Play photos' : 'Pause photos';
      $('span', pb).textContent = window.CW && CW.t ? CW.t(en) : en;
      pb.classList.toggle('is-paused', stopped);
    }
    if (pb) {
      pb.hidden = false; pbSet();
      pb.addEventListener('click', function () {
        if (stopped) { stopped = false; travelled = 0; film.classList.remove('is-stopped'); pbSet(); }
        else stopGlide();
      });
      document.addEventListener('cwlang', pbSet);
    }
  }
  var film = $('[data-film]');
  if (film && $('.film-track', film)) glideRow(film, $('.film-track', film), '.frame', 90);
  var saidRail = $('[data-said]');
  if (saidRail && $('.said-list', saidRail)) glideRow(saidRail, $('.said-list', saidRail), '.said-tk', 120);

  /* Walk map: the route draws as the section scrolls through; steps light single legs */
  var walk = document.getElementById('walk');
  var route = $('.m-route');
  function drawRoute() {
    if (!walk || !route) return;
    if (reduce.matches) { route.style.setProperty('--route-off', 0); return; }
    var r = walk.getBoundingClientRect(), vh = window.innerHeight;
    var p = Math.max(0, Math.min(1, (vh * .85 - r.top) / (r.height * .6)));
    route.style.setProperty('--route-off', String(1000 - p * 1000));
  }
  var stepBtns = $$('.step-btn'), legs = $$('.m-leg'), wstatus = $('[data-walk-status]');
  /* Hovering (mouse or pen) or focusing a step shows it on the map; click and tap still toggle.
     A click only switches a step off if a click (not a hover) switched it on. */
  var stepClicked = null;
  function showStep(b, on, quiet) {
    var n = b ? b.getAttribute('data-leg') : null;
    stepBtns.forEach(function (o) { o.setAttribute('aria-pressed', 'false'); o.parentNode.classList.remove('is-on'); });
    legs.forEach(function (l) { l.classList.remove('is-on'); });
    if (on && b) {
      b.setAttribute('aria-pressed', 'true'); b.parentNode.classList.add('is-on');
      var leg = $('.m-leg[data-leg="' + n + '"]'); if (leg) leg.classList.add('is-on');
      if (wstatus && !quiet) wstatus.textContent = 'Showing step ' + n + ' on the map: ' + $('.step-t', b).textContent + '.';
    } else if (wstatus && !quiet) wstatus.textContent = 'Showing the whole walk.';
  }
  stepBtns.forEach(function (b) {
    b.addEventListener('click', function () {
      var off = b.getAttribute('aria-pressed') === 'true' && stepClicked === b;
      stepClicked = off ? null : b;
      showStep(b, !off);
    });
    b.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse' || e.pointerType === 'pen') showStep(b, true, true); });
    b.addEventListener('focus', function () { if (b.getAttribute('aria-pressed') !== 'true') showStep(b, true); });
  });
  var stepList = stepBtns.length ? stepBtns[0].closest('ol, ul') : null;
  if (stepList) stepList.addEventListener('pointerleave', function (e) {
    if (e.pointerType !== 'mouse' && e.pointerType !== 'pen') return;
    if (stepClicked) showStep(stepClicked, true, true); else showStep(null, false, true);
  });

  /* Menu: sticky category nav follows the section you're reading */
  var cats = $$('.board[id]');
  var catLinks = $$('.cat-nav a');
  var catCur = $('[data-cat-current]');
  var jump = $('.cat-jump');
  /* Round 14: on phones (chip row) there is no scroll-spy. The chip changes only when tapped,
     and the row never scrolls itself while the page scrolls. */
  var chipPhone = window.matchMedia('(max-width: 860px)'), chipSet = false;
  function markChip(a) {
    catLinks.forEach(function (o) { var on = o === a; o.classList.toggle('is-on', on); if (on) o.setAttribute('aria-current', 'location'); else o.removeAttribute('aria-current'); });
  }
  catLinks.forEach(function (a) { a.addEventListener('click', function () { if (chipPhone.matches) markChip(a); }); });
  function spy() {
    if (!cats.length) return;
    if (chipPhone.matches) {
      if (!chipSet) { chipSet = true; var hashed = catLinks.filter(function (a) { return a.getAttribute('href') === location.hash; })[0]; markChip(hashed || catLinks[0]); }
      return;
    }
    var line = (header ? header.offsetHeight : 70) + 150, cur = cats[0];
    cats.forEach(function (c) { if (c.getBoundingClientRect().top <= line) cur = c; });
    catLinks.forEach(function (a) {
      var on = a.getAttribute('href') === '#' + cur.id;
      a.classList.toggle('is-on', on);
      if (on) a.setAttribute('aria-current', 'location'); else a.removeAttribute('aria-current');
    });
    var h = $('h2', cur); if (catCur && h) catCur.textContent = h.getAttribute('data-label') || h.textContent;
  }
  if (jump) $$('a', jump).forEach(function (a) { a.addEventListener('click', function () { jump.open = false; }); });

  /* Menu on phones: each board folds to its heading (item count + price range), one open at a time.
     Desktop, no JS: every board stays open. Every item, description and price stays in the page. */
  var phoneMenu = window.matchMedia('(max-width: 760px)');
  var folded = false;
  function openBoard(bd, scroll) {
    cats.forEach(function (o) {
      var on = o === bd;
      o.classList.toggle('is-shut', !on);
      var t = $('.board-toggle', o); if (t) t.setAttribute('aria-expanded', on ? 'true' : 'false');
    });
    if (scroll) glide(bd);
    spy();
  }
  function foldMenu(on) {
    if (on === folded || !cats.length) return;
    folded = on;
    cats.forEach(function (bd, i) {
      var h2 = $('.board-head h2', bd), body = $('.board-body', bd) || $('.items', bd), foot = $('.board-foot', bd);
      if (on) {
        body.id = body.id || bd.id + '-body';
        if (foot) foot.id = foot.id || bd.id + '-foot';
        var prices = $$('.price', bd).map(function (p) { return parseFloat(p.textContent.replace(/[^0-9.]/g, '')); }).filter(function (n) { return n > 0; });
        var n = $$('.item', bd).length;
        var range = prices.length ? ', $' + Math.min.apply(null, prices).toFixed(2) + ' to $' + Math.max.apply(null, prices).toFixed(2) : '';
        var btn = document.createElement('button');
        btn.type = 'button'; btn.className = 'board-toggle';
        btn.setAttribute('aria-controls', body.id + (foot ? ' ' + foot.id : ''));
        btn.innerHTML = '<span class="bt-name"></span> <span class="bt-meta">' + n + ' items' + range + '</span><svg viewBox="0 0 14 14" aria-hidden="true"><path d="M2 5l5 5 5-5"/></svg>';
        $('.bt-name', btn).textContent = h2.textContent;
        h2.setAttribute('data-label', h2.textContent);
        h2.textContent = ''; h2.appendChild(btn);
        btn.addEventListener('click', function () {
          if (btn.getAttribute('aria-expanded') === 'true') { bd.classList.add('is-shut'); btn.setAttribute('aria-expanded', 'false'); }
          else openBoard(bd, true);
        });
      } else {
        h2.textContent = h2.getAttribute('data-label') || h2.textContent;
        bd.classList.remove('is-shut');
      }
    });
    doc.classList.toggle('menu-folded', on);
    if (on) {
      var start = location.hash && document.getElementById(location.hash.slice(1));
      openBoard(cats.indexOf(start) > -1 ? start : cats[0], cats.indexOf(start) > -1);
    }
  }
  if (cats.length) {
    foldMenu(phoneMenu.matches);
    if (phoneMenu.addEventListener) phoneMenu.addEventListener('change', function (e) { foldMenu(e.matches); });
    $$('a[href^="#"]').forEach(function (a) {
      var t = document.getElementById(a.getAttribute('href').slice(1));
      if (cats.indexOf(t) > -1) a.addEventListener('click', function (e) { if (folded) { e.preventDefault(); if (jump) jump.open = false; openBoard(t, true); history.replaceState(null, '', '#' + t.id); } });
    });
  }

  /* Upgrade 1: the dietary legend doubles as a filter. Tap V, VG or GF to show only the items
     carrying that mark; boards with none are tucked away; tap again (or "Show everything") to
     undo. No JS: the legend stays a plain key. Nothing is removed from the page. */
  var dietKeys = $$('.legend [data-diet]'), dietStatus = $('[data-diet-status]'), boardsEl = $('.boards');
  if (dietKeys.length && cats.length && dietStatus) {
    var DIET = { v: 'vegetarian', vg: 'vegan', gf: 'gluten-free on request' }, diet = '';
    var legend = dietKeys[0].parentNode;
    legend.setAttribute('role', 'group'); legend.setAttribute('aria-label', 'Show only items with a dietary mark');
    var dietBtns = dietKeys.map(function (d) {
      var b = document.createElement('button');
      b.type = 'button'; b.className = 'diet-chip'; b.setAttribute('data-diet', d.getAttribute('data-diet')); b.setAttribute('aria-pressed', 'false');
      while (d.firstChild) b.appendChild(d.firstChild);
      d.parentNode.replaceChild(b, d);
      return b;
    });
    var lh = document.createElement('p'); lh.className = 'legend-h'; lh.textContent = 'Tap a mark to show only those';
    legend.insertBefore(lh, legend.firstChild);
    var applyDiet = function (k, quiet) {
      diet = k;
      var total = 0, boardsOn = 0;
      cats.forEach(function (bd) {
        var n = 0;
        $$('.item', bd).forEach(function (it) { var hit = !k || !!$('.mk-' + k, it); it.classList.toggle('is-out', !hit); if (hit) n++; });
        bd.classList.toggle('is-none', !!k && !n);
        total += n; if (n) boardsOn++;
        var meta = $('.bt-meta', bd);
        if (meta) {
          if (!meta.getAttribute('data-all')) meta.setAttribute('data-all', meta.textContent);
          meta.textContent = k ? n + (n === 1 ? ' item' : ' items') + ' shown, ' + DIET[k] : meta.getAttribute('data-all');
        }
        $$('a[href="#' + bd.id + '"]').forEach(function (a) { var li = a.closest('.cat-nav li'); if (li) li.hidden = !!k && !n; });
      });
      dietBtns.forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-diet') === k ? 'true' : 'false'); });
      doc.classList.toggle('menu-sifted', !!k);
      if (k && folded) { var open = cats.filter(function (bd) { return !bd.classList.contains('is-shut'); })[0]; if (!open || open.classList.contains('is-none')) { var first = cats.filter(function (bd) { return !bd.classList.contains('is-none'); })[0]; if (first) openBoard(first, false); } }
      if (k) {
        dietStatus.innerHTML = '<span></span> <button type="button" class="diet-clear">Show everything</button>';
        dietStatus.firstChild.textContent = 'Showing ' + total + (k === 'gf' ? ' items that can be made gluten-free on request' : ' ' + DIET[k] + ' items') + ', in ' + boardsOn + ' of the ' + cats.length + ' sections.';
        $('.diet-clear', dietStatus).addEventListener('click', function () { var b = dietBtns.filter(function (x) { return x.getAttribute('data-diet') === diet; })[0]; applyDiet(''); if (b) b.focus(); });
      } else if (!quiet) { dietStatus.textContent = 'Showing the whole menu.'; }
      dietStatus.hidden = !k && !!quiet;
      if (boardsEl && !quiet && !reduce.matches) { boardsEl.classList.remove('is-sifting'); void boardsEl.offsetWidth; boardsEl.classList.add('is-sifting'); }
      spy(); window.dispatchEvent(new Event('scroll'));
    };
    dietBtns.forEach(function (b) { b.addEventListener('click', function () { var k = b.getAttribute('data-diet'); applyDiet(diet === k ? '' : k); }); });
    if (phoneMenu.addEventListener) phoneMenu.addEventListener('change', function () { if (diet) applyDiet(diet, true); });
  }

  /* Stay & work: seating zones, one open at a time, mirrored on the drawn plan */
  var zoneBtns = $$('.zone-btn'), zstatus = $('[data-zone-status]');
  function openZone(n, announce) {
    zoneBtns.forEach(function (b) {
      var on = b.getAttribute('data-zone') === n;
      b.setAttribute('aria-expanded', on ? 'true' : 'false');
      var panel = document.getElementById(b.getAttribute('aria-controls')); if (panel) panel.hidden = !on;
    });
    $$('[data-zone-svg]').forEach(function (g) { var z = $('.zone', g); if (z) z.classList.toggle('is-on', g.getAttribute('data-zone-svg') === n); });
    if (announce && zstatus) { var b = $('.zone-btn[data-zone="' + n + '"]'); zstatus.textContent = 'Showing zone ' + n + ' on the plan: ' + b.children[1].textContent + '.'; }
  }
  if (zoneBtns.length) {
    zoneBtns.forEach(function (b) { b.addEventListener('click', function () { openZone(b.getAttribute('data-zone'), true); }); });
    $$('[data-zone-svg]').forEach(function (g) { g.style.cursor = 'pointer'; g.addEventListener('click', function () { openZone(g.getAttribute('data-zone-svg'), true); }); });
    openZone('1', false);
    $$('[data-zone-link]').forEach(function (a) { a.addEventListener('click', function () { openZone(a.getAttribute('data-zone-link'), true); }); });
  }

  /* Visit: the order ticket (round 5).
     The board lists every item on the menu (written into visit.html from menu.html by build-order-menu.js).
     - Sections fold (one open at a time); the chips jump to a section; the search filters every item.
     - Each + / - changes a real ticket line (qty, item, amount). Items with no single price (burrito bowl,
       extras) print with a dash and are counted as "priced at the counter", never guessed.
     - visit.html?add=Name#order (every menu item and the home tile links) adds Name as a line, qty 1,
       opens its section, scrolls it into view and flashes the new line. The note is never touched.
     - The ticket survives moving between pages in this tab (sessionStorage), so menu -> visit -> menu -> visit adds up.
     - One submit sends a request, never a payment. */
  var form = $('[data-order]');
  if (form && $('[data-submit]', form) && $('[data-rc-lines]', form)) {
    var lines = $('[data-rc-lines]', form), empty = $('[data-rc-empty]', form), totalEl = $('[data-rc-total]', form);
    var summary = $('[data-summary]', form), submit = $('[data-submit]', form), fstatus = $('[data-status]', form);
    var lane = 'pickup';
    var countEl = $('[data-rc-count]', form), dateEl = $('[data-rc-date]', form);
    var openRow = $('[data-rc-open]', form), openN = $('[data-rc-open-n]', form);
    var itemsErr = document.getElementById('o-items-err');
    var picks = $$('.pick', form), secs = $$('[data-om-sec]', form);
    var STORE = 'shoreline-ticket-v1';
    if (dateEl) { var d = new Date(); dateEl.textContent = (d.getMonth() + 1) + '/' + d.getDate() + '/' + d.getFullYear(); }
    submit.disabled = false;
    function money(n) { return '$' + n.toFixed(2); }
    function qtyOf(p) { return +$('output', p).value; }
    function setQty(p, v) {
      v = Math.max(0, Math.min(20, v));
      $('output', p).value = v;
      $('[data-step="-1"]', p).disabled = v === 0;
      return v;
    }
    function save() {
      var o = {};
      picks.forEach(function (p) { var q = qtyOf(p); if (q) o[p.getAttribute('data-item')] = q; });
      try { sessionStorage.setItem(STORE, JSON.stringify(o)); } catch (e) {}
    }
    var lineFor = {};
    function render(changed) {
      var total = 0, parts = [], count = 0, open = 0, bySec = {};
      /* update the ticket in place: rows are reused, so a qty change only ticks the number (transform + opacity) */
      var prev = lineFor, next = {}, order = [];
      lineFor = {};
      picks.forEach(function (p) {
        var q = qtyOf(p), raw = p.getAttribute('data-price'), name = p.getAttribute('data-item');
        p.classList.toggle('is-picked', q > 0);
        if (!q) return;
        count += q;
        var sec = p.getAttribute('data-sec'); bySec[sec] = (bySec[sec] || 0) + q;
        var amt;
        if (raw) { total += q * +raw; amt = (q * +raw).toFixed(2); parts.push(q + ' x ' + name); }
        else { open += q; amt = '—'; parts.push(q + ' x ' + name + ' (priced at the counter)'); }
        var row = prev[name], fresh = !row;
        if (fresh) {
          row = document.createElement('p');
          row.className = 'rc-line' + (raw ? '' : ' is-open');
          row.innerHTML = '<span class="rc-q"></span><span></span><span class="rc-a"></span>';
          row.children[1].textContent = name;
          if (!raw) row.children[2].title = 'Priced at the counter';
        }
        var qTxt = q + ' ×', qEl = row.children[0], aEl = row.children[2];
        var changedQty = !fresh && qEl.textContent !== qTxt;
        qEl.textContent = qTxt; aEl.textContent = amt;
        if (fresh && p === changed) { row.classList.remove('is-in'); void row.offsetWidth; row.classList.add('is-in'); }
        if (changedQty) { [qEl, aEl].forEach(function (el) { el.classList.remove('is-tick'); void el.offsetWidth; el.classList.add('is-tick'); }); }
        next[name] = row; order.push(row); lineFor[name] = row;
      });
      Object.keys(prev).forEach(function (k) { if (!next[k]) prev[k].remove(); });
      var cur = $$('.rc-line', lines);
      if (cur.length !== order.length || order.some(function (r, i) { return cur[i] !== r; })) order.forEach(function (r) { lines.appendChild(r); });
      empty.hidden = parts.length > 0;
      totalEl.textContent = money(total);
      if (countEl) countEl.textContent = String(count);
      if (openRow) { openRow.hidden = !open; openN.textContent = open + (open === 1 ? ' item' : ' items'); }
      summary.value = parts.length ? parts.join('; ') + ' (estimate ' + money(total) + ' before tax at sample prices' + (open ? ', plus ' + open + ' priced at the counter' : '') + ')' : '';
      secs.forEach(function (s) {
        var n = bySec[s.id] || 0, b = $('[data-om-badge]', s);
        if (b) { b.hidden = !n; b.textContent = n + ' on ticket'; }
      });
      save();
      return parts.length;
    }
    function checkItems() {
      if (!itemsErr) return true;
      var ok = lane === 'group' || count() > 0;
      itemsErr.hidden = ok; itemsErr.textContent = ok ? '' : 'Add at least one item from the board with +.';
      return ok;
    }
    function count() { return picks.reduce(function (n, p) { return n + qtyOf(p); }, 0); }
    picks.forEach(function (p) {
      $$('[data-step]', p).forEach(function (b) {
        b.addEventListener('click', function () {
          setQty(p, qtyOf(p) + +b.getAttribute('data-step'));
          render(p);
          if (itemsErr && !itemsErr.hidden) checkItems();
        });
      });
    });

    /* sections: one open at a time (unless a search is showing matches in several) */
    var searching = false;
    function openSec(s, scroll) {
      secs.forEach(function (o) { o.open = o === s; });
      if (scroll) glide(s);
    }
    secs.forEach(function (s) {
      s.addEventListener('toggle', function () {
        if (searching || !s.open) return;
        secs.forEach(function (o) { if (o !== s && o.open) o.open = false; });
      });
    });

    /* search: every word must match the item's name, section, description or diet mark */
    var q = $('[data-om-q]', form), found = $('[data-om-found]', form), none = $('[data-om-none]', form), clearBtn = $('[data-om-clear]', form);
    var foundDefault = found ? found.textContent : '', savedOpen = null;
    function fold(s) { return s.normalize ? s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase() : s.toLowerCase(); }
    function search() {
      var t = fold(q.value.trim());
      if (clearBtn) clearBtn.hidden = !t;
      if (!t) {
        searching = false;
        picks.forEach(function (p) { p.hidden = false; });
        secs.forEach(function (s) { s.hidden = false; });
        if (savedOpen) { secs.forEach(function (s, i) { s.open = savedOpen[i]; }); savedOpen = null; }
        if (found) found.textContent = foundDefault;
        if (none) none.hidden = true;
        return;
      }
      if (!savedOpen) savedOpen = secs.map(function (s) { return s.open; });
      searching = true;
      var words = t.split(/\s+/), n = 0;
      picks.forEach(function (p) {
        var hay = p.getAttribute('data-search');
        var hit = words.every(function (w) { return hay.indexOf(w) > -1; });
        p.hidden = !hit; if (hit) n++;
      });
      secs.forEach(function (s) { var any = $$('.pick', s).some(function (p) { return !p.hidden; }); s.hidden = !any; s.open = any; });
      if (found) found.textContent = n ? n + (n === 1 ? ' item matches ' : ' items match ') + '\u201c' + q.value.trim() + '\u201d.' : 'No items match \u201c' + q.value.trim() + '\u201d.';
      if (none) none.hidden = n > 0;
    }
    if (q) {
      q.addEventListener('input', search);
      q.addEventListener('search', search);
      q.addEventListener('keydown', function (e) {
        if (e.key === 'Enter') { e.preventDefault(); var first = picks.filter(function (p) { return !p.hidden; })[0]; if (first && q.value.trim()) $('[data-step="1"]', first).focus(); }
        if (e.key === 'Escape' && q.value) { e.preventDefault(); q.value = ''; search(); }
      });
    }
    if (clearBtn) clearBtn.addEventListener('click', function () { q.value = ''; search(); q.focus(); });

    var kindLabel = $('[data-rc-kind]', form), noteLabel = $('[data-note-label]', form), noteOpt = $('[data-note-opt]', form);
    $$('[data-lane]', form).forEach(function (r) {
      r.addEventListener('change', function () {
        lane = r.getAttribute('data-lane');
        $$('[data-lane-panel]', form).forEach(function (p) { p.hidden = p.getAttribute('data-lane-panel') !== lane; });
        var g = lane === 'group';
        kindLabel.textContent = g ? 'Group request' : 'Pickup ticket';
        lines.hidden = g; $('[data-rc-totals]', form).hidden = g;
        $$('[data-pickup-only]', form).forEach(function (f) { f.hidden = g; });
        noteLabel.textContent = g ? 'What do you need?' : 'Note for the counter';
        noteOpt.hidden = g;
        submit.textContent = g ? 'Send my group request' : 'Send my order request';
        fstatus.textContent = '';
        unsend();
        checks.forEach(function (c) { clear(c); });
        if (itemsErr) { itemsErr.hidden = true; itemsErr.textContent = ''; }
      });
    });

    var checks = [
      { id: 'o-name', err: 'o-name-err', test: function (v) { return v ? '' : 'Please add your name so the counter can call it out.'; } },
      { id: 'o-contact', err: 'o-contact-err', test: function (v) {
          if (!v) return 'Please add your email so the café can confirm the order.';
          return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v) ? '' : 'That email looks incomplete. Try name@example.com.';
        } },
      { id: 'o-phone', err: 'o-phone-err', test: function (v) {
          if (!v) return '';
          return (v.replace(/\D/g, '').length >= 7) ? '' : 'That number looks short. Add the full number, or leave this empty.';
        } },
      { id: 'o-note', err: 'o-note-err', test: function (v) {
          if (lane === 'group') return v ? '' : 'Please say what the group needs, for example coffee for 12 at 8 a.m.';
          return '';
        } }
    ];
    function clear(c) { var el = document.getElementById(c.id), er = document.getElementById(c.err); el.removeAttribute('aria-invalid'); er.hidden = true; er.textContent = ''; }
    function check(c) {
      var el = document.getElementById(c.id), er = document.getElementById(c.err);
      var msg = c.test(el.value.trim());
      el.setAttribute('aria-invalid', msg ? 'true' : 'false');
      er.hidden = !msg; er.textContent = msg;
      return !msg;
    }
    checks.forEach(function (c) {
      var el = document.getElementById(c.id);
      el.addEventListener('input', function () { if (el.getAttribute('aria-invalid') === 'true') check(c); });
    });
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var firstBad = null;
      if (!checkItems()) firstBad = q || $('[data-step="1"]', form);
      checks.forEach(function (c) { if (!check(c) && !firstBad) firstBad = document.getElementById(c.id); });
      if (firstBad) { fstatus.textContent = 'A couple of details are missing. Check the marked fields.'; firstBad.focus(); return; }
      render();
      if (form.getAttribute('action') === 'FORM_ENDPOINT') {
        stampSent();
        return;
      }
      form.submit();
    });

    /* Round 2: the ticket is "stamped" when the request goes through. The details fold away and the
       receipt restates who it is for, the pickup time, what is on it and where the reply goes.
       Nothing is sent; "Change this ticket" brings the fields back. */
    var sent = $('[data-sent]', form), sentFields = $('.rc-fields', form), sentSubmit = $('.rc-submit', form);
    function unsend() {
      if (!sent || sent.hidden) return;
      sent.hidden = true; sent.classList.remove('is-stamped');
      if (sentFields) sentFields.hidden = false;
      if (sentSubmit) sentSubmit.hidden = false;
    }
    function stampSent() {
      if (!sent) { fstatus.textContent = 'Ticket written up. The café would confirm by email. (Concept page: nothing was sent or charged.)'; return; }
      var g = lane === 'group', val = function (id) { var el = document.getElementById(id); return el ? el.value.trim() : ''; };
      var tSel = document.getElementById('o-time'), tOpt = tSel && tSel.options[tSel.selectedIndex];
      var when = tOpt ? (tOpt.getAttribute('data-tile') || tOpt.textContent) : '';
      var count = ($('[data-rc-count]', form) || {}).textContent || '0', total = ($('[data-rc-total]', form) || {}).textContent || '';
      var put = function (sel, text) { var el = $(sel, sent); if (el) el.textContent = text; };
      put('[data-sent-head]', g ? 'Request at the counter' : 'Ticket for the counter');
      put('[data-sent-when]', g ? 'Group request' : 'Pickup · ' + when);
      put('[data-sent-name]', val('o-name'));
      put('[data-sent-time]', when);
      put('[data-sent-items]', g ? 'Group or catering request, as written in your note' : count + (count === '1' ? ' item' : ' items') + ' · ' + total + ' estimate, paid at pickup');
      put('[data-sent-reply]', val('o-contact') + (val('o-phone') ? ' · ' + val('o-phone') : ''));
      var row = $('[data-sent-timerow]', sent); if (row) row.hidden = g;
      fstatus.textContent = '';
      if (sentFields) sentFields.hidden = true;
      if (sentSubmit) sentSubmit.hidden = true;
      sent.hidden = false;
      void sent.offsetWidth; sent.classList.add('is-stamped');
      try { sent.focus({ preventScroll: true }); } catch (err) { sent.focus(); }
      if (sent.scrollIntoView) sent.scrollIntoView({ block: 'nearest', behavior: reduce.matches ? 'auto' : 'smooth' });
    }
    var sentEdit = sent && $('[data-sent-edit]', sent);
    if (sentEdit) sentEdit.addEventListener('click', function () { unsend(); var n = document.getElementById('o-name'); if (n) n.focus(); });

    /* the ticket from earlier in this tab */
    var kept = null;
    try { kept = JSON.parse(sessionStorage.getItem(STORE) || 'null'); } catch (e) {}
    if (kept) picks.forEach(function (p) { var n = kept[p.getAttribute('data-item')]; if (n) setQty(p, n); });
    render();
    var withPicks = picks.filter(function (p) { return qtyOf(p) > 0; })[0];

    /* Coming from a menu item: visit.html?add=Name#order */
    var add = null;
    try { add = new URLSearchParams(location.search).get('add'); } catch (e) {}
    if (add) {
      add = add.slice(0, 80).trim();
      var key = fold(add);
      var hit = picks.filter(function (p) { return fold(p.getAttribute('data-item')) === key; })[0];
      try { history.replaceState(null, '', location.pathname + '#order'); } catch (e) {}
      if (hit) {
        setQty(hit, qtyOf(hit) + 1);
        render(hit);
        var sec = hit.closest('[data-om-sec]');
        if (sec) openSec(sec, false);
        var name = hit.getAttribute('data-item'), line = lineFor[name];
        fstatus.textContent = 'Added 1 ' + name + ' to your ticket from the menu. It now has ' + count() + (count() === 1 ? ' item.' : ' items.');
        hit.classList.add('is-flash'); if (line) line.classList.add('is-flash');
        setTimeout(function () { hit.classList.remove('is-flash'); if (lineFor[name]) lineFor[name].classList.remove('is-flash'); }, 2800);
        var narrow = window.matchMedia('(max-width: 980px)').matches;
        var go = function () {
          var target = narrow && line ? line : hit;
          target.scrollIntoView({ block: 'center', behavior: 'auto' });
        };
        /* once now, and again after load in case the browser's own jump to #order lands later */
        setTimeout(go, 30);
        if (document.readyState !== 'complete') window.addEventListener('load', function () { setTimeout(go, 60); });
      } else if (q) {
        q.value = add; search();
        fstatus.textContent = 'Couldn\u2019t find \u201c' + add + '\u201d on the board; the closest matches are shown.';
      }
    } else if (withPicks) {
      var ws = withPicks.closest('[data-om-sec]'); if (ws) openSec(ws, false);
    }
  }

  /* Round 12: the phone bar's "Order" shows how many things are on the ticket from earlier in this tab */
  function ticketCount() {
    var o = null, n = 0;
    try { o = JSON.parse(sessionStorage.getItem('shoreline-ticket-v1') || 'null'); } catch (e) {}
    if (o) Object.keys(o).forEach(function (k) { n += +o[k] || 0; });
    return n;
  }
  var utilCount = $('[data-util-count]');
  if (utilCount) { var tc = ticketCount(); if (tc) { utilCount.textContent = tc; utilCount.hidden = false; var ul = utilCount.closest('a'); if (ul) ul.setAttribute('aria-label', 'Order ahead, ' + tc + ' on your ticket'); } }

  /* Round 12: on phones the receipt is a bottom sheet. A sticky bar shows the ticket count and estimate;
     tapping it opens the ticket (lines, your details, Send). Escape, the close button or the backdrop close it.
     No JS, or wider than 760px: the receipt stays where it is. */
  var rcEl = $('.receipt'), oForm = $('form[data-order]');
  var phoneOrder = window.matchMedia('(max-width: 760px)');
  if (rcEl && oForm) {
    var bar = document.createElement('div');
    bar.className = 'tk-bar'; bar.hidden = true;
    bar.innerHTML = '<button type="button" class="tk-open" aria-haspopup="dialog" aria-controls="ticket-sheet"><span class="tk-ico" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M6 3h12v18l-2-1.5L14 21l-2-1.5L10 21l-2-1.5L6 21z"/><path d="M9 8h6M9 12h6"/></svg></span><span class="tk-txt"><b data-tk-label>View your ticket</b><span data-tk-meta>Nothing on it yet</span></span><span class="tk-go" aria-hidden="true">Open</span></button>';
    var scrim = document.createElement('div'); scrim.className = 'tk-scrim'; scrim.hidden = true;
    var shut = document.createElement('div'); shut.className = 'tk-sheet-top';
    shut.innerHTML = '<span class="tk-grip" aria-hidden="true"></span><p class="tk-title" id="ticket-sheet-title" tabindex="-1">Your pickup ticket</p><button type="button" class="tk-close">Close<span class="sr-only"> the ticket</span></button>';
    /* the scrim lives in the order section (it is isolated), so the sheet can sit above it */
    var oSec = rcEl.closest('section') || document.body;
    oSec.insertBefore(scrim, oSec.firstChild); document.body.appendChild(bar);
    var openBtn = $('.tk-open', bar), closeBtn = $('.tk-close', shut);
    var meta = $('[data-tk-meta]', bar), lab = $('[data-tk-label]', bar);
    var cnt = $('[data-rc-count]', rcEl), tot = $('[data-rc-total]', rcEl);
    function paintBar() {
      var n = cnt ? +cnt.textContent || 0 : 0;
      lab.textContent = n ? 'View your ticket (' + n + ')' : 'View your ticket';
      meta.textContent = n ? (tot ? tot.textContent + ' estimate' : '') + ', pay at pickup' : 'Nothing on it yet';
    }
    if (cnt) new MutationObserver(paintBar).observe(cnt, { childList: true, characterData: true, subtree: true });
    if (tot) new MutationObserver(paintBar).observe(tot, { childList: true, characterData: true, subtree: true });
    function setSheet(open, focus) {
      rcEl.classList.toggle('is-open', open);
      scrim.hidden = !open; doc.classList.toggle('tk-lock', open);
      openBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
      if (open) { $('#ticket-sheet-title').focus({ preventScroll: true }); }
      else if (focus !== false) openBtn.focus({ preventScroll: true });
    }
    function sheetMode(on) {
      rcEl.classList.toggle('rc-sheet', on);
      bar.hidden = !on;
      if (on) {
        rcEl.id = 'ticket-sheet'; rcEl.setAttribute('role', 'dialog'); rcEl.setAttribute('aria-labelledby', 'ticket-sheet-title');
        if (!shut.parentNode) rcEl.insertBefore(shut, rcEl.firstChild);
        paintBar(); setSheet(false, false);
      } else {
        rcEl.removeAttribute('role'); rcEl.removeAttribute('aria-labelledby');
        if (shut.parentNode) shut.parentNode.removeChild(shut);
        rcEl.classList.remove('is-open'); scrim.hidden = true; doc.classList.remove('tk-lock');
      }
    }
    openBtn.addEventListener('click', function () { setSheet(true); });
    closeBtn.addEventListener('click', function () { setSheet(false); });
    scrim.addEventListener('click', function () { setSheet(false); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && rcEl.classList.contains('is-open')) setSheet(false); });
    /* a failed Send (missing name etc.) keeps the sheet open so the marked fields are in view */
    oForm.addEventListener('submit', function () { if (rcEl.classList.contains('rc-sheet') && !rcEl.classList.contains('is-open')) setSheet(true); }, true);
    /* links that point at the ticket (#order-ticket, "Place my order") stay on the board on phones */
    sheetMode(phoneOrder.matches);
    if (phoneOrder.addEventListener) phoneOrder.addEventListener('change', function (e) { sheetMode(e.matches); });
  }

  /* Round 13: swipe rows at phone widths also work with a mouse (a narrowed desktop browser).
     Mouse/pen drag scrolls the row with a little momentum; touch keeps native scrolling.
     A drag never counts as a click. No arrow buttons (Derick's carousel rule): drag or swipe only. */
  function swipeRow(row, mq) {
    if (!row) return;
    var down = false, sx = 0, sl = 0, lastX = 0, lastT = 0, vel = 0, moved = 0, raf = 0, eatClick = false;
    function stopGlide() { if (raf) cancelAnimationFrame(raf); raf = 0; row.classList.remove('sw-drag'); }
    row.addEventListener('pointerdown', function (e) {
      if (!mq.matches || e.pointerType === 'touch' || e.button !== 0) return;
      if (row.scrollWidth <= row.clientWidth + 2) return;
      stopGlide(); down = true; moved = 0; vel = 0; sx = lastX = e.clientX; sl = row.scrollLeft; lastT = performance.now();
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
      eatClick = true; setTimeout(function () { eatClick = false; }, 0);
      var v = reduce.matches ? 0 : vel * 16, prev = performance.now();
      (function glide(t) {
        var k = Math.min(3, (t - prev) / 16); prev = t;
        if (Math.abs(v) < .4) { stopGlide(); return; }
        row.scrollLeft += v * k; v *= Math.pow(.92, k);
        raf = requestAnimationFrame(glide);
      })(prev);
    }
    row.addEventListener('pointerup', up); row.addEventListener('pointercancel', up);
    row.addEventListener('click', function (e) { if (eatClick) { e.preventDefault(); e.stopPropagation(); eatClick = false; } }, true);
    row.addEventListener('dragstart', function (e) { if (mq.matches) e.preventDefault(); });
    row.addEventListener('wheel', stopGlide, { passive: true });
  }
  var phone760 = window.matchMedia('(max-width: 760px)'), phone860 = window.matchMedia('(max-width: 860px)');
  swipeRow($('.cat-nav ul.cat-list'), phone860);
  var swipeFilm = $('.film.is-swipe');
  if (swipeFilm) swipeRow(swipeFilm, phone760);
  swipeRow($('.recipe-row'), phone760);

  /* Round 15: on a phone home page the lake photo, the walk, parking and access fold into one
     compact card, so the menu and ordering come first. Nothing is removed: the card opens it all
     in place, and any link to #walk (or a spot inside it) opens it too. Wider than 760px or no JS:
     unchanged. */
  var walkSec = $('section.walk#walk'), bleedSec = $('section.bleed');
  var phoneHome = window.matchMedia('(max-width: 760px)');
  if (walkSec && phoneHome.matches) {
    var lakeImg = bleedSec ? $('img', bleedSec) : null;
    var card = document.createElement('section');
    card.className = 'visit-fold'; card.setAttribute('aria-labelledby', 'vf-title');
    card.innerHTML = '<div class="wrap"><div class="vf-card">' +
      (lakeImg ? '<img class="vf-pic" alt="" width="400" height="400" loading="lazy" src="' + (lakeImg.currentSrc || lakeImg.src).replace('w=2000', 'w=400').replace('h=1000', 'h=400') + '">' : '') +
      '<div class="vf-txt"><h2 id="vf-title">From the lake, about 15 minutes on foot</h2>' +
      '<p>A ¾-mile walk up from Lakepoint Park. Street parking on Main, step-free and access notes.</p></div>' +
      '<button type="button" class="vf-open" aria-expanded="false" aria-controls="walk">Show the walk, parking and access<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg></button>' +
      '</div></div>';
    (bleedSec || walkSec).parentNode.insertBefore(card, bleedSec || walkSec);
    var vfBtn = $('.vf-open', card);
    function foldVisit(open, scroll) {
      doc.classList.toggle('visit-folded', !open);
      vfBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
      card.hidden = open;
      if (open) {
        window.dispatchEvent(new Event('resize'));
        if (scroll) glide(scroll === true ? (bleedSec || walkSec) : scroll, { focus: scroll !== true });
      }
    }
    vfBtn.addEventListener('click', function () { foldVisit(true, true); });
    function hashInside(h) { if (!h || h === '#') return null; var t = null; try { t = document.querySelector(h); } catch (e) {} return t && (walkSec.contains(t) || t === walkSec) ? t : null; }
    var startT = hashInside(location.hash);
    foldVisit(!!startT, false);
    if (startT) setTimeout(function () { startT.scrollIntoView({ block: 'start' }); }, 0);
    document.addEventListener('click', function (e) {
      var a = e.target.closest && e.target.closest('a[href^="#"]'); if (!a) return;
      var t = hashInside(a.getAttribute('href'));
      if (t && doc.classList.contains('visit-folded')) { e.preventDefault(); foldVisit(true, t); history.pushState(null, '', a.getAttribute('href')); }
    });
    window.addEventListener('hashchange', function () { var t = hashInside(location.hash); if (t && doc.classList.contains('visit-folded')) foldVisit(true, t); });
  }

  /* Round 17: every same-page link glides (after the page's own handlers had their say) */
  document.addEventListener('click', function (e) {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    var a = e.target.closest && e.target.closest('a[href]'); if (!a || a.target === '_blank') return;
    var url; try { url = new URL(a.href, location.href); } catch (err) { return; }
    if (url.origin !== location.origin || url.pathname.replace(/index\.html$/, '') !== location.pathname.replace(/index\.html$/, '')) return;
    if (a.classList.contains('wordmark') || url.search !== location.search) return;
    if (!url.hash || url.hash === '#') return;
    var t = null; try { t = document.getElementById(decodeURIComponent(url.hash.slice(1))); } catch (err) {}
    if (!t || !t.getClientRects().length) return;
    e.preventDefault();
    if (location.hash !== url.hash) history.pushState(null, '', url.hash);
    glide(t, { focus: true });
  });

  /* Round 17: the logo. On Home it glides to the top and puts focus on the page heading;
     on other pages it is a plain link home (with the page transition). Enter works the same. */
  var mark = $('.site-header .wordmark');
  if (mark) mark.addEventListener('click', function (e) {
    var url; try { url = new URL(mark.href, location.href); } catch (err) { return; }
    if (e.metaKey || e.ctrlKey || e.shiftKey || url.pathname.replace(/index\.html$/, '') !== location.pathname.replace(/index\.html$/, '')) return;
    e.preventDefault();
    if (location.hash) history.pushState(null, '', location.pathname + location.search);
    var h1 = $('main h1');
    glide(0, { then: function () { if (h1) { h1.setAttribute('tabindex', '-1'); h1.focus({ preventScroll: true }); } } });
  });

  /* Round 17: closing "More questions" brings the FAQ heading back into view if it has gone above */
  var faqMore = $('.faq-more'), faqSec = $('#faq');
  /* Upgrade 2026-12-12: once "More" is open, a "Fewer questions" button at the end folds them away again */
  var faqFewer = faqMore && $('.faq-fewer', faqMore);
  if (faqFewer) faqFewer.addEventListener('click', function () { faqMore.open = false; var s = $('summary', faqMore); if (s) s.focus({ preventScroll: true }); });
  if (faqMore && faqSec) faqMore.addEventListener('toggle', function () {
    faqMore.classList.toggle('is-open', faqMore.open);
    if (faqMore.open) return;
    var head = $('.faq-head', faqSec) || faqSec;
    if (head.getBoundingClientRect().top < stickyOffset() - 4) glide(head);
  });

  /* Polish round: the FAQ shows 3 questions on a phone and 5 on a desktop, the rest behind
     "More questions". The page ships with 5 + 5; on a phone questions 4 and 5 move to the
     top of the folded group (and back again if the window grows). */
  if (faqMore && window.matchMedia) {
    var faqDesk = $$('[data-faq-desk]'), faqN = $('[data-faq-more]', faqMore), faqPhone = window.matchMedia('(max-width: 700px)');
    var faqFirst = $('.faq-q:not([data-faq-desk])', faqMore);
    var faqSort = function () {
      faqDesk.forEach(function (q) {
        if (faqPhone.matches) faqMore.insertBefore(q, faqFirst);
        else faqMore.parentNode.insertBefore(q, faqMore);
      });
      if (faqN) faqN.textContent = 'More questions (' + $$('.faq-q', faqMore).length + ')';
    };
    if (faqDesk.length && faqFirst) {
      faqSort();
      if (faqPhone.addEventListener) faqPhone.addEventListener('change', faqSort);
    }
  }

  /* Polish round: the sample-review rail drags with the mouse where it scrolls sideways
     (it is a plain grid on wide screens, and a native swipe row on touch). */
  var said = $('[data-said]');
  if (said) {
    var sDown = false, sX = 0, sLeft = 0, sMoved = 0;
    said.addEventListener('pointerdown', function (e) {
      if (said.classList.contains('is-moving') || e.pointerType !== 'mouse' || e.button !== 0 || getComputedStyle(said).overflowX === 'visible' || said.scrollWidth <= said.clientWidth + 2) return;
      sDown = true; sMoved = 0; sX = e.clientX; sLeft = said.scrollLeft;
    });
    window.addEventListener('pointermove', function (e) {
      if (!sDown) return;
      var dx = e.clientX - sX; sMoved = Math.max(sMoved, Math.abs(dx));
      if (sMoved > 4) { said.classList.add('is-dragging'); said.scrollLeft = sLeft - dx; }
    });
    var sEnd = function () { if (!sDown) return; sDown = false; said.classList.remove('is-dragging'); };
    window.addEventListener('pointerup', sEnd);
    window.addEventListener('pointercancel', sEnd);
    said.addEventListener('dragstart', function (e) { e.preventDefault(); });
  }

  /* Upgrade 1: pickup time as big tappable tiles, built from the select's own options.
     The select stays in the form (same name, same values) and is what gets sent; the tiles
     only set it. No JS: the select shows as before. */
  var timeSel = document.getElementById('o-time');
  if (timeSel && timeSel.options.length) {
    var tiles = document.createElement('div');
    tiles.className = 'time-tiles'; tiles.setAttribute('role', 'group'); tiles.setAttribute('aria-labelledby', 'o-time-label');
    var timeHint = document.createElement('p'); timeHint.className = 'hint time-hint'; timeHint.setAttribute('role', 'status');
    var paintTiles = function () {
      $$('button', tiles).forEach(function (b, i) { b.setAttribute('aria-pressed', i === timeSel.selectedIndex ? 'true' : 'false'); });
      timeHint.textContent = /later/i.test(timeSel.value) ? 'Say what time in the note below.' : '';
    };
    Array.prototype.forEach.call(timeSel.options, function (o, i) {
      var b = document.createElement('button');
      b.type = 'button'; b.className = 'time-tile'; b.textContent = o.getAttribute('data-tile') || o.textContent;
      if (o.getAttribute('data-tile')) b.setAttribute('aria-label', o.textContent);
      b.addEventListener('click', function () { timeSel.selectedIndex = i; timeSel.dispatchEvent(new Event('change', { bubbles: true })); });
      tiles.appendChild(b);
    });
    timeSel.addEventListener('change', paintTiles);
    timeSel.parentNode.insertBefore(tiles, timeSel); timeSel.parentNode.insertBefore(timeHint, timeSel.nextSibling);
    timeSel.hidden = true; timeSel.parentNode.classList.add('has-tiles');
    var tl = document.getElementById('o-time-label'); if (tl) tl.removeAttribute('for');
    if (timeSel.form) timeSel.form.addEventListener('reset', function () { setTimeout(paintTiles, 0); });
    paintTiles();
  }

})();
