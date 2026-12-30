/* Itinerary pieces shared by Planear mi viaje and Mi viaje: a city map with one colour per day,
   stop rows with photo, visit time and the monument page, and a walking link for each day.
   A monument opened from here comes back to the itinerary (its back button and the system back). */
(function () {
  'use strict';
  var COLORS = ['#a84e30', '#626c43', '#3f6e8c', '#b8862f', '#7a4f8f', '#2f7d6d', '#8c3f5c', '#55606e'];
  var W = {
    es: {day: 'Día', min: 'min', open: 'Ver ficha', walk: 'Abrir el día en Google Maps', part: 'Tramo', km: 'km a pie entre visitas',
      visit: 'de visitas', back: 'Volver al itinerario', mapOff: 'Mapa no disponible', all: 'Todos', noCoords: 'Hay visitas sin ubicación.'},
    en: {day: 'Day', min: 'min', open: 'View page', walk: 'Open the day in Google Maps', part: 'Section', km: 'km on foot between visits',
      visit: 'of visits', back: 'Back to the itinerary', mapOff: 'Map unavailable', all: 'All', noCoords: 'Some visits have no location.'},
    it: {day: 'Giorno', min: 'min', open: 'Vedi scheda', walk: 'Apri il giorno in Google Maps', part: 'Tratto', km: 'km a piedi tra le visite',
      visit: 'di visite', back: 'Torna all’itinerario', mapOff: 'Mappa non disponibile', all: 'Tutti', noCoords: 'Alcune visite non hanno posizione.'}
  };
  var maps = [], returning = null;
  function words(l) { return W[l] || W.es; }
  function idx(l) { return {es: 0, en: 1, it: 2}[l] || 0; }
  function add(tag, text, parent, cls) { var el = document.createElement(tag); if (text) el.textContent = text; if (cls) el.className = cls; if (parent) parent.append(el); return el; }
  function coord(name) {
    var c = ((window.ArchiSpotterMap || {}).coordinates || {})[name] || (window.ArchiSpotterMonumentCoordinates || {})[name];
    return Array.isArray(c) && c.length >= 2 ? [Number(c[0]), Number(c[1])] : null;
  }
  function photo(place) { var list = place && window.ArchiSpotterPhotos && window.ArchiSpotterPhotos.getImages(place); return list && list.length ? list[0] : ''; }
  function meta(place, i) {
    var m = (window.ArchiSpotterMonumentMeta || {})[place[0]];
    m = m && (Array.isArray(m[0]) ? m[0] : m);
    return m && typeof m[i] === 'string' ? m[i] : '';
  }
  function km(points) {
    var total = 0, r = Math.PI / 180;
    for (var n = 1; n < points.length; n++) {
      var a = points[n - 1], b = points[n];
      var x = (b[1] - a[1]) * r * Math.cos((a[0] + b[0]) / 2 * r), y = (b[0] - a[0]) * r;
      total += Math.sqrt(x * x + y * y) * 6371;
    }
    return total * 1.3;  // streets are about 30% longer than a straight line
  }
  function color(d) { return COLORS[d % COLORS.length]; }

  /* Google Maps takes few waypoints on a phone: long days are split into sections of five stops. */
  function walkLinks(parent, points, l) {
    var w = words(l), segments = [];
    if (points.length <= 5) segments.push(points); else for (var i = 0; i < points.length - 1; i += 4) segments.push(points.slice(i, i + 5));
    var box = add('div', '', parent, 'itin-walk');
    segments.forEach(function (seg, n) {
      var p = seg.map(function (x) { return x.join(','); }), url = mapsDir(seg);
      if (p.length === 1) url += '&destination=' + encodeURIComponent(p[0]);
      else { url += '&origin=' + encodeURIComponent(p[0]) + '&destination=' + encodeURIComponent(p[p.length - 1]); if (p.length > 2) url += '&waypoints=' + encodeURIComponent(p.slice(1, -1).join('|')); }
      var a = add('a', segments.length === 1 ? w.walk : w.part + ' ' + (n + 1) + '/' + segments.length + ' · Google Maps', box, 'itin-gmaps');
      a.href = url; a.target = '_blank'; a.rel = 'noopener noreferrer';
    });
  }

  /* One map per city: numbered pins coloured by day and a dashed line for each day's walk.
     Tapping a day chip zooms to that day. */
  function cityMap(parent, days, l) {
    var w = words(l), box = add('div', '', parent, 'itin-map-wrap');
    var chips = add('div', '', box, 'itin-chips'), el = add('div', '', box, 'itin-map');
    var all = [];
    days.forEach(function (d) { d.places.forEach(function (p) { var c = coord(p[0]); if (c) all.push(c); }); });
    if (!window.L || !all.length) { el.remove(); chips.remove(); if (!window.L) add('p', w.mapOff, box, 'itin-note'); return; }
    var map = L.map(el, {zoomControl: false, attributionControl: true, scrollWheelZoom: false, tap: true});
    maps.push(map);
    L.tileLayer('https://basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}.png?key=cb1_5bma_1_409aadd1560bee01adc6c8f7',
      {maxZoom: 19, attribution: '&copy; OpenStreetMap &copy; CARTO'}).addTo(map);
    var bounds = [], n = 0;
    days.forEach(function (d, k) {
      var pts = [];
      d.places.forEach(function (p) {
        n++;
        var c = coord(p[0]); if (!c) return;
        pts.push(c);
        L.marker(c, {icon: L.divIcon({className: 'itin-pin', html: '<span style="background:' + color(d.index) + '">' + n + '</span>', iconSize: [26, 26], iconAnchor: [13, 13]}), title: p[idx(l)]}).addTo(map);
      });
      if (pts.length > 1) L.polyline(pts, {color: color(d.index), weight: 3, opacity: .85, dashArray: '6 6'}).addTo(map);
      bounds[k] = pts;
    });
    function fit(pts) { if (!pts.length) return; if (pts.length === 1) map.setView(pts[0], 16); else map.fitBounds(pts, {padding: [28, 28], maxZoom: 16}); }
    fit(all);
    if (days.length > 1) {
      var allChip = add('button', w.all, chips, 'itin-chip'); allChip.type = 'button'; allChip.setAttribute('aria-pressed', 'true');
      allChip.onclick = function () { press(allChip); fit(all); };
      days.forEach(function (d, k) {
        var b = add('button', w.day + ' ' + d.number, chips, 'itin-chip'); b.type = 'button'; b.setAttribute('aria-pressed', 'false');
        b.style.setProperty('--day', color(d.index));
        b.onclick = function () { press(b); fit(bounds[k]); };
      });
    } else chips.remove();
    function press(b) { chips.querySelectorAll('button').forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); }); }
    requestAnimationFrame(function () { if (el.isConnected) { map.invalidateSize(); fit(all); } });
  }

  /* The heading of a day: colour, number, visit time and walking distance. */
  function dayHeader(parent, d, minutes, l) {
    var w = words(l), pts = d.places.map(function (p) { return coord(p[0]); }).filter(Boolean);
    var h = add('div', '', parent, 'itin-day');
    h.style.setProperty('--day', color(d.index));
    add('strong', w.day + ' ' + d.number + (d.date ? ' · ' + d.date : ''), h);
    var hours = minutes >= 60 ? Math.floor(minutes / 60) + ' h' + (minutes % 60 ? ' ' + minutes % 60 + ' ' + w.min : '') : minutes + ' ' + w.min;
    var dist = footKm(pts);
    add('small', hours + ' ' + w.visit + (pts.length > 1 ? ' · ' + (Math.round(dist * 10) / 10).toLocaleString(['es', 'en', 'it'][idx(l)]) + ' ' + w.km : ''), h);
    return pts;
  }

  /* A stop: number, photo, name, type and time; "Ver ficha" opens the monument page. */
  function stopRow(parent, place, number, minutes, l, d, open) {
    var w = words(l), i = idx(l), row = add('div', '', parent, 'itin-stop');
    var num = add('span', String(number), row, 'itin-num'); num.style.background = color(d);
    var thumb = add('span', '', row, 'itin-thumb'), src = photo(place);
    if (src) { var img = add('img', '', thumb); window.DimmiThumbs.set(img, src); img.alt = ''; img.loading = 'lazy'; img.decoding = 'async'; img.onerror = function () { img.remove(); }; }
    var text = add('span', '', row, 'itin-text');
    add('b', place[i], text);
    var m = meta(place, i);
    add('small', (minutes ? '≈ ' + minutes + ' ' + w.min : '') + (m ? (minutes ? ' · ' : '') + m : ''), text);
    if (open) {
      var b = add('button', w.open + ' ›', text, 'itin-open'); b.type = 'button';
      b.setAttribute('aria-label', w.open + ' · ' + place[i]);
      b.onclick = open;
    }
    return row;
  }

  /* Opens a monument page and brings the person back here (same tab, same scroll) afterwards. */
  function openMonument(place, city, country, l, tab) {
    if (!window.ArchiSpotterMap || !window.ArchiSpotterMap.openMonument) return;
    var sc = document.querySelector('.app-content'), back = document.getElementById('monument-back');
    returning = {top: sc ? sc.scrollTop : 0, label: back.textContent, tab: tab};
    window.ArchiSpotterMap.openMonument(place, city, country);
    back.textContent = '← ' + words(l).back;
  }
  function comeBack() {
    if (!returning) return;
    var r = returning;
    returning = null;
    document.getElementById('monument-back').textContent = r.label;
    ['country-detail', 'city-detail', 'monument-detail'].forEach(function (id) { document.getElementById(id).hidden = true; });
    document.getElementById('country-overview').hidden = false;
    window.ArchiSpotterNavigation.showTab(r.tab);
    maps.forEach(function (m) { requestAnimationFrame(function () { try { m.invalidateSize(); } catch (_) {} }); });
    var sc = document.querySelector('.app-content');
    if (sc) { sc.scrollTop = r.top; requestAnimationFrame(function () { sc.scrollTop = r.top; }); }
  }
  document.addEventListener('DOMContentLoaded', function () {
    var back = document.getElementById('monument-back');
    if (back) back.addEventListener('click', function () { setTimeout(comeBack, 0); });
    function forget() { if (!returning) return; document.getElementById('monument-back').textContent = returning.label; returning = null; }
    document.addEventListener('archispotter:tab', function (e) { if (returning && e.detail !== 'explore' && e.detail !== returning.tab) forget(); });
    document.querySelectorAll('[data-tab]').forEach(function (b) { b.addEventListener('click', forget); });
  });

  /* The day's timeline, shared by Planear mi viaje and Mi viaje: it starts at 9:30; between stops, the walk at 4.5 km/h
     on streets about 30% longer than the straight line (at least 5 minutes), or a ride for legs over RIDE_KM; lunch, an hour, before the first stop
     that would start after 12:45 (or after the last one), near the stop before it, at a place of the city's food guide.
     key = 'it|Roma', places = the day's monuments ([es, en, it, …]). */
  function visitOf(key, place) { return ((window.ArchiSpotterContentTables || {}).visitMinutes || {})[key + '|' + place[0]] || 60; }
  /* Legs longer than this go by taxi or public transport: about 20 km/h door to door in a city, plus 10 minutes
     to find the ride (Giza to Saqqara, 18 km: about an hour, not four on foot). */
  var RIDE_KM = 3;
  function rideMinutes(d) { return Math.max(15, Math.round((d / 20 * 60 + 10) / 5) * 5); }
  /* Google Maps directions for a list of [lat, lon]: on foot, unless a leg is long enough for a ride (then Maps picks). */
  function mapsDir(pts) { var far = false; for (var n = 1; n < pts.length; n++) if (km([pts[n - 1], pts[n]]) > RIDE_KM) far = true; return 'https://www.google.com/maps/dir/?api=1' + (far ? '' : '&travelmode=walking'); }
  function footKm(pts) { var t = 0; for (var n = 1; n < pts.length; n++) { var d = km([pts[n - 1], pts[n]]); if (d <= RIDE_KM) t += d; } return t; }
  function legKm(a, b) { var x = coord(a[0]), y = coord(b[0]); return x && y ? km([x, y]) : 0; }
  function schedule(key, places) {
    var clock = 570, lunch = null, stops = [];
    places.forEach(function (p, j) {
      var walk = null, dist = 0, ride = false;
      if (j) { dist = legKm(places[j - 1], p); ride = dist > RIDE_KM; walk = ride ? rideMinutes(dist) : Math.max(5, Math.round(dist / 4.5 * 60 / 5) * 5); clock += walk; }
      if (!lunch && j && clock >= 765) { lunch = {before: j, at: clock, near: places[j - 1]}; clock = Math.max(clock, 780) + 60; }
      var minutes = visitOf(key, p);
      stops.push({place: p, start: clock, walk: walk, ride: ride, km: dist, minutes: minutes});
      clock += Math.round(minutes / 5) * 5;
    });
    if (!lunch && places.length && clock >= 720) { lunch = {before: places.length, at: Math.max(clock + 10, 780), near: places[places.length - 1]}; clock = lunch.at + 60; }
    return {stops: stops, lunch: lunch, end: clock};
  }
  function hhmm(t) { return Math.floor(t / 60) + ':' + ('0' + t % 60).slice(-2); }
  var TW = {
    es: {lunch: 'Almuerzo', near: 'Comer cerca', at: 'a', maps: 'Ver en Google Maps', walk: 'a pie', ride: 'en taxi o transporte', long: 'Día largo: terminas cerca de las {t}. Puedes pasar alguna visita a otro día.'},
    en: {lunch: 'Lunch', near: 'Eat nearby', at: 'at', maps: 'See on Google Maps', walk: 'on foot', ride: 'by taxi or public transport', long: 'Long day: you finish around {t}. You could move a visit to another day.'},
    it: {lunch: 'Pranzo', near: 'Mangiare vicino', at: 'a', maps: 'Vedi su Google Maps', walk: 'a piedi', ride: 'in taxi o coi mezzi', long: 'Giornata lunga: finisci verso le {t}. Puoi spostare una visita a un altro giorno.'}
  };
  function distance(d, l) { return d < 1 ? Math.round(d * 100) * 10 + ' m' : d.toFixed(1).replace('.', l === 'en' ? '.' : ',') + ' km'; }
  /* "🚶 12 min a pie · 900 m" between two stops, or "🚕 ≈ 60 min en taxi o transporte · 18,0 km" for a long leg. */
  function walkRow(stop, l, tag) {
    var row = add(tag || 'div', '', null, 'itin-leg');
    var tw = TW[l in TW ? l : 'es'];
    if (stop.ride) row.classList.add('is-ride');
    row.textContent = (stop.ride ? '🚕 ≈ ' : '🚶 ') + stop.walk + ' ' + words(l).min + ' ' + (stop.ride ? tw.ride : tw.walk) + (stop.km ? ' · ' + distance(stop.km, l) : '');
    return row;
  }
  /* Lunch near a stop: the closest place of the city's food guide within 1.5 km that this trip has not used yet. */
  function lunchRow(key, lunch, l, used, tag) {
    var tw = TW[l in TW ? l : 'es'], cat = (window.ArchiSpotterFoodCatalog || {})[key], spots = (window.ArchiSpotterFoodPlaces || {})[key] || {};
    var c = lunch.near && coord(lunch.near[0]), best = null;
    if (cat && cat.venues && c) cat.venues.forEach(function (v) {
      var q = spots[v[1]]; if (!q || (used && used[v[0]])) return;
      var d = km([c, q]) / 1.3;
      if (!best || d < best.d) best = {v: v, d: d};
    });
    var box = add(tag || 'div', '', null, 'itin-lunch');
    add('span', hhmm(lunch.at), box, 'itin-time');
    var txt = add('span', '', box, 'itin-lunch-text');
    add('b', '🍽 ' + tw.lunch, txt);
    if (best && best.d < 1.5) {
      if (used) used[best.v[0]] = 1;
      add('small', best.v[0] + ' · ' + best.v[1] + (best.v[5] ? ' · ' + best.v[5].split(' · ').slice(0, 2).join(' · ') : '') + ' · ' + tw.at + ' ' + distance(best.d, l), txt);
      var a = add('a', tw.maps + ' ↗', txt);
      a.href = 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(best.v[0] + ', ' + best.v[1]); a.target = '_blank'; a.rel = 'noopener noreferrer';
    } else add('small', tw.near, txt);
    return box;
  }
  /* A note under the day when it ends after 19:00. */
  function longDay(end, l) {
    if (end <= 1140) return null;
    return add('p', TW[l in TW ? l : 'es'].long.replace('{t}', hhmm(Math.round(end / 15) * 15)), null, 'itin-long');
  }

  window.ArchiSpotterItineraryView = {
    /* Remove the maps that are no longer on screen (the planner redraws on every change). */
    clear: function () { maps = maps.filter(function (m) { if (m.getContainer().isConnected) return true; try { m.remove(); } catch (_) {} return false; }); },
    cityMap: cityMap, dayHeader: dayHeader, stopRow: stopRow, walkLinks: walkLinks, openMonument: openMonument,
    coord: coord, color: color, photo: photo, meta: meta, returning: function () { return !!returning; },
    schedule: schedule, mapsDir: mapsDir, hhmm: hhmm, walkRow: walkRow, lunchRow: lunchRow, longDay: longDay
  };
})();
