/* "Usar sin conexión": each city page can save the city on the phone (its texts and the photos of its
   monuments) to visit it without internet. Saved in the cache "archispotter-offline", which the service worker
   reads first and never trims; the list of downloaded cities is kept in localStorage. When a downloaded city
   changes in a new version of the app, it is downloaded again by itself the next time the app opens online.
   The audio guides of the app's language can come too (a checkbox, on by default, with their approximate size):
   they are played from this cache, as blob addresses (audioSource). Map tiles are not included. */
window.ArchiSpotterOffline = (function () {
  'use strict';
  // the public builds change the prefix (dimmi-, dimmibeta-): beta and production share the phone's storage
  var PREFIX = 'dimmi-', CACHE = PREFIX + 'offline', KEY = PREFIX + 'offline-cities', PARALLEL = 4;
  var A = window.DimmiContentAdapter;
  var WORDS = {
    es: {title: 'Usar sin conexión', intro: 'Descarga los textos, las fotos y las audioguías de {city} para recorrerla sin internet. El mapa necesita conexión.',
      audio: 'Incluir audioguías en {language}{size}', withAudio: 'con audioguías en {language}', addAudio: 'Agregar audioguías en {language}{size}', about: 'unos {mb} MB',
      languages: {es: 'español', en: 'inglés', it: 'italiano'},
      download: 'Descargar {city}', progress: 'Descargando… {n} de {total}', done: '{city} está guardada en tu teléfono', remove: 'Quitar la descarga',
      failed: 'No se pudo descargar. Revisa la conexión y prueba de nuevo.', missing: '{n} archivos no se pudieron guardar.', unsupported: 'Este navegador no permite guardar ciudades para usarlas sin conexión.',
      offline: 'Conéctate a internet para descargar esta ciudad.', full: 'No hay espacio en el teléfono para descargar esta ciudad.'},
    en: {title: 'Use offline', intro: 'Download the texts, photos and audio guides of {city} to explore it without internet. The map needs a connection.',
      audio: 'Include audio guides in {language}{size}', withAudio: 'with audio guides in {language}', addAudio: 'Add audio guides in {language}{size}', about: 'about {mb} MB',
      languages: {es: 'Spanish', en: 'English', it: 'Italian'},
      download: 'Download {city}', progress: 'Downloading… {n} of {total}', done: '{city} is saved on your phone', remove: 'Remove download',
      failed: 'The download failed. Check your connection and try again.', missing: '{n} files could not be saved.', unsupported: 'This browser cannot save cities to use offline.',
      offline: 'Connect to the internet to download this city.', full: 'There is no room on your phone to download this city.'},
    it: {title: 'Usare offline', intro: 'Scarica i testi, le foto e le audioguide di {city} per visitarla senza internet. La mappa richiede la connessione.',
      audio: 'Includi le audioguide in {language}{size}', withAudio: 'con audioguide in {language}', addAudio: 'Aggiungi le audioguide in {language}{size}', about: 'circa {mb} MB',
      languages: {es: 'spagnolo', en: 'inglese', it: 'italiano'},
      download: 'Scarica {city}', progress: 'Download in corso… {n} di {total}', done: '{city} è salvata sul tuo telefono', remove: 'Rimuovi il download',
      failed: 'Download non riuscito. Controlla la connessione e riprova.', missing: '{n} file non sono stati salvati.', unsupported: 'Questo browser non può salvare le città per usarle offline.',
      offline: 'Connettiti a internet per scaricare questa città.', full: 'Non c’è spazio sul telefono per scaricare questa città.'}
  };
  function lang() { var l = document.documentElement.lang; return WORDS[l] ? l : 'es'; }
  function say(key, values) {
    return WORDS[lang()][key].replace(/\{(\w+)\}/g, function (_, k) { return values && values[k] != null ? values[k] : ''; });
  }
  function list() {
    try { var o = JSON.parse(localStorage.getItem(KEY) || '{}'); return o && typeof o === 'object' && !Array.isArray(o) ? o : {}; } catch (_) { return {}; }
  }
  function keep(o) { try { localStorage.setItem(KEY, JSON.stringify(o)); return true; } catch (_) { return false; } }
  var supported = typeof caches !== 'undefined' && !!(A && A.city);

  /* The audio guides of a city in one language (the monuments that have one). */
  function audioUrls(id, language) {
    var c = A.city(id), make = window.ArchiSpotterAudioUrl;
    if (!c || !language || !make) return [];
    return (c.monuments || []).filter(function (m) { return m.audio && m.audio.id; })
      .map(function (m) { return new URL(make(m.audio.id, language), location.href).href; });
  }
  /* Approximate size in bytes of those audio guides: about 1 KB of MP3 per character the voice reads (the
     history of each monument is the text of its audio guide). 0 while the city's texts are not loaded. */
  function audioBytes(id, language) {
    var c = A.city(id), chars = 0;
    (c && c.monuments || []).forEach(function (m) {
      var h = m.audio && m.editorial && m.editorial.history;
      if (h && h[language]) chars += h[language].length;
    });
    return chars * 1020;
  }
  /* What a city needs offline: its details file, its cover, every photo of its monuments and, when asked, the
     audio guides in one language. */
  function urls(id, language) {
    var c = A.city(id), found = {};
    if (!c) return [];
    function add(u) {
      if (!u) return;
      found[new URL(u, location.href).href] = true;
      var small = window.DimmiThumbs ? window.DimmiThumbs.url(u) : u;   // the card-size copy the city's cards show
      if (small !== u) found[new URL(small, location.href).href] = true;
    }
    add(A.detailsUrl(id));
    if (c.cover) add(c.cover.url);
    (c.monuments || []).forEach(function (m) {
      (m.photos || []).concat(m.ownPhotos || []).forEach(function (p) { add(p && p.url); });
      (m.highlights || []).forEach(function (w) { add(w.photo && w.photo.url); });
    });
    audioUrls(id, language).forEach(add);
    return Object.keys(found);
  }
  function size(response) { return response.clone().blob().then(function (b) { return b.size; }, function () { return 0; }); }
  /* One file into the offline cache: copied from what the phone already keeps, or fetched (readable when the site
     allows it, which takes far less room than an opaque answer). Resolves with its size in bytes. */
  function save(cache, url) {
    return caches.match(url).then(function (copy) {
      if (copy && (copy.ok || copy.type === 'opaque')) return cache.put(url, copy.clone()).then(function () { return size(copy); });
      var local = new URL(url).origin === location.origin;
      return fetch(url, {mode: local ? 'same-origin' : 'cors', credentials: 'omit'}).then(function (r) {
        if (!r.ok) throw new Error(url + ' ' + r.status);
        return cache.put(url, r.clone()).then(function () { return size(r); });
      }).catch(function (e) {
        if (local || (e && e.name === 'QuotaExceededError')) throw e;
        return fetch(url, {mode: 'no-cors', credentials: 'omit'}).then(function (r) { return cache.put(url, r).then(function () { return 0; }); });
      });
    });
  }
  var running = {};
  /* Downloads a city, with the audio guides in audioLanguage when given. onProgress(n, total). Resolves
     {bytes, missing}; rejects when the texts could not be saved. */
  function download(id, onProgress, audioLanguage) {
    if (!supported) return Promise.reject(new Error('unsupported'));
    if (running[id]) return running[id];
    var all = urls(id, audioLanguage || null), details = all[0], done = 0, bytes = 0, missing = 0, quota = false, next = 0;
    if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(function () {});
    running[id] = caches.open(CACHE).then(function (cache) {
      function worker() {
        if (next >= all.length) return Promise.resolve();
        var url = all[next++];
        return save(cache, url).then(function (n) { bytes += n; }, function (e) {
          missing++; if (e && e.name === 'QuotaExceededError') quota = true;
          if (url === details) throw e;
        }).then(function () { done++; if (onProgress) onProgress(done, all.length); return worker(); });
      }
      var workers = [];
      for (var i = 0; i < PARALLEL; i++) workers.push(worker());
      return Promise.all(workers).then(function () {
        if (quota) { var e = new Error('full'); e.name = 'QuotaExceededError'; throw e; }
        var before = list()[id], saved = list(), c = A.city(id);
        saved[id] = {v: c.details, urls: all, bytes: bytes, missing: missing, audio: audioLanguage || null};
        keep(saved);
        // files the previous download kept and this version no longer uses
        var old = before && Array.isArray(before.urls) ? before.urls.filter(function (u) { return all.indexOf(u) < 0; }) : [];
        return Promise.all(old.map(function (u) { return cache.delete(u); })).then(function () {
          return A.load(id).then(function () { return {bytes: bytes, missing: missing}; });
        });
      });
    }).then(function (result) { delete running[id]; return result; }, function (e) { delete running[id]; throw e; });
    return running[id];
  }
  function remove(id) {
    var saved = list(), entry = saved[id];
    delete saved[id]; keep(saved);
    if (!supported || !entry || !Array.isArray(entry.urls)) return Promise.resolve();
    return caches.open(CACHE).then(function (cache) {
      return Promise.all(entry.urls.map(function (u) { return cache.delete(u); }));
    });
  }
  /* Downloaded cities that changed in this version of the app are downloaded again, quietly. */
  function refresh() {
    if (!supported || !navigator.onLine) return Promise.resolve([]);
    var saved = list(), ids = Object.keys(saved).filter(function (id) { var c = A.city(id); return c && saved[id].v !== c.details; });
    return ids.reduce(function (p, id) { return p.then(function () { return download(id, null, saved[id].audio).catch(function () {}); }); }, Promise.resolve()).then(function () { return ids; });
  }
  function megabytes(bytes) {
    var mb = bytes / 1048576;
    return mb >= 0.1 ? ' · ' + mb.toLocaleString(document.documentElement.lang || 'es', {maximumFractionDigits: 1}) + ' MB' : '';
  }
  function about(bytes) {
    if (!bytes) return '';
    var mb = Math.max(1, Math.round(bytes / 1048576));
    return ' (' + say('about', {mb: mb}) + ')';
  }
  /* An audio guide saved with a downloaded city, as an address the audio player can use (null when it is not
     saved). Only one such address lives at a time. */
  var objectUrl = null;
  function audioSource(url) {
    if (!supported) return Promise.resolve(null);
    var href = new URL(url, location.href).href;
    return caches.open(CACHE).then(function (cache) { return cache.match(href); }).then(function (r) {
      if (!r || !r.ok) return null;
      return r.blob().then(function (b) {
        if (objectUrl) URL.revokeObjectURL(objectUrl);
        objectUrl = URL.createObjectURL(new Blob([b], {type: 'audio/mpeg'}));
        return objectUrl;
      });
    }).catch(function () { return null; });
  }

  /* The section on the city page */
  var shownId = null;
  function section() {
    var el = document.getElementById('city-offline');
    if (el) return el;
    el = document.createElement('section'); el.id = 'city-offline'; el.className = 'city-offline';
    var food = document.getElementById('city-food'), page = document.getElementById('city-detail');
    if (food) food.insertAdjacentElement('afterend', el); else if (page) page.appendChild(el);
    return el;
  }
  function showCity(ref) {
    var el = section(), id = A && A.cityId ? A.cityId(ref) : null;
    shownId = id;
    el.hidden = !id;
    if (!id) return;
    render(id);
  }
  function render(id, state) {
    var el = section(), c = A.city(id), name = c.names[lang()] || c.names.es, entry = list()[id], here = lang();
    var names = WORDS[here].languages, language = names[here] || here, hasAudio = audioUrls(id, here).length > 0;
    if (shownId !== id) return;
    // the size of the audio guides is known once the city's texts are there
    if (hasAudio && !A.isLoaded(id) && navigator.onLine) {
      A.load(id).then(function (ok) { if (ok && shownId === id && !running[id]) render(id, state); });
    }
    el.replaceChildren();
    var h = document.createElement('h2'); h.textContent = say('title'); el.appendChild(h);
    var p = document.createElement('p'); p.className = 'city-offline-text'; el.appendChild(p);
    var button = document.createElement('button'); button.type = 'button'; button.className = 'city-offline-button'; el.appendChild(button);
    var note = document.createElement('p'); note.className = 'city-offline-note'; note.setAttribute('role', 'status'); el.appendChild(note);
    if (!supported) { p.textContent = say('unsupported'); button.hidden = true; return; }
    if (state && state.progress) {
      p.textContent = say('intro', {city: name});
      button.textContent = say('progress', {n: state.progress[0], total: state.progress[1]}); button.disabled = true;
      return;
    }
    if (entry) {
      el.classList.add('is-saved');
      p.textContent = '✓ ' + say('done', {city: name}) + (entry.audio ? ', ' + say('withAudio', {language: names[entry.audio] || entry.audio}) : '') + megabytes(entry.bytes || 0);
      if (entry.missing) note.textContent = say('missing', {n: entry.missing});
      button.textContent = say('remove');
      button.onclick = function () { remove(id).then(function () { render(id); }); };
      if (hasAudio && entry.audio !== here) {
        // saved without audio guides, or with those of another language: they can be added (they replace those)
        var add = document.createElement('button'); add.type = 'button'; add.className = 'city-offline-button city-offline-add';
        add.textContent = say('addAudio', {language: language, size: about(audioBytes(id, here))});
        button.before(add);
        add.onclick = function () { start(id, here); };
      }
      return;
    }
    el.classList.remove('is-saved');
    p.textContent = say('intro', {city: name});
    button.textContent = say('download', {city: name});
    if (state && state.error) note.textContent = state.error;
    var box = null;
    if (hasAudio) {
      var label = document.createElement('label'); label.className = 'city-offline-audio';
      box = document.createElement('input'); box.type = 'checkbox'; box.checked = !(state && state.noAudio);
      box.onchange = function () { if (state) state.noAudio = !box.checked; };
      label.append(box, document.createTextNode(' ' + say('audio', {language: language, size: about(audioBytes(id, here))})));
      button.before(label);
    }
    button.onclick = function () { start(id, box && box.checked ? here : null); };
  }
  function start(id, audioLanguage) {
    if (!navigator.onLine) { render(id, {error: say('offline'), noAudio: !audioLanguage}); return; }
    render(id, {progress: [0, urls(id, audioLanguage).length]});
    download(id, function (n, total) { render(id, {progress: [n, total]}); }, audioLanguage)
      .then(function () { render(id); }, function (e) { render(id, {error: say(e && e.name === 'QuotaExceededError' ? 'full' : 'failed'), noAudio: !audioLanguage}); });
  }
  /* The cities of My trip, Favorites and the itinerary get their texts loaded (and so kept by the phone) while
     online, so what the traveller saved can be read offline even without a download. */
  function keepSaved() {
    var S = window.ArchiSpotterStorage, refs = [];
    if (!S || !A || !A.load || !navigator.onLine) return Promise.resolve([]);
    [S.keys.trip, S.keys.favorites].forEach(function (key) { S.read(key).forEach(function (k) { refs.push(k.split('|')[0]); }); });
    try { var plan = JSON.parse(S.planText() || 'null'); if (plan && Array.isArray(plan.cities)) plan.cities.forEach(function (c) { if (c && c.city) refs.push(c.city); }); } catch (_) {}
    var ids = [];
    refs.forEach(function (r) { var id = A.cityId(r); if (id && ids.indexOf(id) < 0 && !A.isLoaded(id)) ids.push(id); });
    return ids.reduce(function (p, id) { return p.then(function () { return A.load(id); }); }, Promise.resolve()).then(function () { return ids; });
  }
  if (A && A.load) setTimeout(function () { refresh().then(keepSaved); }, 4000);
  return {showCity: showCity, download: download, remove: remove, list: list, refresh: refresh, keepSaved: keepSaved, urls: urls,
    audioUrls: audioUrls, audioBytes: audioBytes, audioSource: audioSource};
})();
