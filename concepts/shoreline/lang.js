// Shoreline: EN / ES switch (upgrade 2026-12-12). Hand-written Spanish lives in es.js
// (window.CW_ES: English -> Spanish, window.CW_ES_RX: patterns for sentences script.js builds).
// No widget, no machine translation. Based on the Canyon Wake lang template, plus a
// MutationObserver so text that script.js writes later (filters, ticket, FAQ count) follows the switch.
(function () {
  var KEY = 'shoreline-lang';
  var doc = document.documentElement;
  var RX = [], M = {}, loaded = false, loading = null;
  function norm(s) { return String(s).replace(/\s+/g, ' ').trim(); }
  function ent(s) { return s.replace(/&amp;/g, '&').replace(/&nbsp;/g, ' '); }
  // es.js (about 140 KB before compression) is only fetched when someone picks Spanish
  function prep() { var raw = window.CW_ES || {}; RX = window.CW_ES_RX || []; Object.keys(raw).forEach(function (k) { M[norm(ent(k))] = raw[k]; }); loaded = true; }
  function need(cb) {
    if (loaded) return cb();
    if (window.CW_ES) { prep(); return cb(); }
    if (!loading) { loading = []; var sc = document.createElement('script'); sc.src = 'es.js?v=up1212b'; sc.onload = function () { prep(); loading.forEach(function (f) { f(); }); }; sc.onerror = function () { doc.classList.remove('es-pending'); }; document.head.appendChild(sc); }
    loading.push(cb);
  }
  var SKIP = { SCRIPT: 1, STYLE: 1, svg: 1, SVG: 1, CANVAS: 1, NOSCRIPT: 1, TEMPLATE: 1, HEAD: 1 };
  var ATTRS = ['alt', 'aria-label', 'placeholder', 'title', 'data-label', 'data-all'];
  var recs = [], lang = 'en', mo = null;
  function look(s) {
    var k = norm(ent(s));
    if (!k) return null;
    if (Object.prototype.hasOwnProperty.call(M, k)) return M[k];
    for (var i = 0; i < RX.length; i++) { var m = RX[i][0].exec(k); if (m) return typeof RX[i][1] === 'function' ? RX[i][1].apply(null, m) : k.replace(RX[i][0], RX[i][1]); }
    return null;
  }
  function t(en) { if (lang !== 'es') return en; var v = look(en); return v === null ? en : v; }

  function textNode(n) {
    if (!n.data.trim()) return;
    var v = look(n.data); if (v === null || v === n.data.trim()) return;
    var lead = /^\s*/.exec(n.data)[0], trail = /\s*$/.exec(n.data)[0];
    var rn = { n: n, d: n.data }; n.data = (lead ? ' ' : '') + v + (trail ? ' ' : ''); rn.v = n.data; recs.push(rn);
  }
  function svgText(svg) {
    [].forEach.call(svg.querySelectorAll('text, tspan, textPath, title, desc'), function (el) {
      for (var n = el.firstChild; n; n = n.nextSibling) if (n.nodeType === 3) textNode(n);
    });
    if (svg.hasAttribute('aria-label')) attrs(svg);
  }
  function attrs(el) {
    ATTRS.forEach(function (a) {
      if (!el.hasAttribute(a)) return;
      var v = look(el.getAttribute(a));
      if (v !== null) { recs.push({ el: el, a: a, o: el.getAttribute(a), v: v }); el.setAttribute(a, v); }
    });
  }
  function walk(el) {
    if (el.nodeType === 3) { if (el.parentNode && !(el.parentNode.closest && el.parentNode.closest('[data-no-i18n],script,style'))) textNode(el); return; }
    if (el.nodeType !== 1) return;
    if (el.tagName === 'svg' || el.tagName === 'SVG') { svgText(el); return; }
    if (SKIP[el.tagName] || el.hasAttribute('data-no-i18n')) return;
    attrs(el);
    if (el.firstChild && el.children.length < 40) {
      var v = look(el.innerHTML);
      if (v !== null) { var rc = { el: el, h: el.innerHTML }; el.innerHTML = v; rc.v = el.innerHTML; recs.push(rc); [].forEach.call(el.querySelectorAll('*'), attrs); return; }
    }
    for (var n = el.firstChild; n; n = n.nextSibling) walk(n);
  }
  function cur(r) { return r.n ? r.n.data : r.a ? r.el.getAttribute(r.a) : r.el.innerHTML; }
  function revert() {
    for (var i = recs.length - 1; i >= 0; i--) {
      var r = recs[i];
      if (r.t !== undefined) { document.title = r.t; continue; }
      if (r.m) { r.m.setAttribute('content', r.mo); continue; }
      if (cur(r) !== r.v) continue;
      if (r.n) r.n.data = r.d; else if (r.a) r.el.setAttribute(r.a, r.o); else r.el.innerHTML = r.h;
    }
    recs = [];
  }
  var enTitle = document.title, descEl = document.querySelector('meta[name="description"]');
  function observe(on) {
    if (!window.MutationObserver) return;
    if (!mo) mo = new MutationObserver(function (ms) {
      if (lang !== 'es') return;
      ms.forEach(function (m) {
        if (m.type === 'characterData') { if (m.target.parentNode) walk(m.target); }
        else if (m.type === 'attributes') attrs(m.target);
        else [].forEach.call(m.addedNodes, function (n) { if (n.isConnected) walk(n); });
      });
      mo.takeRecords();
    });
    if (on) mo.observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ['aria-label', 'placeholder', 'title', 'alt'] });
    else mo.disconnect();
  }
  function set(l, save) {
    if (l === 'es' && !loaded) { need(function () { set(l, save); }); return; }
    if (l !== 'es') l = 'en';
    if (l !== lang) {
      observe(false);
      revert(); lang = l; doc.lang = l;
      if (l === 'es') {
        walk(document.body);
        var tt = look(enTitle); if (tt !== null) { recs.push({ t: enTitle }); document.title = tt; }
        if (descEl) { var dv = look(descEl.getAttribute('content')); if (dv !== null) { recs.push({ m: descEl, mo: descEl.getAttribute('content') }); descEl.setAttribute('content', dv); } }
        observe(true);
      } else document.title = enTitle;
    }
    doc.classList.remove('es-pending');
    [].forEach.call(document.querySelectorAll('.lang-btn'), function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-lang') === l)); });
    if (save) { try { localStorage.setItem(KEY, l); } catch (e) {} }
    // keep the choice when moving between the five pages
    [].forEach.call(document.querySelectorAll('a[href$=".html"], a[href*=".html#"], a[href*=".html?"]'), function (a) {
      var h = a.getAttribute('href'); if (/^https?:/.test(h)) return;
      var base = h.replace(/([?&])lang=(es|en)&?/, '$1').replace(/[?&]$/, '').replace(/\?#/, '#');
      if (l === 'es') { var i = base.indexOf('#'); var path = i < 0 ? base : base.slice(0, i), hash = i < 0 ? '' : base.slice(i); base = path + (path.indexOf('?') < 0 ? '?' : '&') + 'lang=es' + hash; }
      if (base !== h) a.setAttribute('href', base);
    });
    document.dispatchEvent(new CustomEvent('cwlang', { detail: l }));
    window.dispatchEvent(new Event('resize'));
  }
  window.CW = { t: t, set: set, lang: function () { return lang; } };

  function init() {
    var l = 'en';
    try { var q = /[?&]lang=(es|en)\b/.exec(location.search); l = q ? q[1] : (localStorage.getItem(KEY) || 'en'); if (q) localStorage.setItem(KEY, l); } catch (e) {}
    [].forEach.call(document.querySelectorAll('.lang-btn'), function (b) { b.addEventListener('click', function () { set(b.getAttribute('data-lang'), true); }); });
    set(l, false);
    if (l !== 'es') doc.classList.remove('es-pending');
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
  setTimeout(function () { doc.classList.remove('es-pending'); }, 2500);
})();
