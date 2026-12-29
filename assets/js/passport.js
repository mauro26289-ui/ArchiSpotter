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
      var id = c.id + '/' + m.id, info = {id: id, country: c.country, city: c, monument: m};
      byKey[c.names.es + '|' + m.names.es] = info; byId[id] = info;
    });
  });
  function lang() { var l = document.documentElement.lang; return l === 'en' || l === 'it' ? l : 'es'; }
  function idx() { return {es: 0, en: 1, it: 2}[lang()]; }
  function read() { try { var v = JSON.parse(localStorage.getItem(KEY) || '{}'); return v && typeof v === 'object' && !Array.isArray(v) ? v : {}; } catch (_) { return {}; } }
  function write(v) { try { localStorage.setItem(KEY, JSON.stringify(v)); return true; } catch (_) { return false; } }
  function el(tag, cls, text, parent) {
    var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text;
    if (parent) parent.appendChild(e); return e;
  }
  function plural(n, pair) { return n + ' ' + pair[n === 1 ? 0 : 1]; }
  function flag(code) { return code.length === 2 && /^[a-z]{2}$/.test(code) && code !== 'wo' ? String.fromCodePoint.apply(null, code.toUpperCase().split('').map(function (c) { return 127397 + c.charCodeAt(0); })) : '✦'; }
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
    var stats = el('div', 'passport-stats', null, box);   // the 7 wonders are a collection, not a country or a city
    [[ids.length, w.monuments], [Object.keys(cities).filter(function (c) { return c.indexOf('wo/') !== 0; }).length, w.cities], [Object.keys(countries).filter(function (c) { return c !== 'wo'; }).length, w.countries]].forEach(function (s) {
      var d = el('div', null, null, stats); el('b', null, String(s[0]), d); el('small', null, s[1][s[0] === 1 ? 0 : 1], d);
    });
    if (!ids.length) { el('p', 'passport-empty', w.empty, box); return; }
    el('h4', null, w.stamps, box);
    var stamps = el('div', 'passport-stamps', null, box);
    Object.keys(countries).sort(function (a, b) { return countries[b].length - countries[a].length; }).forEach(function (code) {
      var s = el('div', 'passport-stamp', null, stamps);
      el('span', 'passport-flag', flag(code), s);
      el('b', null, countryName(code), s);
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
    updateButton(); renderPassport();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else setTimeout(init, 0);
  return {visited: function (id) { return !!read()[id]; }, count: function () { return Object.keys(read()).filter(function (id) { return byId[id]; }).length; }};
})();
