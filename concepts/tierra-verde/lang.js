/* Tierra Verde: English / Spanish switch (upgrade 2026-12-12).
   Hand-written Spanish lives in es.js (window.TV_ES = { t: {english: spanish}, p: [[regex, replacement]] }).
   Text nodes and a few attributes are swapped in place; the English is kept on each node so switching
   back restores it exactly. A MutationObserver translates anything script.js draws later (plant cards,
   town notes, the confirmation card). Choice: ?lang=es / ?lang=en, then localStorage "tv-lang". */
(function () {
  'use strict';
  var KEY = 'tv-lang';
  var D = window.TV_ES || { t: {}, p: [] };
  var ATTRS = ['alt', 'aria-label', 'placeholder', 'title'];
  var SKIP = { SCRIPT: 1, STYLE: 1, NOSCRIPT: 1, TEXTAREA: 1 };
  var touched = new Set();
  var current = 'en';
  var observer = null;
  var missing = window.__tvMissing = new Set();

  var norm = function (s) { return s.replace(/\s+/g, ' ').trim(); };
  // fold typographic marks so dictionary keys can be typed plainly
  var fold = function (s) { return s.replace(/‑/g, '-').replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/–/g, '-'); };
  var T = {}; Object.keys(D.t).forEach(function (k) { T[fold(norm(k))] = D.t[k]; });
  // D.tr: look one phrase up (used by the pattern functions in es.js for plant names)
  D.tr = function (s) { var k = fold(norm(s)); return Object.prototype.hasOwnProperty.call(T, k) ? T[k] : s; };
  function tr(en) {
    var k = fold(norm(en));
    if (!k || !/[A-Za-z]/.test(k)) return null;
    if (Object.prototype.hasOwnProperty.call(T, k)) return T[k];
    for (var i = 0; i < D.p.length; i++) { if (D.p[i][0].test(k)) return k.replace(D.p[i][0], D.p[i][1]); }
    missing.add(k);
    return null;
  }
  function skipNode(n) {
    for (var p = n.parentNode; p && p.nodeType === 1; p = p.parentNode) {
      if (SKIP[p.tagName] || p.hasAttribute('data-no-tr')) return true;
    }
    return false;
  }
  function doText(n) {
    if (n.__es !== undefined && n.data === n.__es) return;
    if (skipNode(n)) return;
    var es = tr(n.data);
    if (es === null) return;
    var lead = n.data.match(/^\s*/)[0], trail = n.data.match(/\s*$/)[0];
    n.__en = n.data; n.__es = lead + es + trail;
    n.data = n.__es; touched.add(n);
  }
  function doAttrs(el) {
    if (el.nodeType !== 1) return;
    ATTRS.forEach(function (a) {
      if (!el.hasAttribute(a)) return;
      var v = el.getAttribute(a), store = el.__enA || (el.__enA = {}), esStore = el.__esA || (el.__esA = {});
      if (esStore[a] !== undefined && v === esStore[a]) return;
      var es = tr(v); if (es === null) return;
      store[a] = v; esStore[a] = es; el.setAttribute(a, es); touched.add(el);
    });
    if (el.hasAttribute('data-es-href') && !el.__enHref) { el.__enHref = el.getAttribute('href'); el.setAttribute('href', el.getAttribute('data-es-href')); touched.add(el); }
  }
  function walk(root) {
    if (root.nodeType === 3) { doText(root); return; }
    if (root.nodeType !== 1 || SKIP[root.tagName]) return;
    doAttrs(root);
    var w = document.createTreeWalker(root, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT, null);
    var n; while ((n = w.nextNode())) { if (n.nodeType === 3) doText(n); else doAttrs(n); }
  }
  function headToEs() {
    var m = document.querySelector('meta[name="description"]');
    if (D.title) { document.__enTitle = document.__enTitle || document.title; document.title = D.title; }
    if (m && D.description) { m.__en = m.__en || m.getAttribute('content'); m.setAttribute('content', D.description); }
  }
  function headToEn() {
    var m = document.querySelector('meta[name="description"]');
    if (document.__enTitle) document.title = document.__enTitle;
    if (m && m.__en) m.setAttribute('content', m.__en);
  }
  function toEs() {
    walk(document.body); headToEs();
    if (!observer && 'MutationObserver' in window) {
      observer = new MutationObserver(function (ms) {
        if (current !== 'es') return;
        ms.forEach(function (m) {
          if (m.type === 'childList') m.addedNodes.forEach(function (n) { walk(n); });
          else if (m.type === 'characterData') doText(m.target);
          else if (m.type === 'attributes') doAttrs(m.target);
        });
      });
    }
    if (observer) observer.observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ATTRS });
  }
  function toEn() {
    if (observer) observer.disconnect();
    touched.forEach(function (n) {
      if (n.nodeType === 3) { if (n.data === n.__es) n.data = n.__en; n.__es = undefined; }
      else {
        if (n.__enA) Object.keys(n.__enA).forEach(function (a) { if (n.getAttribute(a) === n.__esA[a]) n.setAttribute(a, n.__enA[a]); });
        n.__enA = null; n.__esA = null;
        if (n.__enHref) { n.setAttribute('href', n.__enHref); n.__enHref = null; }
      }
    });
    touched.clear(); headToEn();
  }
  function set(lang, save) {
    if (lang !== 'es') lang = 'en';
    if (lang === current && save !== 'init') return;
    current = lang;
    document.documentElement.lang = lang;
    if (lang === 'es') toEs(); else toEn();
    document.querySelectorAll('[data-lang]').forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-lang') === lang ? 'true' : 'false'); });
    if (save === true) { try { localStorage.setItem(KEY, lang); } catch (e) {} }
    try { var u = new URL(location.href); if (u.searchParams.has('lang')) { u.searchParams.set('lang', lang); history.replaceState(history.state, '', u); } } catch (e) {}
    document.dispatchEvent(new CustomEvent('tvlang', { detail: lang }));
    document.documentElement.classList.remove('tv-es-wait');
  }
  window.TVLang = { set: function (l) { set(l, true); }, get: function () { return current; }, t: function (s) { return current === 'es' ? (tr(s) || s) : s; } };
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-lang]');
    if (!b) return;
    e.preventDefault(); set(b.getAttribute('data-lang'), true);
  });
  var want = 'en';
  try { var q = new URLSearchParams(location.search).get('lang'); want = q || localStorage.getItem(KEY) || 'en'; } catch (e) {}
  if (want === 'es') set('es', 'init');
  else document.documentElement.classList.remove('tv-es-wait');
})();
