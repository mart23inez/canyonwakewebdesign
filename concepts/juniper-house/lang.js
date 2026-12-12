// Juniper House EN / ES switch (2026-12-12). Hand-written Spanish lives in es.js:
//   window.JH_ES      English -> Spanish, whole strings
//   window.JH_ES_RX   [RegExp, replacement] pairs for strings the scripts build with numbers, dates and names
// No widget, no machine translation. Walks the page, swaps text and a few attributes, remembers the English
// so it can swap back. In Spanish it also watches the page, so lists and messages that script.js and
// box-office.js build later (show cards, the calendar, seat labels, form errors) are switched as they appear.
// Pattern from the CP Elite mockup (mockups/cp-elite-painting/lang.js), extended with patterns and a watcher.
(function () {
  var KEY = 'jh-lang';
  var doc = document.documentElement;
  var RX = [], M = {}, ready = false, wait = [];
  function norm(s) { return String(s).replace(/\s+/g, ' ').trim(); }
  function ent(s) { return s.replace(/&amp;/g, '&').replace(/&nbsp;/g, ' '); }
  // es.js (about 18 KB gzipped) is fetched only when Spanish is chosen, so English visitors never download it
  function load(cb) {
    if (ready) return cb();
    wait.push(cb); if (wait.length > 1) return;
    var done = function () { var raw = window.JH_ES || {}; RX = window.JH_ES_RX || []; Object.keys(raw).forEach(function (k) { M[norm(ent(k))] = raw[k]; }); ready = true; var w = wait; wait = []; w.forEach(function (f) { f(); }); };
    if (window.JH_ES) return done();
    var sc = document.createElement('script'); sc.src = 'es.js?v=81upA'; sc.onload = done; sc.onerror = function () { wait = []; doc.classList.remove('es-pending'); };
    document.head.appendChild(sc);
  }
  var SKIP = { SCRIPT: 1, STYLE: 1, CANVAS: 1, NOSCRIPT: 1, TEMPLATE: 1, HEAD: 1 };
  var ATTRS = ['alt', 'aria-label', 'placeholder', 'title', 'aria-description', 'data-label'];
  var recs = [], lang = 'en', busy = false;
  function look(s) {
    var k = norm(ent(s));
    if (!k) return null;
    if (Object.prototype.hasOwnProperty.call(M, k)) return M[k];
    for (var i = 0; i < RX.length; i++) {
      var r = RX[i][0];
      if (r.test(k)) { r.lastIndex = 0; var v = k.replace(r, RX[i][1]); if (v !== k) return v; }
    }
    return null;
  }
  function t(en) { if (lang !== 'es') return en; var v = look(en); return v === null ? en : v; }

  function svgText(svg) {
    [].forEach.call(svg.querySelectorAll('text, tspan, title, desc'), function (el) {
      for (var n = el.firstChild; n; n = n.nextSibling) {
        if (n.nodeType !== 3 || !n.data.trim()) continue;
        var v = look(n.data); if (v === null) continue;
        var rn = { n: n, d: n.data }; n.data = v; rn.v = n.data; recs.push(rn);
      }
    });
    ATTRS.forEach(function (a) {
      [].forEach.call(svg.querySelectorAll('[' + a + ']'), function (el) {
        var v = look(el.getAttribute(a)); if (v !== null) { recs.push({ el: el, a: a, o: el.getAttribute(a), v: v }); el.setAttribute(a, v); }
      });
    });
    if (svg.hasAttribute('aria-label')) { var v = look(svg.getAttribute('aria-label')); if (v !== null) { recs.push({ el: svg, a: 'aria-label', o: svg.getAttribute('aria-label'), v: v }); svg.setAttribute('aria-label', v); } }
  }
  function attrs(el) {
    ATTRS.forEach(function (a) {
      if (!el.hasAttribute(a)) return;
      var v = look(el.getAttribute(a));
      if (v !== null) { recs.push({ el: el, a: a, o: el.getAttribute(a), v: v }); el.setAttribute(a, v); }
    });
  }
  function walk(el) {
    if (el.nodeType === 3) { textNode(el); return; }
    if (el.nodeType !== 1) return;
    if (el.tagName === 'svg' || el.tagName === 'SVG') { svgText(el); return; }
    if (SKIP[el.tagName] || el.hasAttribute('data-no-i18n')) return;
    attrs(el);
    if (el.tagName === 'INPUT' && /^(submit|button)$/i.test(el.type) && el.value) {
      var iv = look(el.value); if (iv !== null) { recs.push({ el: el, a: 'value', o: el.value, v: iv }); el.value = iv; }
    }
    // whole-element keys first, for sentences split by inline markup ("Pick your <span>night.</span>")
    if (el.firstChild && el.children.length && el.children.length < 12 && !el.querySelector('svg, img, input, select, textarea, button')) {
      var v = Object.prototype.hasOwnProperty.call(M, norm(ent(el.innerHTML))) ? M[norm(ent(el.innerHTML))] : null;
      if (v !== null) { var rc = { el: el, h: el.innerHTML }; el.innerHTML = v; rc.v = el.innerHTML; recs.push(rc); return; }
    }
    for (var n = el.firstChild; n; n = n.nextSibling) walk(n);
  }
  function textNode(n) {
    if (!n.data.trim()) return;
    var p = n.parentNode; if (!p || SKIP[p.nodeName] || (p.closest && p.closest('[data-no-i18n]'))) return;
    var tv = look(n.data);
    if (tv !== null) { var lead = /^\s*/.exec(n.data)[0], trail = /\s*$/.exec(n.data)[0]; var rn = { n: n, d: n.data }; n.data = (lead ? ' ' : '') + tv + (trail ? ' ' : ''); rn.v = n.data; recs.push(rn); }
  }
  function cur(r) { return r.n ? r.n.data : r.a === 'value' ? r.el.value : r.a ? r.el.getAttribute(r.a) : r.el.innerHTML; }
  function revert() {
    for (var i = recs.length - 1; i >= 0; i--) {
      var r = recs[i];
      if (r.t !== undefined) { document.title = r.t; continue; }
      if (r.m) { r.m.setAttribute('content', r.mo); continue; }
      if (cur(r) !== r.v) continue; // re-rendered since: the script wrote English again
      if (r.n) r.n.data = r.d; else if (r.a === 'value') r.el.value = r.o; else if (r.a) r.el.setAttribute(r.a, r.o); else r.el.innerHTML = r.h;
    }
    recs = [];
  }
  var enTitle = document.title, descEl = document.querySelector('meta[name="description"]');

  // watcher: in Spanish, anything the page scripts add or rewrite is switched on the next frame
  var pending = [], queued = false;
  var mo = new MutationObserver(function (list) {
    if (busy || lang !== 'es') return;
    list.forEach(function (m) {
      if (m.type === 'childList') [].forEach.call(m.addedNodes, function (n) { pending.push(n); });
      else if (m.type === 'characterData') pending.push(m.target);
      else if (m.type === 'attributes') pending.push({ attrOnly: m.target });
    });
    if (!queued) { queued = true; requestAnimationFrame(flush); }
  });
  function flush() {
    queued = false; busy = true;
    var list = pending; pending = [];
    list.forEach(function (n) {
      if (n.attrOnly) { if (n.attrOnly.isConnected) attrs(n.attrOnly); return; }
      if (n.isConnected) walk(n);
    });
    mo.takeRecords(); busy = false;
  }
  function watch(on) {
    if (on) mo.observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATTRS });
    else { mo.disconnect(); pending = []; }
  }

  function set(l, save) {
    if (l !== 'es') l = 'en';
    if (l === 'es' && !ready) return load(function () { set(l, save); doc.classList.remove('es-pending'); });
    if (l !== lang) {
      watch(false); busy = true;
      revert(); lang = l; doc.lang = l;
      if (l === 'es') {
        walk(document.body);
        var tt = look(enTitle); if (tt !== null) { recs.push({ t: enTitle }); document.title = tt; }
        if (descEl) { var dv = look(descEl.getAttribute('content')); if (dv !== null) { recs.push({ m: descEl, mo: descEl.getAttribute('content') }); descEl.setAttribute('content', dv); } }
        watch(true);
      } else document.title = enTitle;
      busy = false;
    }
    [].forEach.call(document.querySelectorAll('.lang-btn'), function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-lang') === l)); });
    // keep the language when moving between the three pages
    [].forEach.call(document.querySelectorAll('a[href]'), function (a) {
      var h = a.getAttribute('href');
      if (!/^(index\.html|box-office\.html|credits\.html)/.test(h)) return;
      h = h.replace(/([?&])lang=(es|en)&?/, '$1').replace(/[?&]$/, '').replace(/\?(?=#|$)/, '');
      if (l === 'es') { var parts = h.split('#'); parts[0] += (parts[0].indexOf('?') > -1 ? '&' : '?') + 'lang=es'; h = parts.join('#'); }
      a.setAttribute('href', h);
    });
    if (save) { try { localStorage.setItem(KEY, l); } catch (e) {} }
    document.dispatchEvent(new CustomEvent('jhlang', { detail: l }));
  }
  window.JHL = { t: t, set: set, lang: function () { return lang; }, look: look };

  function init() {
    var l = 'en';
    try { var q = /[?&]lang=(es|en)\b/.exec(location.search); l = q ? q[1] : (localStorage.getItem(KEY) || 'en'); if (q) localStorage.setItem(KEY, l); } catch (e) {}
    [].forEach.call(document.querySelectorAll('.lang-btn'), function (b) { b.addEventListener('click', function () { set(b.getAttribute('data-lang'), true); }); });
    set(l, false);
    // Spanish still loading: set() lifts the guard itself once the Spanish is on the page, so it never paints in English first
    if (l !== 'es' || ready) doc.classList.remove('es-pending');
  }
  // deferred scripts run before DOMContentLoaded, so script.js and box-office.js have built their DOM by then
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
  setTimeout(function () { doc.classList.remove('es-pending'); }, 2500);
})();
