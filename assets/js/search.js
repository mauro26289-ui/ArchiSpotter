/* Home search: one index over countries, cities, monuments, dishes, routes and civilizations.
   Results are grouped by kind; each row opens its own page (city, monument page, the dish in its
   food guide, a route, or the map showing the monuments of a theme). The index is built on the first search. */
(function () {
  'use strict';
  var W = {
    es: {places: 'Países y ciudades', monuments: 'Monumentos', artworks: 'Obras de museos', dishes: 'Platos', history: 'Rutas y temas',
      country: 'País', city: 'Ciudad', dish: 'Plato típico', route: 'Ruta', stops: 'paradas', theme: 'Tema · {n} lugares en el mapa',
      more: 'Ver más', none: 'No encontramos nada con “{q}”.', hint: 'Prueba con una ciudad, un monumento, una obra, un plato o un tema (romanos, UNESCO, castillos…).'},
    en: {places: 'Countries and cities', monuments: 'Monuments', artworks: 'Museum works', dishes: 'Dishes', history: 'Routes and themes',
      country: 'Country', city: 'City', dish: 'Traditional dish', route: 'Route', stops: 'stops', theme: 'Theme · {n} places on the map',
      more: 'Show more', none: 'Nothing found for “{q}”.', hint: 'Try a city, a monument, a work of art, a dish or a theme (Romans, UNESCO, castles…).'},
    it: {places: 'Paesi e città', monuments: 'Monumenti', artworks: 'Opere dei musei', dishes: 'Piatti', history: 'Itinerari e temi',
      country: 'Paese', city: 'Città', dish: 'Piatto tipico', route: 'Itinerario', stops: 'tappe', theme: 'Tema · {n} luoghi sulla mappa',
      more: 'Mostra altri', none: 'Nessun risultato per “{q}”.', hint: 'Prova con una città, un monumento, un\'opera, un piatto o un tema (romani, UNESCO, castelli…).'}
  };
  /* Themes (UNESCO, Romanos…) and the words that lead to them, in the three languages: content/themes.json. */
  var THEMES = {};
  ((window.DimmiThemes && window.DimmiThemes.list) || []).forEach(function (t) {
    THEMES[t.id] = {names: [t.names.es, t.names.en, t.names.it], words: t.words};
  });
  var COLLECTED = ((window.DimmiContent && window.DimmiContent.countries.countries) || []).filter(function (c) { return c.collection; }).map(function (c) { return c.code; });
  function themeWords(ids) { return (ids || []).reduce(function (a, t) { return a.concat(THEMES[t] ? THEMES[t].words.concat(THEMES[t].names) : []); }, []); }
  function themeCount(id) { return window.DimmiThemes ? window.DimmiThemes.count(id) : 0; }
  var LIMIT = 6, index = null, expanded = {};

  function norm(s) { return String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim(); }
  function lang() { return W[document.documentElement.lang] ? document.documentElement.lang : 'es'; }
  function li() { return {es: 0, en: 1, it: 2}[lang()] || 0; }
  /* "romanos" also finds "romano", "griegos" finds "griego": plurals are cut before word matching. */
  function stem(word) { return word.length > 4 ? word.replace(/(es|s)$/, '') : word; }

  /* Score of a query against an item: names count much more than secondary text (meta, description). */
  function score(q, words, item) {
    var best = 0;
    item.names.forEach(function (n) {
      if (!n) return;
      var s = n === q ? 100 : n.indexOf(q) === 0 ? 85 : (' ' + n).indexOf(' ' + q) >= 0 ? 70 : n.indexOf(q) >= 0 && q.length > 2 ? 50 : 0;
      if (s > best) best = s;
    });
    if (best) return best;
    // Theme words ("romanico", "castillo") only count as whole words or long beginnings, so "roma" is not "Edad Media".
    (item.words || []).forEach(function (w) { if (w === q || (q.length >= 5 && w.indexOf(q) === 0) || (w.length >= 5 && q.indexOf(w) === 0)) best = 90; });
    if (best) return best;
    if (!item.text || q.length < 3) return 0;
    var hay = ' ' + item.text;
    return words.every(function (w) { return hay.indexOf(' ' + stem(w)) >= 0; }) ? 25 : 0;
  }

  function build() {
    var data = window.ArchiSpotterData || {}, samples = data.countryCitySamples || {}, countries = data.countryNames || {};
    var metas = window.ArchiSpotterMonumentMeta || {}, food = window.ArchiSpotterFoodCatalog || {};
    var list = [];
    function countryName(code) { return countries[code] || [code, code, code]; }
    /* A monument that is a stop of a route takes the route's themes: "griegos" finds the Parthenon. */
    var stopThemes = {};
    (window.ArchiSpotterRouteData || []).forEach(function (r) {
      r.stops.forEach(function (st) {
        var k = r.country + '|' + r.city + '|' + norm(st.monument);
        stopThemes[k] = (stopThemes[k] || []).concat(themeWords(r.themes));
      });
    });
    Object.keys(countries).forEach(function (code) {
      if (!document.querySelector('.countries-grid [data-country="' + code + '"]')) return;
      list.push({kind: 'places', type: 'country', country: code, label: countries[code], names: countries[code].map(norm)});
    });
    Object.keys(samples).forEach(function (code) {
      samples[code].forEach(function (city) {
        var cn = countryName(code);
        list.push({kind: 'places', type: 'city', country: code, city: city, label: city.slice(0, 3), sub: cn,
          names: city.slice(0, 3).map(norm), text: cn.map(norm).join(' ')});
        (city[4] || []).forEach(function (place) {
          var meta = metas[place[0]];
          meta = meta && (Array.isArray(meta[0]) ? meta[0] : meta);
          list.push({kind: 'monuments', type: 'monument', country: code, city: city, place: place, collection: COLLECTED.indexOf(code) >= 0, label: place.slice(0, 3),
            meta: Array.isArray(meta) ? meta : null, names: place.slice(0, 3).map(norm),
            text: [].concat(Array.isArray(meta) ? meta : [], city.slice(0, 3), stopThemes[code + '|' + city[0] + '|' + norm(place[0])] || [],
              themeWords(window.DimmiThemes ? window.DimmiThemes.of(place[0]) : [])).map(norm).join(' ')});
        });
      });
    });
    Object.keys(food).forEach(function (key) {
      var e = food[key], code = key.split('|')[0], city = key.slice(code.length + 1);
      if (!e || !Array.isArray(e.groups)) return;
      var cityNames = Array.isArray(e.names) && e.names.length === 3 ? e.names : [city, city, city];
      var n = 0;
      e.groups.forEach(function (dishes, j) {
        dishes.forEach(function (dish, k) {
          var at = e.variableGroups ? n : j * 5 + k;
          n++;
          var desc = (e.descriptions || [])[at] || null, photo = (e.photos || [])[at];
          list.push({kind: 'dishes', type: 'dish', country: code, cityKey: city, dish: dish, label: [dish, dish, dish],
            sub: cityNames, desc: desc, photo: photo && photo.src, names: [norm(dish)],
            text: [].concat(desc || [], cityNames).map(norm).join(' ')});
        });
      });
    });
    (window.ArchiSpotterRouteData || []).forEach(function (r) {
      var city = (samples[r.country] || []).find(function (c) { return c[0] === r.city; });
      list.push({kind: 'history', type: 'route', route: r, label: r.title, names: r.title.map(norm),
        text: [].concat(r.summary, city ? city.slice(0, 3) : [r.city], r.stops.map(function (s) { return s.monument; }),
          themeWords(r.themes)).map(norm).join(' ')});
    });
    // the key works of the museums (Imperdibles): «Gioconda», «Rembrandt»… lead to the work on its museum's page
    ((window.DimmiContent || {}).cities || []).forEach(function (c) {
      (c.monuments || []).forEach(function (m) {
        if (!(m.highlightPhotos || []).length) return;
        var mon = list.find(function (x) { return x.type === 'monument' && x.place[0] === m.names.es; });
        if (!mon) return;
        m.highlightPhotos.forEach(function (w) {
          var label = [w.name.es, w.name.en, w.name.it], by = [w.by.es, w.by.en, w.by.it];
          list.push({kind: 'artworks', type: 'artwork', work: w.id, museum: mon, photo: w.url, label: label, by: by,
            names: label.map(norm), text: [].concat(by, mon.label, mon.city.slice(0, 3)).map(norm).join(' ')});
        });
      });
    });
    Object.keys(THEMES).forEach(function (key) {
      if (!themeCount(key)) return;
      list.push({kind: 'history', type: 'theme', theme: key, label: THEMES[key].names,
        names: THEMES[key].names.map(norm), words: THEMES[key].words.map(norm)});
    });
    return list;
  }

  function search(query) {
    if (!index) index = build();
    var q = norm(query), words = q.split(' ').filter(Boolean), groups = {places: [], monuments: [], artworks: [], dishes: [], history: [], order: []};
    if (!q) return groups;
    index.forEach(function (item) {
      var s = score(q, words, item);
      if (s) groups[item.kind].push({item: item, s: s});
    });
    var top = {};
    Object.keys(groups).forEach(function (k) {
      // on a tie, a monument of a collection (the seven wonders) comes after those of the cities
      groups[k].sort(function (a, b) { return b.s - a.s || (a.item.collection ? 1 : 0) - (b.item.collection ? 1 : 0); });
      top[k] = groups[k].length ? groups[k][0].s : 0;
      groups[k] = groups[k].map(function (x) { return x.item; });
    });
    // The group with the closest match comes first; on a tie, places, monuments, dishes, history.
    var base = ['places', 'monuments', 'artworks', 'dishes', 'history'];
    groups.order = base.slice().sort(function (a, b) { return top[b] - top[a] || base.indexOf(a) - base.indexOf(b); });
    return groups;
  }

  function photoOf(item) {
    if (item.type === 'country') { var card = document.querySelector('.countries-grid [data-country="' + item.country + '"] img'); return card ? card.src : ''; }
    if (item.type === 'city') return window.ArchiSpotterCityCover ? window.ArchiSpotterCityCover(item.city, 300).url : '';
    if (item.type === 'monument') { var list = window.ArchiSpotterPhotos && window.ArchiSpotterPhotos.getImages(item.place); return list && list.length ? list[0] : ''; }
    if (item.type === 'dish' || item.type === 'artwork') return item.photo || '';
    if (item.type === 'theme') {
      var samples0 = window.ArchiSpotterData.countryCitySamples || {}, hit = null;
      Object.keys(samples0).some(function (cc) { return samples0[cc].some(function (c) { return (c[4] || []).some(function (p) { if (window.DimmiThemes.of(p[0]).indexOf(item.theme) >= 0) { hit = p; return true; } return false; }); }); });
      var imgs = hit && window.ArchiSpotterPhotos && window.ArchiSpotterPhotos.getImages(hit);
      return imgs && imgs.length ? imgs[0] : '';
    }
    if (item.type === 'route') {
      var samples = window.ArchiSpotterData.countryCitySamples || {}, c = (samples[item.route.country] || []).find(function (x) { return x[0] === item.route.city; });
      var stop = c && (c[4] || []).find(function (p) { return norm(p[0]) === norm(item.route.stops[0].monument); });
      var images = stop && window.ArchiSpotterPhotos && window.ArchiSpotterPhotos.getImages(stop);
      return images && images.length ? images[0] : '';
    }
    return '';
  }

  function subtitle(item, w, i) {
    if (item.type === 'country') return w.country;
    if (item.type === 'city') return w.city + ' · ' + item.sub[i];
    if (item.type === 'monument') return item.city[i] + (item.meta && item.meta[i] ? ' · ' + item.meta[i] : '');
    if (item.type === 'artwork') return item.by[i] + ' · ' + item.museum.label[i];
    if (item.type === 'dish') return w.dish + ' · ' + item.sub[i] + (item.desc && item.desc[i] ? ' — ' + item.desc[i] : '');
    if (item.type === 'route') return w.route + ' · ' + item.route.stops.length + ' ' + w.stops + ' · ' + item.route.summary[i];
    if (item.type === 'theme') return w.theme.replace('{n}', themeCount(item.theme));
    return '';
  }

  function go(item) {
    var search = document.getElementById('travel-search');
    if (search) search.blur();
    if (item.type === 'country') { var b = document.querySelector('.countries-grid [data-country="' + item.country + '"]'); if (b) b.click(); return; }
    if (item.type === 'city') {
      var cb = document.querySelector('.countries-grid [data-country="' + item.country + '"]');
      if (!cb) return;
      cb.click();
      var i = (window.ArchiSpotterData.countryCitySamples[item.country] || []).indexOf(item.city);
      var opens = document.querySelectorAll('#country-cities .city-open');
      if (opens[i]) opens[i].click();
      return;
    }
    if (item.type === 'monument') { if (window.ArchiSpotterMap && window.ArchiSpotterMap.openMonument) window.ArchiSpotterMap.openMonument(item.place, item.city, item.country); return; }
    if (item.type === 'artwork') {
      var mu = item.museum;
      if (window.ArchiSpotterMap && window.ArchiSpotterMap.openMonument) window.ArchiSpotterMap.openMonument(mu.place, mu.city, mu.country);
      if (window.DimmiHighlights) window.DimmiHighlights.openWork(mu.place[0], item.work);
      return;
    }
    if (item.type === 'theme') {
      if (window.ArchiSpotterNavigation) window.ArchiSpotterNavigation.showTab('map');
      if (window.ArchiSpotterMap && window.ArchiSpotterMap.showTheme) window.ArchiSpotterMap.showTheme(item.theme);
      return;
    }
    var travel = window.ArchiSpotterTravel;
    if (!travel || !travel.open) return;
    if (item.type === 'dish' && window.ArchiSpotterFood && window.ArchiSpotterFood.select) {
      window.ArchiSpotterFood.select(item.country, item.cityKey);
      travel.open('food');
      showDish(item.dish);
      return;
    }
    if (window.ArchiSpotterRoutes && window.ArchiSpotterRoutes.select) {
      window.ArchiSpotterRoutes.select(null, item.route.id);
      travel.open('history');
    }
  }

  /* The food guide is drawn; bring the dish card into view and mark it for a moment. */
  function showDish(name) {
    requestAnimationFrame(function () {
      var card = [].slice.call(document.querySelectorAll('#travel-preview .food-dish')).find(function (c) {
        var img = c.querySelector('img'), title = c.querySelector('h3, h4, h5, h6, strong, b');
        return (img && img.alt === name) || (title && title.textContent.trim() === name);
      });
      var sc = document.querySelector('.app-content');
      if (!card || !sc) return;
      requestAnimationFrame(function () {
        sc.scrollTop = Math.max(0, card.getBoundingClientRect().top - sc.getBoundingClientRect().top + sc.scrollTop - 80);
        var toggle = card.querySelector('.food-dish-toggle');
        if (toggle && !card.classList.contains('is-open')) toggle.click();
        card.classList.add('is-found');
        setTimeout(function () { card.classList.remove('is-found'); }, 2200);
      });
    });
  }

  function render(host, query) {
    var w = W[lang()], i = li(), groups = search(query);
    host.replaceChildren();
    var total = 0;
    groups.order.forEach(function (kind) {
      var items = groups[kind];
      if (!items.length) return;
      total += items.length;
      var section = document.createElement('section');
      section.className = 'search-group';
      var h = document.createElement('h3');
      h.textContent = w[kind];
      section.append(h);
      var shown = expanded[kind] ? items : items.slice(0, LIMIT);
      shown.forEach(function (item) {
        var b = document.createElement('button');
        b.type = 'button';
        b.className = 'search-result search-' + item.type;
        var thumb = document.createElement('span');
        thumb.className = 'search-thumb';
        var src = photoOf(item);
        if (src) {
          var img = document.createElement('img');
          window.DimmiThumbs.set(img, src); img.alt = ''; img.loading = 'lazy'; img.decoding = 'async';
          img.onerror = function () { img.remove(); };
          thumb.append(img);
        }
        var t = document.createElement('span');
        t.className = 'search-text';
        var title = document.createElement('b');
        title.textContent = item.label[i];
        var small = document.createElement('small');
        small.textContent = subtitle(item, w, i);
        t.append(title, small);
        b.append(thumb, t);
        b.onclick = function () { go(item); };
        section.append(b);
      });
      if (!expanded[kind] && items.length > LIMIT) {
        var more = document.createElement('button');
        more.type = 'button';
        more.className = 'search-more';
        more.textContent = w.more + ' (' + (items.length - LIMIT) + ')';
        more.onclick = function () { expanded[kind] = true; render(host, query); };
        section.append(more);
      }
      host.append(section);
    });
    if (!total) {
      var p = document.createElement('p');
      p.className = 'search-empty';
      p.textContent = w.none.replace('{q}', query.trim());
      var hint = document.createElement('small');
      hint.textContent = w.hint;
      p.append(hint);
      host.append(p);
    }
    return total;
  }

  /* On a phone the keyboard covers half the screen: the search box moves to the top while typing. */
  document.addEventListener('DOMContentLoaded', function () {
    var input = document.getElementById('travel-search'), sc = document.querySelector('.app-content');
    if (!input || !sc) return;
    input.addEventListener('focus', function () {
      setTimeout(function () {
        var top = input.getBoundingClientRect().top - sc.getBoundingClientRect().top + sc.scrollTop - 12;
        if (top > sc.scrollTop) sc.scrollTo({top: top, behavior: 'smooth'});
      }, 250);
    });
    input.addEventListener('keydown', function (e) { if (e.key === 'Enter') input.blur(); });
  });

  window.ArchiSpotterSearch = {
    render: function (host, query) { return render(host, query); },
    reset: function () { expanded = {}; },
    // The index is rebuilt when content changes (a city added in developer mode, for example).
    refresh: function () { index = null; },
    find: search
  };
})();
