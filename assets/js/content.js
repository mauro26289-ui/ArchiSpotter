/* The app's travel content comes from one file per city (content/<country>/<city>.json in the repository),
   bundled into assets/data/content.js as window.DimmiContent by scripts/content/build.mjs. This adapter turns
   it into the structures the screens read (keyed by the Spanish name of the city or monument, or by
   "country|City"), so the screens did not have to change. The same code runs in Node for the checks.
   The long texts of each city (guide, history and practical information of its monuments) come in their own
   file, assets/data/cities/<cc>-<city>.js, which load(city) asks for when the city or a monument is opened;
   until then those structures have no entry for it. */
(function (root) {
  'use strict';
  var LANGS = ['es', 'en', 'it'];
  function three(o) { return LANGS.map(function (l) { return o[l]; }); }

  /* countries: {countries:[{code, names, intro, cover, cardPhoto, cities:[ids]}], listOrder:[codes]};
     cities: every city file (any order); routes: the routes list. A city no country lists (Vienna, food guide
     only) still gives its city data. */
  function toLegacy(countries, cities, routes, themes) {
    var s = {countryNames: {}, countryIntros: {}, countryCovers: {}, countryCitySamples: {}, editorial: {}, practical: {},
      photoPairs: {}, ownPhotos: {}, meta: {}, coordinates: {}, official: {}, cityGuides: {}, cityFood: {}, cityCovers: {},
      climate: {}, foodCatalog: {}, foodPlaces: {}, splendor: {}, audioIds: {}, newAudioIds: {}, photoTitles: {},
      captions: {}, hotelPrices: {}, provisionalSeason: {}, measuredSeason: {}, visitMinutes: {}, closedDays: {}, cardPhotos: {}, tags: {}};
    function put(target, k, v) { if (v !== undefined) s[target][k] = v; }
    var byId = {}, countryOf = {};
    cities.forEach(function (c) {
      if (byId[c.id]) throw new Error('two content files for ' + c.id);
      byId[c.id] = c;
    });
    countries.countries.forEach(function (country) { countryOf[country.code] = country; });
    // cities in the order the app lists them (countries, then their cities), then the others: lists built
    // from these structures (food guide, credits) follow that order
    var ordered = [], placed = {};
    countries.listOrder.forEach(function (cc) {
      countryOf[cc].cities.forEach(function (id) { if (byId[id] && !placed[id]) { placed[id] = true; ordered.push(byId[id]); } });
    });
    cities.forEach(function (c) { if (!placed[c.id]) ordered.push(c); });
    ordered.forEach(function (c) {
      var name = c.names.es, key = c.country + '|' + name;
      put('cityCovers', name, c.cover); put('cityGuides', name, c.guide); put('cityFood', name, c.food);
      put('captions', name, c.caption && three(c.caption));
      put('climate', key, c.climate); put('foodCatalog', key, c.foodCatalog); put('foodPlaces', key, c.foodPlaces);
      put('hotelPrices', key, c.hotelPrices); put('provisionalSeason', key, c.provisionalSeason); put('measuredSeason', key, c.measuredSeason);
      (c.monuments || []).forEach(function (m) {
        var n = m.names.es;
        put('editorial', n, m.editorial); put('practical', n, m.practical); put('photoPairs', n, m.photos);
        put('ownPhotos', n, m.ownPhotos); put('meta', n, m.meta && [three(m.meta)]); put('coordinates', n, m.coordinates);
        put('official', n, m.official); put('splendor', n, m.splendor); put('photoTitles', n, m.photoTitle);
        put('tags', n, m.splendor ? (m.tags || []).concat(['splendor']) : m.tags);   // "Esplendor" is a theme of every reconstruction
        put('visitMinutes', key + '|' + n, m.visitMinutes);
        put('closedDays', key + '|' + n, m.closed);
        if (m.audio) { s.audioIds[n] = m.audio.id; if (m.audio.recent) s.newAudioIds[m.audio.id] = true; }
      });
    });
    countries.countries.forEach(function (country) {
      var cc = country.code;
      put('countryNames', cc, country.names && three(country.names));
      put('countryIntros', cc, country.intro && three(country.intro));
      put('countryCovers', cc, country.cover);
      put('cardPhotos', cc, country.cardPhoto);
    });
    countries.listOrder.forEach(function (cc) {
      s.countryCitySamples[cc] = countryOf[cc].cities.map(function (id) {
        var c = byId[id];
        if (!c) throw new Error('countries.json lists ' + id + ', which has no content file');
        return three(c.names).concat([c.listPhoto == null ? '' : c.listPhoto, (c.monuments || []).map(function (m) {
          return three(m.names).concat([m.listPhoto == null ? '' : m.listPhoto]);
        })]);
      });
    });
    s.routes = routes;   // routes go across cities; their stops name monuments in Spanish
    (themes || []).forEach(function (t) {
      if (!t.names || !t.words) throw new Error('theme ' + t.id + ' needs names and words');
    });
    s.themes = themes || [];   // themes (UNESCO, Romanos…) of monuments and routes: content/themes.json
    return s;
  }

  var content = root.DimmiContent;
  var adapter = root.DimmiContentAdapter = {LANGS: LANGS, toLegacy: toLegacy};
  if (!content) return;
  var cityById = {}, cityIdByName = {}, cityIdByMonument = {};
  content.cities.forEach(function (c) {
    cityById[c.id] = c; cityIdByName[c.names.es] = c.id;
    (c.monuments || []).forEach(function (m) { if (!m.ref) cityIdByMonument[m.names.es] = c.id; });   // a collection's copy (ref) belongs to its own city
  });
  /* A details file arrived: its texts join the city (and, once the screens' structures exist, those too). */
  var loaded = {};
  function addDetails(d) {
    var c = d && cityById[d.id];
    if (!c) return;
    if (d.guide !== undefined) { c.guide = d.guide; if (root.ArchiSpotterCityGuides) root.ArchiSpotterCityGuides[c.names.es] = d.guide; }
    if (d.secrets !== undefined) { c.secrets = d.secrets; (root.ArchiSpotterCitySecrets = root.ArchiSpotterCitySecrets || {})[c.names.es] = d.secrets; }
    (c.monuments || []).forEach(function (m) {
      var x = d.monuments && d.monuments[m.id];
      if (!x) return;
      if (x.editorial !== undefined) { m.editorial = x.editorial; if (root.ArchiSpotterEditorial) root.ArchiSpotterEditorial[m.names.es] = x.editorial; }
      if (x.practical !== undefined) { m.practical = x.practical; if (root.ArchiSpotterPractical) root.ArchiSpotterPractical[m.names.es] = x.practical; }
      if (x.highlights !== undefined) { m.highlights = x.highlights; (root.ArchiSpotterHighlights = root.ArchiSpotterHighlights || {})[m.names.es] = x.highlights; }
    });
    loaded[c.id] = c.details;
  }
  var queue = root.DimmiDetails = root.DimmiDetails || [];
  queue.forEach(addDetails);
  queue.push = function (d) { addDetails(d); return Array.prototype.push.call(queue, d); };
  /* id of a city from its id, its Spanish name or the Spanish name of one of its monuments */
  function cityId(ref) { return cityById[ref] ? ref : cityIdByName[ref] || cityIdByMonument[ref] || null; }
  function detailsUrl(id) {
    var c = cityById[id];
    return c ? './assets/data/cities/' + id.replace('/', '-') + '.js?v=' + c.details : null;
  }
  var pending = {};
  /* Promise of the details of a city (true when they are there; false when they could not be loaded, as
     offline before the city was ever opened or downloaded). */
  function load(ref) {
    var id = cityId(ref);
    if (!id) return Promise.resolve(false);
    if (loaded[id]) return Promise.resolve(true);
    if (pending[id]) return pending[id];
    if (typeof document === 'undefined') return Promise.resolve(false);
    pending[id] = new Promise(function (resolve) {
      var script = document.createElement('script');
      script.src = detailsUrl(id); script.async = true;
      script.onload = function () { delete pending[id]; script.remove(); resolve(!!loaded[id]); };
      script.onerror = function () { delete pending[id]; script.remove(); resolve(false); };
      document.head.appendChild(script);
    });
    return pending[id];
  }
  /* Details loaded on the very first visit, before the service worker took over the page, are fetched once more
     through it, so a city opened then is kept for offline use like any other. */
  if (typeof navigator !== 'undefined' && navigator.serviceWorker && !navigator.serviceWorker.controller && navigator.serviceWorker.addEventListener)
    navigator.serviceWorker.addEventListener('controllerchange', function () {
      Object.keys(loaded).forEach(function (id) { var u = detailsUrl(id); if (u && typeof fetch === 'function') fetch(u).catch(function () {}); });
    });
  adapter.cityId = cityId;
  adapter.city = function (id) { return cityById[id] || null; };
  adapter.detailsUrl = detailsUrl;
  adapter.isLoaded = function (ref) { var id = cityId(ref); return !!(id && loaded[id]); };
  adapter.load = load;

  var s = toLegacy(content.countries, content.cities, content.routes, content.themes);
  var data = root.ArchiSpotterData = root.ArchiSpotterData || {};
  data.countryNames = s.countryNames;
  data.countryIntros = s.countryIntros;
  data.countryCitySamples = s.countryCitySamples;
  root.ArchiSpotterCountryCovers = s.countryCovers;
  root.ArchiSpotterCountryCardPhotos = s.cardPhotos;   // photos of the cards added below (credits page)
  root.ArchiSpotterCityCovers = s.cityCovers;
  root.ArchiSpotterEditorial = s.editorial;
  root.ArchiSpotterPractical = s.practical;
  root.ArchiSpotterPhotoPairs = s.photoPairs;      // own photos are added by own-photos.js
  root.ArchiSpotterOwnPhotos = s.ownPhotos;
  root.ArchiSpotterMonumentMeta = s.meta;
  root.ArchiSpotterMonumentCoordinates = s.coordinates;
  root.ArchiSpotterOfficialSites = s.official;
  root.ArchiSpotterCityGuides = s.cityGuides;
  root.ArchiSpotterCityFood = s.cityFood;
  root.ArchiSpotterClimate = s.climate;
  root.ArchiSpotterFoodCatalog = s.foodCatalog;
  root.ArchiSpotterFoodPlaces = s.foodPlaces;
  root.ArchiSpotterSplendorData = s.splendor;
  root.ArchiSpotterRouteData = s.routes;
  /* Themes: tags of each monument (by its Spanish name), for the map filter, the search and the monument page. */
  root.DimmiThemes = {
    list: s.themes,
    get: function (id) { return s.themes.filter(function (t) { return t.id === id; })[0] || null; },
    name: function (id, i) { var t = root.DimmiThemes.get(id); return t ? three(t.names)[i || 0] : id; },
    of: function (monument) { return s.tags[monument] || []; },
    count: function (id) { return Object.keys(s.tags).filter(function (n) { return s.tags[n].indexOf(id) >= 0; }).length; }
  };
  // tables the modules read when they start (subtitles, audio, photo titles, tourism figures)
  root.ArchiSpotterContentTables = {meta: s.meta, official: s.official, audioIds: s.audioIds, newAudioIds: s.newAudioIds,
    photoTitles: s.photoTitles, captions: s.captions, hotelPrices: s.hotelPrices, provisionalSeason: s.provisionalSeason,
    measuredSeason: s.measuredSeason, visitMinutes: s.visitMinutes, closedDays: s.closedDays};

  /* Countries the home page does not list in its HTML get a card: its own photo (with the credit shown on the
     country page) or else the first photo of one of its monuments. */
  if (typeof document === 'undefined') return;   // Node (the city bot reads the structures above)
  var credits = {};
  var grid = document.querySelector('.countries-grid');
  if (!grid) return;
  content.countries.listOrder.forEach(function (code) {
    if (grid.querySelector('[data-country="' + code + '"]')) return;
    var names = s.countryNames[code], cover = s.cardPhotos[code], photo = '';
    if (cover && cover.url) { photo = cover.url; credits[code] = cover; }
    else {
      var first = [].concat.apply([], s.countryCitySamples[code].map(function (c) { return c[4]; }))
        .map(function (p) { return s.photoPairs[p[0]]; }).filter(function (p) { return p && p.length; })[0];
      photo = first ? first[0].url : '';
    }
    var button = document.createElement('button'); button.className = 'country-card'; button.type = 'button';
    button.setAttribute('data-country', code); button.setAttribute('aria-label', names[0]);
    var img = document.createElement('img'); window.DimmiThumbs.set(img, photo); img.alt = ''; img.loading = 'lazy'; img.decoding = 'async';
    var label = document.createElement('span'); label.setAttribute('data-country-label', code); label.textContent = names[0];
    button.appendChild(img); button.appendChild(label); grid.appendChild(button);
  });
  /* Countries grouped by continent, each group in the order of its list. A country missing here goes to a last
     group, so a new one always shows. The headings span the grid's full width. */
  var REGIONS = [[['Colecciones','Collections','Collezioni'], ['wo','wm']], [['Europa','Europe','Europa'], ['it','es','fr','gr','gb','de','pt','ch','nl','cz','hu','at','tr','ie','be','ru']],
    [['Asia','Asia','Asia'], ['jp','cn','kr','tw','th','sg','my','in','ae','jo']], [['América, África y Oceanía','Americas, Africa and Oceania','America, Africa e Oceania'], ['us','ar','mx','gt','pe','br','ca','eg','ma','za','au','nz']]];
  (function groupByRegion() {
    if (!grid.querySelectorAll) return;   // the studio tests run this file with a minimal grid
    var cards = [].slice.call(grid.querySelectorAll('.country-card')), placed = {};
    var order = content.countries.listOrder;
    var li = {es: 0, en: 1, it: 2}[document.documentElement.lang] || 0;
    var groups = REGIONS.map(function (r) {
      return {names: r[0], codes: r[1], cards: cards.filter(function (c) { var code = c.getAttribute('data-country'); return r[1].indexOf(code) >= 0 && (placed[code] = true); })};
    });
    groups.push({names: ['Más destinos', 'More destinations', 'Altre destinazioni'], cards: cards.filter(function (c) { return !placed[c.getAttribute('data-country')]; })});
    /* The collections (the seven wonders) come first, under their own heading, outside "Países": that heading moves
       into the grid after them. */
    var countriesTitle = grid.parentNode && grid.parentNode.querySelector('.countries-heading');
    groups.forEach(function (g, i) {
      if (!g.cards.length) return;
      var collections = i === 0;
      var h = document.createElement(collections ? 'h2' : 'h3'); h.className = collections ? 'countries-heading countries-collections' : 'countries-region';
      h.setAttribute('data-names', JSON.stringify(g.names));
      h.textContent = g.names[li];
      if (i === 1 && countriesTitle && groups[0].cards.length) grid.appendChild(countriesTitle);
      grid.appendChild(h);
      g.cards.sort(function (a, b) { var list = g.codes || order, x = list.indexOf(a.getAttribute('data-country')), y = list.indexOf(b.getAttribute('data-country')); return (x < 0 ? 999 : x) - (y < 0 ? 999 : y); }).forEach(function (c) { grid.appendChild(c); });
    });
  })();
  function showCountryCredit(code) {
    var coverEl = document.querySelector('#country-detail .country-cover');
    if (!coverEl) return;
    var line = document.getElementById('country-photo-credit');
    if (!line) {
      line = document.createElement('p'); line.id = 'country-photo-credit'; line.className = 'country-photo-credit';
      coverEl.insertAdjacentElement('afterend', line);
    }
    var photo = credits[code] || (root.ArchiSpotterCountryCovers || {})[code];
    line.replaceChildren(); line.hidden = !photo;
    if (!photo) return;
    line.appendChild(document.createTextNode(({en:'Photo'}[document.documentElement.lang]||'Foto') + ': ' + String(photo.artist || '').replace(/\s+/g, ' ').trim() + ' · '));
    var link = document.createElement('a'); link.href = photo.source; link.target = '_blank'; link.rel = 'noopener noreferrer';
    link.textContent = 'Wikimedia Commons · ' + photo.license; line.appendChild(link);
  }
  grid.addEventListener('click', function (e) {
    var card = e.target.closest && e.target.closest('[data-country]');
    if (card) showCountryCredit(card.getAttribute('data-country'));
  });
})(typeof window !== 'undefined' ? window : globalThis);
