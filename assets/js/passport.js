/* Travel passport: "Estuve aquí" on each monument page puts a stamp in a passport kept on the phone
   (localStorage, by the fixed ids of content/: "it/roma/coliseo"). "Mi viaje" shows the passport: totals, the
   stamps of each country and the collections (themes such as the 7 wonders), with how many places of each
   were visited. Nothing leaves the phone. */
window.DimmiPassport = (function () {
  var KEY = 'dimmi_passport';
  var WORDS = {
    es: {mark: 'Estuve aquí', marked: 'Sellado en tu pasaporte', title: 'Mi pasaporte', monuments: ['monumento', 'monumentos'],
      cities: ['ciudad', 'ciudades'], countries: ['país', 'países'], empty: 'Marca «Estuve aquí» en los monumentos que visites y aquí irás juntando sellos.',
      collections: 'Colecciones', done: '¡Completa!', stamps: 'Sellos', undo: 'Quitar sello'},
    en: {mark: 'I was here', marked: 'Stamped in your passport', title: 'My passport', monuments: ['monument', 'monuments'],
      cities: ['city', 'cities'], countries: ['country', 'countries'], empty: 'Tap “I was here” on the monuments you visit and collect stamps here.',
      collections: 'Collections', done: 'Complete!', stamps: 'Stamps', undo: 'Remove stamp'},
    it: {mark: 'Ci sono stato', marked: 'Timbrato nel tuo passaporto', title: 'Il mio passaporto', monuments: ['monumento', 'monumenti'],
      cities: ['città', 'città'], countries: ['paese', 'paesi'], empty: 'Tocca «Ci sono stato» sui monumenti che visiti e raccogli qui i timbri.',
      collections: 'Collezioni', done: 'Completa!', stamps: 'Timbri', undo: 'Togli il timbro'}
  };
  var content = window.DimmiContent || {cities: []};
  var byKey = {}, byId = {};   // "Ciudad|Monumento" (Spanish names) <-> content id
  content.cities.forEach(function (c) {
    (c.monuments || []).forEach(function (m) {
      if (m.ref) return;
      var id = c.id + '/' + m.id, info = {id: id, country: c.country, city: c, monument: m};
      byKey[c.names.es + '|' + m.names.es] = info; byId[id] = info;
    });
  });
  // a place of the modern wonders is also in its own city (ref): one stamp for both
  content.cities.forEach(function (c) {
    (c.monuments || []).forEach(function (m) { if (m.ref && byId[m.ref]) byKey[c.names.es + '|' + m.names.es] = byId[m.ref]; });
  });
  function lang() { var l = document.documentElement.lang; return l === 'en' || l === 'it' ? l : 'es'; }
  function idx() { return {es: 0, en: 1, it: 2}[lang()]; }
  // Kept by storage.js (key 'dimmi_passport'), so that a sync can carry it.
  function read() { return window.ArchiSpotterStorage.value('passport'); }
  function write(v) { return window.ArchiSpotterStorage.setValue('passport', v); }
  function el(tag, cls, text, parent) {
    var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text;
    if (parent) parent.appendChild(e); return e;
  }
  function plural(n, pair) { return n + ' ' + pair[n === 1 ? 0 : 1]; }
  /* A passport stamp: a ring with the country's name and the date of the first visit, and the outline of the
     country inside (assets/data/passport-shapes.js, loaded the first time the passport shows a stamp), in one ink. */
  var SVG = 'http://www.w3.org/2000/svg', shapesLoading = false, uid = 0;
  var WONDER = {wo: 'M14,80L50,22L86,80ZM50,22L58,80M30,54L70,54M22,67L78,67',   // a pyramid, for the 7 ancient wonders
    wm: 'M16,82L16,46A34,34 0 0 1 84,46L84,82ZM32,82L32,52A18,18 0 0 1 68,52L68,82M16,62L32,62M68,62L84,62'};   // an arch, for the modern ones
  var COLLECTIONS = {wo: 'wonders', wm: 'modernwonders'};   // collection country -> its theme, whose name labels the stamp
  function hash(t) { var h = 0; for (var i = 0; i < t.length; i++) h = (h * 31 + t.charCodeAt(i)) | 0; return Math.abs(h); }
  function svg(tag, attrs, parent) { var e = document.createElementNS(SVG, tag); for (var k in attrs) e.setAttribute(k, attrs[k]); if (parent) parent.appendChild(e); return e; }
  function shapes() {
    if (window.DimmiPassportShapes) return window.DimmiPassportShapes;
    if (!shapesLoading) {
      shapesLoading = true;
      var sc = document.createElement('script'); sc.src = './assets/data/passport-shapes.js?v=1'; sc.async = true;
      sc.onload = function () { renderPassport(); }; sc.onerror = function () { shapesLoading = false; };
      document.head.appendChild(sc);
    }
    return null;
  }
  function stampDate(iso) {
    var d = new Date(iso + 'T12:00:00');
    return isNaN(d) ? '' : new Intl.DateTimeFormat(lang(), {month: 'short', year: 'numeric'}).format(d).replace('.', '').toUpperCase();
  }
  function stamp(code, label, date) {
    var id = 'pp' + (++uid), h = hash(code);
    var s = svg('svg', {viewBox: '0 0 120 120', 'class': 'passport-seal ink-' + (h % 4), role: 'img', 'aria-label': label + (date ? ' · ' + date : '')});
    s.style.transform = 'rotate(' + ((h % 17) - 8) + 'deg)';
    var g = svg('g', {fill: 'none', stroke: 'currentColor'}, s);
    svg('circle', {cx: 60, cy: 60, r: 56, 'stroke-width': 2.6}, g);
    svg('circle', {cx: 60, cy: 60, r: 40, 'stroke-width': 1.2}, g);
    var defs = svg('defs', {}, s);
    svg('path', {id: id + 't', d: 'M15,60A45,45 0 0 1 105,60'}, defs);
    svg('path', {id: id + 'b', d: 'M8,60A52,52 0 0 0 112,60'}, defs);
    var top = svg('text', {'class': 'passport-seal-name', 'text-anchor': 'middle'}, s);
    var tp = svg('textPath', {href: '#' + id + 't', startOffset: '50%'}, top);
    var name = label.toUpperCase(); tp.textContent = name;
    top.style.fontSize = Math.min(10, 122 / (name.length * 0.84)).toFixed(1) + 'px';   // long names get smaller letters to fit the arc
    if (date) {
      var bottom = svg('text', {'class': 'passport-seal-date', 'text-anchor': 'middle'}, s);
      var bp = svg('textPath', {href: '#' + id + 'b', startOffset: '50%'}, bottom); bp.textContent = date;
    }
    svg('text', {x: 12, y: 63, 'class': 'passport-seal-star', 'text-anchor': 'middle'}, s).textContent = '★';
    svg('text', {x: 108, y: 63, 'class': 'passport-seal-star', 'text-anchor': 'middle'}, s).textContent = '★';
    var d = WONDER[code] || (shapes() || {})[code];
    if (d) svg('path', {d: d, transform: 'translate(35 35) scale(.5)', fill: 'currentColor', 'fill-opacity': .14, stroke: 'currentColor', 'stroke-width': 2.4, 'stroke-linejoin': 'round'}, s);
    else svg('text', {x: 60, y: 67, 'class': 'passport-seal-code', 'text-anchor': 'middle'}, s).textContent = code.toUpperCase();
    return s;
  }
  function name(obj) { var n = obj.names || {}; return n[lang()] || n.es; }
  function countryName(code) { var n = ((window.ArchiSpotterData || {}).countryNames || {})[code]; return n ? n[idx()] : code; }

  /* Monument page button. */
  var button = null;
  function current() {
    var m = window.ArchiSpotterMonuments && window.ArchiSpotterMonuments.current && window.ArchiSpotterMonuments.current();
    return m ? byKey[m.city[0] + '|' + m.place[0]] : null;
  }
  function updateButton() {
    if (!button) return;
    var info = current(), w = WORDS[lang()];
    button.hidden = !info;
    if (!info) return;
    var on = !!read()[info.id];
    button.setAttribute('aria-pressed', String(on));
    button.querySelector('b').textContent = on ? w.marked : w.mark;
    button.querySelector('small').textContent = on ? w.undo : '';
    button.querySelector('small').hidden = !on;
  }
  function toggle() {
    var info = current(); if (!info) return;
    var v = read();
    if (v[info.id]) delete v[info.id]; else v[info.id] = new Date().toISOString().slice(0, 10);
    if (!write(v)) return;
    updateButton();
    if (v[info.id]) { button.classList.remove('is-stamping'); void button.offsetWidth; button.classList.add('is-stamping'); }
    renderPassport();
  }

  /* "Mi viaje": the passport. */
  var box = null;
  function renderPassport() {
    if (!box) return;
    var v = read(), w = WORDS[lang()], ids = Object.keys(v).filter(function (id) { return byId[id]; });
    box.replaceChildren();
    el('h3', null, w.title, box);
    var cities = {}, countries = {};
    ids.forEach(function (id) { cities[byId[id].city.id] = 1; (countries[byId[id].country] = countries[byId[id].country] || []).push(id); });
    var stats = el('div', 'passport-stats', null, box);   // the 7 wonders are collections, not countries or cities
    [[ids.length, w.monuments], [Object.keys(cities).filter(function (c) { return !COLLECTIONS[c.split('/')[0]]; }).length, w.cities], [Object.keys(countries).filter(function (c) { return !COLLECTIONS[c]; }).length, w.countries]].forEach(function (s) {
      var d = el('div', null, null, stats); el('b', null, String(s[0]), d); el('small', null, s[1][s[0] === 1 ? 0 : 1], d);
    });
    if (!ids.length) { el('p', 'passport-empty', w.empty, box); return; }
    el('h4', null, w.stamps, box);
    var stamps = el('div', 'passport-stamps', null, box);
    Object.keys(countries).sort(function (a, b) { return countries[b].length - countries[a].length; }).forEach(function (code) {
      var s = el('div', 'passport-stamp', null, stamps);
      var first = countries[code].map(function (id) { return v[id]; }).sort()[0];
      var label = COLLECTIONS[code] && window.DimmiThemes ? window.DimmiThemes.name(COLLECTIONS[code], idx()) : countryName(code);
      s.append(stamp(code, label, stampDate(first)));
      el('small', null, countries[code].map(function (id) { return name(byId[id].monument); }).join(' · '), s);
    });
    /* Collections: every theme with up to 40 places; the ones started first, the complete ones on top. */
    var themes = (window.DimmiThemes && window.DimmiThemes.list) || [];
    var rows = themes.map(function (t) {
      var all = Object.keys(byId).filter(function (id) { return window.DimmiThemes.of(byId[id].monument.names.es).indexOf(t.id) >= 0; });
      var got = all.filter(function (id) { return v[id]; }).length;
      return {t: t, all: all.length, got: got};
    }).filter(function (r) { return r.all > 1 && r.all <= 40 && r.got > 0; })
      .sort(function (a, b) { return (b.got / b.all) - (a.got / a.all); });
    if (!rows.length) return;
    el('h4', null, w.collections, box);
    rows.forEach(function (r) {
      var row = el('div', 'passport-collection' + (r.got === r.all ? ' is-done' : ''), null, box);
      var top = el('div', null, null, row);
      el('b', null, window.DimmiThemes.name(r.t.id, idx()), top);
      el('span', null, r.got === r.all ? '🏅 ' + w.done : r.got + ' / ' + r.all, top);
      var bar = el('span', 'passport-bar', null, row); el('i', null, null, bar).style.width = Math.round(100 * r.got / r.all) + '%';
    });
  }

  function init() {
    /* Slightly uneven ink for the seals. */
    var ink = svg('svg', {width: 0, height: 0, 'aria-hidden': 'true', focusable: 'false'});
    ink.style.position = 'absolute';
    var f = svg('filter', {id: 'dimmi-ink', x: '-5%', y: '-5%', width: '110%', height: '110%'}, svg('defs', {}, ink));
    svg('feTurbulence', {type: 'fractalNoise', baseFrequency: '0.9', numOctaves: 2, seed: 3, result: 'n'}, f);
    svg('feDisplacementMap', {'in': 'SourceGraphic', in2: 'n', scale: 1.6, xChannelSelector: 'R', yChannelSelector: 'G'}, f);
    document.body.appendChild(ink);
    var actions = document.querySelector('#monument-detail .monument-actions');
    if (actions) {
      button = document.createElement('button'); button.type = 'button'; button.id = 'monument-visited'; button.className = 'monument-visited';
      button.setAttribute('aria-pressed', 'false'); button.hidden = true;
      el('span', 'monument-visited-icon', '✓', button);
      var t = el('span', null, null, button); el('b', null, null, t); el('small', null, null, t);
      button.addEventListener('click', toggle);
      actions.insertAdjacentElement('afterend', button);
      var title = document.getElementById('monument-name');
      if (title) new MutationObserver(updateButton).observe(title, {childList: true, characterData: true, subtree: true});
    }
    var trip = document.getElementById('view-trip');
    if (trip) { box = document.createElement('section'); box.className = 'passport'; box.id = 'passport'; var list = document.getElementById('saved-trip'); trip.insertBefore(box, list); }
    new MutationObserver(function () { updateButton(); renderPassport(); }).observe(document.documentElement, {attributes: true, attributeFilter: ['lang']});
    document.addEventListener('archispotter:tab', function () { updateButton(); renderPassport(); });
    document.addEventListener('dimmi:data', function (e) { if (e.detail.remote && e.detail.kind === 'passport') { updateButton(); renderPassport(); } });
    updateButton(); renderPassport();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else setTimeout(init, 0);
  return {visited: function (id) { return !!read()[id]; }, count: function () { return Object.keys(read()).filter(function (id) { return byId[id]; }).length; }};
})();
