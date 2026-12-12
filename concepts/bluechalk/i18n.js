// Bluechalk EN / ES switch (upgrade 2026-12-12). Hand-written Spanish, no translation widget.
// The Spanish lives in i18n-es.js as a dictionary keyed by the English text of each text node
// (whitespace-normalised), plus a second dictionary for attributes (alt, aria-label, title, placeholder,
// meta description). Working at text-node level leaves icons, links and script hooks untouched.
// English is kept on each node (node.__en), so switching back is lossless. ?lang=es links work,
// and the choice is remembered. Site scripts use CWI18N.t(en, es) for strings they build themselves.
(function () {
  'use strict';
  var KEY = 'cw-bc-lang', doc = document.documentElement, hooks = [];
  var D = window.BC_ES || {}, DA = window.BC_ES_ATTR || {};
  var I = window.CWI18N = {
    lang: 'en',
    on: function (fn) { hooks.push(fn); },
    t: function (en, es) { return I.lang === 'es' ? es : en; },
    set: set
  };
  var SKIP = { SCRIPT: 1, STYLE: 1, NOSCRIPT: 1, TEMPLATE: 1, TEXTAREA: 1 };
  var ATTRS = ['alt', 'aria-label', 'title', 'placeholder'];
  function norm(s) { return s.replace(/\s+/g, ' ').trim(); }
  function texts(root) {
    var out = [], w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
      acceptNode: function (n) {
        var p = n.parentNode;
        while (p && p !== root) { if (SKIP[p.nodeName] || (p.hasAttribute && p.hasAttribute('data-no-i18n'))) return NodeFilter.FILTER_REJECT; p = p.parentNode; }
        return /\S/.test(n.nodeValue) ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_SKIP;
      }
    });
    while (w.nextNode()) out.push(w.currentNode);
    return out;
  }
  function swapText(n, l) {
    if (n.__en === undefined) {
      var k = norm(n.nodeValue);
      if (!D[k]) return;
      n.__en = n.nodeValue;
    }
    if (l === 'es') {
      var en = n.__en, es = D[norm(en)];
      if (!es) return;
      var lead = /^\s*/.exec(en)[0], trail = /\s*$/.exec(en)[0];
      n.nodeValue = lead + es + trail;
    } else n.nodeValue = n.__en;
  }
  function swapAttrs(l) {
    ATTRS.forEach(function (a) {
      [].forEach.call(document.querySelectorAll('[' + a + ']'), function (el) {
        var store = 'data-en-' + a;
        var en = el.hasAttribute(store) ? el.getAttribute(store) : el.getAttribute(a);
        var es = DA[norm(en || '')];
        if (!es) return;
        if (!el.hasAttribute(store)) el.setAttribute(store, en);
        el.setAttribute(a, l === 'es' ? es : en);
      });
    });
    var md = document.querySelector('meta[name="description"]');
    if (md) {
      if (!md.hasAttribute('data-en')) md.setAttribute('data-en', md.content);
      var e2 = DA[norm(md.getAttribute('data-en'))]; if (e2) md.content = l === 'es' ? e2 : md.getAttribute('data-en');
    }
    if (!doc.hasAttribute('data-en-title')) doc.setAttribute('data-en-title', document.title);
    var t = DA[norm(doc.getAttribute('data-en-title'))]; if (t) document.title = l === 'es' ? t : doc.getAttribute('data-en-title');
  }
  function set(l, save) {
    l = l === 'es' ? 'es' : 'en';
    I.lang = l; doc.lang = l;
    texts(document.body).forEach(function (n) { swapText(n, l); });
    swapAttrs(l);
    [].forEach.call(document.querySelectorAll('.lang-btn'), function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-lang') === l)); });
    hooks.forEach(function (fn) { try { fn(l); } catch (e) {} });
    if (save) { try { localStorage.setItem(KEY, l); } catch (e) {} }
    doc.classList.remove('i18n-wait');
    window.dispatchEvent(new Event('resize'));
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('.lang-btn');
    if (b) set(b.getAttribute('data-lang'), true);
  });
  var start = doc.lang === 'es' ? 'es' : 'en';
  I.lang = start;
  if (start === 'es') set('es', false);
  else { doc.lang = 'en'; doc.classList.remove('i18n-wait'); }
})();
