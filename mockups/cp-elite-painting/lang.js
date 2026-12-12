// EN / ES switch. Hand-written Spanish lives in es.js (window.CW_ES: English -> Spanish). No widget, no machine translation.
// Walks the page, swaps text and a few attributes, remembers the English so it can swap back. Strings built by script.js go through CW.t().
(function () {
  var KEY = 'cpe-lang';
  var doc = document.documentElement;
  var raw = window.CW_ES || {}, M = {};
  function norm(s) { return String(s).replace(/\s+/g, ' ').trim(); }
  function ent(s) { return s.replace(/&amp;/g, '&').replace(/&nbsp;/g, ' '); }
  Object.keys(raw).forEach(function (k) { M[norm(ent(k))] = raw[k]; });
  var SKIP = { SCRIPT: 1, STYLE: 1, svg: 1, SVG: 1, CANVAS: 1, NOSCRIPT: 1, TEMPLATE: 1, HEAD: 1 };
  var ATTRS = ['alt', 'aria-label', 'placeholder', 'title', 'aria-description'];
  var recs = [], lang = 'en';
  function look(s) { var k = norm(ent(s)); return Object.prototype.hasOwnProperty.call(M, k) ? M[k] : null; }
  function t(en) { if (lang !== 'es') return en; var v = look(en); return v === null ? en : v; }

  // text drawn inside an SVG (labels on illustrations); only keys that are in the dictionary change
  function svgText(svg) {
    [].forEach.call(svg.querySelectorAll('text, tspan, title, desc'), function (t) {
      for (var n = t.firstChild; n; n = n.nextSibling) {
        if (n.nodeType !== 3 || !n.data.trim()) continue;
        var v = look(n.data); if (v === null) continue;
        var rn = { n: n, d: n.data }; n.data = v; rn.v = n.data; recs.push(rn);
      }
    });
  }
  function walk(el) {
    if (el.nodeType === 1 && (el.tagName === 'svg' || el.tagName === 'SVG')) { svgText(el); return; }
    if (el.nodeType !== 1 || SKIP[el.tagName] || el.hasAttribute('data-no-i18n')) return;
    ATTRS.forEach(function (a) {
      if (!el.hasAttribute(a)) return;
      var v = look(el.getAttribute(a));
      if (v !== null) { recs.push({ el: el, a: a, o: el.getAttribute(a), v: v }); el.setAttribute(a, v); }
    });
    if (el.tagName === 'INPUT' && /^(submit|button)$/i.test(el.type) && el.value) {
      var iv = look(el.value); if (iv !== null) { recs.push({ el: el, a: 'value', o: el.value, v: iv }); el.value = iv; }
    }
    if (el.firstChild && el.children.length < 40) {
      var v = look(el.innerHTML);
      if (v !== null) { var rc = { el: el, h: el.innerHTML }; el.innerHTML = v; rc.v = el.innerHTML; recs.push(rc); return; }
    }
    for (var n = el.firstChild; n; n = n.nextSibling) {
      if (n.nodeType === 3) {
        if (!n.data.trim()) continue;
        var tv = look(n.data);
        if (tv !== null) { var lead = /^\s*/.exec(n.data)[0], trail = /\s*$/.exec(n.data)[0]; var rn = { n: n, d: n.data }; n.data = (lead ? ' ' : '') + tv + (trail ? ' ' : ''); rn.v = n.data; recs.push(rn); }
      } else if (n.nodeType === 1) walk(n);
    }
  }
  function cur(r) { return r.n ? r.n.data : r.a === 'value' ? r.el.value : r.a ? r.el.getAttribute(r.a) : r.el.innerHTML; }
  // put the English back (only where script.js has not re-rendered the node since); inside = optional root to limit to
  function revert(inside) {
    var keep = [];
    for (var i = recs.length - 1; i >= 0; i--) {
      var r = recs[i], node = r.n || r.el;
      if (r.t !== undefined || r.m) { if (inside) { keep.push(r); continue; } if (r.t !== undefined) document.title = r.t; else r.m.setAttribute('content', r.mo); continue; }
      if (inside && !inside.contains(node)) { keep.push(r); continue; }
      if (cur(r) !== r.v) continue; // re-rendered since: leave it, the record is stale
      if (r.n) r.n.data = r.d; else if (r.a === 'value') r.el.value = r.o; else if (r.a) r.el.setAttribute(r.a, r.o); else r.el.innerHTML = r.h;
    }
    recs = keep.reverse();
  }
  var enTitle = document.title, descEl = document.querySelector('meta[name="description"]');
  function apply(root) { if (lang !== 'es') return; root = root || document.body; revert(root); walk(root); }
  function set(l, save) {
    if (l !== 'es') l = 'en';
    if (l !== lang) {
      revert(); lang = l; doc.lang = l;
      if (l === 'es') {
        walk(document.body);
        var tt = look(enTitle); if (tt !== null) { recs.push({ t: enTitle }); document.title = tt; }
        if (descEl) { var dv = look(descEl.getAttribute('content')); if (dv !== null) { recs.push({ m: descEl, mo: descEl.getAttribute('content') }); descEl.setAttribute('content', dv); } }
      } else document.title = enTitle;
    }
    [].forEach.call(document.querySelectorAll('.lang-btn'), function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-lang') === l)); });
    if (save) { try { localStorage.setItem(KEY, l); } catch (e) {} }
    document.dispatchEvent(new CustomEvent('cwlang', { detail: l }));
  }
  window.CW = { t: t, apply: apply, set: set, lang: function () { return lang; } };

  function init() {
    var l = 'en';
    try { var q = /[?&]lang=(es|en)\b/.exec(location.search); l = q ? q[1] : (localStorage.getItem(KEY) || 'en'); if (q) localStorage.setItem(KEY, l); } catch (e) {}
    [].forEach.call(document.querySelectorAll('.lang-btn'), function (b) { b.addEventListener('click', function () { set(b.getAttribute('data-lang'), true); }); });
    set(l, false);
    doc.classList.remove('es-pending');
  }
  // deferred scripts run while readyState is 'interactive'; DOMContentLoaded fires after all of them, so script.js has built its DOM by then
  if (document.readyState !== 'complete') document.addEventListener('DOMContentLoaded', init); else init();
  setTimeout(function () { doc.classList.remove('es-pending'); }, 2500);
})();
