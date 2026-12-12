// Aguacates Mexican Food concept: EN/ES toggle, menu board + order slip, live hours, marquees, FAQ, reveals.
(function () {
  var doc = document.documentElement;
  doc.classList.add('js');
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return [].slice.call((r || document).querySelectorAll(s)); }
  var lang = 'en';
  try { if (localStorage.getItem('ag-lang') === 'es') lang = 'es'; } catch (e) {}
  // a ?lang=es (or ?lang=en) link wins, so Derick can text the Spanish version straight to the owner
  var qLang = /[?&]lang=(es|en)\b/.exec(location.search);
  if (qLang) { lang = qLang[1]; try { localStorage.setItem('ag-lang', lang); } catch (e) {} }

  /* ---------- Menu data: dish names and "comes with" lines from their Google menu. No prices (at launch). ---------- */
  var CATS = [
    { id: 'tacos', img: 'm-tacos', en: 'Tacos', es: 'Tacos', alt: ['Three street tacos with onion, cilantro and lime', 'Tres tacos con cebolla, cilantro y limón'],
      note: ['Asada, adobada, pollo asado and carnitas come with guacamole and pico de gallo.', 'Asada, adobada, pollo asado y carnitas llevan guacamole y pico de gallo.'],
      items: [
        ['Carne asada', 'Guacamole and pico de gallo.', 'Guacamole y pico de gallo.'],
        ['Adobada', 'Guacamole and pico de gallo.', 'Guacamole y pico de gallo.'],
        ['Pollo asado', 'Grilled chicken, guacamole and pico de gallo.', 'Pollo a la parrilla, guacamole y pico de gallo.'],
        ['Carnitas', 'Guacamole and pico de gallo.', 'Guacamole y pico de gallo.'],
        ['Cabeza', 'Cilantro and onions.', 'Cilantro y cebolla.'],
        ['Quesabirria', 'Birria, Monterey Jack, onions and cilantro.', 'Birria, queso Monterey Jack, cebolla y cilantro.'],
        ['Fish taco|Taco de pescado', 'Tartar sauce, lettuce and pico de gallo.', 'Salsa tártara, lechuga y pico de gallo.'],
        ['Camarón', 'Shrimp taco on a corn tortilla.', 'Taco de camarón en tortilla de maíz.'],
        ['Mini tacos', 'Asada, adobada, carnitas, pollo asado or cabeza, in a smaller size.', 'Asada, adobada, carnitas, pollo asado o cabeza, en tamaño chico.'],
        ['Beef taco|Taco de res', 'Hard shell with cheese and lettuce.', 'Tortilla dorada con queso y lechuga.']
      ] },
    { id: 'burritos', img: 'm-burritos', en: 'Burritos', es: 'Burritos', alt: ['A burrito cut in half on a clay plate', 'Un burrito partido a la mitad en un plato de barro'],
      note: ['Big, packed burritos. The shredded beef burrito wet is one of their most popular.', 'Burritos grandes y bien llenos. El de res deshebrada mojado es de los más pedidos.'],
      items: [
        ['Carne asada', 'Guacamole and pico de gallo.', 'Guacamole y pico de gallo.'],
        ['California', 'Carne asada, french fries, cheese and pico de gallo.', 'Carne asada, papas fritas, queso y pico de gallo.'],
        ['Shredded beef, wet|Res deshebrada, mojado', 'Shredded beef with bell peppers, onions and tomatoes, served wet.', 'Res deshebrada con chile morrón, cebolla y tomate, mojado.', 'pop'],
        ['Surf & turf', 'Carne asada, shrimp, sour cream, rice and cheese.', 'Carne asada, camarón, crema, arroz y queso.'],
        ['Chile relleno', 'Pico de gallo, lettuce, guacamole and sour cream.', 'Pico de gallo, lechuga, guacamole y crema.'],
        ['Cato', 'Carne asada, pico de gallo, cactus and beans.', 'Carne asada, pico de gallo, nopal y frijoles.'],
        ['Chipotle', 'Carne asada or grilled chicken, chipotle sauce, rice and beans.', 'Carne asada o pollo, salsa chipotle, arroz y frijoles.'],
        ['Shrimp|Camarón', 'Shrimp in red enchilada sauce and pico, with rice and sour cream.', 'Camarón en salsa roja con pico, arroz y crema.'],
        ['Adobada · Carnitas · Pollo asado', 'Each with guacamole and pico de gallo.', 'Cada uno con guacamole y pico de gallo.'],
        ['Vegetarian|Vegetariano', 'Beans, rice, guacamole, sour cream, cheese, lettuce and pico.', 'Frijoles, arroz, guacamole, crema, queso, lechuga y pico.'],
        ['Bean & cheese|Frijol con queso', 'Just beans and cheese.', 'Solo frijoles y queso.']
      ] },
    { id: 'breakfast', img: 'm-breakfast', en: 'Breakfast', es: 'Desayuno', alt: ['A breakfast burrito with rice on a white plate', 'Un burrito de desayuno con arroz en un plato blanco'],
      note: ['Breakfast burritos from the moment they open. Breakfast plates too.', 'Burritos de desayuno desde que abren. También hay platos de desayuno.'],
      items: [
        ['Super breakfast burrito', 'Bacon, sausage, ham, eggs, fries and cheese.', 'Tocino, salchicha, jamón, huevo, papas y queso.', 'pop'],
        ['Machaca & cheese|Machaca con queso', 'Shredded beef, bell peppers, onions, eggs and cheese.', 'Res deshebrada, chile morrón, cebolla, huevo y queso.'],
        ['Chorizo, egg & cheese|Chorizo con huevo y queso', 'Scrambled eggs with chorizo and melted cheese.', 'Huevo revuelto con chorizo y queso.'],
        ['Bacon, egg & cheese|Tocino, huevo y queso', 'Scrambled eggs, crispy bacon and cheese.', 'Huevo revuelto, tocino y queso.'],
        ['Sausage, egg & cheese|Salchicha, huevo y queso', 'Scrambled eggs, sausage and cheese.', 'Huevo revuelto, salchicha y queso.'],
        ['Ham, eggs & cheese|Jamón, huevo y queso', 'Diced ham, scrambled eggs and cheese.', 'Jamón, huevo revuelto y queso.'],
        ['Eggs, fries & cheese|Huevo, papas y queso', 'Scrambled eggs, fries and cheese.', 'Huevo revuelto, papas y queso.']
      ] },
    { id: 'fries', img: 'm-fries', en: 'Fries & nachos', es: 'Papas y nachos', alt: ['Loaded fries with carne asada, cheese and crema', 'Papas cargadas con carne asada, queso y crema'],
      note: ['Regular or medium. All come with beans, guacamole, sour cream, cheese and pico de gallo.', 'Grandes o medianas. Todas llevan frijoles, guacamole, crema, queso y pico de gallo.'],
      items: [
        ['Carne asada fries', 'The house favorite, and the dish reviewers mention most.', 'La favorita de la casa, y la más mencionada en las reseñas.', 'pop'],
        ['Carne asada nachos', 'Same toppings, on chips.', 'Los mismos ingredientes, sobre totopos.', 'pop'],
        ['Surf & turf fries', 'Shrimp and carne asada, with chipotle sauce.', 'Camarón y carne asada, con salsa chipotle.'],
        ['Adobada · Carnitas · Pollo asado fries', 'Pick your meat.', 'Escoge tu carne.'],
        ['Fries & nachos mix|Mitad papas, mitad nachos', 'Half fries, half chips, any meat.', 'Mitad papas, mitad totopos, con la carne que quieras.']
      ] },
    { id: 'plates', img: 'm-plates', en: 'Plates', es: 'Platos', alt: ['Grilled carne asada with salsas and tortillas', 'Carne asada con salsas y tortillas'],
      note: ['Every plate comes with rice and beans. Choose 4 corn or flour tortillas where offered.', 'Todos los platos llevan arroz y frijoles. Escoge 4 tortillas de maíz o harina donde aplique.'],
      items: [
        ['Carne asada plate|Plato de carne asada', 'Guacamole, pico de gallo, lettuce and tortillas.', 'Guacamole, pico de gallo, lechuga y tortillas.'],
        ['Birria plate|Plato de birria', 'Birria de res with cilantro, onions and tortillas.', 'Birria de res con cilantro, cebolla y tortillas.'],
        ['Ranchero steak|Bistec ranchero', 'With tortillas.', 'Con tortillas.'],
        ['Two chiles rellenos|Dos chiles rellenos', 'Cheese-filled, topped with red sauce, guacamole and sour cream.', 'Rellenos de queso, con salsa roja, guacamole y crema.'],
        ['Chimichanga plate|Plato de chimichanga', 'Beef or chicken, topped with guacamole, sour cream, cheese and pico.', 'De res o pollo, con guacamole, crema, queso y pico.'],
        ['Chicken fajitas|Fajitas de pollo', 'With tortillas.', 'Con tortillas.'],
        ['Shrimp plate|Plato de camarón', 'With tortillas.', 'Con tortillas.'],
        ['5 rolled tacos plate|Plato de 5 rolled tacos', 'Beef, topped with guacamole, lettuce and cheese.', 'De res, con guacamole, lechuga y queso.'],
        ['Two-item combos|Combinaciones', 'Taco, enchilada, tostada or burrito, two of them.', 'Taco, enchilada, tostada o burrito, dos a escoger.']
      ] },
    { id: 'tortas', img: 'm-tortas', en: 'Tortas', es: 'Tortas', alt: ['A torta with meat, avocado and cheese', 'Una torta con carne, aguacate y queso'],
      note: ['On a toasted roll, with guacamole and lettuce.', 'En pan tostado, con guacamole y lechuga.'],
      items: [
        ['Milanesa de res', 'Lettuce, cheese, tomato, onion and guacamole.', 'Lechuga, queso, tomate, cebolla y guacamole.', 'pop'],
        ['Carne asada', 'Guacamole and lettuce.', 'Guacamole y lechuga.'],
        ['Adobada', 'Guacamole and lettuce.', 'Guacamole y lechuga.'],
        ['Pollo asado', 'Grilled chicken, guacamole and lettuce.', 'Pollo a la parrilla, guacamole y lechuga.'],
        ['Carnitas', 'Guacamole and lettuce.', 'Guacamole y lechuga.'],
        ['Chorizo · Machaca · Jamón', 'Guacamole and lettuce (ham comes with cheese).', 'Guacamole y lechuga (la de jamón lleva queso).']
      ] },
    { id: 'caldos', img: 'm-caldos', en: 'Caldos & mariscos', es: 'Caldos y mariscos', alt: ['A bowl of red caldo with chiles, onion and lime', 'Un plato de caldo rojo con chile, cebolla y limón'],
      note: ['Soups come with 4 corn or flour tortillas.', 'Los caldos llevan 4 tortillas de maíz o harina.'],
      items: [
        ['Menudo', 'Cilantro, onions, oregano and red pepper flakes on the side.', 'Cilantro, cebolla, orégano y chile quebrado aparte.', 'pop'],
        ['Birria consomé', '32 oz of birria de res in its broth, cilantro and onions.', '32 oz de birria de res en su caldo, con cilantro y cebolla.'],
        ['Caldo de res', 'Beef soup with a side of rice.', 'Caldo de res con arroz aparte.'],
        ['Caldo de pollo', 'Chicken soup with a side of rice.', 'Caldo de pollo con arroz aparte.'],
        ['Caldo de camarón', 'Shrimp soup, cilantro and onions.', 'Caldo de camarón, cilantro y cebolla.'],
        ['Caldo de pescado · Mix', 'Fish, or shrimp and fish together.', 'De pescado, o mixto de camarón y pescado.'],
        ['Coctel de camarón', '32 oz with avocado slices, saltines and lime.', '32 oz con aguacate, galletas saladas y limón.']
      ] },
    { id: 'more', img: 'm-more', en: 'Rolled tacos & more', es: 'Rolled tacos y más', alt: ['Crispy rolled tacos with cheese and crema', 'Rolled tacos dorados con queso y crema'],
      note: ['Rolled tacos come in 3, 5, 6, 12 or 15.', 'Rolled tacos de 3, 5, 6, 12 o 15.'],
      items: [
        ['Rolled tacos', 'Beef, with guacamole, lettuce and cheese.', 'De res, con guacamole, lechuga y queso.', 'pop'],
        ['Quesadillas', 'Cheese, carne asada, pollo asado, camarón or birria.', 'De queso, carne asada, pollo asado, camarón o birria.'],
        ['Enchiladas', 'Two per order in red sauce: cheese, asada, beef, chicken or shrimp.', 'Dos por orden en salsa roja: queso, asada, res, pollo o camarón.'],
        ['Chimichanga', 'Chicken, beef or bean and cheese, topped with guacamole and crema.', 'De pollo, res o frijol con queso, con guacamole y crema.'],
        ['Flying saucer', 'A taco salad with chicken or shredded beef.', 'Ensalada de taco con pollo o res deshebrada.'],
        ['Tostada · Sopes', 'Carne asada tostada and sopes are customer favorites.', 'La tostada y los sopes de asada son de los favoritos.']
      ] },
    { id: 'drinks', img: 'm-drinks', en: 'Aguas frescas', es: 'Aguas frescas', alt: ['Four colorful aguas frescas on a wooden table', 'Cuatro aguas frescas de colores en una mesa'],
      note: ['Aguas frescas in 16 oz or 32 oz. Glass-bottle sodas too.', 'Aguas frescas de 16 o 32 oz. También refrescos de vidrio.'],
      items: [
        ['Horchata', 'Rice water.', 'Agua de arroz.', 'pop'],
        ['Jamaica', 'Hibiscus.', 'De flor de jamaica.'],
        ['Piña', 'Pineapple.', 'De piña.'],
        ['Mexican Coke', 'Glass bottle, cane sugar.', 'En botella de vidrio, con azúcar de caña.'],
        ['Jarritos', 'Mandarina, piña or agua mineral.', 'Mandarina, piña o mineral.'],
        ['Sidral Mundet · Sangría', 'Apple soda, or the non-alcoholic sangría soda.', 'Refresco de manzana, o Sangría sin alcohol.']
      ] }
  ];
  function nm(raw) { var p = raw.split('|'); return lang === 'es' && p[1] ? p[1] : p[0]; }
  var T = {
    add: ['Add', 'Agregar'], added: ['Added', 'Agregado'], pop: ['Popular', 'Popular'],
    none: ['Nothing added yet', 'Aún no agregas nada'], item: ['item', 'platillo'], items: ['items', 'platillos'],
    copied: ['Copied', 'Copiado'], copy: ['Copy list', 'Copiar lista'], more: ['More questions', 'Más preguntas'], fewer: ['Fewer questions', 'Menos preguntas'],
    less: ['One less', 'Uno menos'], plus: ['One more', 'Uno más'], hi: ['Hi! I’d like to order:', '¡Hola! Quisiera ordenar:'], notes: ['Notes', 'Notas'],
    openNow: ['Open now · until ', 'Abierto · hasta '], closedNow: ['Closed now · opens ', 'Cerrado · abre '],
    today8: ['today at 8 am', 'hoy a las 8 am'], tom8: ['tomorrow at 8 am', 'mañana a las 8 am'], mid: ['midnight', 'la medianoche'], eleven: ['11 pm', 'las 11 pm'],
    see: ['See your order', 'Ver tu pedido'], close: ['Close', 'Cerrar']
  };
  function t(k) { return T[k][lang === 'es' ? 1 : 0]; }

  /* ---------- Build the category tabs ---------- */
  var catBox = $('[data-cats]'), board = $('[data-board]'), list = $('[data-items]');
  var bImg = $('[data-board-img]'), bName = $('[data-board-name]'), bNote = $('[data-board-note]');
  var current = 0, order = []; // order: [{key, name(raw), qty}]
  CATS.forEach(function (c, i) {
    var b = document.createElement('button');
    b.type = 'button'; b.className = 'cat'; b.id = 'cat-' + c.id; b.setAttribute('role', 'tab');
    b.setAttribute('aria-controls', 'menu-panel'); b.setAttribute('aria-selected', i === 0 ? 'true' : 'false'); b.tabIndex = i === 0 ? 0 : -1;
    b.innerHTML = '<img src="images/t-' + c.id + '.webp" width="56" height="56" alt="" loading="lazy" decoding="async"><span class="cat-t"></span><span class="cat-n" aria-hidden="true"></span>';
    catBox.appendChild(b);
    b.addEventListener('click', function () { pick(i); });
    b.addEventListener('keydown', function (e) {
      var k = e.key, n = null, tabs = $$('.cat', catBox);
      if (k === 'ArrowRight' || k === 'ArrowDown') n = (i + 1) % tabs.length;
      else if (k === 'ArrowLeft' || k === 'ArrowUp') n = (i - 1 + tabs.length) % tabs.length;
      else if (k === 'Home') n = 0; else if (k === 'End') n = tabs.length - 1;
      if (n !== null) { e.preventDefault(); pick(n, true); }
    });
  });
  function catLabels() {
    $$('.cat', catBox).forEach(function (b, i) {
      $('.cat-t', b).textContent = CATS[i][lang];
      var n = order.filter(function (o) { return o.cat === CATS[i].id; }).reduce(function (s, o) { return s + o.qty; }, 0);
      var badge = $('.cat-n', b); badge.textContent = n ? n : ''; b.classList.toggle('has', !!n);
    });
  }
  var swapT = 0;
  function renderBoard() {
    var c = CATS[current];
    board.setAttribute('aria-labelledby', 'cat-' + c.id);
    bName.textContent = c[lang]; bNote.textContent = c.note[lang === 'es' ? 1 : 0];
    bImg.src = 'images/' + c.img + '.webp'; bImg.alt = c.alt[lang === 'es' ? 1 : 0];
    list.innerHTML = '';
    c.items.forEach(function (it, k) {
      var key = c.id + ':' + k, li = document.createElement('li'), q = qtyOf(key);
      li.className = 'item' + (q ? ' in' : '');
      li.innerHTML = '<div class="it-txt"><h3 class="it-n"></h3><p class="it-d"></p></div><button type="button" class="it-add" data-key="' + key + '"><svg class="ic" width="18" height="18" aria-hidden="true"><use href="#i-' + (q ? 'check' : 'plus') + '"/></svg><span class="it-l"></span></button>';
      var h = $('.it-n', li); h.textContent = nm(it[0]);
      if (it[3] === 'pop') { var s = document.createElement('span'); s.className = 'pop'; s.textContent = t('pop'); h.appendChild(s); }
      $('.it-d', li).textContent = lang === 'es' ? it[2] : it[1];
      var btn = $('.it-add', li);
      $('.it-l', btn).textContent = q ? t('added') + ' · ' + q : t('add');
      btn.setAttribute('aria-label', (q ? t('added') + ' (' + q + '): ' : t('add') + ': ') + nm(it[0]));
      btn.addEventListener('click', function () { add(key, c.id, it[0]); });
      list.appendChild(li);
    });
  }
  function pick(i, focus) {
    if (i === current && !focus) return;
    current = i;
    $$('.cat', catBox).forEach(function (b, k) { var on = k === i; b.setAttribute('aria-selected', on); b.tabIndex = on ? 0 : -1; });
    var tab = $$('.cat', catBox)[i];
    if (focus) tab.focus();
    tab.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: reduce ? 'auto' : 'smooth' });
    clearTimeout(swapT);
    if (reduce) { renderBoard(); return; }
    board.classList.add('is-swapping');
    swapT = setTimeout(function () { renderBoard(); requestAnimationFrame(function () { board.classList.remove('is-swapping'); }); }, 180);
  }

  /* ---------- Order slip ---------- */
  var lines = $('[data-lines]'), count = $('[data-count]'), empty = $('[data-empty]'), notes = $('[data-notes]');
  var bar = $('[data-bar]'), barCount = $('[data-bar-count]'), barOpen = $('[data-bar-open]'), slip = $('[data-slip]'), scrim = $('[data-scrim]');
  function qtyOf(key) { var o = order.filter(function (x) { return x.key === key; })[0]; return o ? o.qty : 0; }
  function total() { return order.reduce(function (s, o) { return s + o.qty; }, 0); }
  function add(key, cat, raw) {
    var o = order.filter(function (x) { return x.key === key; })[0];
    if (o) o.qty++; else order.push({ key: key, cat: cat, raw: raw, qty: 1 });
    document.dispatchEvent(new CustomEvent('order:bump'));
    $$('.tk-art').forEach(function (t) { t.classList.remove('hop'); void t.offsetWidth; t.classList.add('hop'); }); // the drawn ticket hops (CSS; off under reduced motion)
    renderSlip(); renderBoard(); catLabels();
    var btn = $('.it-add[data-key="' + key + '"]'); if (btn) { btn.focus(); btn.classList.add('pulse'); }
  }
  function change(key, d) {
    var o = order.filter(function (x) { return x.key === key; })[0]; if (!o) return;
    o.qty += d; if (o.qty <= 0) order = order.filter(function (x) { return x !== o; });
    renderSlip(); renderBoard(); catLabels();
  }
  // "Carne asada" in Tacos reads "Carne asada · taco" on the slip, so the list makes sense when read out
  var KIND = { tacos: 'taco', burritos: 'burrito', tortas: 'torta' };
  function label(o) { var n = nm(o.raw), k = KIND[o.cat]; return k && n.toLowerCase().indexOf(k) < 0 ? n + ' · ' + k : n; }
  function countText(n) { return n ? n + ' ' + (n === 1 ? t('item') : t('items')) : t('none'); }
  function renderSlip() {
    lines.innerHTML = '';
    order.forEach(function (o) {
      var li = document.createElement('li'); li.className = 'line';
      li.innerHTML = '<span class="ln-q"></span><span class="ln-n"></span><span class="ln-b"><button type="button" class="ln-btn" data-d="-1"><svg class="ic" width="16" height="16" aria-hidden="true"><use href="#i-minus"/></svg></button><button type="button" class="ln-btn" data-d="1"><svg class="ic" width="16" height="16" aria-hidden="true"><use href="#i-plus"/></svg></button></span>';
      $('.ln-q', li).textContent = o.qty + '×';
      $('.ln-n', li).textContent = label(o);
      $$('.ln-btn', li).forEach(function (b) {
        var d = +b.dataset.d;
        b.setAttribute('aria-label', (d < 0 ? t('less') : t('plus')) + ': ' + label(o));
        b.addEventListener('click', function () {
          var idx = order.indexOf(o); change(o.key, d);
          var row = $$('.line', lines)[idx], again = row && order.indexOf(o) === idx ? $('.ln-btn[data-d="' + d + '"]', row) : null;
          (again || count).focus();
        });
      });
      lines.appendChild(li);
    });
    var n = total();
    count.textContent = countText(n); empty.hidden = !!n;
    slip.classList.toggle('has', !!n);
    barCount.textContent = countText(n);
    bar.hidden = !n && !bar.classList.contains('pinned');
    if (n) bar.classList.add('pinned');
  }
  function orderText() {
    var out = [t('hi')];
    order.forEach(function (o) { out.push(o.qty + ' × ' + label(o)); });
    if (notes.value.trim()) out.push(t('notes') + ': ' + notes.value.trim());
    return out.join('\n');
  }
  var copyTxt = $('[data-copy-txt]'), copyT = 0;
  $('[data-copy]').addEventListener('click', function () {
    var txt = orderText();
    function done() { copyTxt.textContent = t('copied'); clearTimeout(copyT); copyT = setTimeout(function () { copyTxt.textContent = t('copy'); }, 1800); }
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt).then(done, done); else done();
  });
  $('[data-clear]').addEventListener('click', function () { order = []; notes.value = ''; renderSlip(); renderBoard(); catLabels(); });

  // phone: the slip is a bottom sheet opened from the order bar
  var sheetMq = window.matchMedia('(max-width: 999px)'), lastFocus = null;
  function openSheet() {
    lastFocus = document.activeElement;
    slip.classList.add('is-sheet-open'); scrim.hidden = false; requestAnimationFrame(function () { scrim.classList.add('on'); });
    barOpen.setAttribute('aria-expanded', 'true'); doc.classList.add('sheet-open');
    setTimeout(function () { var c = $('[data-slip-close]'); if (c) c.focus(); }, reduce ? 0 : 60);
  }
  function closeSheet() {
    if (!slip.classList.contains('is-sheet-open')) return;
    slip.classList.remove('is-sheet-open'); scrim.classList.remove('on');
    setTimeout(function () { scrim.hidden = true; }, reduce ? 0 : 300);
    barOpen.setAttribute('aria-expanded', 'false'); doc.classList.remove('sheet-open');
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }
  barOpen.addEventListener('click', openSheet);
  $('[data-slip-close]').addEventListener('click', closeSheet);
  scrim.addEventListener('click', closeSheet);
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeSheet(); });
  sheetMq.addEventListener('change', function (m) { if (!m.matches) closeSheet(); });
  // the order bar only shows while the menu is on screen
  if ('IntersectionObserver' in window) new IntersectionObserver(function (es) { es.forEach(function (e) { bar.classList.toggle('near', e.isIntersecting); }); }, { rootMargin: '0px 0px -30% 0px' }).observe($('#menu'));

  /* ---------- Live hours (restaurant time, America/Los_Angeles). Google hours: 8 am–11 pm, Fri & Sat until midnight. ---------- */
  function nowLA() {
    try {
      var p = new Intl.DateTimeFormat('en-US', { timeZone: 'America/Los_Angeles', weekday: 'short', hour: 'numeric', minute: 'numeric', hourCycle: 'h23' }).formatToParts(new Date());
      var o = {}; p.forEach(function (x) { o[x.type] = x.value; });
      return { d: { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 }[o.weekday], m: (+o.hour % 24) * 60 + (+o.minute) };
    } catch (e) { var n = new Date(); return { d: n.getDay(), m: n.getHours() * 60 + n.getMinutes() }; }
  }
  var openState = null;
  function paintHours() {
    var n = nowLA(), late = n.d === 5 || n.d === 6, close = late ? 1440 : 1380;
    var open = n.m >= 480 && n.m < close;
    var txt = open ? t('openNow') + (late ? t('mid') : t('eleven')) : t('closedNow') + (n.m < 480 ? t('today8') : t('tom8'));
    var st = $('[data-status-txt]'); if (st) st.textContent = txt;
    var on = $('[data-open-now]'); if (on) on.textContent = txt;
    $$('[data-status], .open-row').forEach(function (el) { el.classList.toggle('is-open', open); el.classList.toggle('is-closed', !open); });
    $$('.hours tr').forEach(function (r) { r.classList.toggle('today', +r.dataset.day === n.d); });
    if (openState !== open) { openState = open; document.dispatchEvent(new CustomEvent('hours:state', { detail: open })); }
    window.__agOpen = open;
  }

  /* ---------- EN / ES ---------- */
  var enCache = new WeakMap();
  // marquee clones (aria-hidden copies) are refreshed from their originals whenever the language is set, so ?lang=es
  // on load and every EN/ES toggle reach them; the copies carry no data-es of their own
  var mqPairs = [];
  function syncClones() {
    mqPairs.forEach(function (p) {
      var k = p[1]; k.innerHTML = p[0].innerHTML;
      $$('[data-es]', k).forEach(function (x) { x.removeAttribute('data-es'); });
      $$('[data-es-alt]', k).forEach(function (x) { x.removeAttribute('data-es-alt'); });
      $$('img', k).forEach(function (im) { im.alt = ''; });
    });
  }
  function setLang(l, save) {
    lang = l; doc.lang = l;
    $$('[data-es]').forEach(function (el) { if (!enCache.has(el)) enCache.set(el, el.innerHTML); el.innerHTML = l === 'es' ? el.dataset.es : enCache.get(el); });
    [['data-es-aria', 'aria-label', 'enAria'], ['data-es-alt', 'alt', 'enAlt'], ['data-es-title', 'title', 'enTitle']].forEach(function (a) {
      $$('[' + a[0] + ']').forEach(function (el) { if (!el.dataset[a[2]]) el.dataset[a[2]] = el.getAttribute(a[1]) || ''; el.setAttribute(a[1], l === 'es' ? el.getAttribute(a[0]) : el.dataset[a[2]]); });
    });
    $$('.lang-btn').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.lang === l)); });
    document.title = l === 'es' ? 'Aguacates Mexican Food #2 | Comida mexicana en Lake Elsinore' : 'Aguacates Mexican Food #2 | Mexican Food in Lake Elsinore';
    catLabels(); renderBoard(); renderSlip(); paintHours(); faqLabel(); syncClones();
    copyTxt.textContent = t('copy');
    if (save) { try { localStorage.setItem('ag-lang', l); } catch (e) {} }
  }
  $$('.lang-btn').forEach(function (b) { b.addEventListener('click', function () { setLang(b.dataset.lang, true); }); });

  /* ---------- Marquees: strip glides left, reviews glide right; pause on hover, focus, touch ---------- */
  $$('[data-marquee]').forEach(function (box) {
    if (reduce) return;
    var track = box.firstElementChild;
    [].slice.call(track.children).forEach(function (c) {
      var k = c.cloneNode(true); k.setAttribute('aria-hidden', 'true');
      $$('[data-es]', k).forEach(function (x) { x.removeAttribute('data-es'); });
      $$('[data-es-alt]', k).forEach(function (x) { x.removeAttribute('data-es-alt'); x.alt = ''; });
      track.appendChild(k); mqPairs.push([c, k]);
    });
    function setDur() { box.style.setProperty('--mq-dur', Math.max(24, (track.scrollWidth / 2) / (box.dataset.marquee === 'right' ? 30 : 40)) + 's'); }
    setDur(); window.addEventListener('resize', setDur);
    box.classList.add('mq-on'); if (box.dataset.marquee === 'right') box.classList.add('mq-right');
    var tm = 0;
    function pause() { clearTimeout(tm); box.classList.add('is-paused'); }
    function resume(ms) { clearTimeout(tm); tm = setTimeout(function () { box.classList.remove('is-paused'); }, ms || 0); }
    box.addEventListener('mouseenter', pause); box.addEventListener('mouseleave', function () { resume(150); });
    box.addEventListener('focusin', pause); box.addEventListener('focusout', function () { resume(300); });
    box.addEventListener('touchstart', pause, { passive: true });
    box.addEventListener('touchend', function () { resume(2200); }, { passive: true });
  });

  /* ---------- FAQ: 3 on phone, 5 on desktop, then More / Fewer ---------- */
  // count only the questions on show: an owner-note question stays hidden unless ?notes=1
  var fl = $('[data-faq]'), qs = $$('.q', fl).filter(function (q) { return !q.classList.contains('owner-note') || doc.classList.contains('show-notes'); }), more = $('.faq-more', fl), fmq = window.matchMedia('(min-width: 761px)');
  function faqLabel() { var openAll = fl.classList.contains('show-all'); $('[data-faq-label]', more).textContent = openAll ? t('fewer') : t('more'); more.classList.toggle('is-less', openAll); }
  function layoutFaq() {
    var n = fmq.matches ? 5 : 3;
    qs.forEach(function (q, i) { q.classList.toggle('is-extra', i >= n); });
    more.hidden = qs.length <= n;
  }
  layoutFaq(); fmq.addEventListener('change', layoutFaq);
  more.addEventListener('click', function () {
    var open = !fl.classList.contains('show-all');
    fl.classList.toggle('show-all', open);
    more.setAttribute('aria-expanded', String(open)); faqLabel();
    if (open) { var first = $('.q.is-extra summary', fl); if (first) first.focus(); }
    else { qs.forEach(function (q) { if (q.classList.contains('is-extra')) q.open = false; }); more.focus(); fl.scrollIntoView({ block: 'nearest', behavior: reduce ? 'auto' : 'smooth' }); }
  });

  /* ---------- Reveals: alternate left / right ---------- */
  if (!reduce && 'IntersectionObserver' in window) {
    var els = $$('.menu-head, .board, .patio-copy, .salsa-photo, .hours-card, .map-card, .rv-head, .faq-side, .q, .visit-head, .ct-side, .ct-form');
    els.forEach(function (el, i) { el.classList.add('rv-in'); if (i % 2) el.classList.add('rv-r'); });
    var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }); }, { rootMargin: '0px 0px -6% 0px', threshold: .06 });
    els.forEach(function (el) { io.observe(el); });
  }

  // first paint
  setLang(lang, false);
  setInterval(paintHours, 60000);
})();

