// Athena's Movers concept: menu, call/text, FAQ, reveals, and the "What are you moving?" planner.
(function () {
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return [].slice.call((r || document).querySelectorAll(s)); };
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  document.documentElement.classList.add('js');

  /* ---- mobile menu ---- */
  var menuBtn = $('.menu-btn'), drawer = $('#drawer');
  if (menuBtn && drawer) {
    menuBtn.addEventListener('click', function () {
      var open = drawer.hidden;
      drawer.hidden = !open;
      menuBtn.setAttribute('aria-expanded', String(open));
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && !drawer.hidden) { drawer.hidden = true; menuBtn.setAttribute('aria-expanded', 'false'); menuBtn.focus(); }
    });
  }

  /* ---- desktop "Call or text" panel ---- */
  var tu = $('#textus'), tuBtn = $('.tu-btn'), tuPanel = $('#tu-panel');
  function tuSet(open) {
    if (!tuPanel) return;
    tuPanel.hidden = !open; tu.classList.toggle('open', open);
    tuBtn.setAttribute('aria-expanded', String(open));
    if (open) $('.tu-close', tuPanel).focus(); else tuBtn.focus();
  }
  if (tuBtn) {
    tuBtn.addEventListener('click', function () { tuSet(tuPanel.hidden); });
    $('.tu-close', tuPanel).addEventListener('click', function () { tuSet(false); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !tuPanel.hidden) tuSet(false); });
  }
  $$('[data-copy]').forEach(function (b) {
    b.addEventListener('click', function () {
      var label = $('span', b), txt = b.getAttribute('data-copy');
      var done = function () { label.textContent = 'Copied'; setTimeout(function () { label.textContent = 'Copy'; }, 1800); };
      if (navigator.clipboard) navigator.clipboard.writeText(txt).then(done, done); else done();
    });
  });

  /* ---- tuck the phone bar / pill away while the quote form or footer is on screen,
         so it never covers the submit button or the footer links ---- */
  var bar = $('#callbar');
  var tuckers = $$('.contact-step, .site-foot');
  if ('IntersectionObserver' in window && tuckers.length) {
    var seen = new Set();
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) seen.add(e.target); else seen.delete(e.target); });
      var t = seen.size > 0;
      if (bar) bar.classList.toggle('tuck', t);
      if (tu) tu.classList.toggle('tuck', t);
    }, { threshold: 0.05 });
    tuckers.forEach(function (t) { io.observe(t); });
  }


  /* desktop pill: slides away while reading down the page, back on scroll up, so it never sits on content */
  if (tu) {
    var lastY = window.scrollY, tick = false;
    window.addEventListener('scroll', function () {
      if (tick) return; tick = true;
      requestAnimationFrame(function () {
        var y = window.scrollY;
        if (Math.abs(y - lastY) > 6) { tu.classList.toggle('away', y > lastY && y > 300); lastY = y; }
        tick = false;
      });
    }, { passive: true });
  }

  /* ---- FAQ: 3 on phone, 5 on desktop, then "More questions" ---- */
  $$('[data-faq]').forEach(function (list) {
    var btn = $('.faq-btn', list);
    btn.addEventListener('click', function () {
      var open = list.classList.toggle('show-all');
      btn.setAttribute('aria-expanded', String(open));
      btn.firstChild.textContent = open ? 'Fewer questions ' : 'More questions ';
      if (open) { var first = $$('.faq-item', list).filter(function (d) { return d.offsetParent; })[window.innerWidth >= 900 ? 5 : 3]; if (first) $('summary', first).focus(); }
    });
  });

  /* ---- reveal on scroll ---- */
  if (!reduce && 'IntersectionObserver' in window) {
    var rv = $$('.sec-head, .svc, .g-item, .steps-list li, .rev, .load, .spec-grid, .split-grid, .mf, .cf, .ba-grid figure, .mil-grid > *');
    var rio = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); rio.unobserve(e.target); } });
    }, { rootMargin: '0px 0px -8% 0px' });
    rv.forEach(function (el, i) {
      var r = el.getBoundingClientRect();
      if (r.top < window.innerHeight) return; // already on screen: leave it visible
      el.classList.add('rv');
      if (el.parentElement && el.parentElement.children.length > 1) el.style.transitionDelay = (Array.prototype.indexOf.call(el.parentElement.children, el) % 4) * 70 + 'ms';
      rio.observe(el);
    });
  }

  /* ---- "What are you moving?" planner ---- */
  var SPECIAL = ['Upright piano', 'Grand or baby grand', 'Safe', 'Hot tub or spa', 'Pool table'];
  $$('[data-planner]').forEach(function (form) {
    var out = function (k) { return $('[data-out="' + k + '"]', form); };
    var val = function (n) { var c = $('input[name="' + n + '"]:checked', form); return c ? c.value : ''; };
    var plan = $('input[name="move_plan"]', form);
    var last = {};
    function set(k, text, empty) {
      var el = out(k); if (!el) return;
      if (el.textContent !== text) {
        el.textContent = text;
        if (last[k] !== undefined && !reduce) { el.classList.remove('flash'); void el.offsetWidth; el.classList.add('flash'); }
      }
      el.classList.toggle('empty', !!empty);
      last[k] = text;
    }
    function update(fromInput) {
      var size = val('home_size');
      var from = $('input[name="from"]', form).value.trim(), to = $('input[name="to"]', form).value.trim();
      var items = $$('input[name="heavy_items"]:checked', form).map(function (i) { return i.value; });
      var packing = $('input[name="packing"]', form).checked;
      var sp = val('stairs_pickup'), sd = val('stairs_dropoff'), junk = val('junk');

      set('size', size || 'Pick a size', !size);
      set('route', (from || to) ? (from || '?') + ' → ' + (to || '?') : 'From → to', !(from || to));
      var itemTxt = items.filter(function (i) { return i !== 'None'; }).join(', ');
      if (!itemTxt && items.length) itemTxt = 'Nothing special';
      if (packing) itemTxt = (itemTxt ? itemTxt + ' + ' : '') + 'packing & wrap';
      set('items', itemTxt || '—', !itemTxt);
      var st = (sp || sd) ? 'Pickup: ' + (sp || '?') + ' · Drop-off: ' + (sd || '?') : '—';
      set('stairs', st, !(sp || sd));
      set('junk', junk ? (junk === 'No junk' ? 'No haul-away' : junk) : '—', !junk);

      var special = items.some(function (i) { return SPECIAL.indexOf(i) > -1; });
      out('fragile').hidden = !special;
      out('note').textContent = special
        ? 'Specialty piece flagged. The crew brings the right gear and enough hands, and confirms it when they call.'
        : 'Specialty pieces get the right gear and crew size. We confirm that when we call.';

      var done = { size: !!size, items: items.length > 0 || packing, stairs: !!(sp && sd), junk: !!junk };
      var count = 0;
      $$('.step', form).forEach(function (s) { var d = done[s.dataset.step]; s.classList.toggle('done', d); if (d) count++; });
      out('count').textContent = count;

      plan.value = [
        'Home: ' + (size || '-'), 'From: ' + (from || '-'), 'To: ' + (to || '-'),
        'Heavy/specialty: ' + (itemTxt || '-'), 'Stairs: ' + (sp || '-') + ' at pickup, ' + (sd || '-') + ' at drop-off',
        'Junk haul-away: ' + (junk || '-')
      ].join(' | ');
      form.dispatchEvent(new CustomEvent('plan:change', { detail: { count: count, packed: count === 4, bump: !fromInput } }));
    }
    // "None of these" clears the specialty boxes, and picking one clears "None"
    form.addEventListener('change', function (e) {
      var t = e.target;
      if (t.name === 'heavy_items') {
        if (t.hasAttribute('data-none') && t.checked) $$('input[name="heavy_items"]:not([data-none])', form).forEach(function (i) { i.checked = false; });
        else if (t.checked) { var n = $('input[data-none]', form); if (n) n.checked = false; }
      }
      if (t.closest('.steps')) update(false);
    });
    form.addEventListener('input', function (e) { if (e.target.name === 'from' || e.target.name === 'to') update(true); });
    update(true);

    /* mock submit: check the two required fields, show errors beside them */
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var ok = true;
      ['name', 'email'].forEach(function (n) {
        var f = $('[name="' + n + '"]', form), err = f.parentNode.querySelector('.field-err');
        var bad = !f.value.trim() || (n === 'email' && !/^\S+@\S+\.\S+$/.test(f.value.trim()));
        f.setAttribute('aria-invalid', String(bad));
        if (bad) {
          if (!err) { err = document.createElement('span'); err.className = 'field-err'; err.id = form.dataset.planner + n + '-err-' + Math.random().toString(36).slice(2, 6); f.parentNode.appendChild(err); f.setAttribute('aria-describedby', err.id); }
          err.textContent = n === 'name' ? 'Please add your name.' : 'Please add an email we can reply to.';
          if (ok) f.focus(); ok = false;
        } else if (err) { err.remove(); f.removeAttribute('aria-describedby'); }
      });
      if (!ok) return;
      $('.form-status', form).textContent = 'Mockup only: on the live site this sends your move plan to Athena’s Movers.';
    });
  });
})();
