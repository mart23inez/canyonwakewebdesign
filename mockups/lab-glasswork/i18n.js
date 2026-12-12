// EN / ES switch (hand-written Spanish, no translation widget).
// Spanish lives next to the English in the HTML: data-es (text), data-es-alt / -aria / -title / -placeholder / -content (attributes).
// The English is stashed on first run (data-en, data-en-*), so toggling is lossless and clones keep working.
// Site scripts register window.CWI18N.on(fn) to redraw strings they build themselves.
(function () {
  'use strict';
  var KEY = 'cw-glasswork-lang', doc = document.documentElement;
  var hooks = [];
  var I = window.CWI18N = {
    lang: 'en',
    on: function (fn) { hooks.push(fn); },
    t: function (en, es) { return I.lang === 'es' ? es : en; },
    set: set
  };
  function $$(s, r) { return [].slice.call((r || document).querySelectorAll(s)); }
  var AT = [['data-es-aria', 'aria-label', 'data-en-aria'], ['data-es-alt', 'alt', 'data-en-alt'], ['data-es-title', 'title', 'data-en-title'], ['data-es-placeholder', 'placeholder', 'data-en-placeholder'], ['data-es-content', 'content', 'data-en-content']];

  $$('[data-es]').forEach(function (el) { if (!el.hasAttribute('data-en')) el.setAttribute('data-en', el.innerHTML); });
  AT.forEach(function (a) { $$('[' + a[0] + ']').forEach(function (el) { if (!el.hasAttribute(a[2])) el.setAttribute(a[2], el.getAttribute(a[1]) || ''); }); });

  function set(l, save) {
    l = l === 'es' ? 'es' : 'en';
    I.lang = l; doc.lang = l;
    $$('[data-es]').forEach(function (el) { el.innerHTML = el.getAttribute(l === 'es' ? 'data-es' : 'data-en'); });
    AT.forEach(function (a) { $$('[' + a[0] + ']').forEach(function (el) { el.setAttribute(a[1], el.getAttribute(l === 'es' ? a[0] : a[2])); }); });
    $$('.lang-btn').forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-lang') === l)); });
    hooks.forEach(function (fn) { fn(l); });
    if (save) { try { localStorage.setItem(KEY, l); } catch (e) {} }
    doc.classList.remove('i18n-wait');
    // marquees and other width-based measurements: Spanish runs longer, so let them re-measure
    window.dispatchEvent(new Event('resize'));
  }
  $$('.lang-btn').forEach(function (b) { b.addEventListener('click', function () { set(b.getAttribute('data-lang'), true); }); });

  var start = doc.lang === 'es' ? 'es' : 'en';
  try { if (/[?&]lang=es\b/.test(location.search) || (!/[?&]lang=en\b/.test(location.search) && localStorage.getItem(KEY) === 'es')) start = 'es'; } catch (e) {}
  I.lang = start;
  if (start === 'es') set('es', false);
  else { doc.lang = 'en'; $$('.lang-btn').forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-lang') === 'en')); }); doc.classList.remove('i18n-wait'); }
})();
