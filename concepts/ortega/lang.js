// Ortega Street Barbers: EN / ES switch (2026-12-12). Hand-written Spanish lives in es.js (window.CW_ES: English -> Spanish,
// plus window.CW_ES_RULES for sentences script.js builds from parts, like dates and booking summaries). No widget, no machine translation.
// Walks the page, swaps text and a few attributes, and remembers the English so it can swap back. Text that script.js writes later
// (booking steps, calendar, lightbox) is caught by a MutationObserver and translated as it appears. ?lang=es opens in Spanish.
(function () {
  var KEY = 'os-lang';
  var doc = document.documentElement;
  var raw = window.CW_ES || {}, RULES = window.CW_ES_RULES || [], M = {}, REV = {};
  function norm(s) { return String(s).replace(/\s+/g, ' ').trim(); }
  Object.keys(raw).forEach(function (k) { M[norm(k)] = raw[k]; REV[norm(raw[k])] = norm(k); });
  var SKIP = { SCRIPT: 1, STYLE: 1, CANVAS: 1, NOSCRIPT: 1, TEMPLATE: 1, HEAD: 1 };
  var ATTRS = ['alt', 'aria-label', 'title', 'placeholder', 'aria-roledescription'];
  var recs = [], lang = 'en';
  function look(s) {
    var k = norm(s);
    if (!k) return null;
    if (Object.prototype.hasOwnProperty.call(M, k)) return M[k];
    for (var i = 0; i < RULES.length; i++) { var m = RULES[i][0].exec(k); if (m) { var v = RULES[i][1](m, look); if (v != null) return v; } }
    // a summary joined with " · ": translate each part, only if every part is known
    if (k.indexOf(' · ') > 0) {
      var parts = k.split(' · '), outp = [];
      for (var j = 0; j < parts.length; j++) { var pv = look(parts[j]); if (pv === null) { if (/^[\dA-Z]{2}$|^\d+$|^[A-Z][a-z]+( [A-Z][a-z]+)?$/.test(parts[j])) pv = parts[j]; else return null; } outp.push(pv); }
      return outp.join(' · ');
    }
    return null;
  }
  function t(en) { if (lang !== 'es') return en; var v = look(en); return v === null ? en : v; }
  function en(es) { var k = norm(es); return Object.prototype.hasOwnProperty.call(REV, k) ? REV[k] : k; }

  // the rota's day headers are split ("Mo" + "n"); set them whole per column
  var DOW_ES = ['Lu|n', 'Ma|r', 'Mi|é', 'Ju|e', 'Vi|e', 'Sá|b', 'Do|m'];
  function rotaDays() {
    [].forEach.call(document.querySelectorAll('.rota-t thead th[data-dow] abbr'), function (ab) {
      var d = +ab.parentNode.getAttribute('data-dow'), x = ab.querySelector('.d-x'), first = ab.firstChild;
      if (!x || !first || first.nodeType !== 3) return;
      var p = DOW_ES[d].split('|');
      recs.push({ n: first, d: first.data, v: p[0] }); first.data = p[0];
      recs.push({ n: x.firstChild, d: x.firstChild.data, v: p[1] }); x.firstChild.data = p[1];
    });
  }
  function walk(el) {
    if (el.nodeType !== 1 || SKIP[el.tagName] || el.hasAttribute('data-no-i18n')) return;
    if (el.tagName === 'svg' || el.tagName === 'SVG') return;
    ATTRS.forEach(function (a) {
      if (!el.hasAttribute(a)) return;
      var v = look(el.getAttribute(a));
      if (v !== null) { recs.push({ el: el, a: a, o: el.getAttribute(a), v: v }); el.setAttribute(a, v); }
    });
    for (var n = el.firstChild; n; n = n.nextSibling) {
      if (n.nodeType === 3) {
        if (!n.data.trim()) continue;
        if (n.parentNode.classList && n.parentNode.classList.contains('d-x')) continue;
        var tv = look(n.data);
        if (tv !== null) { var lead = /^\s*/.exec(n.data)[0], trail = /\s*$/.exec(n.data)[0]; var rn = { n: n, d: n.data }; n.data = (lead ? ' ' : '') + tv + (trail ? ' ' : ''); rn.v = n.data; recs.push(rn); }
      } else if (n.nodeType === 1) walk(n);
    }
  }
  function cur(r) { return r.n ? r.n.data : r.el.getAttribute(r.a); }
  // put the English back (only where script.js has not re-rendered the node since)
  function revert() {
    for (var i = recs.length - 1; i >= 0; i--) {
      var r = recs[i];
      if (r.t !== undefined) { document.title = r.t; continue; }
      if (r.m) { r.m.setAttribute('content', r.mo); continue; }
      if (cur(r) !== r.v) continue;
      if (r.n) r.n.data = r.d; else r.el.setAttribute(r.a, r.o);
    }
    recs = [];
  }
  var enTitle = document.title, descEl = document.querySelector('meta[name="description"]');
  var mo = null, busy = false;
  function translateNodes(list) {
    busy = true;
    list.forEach(function (n) {
      if (!n.isConnected) return;
      if (n.nodeType === 3) {
        if (!n.data.trim()) return;
        var tv = look(n.data);
        if (tv !== null) { var rn = { n: n, d: n.data }; n.data = (/^\s/.test(n.data) ? ' ' : '') + tv + (/\s$/.test(n.data) ? ' ' : ''); rn.v = n.data; recs.push(rn); }
      } else walk(n);
    });
    if (mo) mo.takeRecords();
    busy = false;
  }
  function observe(on) {
    if (!('MutationObserver' in window)) return;
    if (!mo) mo = new MutationObserver(function (ms) {
      if (busy || lang !== 'es') return;
      var list = [];
      ms.forEach(function (m) {
        if (m.type === 'characterData') list.push(m.target);
        else if (m.type === 'attributes') { if (ATTRS.indexOf(m.attributeName) > -1) list.push({ attr: m.target, a: m.attributeName }); }
        else [].forEach.call(m.addedNodes, function (n) { list.push(n); });
      });
      busy = true;
      var nodes = [];
      list.forEach(function (x) {
        if (x.attr) { var v = look(x.attr.getAttribute(x.a)); if (v !== null) { recs.push({ el: x.attr, a: x.a, o: x.attr.getAttribute(x.a), v: v }); x.attr.setAttribute(x.a, v); } }
        else nodes.push(x);
      });
      busy = false;
      translateNodes(nodes);
    });
    if (on) mo.observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ATTRS });
    else mo.disconnect();
  }
  function set(l, save) {
    if (l !== 'es') l = 'en';
    if (l !== lang) {
      busy = true;
      revert(); lang = l; doc.lang = l;
      if (l === 'es') {
        walk(document.body); rotaDays();
        var tt = look(enTitle); if (tt !== null) { recs.push({ t: enTitle }); document.title = tt; }
        if (descEl) { var dv = look(descEl.getAttribute('content')); if (dv !== null) { recs.push({ m: descEl, mo: descEl.getAttribute('content') }); descEl.setAttribute('content', dv); } }
      } else document.title = enTitle;
      if (mo) mo.takeRecords();
      busy = false;
      observe(l === 'es');
    }
    [].forEach.call(document.querySelectorAll('.lang-btn'), function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-lang') === l)); });
    if (save) { try { localStorage.setItem(KEY, l); } catch (e) {} }
    document.dispatchEvent(new CustomEvent('cwlang', { detail: l }));
  }
  window.CW = { t: t, en: en, set: set, lang: function () { return lang; } };

  function init() {
    var l = 'en';
    try { var q = /[?&]lang=(es|en)\b/.exec(location.search); l = q ? q[1] : (localStorage.getItem(KEY) || 'en'); if (q) localStorage.setItem(KEY, l); } catch (e) {}
    [].forEach.call(document.querySelectorAll('.lang-btn'), function (b) { b.addEventListener('click', function () { set(b.getAttribute('data-lang'), true); }); });
    set(l, false);
    doc.classList.remove('es-pending');
  }
  // deferred scripts run before DOMContentLoaded, so script.js has built its DOM by then
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
  setTimeout(function () { doc.classList.remove('es-pending'); }, 2500);
})();
