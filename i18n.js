/* Canyon Wake: English / Spanish switch.
   The English stays in the HTML (what Google indexes). The Spanish is hand-written and lives in
   i18n-es.js, which only loads when someone picks ES (or opens a link with ?lang=es).
   How it works: each block of text is looked up by its English wording. A block whose only children are
   inline tags (a, strong, em, span, br...) is swapped as a whole, so Spanish word order can differ; its
   links and tags are reused in place, so their href, classes and click handlers stay the same.
   Text that page scripts write later (status lines, the plan explorer, carts) is caught by a
   MutationObserver and translated the same way. Switching back to EN puts the original nodes back.
   The tiny inline script in each page's <head> sets <html lang> and hides the page for a moment when
   Spanish is coming, so there is no flash of English. */
(function () {
  'use strict';
  var KEY = 'cw-lang';
  var h = document.documentElement;
  var lang = h.classList.contains('cw-es') ? 'es' : 'en';
  var D = window.CW_ES || null;       // the Spanish dictionary, once loaded
  var RE = [];                         // [RegExp, replacement] for strings with numbers in them
  var log = [];                        // what we changed, so EN can put it back
  var missing = window.__cwMissing = Object.create(null);
  var INLINE = /^(A|ABBR|B|BDI|BR|CITE|EM|I|MARK|Q|S|SMALL|SPAN|STRONG|SUB|SUP|TIME|U|WBR|DATA)$/;
  var SKIP = /^(SCRIPT|STYLE|NOSCRIPT|TEMPLATE|TEXTAREA|CANVAS|IFRAME|CODE|PRE|style|script)$/;
  var ATTRS = ['alt', 'aria-label', 'placeholder', 'title', 'aria-roledescription', 'aria-valuetext'];
  var mo = null, origTitle = null, esTitle = null;

  function norm(s) { return s.replace(/\s+/g, ' ').trim(); }
  function hasWords(s) { return /[A-Za-z]{2}/.test(s); }
  function skipEl(el) {
    return SKIP.test(el.tagName) || el.hasAttribute('data-i18n-skip') || el.getAttribute('translate') === 'no' ||
      el.classList.contains('cw-lang');
  }
  var ES = new Set();                  // Spanish values, so text that is already Spanish is left alone
  function own(k) { return Object.prototype.hasOwnProperty.call(D, k) ? D[k] : null; }
  /* A pattern's $1, $2 ... are translated too when the dictionary knows them ("Saturday" -> "sábado"). */
  function fill(tpl, m) {
    return tpl.replace(/\$(\$|\d)/g, function (_, g) {
      if (g === '$') return '$';
      var part = m[+g] || '', t = part && hasWords(part) ? (own(part) || viaRe(part) || parts(part)) : null;
      if (t == null && /^[a-z]/.test(part)) {            // "skin fade" inside a sentence: try "Skin fade"
        t = own(part.charAt(0).toUpperCase() + part.slice(1));
        if (t) t = t.charAt(0).toLowerCase() + t.slice(1);
      }
      return t == null ? part : t;
    });
  }
  function viaRe(k) {
    for (var i = 0; i < RE.length; i++) { var m = RE[i][0].exec(k); if (m) return fill(RE[i][1], m); }
    return null;
  }
  /* Text that scripts glue together ("Front $48 · Rear $28", "Starter / Care") is split and each part looked up. */
  var SPLIT = [/( · | \/ | \| | • )/, /(?<=[.!?])(\s+)/, /(, )/];
  function parts(k) {
    for (var s = 0; s < SPLIT.length; s++) {
      var bits = k.split(SPLIT[s]);
      if (bits.length < 3) continue;
      var ok = true;
      for (var j = 0; j < bits.length; j += 2) {
        var b = bits[j].trim();
        if (!b || !hasWords(b) || ES.has(b) || /^[a-z0-9]+([.-][a-z0-9]+)+$/.test(b)) continue;   // slugs and domains stay
        var t = own(b) || viaRe(b) || parts(b);
        if (t == null) { ok = false; break; }
        bits[j] = bits[j].replace(b, t);
      }
      if (ok) return bits.join('');
    }
    return null;
  }
  function lookup(k) {
    if (!k || !hasWords(k) || ES.has(k)) return null;
    var v = own(k);
    if (v == null) v = viaRe(k);
    if (v == null) v = parts(k);
    if (v == null) {                                   // "Skin fade · Sat, Dec 12 ·": a separator left hanging at either end
      var e = /^([·•|\/]\s*)?(.*?)(\s*[·•|\/])?$/.exec(k);
      if ((e[1] || e[3]) && e[2] && hasWords(e[2])) {
        var t = ES.has(e[2]) ? e[2] : (own(e[2]) || viaRe(e[2]) || parts(e[2]));
        if (t != null) v = (e[1] || '') + t + (e[3] || '');
      }
    }
    if (v == null) missing[k] = 1;
    return v;
  }

  /* ---------- text nodes ---------- */
  function doText(n) {
    var raw = n.nodeValue, k = norm(raw);
    if (!k) return;
    var v = lookup(k);
    if (v == null || v === k) return;
    var lead = raw.match(/^\s*/)[0], tail = raw.match(/\s*$/)[0];
    var es = lead + v + tail;
    log.push({ t: 'text', n: n, en: raw, es: es });
    n.nodeValue = es;
  }

  /* ---------- attributes ---------- */
  function doAttrs(el) {
    for (var i = 0; i < ATTRS.length; i++) {
      var a = ATTRS[i], cur = el.getAttribute(a);
      if (!cur) continue;
      var v = lookup(norm(cur));
      if (v == null || v === cur) continue;
      log.push({ t: 'attr', n: el, a: a, en: cur, es: v });
      el.setAttribute(a, v);
    }
    if (el.tagName === 'INPUT' && /^(submit|button)$/.test(el.type) && el.value) {
      var vv = lookup(norm(el.value));
      if (vv != null) { log.push({ t: 'value', n: el, en: el.value, es: vv }); el.value = vv; }
    }
  }

  /* ---------- whole blocks ---------- */
  function isUnit(el) {
    var all = el.getElementsByTagName('*');
    for (var i = 0; i < all.length; i++) if (!INLINE.test(all[i].tagName)) return false;
    return true;
  }
  function elKids(n) { var r = []; for (var c = n.firstChild; c; c = c.nextSibling) if (c.nodeType === 1) r.push(c); return r; }
  function onlyChild(el) { // the single element child, when the text around it is blank
    var k = elKids(el); if (k.length !== 1) return null;
    for (var c = el.firstChild; c; c = c.nextSibling) if (c.nodeType === 3 && c.nodeValue.trim()) return null;
    return k[0];
  }
  function fits(el, f) { // same inline tags, in the same order, at every level
    var a = elKids(el), b = elKids(f);
    if (a.length !== b.length) return false;
    for (var i = 0; i < a.length; i++) if (a[i].tagName !== b[i].tagName || !fits(a[i], b[i])) return false;
    return true;
  }
  function swap(el, f) {
    var a = elKids(el), b = elKids(f), j = 0, before = Array.prototype.slice.call(el.childNodes), next = [];
    for (var c = f.firstChild; c; c = c.nextSibling) {
      if (c.nodeType === 3) next.push(document.createTextNode(c.nodeValue));
      else if (c.nodeType === 1) { var o = a[j++]; swap(o, b[j - 1]); next.push(o); }
    }
    log.push({ t: 'kids', n: el, en: before, es: next });
    el.replaceChildren.apply(el, next);
  }
  var tpl = document.createElement('template');
  function frag(v) { tpl.innerHTML = v; return tpl.content; }
  function doUnit(el) {
    var k = norm(el.textContent);
    if (!k || !hasWords(k)) return true;
    var v = lookup(k);
    if (v == null) { delete missing[k]; return false; }
    if (v === k) return true;
    var f = frag(v), target = el;
    if (!elKids(f).length) { // plain value: pass through single wrappers like <li><a>...</a></li>
      var c; while ((c = onlyChild(target))) target = c;
      if (elKids(target).length) return false;
    }
    if (!fits(target, f)) return false;
    swap(target, f);
    return true;
  }

  /* ---------- walking ---------- */
  function visit(el) {
    if (el.nodeType === 3) { doText(el); return; }
    if (el.nodeType !== 1) return;
    if (el.tagName === 'TEXTAREA' && !el.closest('[data-i18n-skip]')) { doAttrs(el); return; }   // placeholder only, never what was typed
    if (skipEl(el)) return;
    doAttrs(el);
    if (el.tagName === 'OPTION' && !el.hasAttribute('value')) el.setAttribute('value', el.textContent); // keep what the form sends
    if (isUnit(el) && el.firstChild && doUnit(el)) {
      var subs = el.getElementsByTagName('*');
      for (var i = 0; i < subs.length; i++) doAttrs(subs[i]);
      return;
    }
    for (var c = el.firstChild, nx; c; c = nx) { nx = c.nextSibling; visit(c); }
  }
  function fixTitle() {
    var cur = document.title;
    if (!D || cur === esTitle) return;
    origTitle = cur;                      // the page may change its own title (compare.js does)
    var v = lookup(norm(cur));
    if (v) { esTitle = v; document.title = v; }
  }

  function apply() {
    if (!D || lang !== 'es') return;
    visit(document.body);
    fixTitle();
    if (mo) mo.takeRecords();
  }
  function restore() {
    for (var i = log.length - 1; i >= 0; i--) {
      var r = log[i], n = r.n;
      if (r.t === 'text') { if (n.nodeValue === r.es) n.nodeValue = r.en; }
      else if (r.t === 'attr') { if (n.getAttribute(r.a) === r.es) n.setAttribute(r.a, r.en); }
      else if (r.t === 'value') { if (n.value === r.es) n.value = r.en; }
      else if (r.es.length === n.childNodes.length && r.es.every(function (x, j) { return n.childNodes[j] === x; })) n.replaceChildren.apply(n, r.en);
    }
    log = [];
    if (origTitle != null && document.title === esTitle) document.title = origTitle;
    if (mo) mo.takeRecords();
  }

  /* Page scripts that write text later (status lines, carts, the plan explorer, the sample switcher) */
  function watch() {
    if (mo || !('MutationObserver' in window)) return;
    mo = new MutationObserver(function (list) {
      if (lang !== 'es' || !D) return;
      for (var i = 0; i < list.length; i++) {
        var m = list[i], t = m.target;
        if (m.type === 'characterData') {
          var p = t.parentNode;
          if (p && p.nodeType === 1 && !p.closest('[data-i18n-skip],.cw-lang')) { if (isUnit(p) && doUnit(p)) continue; doText(t); }
        } else if (m.type === 'attributes') {
          if (t.nodeType === 1 && !t.closest('[data-i18n-skip],.cw-lang')) doAttrs(t);
        } else {
          if (t.nodeType === 1 && (t.closest('[data-i18n-skip],.cw-lang') || t.tagName === 'TEXTAREA')) continue;
          if (t.nodeType === 1 && isUnit(t) && t.textContent.trim()) { if (doUnit(t)) continue; }
          for (var j = 0; j < m.addedNodes.length; j++) if (m.addedNodes[j].isConnected) visit(m.addedNodes[j]);
        }
      }
      mo.takeRecords();
    });
    var tt = document.querySelector('title');
    if (tt) new MutationObserver(function () { if (lang === 'es') fixTitle(); }).observe(tt, { childList: true, characterData: true, subtree: true });
    mo.observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ATTRS });
  }

  /* ---------- the dictionary ---------- */
  var waiting = [];
  function ready() {
    D = window.CW_ES || D;
    if (D) { ES = new Set(); for (var k in D) if (typeof D[k] === 'string') {
      ES.add(norm(D[k].replace(/<[^>]*>/g, '')));
      D[k].split(/<[^>]*>/).forEach(function (x) { x = norm(x); if (x) ES.add(x); });   // pieces too ("Desde $65")
    } }
    if (D && D.__re) { RE = D.__re.map(function (p) { return [new RegExp(p[0]), p[1]]; }); }
    var w = waiting; waiting = []; w.forEach(function (f) { f(); });
  }
  function need(cb) {
    if (D) { cb(); return; }
    waiting.push(cb);
    if (!document.querySelector('script[data-cw-es]')) {
      var s = document.createElement('script');
      s.src = '/i18n-es.js?v=1'; s.async = true; s.setAttribute('data-cw-es', '');
      s.onerror = reveal;
      document.head.appendChild(s);
    }
  }
  window.addEventListener('cw-es-ready', ready);
  function reveal() { h.classList.remove('cw-wait'); }

  /* ---------- the switch ---------- */
  function buttons() { return document.querySelectorAll('.cw-lang [data-lang]'); }
  function paint() {
    var b = buttons();
    for (var i = 0; i < b.length; i++) b[i].setAttribute('aria-pressed', String(b[i].getAttribute('data-lang') === lang));
  }
  function set(l, save) {
    if (l !== 'es') l = 'en';
    if (save) { try { localStorage.setItem(KEY, l); } catch (e) {} }
    if (l === lang && (l === 'en' || log.length)) { paint(); return; }
    lang = l;
    h.lang = l;
    h.classList.toggle('cw-es', l === 'es');
    paint();
    if (l === 'es') need(function () { apply(); reveal(); document.dispatchEvent(new CustomEvent('cw-lang', { detail: l })); });
    else { restore(); document.dispatchEvent(new CustomEvent('cw-lang', { detail: l })); }
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('.cw-lang [data-lang]');
    if (b) set(b.getAttribute('data-lang'), true);
  });
  // fetch the Spanish early when someone reaches for the switch
  ['pointerenter', 'focusin'].forEach(function (ev) {
    document.addEventListener(ev, function (e) { if (e.target.closest && e.target.closest('.cw-lang') && lang === 'en') need(function () {}); }, true);
  });

  function start() {
    if (window.CW_ES) ready();
    paint();
    watch();
    if (lang === 'es') need(function () { apply(); reveal(); });
    else reveal();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();

  // a page restored from the back/forward cache keeps its old language; follow the saved choice
  window.addEventListener('pageshow', function (e) {
    if (!e.persisted) return;
    var l; try { l = localStorage.getItem(KEY); } catch (x) {}
    if (l && l !== lang) set(l, false);
  });

  window.CWi18n = { set: set, lang: function () { return lang; }, ready: ready };
})();
