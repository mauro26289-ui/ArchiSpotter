/* Dimmi service worker: the app opens without internet and always shows the latest version
   when there is a connection.
   - Pages (index.html): network first, so a new version appears as soon as it is published; the
     saved copy is used offline or when the network takes too long.
   - Files of the app (scripts, styles, data, photos): the saved copy at once, refreshed in the
     background, so the next opening has the new one.
   - Remote photos, fonts and map tiles (CARTO): saved the first time they are seen, up to a
     limit per kind.
   - Cities downloaded to use offline (assets/js/offline.js) are in their own cache, read first and never
     trimmed. Their audio guides are played by the page straight from that cache (blob addresses), so the MP3
     requests that reach this worker still go to the network. The details of a city (assets/data/cities/) are kept once the city is opened.
   On install it saves index.html and every local file it links, plus the splash photos. */
var VERSION = 'v1';
var SHELL = 'dimmi-shell-v2';   // its own number: raised when a fix must reach every phone at once
var REMOTE = 'dimmi-remote-' + VERSION;
var TILES = 'dimmi-tiles-' + VERSION;
var OFFLINE = 'dimmi-offline';   // written by the page (offline.js); no version: survives updates
var LIMITS = {}; LIMITS[REMOTE] = 400; LIMITS[TILES] = 600;
var NETWORK_WAIT = 4000;
var REMOTE_HOSTS = /(^|\.)(unsplash\.com|wikimedia\.org|pexels\.com|googleapis\.com|gstatic\.com)$/;
var TILE_HOSTS = /(^|\.)basemaps\.cartocdn\.com$/;

function localLinks(html) {
  var found = {}, re = /(?:src|href)=["'](\.\/[^"'#]+)["']/g, m;
  while ((m = re.exec(html))) found[new URL(m[1], self.registration.scope).href] = true;
  return Object.keys(found);
}

function splashPhotos(cache) {
  return fetch('./assets/data/splash.js', {cache: 'no-cache'}).then(function (r) { return r.text(); }).then(function (text) {
    var urls = text.match(/\.\/assets\/images\/splash\/[\w-]+\.webp/g) || [];
    return Promise.all(urls.map(function (u) { return cache.add(u).catch(function () {}); }));
  }).catch(function () {});
}

self.addEventListener('install', function (event) {
  event.waitUntil(caches.open(SHELL).then(function (cache) {
    return fetch('./index.html', {cache: 'no-cache'}).then(function (response) {
      if (!response.ok) throw new Error('index.html ' + response.status);
      return response.clone().text().then(function (html) {
        return cache.put('./index.html', response).then(function () {
          // One missing file must not stop the app from installing: each is saved on its own.
          return Promise.all(localLinks(html).map(function (u) { return cache.add(u).catch(function () {}); }));
        });
      });
    }).then(function () { return splashPhotos(cache); });
  }).then(function () { return self.skipWaiting(); }));
});

self.addEventListener('activate', function (event) {
  var keep = [SHELL, REMOTE, TILES, OFFLINE];
  event.waitUntil(caches.keys().then(function (names) {
    return Promise.all(names.filter(function (n) { return n.indexOf('dimmi-') === 0 && keep.indexOf(n) < 0; })
      .map(function (n) { return caches.delete(n); }));
  }).then(function () { return self.clients.claim(); }));
});

function trim(name) {
  var limit = LIMITS[name];
  if (!limit) return;
  caches.open(name).then(function (cache) {
    return cache.keys().then(function (keys) {
      return Promise.all(keys.slice(0, Math.max(0, keys.length - limit)).map(function (k) { return cache.delete(k); }));
    });
  });
}

function save(name, request, response) {
  // Opaque answers (remote files without CORS) cannot be checked, but are the only way to keep them.
  if (!response || (!response.ok && response.type !== 'opaque')) return;
  caches.open(name).then(function (cache) { return cache.put(request, response); })
    .then(function () { trim(name); }).catch(function () {});  // storage full: just not saved
}

function remote(request) {
  // Asked with CORS when the site allows it: a readable answer takes far less storage than an opaque one.
  return fetch(request.url, {mode: 'cors', credentials: 'omit'}).then(function (response) {
    return response.ok ? response : fetch(request);
  }, function () { return fetch(request); });
}

function page(event) {
  var saved = caches.match('./index.html', {cacheName: SHELL});
  var network = fetch(event.request, {cache: 'no-cache'}).then(function (response) {
    if (response.ok) save(SHELL, './index.html', response.clone());
    return response;
  });
  var late = new Promise(function (resolve) { setTimeout(resolve, NETWORK_WAIT); });
  return Promise.race([network.catch(function () { return null; }), late.then(function () { return null; })])
    .then(function (response) {
      if (response) return response;
      return saved.then(function (copy) { return copy || network; });  // slow or offline: the saved copy
    });
}

function savedThenRefresh(event, name) {
  return caches.match(event.request, {cacheName: name}).then(function (copy) {
    var network = fetch(event.request).then(function (response) {
      save(name, event.request, response.clone());
      return response;
    });
    if (copy) { network.catch(function () {}); return copy; }
    return network;
  });
}

function savedOrNetwork(event, name) {
  return caches.match(event.request.url, {cacheName: name}).then(function (copy) {
    return copy || remote(event.request).then(function (response) {
      save(name, event.request.url, response.clone());
      return response;
    });
  });
}

function downloaded(request, otherwise) {
  return caches.match(request.url, {cacheName: OFFLINE}).then(function (copy) { return copy || otherwise(); },
    function () { return otherwise(); });
}

self.addEventListener('fetch', function (event) {
  var request = event.request;
  if (request.method !== 'GET' || request.headers.has('range')) return;  // audio streams go straight to the network
  var url = new URL(request.url);
  if (request.mode === 'navigate' && url.origin === self.location.origin) { event.respondWith(page(event)); return; }
  if (url.origin === self.location.origin) {
    if (url.pathname.endsWith('/sw.js')) return;
    if (/\.mp3$/.test(url.pathname)) return;  // audio guides: large, played as streams
    event.respondWith(downloaded(request, function () { return savedThenRefresh(event, SHELL); }));
    return;
  }
  if (TILE_HOSTS.test(url.hostname)) { event.respondWith(savedOrNetwork(event, TILES)); return; }
  if (REMOTE_HOSTS.test(url.hostname)) { event.respondWith(downloaded(request, function () { return savedOrNetwork(event, REMOTE); })); return; }
  // Anything else (GitHub for the developer mode, place searches) is never saved.
});
