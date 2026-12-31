/* Home page: sections that change and show the best of the app at first sight.
   - "Monumento del día": one monument a day (same for everyone that day), with its curiosity.
   - "Viaja en el tiempo": every "Esplendor" reconstruction, with the picture of then sweeping over today's.
   - "Cerca de ti": the monuments next to the user, with a 20-second taste of their audio guide.
   - "¿Adónde ir en <mes>?": cities with the most pleasant climate this month and their season, from the official
     season figures and the WMO climate normals the planner already uses (their sources are listed below the cards). */
(function () {
  var root = document.querySelector('.travel-welcome');
  var anchor = document.getElementById('travel-destinations-title');
  if (!root || !anchor) return;
  var WORDS = {
    es: {day: 'Monumento del día', see: 'Ver monumento', audio: 'Audioguía', splendor: 'Esplendor', today: 'Hoy', listen: 'Escuchar 20 s', stop: 'Detener', audioErr: 'No se pudo reproducir', near: 'Cerca de ti', nearSub: '¿Estás de viaje? Mira qué monumentos tienes al lado y escucha su audioguía.', nearBtn: 'Buscar lo que tengo cerca', nearWait: 'Buscando tu ubicación…', nearDenied: 'Sin permiso de ubicación. Puedes activarlo en los ajustes del teléfono.', nearFail: 'No se pudo obtener tu ubicación.', nearNone: 'No hay monumentos de Dimmi cerca. El más cercano es ', at: 'a ', here: 'Estás aquí',
      time: 'Viaja en el tiempo', timeSub: 'Así se veían, comparados con hoy. Toca uno para verlo entero.',
      go: '¿Adónde ir en ', goSub: 'Las ciudades con el clima más agradable este mes, y cuánta gente las visita.', low: 'Temporada baja', mid: 'Temporada media', high: 'Temporada alta',
      night: ' / noche', sources: 'Fuentes', season: 'Temporada', climate: 'Clima', hotel: 'Alojamiento', max: 'máx. '},
    en: {day: 'Monument of the day', see: 'See monument', audio: 'Audio guide', splendor: 'Glory', today: 'Today', listen: 'Listen 20 s', stop: 'Stop', audioErr: 'Could not play', near: 'Near you', nearSub: 'Travelling? See which monuments are next to you and hear their audio guide.', nearBtn: 'Find what is near me', nearWait: 'Finding your location…', nearDenied: 'No location permission. You can allow it in your phone settings.', nearFail: 'Unable to get your location.', nearNone: 'No Dimmi monuments nearby. The closest is ', at: '', here: 'You are here',
      time: 'Travel back in time', timeSub: 'How they looked, compared with today. Tap one to see it whole.',
      go: 'Where to go in ', goSub: 'The cities with the most pleasant weather this month, and how busy they are.', low: 'Low season', mid: 'Mid season', high: 'High season',
      night: ' / night', sources: 'Sources', season: 'Season', climate: 'Climate', hotel: 'Hotels', max: 'max '},
    it: {day: 'Monumento del giorno', see: 'Vedi il monumento', audio: 'Audioguida', splendor: 'Splendore', today: 'Oggi', listen: 'Ascolta 20 s', stop: 'Ferma', audioErr: 'Impossibile riprodurre', near: 'Vicino a te', nearSub: 'Sei in viaggio? Guarda quali monumenti hai accanto e ascolta la loro audioguida.', nearBtn: 'Cerca cosa ho vicino', nearWait: 'Ricerca della posizione…', nearDenied: 'Nessun permesso di posizione. Puoi attivarlo nelle impostazioni del telefono.', nearFail: 'Impossibile ottenere la posizione.', nearNone: 'Nessun monumento di Dimmi vicino. Il più vicino è ', at: 'a ', here: 'Sei qui',
      time: 'Viaggia nel tempo', timeSub: 'Com’erano, a confronto con oggi. Toccane uno per vederlo intero.',
      go: 'Dove andare a ', goSub: 'Le città con il clima più piacevole questo mese, e quanta gente le visita.', low: 'Bassa stagione', mid: 'Media stagione', high: 'Alta stagione',
      night: ' / notte', sources: 'Fonti', season: 'Stagione', climate: 'Clima', hotel: 'Alloggio', max: 'max '}
  };
  var box = document.createElement('div');
  box.className = 'home-hooks';
  anchor.parentNode.insertBefore(box, anchor);

  function lang() { var l = document.documentElement.lang; return l === 'en' || l === 'it' ? l : 'es'; }
  function el(tag, cls, text, parent) {
    var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text;
    if (parent) parent.appendChild(e); return e;
  }
  function photo(img, src) { img.alt = ''; img.loading = 'lazy'; img.decoding = 'async'; if (window.DimmiThumbs) window.DimmiThumbs.set(img, src); else img.src = src; return img; }

  /* Every monument of the app with its city and country, by its Spanish name: a modern wonder by its own city, not its collection. */
  var COLLECTED = ((window.DimmiContent && window.DimmiContent.countries.countries) || []).filter(function (c) { return c.collection; }).map(function (c) { return c.code; });
  function monuments() {
    var data = window.ArchiSpotterData || {}, samples = data.countryCitySamples || {}, out = {};
    Object.keys(samples).forEach(function (code) {
      if (!document.querySelector('.countries-grid [data-country="' + code + '"]')) return;
      samples[code].forEach(function (city) {
        (city[4] || []).forEach(function (place) { if (!out[place[0]] || COLLECTED.indexOf(out[place[0]].country) >= 0) out[place[0]] = {place: place, city: city, country: code}; });
      });
    });
    return out;
  }
  function firstPhoto(place) { var list = window.ArchiSpotterPhotos && window.ArchiSpotterPhotos.getImages(place); return list && list[0]; }
  function open(m, splendor) {
    if (!window.ArchiSpotterMap || !window.ArchiSpotterMap.openMonument) return;
    window.ArchiSpotterMap.openMonument(m.place, m.city, m.country);
    if (splendor && window.ArchiSpotterSplendor) setTimeout(function () { window.ArchiSpotterSplendor.open(); }, 60);
  }
  function countryName(code, i) { var n = ((window.ArchiSpotterData || {}).countryNames || {})[code]; return n ? n[i] : code; }

  /* Day number in the user's time zone, so the monument changes at their midnight. */
  function today() { var d = new Date(); return Math.floor((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate())) / 864e5); }
  function hash(s) { var h = 2166136261; for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }

  /* 20-second taste of a monument's audio guide, in the app's language (Spanish if that one is missing). */
  var sample = new Audio(), sampleButton = null, sampleTimer = null;
  sample.preload = 'none';
  function stopSample() {
    clearTimeout(sampleTimer); sample.pause();
    if (sampleButton) { sampleButton.textContent = '🎧 ' + WORDS[lang()].listen; sampleButton.setAttribute('aria-pressed', 'false'); }
    sampleButton = null;
  }
  function listen(button, name) {
    var id = ((window.ArchiSpotterContentTables || {}).audioIds || {})[name], l = lang(), w = WORDS[l];
    if (sampleButton === button) { stopSample(); return; }
    stopSample();
    if (!id || !window.ArchiSpotterAudioUrl) return;
    sampleButton = button; button.textContent = '■ ' + w.stop; button.setAttribute('aria-pressed', 'true');
    var tried = l;
    sample.onerror = function () {
      if (tried !== 'es') { tried = 'es'; sample.src = window.ArchiSpotterAudioUrl(id, 'es'); sample.play().catch(function () {}); return; }
      if (sampleButton === button) { stopSample(); button.textContent = w.audioErr; }
    };
    sample.src = window.ArchiSpotterAudioUrl(id, l);
    sample.currentTime = 0;
    sample.play().then(function () { sampleTimer = setTimeout(stopSample, 20000); }, function () {});
  }
  function listenButton(name, parent) {
    if (!((window.ArchiSpotterContentTables || {}).audioIds || {})[name]) return null;
    var b = el('button', 'home-listen', '🎧 ' + WORDS[lang()].listen, parent); b.type = 'button'; b.setAttribute('aria-pressed', 'false');
    b.onclick = function (e) { e.stopPropagation(); listen(b, name); };
    return b;
  }
  document.addEventListener('visibilitychange', function () { if (document.hidden) stopSample(); });
  document.addEventListener('archispotter:tab', stopSample);

  /* "Cerca de ti": the location is asked only when the button is tapped and is not kept. */
  function km(a, b) {
    var r = Math.PI / 180, dLat = (b[0] - a[0]) * r, dLng = (b[1] - a[1]) * r;
    var h = Math.sin(dLat / 2) * Math.sin(dLat / 2) + Math.cos(a[0] * r) * Math.cos(b[0] * r) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
    return 12742 * Math.asin(Math.sqrt(h));
  }
  function distance(d, l) {
    var f = new Intl.NumberFormat(l, {maximumFractionDigits: d < 10 ? 1 : 0});
    return d < 1 ? Math.round(d * 1000 / 10) * 10 + ' m' : f.format(d) + ' km';
  }
  function nearMe(all, l, i) {
    var coords = window.ArchiSpotterMonumentCoordinates || {}, w = WORDS[l];
    if (!navigator.geolocation) return null;
    var sec = el('section', 'home-near');
    el('h2', null, '📍 ' + w.near, sec); el('p', 'home-sub', w.nearSub, sec);
    var go = el('button', 'home-near-go', w.nearBtn, sec); go.type = 'button';
    var status = el('p', 'home-near-status', null, sec); status.setAttribute('aria-live', 'polite');
    var list = el('div', 'home-near-list', null, sec);
    go.onclick = function () {
      status.textContent = w.nearWait; go.disabled = true;
      navigator.geolocation.getCurrentPosition(function (p) {
        go.disabled = false; status.textContent = '';
        var here = [p.coords.latitude, p.coords.longitude];
        var near = Object.keys(all).filter(function (n) { return Array.isArray(coords[n]); })
          .map(function (n) { return {n: n, d: km(here, coords[n])}; }).sort(function (a, b) { return a.d - b.d; });
        list.replaceChildren();
        if (!near.length) return;
        if (near[0].d > 50) {
          var m0 = all[near[0].n];
          status.textContent = w.nearNone + m0.place[i] + ' (' + m0.city[i] + '), ' + w.at + distance(near[0].d, l) + '.';
          return;
        }
        near.filter(function (x) { return x.d <= 50; }).slice(0, 6).forEach(function (x) {
          var m = all[x.n], row = el('div', 'home-near-row', null, list);
          var open1 = el('button', 'home-near-open', null, row); open1.type = 'button';
          var src = firstPhoto(m.place); if (src) open1.append(photo(document.createElement('img'), src));
          var t = el('span', null, null, open1); el('b', null, m.place[i], t); el('small', null, (x.d < 0.08 ? w.here : w.at + distance(x.d, l)) + ' · ' + m.city[i], t);
          open1.onclick = function () { stopSample(); open(m); };
          listenButton(x.n, row);
        });
      }, function (e) { go.disabled = false; status.textContent = e.code === 1 ? w.nearDenied : w.nearFail; },
      {enableHighAccuracy: true, timeout: 12000, maximumAge: 60000});
    };
    return sec;
  }

  /* Themes the traveller chose on the first opening (onboarding.js): their monuments come first. */
  function liked(n) {
    var likes = window.DimmiOnboarding ? window.DimmiOnboarding.interests() : [];
    if (!likes.length || !window.DimmiThemes) return false;
    return window.DimmiThemes.of(n).some(function (t) { return likes.indexOf(t) >= 0; });
  }

  function daily(all, l, i) {
    var editorial = window.ArchiSpotterEditorial || {}, tables = window.ArchiSpotterContentTables || {};
    var names = Object.keys(all).filter(function (n) { return firstPhoto(all[n].place); })
      .sort(function (a, b) { return hash(a) - hash(b) || (a < b ? -1 : 1); });
    if (!names.length) return null;
    var mine = names.filter(liked); if (mine.length >= 5) names = mine;   // enough of what they like: only those
    var name = names[today() % names.length], m = all[name], w = WORDS[l];
    var card = el('article', 'home-day');
    var pic = el('button', 'home-day-photo', null, card); pic.type = 'button';
    pic.setAttribute('aria-label', w.see + ': ' + m.place[i]);
    pic.append(photo(document.createElement('img'), firstPhoto(m.place)));
    pic.onclick = function () { open(m); };
    var text = el('div', 'home-day-text', null, card);
    el('span', 'home-kicker', w.day, text);
    el('h2', null, m.place[i], text);
    el('small', 'home-day-place', m.city[i] + ' · ' + countryName(m.country, i), text);
    /* The curiosity is in the city's details file, loaded now (a few KB); without it the card still works. */
    var curiosity = el('p', null, null, text); curiosity.hidden = true;
    function fill() {
      var e = editorial[name] || (window.ArchiSpotterEditorial || {})[name], c = e && e.curiosity;
      var t = c && (typeof c === 'string' ? c : c[l] || c.es);
      if (t) { curiosity.textContent = t; curiosity.hidden = false; }
    }
    fill();
    if (curiosity.hidden && window.DimmiContentAdapter && window.DimmiContentAdapter.load) window.DimmiContentAdapter.load(name).then(fill);
    var chips = el('div', 'home-chips', null, text);
    var hasSplendor = !!(window.ArchiSpotterSplendorData || {})[name];
    if (hasSplendor) el('span', 'home-chip is-splendor', '✦ ' + w.splendor, chips);
    var buttons = el('div', 'home-day-buttons', null, text);
    var go = el('button', 'home-day-open', w.see + ' →', buttons); go.type = 'button';
    go.onclick = function () { stopSample(); open(m); };
    listenButton(name, buttons);
    return card;
  }

  function timeTravel(all, l, i) {
    var data = window.ArchiSpotterSplendorData || {}, w = WORDS[l];
    var names = Object.keys(data).filter(function (n) { return all[n] && data[n].views && data[n].views.length; });
    if (!names.length) return null;
    var start = today() % names.length;   // a different reconstruction first each day
    names = names.slice(start).concat(names.slice(0, start));
    names = names.filter(liked).concat(names.filter(function (n) { return !liked(n); }));
    var sec = el('section', 'home-time');
    el('h2', null, w.time, sec); el('p', 'home-sub', w.timeSub, sec);
    var row = el('div', 'home-time-row', null, sec);
    names.forEach(function (n, k) {
      var entry = data[n], view = entry.views[0], m = all[n];
      var b = el('button', 'home-time-card', null, row); b.type = 'button';
      b.style.setProperty('--delay', (-(k % 4) * 1.5) + 's');
      var frame = el('span', 'home-time-frame', null, b);
      var now = photo(document.createElement('img'), view.today); now.className = 'home-time-today';
      var then = photo(document.createElement('img'), view.then); then.className = 'home-time-then';
      frame.append(now, then, el('span', 'home-time-line'));
      el('span', 'home-time-now', w.today, frame);
      el('span', 'home-time-year', entry.year[l], frame);
      el('b', null, m.place[i], b);
      el('small', null, m.city[i], b);
      b.setAttribute('aria-label', w.splendor + ': ' + m.place[i] + ' · ' + entry.year[l]);
      b.onclick = function () { open(m, true); };
    });
    return sec;
  }

  function whereToGo(all, l, i) {
    var tables = window.ArchiSpotterContentTables || {}, seasons = tables.measuredSeason || {}, climate = window.ArchiSpotterClimate || {};
    var hotels = tables.hotelPrices || {}, w = WORDS[l], month = new Date().getMonth();
    var cities = {};
    Object.keys(all).forEach(function (n) { var m = all[n]; cities[m.country + '|' + m.city[0]] = m; });
    var picks = Object.keys(cities).map(function (key) {
      var s = seasons[key], c = climate[key];
      if (!s || !c || !s.levels || !c.max || s.levels[month] == null || c.max[month] == null) return null;
      var level = s.levels[month], max = c.max[month], rain = c.rain ? c.rain[month] : 0;
      if (max < 10 || max > 33 || rain > 150) return null;
      // pleasant days first (about 23 °C, little rain), then fewer visitors
      return {key: key, m: cities[key], level: level, max: max, score: level * 4 + Math.abs(max - 23) * 0.8 + rain / 50};
    }).filter(Boolean).sort(function (a, b) { return a.score - b.score; }).slice(0, 8);
    if (picks.length < 3) return null;
    var monthName = new Intl.DateTimeFormat(l, {month: 'long'}).format(new Date(2026, month, 1));
    var sec = el('section', 'home-go');
    el('h2', null, w.go + monthName + '?', sec); el('p', 'home-sub', w.goSub, sec);
    var row = el('div', 'home-go-row', null, sec);
    var num = new Intl.NumberFormat(l, {maximumFractionDigits: 0});
    var src = el('details', 'home-sources');
    el('summary', null, w.sources, src);
    picks.forEach(function (p) {
      var m = p.m, b = el('button', 'home-go-card', null, row); b.type = 'button';
      var cover = window.ArchiSpotterCityCover ? window.ArchiSpotterCityCover(m.city, 500).url : '';
      if (cover) b.append(photo(document.createElement('img'), cover)); else b.classList.add('no-photo');
      var t = el('span', 'home-go-text', null, b);
      el('b', null, m.city[i], t);
      el('small', null, countryName(m.country, i), t);
      var facts = el('span', 'home-go-facts', null, t);
      el('span', ['is-low', 'is-mid', 'is-high'][p.level], [w.low, w.mid, w.high][p.level], facts);
      el('span', null, w.max + num.format(p.max) + ' °C', facts);
      var hotel = hotels[p.key];
      if (hotel && hotel[0] && hotel[0][month]) el('span', null, '≈ ' + num.format(hotel[0][month]) + ' USD' + w.night, facts);
      b.onclick = function () {
        if (window.ArchiSpotterExplore && window.ArchiSpotterExplore.openCityPage) window.ArchiSpotterExplore.openCityPage(m.country, m.city);
      };
      var line = el('p', null, null, src);
      el('b', null, m.city[i] + ': ', line);
      function link(label, href, text) {
        if (!href) return; line.append(label + ' ');
        var a = el('a', null, text || href, line); a.href = href; a.target = '_blank'; a.rel = 'noopener'; line.append(' · ');
      }
      var s = seasons[p.key], c = climate[p.key];
      link(w.season, s.source, s.label);
      link(w.climate, c.source, c.label);
      if (hotel && hotel[1]) link(w.hotel, hotel[1], 'TravelDeals');
      if (line.lastChild && line.lastChild.nodeType === 3) line.lastChild.remove();
    });
    sec.append(src);
    return sec;
  }

  function render() {
    var l = lang(), i = {es: 0, en: 1, it: 2}[l], all = monuments();
    stopSample(); box.replaceChildren();
    [daily(all, l, i), nearMe(all, l, i), timeTravel(all, l, i), whereToGo(all, l, i)].forEach(function (s) { if (s) box.append(s); });
  }
  function start() {
    render();
    new MutationObserver(render).observe(document.documentElement, {attributes: true, attributeFilter: ['lang']});
    document.addEventListener('dimmi:interests', render);
    document.addEventListener('dimmi:data', function (e) { if (e.detail.remote && e.detail.kind === 'interests') render(); });
    /* A new day while the app stays open (a phone left on the home page overnight). */
    var day = today();
    document.addEventListener('visibilitychange', function () { if (!document.hidden && today() !== day) { day = today(); render(); } });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else setTimeout(start, 0);
})();
