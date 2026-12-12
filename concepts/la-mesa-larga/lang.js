// EN / ES switch for La Mesa Larga. Hand-written Spanish lives in es.js (window.CW_ES: English -> Spanish,
// window.CW_ES_RX: [regex, replacement] for text that script.js builds with numbers in it). No widget, no machine translation.
// Walks the page, swaps text and a few attributes, remembers the English so it can swap back. While Spanish is on,
// a MutationObserver translates whatever script.js writes later (toasts, counts, the open sign, the table runner).
(function () {
  var KEY = 'lml-lang';
  var doc = document.documentElement;
  // r16 (weight): es.js (~50 KB) is fetched only when Spanish is asked for, so English visits never download it
  var RX = [], M = {}, dict = false, me = document.currentScript, ES_URL = me ? me.src.replace(/lang.js/, 'es.js') : 'es.js';
  function build() { var raw = window.CW_ES || {}; RX = window.CW_ES_RX || []; M = {}; Object.keys(raw).forEach(function (k) { M[norm(ent(k))] = raw[k]; }); dict = !!window.CW_ES; }
  function needDict(cb) { if (dict || window.CW_ES) { if (!dict) build(); cb(); return; } var sc = document.createElement('script'); sc.src = ES_URL; sc.onload = function () { build(); cb(); }; sc.onerror = function () { doc.classList.remove('es-pending'); }; document.head.appendChild(sc); }
  function norm(s) { return String(s).replace(/\s+/g, ' ').trim(); }
  function ent(s) { return s.replace(/&amp;/g, '&').replace(/&nbsp;/g, ' '); }
  var SKIP = { SCRIPT: 1, STYLE: 1, CANVAS: 1, NOSCRIPT: 1, TEMPLATE: 1, HEAD: 1 };
  var ATTRS = ['alt', 'aria-label', 'placeholder', 'title', 'aria-description'];
  var recs = [], lang = 'en', busy = false;
  function look(s) {
    var k = norm(ent(s));
    if (!k) return null;
    if (Object.prototype.hasOwnProperty.call(M, k)) return M[k];
    for (var i = 0; i < RX.length; i++) { if (RX[i][0].test(k)) return k.replace(RX[i][0], RX[i][1]); }
    return null;
  }
  function t(en) { if (lang !== 'es') return en; var v = look(en); return v === null ? en : v; }

  function svgText(svg) {
    [].forEach.call(svg.querySelectorAll('text, tspan, title, desc'), function (el) {
      for (var n = el.firstChild; n; n = n.nextSibling) {
        if (n.nodeType !== 3 || !n.data.trim()) continue;
        var v = look(n.data); if (v === null || v === n.data) continue;
        var rn = { n: n, d: n.data }; n.data = v; rn.v = n.data; recs.push(rn);
      }
    });
  }
  function textNode(n) {
    if (!n.data.trim() || n.__es === n.data) return;
    var tv = look(n.data);
    if (tv === null) return;
    var lead = /^\s*/.exec(n.data)[0], trail = /\s*$/.exec(n.data)[0];
    var rn = { n: n, d: n.data }; n.data = (lead ? ' ' : '') + tv + (trail ? ' ' : ''); rn.v = n.data; n.__es = n.data; recs.push(rn);
  }
  function walk(el) {
    if (el.nodeType === 3) { if (!el.parentNode || !el.parentNode.closest || !el.parentNode.closest('[data-no-i18n]')) textNode(el); return; }
    if (el.nodeType !== 1) return;
    if (el.tagName === 'svg' || el.tagName === 'SVG') { svgText(el); return; }
    if (SKIP[el.tagName] || el.hasAttribute('data-no-i18n')) return;
    ATTRS.forEach(function (a) {
      if (!el.hasAttribute(a)) return;
      var o = el.getAttribute(a); if (el['__es_' + a] === o) return;
      var v = look(o);
      if (v !== null) { recs.push({ el: el, a: a, o: o, v: v }); el.setAttribute(a, v); el['__es_' + a] = v; }
    });
    if (el.tagName === 'INPUT' && /^(submit|button)$/i.test(el.type) && el.value) {
      var iv = look(el.value); if (iv !== null) { recs.push({ el: el, a: 'value', o: el.value, v: iv }); el.value = iv; }
    }
    if (el.hasAttribute('data-i18n-html')) {
      var hv = look(el.innerHTML);
      if (hv !== null && el.__esh !== el.innerHTML) { var rc = { el: el, h: el.innerHTML }; el.innerHTML = hv; rc.v = el.innerHTML; el.__esh = rc.v; recs.push(rc); return; }
    }
    for (var n = el.firstChild; n; n = n.nextSibling) walk(n);
  }
  function cur(r) { return r.n ? r.n.data : r.a === 'value' ? r.el.value : r.a ? r.el.getAttribute(r.a) : r.el.innerHTML; }
  function revert() {
    for (var i = recs.length - 1; i >= 0; i--) {
      var r = recs[i];
      if (r.t !== undefined) { document.title = r.t; continue; }
      if (r.m) { r.m.setAttribute('content', r.mo); continue; }
      if (cur(r) !== r.v) continue; // rebuilt by script.js since: leave it
      if (r.n) { r.n.data = r.d; r.n.__es = null; }
      else if (r.a === 'value') r.el.value = r.o;
      else if (r.a) { r.el.setAttribute(r.a, r.o); r.el['__es_' + r.a] = null; }
      else { r.el.innerHTML = r.h; r.el.__esh = null; }
    }
    recs = [];
  }
  var enTitle = document.title, descEl = document.querySelector('meta[name="description"]');

  // script.js keeps writing (counts, toasts, open sign, table runner): translate those writes while Spanish is on
  var mo = window.MutationObserver ? new MutationObserver(function (list) {
    if (lang !== 'es' || busy) return;
    busy = true;
    list.forEach(function (m) {
      if (m.type === 'characterData') { walk(m.target); }
      else if (m.type === 'attributes') { walk(m.target); }
      else { [].forEach.call(m.addedNodes, function (n) { walk(n); }); }
    });
    mo.takeRecords();
    busy = false;
  }) : null;
  function watch(on) {
    if (!mo) return;
    if (on) mo.observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ATTRS });
    else mo.disconnect();
  }

  function set(l, save) {
    if (l !== 'es') l = 'en';
    if (l === 'es' && !dict) { needDict(function () { set(l, save); doc.classList.remove('es-pending'); }); return; }
    if (l !== lang) {
      busy = true; watch(false);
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
    [].forEach.call(document.querySelectorAll('a[data-lang-link]'), function (a) {
      var u = a.getAttribute('href').replace(/[?&]lang=(es|en)/, '');
      a.setAttribute('href', u + (u.indexOf('?') > -1 ? '&' : '?') + 'lang=' + (l === 'es' ? 'en' : 'es'));
    });
    if (save) { try { localStorage.setItem(KEY, l); } catch (e) {} }
    document.dispatchEvent(new CustomEvent('cwlang', { detail: l }));
  }
  window.CW = { t: t, set: set, lang: function () { return lang; } };

  function init() {
    var l = 'en';
    try { var q = /[?&]lang=(es|en)\b/.exec(location.search); l = q ? q[1] : (localStorage.getItem(KEY) || 'en'); if (q) localStorage.setItem(KEY, l); } catch (e) {}
    [].forEach.call(document.querySelectorAll('.lang-btn'), function (b) { b.addEventListener('click', function () { set(b.getAttribute('data-lang'), true); }); });
    [].forEach.call(document.querySelectorAll('a[data-lang-link]'), function (a) {
      a.addEventListener('click', function (e) { e.preventDefault(); set(lang === 'es' ? 'en' : 'es', true); });
    });
    set(l, false);
    if (l !== 'es' || dict) doc.classList.remove('es-pending');
  }
  // deferred: runs after script.js and motion.js have built their DOM
  if (document.readyState !== 'complete') document.addEventListener('DOMContentLoaded', init); else init();
  setTimeout(function () { doc.classList.remove('es-pending'); }, 2500);
})();