/* ---------- Upgrade 2026-12-12: header scroll state, phone menu, drawn map, contact form ---------- */
(function () {
  var doc = document.documentElement, reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return [].slice.call((r || document).querySelectorAll(s)); }
  function es() { return doc.lang === 'es'; }

  // header: a quiet shadow once the page has moved
  var head = $('.site-head');
  function onScroll() { head.classList.toggle('is-scrolled', window.scrollY > 8); }
  onScroll(); window.addEventListener('scroll', onScroll, { passive: true });

  // phone menu: drops from under the header; closes by reversing the same transition
  var btn = $('[data-menu-btn]'), nav = $('[data-nav]'), scrim = $('[data-nav-scrim]'), mq = window.matchMedia('(min-width: 1100px)'), hideT = 0;
  function setOpen(open, focusBack) {
    if (mq.matches) open = false;
    clearTimeout(hideT);
    btn.setAttribute('aria-expanded', String(open));
    if (open) {
      scrim.hidden = false; nav.classList.add('is-visible');
      requestAnimationFrame(function () { requestAnimationFrame(function () { head.classList.add('nav-open'); }); });
      doc.classList.add('nav-lock');
      setTimeout(function () { var a = $('a', nav); if (a) a.focus(); }, reduce ? 0 : 120);
    } else {
      head.classList.remove('nav-open'); doc.classList.remove('nav-lock');
      hideT = setTimeout(function () { scrim.hidden = true; nav.classList.remove('is-visible'); }, reduce ? 0 : 320);
      if (focusBack) btn.focus();
    }
  }
  btn.addEventListener('click', function () { setOpen(btn.getAttribute('aria-expanded') !== 'true'); });
  scrim.addEventListener('click', function () { setOpen(false); });
  $$('a', nav).forEach(function (a) { a.addEventListener('click', function () { if (!mq.matches) setOpen(false); }); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && btn.getAttribute('aria-expanded') === 'true') setOpen(false, true); });
  nav.addEventListener('keydown', function (e) {
    if (e.key !== 'Tab' || mq.matches || btn.getAttribute('aria-expanded') !== 'true') return;
    var f = $$('a, button', nav), first = f[0], last = f[f.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); btn.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); btn.focus(); }
  });
  mq.addEventListener('change', function () { setOpen(false); });

  // drawn map: swap the <img> for the inline SVG near the screen, so it uses the page fonts; crop it on phones
  var frame = $('[data-map]');
  function crop() {
    var svg = $('svg', frame); if (!svg) return;
    var narrow = frame.clientWidth < 620, furn = $('#mp-furn', svg);
    svg.setAttribute('viewBox', narrow ? '62 44 536 456' : '0 0 800 600');
    if (furn) furn.setAttribute('transform', narrow ? 'translate(62 -100)' : '');
    frame.classList.toggle('is-crop', narrow);
  }
  function loadMap() {
    fetch('images/map-locator.svg').then(function (r) { if (!r.ok) throw r; return r.text(); }).then(function (txt) {
      var svg = new DOMParser().parseFromString(txt, 'image/svg+xml').documentElement;
      if (!svg || svg.nodeName.toLowerCase() !== 'svg') return;
      var img = $('img', frame), alt = img ? img.getAttribute('alt') : '';
      var t = svg.querySelector('title'); if (t && alt) t.textContent = alt;
      frame.replaceChildren(document.importNode(svg, true));
      crop(); frame.classList.add('is-live');
      if (!reduce && 'IntersectionObserver' in window) {
        var io = new IntersectionObserver(function (e) { if (e[0].isIntersecting) { frame.classList.add('pin-in'); io.disconnect(); } }, { threshold: .4 });
        io.observe(frame);
      } else frame.classList.add('pin-in');
    }).catch(function () {});
  }
  if (frame) {
    if ('IntersectionObserver' in window) {
      var near = new IntersectionObserver(function (e) { if (e[0].isIntersecting) { near.disconnect(); loadMap(); } }, { rootMargin: '600px 0px' });
      near.observe(frame);
    } else loadMap();
    window.addEventListener('resize', crop);
    document.addEventListener('click', function (e) {
      if (!e.target.closest('.lang-btn')) return;
      var svg = $('svg title', frame), img = null;
      if (svg) svg.textContent = es() ? 'Mapa: Aguacates Mexican Food #2 en Lakeshore Drive, en la orilla norte del lago Elsinore, al oeste de la I-15' : 'Map: Aguacates Mexican Food #2 on Lakeshore Drive, on the north shore of Lake Elsinore, west of the I-15';
    });
  }

  // contact form: errors next to each field; the endpoint is wired at launch, so nothing is sent from the mockup
  var form = $('[data-form]');
  if (form) {
    var status = $('[data-form-status]', form);
    function check(el) {
      var bad = !el.checkValidity() || (el.required && !el.value.trim());
      var err = el.getAttribute('aria-describedby') && document.getElementById(el.getAttribute('aria-describedby'));
      el.setAttribute('aria-invalid', String(bad)); if (err) err.hidden = !bad;
      return !bad;
    }
    $$('input[required], textarea[required]', form).forEach(function (el) {
      el.addEventListener('blur', function () { if (el.value) check(el); });
      el.addEventListener('input', function () { if (el.getAttribute('aria-invalid') === 'true') check(el); });
    });
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var ok = true, firstBad = null;
      $$('input[required], textarea[required]', form).forEach(function (el) { if (!check(el)) { ok = false; firstBad = firstBad || el; } });
      if (!ok) { status.textContent = ''; firstBad.focus(); return; }
      status.textContent = es() ? 'Esto es una maqueta: el formulario se conecta al lanzar el sitio. No se envió nada.' : 'This is a mockup: the form gets connected at launch. Nothing was sent.';
    });
  }
})();

