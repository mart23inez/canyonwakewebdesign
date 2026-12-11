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
    /* r15: on phones the order page's "Your table" bar sticks under the header too, so targets must clear it */
    var ts = $('.table-side');
    if (ts && getComputedStyle(ts).position === 'sticky' && ts.offsetWidth > window.innerWidth * .8) off += Math.min(ts.offsetHeight, 96) + 8;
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
    /* r12: the Pages menu closes with its opening motion in reverse before the details element shuts */
    var mnavT, rm = window.matchMedia('(prefers-reduced-motion: reduce)');
    var closeMnav = function () {
      if (!mnav.open || mnav.classList.contains('is-closing')) return;
      if (rm.matches) { mnav.open = false; return; }
      mnav.classList.add('is-closing');
      mnavT = setTimeout(function () { mnav.open = false; mnav.classList.remove('is-closing'); }, 260);
    };
    window.__closeMnav = closeMnav;
    $('summary', mnav).addEventListener('click', function (e) { if (mnav.open) { e.preventDefault(); closeMnav(); } });
    document.addEventListener('click', function (e) { if (mnav.open && !mnav.contains(e.target)) closeMnav(); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && mnav.open) { closeMnav(); $('summary', mnav).focus(); } });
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
  /* Home: three ways. Three fixed cards; only the photos inside them cross-fade (CSS).
     Derick's carousel rule (round 7): no pause button. The fade holds itself while a pointer is over the cards,
     while anything inside has focus, and for a few seconds after a touch; reduced motion keeps the photos still. */
  var gal = $('[data-gal]');
  if (gal) {
    if (!reduce.matches) gal.classList.add('is-fading');
    var holdT = 0, hold = function (on) { clearTimeout(holdT); gal.classList.toggle('is-paused', on); };
    gal.addEventListener('pointerenter', function (e) { if (e.pointerType !== 'touch') hold(true); });
    gal.addEventListener('pointerleave', function (e) { if (e.pointerType !== 'touch' && !gal.contains(document.activeElement)) hold(false); });
    gal.addEventListener('focusin', function () { hold(true); });
    gal.addEventListener('focusout', function () { setTimeout(function () { if (!gal.contains(document.activeElement) && !gal.matches(':hover')) hold(false); }, 0); });
    gal.addEventListener('touchstart', function () { hold(true); holdT = setTimeout(function () { hold(false); }, 5000); }, { passive: true });
  }
  /* Derick's carousel rule: any row that scrolls drags with a mouse (with momentum) as well as a thumb */
  swipeRow($('.dishes-grid'), { matches: true });
  swipeRow($('.cat-nav .cat-list'), tablet);
  /* round 7 (item 27): the review slips drag with a mouse whenever they scroll; a thumb keeps native swiping */
  swipeRow($('.comandas'), { matches: true });
  /* round 8 (item 4): every sample slip, the two corner ones included, is one ticket size: the width of a slip in the
     row and the height of the tallest slip, measured from the real text so nothing is cut */
  (function () {
    var row = $('.comandas'); if (!row) return;
    var wide = window.matchMedia('(min-width: 1081px)');
    var fit = function () {
      var root = $('#resenas');
      ['--slip-h', '--slip-w', '--slip-l', '--slip-r'].forEach(function (k) { root.style.removeProperty(k); });
      if (!wide.matches) return;
      var row5 = $$('.comanda:not(.comanda--corner)', row), all = $$('.comanda figure', row);
      var h = Math.max.apply(null, all.map(function (f) { return f.offsetHeight; }));
      root.style.setProperty('--slip-h', h + 'px');
      if (row5[0]) root.style.setProperty('--slip-w', row5[0].offsetWidth + 'px');
      /* round 9 (item 3): Mesa 1 hangs over the gap between Mesa 3 and Mesa 4, Mesa 9 over the gap between Mesa 6 and
         Mesa 7, so both corners sit the same distance in from their sides */
      if (row5.length >= 5) {
        var box = row.closest('.wrap').getBoundingClientRect(), w = row5[0].offsetWidth;
        var gapL = (row5[0].getBoundingClientRect().right + row5[1].getBoundingClientRect().left) / 2 - box.left;
        var gapR = box.right - (row5[3].getBoundingClientRect().right + row5[4].getBoundingClientRect().left) / 2;
        root.style.setProperty('--slip-l', Math.round(gapL - w / 2) + 'px');
        root.style.setProperty('--slip-r', Math.round(gapR - w / 2) + 'px');
      }
    };
    fit(); window.addEventListener('resize', fit, { passive: true });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(fit);
  })();

  /* round 9 (item 1): photos start loading and decoding about one screen and a half before they scroll in, so a section
     of framed photos is ready when it arrives instead of decoding while you scroll through it */
  (function () {
    if (!('IntersectionObserver' in window)) return;
    var lazy = $$('img[loading="lazy"]'); if (!lazy.length) return;
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (!e.isIntersecting) return;
        var img = e.target; io.unobserve(img);
        img.loading = 'eager';
        if (img.decode) img.decode().catch(function () {});
      });
    }, { rootMargin: '0px 0px 1400px 0px' });
    lazy.forEach(function (img) { io.observe(img); });
  })();

  /* round 7 (items 30, 32): sticky bars sit under the header's real painted edge (logo wrap + tile band), not a guessed height */
  (function () {
    var hdr = $('.site-header'); if (!hdr) return;
    var set = function () { document.documentElement.style.setProperty('--hdr-vis', Math.round(hdr.getBoundingClientRect().height + 12) + 'px'); };
    set(); window.addEventListener('resize', set, { passive: true });
    if (window.ResizeObserver) new ResizeObserver(set).observe(hdr);
  })();

  /* round 7 (item 37): the FAQ shows five questions, then a button opens the rest */
  (function () {
    var list = $('.faq-list'); if (!list) return;
    var show = window.matchMedia('(max-width: 760px)').matches ? 3 : 5;  /* round 8: three on phones (Derick's rule, all sites) */
    var qs = $$('.faq-q', list); if (qs.length <= show) return;
    var rest = qs.slice(show);
    rest.forEach(function (q) { q.hidden = true; });
    var b = document.createElement('button');
    b.type = 'button'; b.className = 'faq-more'; b.setAttribute('aria-expanded', 'false');
    b.innerHTML = 'More questions <small>(' + rest.length + ' more)</small>';
    list.appendChild(b);
    b.addEventListener('click', function () {
      rest.forEach(function (q) { q.hidden = false; });
      b.hidden = true; b.setAttribute('aria-expanded', 'true');
      var f = rest[0].querySelector('summary'); if (f) f.focus({ preventScroll: true });
    });
    if (location.hash && rest.some(function (q) { return q.id && '#' + q.id === location.hash; })) b.click();
  })();
  var catList = $('.cat-nav .cat-list');
  if (catList) {
    var catEnd = function () { catList.parentNode.classList.toggle('is-end', catList.scrollLeft + catList.clientWidth >= catList.scrollWidth - 4); };
    catList.addEventListener('scroll', catEnd, { passive: true }); window.addEventListener('resize', catEnd); catEnd();
  }

  /* ---------- the order store (menu lines), shared by Menu and Order ---------- */
  var KEY = 'mesa-larga-order';
  function load() { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } }
  function save(o) { try { localStorage.setItem(KEY, JSON.stringify(o)); } catch (e) {} paintCounts(); }
  function lineCount(o) { var n = 0; Object.keys(o).forEach(function (k) { n += o[k].q; }); return n; }
  function paintCounts() {
    var n = lineCount(load());
    $$('[data-order-count]').forEach(function (b) { b.textContent = n; b.hidden = !n; });
    var pn = $('[data-pill-n]'), ps = $('[data-pill-sub]');
    if (pn) { var pill = pn.closest('[data-order-pill]'); if (pill) pill.classList.toggle('has-items', n > 0); document.documentElement.classList.toggle('has-order', n > 0); pn.textContent = n; ps.textContent = n ? (n === 1 ? '1 dish, ready to send' : n + ' dishes, ready to send') : 'Nothing added yet'; }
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
  /* once a dish is in, its Add button becomes a stepper: minus on the left, the count, plus on the right */
  function stepperFor(b) {
    var st = b.nextElementSibling;
    if (st && st.classList.contains('qstep')) return st;
    var n = esc(b.dataset.name);
    b.insertAdjacentHTML('afterend', '<span class="qstep" role="group" aria-label="' + n + ' on your order" hidden>' +
      '<button type="button" data-d="-1" aria-label="One fewer ' + n + '"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8h10"/></svg></button>' +
      '<output aria-live="polite"></output>' +
      '<button type="button" data-d="1" aria-label="One more ' + n + '"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 3v10M3 8h10"/></svg></button></span>');
    return b.nextElementSibling;
  }
  function paintAdds() {
    var o = load();
    $$('.add[data-add]').forEach(function (b) {
      var l = o[b.dataset.add], st = stepperFor(b);
      b.hidden = !!l; st.hidden = !l;
      $('output', st).textContent = l ? l.q : '';
      $('[data-d="1"]', st).disabled = !!l && l.q >= 30;
    });
  }
  if ($('.add[data-add]')) {
    paintAdds();
    document.addEventListener('click', function (e) {
      var b = e.target.closest && e.target.closest('.add[data-add], .qstep [data-d]'); if (!b) return;
      var add = b.classList.contains('add') ? b : b.closest('.qstep').previousElementSibling;
      var o = load(), id = add.dataset.add, d = b.dataset.d ? +b.dataset.d : 1;
      o[id] = o[id] || { name: add.dataset.name, q: 0 };
      o[id].q = Math.min(30, o[id].q + d);
      var left = o[id].q;
      if (left < 1) delete o[id];
      save(o); paintAdds();
      /* keep focus on the control in use; when the last one is taken off, focus returns to Add */
      if (left < 1) { add.focus(); showToast(add.dataset.name + ' taken off your order'); }
      else { $('[data-d="' + (d < 0 ? -1 : 1) + '"]', add.nextElementSibling).focus(); showToast(add.dataset.name + (left > 1 ? ' ×' + left : '') + (d < 0 ? ' on your order' : ' added to your order')); }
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
      secs.forEach(function (s) { if (s && !s.hidden && s.getBoundingClientRect().top < line) cur = s; });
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

  var setScrolled = function () { document.documentElement.classList.toggle('is-scrolled', window.scrollY > 40); };
  window.addEventListener('scroll', setScrolled, { passive: true }); setScrolled();

  /* ---------- the table: one renderer for the Home preview and the Order page ---------- */
  /* drawn for this site: chair, place setting, molcajete, vitrolero, tortilla basket, sombrero, chiles, dessert plate */
  if ($('.table-scene')) document.body.insertAdjacentHTML('afterbegin', '<svg width="0" height="0" style="position:absolute" aria-hidden="true" focusable="false"><defs><radialGradient id="ts-depth" cx=".42" cy=".38" r=".62"><stop offset="0" stop-color="#fff" stop-opacity=".22"/><stop offset=".55" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#1A0B04" stop-opacity=".38"/></radialGradient><symbol id="ts-chair" viewBox="0 0 60 46"><rect x="3" y="1" width="54" height="11" rx="5" fill="#5B361D"/><rect x="6" y="3.5" width="48" height="3" rx="1.5" fill="#A86E3C"/><circle cx="30" cy="6.5" r="3" fill="#C59A55"/><circle cx="30" cy="6.5" r="1.2" fill="#A44A3B"/><circle cx="17" cy="6.5" r="1.6" fill="#4A6788"/><circle cx="43" cy="6.5" r="1.6" fill="#4A6788"/><rect x="7" y="12" width="46" height="32" rx="5" fill="#5B361D"/><rect x="11" y="15" width="38" height="26" rx="3" fill="#D3A55E"/><path d="M11 18.5h38M11 22h38M11 25.5h38M11 29h38M11 32.5h38M11 36h38" stroke="#A87A3C" stroke-width="1.1"/><path d="M15 15v26M21 15v26M27 15v26M33 15v26M39 15v26M45 15v26" stroke="#EBC88A" stroke-width=".7" opacity=".55"/></symbol><symbol id="ts-set" viewBox="0 0 80 64"><rect x="5" y="20" width="18" height="38" rx="1.5" fill="#A44A3B"/><rect x="5" y="20" width="18" height="38" rx="1.5" fill="url(#ts-depth)"/><path d="M5 25h18M5 53h18" stroke="#DFC48F" stroke-width="1.6"/><path d="M5 27.5h18" stroke="#4A6788" stroke-width="1"/><path d="M11.5 22v8M14 22v8M16.5 22v8" stroke="#C9CED2" stroke-width="1.2" stroke-linecap="round"/><path d="M11 29q3 3.4 6 0" fill="none" stroke="#C9CED2" stroke-width="1.5"/><path d="M14 31v24" stroke="#9AA2A7" stroke-width="2.6" stroke-linecap="round"/><path d="M13.4 33v20" stroke="#fff" stroke-opacity=".5" stroke-width=".7"/><circle cx="41" cy="38" r="18.5" fill="#2A170B" opacity=".18" transform="translate(1.2 2)"/><circle cx="41" cy="38" r="18.5" fill="#F2E9D5" stroke="#33486A" stroke-width="2.6"/><circle cx="56.6" cy="38.0" r="1" fill="#33486A"/><circle cx="54.5" cy="45.8" r="1" fill="#33486A"/><circle cx="48.8" cy="51.5" r="1" fill="#33486A"/><circle cx="41.0" cy="53.6" r="1" fill="#33486A"/><circle cx="33.2" cy="51.5" r="1" fill="#33486A"/><circle cx="27.5" cy="45.8" r="1" fill="#33486A"/><circle cx="25.4" cy="38.0" r="1" fill="#33486A"/><circle cx="27.5" cy="30.2" r="1" fill="#33486A"/><circle cx="33.2" cy="24.5" r="1" fill="#33486A"/><circle cx="41.0" cy="22.4" r="1" fill="#33486A"/><circle cx="48.8" cy="24.5" r="1" fill="#33486A"/><circle cx="54.5" cy="30.2" r="1" fill="#33486A"/><circle cx="41" cy="38" r="12.5" fill="none" stroke="#C59A55" stroke-width=".9"/><circle cx="41" cy="38" r="11.4" fill="#F7EEDB"/><path d="M33.5 32a10 10 0 0 1 8-4.8" stroke="#fff" stroke-width="2" fill="none" stroke-linecap="round" opacity=".85"/><path d="M66 21c3 1.5 3.4 9 0 13v1" fill="#DDE1E3" stroke="#9AA2A7" stroke-width="1"/><path d="M66 34.5v20" stroke="#5B361D" stroke-width="3" stroke-linecap="round"/><circle cx="66" cy="42" r=".7" fill="#C59A55"/><circle cx="66" cy="48" r=".7" fill="#C59A55"/><circle cx="68" cy="10" r="7.5" fill="#DCE6E4" fill-opacity=".55" stroke="#8FA39E" stroke-width="1.4"/><circle cx="68" cy="10" r="5.2" fill="#E8F0EE" fill-opacity=".7"/><path d="M63.8 7.4a5 5 0 0 1 3.2-2.6" stroke="#fff" stroke-width="1.4" fill="none" stroke-linecap="round"/></symbol><symbol id="ts-molca" viewBox="0 0 64 64"><ellipse cx="33.5" cy="35" rx="29" ry="28" fill="#2A170B" opacity=".25"/><circle cx="32" cy="32" r="29" fill="#8E4A28"/><circle cx="32" cy="32" r="27.2" fill="none" stroke="#B9703F" stroke-width="2"/><circle cx="32" cy="32" r="24" fill="#5E2F17"/><circle cx="57.6" cy="32.0" r=".9" fill="#E8D9BC" opacity=".85"/><circle cx="56.1" cy="40.8" r=".9" fill="#E8D9BC" opacity=".85"/><circle cx="51.6" cy="48.5" r=".9" fill="#E8D9BC" opacity=".85"/><circle cx="44.8" cy="54.2" r=".9" fill="#E8D9BC" opacity=".85"/><circle cx="36.4" cy="57.2" r=".9" fill="#E8D9BC" opacity=".85"/><circle cx="27.6" cy="57.2" r=".9" fill="#E8D9BC" opacity=".85"/><circle cx="19.2" cy="54.2" r=".9" fill="#E8D9BC" opacity=".85"/><circle cx="12.4" cy="48.5" r=".9" fill="#E8D9BC" opacity=".85"/><circle cx="7.9" cy="40.8" r=".9" fill="#E8D9BC" opacity=".85"/><circle cx="6.4" cy="32.0" r=".9" fill="#E8D9BC" opacity=".85"/><circle cx="7.9" cy="23.2" r=".9" fill="#E8D9BC" opacity=".85"/><circle cx="12.4" cy="15.5" r=".9" fill="#E8D9BC" opacity=".85"/><circle cx="19.2" cy="9.8" r=".9" fill="#E8D9BC" opacity=".85"/><circle cx="27.6" cy="6.8" r=".9" fill="#E8D9BC" opacity=".85"/><circle cx="36.4" cy="6.8" r=".9" fill="#E8D9BC" opacity=".85"/><circle cx="44.8" cy="9.8" r=".9" fill="#E8D9BC" opacity=".85"/><circle cx="51.6" cy="15.5" r=".9" fill="#E8D9BC" opacity=".85"/><circle cx="56.1" cy="23.2" r=".9" fill="#E8D9BC" opacity=".85"/><circle cx="32" cy="32" r="20.5" style="fill:var(--c,#B0553F)"/><circle cx="32" cy="32" r="20.5" fill="url(#ts-depth)"/><circle cx="26" cy="27" r="1.6" fill="#ECE3CE" opacity="0.55"/><circle cx="37" cy="36" r="1.8" fill="#3F6450" opacity="0.6"/><circle cx="30" cy="39" r="1.3" fill="#ECE3CE" opacity="0.5"/><circle cx="38" cy="26" r="1.4" fill="#3F6450" opacity="0.5"/><circle cx="24" cy="35" r="1.2" fill="#2A170B" opacity="0.25"/><circle cx="41" cy="31" r="1.1" fill="#ECE3CE" opacity="0.45"/><circle cx="33" cy="30" r="1.5" fill="#2A170B" opacity="0.2"/><circle cx="28" cy="44" r="1.2" fill="#3F6450" opacity="0.45"/><ellipse cx="26" cy="24" rx="6" ry="3.2" fill="#fff" opacity=".22" transform="rotate(-30 26 24)"/><path d="M40 30 L60 6" stroke="#8A5A33" stroke-width="4" stroke-linecap="round"/><path d="M41 29 L60 7" stroke="#B48549" stroke-width="1.4" stroke-linecap="round"/><ellipse cx="38" cy="33" rx="5.6" ry="4" fill="#A06C3E" transform="rotate(-50 38 33)"/></symbol><symbol id="ts-jug" viewBox="0 0 72 72"><ellipse cx="38" cy="39" rx="34" ry="33" fill="#2A170B" opacity=".22"/><circle cx="36" cy="36" r="34" fill="#E2E8E4" fill-opacity=".55" stroke="#93A6A2" stroke-width="2.6"/><circle cx="36" cy="36" r="30.5" fill="none" stroke="#fff" stroke-opacity=".6" stroke-width="1.6"/><circle cx="36" cy="36" r="28" style="fill:var(--c,#E9DFC8)"/><circle cx="36" cy="36" r="28" fill="url(#ts-depth)"/><circle cx="24" cy="44" r=".9" fill="#7A4E2A" opacity=".45"/><circle cx="30" cy="22" r=".9" fill="#7A4E2A" opacity=".45"/><circle cx="45" cy="26" r=".9" fill="#7A4E2A" opacity=".45"/><circle cx="40" cy="50" r=".9" fill="#7A4E2A" opacity=".45"/><circle cx="20" cy="32" r=".9" fill="#7A4E2A" opacity=".45"/><circle cx="50" cy="40" r=".9" fill="#7A4E2A" opacity=".45"/><circle cx="33" cy="34" r=".9" fill="#7A4E2A" opacity=".45"/><rect x="18.5" y="21.5" width="11" height="11" rx="2.6" fill="#fff" fill-opacity=".5" stroke="#fff" stroke-opacity=".85" stroke-width="1" transform="rotate(12 24 27)"/><rect x="36.5" y="16.5" width="11" height="11" rx="2.6" fill="#fff" fill-opacity=".5" stroke="#fff" stroke-opacity=".85" stroke-width="1" transform="rotate(-16 42 22)"/><rect x="21.5" y="40.5" width="11" height="11" rx="2.6" fill="#fff" fill-opacity=".5" stroke="#fff" stroke-opacity=".85" stroke-width="1" transform="rotate(24 27 46)"/><path d="M13 30 A24 24 0 0 1 30 12" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round" opacity=".75"/><circle cx="46" cy="44" r="7.5" fill="#C9CED2" stroke="#7E868B" stroke-width="1.4"/><circle cx="46" cy="44" r="5" style="fill:var(--c,#E9DFC8)" opacity=".8"/><path d="M51 49 L69 67" stroke="#7E868B" stroke-width="3.4" stroke-linecap="round"/><path d="M52 48 L68 64" stroke="#E2E5E7" stroke-width="1" stroke-linecap="round"/></symbol><symbol id="ts-basket" viewBox="0 0 90 90"><ellipse cx="47" cy="50" rx="42" ry="40" fill="#2A170B" opacity=".25"/><circle cx="45" cy="45" r="43" fill="#6A4220"/><circle cx="45" cy="45" r="40.5" fill="#B48549"/><path d="M57.0 45.0 L85.0 45.0" stroke="#86592C" stroke-width="1" stroke-opacity=".6"/><path d="M56.6 48.1 L83.6 55.4" stroke="#86592C" stroke-width="1" stroke-opacity=".6"/><path d="M55.4 51.0 L79.6 65.0" stroke="#86592C" stroke-width="1" stroke-opacity=".6"/><path d="M53.5 53.5 L73.3 73.3" stroke="#86592C" stroke-width="1" stroke-opacity=".6"/><path d="M51.0 55.4 L65.0 79.6" stroke="#86592C" stroke-width="1" stroke-opacity=".6"/><path d="M48.1 56.6 L55.4 83.6" stroke="#86592C" stroke-width="1" stroke-opacity=".6"/><path d="M45.0 57.0 L45.0 85.0" stroke="#86592C" stroke-width="1" stroke-opacity=".6"/><path d="M41.9 56.6 L34.6 83.6" stroke="#86592C" stroke-width="1" stroke-opacity=".6"/><path d="M39.0 55.4 L25.0 79.6" stroke="#86592C" stroke-width="1" stroke-opacity=".6"/><path d="M36.5 53.5 L16.7 73.3" stroke="#86592C" stroke-width="1" stroke-opacity=".6"/><path d="M34.6 51.0 L10.4 65.0" stroke="#86592C" stroke-width="1" stroke-opacity=".6"/><path d="M33.4 48.1 L6.4 55.4" stroke="#86592C" stroke-width="1" stroke-opacity=".6"/><path d="M33.0 45.0 L5.0 45.0" stroke="#86592C" stroke-width="1" stroke-opacity=".6"/><path d="M33.4 41.9 L6.4 34.6" stroke="#86592C" stroke-width="1" stroke-opacity=".6"/><path d="M34.6 39.0 L10.4 25.0" stroke="#86592C" stroke-width="1" stroke-opacity=".6"/><path d="M36.5 36.5 L16.7 16.7" stroke="#86592C" stroke-width="1" stroke-opacity=".6"/><path d="M39.0 34.6 L25.0 10.4" stroke="#86592C" stroke-width="1" stroke-opacity=".6"/><path d="M41.9 33.4 L34.6 6.4" stroke="#86592C" stroke-width="1" stroke-opacity=".6"/><path d="M45.0 33.0 L45.0 5.0" stroke="#86592C" stroke-width="1" stroke-opacity=".6"/><path d="M48.1 33.4 L55.4 6.4" stroke="#86592C" stroke-width="1" stroke-opacity=".6"/><path d="M51.0 34.6 L65.0 10.4" stroke="#86592C" stroke-width="1" stroke-opacity=".6"/><path d="M53.5 36.5 L73.3 16.7" stroke="#86592C" stroke-width="1" stroke-opacity=".6"/><path d="M55.4 39.0 L79.6 25.0" stroke="#86592C" stroke-width="1" stroke-opacity=".6"/><path d="M56.6 41.9 L83.6 34.6" stroke="#86592C" stroke-width="1" stroke-opacity=".6"/><circle cx="45" cy="45" r="38" fill="none" stroke="#D3A86A" stroke-width="3" stroke-dasharray="4 2.6" stroke-dashoffset="0"/><circle cx="45" cy="45" r="34.5" fill="none" stroke="#946634" stroke-width="3" stroke-dasharray="4 2.6" stroke-dashoffset="3"/><circle cx="45" cy="45" r="31" fill="none" stroke="#D3A86A" stroke-width="3" stroke-dasharray="4 2.6" stroke-dashoffset="0"/><circle cx="45" cy="45" r="27.5" fill="none" stroke="#946634" stroke-width="3" stroke-dasharray="4 2.6" stroke-dashoffset="3"/><circle cx="45" cy="45" r="25" fill="#D9BD86"/><ellipse cx="44" cy="44" rx="23.5" ry="23" fill="#EBD5A3"/><circle cx="45" cy="45" r="22.5" fill="none" stroke="#D2B47A" stroke-width="1.4"/><circle cx="36" cy="36" r="2.2" fill="#A4793F" opacity=".55"/><circle cx="50" cy="34" r="1.6" fill="#A4793F" opacity=".55"/><circle cx="40" cy="48" r="1.4" fill="#A4793F" opacity=".55"/><circle cx="55" cy="45" r="2" fill="#A4793F" opacity=".55"/><circle cx="31" cy="44" r="1.2" fill="#A4793F" opacity=".55"/><circle cx="47" cy="41" r="1.1" fill="#A4793F" opacity=".55"/><path d="M8 50 Q24 40 44 47 Q64 54 84 42 L83 60 Q72 82 46 87 Q20 84 9 66 Z" fill="#ECE3CE"/><path d="M8 50 Q24 40 44 47 Q64 54 84 42" fill="none" stroke="#A44A3B" stroke-width="2.4" stroke-dasharray="2.4 1.6"/><path d="M11 55 Q26 46 44 52 Q63 58 82 48" fill="none" stroke="#4A6788" stroke-width="1.3"/><path d="M30 54 Q34 68 30 82 M58 56 Q55 70 60 82" fill="none" stroke="#D6CAB0" stroke-width="2"/><ellipse cx="22" cy="59.8" rx="1.5" ry="2.8" fill="#A44A3B" transform="rotate(0 22 63)"/><ellipse cx="22" cy="59.8" rx="1.5" ry="2.8" fill="#A44A3B" transform="rotate(60 22 63)"/><ellipse cx="22" cy="59.8" rx="1.5" ry="2.8" fill="#A44A3B" transform="rotate(120 22 63)"/><ellipse cx="22" cy="59.8" rx="1.5" ry="2.8" fill="#A44A3B" transform="rotate(180 22 63)"/><ellipse cx="22" cy="59.8" rx="1.5" ry="2.8" fill="#A44A3B" transform="rotate(240 22 63)"/><ellipse cx="22" cy="59.8" rx="1.5" ry="2.8" fill="#A44A3B" transform="rotate(300 22 63)"/><circle cx="22" cy="63" r="1.4" fill="#ECE3CE"/><ellipse cx="44" cy="62.8" rx="1.5" ry="2.8" fill="#4A6788" transform="rotate(0 44 66)"/><ellipse cx="44" cy="62.8" rx="1.5" ry="2.8" fill="#4A6788" transform="rotate(60 44 66)"/><ellipse cx="44" cy="62.8" rx="1.5" ry="2.8" fill="#4A6788" transform="rotate(120 44 66)"/><ellipse cx="44" cy="62.8" rx="1.5" ry="2.8" fill="#4A6788" transform="rotate(180 44 66)"/><ellipse cx="44" cy="62.8" rx="1.5" ry="2.8" fill="#4A6788" transform="rotate(240 44 66)"/><ellipse cx="44" cy="62.8" rx="1.5" ry="2.8" fill="#4A6788" transform="rotate(300 44 66)"/><circle cx="44" cy="66" r="1.4" fill="#ECE3CE"/><ellipse cx="66" cy="58.8" rx="1.5" ry="2.8" fill="#C59A55" transform="rotate(0 66 62)"/><ellipse cx="66" cy="58.8" rx="1.5" ry="2.8" fill="#C59A55" transform="rotate(60 66 62)"/><ellipse cx="66" cy="58.8" rx="1.5" ry="2.8" fill="#C59A55" transform="rotate(120 66 62)"/><ellipse cx="66" cy="58.8" rx="1.5" ry="2.8" fill="#C59A55" transform="rotate(180 66 62)"/><ellipse cx="66" cy="58.8" rx="1.5" ry="2.8" fill="#C59A55" transform="rotate(240 66 62)"/><ellipse cx="66" cy="58.8" rx="1.5" ry="2.8" fill="#C59A55" transform="rotate(300 66 62)"/><circle cx="66" cy="62" r="1.4" fill="#ECE3CE"/><path d="M46 87 Q70 82 83 60" fill="none" stroke="#B9AD94" stroke-width="1.4"/></symbol><symbol id="ts-hat" viewBox="0 0 160 160"><defs><radialGradient id="ts-brim" cx=".42" cy=".4" r=".7"><stop offset="0" stop-color="#E6CB8E"/><stop offset=".7" stop-color="#C9A35E"/><stop offset="1" stop-color="#8E6A2E"/></radialGradient><linearGradient id="ts-crown" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#EFD9A2"/><stop offset=".45" stop-color="#D2AE68"/><stop offset="1" stop-color="#8A6428"/></linearGradient><pattern id="ts-straw" width="6" height="4" patternUnits="userSpaceOnUse"><path d="M0 2h6" stroke="#8E6A2E" stroke-opacity=".35" stroke-width=".8"/><path d="M3 0v4" stroke="#fff" stroke-opacity=".12"/></pattern></defs><ellipse cx="82" cy="112" rx="74" ry="30" fill="#1A0C06" opacity=".32"/><ellipse cx="80" cy="102" rx="74" ry="32" fill="url(#ts-brim)"/><ellipse cx="80" cy="102" rx="74" ry="32" fill="url(#ts-straw)"/><ellipse cx="80" cy="102" rx="66" ry="27" fill="none" stroke="#8E6A2E" stroke-opacity=".35" stroke-width="1"/><ellipse cx="80" cy="102" rx="56" ry="22" fill="none" stroke="#8E6A2E" stroke-opacity=".3" stroke-width="1"/><path d="M6 102a74 32 0 0 0 148 0a74 36 0 0 1 -148 0z" fill="#A9813F"/><path d="M8 100a72 30 0 0 1 144 0" fill="none" stroke="#F4E2B4" stroke-width="2.4" stroke-opacity=".8"/><ellipse cx="80" cy="103" rx="71" ry="30.5" fill="none" stroke="#A44A3B" stroke-width="2.2" stroke-dasharray="5 3"/><ellipse cx="90" cy="104" rx="34" ry="14" fill="#5A3E16" opacity=".35"/><path d="M50 100c-2-22 4-46 12-58 6-9 12-13 18-13s12 4 18 13c8 12 14 36 12 58-8 5-18 7-30 7s-22-2-30-7z" fill="url(#ts-crown)"/><path d="M50 100c-2-22 4-46 12-58 6-9 12-13 18-13s12 4 18 13c8 12 14 36 12 58-8 5-18 7-30 7s-22-2-30-7z" fill="url(#ts-straw)"/><path d="M62 46c-6 12-9 30-8 48" stroke="#fff" stroke-opacity=".35" stroke-width="4" fill="none" stroke-linecap="round"/><path d="M80 30c-2 4-4 14-4 20" stroke="#6E4E1E" stroke-opacity=".4" stroke-width="2" fill="none"/><path d="M51 88c8 5 18 7 29 7s21-2 29-7l1 10c-8 5-18 7-30 7s-22-2-30-7z" fill="#8B3527"/><path d="M51.5 92c8 4.6 18 6.4 28.5 6.4s20.5-1.8 28.5-6.4" fill="none" stroke="#5A7C5F" stroke-width="2.2"/><path d="M51.6 95c8 4.4 18 6 28.4 6s20.4-1.6 28.4-6" fill="none" stroke="#C59A55" stroke-width="1.2" stroke-dasharray="3 2"/></symbol><symbol id="ts-chiles" viewBox="0 0 120 70"><g transform="translate(30 30) rotate(-30)"><path d="M0 -14c6 0 9 5 8 11-1 9-9 17-20 19-2 .4-3-2-1-3 7-4 9-11 7-17-1-6 1-10 6-10z" fill="#A44A3B" stroke="#7A1A12" stroke-width="1.4"/><path d="M-2 -13c0-4 3-6 7-6" fill="none" stroke="#2F5A3F" stroke-width="2.6" stroke-linecap="round"/><path d="M-4 -8c-1 4-1 8 0 11" stroke="#fff" stroke-opacity=".45" stroke-width="2" fill="none" stroke-linecap="round"/></g><g transform="translate(52 38) rotate(10)"><path d="M0 -14c6 0 9 5 8 11-1 9-9 17-20 19-2 .4-3-2-1-3 7-4 9-11 7-17-1-6 1-10 6-10z" fill="#56723F" stroke="#23451A" stroke-width="1.4"/><path d="M-2 -13c0-4 3-6 7-6" fill="none" stroke="#2F5A3F" stroke-width="2.6" stroke-linecap="round"/><path d="M-4 -8c-1 4-1 8 0 11" stroke="#fff" stroke-opacity=".45" stroke-width="2" fill="none" stroke-linecap="round"/></g><g transform="translate(72 26) rotate(40)"><path d="M0 -14c6 0 9 5 8 11-1 9-9 17-20 19-2 .4-3-2-1-3 7-4 9-11 7-17-1-6 1-10 6-10z" fill="#93392A" stroke="#6E140E" stroke-width="1.4"/><path d="M-2 -13c0-4 3-6 7-6" fill="none" stroke="#2F5A3F" stroke-width="2.6" stroke-linecap="round"/><path d="M-4 -8c-1 4-1 8 0 11" stroke="#fff" stroke-opacity=".45" stroke-width="2" fill="none" stroke-linecap="round"/></g><circle cx="96" cy="46" r="13" fill="#5E7A3A"/><circle cx="96" cy="46" r="10.8" fill="#C9D6A2"/><path d="M96 46 L96.0 36.0" stroke="#A9C96A" stroke-width="1.2"/><path d="M96 46 L103.1 38.9" stroke="#A9C96A" stroke-width="1.2"/><path d="M96 46 L106.0 46.0" stroke="#A9C96A" stroke-width="1.2"/><path d="M96 46 L103.1 53.1" stroke="#A9C96A" stroke-width="1.2"/><path d="M96 46 L96.0 56.0" stroke="#A9C96A" stroke-width="1.2"/><path d="M96 46 L88.9 53.1" stroke="#A9C96A" stroke-width="1.2"/><path d="M96 46 L86.0 46.0" stroke="#A9C96A" stroke-width="1.2"/><path d="M96 46 L88.9 38.9" stroke="#A9C96A" stroke-width="1.2"/><circle cx="96" cy="46" r="1.6" fill="#F4F8E2"/><circle cx="16" cy="56" r="10" fill="#5E7A3A"/><circle cx="16" cy="56" r="7.8" fill="#C9D6A2"/><path d="M16 56 L16.0 49.0" stroke="#A9C96A" stroke-width="1.2"/><path d="M16 56 L20.9 51.1" stroke="#A9C96A" stroke-width="1.2"/><path d="M16 56 L23.0 56.0" stroke="#A9C96A" stroke-width="1.2"/><path d="M16 56 L20.9 60.9" stroke="#A9C96A" stroke-width="1.2"/><path d="M16 56 L16.0 63.0" stroke="#A9C96A" stroke-width="1.2"/><path d="M16 56 L11.1 60.9" stroke="#A9C96A" stroke-width="1.2"/><path d="M16 56 L9.0 56.0" stroke="#A9C96A" stroke-width="1.2"/><path d="M16 56 L11.1 51.1" stroke="#A9C96A" stroke-width="1.2"/><circle cx="16" cy="56" r="1.6" fill="#F4F8E2"/></symbol><symbol id="ts-dessert" viewBox="0 0 74 74"><circle cx="37" cy="37" r="34" fill="#F2E9D5" stroke="#33486A" stroke-width="3"/><circle cx="37.0" cy="8.0" r="1.3" fill="#33486A"/><circle cx="49.6" cy="10.9" r="1.3" fill="#33486A"/><circle cx="59.7" cy="18.9" r="1.3" fill="#33486A"/><circle cx="65.3" cy="30.5" r="1.3" fill="#33486A"/><circle cx="65.3" cy="43.5" r="1.3" fill="#33486A"/><circle cx="59.7" cy="55.1" r="1.3" fill="#33486A"/><circle cx="49.6" cy="63.1" r="1.3" fill="#33486A"/><circle cx="37.0" cy="66.0" r="1.3" fill="#33486A"/><circle cx="24.4" cy="63.1" r="1.3" fill="#33486A"/><circle cx="14.3" cy="55.1" r="1.3" fill="#33486A"/><circle cx="8.7" cy="43.5" r="1.3" fill="#33486A"/><circle cx="8.7" cy="30.5" r="1.3" fill="#33486A"/><circle cx="14.3" cy="18.9" r="1.3" fill="#33486A"/><circle cx="24.4" cy="10.9" r="1.3" fill="#33486A"/><ellipse cx="37" cy="38" rx="19" ry="16" style="fill:var(--c,#E6B566)"/><ellipse cx="32" cy="33" rx="8" ry="5" fill="#fff" opacity=".3"/></symbol></defs></svg>');
  function use(id) { return '<svg aria-hidden="true"><use href="#' + id + '"/></svg>'; }
  /* round 6: every dish on the table is drawn as itself (food.svg, one cached sprite), by pick name or menu line id */
  var FOOD_BY_NAME = {"Carne asada":"asada","Pollo asado":"pollo","Al pastor":"pastor","Carnitas":"carnitas","Birria":"birria","Chile verde":"verde","Enchiladas rojas":"enchiladas","Rajas con queso":"rajas","Arroz rojo":"arroz","Frijoles refritos":"refritos","Frijoles de la olla":"olla","Elote":"elote","Nopales":"nopales","Chips y guacamole":"chips","Corn":"corn","Flour":"flour","Corn & flour":"both","Pico de gallo":"pico","Salsa verde":"xverde","Salsa roja":"roja","Chile de árbol":"arbol","Guacamole":"guac","Crema":"crema","Onion and cilantro":"cebolla","Limes":"limes","Horchata":"horchata","Jamaica":"jamaica","Tamarindo":"tamarindo","Churros":"churros","Flan":"flan","Arroz con leche":"arrozleche","Tres leches":"tres"};
  var FOOD_BY_LINE = {"tacos-al-pastor":"pastor","tacos-carne-asada":"tacos-asada","tacos-carnitas":"tacos-carnitas","tacos-pollo-asado":"tacos-pollo","tacos-birria":"birria","tacos-pescado":"tacos-pescado","tacos-rajas-con-queso":"tacos-rajas","tacos-nopales":"tacos-nopales","platos-enchiladas-rojas":"enchiladas","platos-enchiladas-verdes":"enchiladas-verdes","platos-fajitas":"fajitas","platos-chile-relleno":"relleno","platos-carne-asada-plate":"asada-plate","platos-mole-poblano":"mole","platos-chile-verde":"verde","platos-burrito-mojado":"mojado","antojitos-guacamole-y-totopos":"chips","antojitos-nachos":"nachos","antojitos-quesadilla":"quesadilla","antojitos-elote":"elote","antojitos-tostadas-de-tinga":"tostadas","antojitos-queso-fundido":"fundido","caldos-pozole-rojo":"pozole","caldos-caldo-de-res":"res","caldos-sopa-de-tortilla":"sopa-tortilla","caldos-caldo-de-pollo":"caldo-pollo","desayunos-chilaquiles":"chilaquiles","desayunos-huevos-rancheros":"rancheros","desayunos-machaca-con-huevo":"machaca","desayunos-breakfast-burrito":"b-burrito","bebidas-horchata":"g-horchata","bebidas-jamaica":"g-jamaica","bebidas-tamarindo":"g-tamarindo","bebidas-agua-de-pepino":"g-pepino","bebidas-cafe-de-olla":"cafe","bebidas-champurrado":"champurrado","postres-churros":"churros","postres-flan":"flan","postres-arroz-con-leche":"arrozleche","postres-pastel-tres-leches":"tres"};
  var FOOD_V = (function () { var l = document.querySelector('link[href*="styles.css"]'); return l ? (l.getAttribute('href').split('v=')[1] || '') : ''; })();
  /* round 8: standalone SVG files via <img> (Safari does not paint gradients from an external <use> sprite) */
  function food(key, cls) { return '<img class="' + (cls || 'fd') + '" src="food/' + key + '.svg?v=' + FOOD_V + '" alt="" width="100" height="100" decoding="async">'; }
  var SWATCH = {
    'Carne asada': '#6B3A22', 'Pollo asado': '#C9873A', 'Al pastor': '#B8461F', 'Carnitas': '#A8723E', 'Birria': '#7E2416', 'Chile verde': '#5E7A2C', 'Enchiladas rojas': '#8A3829', 'Rajas con queso': '#8FA548',
    'Pico de gallo': '#B0553F', 'Salsa verde': '#778A4E', 'Salsa roja': '#8A3829', 'Chile de árbol': '#6E2C1F', 'Guacamole': '#93A86A', 'Crema': '#ECE3CE', 'Onion and cilantro': '#E1E8D2', 'Limes': '#869E55',
    'Horchata': '#F1E7D2', 'Jamaica': '#7D3446', 'Tamarindo': '#8A5A2E', 'Churros': '#C88A3E', 'Flan': '#E7B04E', 'Arroz con leche': '#F2E9D6', 'Tres leches': '#F7F0E2'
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
    (s.lines || []).forEach(function (l) { out.push({ kind: 'plate', name: l.name, amt: '×' + l.q, art: FOOD_BY_LINE[l.id] }); });
    return out;
  }
  function itemHTML(it) {
    var c = it.c || SWATCH[it.name] || '#C9A46A';
    if (it.kind === 'pan') return '<div class="pan' + (it.full ? ' pan--full' : '') + (it.stack ? ' pan--stack' : '') + '"><span class="lbl"><b>' + esc(it.name) + '</b><i>' + esc(it.amt) + '</i></span></div>';
    var art = it.art || FOOD_BY_NAME[it.name];
    if (it.kind === 'basket') return '<div class="ti ti--food ti--basket">' + food(FOOD_BY_NAME[it.name] || 'corn') + '<span class="lbl">' + esc(it.name) + ' &middot; ' + esc(it.amt) + '</span></div>';
    if (it.kind !== 'pan' && art) return '<div class="ti ti--food ti--' + it.kind + '">' + food(art) + '<span class="lbl">' + esc(it.kind === 'tub' ? (it.name.split(' ')[0] === 'Onion' ? 'Onion' : it.name) : it.name) + (it.kind === 'tub' ? '' : (it.kind === 'plate' ? ' ' : ' &middot; ') + esc(it.amt)) + '</span></div>';
    if (it.kind === 'tub') return '<div class="ti ti--molca" style="--c:' + c + '">' + use('ts-molca') + '<span class="lbl">' + esc(it.name.split(' ')[0] === 'Onion' ? 'Onion' : it.name.replace('Salsa ', '')) + '</span></div>';
    if (it.kind === 'jug') return '<div class="ti ti--jug" style="--c:' + c + '">' + use('ts-jug') + '<span class="lbl">' + esc(it.name) + ' &middot; ' + esc(it.amt) + '</span></div>';
    return '<div class="ti ti--dessert" style="--c:' + c + '">' + use('ts-dessert') + '<span class="lbl">' + esc(it.name) + ' ' + esc(it.amt) + '</span></div>';
  }
  function renderTable(el, s, prev) {
    var items = plan(s), key = items.map(function (i) { return i.kind + i.name + i.amt; });
    var box = $('.runner-items', el), old = prev || [];
    if (!items.length) box.innerHTML = '<p class="runner-empty">The table is empty. Pick a few things and they land here.</p>';
    else {
      /* round 7: the chiles and limes are one more thing on the cloth, in the flow beside the dishes, so they can never float at the runner's edge */
      box.innerHTML = items.map(itemHTML).join(''); /* round 9 (item 11): no chiles-and-limes garnish on the table */
      /* only the new arrivals drop in; what was already there stays still */
      $$('.runner-items > *', el).forEach(function (n, i) { if (old.indexOf(key[i]) !== -1 || reduce.matches) n.style.animation = 'none'; else n.style.animationDelay = Math.min(6, i) * 0 + 'ms'; });
    }
    var seats = Math.min(s.people, phone.matches ? 10 : 20), top = Math.ceil(seats / 2);
    function row(k) { var h = ''; for (var i = 0; i < k; i++) h += '<span class="seat"><svg class="chair" viewBox="0 0 60 46" aria-hidden="true"><use href="#ts-chair"/></svg><svg class="setting" viewBox="0 0 80 64" aria-hidden="true"><use href="#ts-set"/></svg></span>'; return h; }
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
      var a = $('#t-link'); a.href = 'order.html?mode=catering&people=' + n + '&suggest=1#table'; a.textContent = 'Set the whole table for ' + n;
      tKey = renderTable(prevTable, { mode: 'catering', people: n, mains: ['Carne asada', 'Pollo asado'], sides: ['Arroz rojo', 'Frijoles refritos'], tortillas: 'Corn', extras: ['Pico de gallo', 'Salsa verde'], drinks: n >= 30 ? ['Horchata'] : [], dessert: [] }, tKey);
    };
    tp.addEventListener('input', paintPreview);
    paintPreview();
  }

  /* ---------- Home: salsa guide ---------- */
  var SALSA = [
    ['Pico de gallo', 'Fresh tomato, onion and cilantro', 'Chopped with lime and a little jalapeño. More crunch than heat, so it goes on everything.', 'Carne asada, fish tacos, chips', 'Mild'],
    ['Salsa verde', 'Roasted tomatillo and green chile', 'Tart and bright, with garlic and cilantro. The everyday salsa for pork and eggs.', 'Carnitas, chilaquiles, huevos rancheros', 'Mild to medium'],
    ['Aguacate', 'Tomatillo blended with avocado', 'Smooth and cool, with a slow green-chile warmth behind it.', 'Al pastor, quesadillas, chips', 'Mild to medium'],
    ['Salsa roja', 'Guajillo chile and tomato', 'Dried chiles toasted and blended with tomato and garlic. Smoky and rounded.', 'Enchiladas, tacos, eggs', 'Medium'],
    ['Chile de árbol', 'Toasted árbol chiles and garlic', 'Thin, red and sharp. A few drops go a long way.', 'Birria, al pastor, pozole', 'Hot'],
    ['Habanero', 'Habanero, onion and lime', 'Bright and fruity, then very hot. For the person who asks for the hottest one.', 'Fish tacos, cochinita, the brave', 'Hottest']
  ];
  var heatBtns = $$('.heat-btn'), sCard = $('.salsa-card');
  if (heatBtns.length && sCard) {
    var panels = $$('[data-s-panel]', sCard);
    var pickSalsa = function (i) {
      heatBtns.forEach(function (b, j) { b.setAttribute('aria-pressed', i === j ? 'true' : 'false'); });
      document.dispatchEvent(new CustomEvent('mesa:heat', { detail: { level: [1, 2, 2, 3, 4, 5][i] } }));
      if (!reduce.matches) { sCard.classList.remove('is-turn'); void sCard.offsetWidth; sCard.classList.add('is-turn'); }
      panels.forEach(function (p, j) { p.hidden = i !== j; });
    };
    heatBtns.forEach(function (b, i) { b.addEventListener('click', function () { pickSalsa(i); }); });
  }

  /* ---------- r13: the open sign. One sample week (kept in step with the table on visit.html), read on the
     restaurant's clock (Pacific), so the badge says the same thing wherever the visitor is. Minutes from midnight. */
  (function () {
    var WEEK = { 0: [540, 1200], 1: null, 2: [660, 1260], 3: [660, 1260], 4: [660, 1260], 5: [660, 1320], 6: [540, 1320] };
    var DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    function now() {
      try {
        var o = {};
        new Intl.DateTimeFormat('en-US', { timeZone: 'America/Los_Angeles', weekday: 'short', hour: 'numeric', minute: 'numeric', hour12: false })
          .formatToParts(new Date()).forEach(function (p) { o[p.type] = p.value; });
        var d = DAYS.indexOf(o.weekday);
        if (d > -1) return { d: d, m: (parseInt(o.hour, 10) % 24) * 60 + parseInt(o.minute, 10) };
      } catch (e) {}
      var t = new Date(); return { d: t.getDay(), m: t.getHours() * 60 + t.getMinutes() };
    }
    function clock(m) { var h = Math.floor(m / 60), mm = m % 60; return (h % 12 || 12) + (mm ? ':' + (mm < 10 ? '0' : '') + mm : '') + (h < 12 ? ' am' : ' pm'); }
    function state() {
      var n = now(), r = WEEK[n.d];
      if (r && n.m >= r[0] && n.m < r[1]) return { d: n.d, k: r[1] - n.m <= 45 ? 'soon' : 'open', t: r[1] - n.m <= 45 ? 'Closing soon' : 'Open now', s: 'until ' + clock(r[1]) };
      if (r && n.m < r[0]) return { d: n.d, k: 'shut', t: 'Closed now', s: 'opens ' + clock(r[0]) };
      for (var i = 1; i <= 7; i++) { var d = (n.d + i) % 7; if (WEEK[d]) return { d: n.d, k: 'shut', t: 'Closed now', s: 'opens ' + (i === 1 ? 'tomorrow' : DAYS[d]) + ' ' + clock(WEEK[d][0]) }; }
      return { d: n.d, k: 'shut', t: 'Closed', s: '' };
    }
    var badges = $$('[data-open-now]'), table = $('[data-hours]');
    if (!badges.length && !table) return;
    function paint() {
      var s = state();
      badges.forEach(function (b) {
        b.hidden = false; b.setAttribute('data-state', s.k);
        $('[data-on-state]', b).textContent = s.t; $('[data-on-sub]', b).textContent = s.s;
      });
      if (table) $$('tr[data-d]', table).forEach(function (tr) { tr.classList.toggle('is-today', +tr.getAttribute('data-d') === s.d); });
    }
    paint(); setInterval(paint, 60000);
    document.addEventListener('visibilitychange', function () { if (!document.hidden) paint(); });
  })();

  /* ---------- r13: Menu filters. One choice at a time; dishes that don't match fade out, then leave the layout,
     and come back the same way in reverse. Sections with nothing left go too, with their chip in the section list. */
  (function () {
    var bar = $('[data-mfilter]'); if (!bar) return;
    var items = $$('.menu-body .item'), cats = $$('.menu-body .mcat'), btns = $$('button[data-f]', bar), status = $('[data-mf-status]', bar);
    var tests = {
      all: function () { return true; },
      veg: function (it) { return !!$('.ico-v', it); },
      mild: function (it) { return !$('.chiles', it); },
      hot: function (it) { return !!$('.chiles', it); }
    };
    var words = { veg: 'vegetarian dishes', mild: 'dishes with no heat', hot: 'dishes with some heat' };
    var chips = cats.map(function (c) { var a = $('.cat-nav a[href="#' + c.id + '"]'); return a ? { li: a.parentNode, n: $('small', a) } : null; });
    btns.forEach(function (b) { $('small', b).textContent = items.filter(tests[b.getAttribute('data-f')]).length; });
    bar.hidden = false;
    var timer = 0, cur = 'all';
    function apply(f, instant) {
      if (!tests[f]) return;
      cur = f; clearTimeout(timer);
      btns.forEach(function (b) { var on = b.getAttribute('data-f') === f; b.classList.toggle('is-on', on); b.setAttribute('aria-pressed', on ? 'true' : 'false'); });
      var shown = 0, keep = [], drop = [];
      cats.forEach(function (c, i) {
        var n = 0;
        $$('.item', c).forEach(function (it) { var ok = tests[f](it); if (ok) n++; (ok ? keep : drop).push(it); });
        (n ? keep : drop).push(c); shown += n;
        if (chips[i]) { chips[i].li.hidden = !n; if (chips[i].n) chips[i].n.textContent = n; }
      });
      status.textContent = f === 'all' ? '' : 'Showing ' + shown + ' of ' + items.length + ': ' + words[f] + '.';
      var swap = function () {
        drop.forEach(function (el) { el.hidden = true; el.classList.remove('mf-out'); });
        var back = keep.filter(function (el) { return el.hidden || el.classList.contains('mf-out'); });
        back.forEach(function (el) { if (el.hidden) { el.classList.add('mf-out'); el.hidden = false; } });
        if (back.length) { void bar.offsetWidth; back.forEach(function (el) { el.classList.remove('mf-out'); }); }
        window.dispatchEvent(new Event('scroll'));
      };
      if (instant || reduce.matches) { swap(); return; }
      drop.forEach(function (el) { if (!el.hidden) el.classList.add('mf-out'); });
      timer = setTimeout(swap, 200);
    }
    bar.addEventListener('click', function (e) { var b = e.target.closest('button[data-f]'); if (b && b.getAttribute('data-f') !== cur) apply(b.getAttribute('data-f')); });
    var q = /[?&]show=(veg|mild|hot)\b/.exec(location.search);
    if (q) apply(q[1], true);
  })();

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
    /* the usual table (marked data-suggest in the HTML) starts OFF. It goes on only when the person asks for it with
       the toggle, or when they came from Home's "Set the whole table for N" link with nothing carried over from the
       menu. Otherwise the table holds only the dishes they added on the menu. */
    var sugg = $$('[data-suggest]', form), sBtn = $('[data-suggest-btn]');
    if (q.get('suggest') === '1' && !Object.keys(load()).length) sugg.forEach(function (i) { i.checked = true; });
    var suggOn = function () { return sugg.length && sugg.every(function (i) { return i.checked; }); };
    var paintSugg = function () {
      if (!sBtn) return;
      var on = suggOn();
      sBtn.setAttribute('aria-pressed', on ? 'true' : 'false');
      $('[data-suggest-lbl]').textContent = on ? 'Take it off the table' : 'Put it on the table';
      $('[data-suggest-title]').textContent = mode() === 'catering' ? 'A starting catering table' : 'The usual family table';
    };
    if (sBtn) sBtn.addEventListener('click', function () { var on = !suggOn(); sugg.forEach(function (i) { i.checked = on; }); paint(); });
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
    var picked = function (s) { return ['mains', 'sides', 'extras', 'drinks', 'dessert'].some(function (f) { return s[f].length; }) || !!s.tortillas; };
    var paintSummary = function (s) {
      var chip = function (label, field, value) {
        return '<li class="chip">' + esc(label) + '<button type="button" class="x" data-uncheck="' + esc(field) + '" data-val="' + esc(value) + '" aria-label="Remove ' + esc(label) + '"><svg viewBox="0 0 12 12"><path d="M3 3l6 6M9 3l-6 6"/></svg></button></li>';
      };
      /* round 7: the "N people · family meal/catering" chip only shows once a family-meal or catering pick is on the table;
         an order of menu dishes alone is just those dishes */
      var h = picked(s) ? '<li class="chip chip--lock">' + s.people + ' people &middot; ' + (s.mode === 'catering' ? 'catering' : 'family meal') + '</li>' : '';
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
      var cnt = function (n, one, many) { return n + ' ' + (n === 1 ? one : many); };
      if (!picked(s) && s.lines.length) $('[data-table-line]').innerHTML = cnt(s.lines.length, 'dish', 'dishes') + ' from the menu';
      else $('[data-table-line]').innerHTML = [s.people + ' people', cnt(s.mains.length, 'main', 'mains'), cnt(s.sides.length, 'side', 'sides')].join(' &middot; ') + '<span class="ts-mode"> &middot; ' + (s.mode === 'catering' ? 'catering' : 'family meal') + '</span>';
      var before = liveKey ? liveKey.length : 0;
      liveKey = renderTable(live, s, firstPaint ? null : liveKey);
      if (!firstPaint && liveKey.length !== before) document.dispatchEvent(new CustomEvent('mesa:pan', { detail: { up: liveKey.length > before } }));
      firstPaint = false;
      $('[data-table-sr]').textContent = 'Your table: ' + plan(s).map(function (i) { return i.name + ' ' + i.amt; }).join(', ') + '.';
      paintLines(s); paintSummary(s); paintSugg();
    };
    /* On phones the illustrated table moves up to sit right after "How many people?" and folds into a one-line
       summary that opens on tap. Moving the node does not touch the form inputs, so picks survive open and close. */
    var side = $('.table-side'), sideHome = side && side.parentNode, tsBtn = $('[data-ts-toggle]'), tsBody = $('#ts-body'), tsLbl = $('[data-ts-lbl]');
    var setOpen = function (open) {
      tsBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
      tsBody.hidden = !open; side.classList.toggle('is-open', open);
      tsLbl.textContent = open ? 'Hide' : 'Show';
    };
    var placeSide = function () {
      if (!side || !tsBtn) return;
      if (phone.matches) {
        var anchor = $('#people').closest('.step');
        if (side.parentNode !== form) anchor.parentNode.insertBefore(side, anchor.nextSibling);
        tsBtn.hidden = false; side.classList.add('is-compact'); setOpen(false);
      } else {
        if (side.parentNode !== sideHome) sideHome.appendChild(side);
        tsBtn.hidden = true; side.classList.remove('is-compact'); setOpen(true);
      }
    };
    if (tsBtn) {
      tsBtn.addEventListener('click', function () {
        var open = tsBtn.getAttribute('aria-expanded') !== 'true'; setOpen(open);
        side.scrollIntoView({ block: open ? 'start' : 'nearest', behavior: reduce.matches ? 'auto' : 'smooth' });
      });
      placeSide();
      (phone.addEventListener ? phone.addEventListener('change', placeSide) : phone.addListener(placeSide));
    }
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
      if (bad) { status.textContent = 'A couple of things are missing; they are marked above.'; var b = document.getElementById(bad); glide(b.closest('.field') || b, { then: function () { b.focus({ preventScroll: true }); } }); return; }
      status.textContent = '';
      $('[data-sent-email]').textContent = $('#f-email').value.trim();
      $('[data-sent-list]').innerHTML = '<li><b>' + (picked(s) ? s.people + ' people, ' + (s.mode === 'catering' ? 'catering' : 'family meal') : 'Dishes from the menu') + '</b>, ' + esc(dateIn.value) + ($('#f-time').value ? ' at ' + esc($('#f-time').value) : '') + '</li>' + items.map(function (i) { return '<li>' + esc(i.name) + ': ' + esc(i.amt) + '</li>'; }).join('');
      panel.hidden = true; sent.hidden = false; $('.side-jump').hidden = true;
      glide(sent, { focus: true });
    });
    $('[data-edit]').addEventListener('click', function () { sent.hidden = true; panel.hidden = false; $('.side-jump').hidden = false; glide(panel, { then: function () { $('#f-name').focus({ preventScroll: true }); } }); });

    /* phones: the bottom bar steps aside while you fill in the form */
    var util = $('.util'), sendBox = $('#send');
    /* round 10: the bar also steps aside while a form field has focus (on iOS it would otherwise float over the field above the keyboard) */
    var sendIn = false, typing = false;
    var barState = function () { if (util) util.classList.toggle('is-hidden', sendIn || typing); };
    if (util && sendBox && 'IntersectionObserver' in window) new IntersectionObserver(function (es) { sendIn = es[0].isIntersecting; barState(); }, { rootMargin: '0px 0px -30% 0px' }).observe(sendBox);
    var formEl = $('#order-form');
    if (util && formEl) {
      formEl.addEventListener('focusin', function (e) { if (e.target.matches('input:not([type="checkbox"]):not([type="radio"]), textarea, select')) { typing = true; barState(); } });
      formEl.addEventListener('focusout', function () { typing = false; setTimeout(barState, 0); });
    }
    window.addEventListener('storage', paint);
    paint();
    if (location.hash === '#table' && q.get('mode')) setTimeout(function () { window.scrollTo({ top: glideY($('#table')), behavior: 'instant' }); }, 0);
    /* round 7 (item 31): the bottom bar's Order lands on "Send it to the kitchen", re-measured once the table has drawn
       (the drawn table above it changes height) and clear of the phone's sticky "Your table" bar */
    if (location.hash === '#send') {
      var toSend = function () {
        var bar = $('.table-side.is-compact'), extra = bar ? bar.getBoundingClientRect().height + 10 : 0;
        window.scrollTo({ top: Math.max(0, glideY(sendBox) - extra), behavior: 'instant' });
      };
      setTimeout(toSend, 0); window.addEventListener('load', function () { setTimeout(toSend, 60); });
    }
  }

  /* round 10: on phones the optional groups (drinks, dessert) fold behind a header that shows how many are picked */
  (function () {
    var groups = $$('fieldset[data-group="drinks"], fieldset[data-group="dessert"]'); if (!groups.length || !window.matchMedia) return;
    var mq = window.matchMedia('(max-width: 760px)');
    groups.forEach(function (fs) {
      var t = $('.step-t', fs), list = $('.picks', fs); if (!t || !list) return;
      if (!list.id) list.id = 'fold-' + fs.getAttribute('data-group');
      var btn = document.createElement('button');
      btn.type = 'button'; btn.className = 'fold-btn'; btn.setAttribute('aria-controls', list.id); btn.setAttribute('aria-expanded', 'false');
      btn.innerHTML = '<span class="fold-t">' + t.textContent + '</span><span class="fold-n"></span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>';
      fs.insertBefore(btn, list);
      var n = $('.fold-n', btn);
      var count = function () { var k = $$('input:checked', fs).length; n.textContent = k ? k + ' picked' : 'Optional'; };
      var apply = function () { fs.classList.toggle('is-fold', mq.matches); };
      btn.addEventListener('click', function () { var open = !fs.classList.contains('is-open'); fs.classList.toggle('is-open', open); btn.setAttribute('aria-expanded', String(open)); });
      fs.addEventListener('change', count);
      if (mq.addEventListener) mq.addEventListener('change', apply); else if (mq.addListener) mq.addListener(apply);
      count(); apply();
      if ($$('input:checked', fs).length) { fs.classList.add('is-open'); btn.setAttribute('aria-expanded', 'true'); }
    });
  })();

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
    if (mnav && window.__closeMnav) window.__closeMnav();
    if (location.hash !== url.hash) history.pushState(null, '', url.hash);
    glide(t, { focus: true });
  });

  /* closing "More questions" brings the FAQ heading back if it scrolled away */
  var faqMore = $('.faq-more'), faqHead = $('.faq-head');
  if (faqMore && faqHead) faqMore.addEventListener('toggle', function () {
    if (!faqMore.open && faqHead.getBoundingClientRect().top < stickyOffset() - 4) glide(faqHead);
  });

  /* r14: pan steam only starts once the table drawing is on screen, and then runs a set number of times (see styles.css) */
  var scenes = document.querySelectorAll('.table-scene');
  if (scenes.length && 'IntersectionObserver' in window) {
    var steamIO = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('steam-go'); steamIO.unobserve(e.target); } });
    }, { threshold: 0.35 });
    scenes.forEach(function (sc) { steamIO.observe(sc); });
  } else scenes.forEach(function (sc) { sc.classList.add('steam-go'); });
})();
