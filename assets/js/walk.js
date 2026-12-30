/* Modo paseo: a guided walk through the stops of a route or of a day of Mi viaje.
   DimmiWalk.start({title, stops: [{names: [es, en, it], at: [lat, lon], place, city, country, walk}], onArrive})
   A full-screen page with the map, where you are, the next stop (distance, minutes on foot, how to get there) and,
   when you arrive (within about 40 m), a vibration, a note and its audio guide, which starts by itself if that is
   on. The phone's location is used only while the walk is open and never leaves the phone; the screen can stay on
   so the walk keeps following you (a web app cannot follow you with the screen off). Without location, "Ya llegué"
   moves on by hand. */
window.DimmiWalk = (function () {
  'use strict';
  var W = {
    es: {stop: 'Parada', of: 'de', close: 'Terminar paseo', next: 'Siguiente parada', prev: 'Anterior', here: 'Ya llegué', there: 'Cómo llegar',
      listen: 'Escuchar audioguía', pause: 'Pausar audioguía', open: 'Ver ficha', arrived: 'Llegaste a', youAre: 'Estás en', away: 'a', walkMin: 'min a pie', rideMin: 'min en taxi o transporte',
      locating: 'Buscando tu ubicación…', noGps: 'Sin ubicación: avanza con «Ya llegué».', denied: 'No diste permiso de ubicación: avanza con «Ya llegué».',
      auto: 'Audioguía automática al llegar', awake: 'Mantener la pantalla encendida', done: '¡Paseo completado!', summary: '{n} paradas · {km} km caminados · {t}',
      finish: 'Cerrar', confirmClose: '¿Terminar el paseo?', keep: 'Seguir', first: 'Empieza en', noAudio: 'Esta parada no tiene audioguía.', you: 'Tú'},
    en: {stop: 'Stop', of: 'of', close: 'End walk', next: 'Next stop', prev: 'Previous', here: "I'm here", there: 'Directions',
      listen: 'Play audio guide', pause: 'Pause audio guide', open: 'View page', arrived: 'You have arrived at', youAre: 'You are at', away: '', walkMin: 'min on foot', rideMin: 'min by taxi or public transport',
      locating: 'Finding your location…', noGps: "No location: move on with \u201cI'm here\u201d.", denied: "Location not allowed: move on with \u201cI'm here\u201d.",
      auto: 'Play the audio guide on arrival', awake: 'Keep the screen on', done: 'Walk completed!', summary: '{n} stops · {km} km walked · {t}',
      finish: 'Close', confirmClose: 'End the walk?', keep: 'Keep walking', first: 'It starts at', noAudio: 'This stop has no audio guide.', you: 'You'},
    it: {stop: 'Tappa', of: 'di', close: 'Termina passeggiata', next: 'Tappa successiva', prev: 'Precedente', here: 'Sono arrivato', there: 'Indicazioni',
      listen: 'Ascolta audioguida', pause: 'Pausa audioguida', open: 'Vedi scheda', arrived: 'Sei arrivato a', youAre: 'Sei a', away: 'a', walkMin: 'min a piedi', rideMin: 'min in taxi o coi mezzi',
      locating: 'Cerco la tua posizione…', noGps: 'Senza posizione: vai avanti con «Sono arrivato».', denied: 'Posizione non consentita: vai avanti con «Sono arrivato».',
      auto: 'Audioguida automatica all’arrivo', awake: 'Tieni lo schermo acceso', done: 'Passeggiata completata!', summary: '{n} tappe · {km} km percorsi · {t}',
      finish: 'Chiudi', confirmClose: 'Terminare la passeggiata?', keep: 'Continua', first: 'Si comincia da', noAudio: 'Questa tappa non ha audioguida.', you: 'Tu'}
  };
  var AUTO = 'dimmi_walk_autoplay', AWAKE = 'dimmi_walk_awake', ARRIVE = 40;
  function lang() { var l = document.documentElement.lang; return W[l] ? l : 'es'; }
  function li() { return {es: 0, en: 1, it: 2}[lang()] || 0; }
  function el(tag, cls, text, parent) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; if (parent) parent.appendChild(e); return e; }
  function meters(a, b) {
    var r = Math.PI / 180, h = Math.pow(Math.sin((b[0] - a[0]) * r / 2), 2) + Math.cos(a[0] * r) * Math.cos(b[0] * r) * Math.pow(Math.sin((b[1] - a[1]) * r / 2), 2);
    return 6371000 * 2 * Math.asin(Math.sqrt(Math.min(1, h)));
  }
  function dist(m) { return m < 1000 ? Math.round(m / 10) * 10 + ' m' : (m / 1000).toFixed(1).replace('.', lang() === 'en' ? '.' : ',') + ' km'; }
  function flag(key, fallback) { var v = localStorage.getItem(key); return v == null ? fallback : v === '1'; }
  function setFlag(key, on) { try { localStorage.setItem(key, on ? '1' : '0'); } catch (e) {} }
  function audioUrl(stop) {
    var ids = (window.ArchiSpotterContentTables || {}).audioIds || {}, id = stop.place && ids[stop.place[0]];
    return id && window.ArchiSpotterAudioUrl ? window.ArchiSpotterAudioUrl(id, lang()) : '';
  }
  // a short silence, played on the tap that starts the walk, so the phone lets the audio guides start by themselves later
  var SILENCE = 'data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA=';

  var s = null;  // the walk in progress

  function start(opts) {
    if (s) stop();
    var stops = (opts.stops || []).filter(function (x) { return x && Array.isArray(x.at); });
    if (!stops.length) return;
    var w = W[lang()], i = li();
    s = {stops: stops, at: 0, arrived: {}, opts: opts, me: null, track: [], walked: 0, started: Date.now(), watch: null, lock: null};
    s.audio = new Audio(); s.audio.preload = 'none'; s.audio.playbackRate = 1.15;
    s.audio.src = SILENCE; s.audio.play().then(function () { s && s.audio.pause(); }, function () {});
    s.audio.addEventListener('play', paint); s.audio.addEventListener('pause', paint); s.audio.addEventListener('ended', paint);

    var root = s.root = el('div', 'walk', null, document.body);
    root.setAttribute('role', 'dialog'); root.setAttribute('aria-modal', 'true'); root.setAttribute('aria-label', typeof opts.title === 'string' ? opts.title : (opts.title || [])[i] || '');
    var top = el('div', 'walk-top', null, root);
    var x = el('button', 'walk-close', '×', top); x.type = 'button'; x.setAttribute('aria-label', w.close); x.onclick = askClose;
    var head = el('div', 'walk-head', null, top);
    el('strong', null, typeof opts.title === 'string' ? opts.title : (opts.title || [])[i] || '', head);
    s.count = el('small', null, '', head);
    s.bar = el('div', 'walk-progress', null, root); s.barFill = el('span', null, null, s.bar);
    s.mapBox = el('div', 'walk-map', null, root);
    var card = s.card = el('section', 'walk-card', null, root);
    s.photo = el('img', 'walk-photo', null, card); s.photo.alt = '';
    var body = el('div', 'walk-body', null, card);
    s.kicker = el('small', 'walk-kicker', '', body);
    s.name = el('h3', null, '', body);
    s.far = el('p', 'walk-far', '', body);
    s.how = el('p', 'walk-how', '', body);
    s.gps = el('p', 'walk-gps', w.locating, body);
    var row = el('div', 'walk-actions', null, body);
    s.listen = el('button', 'walk-listen', w.listen, row); s.listen.type = 'button'; s.listen.onclick = toggleAudio;
    s.there = el('a', 'walk-there', w.there + ' ↗', row); s.there.target = '_blank'; s.there.rel = 'noopener noreferrer';
    s.page = el('button', 'walk-page', w.open + ' ›', row); s.page.type = 'button';
    s.page.onclick = function () { var st = s.stops[s.at]; if (st.place && window.ArchiSpotterMap && window.ArchiSpotterMap.openMonument) { var keep = s; hide(true); window.ArchiSpotterMap.openMonument(st.place, st.city, st.country); s = keep; watchBack(); } };
    var nav = el('div', 'walk-nav', null, body);
    s.prev = el('button', 'walk-prev', '‹ ' + w.prev, nav); s.prev.type = 'button'; s.prev.onclick = function () { go(s.at - 1); };
    s.main = el('button', 'walk-main', '', nav); s.main.type = 'button'; s.main.onclick = mainAction;
    var opts2 = el('div', 'walk-options', null, body);
    s.autoBox = toggle(opts2, w.auto, AUTO, true);
    s.awakeBox = toggle(opts2, w.awake, AWAKE, true, function (on) { on ? lockScreen() : unlockScreen(); });
    document.body.classList.add('walk-open');
    map();
    locate();
    if (flag(AWAKE, true)) lockScreen();
    document.addEventListener('visibilitychange', onVisible);
    document.addEventListener('keydown', onKey, true);
    go(0);
    x.focus({preventScroll: true});
  }
  function toggle(parent, text, key, fallback, fn) {
    var label = el('label', 'walk-toggle', null, parent), box = el('input', null, null, label); box.type = 'checkbox'; box.checked = flag(key, fallback);
    el('span', null, text, label);
    box.onchange = function () { setFlag(key, box.checked); if (fn) fn(box.checked); };
    return box;
  }
  function onKey(e) { if (s && e.key === 'Escape' && !document.querySelector('.dimmi-dialog')) { e.preventDefault(); askClose(); } }
  function askClose() {
    var w = W[lang()];
    if (!s || s.done || !Object.keys(s.arrived).length) { stop(); return; }
    window.DimmiDialog.confirm(w.confirmClose, {ok: w.close, cancel: w.keep}).then(function (yes) { if (yes) stop(); });
  }

  /* ---- map ---- */
  function map() {
    if (!window.L) { s.mapBox.hidden = true; return; }
    requestAnimationFrame(function () {
      if (!s || !s.mapBox.isConnected) return;
      var m = s.map = L.map(s.mapBox, {zoomControl: false, attributionControl: true});
      L.tileLayer('https://basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}.png?key=cb1_5bma_1_409aadd1560bee01adc6c8f7', {maxZoom: 19, attribution: '&copy; OpenStreetMap &copy; CARTO'}).addTo(m);
      L.polyline(s.stops.map(function (x) { return x.at; }), {color: '#a84e30', weight: 3, dashArray: '6 6', opacity: .7}).addTo(m);
      s.pins = s.stops.map(function (x, n) {
        return L.marker(x.at, {icon: L.divIcon({className: 'walk-pin', html: '<span>' + (n + 1) + '</span>', iconSize: [28, 28], iconAnchor: [14, 14]})}).addTo(m)
          .on('click', function () { go(n); });
      });
      m.fitBounds(s.stops.map(function (x) { return x.at; }), {padding: [30, 30], maxZoom: 17});
      paint();
    });
  }
  function drawMe() {
    if (!s || !s.map || !s.me) return;
    if (!s.meDot) s.meDot = L.circleMarker(s.me, {radius: 8, color: '#fff', weight: 3, fillColor: '#3f6e8c', fillOpacity: 1}).addTo(s.map).bindTooltip(W[lang()].you);
    else s.meDot.setLatLng(s.me);
  }

  /* ---- location ---- */
  function locate() {
    var w = W[lang()];
    if (!navigator.geolocation) { s.gps.textContent = w.noGps; return; }
    s.watch = navigator.geolocation.watchPosition(function (p) {
      if (!s) return;
      var here = [p.coords.latitude, p.coords.longitude], acc = p.coords.accuracy || 50;
      if (acc > 150) return;                         // too vague to say anything
      if (s.me) { var step = meters(s.me, here); if (step > Math.max(8, acc / 2) && step < 500) s.walked += step; }
      s.me = here; s.acc = acc; s.gps.hidden = true;
      drawMe();
      var n = s.stops.findIndex(function (x, k) { return k >= s.at && !s.arrived[k] && meters(here, x.at) <= Math.max(ARRIVE, Math.min(acc, 70)); });
      if (n >= 0) arrive(n);
      paint();
    }, function (e) {
      if (!s) return;
      s.gps.hidden = false; s.gps.textContent = e && e.code === 1 ? w.denied : w.noGps;
    }, {enableHighAccuracy: true, maximumAge: 5000, timeout: 20000});
  }

  /* ---- screen ---- */
  function lockScreen() {
    if (!s || !navigator.wakeLock || document.visibilityState !== 'visible') return;
    navigator.wakeLock.request('screen').then(function (l) { if (s) s.lock = l; else l.release(); }, function () {});
  }
  function unlockScreen() { if (s && s.lock) { s.lock.release().catch(function () {}); s.lock = null; } }
  function onVisible() { if (s && document.visibilityState === 'visible' && s.awakeBox.checked && !s.root.hidden) lockScreen(); }

  /* ---- stops ---- */
  function go(n) {
    if (!s || n < 0 || n >= s.stops.length) return;
    if (n !== s.at && s.audio && !s.audio.paused) s.audio.pause();
    s.at = n;
    s.audioFor = null;
    if (s.map) s.map.panTo(s.stops[n].at, {animate: true});
    paint();
  }
  function arrive(n) {
    var w = W[lang()], st = s.stops[n];
    s.arrived[n] = true;
    s.at = n;
    if (navigator.vibrate) navigator.vibrate([120, 60, 120]);
    window.DimmiDialog.notice(w.arrived + ' ' + st.names[li()]);
    if (s.opts.onArrive) try { s.opts.onArrive(st, n); } catch (e) {}
    if (s.autoBox.checked && audioUrl(st)) playAudio();
    if (s.map) s.map.panTo(st.at);
    if (Object.keys(s.arrived).length === s.stops.length) setTimeout(finish, 1200);
    paint();
  }
  function mainAction() {
    if (!s) return;
    if (s.done) { stop(); return; }
    if (!s.arrived[s.at]) arrive(s.at);
    else if (s.at < s.stops.length - 1) go(s.at + 1);
    else finish();
  }
  function playAudio() {
    var st = s.stops[s.at], url = audioUrl(st);
    if (!url) { window.DimmiDialog.notice(W[lang()].noAudio); return; }
    function play(src) { if (s.audio.getAttribute('src') !== src) s.audio.src = src; s.audio.playbackRate = 1.15; s.audio.play().catch(function () {}); }
    s.audioFor = st;
    var off = window.ArchiSpotterOffline;
    if (off && off.audioSource) off.audioSource(url).then(function (local) { if (s && s.audioFor === st) play(local || url); }, function () { if (s && s.audioFor === st) play(url); });
    else play(url);
  }
  function toggleAudio() { if (!s) return; if (!s.audio.paused && s.audioFor === s.stops[s.at]) s.audio.pause(); else playAudio(); }

  function paint() {
    if (!s) return;
    var w = W[lang()], i = li(), st = s.stops[s.at], done = Object.keys(s.arrived).length;
    s.count.textContent = w.stop + ' ' + (s.at + 1) + ' ' + w.of + ' ' + s.stops.length;
    s.barFill.style.width = (100 * done / s.stops.length) + '%';
    var here = !!s.arrived[s.at];
    s.kicker.textContent = here ? w.youAre : (s.at === 0 && !done ? w.first : w.next);
    s.name.textContent = st.names[i] || st.names[0];
    var list = st.place && window.ArchiSpotterPhotos && window.ArchiSpotterPhotos.getImages(st.place), src = list && list[0];
    s.photo.hidden = !src; if (src && s.photo.dataset.src !== src) { s.photo.dataset.src = src; window.DimmiThumbs ? window.DimmiThumbs.set(s.photo, src) : (s.photo.src = src); }
    var far = s.me && meters(s.me, st.at) * 1.3 > 3000;   // beyond 3 km: a ride (about 20 km/h plus 10 minutes), as in the itinerary
    if (s.me && !here) { var m = meters(s.me, st.at) * 1.3; s.far.textContent = (w.away ? w.away + ' ' : '') + dist(m) + ' · ' + (far ? '≈ ' + Math.max(15, Math.round((m / 1000 / 20 * 60 + 10) / 5) * 5) + ' ' + w.rideMin : Math.max(1, Math.round(m / 75)) + ' ' + w.walkMin); s.far.hidden = false; }
    else s.far.hidden = true;
    var how = st.walk && (st.walk[i] || st.walk[0]);
    s.how.textContent = how || ''; s.how.hidden = !how || here;
    var url = audioUrl(st);
    s.listen.hidden = !url;
    s.listen.textContent = (!s.audio.paused && s.audioFor === st) ? '❚❚ ' + w.pause : '▶︎ ' + w.listen;
    s.there.hidden = here;
    s.there.href = 'https://www.google.com/maps/dir/?api=1' + (far ? '' : '&travelmode=walking') + '&destination=' + st.at.join(',');
    s.page.hidden = !st.place;
    s.prev.disabled = s.at === 0;
    s.main.textContent = here ? (s.at < s.stops.length - 1 ? w.next + ' ›' : w.done) : w.here;
    (s.pins || []).forEach(function (p, n) {
      var e = p.getElement(); if (!e) return;
      e.classList.toggle('is-current', n === s.at); e.classList.toggle('is-done', !!s.arrived[n]);
      p.setZIndexOffset(n === s.at ? 1000 : 0);
    });
  }

  function finish() {
    if (!s || s.done) return;
    var w = W[lang()];
    s.done = true;
    var mins = Math.round((Date.now() - s.started) / 60000), t = mins >= 60 ? Math.floor(mins / 60) + ' h ' + (mins % 60) + ' min' : mins + ' min';
    s.kicker.textContent = '';
    s.name.textContent = w.done;
    s.far.hidden = false;
    s.far.textContent = w.summary.replace('{n}', Object.keys(s.arrived).length).replace('{km}', (s.walked / 1000).toFixed(1).replace('.', lang() === 'en' ? '.' : ',')).replace('{t}', t);
    s.how.hidden = true; s.listen.hidden = true; s.there.hidden = true; s.page.hidden = true; s.prev.hidden = true;
    s.main.textContent = w.finish;
    s.barFill.style.width = '100%';
    if (s.opts.onFinish) try { s.opts.onFinish({stops: Object.keys(s.arrived).length, meters: Math.round(s.walked), minutes: mins}); } catch (e) {}
  }

  /* The walk hides while a monument page is open from it, and comes back with that page's back button. */
  function hide(on) { if (!s) return; s.root.hidden = on; document.body.classList.toggle('walk-open', !on); if (on) unlockScreen(); }
  function watchBack() {
    var back = document.getElementById('monument-back');
    if (!back) return;
    back.addEventListener('click', function again() { back.removeEventListener('click', again); setTimeout(function () { if (s) { hide(false); if (s.awakeBox.checked) lockScreen(); if (s.map) s.map.invalidateSize(); } }, 0); });
  }

  function stop() {
    if (!s) return;
    var old = s; s = null;
    if (old.watch != null && navigator.geolocation) navigator.geolocation.clearWatch(old.watch);
    if (old.lock) old.lock.release().catch(function () {});
    try { old.audio.pause(); old.audio.removeAttribute('src'); old.audio.load(); } catch (e) {}
    if (old.map) try { old.map.remove(); } catch (e) {}
    old.root.remove();
    document.body.classList.remove('walk-open');
    document.removeEventListener('visibilitychange', onVisible);
    document.removeEventListener('keydown', onKey, true);
    var reached = Object.keys(old.arrived).length;
    if (reached) {
      var t = old.opts.title;
      if (window.DimmiJournal) window.DimmiJournal.addWalk({title: typeof t === 'string' ? t : (t || [])[li()] || (t || [])[0] || '', stops: reached, meters: old.walked, minutes: Math.round((Date.now() - old.started) / 60000)});
      document.dispatchEvent(new CustomEvent('archispotter:saved-change'));  // Mi viaje shows the visits
    }
  }
  return {start: start, stop: stop, active: function () { return !!s; }};
})();
