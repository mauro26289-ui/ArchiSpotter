/* Historia y patrimonio: the themed route list, and a route page with its map and stops.
   Opening a stop shows the full monument page; going back from it returns here (see returnToRoute). */
(function () {
  'use strict';
  /* Themes with at least one route, in the order of content/themes.json (their names come from there too). */
  function themeList() {
    return ((window.DimmiThemes && window.DimmiThemes.list) || []).map(function (t) { return t.id; })
      .filter(function (id) { return routes().some(function (r) { return r.themes.indexOf(id) >= 0; }); });
  }
  function themeName(id) { return window.DimmiThemes ? window.DimmiThemes.name(id, idx()) : id; }
  var W = {
    es: {intro: 'Recorridos a pie por época y cultura. Cada parada abre la ficha completa del lugar.', all: 'Todas',
      stops: 'paradas', none: 'Estamos preparando rutas de este tema.', stopsTitle: 'Las paradas', tipTitle: 'Antes de salir',
      walk: '▶︎ Empezar paseo guiado', trip: '＋ Agregar a Mi viaje', inTrip: '✓ En Mi viaje', maps: 'Abrir el recorrido en Google Maps',
      mapNote: 'Línea recta entre paradas: sigue el camino que indica cada parada.', open: 'Ver ficha ›', km: 'km a pie', mapOff: 'Mapa no disponible'},
    en: {intro: 'Walking routes by era and culture. Each stop opens the place’s full page.', all: 'All',
      stops: 'stops', none: 'Routes on this theme are on their way.', stopsTitle: 'The stops', tipTitle: 'Before you go',
      walk: '▶︎ Start guided walk', trip: '＋ Add to My trip', inTrip: '✓ In My trip', maps: 'Open the route in Google Maps',
      mapNote: 'Straight lines between stops: follow the directions given at each stop.', open: 'View page ›', km: 'km on foot', mapOff: 'Map unavailable'},
    it: {intro: 'Itinerari a piedi per epoca e cultura. Ogni tappa apre la scheda completa del luogo.', all: 'Tutti',
      stops: 'tappe', none: 'Stiamo preparando itinerari su questo tema.', stopsTitle: 'Le tappe', tipTitle: 'Prima di partire',
      walk: '▶︎ Inizia la passeggiata guidata', trip: '＋ Aggiungi al mio viaggio', inTrip: '✓ Nel mio viaggio', maps: 'Apri il percorso in Google Maps',
      mapNote: 'Linee rette tra le tappe: segui le indicazioni di ogni tappa.', open: 'Vedi scheda ›', km: 'km a piedi', mapOff: 'Mappa non disponibile'}
  };
  var theme = 'all', current = null, map = null, host = null, language = 'es', reveal = null, returning = null;
  function routes() { return window.ArchiSpotterRouteData || []; }
  function idx() { return {es: 0, en: 1, it: 2}[language] || 0; }
  function loose(s) { return String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(); }
  function add(tag, text, parent, cls) { var el = document.createElement(tag); if (text) el.textContent = text; if (cls) el.className = cls; if (parent) parent.append(el); return el; }
  function city(route) { return ((window.ArchiSpotterData.countryCitySamples || {})[route.country] || []).find(function (c) { return c[0] === route.city; }); }
  function place(route, stop) {
    var c = city(route), name = loose(stop.monument);
    return c && (c[4] || []).find(function (p) { return p.slice(0, 3).some(function (n) { return loose(n) === name; }); });
  }
  function photo(p) { var list = p && window.ArchiSpotterPhotos && window.ArchiSpotterPhotos.getImages(p); return list && list.length ? list[0] : ''; }
  /* The route's picture: the first stop's photo; if it does not load, the next stop's, so a route keeps a picture. */
  function covers(r) { return r.stops.map(function (s) { return photo(place(r, s)); }).filter(Boolean); }
  function picture(img, list, card) { var n = 0; if (card) window.DimmiThumbs.set(img, list[0]); else img.src = list[0]; img.onerror = function () { if (++n < list.length) img.src = list[n]; else img.remove(); }; }
  function km(route) {
    var total = 0;
    route.stops.forEach(function (s, n) {
      if (!n) return;
      var a = route.stops[n - 1].at, b = s.at, r = Math.PI / 180;
      var x = (b[1] - a[1]) * r * Math.cos((a[0] + b[0]) / 2 * r), y = (b[0] - a[0]) * r;
      total += Math.sqrt(x * x + y * y) * 6371;
    });
    return Math.max(0.5, Math.round(total * 1.3 * 2) / 2);  // streets are about 30% longer than a straight line
  }
  function closeMap() { if (map) { map.remove(); map = null; } }
  function draw() {
    closeMap();
    var w = W[language] || W.es, i = idx();
    var root = add('section', '', null, 'routes-guide');
    host.replaceChildren(root);
    if (!current) list(root, w, i); else detail(root, w, i);
  }
  function list(root, w, i) {
    add('p', w.intro, root, 'routes-intro');
    var chips = add('div', '', root, 'routes-themes');
    ['all'].concat(themeList()).forEach(function (key) {
      var b = add('button', key === 'all' ? w.all : themeName(key), chips, 'routes-theme');
      b.type = 'button';
      b.setAttribute('aria-pressed', String(theme === key));
      b.onclick = function () { theme = key; draw(); };
    });
    var shown = routes().filter(function (r) { return theme === 'all' || r.themes.indexOf(theme) >= 0; });
    if (!shown.length) { add('p', w.none, root, 'routes-none'); return; }
    var grid = add('div', '', root, 'routes-list');
    shown.forEach(function (r) {
      var card = add('button', '', grid, 'route-card');
      card.type = 'button';
      var list = covers(r);
      if (list.length) { var img = add('img', '', card); img.alt = ''; img.loading = 'lazy'; picture(img, list, true); }
      var text = add('span', '', card, 'route-card-text');
      add('small', r.themes.map(themeName).join(' · ') + ' · ' + city(r)[i], text);
      add('b', r.title[i], text);
      add('span', r.summary[i], text, 'route-card-summary');
      add('span', r.stops.length + ' ' + w.stops + ' · ' + km(r).toLocaleString(['es', 'en', 'it'][i]) + ' ' + w.km, text, 'route-card-meta');
      card.onclick = function () { current = r.id; draw(); if (reveal) reveal(document.getElementById('travel-preview')); };
    });
  }
  function detail(root, w, i) {
    var r = routes().find(function (x) { return x.id === current; });
    if (!r) { current = null; draw(); return; }
    var c = city(r);
    var hero = add('div', '', root, 'route-hero');
    var list = covers(r);
    if (list.length) { var img = add('img', '', hero); img.alt = ''; picture(img, list); }
    var heroText = add('div', '', hero, 'route-hero-text');
    add('small', c[i] + ' · ' + r.themes.map(themeName).join(' · '), heroText);
    add('h4', r.title[i], heroText);
    add('p', r.stops.length + ' ' + w.stops + ' · ' + km(r).toLocaleString(['es', 'en', 'it'][i]) + ' ' + w.km + ' · ' + r.time[i], root, 'route-meta');
    add('p', r.intro[i], root, 'route-intro');
    var actions = add('div', '', root, 'route-actions');
    if (window.DimmiWalk) {
      var walk = add('button', w.walk, actions, 'route-walk'); walk.type = 'button';
      walk.onclick = function () {
        window.DimmiWalk.start({title: r.title, stops: r.stops.map(function (s) {
          var p = place(r, s);
          return {names: p ? p.slice(0, 3) : [s.monument, s.monument, s.monument], at: s.at, place: p || null, city: c, country: r.country, walk: s.walk};
        })});
      };
    }
    var trip = add('button', '', actions, 'route-trip');
    trip.type = 'button';
    var keys = r.stops.map(function (s) { var p = place(r, s); return p ? r.city + '|' + p[0] : null; }).filter(Boolean);
    function inTrip() { var saved = window.ArchiSpotterStorage.read('archispotter_preview_trip'); return keys.every(function (k) { return saved.indexOf(k) >= 0; }); }
    function label() { var on = inTrip(); trip.textContent = on ? w.inTrip : w.trip; trip.setAttribute('aria-pressed', String(on)); }
    trip.onclick = function () {
      var saved = window.ArchiSpotterStorage.read('archispotter_preview_trip'), on = inTrip();
      saved = on ? saved.filter(function (k) { return keys.indexOf(k) < 0; }) : saved.concat(keys.filter(function (k) { return saved.indexOf(k) < 0; }));
      if (!window.ArchiSpotterStorage.write('archispotter_preview_trip', saved)) return;
      document.dispatchEvent(new CustomEvent('archispotter:saved-change'));
      label();
      var l = {es: 0, en: 1, it: 2}[document.documentElement.lang] || 0;
      window.DimmiDialog.notice('«' + (r.title[l] || r.title[0]) + '» ' + (on ? ['quitada de Mi viaje', 'removed from My trip', 'tolto da Il mio viaggio'] : ['agregada a Mi viaje', 'added to My trip', 'aggiunto a Il mio viaggio'])[l]);
    };
    label();
    var pts = r.stops.map(function (s) { return s.at.join(','); });
    var gmaps = add('a', w.maps, actions, 'route-gmaps');
    gmaps.href = 'https://www.google.com/maps/dir/?api=1&travelmode=walking&origin=' + pts[0] + '&destination=' + pts[pts.length - 1] +
      (pts.length > 2 ? '&waypoints=' + encodeURIComponent(pts.slice(1, -1).join('|')) : '');
    gmaps.target = '_blank'; gmaps.rel = 'noopener noreferrer';
    var box = add('div', '', root, 'route-map');
    add('p', w.mapNote, root, 'route-map-note');
    if (window.L) {
      requestAnimationFrame(function () {
        if (!box.isConnected) return;
        map = L.map(box, {scrollWheelZoom: false});
        L.tileLayer('https://basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}.png?key=cb1_5bma_1_409aadd1560bee01adc6c8f7', {maxZoom: 19, attribution: '&copy; OpenStreetMap contributors &copy; CARTO'}).addTo(map);
        var line = r.stops.map(function (s) { return s.at; });
        L.polyline(line, {color: '#a84e30', weight: 3, dashArray: '6 6'}).addTo(map);
        r.stops.forEach(function (s, n) {
          var p = place(r, s);
          L.marker(s.at, {icon: L.divIcon({className: 'route-pin', html: '<span>' + (n + 1) + '</span>', iconSize: [28, 28], iconAnchor: [14, 14]}), title: p ? p[i] : s.monument})
            .addTo(map).on('click', function () { openStop(r, s); });
        });
        map.fitBounds(line, {padding: [24, 24]});
      });
    } else { box.textContent = w.mapOff; }
    add('h5', w.stopsTitle, root, 'route-section-title');
    var ol = add('ol', '', root, 'route-stops');
    r.stops.forEach(function (s, n) {
      var p = place(r, s), li = add('li', '', ol, 'route-stop');
      add('p', s.walk[i], li, 'route-walk');
      var b = add('button', '', li, 'route-stop-card');
      b.type = 'button';
      add('span', String(n + 1), b, 'route-stop-number');
      var src = photo(p);
      if (src) { var im = add('img', '', b); window.DimmiThumbs.set(im, src); im.alt = ''; im.loading = 'lazy'; im.onerror = function () { im.remove(); }; }
      var t = add('span', '', b, 'route-stop-text');
      add('b', p ? p[i] : s.monument, t);
      var meta = p && window.ArchiSpotterMonumentMeta && window.ArchiSpotterMonumentMeta[p[0]];
      meta = meta && (Array.isArray(meta[0]) ? meta[0] : meta);  // stored as [[es, en, it]]
      if (meta && typeof meta[i] === 'string') add('small', meta[i], t);
      add('span', w.open, t, 'route-stop-open');
      b.onclick = function () { openStop(r, s); };
    });
    if (r.tip) { add('h5', w.tipTitle, root, 'route-section-title'); add('p', r.tip[i], root, 'route-tip'); }
  }
  /* A stop opens the normal monument page (in Explorar). Its back button and the system back then
     bring the person to this route again, where they left it. */
  function openStop(r, s) {
    var p = place(r, s);
    if (!p || !window.ArchiSpotterMap || !window.ArchiSpotterMap.openMonument) return;
    var sc = document.querySelector('.app-content');
    var back = document.getElementById('monument-back');
    returning = {top: sc ? sc.scrollTop : 0, label: back.textContent};
    window.ArchiSpotterMap.openMonument(p, city(r), r.country);
    back.textContent = '← ' + {es: 'Volver a la ruta', en: 'Back to the route', it: 'Torna all’itinerario'}[language];
  }
  function returnToRoute() {
    if (!returning) return;
    var top = returning.top;
    document.getElementById('monument-back').textContent = returning.label;
    returning = null;
    ['country-detail', 'city-detail', 'monument-detail'].forEach(function (id) { document.getElementById(id).hidden = true; });
    document.getElementById('country-overview').hidden = false;
    window.ArchiSpotterNavigation.showTab('travel');
    var sc = document.querySelector('.app-content');
    if (map) requestAnimationFrame(function () { if (map) map.invalidateSize(); });
    if (sc) { sc.scrollTop = top; requestAnimationFrame(function () { sc.scrollTop = top; }); }
  }
  document.addEventListener('DOMContentLoaded', function () {
    var back = document.getElementById('monument-back');
    if (back) back.addEventListener('click', function () { setTimeout(returnToRoute, 0); });
    // Leaving the monument any other way (a tab, the map) forgets the way back.
    function forget() { if (!returning) return; document.getElementById('monument-back').textContent = returning.label; returning = null; }
    document.addEventListener('archispotter:tab', function (e) { if (e.detail !== 'explore' && e.detail !== 'travel') forget(); });
    document.querySelectorAll('[data-tab]').forEach(function (b) { b.addEventListener('click', forget); });
  });
  window.ArchiSpotterRoutes = {
    render: function (target, lang, revealFn) { host = target; language = W[lang] ? lang : 'es'; reveal = revealFn; draw(); },
    level: function () { return current ? 1 : 0; },
    canBack: function () { return !!current; },
    back: function () { if (!current) return; current = null; draw(); if (reveal) reveal(document.getElementById('travel-preview')); },
    reset: function () { current = null; theme = 'all'; returning = null; closeMap(); },
    /* Search opens a route (id) or the list of one theme. */
    select: function (themeKey, id) { theme = themeKey && themeList().indexOf(themeKey) >= 0 ? themeKey : 'all'; current = id || null; },
    returning: function () { return !!returning; },
    km: km
  };
})();
