// Ridgeline EN / ES switch (upgrade 2026-12-12). Hand-written Spanish, no translation widget.
// The Spanish lives in i18n-es.js and is fetched only when someone picks Español (or opens ?lang=es),
// so English visitors never download it. Each text node and label attribute is matched by its exact English
// (whitespace collapsed); RIDGELINE_ES_RX holds the few sentences scripts build with a town or a number in them.
// The English is kept per node, so switching back is lossless. Text the page's own scripts write later
// (the service tag, town card, form messages) is translated as it appears.
(function () {
  'use strict';
  var KEY = 'cw-ridgeline-lang', doc = document.documentElement, hooks = [];
  var I = window.CWI18N = { lang: 'en', on: function (fn) { hooks.push(fn); }, set: set, t: function (s) { return es(s); } };
  var orig = new WeakMap(), attrOrig = new WeakMap(), dictP = null, busy = false, mo = null;
  var ATTRS = ['alt', 'aria-label', 'title', 'placeholder', 'aria-valuetext'];
  var norm = function (t) { return t.replace(/\s+/g, ' ').trim(); };

  function dict() {
    if (!dictP) dictP = new Promise(function (res, rej) {
      if (window.RIDGELINE_ES) return res();
      var s = document.createElement('script'); s.src = 'i18n-es.js?v=ts1'; s.onload = res; s.onerror = rej;
      document.head.appendChild(s);
    });
    return dictP;
  }
  function one(key) {
    var D = window.RIDGELINE_ES || {};
    if (Object.prototype.hasOwnProperty.call(D, key)) return D[key];
    var RX = window.RIDGELINE_ES_RX || [];
    for (var i = 0; i < RX.length; i++) if (RX[i][0].test(key)) return key.replace(RX[i][0], RX[i][1]);
    return null;
  }
  // exact, then a pattern, then sentence by sentence (the tag builds its summary from several), then a comma list
  function es(en) {
    var key = norm(en); if (!key || !/[A-Za-z]/.test(key)) return null;
    var r = one(key); if (r !== null) return r;
    var parts = key.split(/([.!?])\s+(?=[A-Z“])/), out = [];
    if (parts.length > 1) {
      for (var i = 0; i < parts.length; i += 2) { var sen = parts[i] + (parts[i + 1] || ''), t = one(sen); if (t === null) { out = null; break; } out.push(t); }
      if (out) return out.join(' ');
    }
    if (key.indexOf(', ') > 0) { var bits = key.split(', ').map(one); if (bits.every(function (b) { return b !== null; })) return bits.join(', '); }
    return null;
  }
  function keepSpace(src, out) { var a = /^\s*/.exec(src)[0], b = /\s*$/.exec(src)[0]; return a + out + b; }
  function skip(el) { return !el || el.closest('script,style,noscript,[data-no-i18n]'); }

  function trText(n) {
    if (skip(n.parentElement)) return;
    var cur = n.nodeValue, base = orig.has(n) ? orig.get(n) : null;
    if (base !== null && cur === base.es) return;          // already Spanish
    var t = es(cur); if (t === null) return;
    orig.set(n, { en: cur, es: keepSpace(cur, t) });
    n.nodeValue = keepSpace(cur, t);
  }
  function trAttrs(el) {
    if (skip(el)) return;
    ATTRS.forEach(function (a) {
      if (!el.hasAttribute(a)) return;
      var cur = el.getAttribute(a), m = attrOrig.get(el) || {};
      if (m[a] && m[a].es === cur) return;
      var t = es(cur); if (t === null) return;
      m[a] = { en: cur, es: t }; attrOrig.set(el, m); el.setAttribute(a, t);
    });
  }
  function walk(root) {
    if (root.nodeType === 3) return trText(root);
    if (root.nodeType !== 1) return;
    var w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT), n;
    while ((n = w.nextNode())) trText(n);
    trAttrs(root);
    [].forEach.call(root.querySelectorAll('[alt],[aria-label],[title],[placeholder],[aria-valuetext]'), trAttrs);
  }
  function restore(root) {
    var w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT), n;
    while ((n = w.nextNode())) { var o = orig.get(n); if (o && n.nodeValue === o.es) n.nodeValue = o.en; }
    [].forEach.call(root.querySelectorAll('[alt],[aria-label],[title],[placeholder],[aria-valuetext]'), function (el) {
      var m = attrOrig.get(el); if (!m) return;
      Object.keys(m).forEach(function (a) { if (el.getAttribute(a) === m[a].es) el.setAttribute(a, m[a].en); });
    });
  }
  function watch(on) {
    if (!('MutationObserver' in window)) return;
    if (!mo) mo = new MutationObserver(function (ms) {
      if (busy || I.lang !== 'es') return;
      busy = true;
      ms.forEach(function (m) {
        if (m.type === 'characterData') trText(m.target);
        else if (m.type === 'attributes') trAttrs(m.target);
        else [].forEach.call(m.addedNodes, walk);
      });
      busy = false;
    });
    if (on) mo.observe(document.documentElement, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ATTRS });
    else mo.disconnect();
  }
  var meta = document.querySelector('meta[name="description"]'), metaEn = meta && meta.content, titleEn = document.title;

  function set(l, save) {
    l = l === 'es' ? 'es' : 'en';
    var apply = function () {
      I.lang = l; doc.lang = l; busy = true;
      if (l === 'es') { walk(document.body); var D = window.RIDGELINE_ES || {}; if (D.__title) document.title = D.__title; if (meta && D.__desc) meta.content = D.__desc; }
      else { restore(document.body); document.title = titleEn; if (meta) meta.content = metaEn; }
      busy = false; watch(l === 'es');
      [].forEach.call(document.querySelectorAll('[data-href-es]'), function (a) {
        if (!a.hasAttribute('data-href-en')) a.setAttribute('data-href-en', a.getAttribute('href'));
        a.setAttribute('href', a.getAttribute(l === 'es' ? 'data-href-es' : 'data-href-en'));
      });
      [].forEach.call(document.querySelectorAll('.lang-btn'), function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-lang') === l)); });
      hooks.forEach(function (fn) { try { fn(l); } catch (e) {} });
      if (save) { try { localStorage.setItem(KEY, l); } catch (e) {} }
      doc.classList.remove('i18n-wait');
      window.dispatchEvent(new Event('resize'));
    };
    if (l === 'es') dict().then(apply, function () { doc.classList.remove('i18n-wait'); });
    else apply();
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('.lang-btn'); if (!b) return;
    set(b.getAttribute('data-lang'), true);
  });
  var start = doc.lang === 'es' ? 'es' : 'en';
  // let the page's own scripts build their strings first, then translate the lot
  if (start === 'es') { if (document.readyState === 'complete') set('es', false); else window.addEventListener('load', function () { set('es', false); }); }
  else doc.classList.remove('i18n-wait');
})();
