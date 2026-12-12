// Athena's Movers concept (Starter plan): menu, call/text, FAQ, reveals,
// the "What size is your move?" picker (add-on idea) and the plain quote form.
(function () {
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return [].slice.call((r || document).querySelectorAll(s)); };
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  // EN/ES: lang.js swaps static text; strings built here go through T() and are redrawn on the 'cwlang' event
  var T = function (s) { return window.CW ? CW.t(s) : s; };
  var isES = function () { return window.CW && CW.lang() === 'es'; };
  document.documentElement.classList.add('js');

  /* ---- text links: the pre-filled message follows the page language (data-sms-body holds the English) ---- */
  var smsBodies = function () {
    $$('a[data-sms-body]').forEach(function (a) {
      a.setAttribute('href', 'sms:+19095527737?body=' + encodeURIComponent(T(a.getAttribute('data-sms-body')) + ' '));
    });
  };
  smsBodies();
  document.addEventListener('cwlang', smsBodies);

  /* ---- phone menu: drops open, and closes by playing the same motion backwards ---- */
  var menuBtn = $('.menu-btn'), drawer = $('#drawer');
  if (menuBtn && drawer) {
    var closeT = 0;
    var setMenu = function (open, focusBack) {
      clearTimeout(closeT);
      menuBtn.setAttribute('aria-expanded', String(open));
      if (open) {
        drawer.hidden = false;
        void drawer.offsetHeight; // start from the closed pose
        drawer.classList.add('is-open');
      } else {
        drawer.classList.remove('is-open');
        var done = function () { if (!drawer.classList.contains('is-open')) drawer.hidden = true; };
        if (reduce) done(); else closeT = setTimeout(done, 340);
        if (focusBack) menuBtn.focus();
      }
    };
    menuBtn.addEventListener('click', function () { setMenu(menuBtn.getAttribute('aria-expanded') !== 'true'); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && menuBtn.getAttribute('aria-expanded') === 'true') setMenu(false, true); });
    $$('a', drawer).forEach(function (a) { a.addEventListener('click', function () { if (a.getAttribute('href').indexOf('#') > -1) setMenu(false); }); });
    window.addEventListener('resize', function () { if (window.innerWidth >= 1100 && menuBtn.getAttribute('aria-expanded') === 'true') setMenu(false); });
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
      var done = function () { label.textContent = T('Copied'); setTimeout(function () { label.textContent = T('Copy'); }, 1800); };
      if (navigator.clipboard) navigator.clipboard.writeText(txt).then(done, done); else done();
    });
  });

  /* ---- tuck the phone bar / pill away while the form, the call tiles or the footer are on screen ---- */
  var bar = $('#callbar');
  var tuckers = $$('.quote-card, .call-tiles, .site-foot');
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

  /* desktop pill: slides away while reading down the page, back on scroll up */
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
      btn.firstChild.textContent = T(open ? 'Fewer questions' : 'More questions') + ' ';
      if (open) { var first = $$('.faq-item', list)[window.innerWidth >= 900 ? 5 : 3]; if (first) $('summary', first).focus(); }
    });
    document.addEventListener('cwlang', function () { btn.firstChild.textContent = T(list.classList.contains('show-all') ? 'Fewer questions' : 'More questions') + ' '; });
  });

  /* ---- reveal on scroll ---- */
  if (!reduce && 'IntersectionObserver' in window) {
    var rv = $$('.sec-head, .trade, .reasons li, .wm, .rev, .ah-copy, .qs-block, .map-card');
    var rio = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); rio.unobserve(e.target); } });
    }, { rootMargin: '0px 0px -8% 0px' });
    rv.forEach(function (el) {
      var r = el.getBoundingClientRect();
      if (r.top < window.innerHeight) return; // already on screen: leave it visible
      el.classList.add('rv');
      if (el.parentElement && el.parentElement.children.length > 1) el.style.transitionDelay = (Array.prototype.indexOf.call(el.parentElement.children, el) % 4) * 70 + 'ms';
      rio.observe(el);
    });
  }

  /* ---- "What size is your move?" picker (add-on idea): packs a box label, then sends it to the quote form ---- */
  var HEAVY = ['Piano', 'Safe', 'Hot tub or spa', 'Pool table', 'Vehicle to tow'];
  $$('[data-picker]').forEach(function (form) {
    var out = function (k) { return $('[data-out="' + k + '"]', form); };
    var val = function (n) { var c = $('input[name="' + n + '"]:checked', form); return c ? c.value : ''; };
    var last = {};
    function set(k, text, empty) {
      var el = out(k);
      if (el.textContent !== text) {
        el.textContent = text;
        if (last[k] !== undefined && !reduce) { el.classList.remove('flash'); void el.offsetWidth; el.classList.add('flash'); }
      }
      el.classList.toggle('empty', !!empty);
      last[k] = text;
    }
    function update(first) {
      var size = val('size'), junk = val('junk');
      var items = $$('input[name="items"]:checked', form).map(function (i) { return i.value; });
      var packing = $('input[name="packing"]', form).checked;
      set('size', size ? T(size) : T('Pick a size'), !size);
      var itemTxt = items.filter(function (i) { return i !== 'None'; }).map(T).join(', ');
      if (!itemTxt && items.length) itemTxt = T('Nothing heavy');
      if (packing) itemTxt = (itemTxt ? itemTxt + ' + ' : '') + T('packing & wrap');
      set('items', itemTxt || '—', !itemTxt);
      set('junk', junk ? T(junk === 'No junk' ? 'No haul-away' : junk) : '—', !junk);
      var special = items.some(function (i) { return HEAVY.indexOf(i) > -1; });
      out('fragile').hidden = !special;
      out('note').textContent = special
        ? T('Heavy piece flagged. The crew brings the right gear and enough hands, and confirms it when they call.')
        : T('Heavy pieces get the right gear and crew size. The crew confirms it when they call.');
      var done = { size: !!size, items: items.length > 0 || packing, junk: !!junk };
      var count = 0;
      $$('.step', form).forEach(function (s) { var d = done[s.dataset.step]; s.classList.toggle('done', d); if (d) count++; });
      out('count').textContent = count;
      form.classList.toggle('is-packed', count === 3);
      var sms = $('[data-sms]', form);
      if (sms) {
        var parts = [];
        if (size) parts.push(T('Size') + ': ' + T(size));
        var hv = items.filter(function (i) { return i !== 'None'; }).map(T).join(', ') || (items.length ? T('Nothing heavy') : '');
        if (packing) hv = (hv ? hv + ' + ' : '') + T('packing & wrap');
        if (hv) parts.push(T('Heavy') + ': ' + hv);
        if (junk) parts.push(T('Junk') + ': ' + T(junk === 'No junk' ? 'No haul-away' : junk));
        var body = T('Hi Athena’s Movers, I’d like a quote for a move.') + (parts.length ? ' ' + parts.join(' | ') + '.' : '') + ' ' + T('My town:') + ' ';
        sms.setAttribute('href', 'sms:+19095527737?body=' + encodeURIComponent(body));
      }
      form.dispatchEvent(new CustomEvent('plan:change', { detail: { count: count, packed: count === 3, bump: !first } }));
    }
    form.addEventListener('change', function (e) {
      var t = e.target;
      if (t.name === 'items') {
        if (t.hasAttribute('data-none') && t.checked) $$('input[name="items"]:not([data-none])', form).forEach(function (i) { i.checked = false; });
        else if (t.checked) { var n = $('input[data-none]', form); if (n) n.checked = false; }
      }
      update(false);
    });
    // the drawn moving box hops on each choice; CSS closes its lid once all 3 steps are answered
    var bx = $('.planbox', form);
    form.addEventListener('plan:change', function (e) {
      if (!bx || reduce || !e.detail.bump || e.detail.packed) return;
      bx.classList.remove('hop'); void bx.offsetWidth; bx.classList.add('hop');
    });
    update(true);
    document.addEventListener('cwlang', function () { update(true); });
  });

  /* ---- "You watch the clock" dial: the hand sweeps from step 3 (clock starts) to step 4 (clock stops), once, on view ---- */
  $$('[data-clock]').forEach(function (el) {
    if (reduce || !('IntersectionObserver' in window)) return; // static default is the finished drawing
    if (el.getBoundingClientRect().top < window.innerHeight * .8) return; // already on screen at load: leave it finished
    el.classList.add('mc-armed');
    var io2 = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { io2.disconnect(); requestAnimationFrame(function () { el.classList.add('mc-play'); }); } });
    }, { threshold: .55 });
    io2.observe(el);
  });

  /* ---- header: a quiet shadow once the page scrolls ---- */
  var head = $('.site-head');
  if (head) {
    var onS = function () { head.classList.toggle('scrolled', window.scrollY > 8); };
    window.addEventListener('scroll', onS, { passive: true }); onS();
  }

  /* ---- plain quote form: fills in a move label sent from the picker, checks the required fields, shows a confirmation card ---- */
  $$('[data-quote]').forEach(function (form) {
    var card = form.parentNode.querySelector('[data-sent]');
    var planBox = $('[data-plan]', form), planField = $('input[name="move_plan"]', form);
    var q = new URLSearchParams(location.search);
    var rows = [], renderPlan = function () {};
    if (q.get('size')) rows.push(['Size', q.get('size')]);
    var items = q.getAll('items').filter(function (i) { return i && i !== 'None'; });
    var heavy = items.join(', ');
    if (!heavy && q.getAll('items').length) heavy = 'Nothing heavy';
    if (q.get('packing')) heavy = (heavy ? heavy + ' + ' : '') + 'packing & wrap';
    if (heavy) rows.push(['Heavy', heavy]);
    if (q.get('junk')) rows.push(['Junk', q.get('junk') === 'No junk' ? 'No haul-away' : q.get('junk')]);
    if (rows.length && planBox) {
      var dl = $('[data-plan-list]', planBox);
      renderPlan = function () {
        dl.innerHTML = '';
        rows.forEach(function (r) {
          var d = document.createElement('div'), dt = document.createElement('dt'), dd = document.createElement('dd');
          dt.textContent = T(r[0]); dd.textContent = r[1].split(' + ').map(function (p) { return p.split(', ').map(T).join(', '); }).join(' + '); d.appendChild(dt); d.appendChild(dd); dl.appendChild(d);
        });
      };
      renderPlan();
      planBox.hidden = false;
      planField.value = rows.map(function (r) { return r[0] + ': ' + r[1]; }).join(' | ');
      // land on the form when arriving from the picker
      if (!location.hash) { var qs = $('#quote'); if (qs) setTimeout(function () { qs.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' }); }, 60); }
    }

    // trades form: name + town + phone OR email (one is enough) + one open box
    var emailF = $('[name="email"]', form), phoneF = $('[name="phone"]', form);
    var RULES = {
      name: function (v) { return v ? '' : 'Please add your name.'; },
      town: function (v) { return v ? '' : 'Which town or ZIP is the job in?'; },
      phone: function (v) { return (v || emailF.value.trim()) ? '' : 'Add a phone number or an email so the crew can reply.'; },
      email: function (v) { return !v || /^\S+@\S+\.\S+$/.test(v) ? '' : 'That email looks incomplete, e.g. name@example.com.'; }
    };
    emailF.addEventListener('input', function () { if (phoneF.getAttribute('aria-invalid') === 'true') check(phoneF); });
    var sentPhone = '';
    function showPhone() { $('[data-sent-phone]', card).textContent = sentPhone ? (isES() ? ' al ' : ' at ') + sentPhone : ''; }
    document.addEventListener('cwlang', function () {
      renderPlan(); showPhone();
      $$('[aria-invalid="true"]', form).forEach(function (f) { if (RULES[f.name]) check(f); });
    });
    function check(f) {
      var msg = RULES[f.name](f.value.trim());
      var err = f.parentNode.querySelector('.field-err');
      f.setAttribute('aria-invalid', String(!!msg));
      if (msg) {
        if (!err) { err = document.createElement('span'); err.className = 'field-err'; err.id = 'err-' + f.name; f.parentNode.appendChild(err); f.setAttribute('aria-describedby', err.id); }
        err.textContent = T(msg);
      } else if (err) { err.remove(); f.removeAttribute('aria-describedby'); }
      return !msg;
    }
    Object.keys(RULES).forEach(function (n) {
      var f = $('[name="' + n + '"]', form);
      f.addEventListener('blur', function () { if (f.value.trim() || f.getAttribute('aria-invalid') === 'true') check(f); });
      f.addEventListener('input', function () { if (f.getAttribute('aria-invalid') === 'true') check(f); });
    });
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var firstBad = null;
      Object.keys(RULES).forEach(function (n) { var f = $('[name="' + n + '"]', form); if (!check(f) && !firstBad) firstBad = f; });
      if (firstBad) { firstBad.focus(); return; }
      // Mockup: nothing is sent. Show the confirmation card instead.
      var name = $('[name="name"]', form).value.trim().split(/\s+/)[0];
      var phone = phoneF.value.trim() || emailF.value.trim();
      $('[data-sent-name]', card).textContent = name ? ', ' + name : '';
      sentPhone = phone; showPhone();
      form.hidden = true; card.hidden = false;
      card.focus({ preventScroll: true });
      card.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'center' });
    });
    $('[data-sent-back]', card).addEventListener('click', function () {
      card.hidden = true; form.hidden = false; $('[name="name"]', form).focus();
    });
  });
})();
