/* Bitácora del viaje: a travel journal built from what the phone already knows. The passport stamps (each with
   its date), the guided walks (walk.js records each one here) and a note you can write for each day. Days close
   together (up to 3 days apart) make one trip; each trip shows its days, places, kilometres on foot and
   countries, and can be shared as an image drawn on the phone. Kept on the phone, and with an account also on your other devices
   (localStorage 'dimmi_journal': {notes: {date: text}, walks: [{date, title, stops, meters, minutes}]}). */
window.DimmiJournal = (function () {
  'use strict';
  var KEY = 'dimmi_journal';
  var W = {
    es: {title: 'Mi bitácora', open: 'Abrir bitácora', close: 'Cerrar', empty: 'Tu bitácora se escribe sola: marca «Estuve aquí» en los monumentos que visites o haz un paseo guiado, y aquí aparecerá cada día de tu viaje.',
      trips: ['viaje', 'viajes'], days: ['día', 'días'], places: ['lugar', 'lugares'], countries: ['país', 'países'], km: 'km a pie',
      tripTo: 'Viaje a', and: 'y', note: 'Escribe algo de este día…', noteLabel: 'Nota del día', walk: 'Paseo guiado', stops: ['parada', 'paradas'],
      share: 'Compartir este viaje', saved: 'Imagen guardada', by: 'Tu compañero de viaje', private: 'Tus notas se guardan en este teléfono y, si tienes cuenta, en tus otros dispositivos.'},
    en: {title: 'My travel journal', open: 'Open journal', close: 'Close', empty: 'Your journal writes itself: tap “I was here” on the monuments you visit or take a guided walk, and each day of your trip will show up here.',
      trips: ['trip', 'trips'], days: ['day', 'days'], places: ['place', 'places'], countries: ['country', 'countries'], km: 'km on foot',
      tripTo: 'Trip to', and: 'and', note: 'Write something about this day…', noteLabel: 'Note for the day', walk: 'Guided walk', stops: ['stop', 'stops'],
      share: 'Share this trip', saved: 'Image saved', by: 'Your travel mate', private: 'Your notes are kept on this phone and, if you have an account, on your other devices.'},
    it: {title: 'Il mio diario di viaggio', open: 'Apri il diario', close: 'Chiudi', empty: 'Il tuo diario si scrive da solo: tocca «Ci sono stato» sui monumenti che visiti o fai una passeggiata guidata, e qui apparirà ogni giorno del tuo viaggio.',
      trips: ['viaggio', 'viaggi'], days: ['giorno', 'giorni'], places: ['luogo', 'luoghi'], countries: ['paese', 'paesi'], km: 'km a piedi',
      tripTo: 'Viaggio in', and: 'e', note: 'Scrivi qualcosa di questo giorno…', noteLabel: 'Nota del giorno', walk: 'Passeggiata guidata', stops: ['tappa', 'tappe'],
      share: 'Condividi questo viaggio', saved: 'Immagine salvata', by: 'Il tuo compagno di viaggio', private: 'Le tue note restano su questo telefono e, se hai un account, sugli altri tuoi dispositivi.'}
  };
  function lang() { var l = document.documentElement.lang; return W[l] ? l : 'es'; }
  function li() { return {es: 0, en: 1, it: 2}[lang()]; }
  function plural(n, pair) { return n + ' ' + pair[n === 1 ? 0 : 1]; }
  function el(tag, cls, text, parent) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; if (parent) parent.appendChild(e); return e; }
  // Kept by storage.js (kind 'journal'), so that the account can carry it to your other devices (cloud.js).
  function read() {
    var S = window.ArchiSpotterStorage, v = S && S.value ? S.value('journal') : null;
    if (!v) try { v = JSON.parse(localStorage.getItem(KEY)); } catch (e) {}
    v = v && typeof v === 'object' ? v : {};
    return {notes: v.notes && typeof v.notes === 'object' && !Array.isArray(v.notes) ? v.notes : {}, walks: Array.isArray(v.walks) ? v.walks : []};
  }
  function write(v) {
    var S = window.ArchiSpotterStorage;
    if (S && S.setValue) return S.setValue('journal', v);
    try { localStorage.setItem(KEY, JSON.stringify(v)); return true; } catch (e) { return false; }
  }
  function today() { var d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }

  /* walk.js calls this when a walk ends with at least one stop reached. */
  function addWalk(w) {
    var v = read();
    v.walks.push({date: today(), title: String(w.title || '').slice(0, 120), stops: w.stops | 0, meters: Math.max(0, Math.round(w.meters || 0)), minutes: w.minutes | 0});
    if (v.walks.length > 500) v.walks = v.walks.slice(-500);
    write(v); draw();
  }

  /* Monuments by content id ("it/roma/coliseo"), for the stamps. */
  var byId = null;
  function index() {
    if (byId) return byId;
    byId = {};
    ((window.DimmiContent || {}).cities || []).forEach(function (c) {
      (c.monuments || []).forEach(function (m) { byId[c.id + '/' + m.id] = {city: c, monument: m}; });
    });
    return byId;
  }
  function dayNumber(iso) { return Math.round(Date.parse(iso + 'T12:00:00Z') / 86400000); }
  function trips() {
    var ids = index(), stamps = (window.ArchiSpotterStorage && window.ArchiSpotterStorage.value('passport')) || {}, j = read(), days = {};
    function day(d) { return days[d] || (days[d] = {date: d, places: [], walks: [], note: j.notes[d] || ''}); }
    Object.keys(stamps).forEach(function (id) { var info = ids[id], d = stamps[id]; if (info && /^\d{4}-\d\d-\d\d$/.test(d)) day(d).places.push(info); });
    j.walks.forEach(function (w) { if (/^\d{4}-\d\d-\d\d$/.test(w.date)) day(w.date).walks.push(w); });
    Object.keys(j.notes).forEach(function (d) { if (j.notes[d] && days[d] === undefined && /^\d{4}-\d\d-\d\d$/.test(d)) day(d); });
    var list = Object.keys(days).sort().map(function (d) { return days[d]; }), out = [];
    list.forEach(function (d) {
      var t = out[out.length - 1];
      if (t && dayNumber(d.date) - dayNumber(t.days[t.days.length - 1].date) <= 3) t.days.push(d); else out.push({days: [d]});
    });
    out.forEach(function (t) {
      var countries = {}, cities = {}, meters = 0, places = 0;
      t.days.forEach(function (d) {
        d.places.forEach(function (p) { countries[p.city.country] = 1; cities[p.city.id] = p.city; places++; });
        d.walks.forEach(function (w) { meters += w.meters; });
      });
      t.countries = Object.keys(countries); t.cities = Object.keys(cities).map(function (k) { return cities[k]; });
      t.meters = meters; t.places = places; t.id = t.days[0].date;
    });
    return out.reverse();   // the latest trip first
  }
  function countryName(cc) {
    try { return new Intl.DisplayNames([lang()], {type: 'region'}).of(cc.toUpperCase()); } catch (e) { return cc.toUpperCase(); }
  }
  function tripTitle(t) {
    var w = W[lang()], names = t.countries.length ? t.countries.map(countryName) : t.cities.map(function (c) { return c.names[lang()]; });
    if (!names.length) return w.title;
    return w.tripTo + ' ' + (names.length > 1 ? names.slice(0, -1).join(', ') + ' ' + w.and + ' ' + names[names.length - 1] : names[0]);
  }
  function dateText(iso, opts) { return new Intl.DateTimeFormat(lang(), opts).format(new Date(iso + 'T12:00:00')); }
  function range(t) {
    var a = t.days[0].date, b = t.days[t.days.length - 1].date;
    if (a === b) return dateText(a, {day: 'numeric', month: 'long', year: 'numeric'});
    return dateText(a, {day: 'numeric', month: 'short'}) + ' – ' + dateText(b, {day: 'numeric', month: 'short', year: 'numeric'});
  }
  function km(m) { return (m / 1000).toLocaleString(lang(), {maximumFractionDigits: 1}); }
  function spanDays(t) { return dayNumber(t.days[t.days.length - 1].date) - dayNumber(t.days[0].date) + 1; }

  /* ---- the card in Mi viaje ---- */
  var card = null;
  function draw() {
    if (!card) return;
    var w = W[lang()], list = trips();
    card.replaceChildren();
    var head = el('div', 'journal-card-head', null, card);
    el('h3', null, w.title, head);
    el('p', null, list.length ? plural(list.length, w.trips) + ' · ' + plural(list.reduce(function (n, t) { return n + t.days.length; }, 0), w.days) : w.empty, head);
    if (list.length) {
      var b = el('button', 'journal-open', w.open + ' ›', card); b.type = 'button'; b.onclick = open;
    }
  }

  /* ---- the journal page ---- */
  var page = null;
  function open() {
    if (page) return;
    var w = W[lang()];
    page = el('div', 'journal', null, document.body);
    page.setAttribute('role', 'dialog'); page.setAttribute('aria-modal', 'true'); page.setAttribute('aria-label', w.title);
    var top = el('div', 'journal-top', null, page);
    var x = el('button', 'journal-close', '×', top); x.type = 'button'; x.setAttribute('aria-label', w.close); x.onclick = close;
    el('h2', null, w.title, top);
    var body = el('div', 'journal-body', null, page);
    fill(body);
    document.body.classList.add('journal-open');
    document.addEventListener('keydown', onKey, true);
    x.focus({preventScroll: true});
  }
  function close() {
    if (!page) return;
    page.remove(); page = null;
    document.body.classList.remove('journal-open');
    document.removeEventListener('keydown', onKey, true);
    draw();
  }
  function onKey(e) { if (e.key === 'Escape' && page) { e.preventDefault(); close(); } }
  function fill(body) {
    var w = W[lang()], list = trips();
    if (!list.length) { el('p', 'journal-empty', w.empty, body); return; }
    list.forEach(function (t) {
      var sec = el('section', 'journal-trip', null, body);
      el('small', 'journal-range', range(t), sec);
      el('h3', null, tripTitle(t), sec);
      var stats = el('div', 'journal-stats', null, sec);
      [[spanDays(t), w.days], [t.places, w.places], [t.countries.length, w.countries]].forEach(function (s) {
        if (!s[0]) return; var d = el('div', null, null, stats); el('b', null, String(s[0]), d); el('span', null, s[1][s[0] === 1 ? 0 : 1], d);
      });
      if (t.meters) { var d = el('div', null, null, stats); el('b', null, km(t.meters), d); el('span', null, w.km, d); }
      var share = el('button', 'journal-share', w.share, sec); share.type = 'button'; share.onclick = function () { shareTrip(t, share); };
      var ol = el('ol', 'journal-days', null, sec);
      t.days.forEach(function (d) {
        var item = el('li', 'journal-day', null, ol);
        el('h4', null, dateText(d.date, {weekday: 'long', day: 'numeric', month: 'long'}), item);
        var cities = {}; d.places.forEach(function (p) { cities[p.city.names[lang()]] = 1; });
        if (Object.keys(cities).length) el('p', 'journal-cities', Object.keys(cities).join(' · '), item);
        if (d.places.length) {
          var row = el('div', 'journal-places', null, item);
          d.places.forEach(function (p) {
            var a = el('button', 'journal-place', null, row); a.type = 'button';
            var img = el('img', null, null, a); img.alt = ''; img.loading = 'lazy';
            var row2 = ((window.ArchiSpotterData || {}).countryCitySamples || {})[p.city.country];
            var cityRow = row2 && row2.find(function (c) { return c[0] === p.city.names.es; });
            var place = cityRow && (cityRow[4] || []).find(function (m) { return m[0] === p.monument.names.es; });
            var src = place && window.ArchiSpotterPhotos && (window.ArchiSpotterPhotos.getImages(place) || [])[0];
            if (src) { if (window.DimmiThumbs) window.DimmiThumbs.set(img, src); else img.src = src; } else img.hidden = true;
            el('span', null, p.monument.names[lang()] || p.monument.names.es, a);
            a.onclick = function () {
              if (place && window.ArchiSpotterMap && window.ArchiSpotterMap.openMonument) { close(); window.ArchiSpotterMap.openMonument(place, cityRow, p.city.country); }
            };
          });
        }
        d.walks.forEach(function (wk) {
          el('p', 'journal-walk', '🚶 ' + w.walk + ' «' + wk.title + '» · ' + plural(wk.stops, w.stops) + (wk.meters ? ' · ' + km(wk.meters) + ' km' : ''), item);
        });
        var label = el('label', 'journal-note', null, item);
        el('span', 'visually-hidden', w.noteLabel, label);
        var ta = el('textarea', null, null, label); ta.rows = 2; ta.placeholder = w.note; ta.value = d.note; ta.maxLength = 2000;
        function grow() { ta.style.height = 'auto'; ta.style.height = Math.min(ta.scrollHeight, 320) + 'px'; }
        var timer; ta.oninput = function () { grow(); clearTimeout(timer); timer = setTimeout(save, 400); };
        ta.onblur = save;
        function save() { var v = read(); var text = ta.value.trim(); if (text) v.notes[d.date] = text; else delete v.notes[d.date]; d.note = text; write(v); }
        requestAnimationFrame(grow);
      });
    });
    el('p', 'journal-private', w.private, body);
  }

  /* ---- the shared image (drawn on the phone, 1080 × 1350) ---- */
  function shareTrip(t, button) {
    var w = W[lang()];
    button.disabled = true;
    var fonts = document.fonts ? Promise.all([document.fonts.load('600 80px Fraunces'), document.fonts.load('500 40px Inter'), document.fonts.load('700 40px Inter')]).catch(function () {}) : Promise.resolve();
    fonts.then(function () { return picture(t); }).then(function (blob) {
      button.disabled = false;
      if (!blob) return;
      var name = 'dimmi-' + t.id + '.png', file = new File([blob], name, {type: 'image/png'});
      if (navigator.canShare && navigator.canShare({files: [file]})) {
        navigator.share({files: [file], title: tripTitle(t)}).catch(function () {});
      } else {
        var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); a.remove();
        setTimeout(function () { URL.revokeObjectURL(a.href); }, 4000);
        if (window.DimmiDialog) window.DimmiDialog.notice(w.saved);
      }
    }, function () { button.disabled = false; });
  }
  function picture(t) {
    var w = W[lang()], c = document.createElement('canvas'); c.width = 1080; c.height = 1350;
    var g = c.getContext('2d');
    // Always the light paper look, whatever the theme of the phone.
    var paper = '#f5ebdd', ink = '#543b2b', soft = '#6b5646', red = '#a84e30', olive = '#626c43';
    g.fillStyle = paper; g.fillRect(0, 0, 1080, 1350);
    g.strokeStyle = 'rgba(84,59,43,.25)'; g.lineWidth = 3; g.strokeRect(40, 40, 1000, 1270);
    g.fillStyle = red; g.font = '700 30px Inter, sans-serif'; g.textBaseline = 'alphabetic';
    g.fillText(range(t).toUpperCase(), 90, 150);
    g.fillStyle = ink; g.font = '600 80px Fraunces, Georgia, serif';
    var y = wrap(g, tripTitle(t), 90, 250, 900, 92, 3);
    // the numbers
    var stats = [[spanDays(t), w.days], [t.places, w.places], [t.countries.length, w.countries]];
    if (t.meters) stats.push([km(t.meters), [w.km, w.km]]);
    stats = stats.filter(function (s) { return s[0] && s[0] !== '0'; });
    var x = 90, colW = 900 / Math.max(stats.length, 1); y += 40;
    stats.forEach(function (s, n) {
      g.fillStyle = olive; g.font = '600 76px Fraunces, Georgia, serif'; g.fillText(String(s[0]), x + n * colW, y + 70);
      g.fillStyle = soft; g.font = '500 28px Inter, sans-serif'; g.fillText(s[1][s[0] === 1 ? 0 : 1], x + n * colW, y + 112);
    });
    y += 170;
    g.strokeStyle = 'rgba(84,59,43,.2)'; g.lineWidth = 2; g.beginPath(); g.moveTo(90, y); g.lineTo(990, y); g.stroke();
    y += 60;
    // the days: date, then the places
    var maxY = 1180;
    for (var i = 0; i < t.days.length && y < maxY; i++) {
      var d = t.days[i], names = d.places.map(function (p) { return p.monument.names[lang()] || p.monument.names.es; });
      d.walks.forEach(function (wk) { names.push('🚶 ' + wk.title); });
      if (!names.length && !d.note) continue;
      g.fillStyle = red; g.font = '700 26px Inter, sans-serif'; g.fillText(dateText(d.date, {weekday: 'short', day: 'numeric', month: 'short'}).toUpperCase(), 90, y);
      y += 44;
      g.fillStyle = ink; g.font = '500 34px Inter, sans-serif';
      if (names.length) y = wrap(g, names.join(' · '), 90, y, 900, 46, 2) + 10;
      if (d.note && y < maxY) { g.fillStyle = soft; g.font = 'italic 500 32px Inter, sans-serif'; y = wrap(g, '«' + d.note + '»', 90, y, 900, 44, 2) + 10; }
      y += 30;
    }
    if (i < t.days.length) { g.fillStyle = soft; g.font = '500 30px Inter, sans-serif'; g.fillText('…', 90, Math.min(y, 1220)); }
    g.fillStyle = red; g.font = '600 44px Fraunces, Georgia, serif'; g.fillText('Dimmi', 90, 1270);
    g.fillStyle = soft; g.font = '500 24px Inter, sans-serif'; g.textAlign = 'right'; g.fillText(w.by, 990, 1268);
    return new Promise(function (res) { c.toBlob(res, 'image/png'); });
  }
  function wrap(g, text, x, y, maxW, lh, maxLines) {
    var words = text.split(/\s+/), line = '', lines = 0;
    for (var i = 0; i < words.length; i++) {
      var test = line ? line + ' ' + words[i] : words[i];
      if (g.measureText(test).width > maxW && line) {
        lines++;
        if (lines === maxLines) { while (g.measureText(line + '…').width > maxW && line.length) line = line.slice(0, -1); g.fillText(line + '…', x, y); return y + lh; }
        g.fillText(line, x, y); y += lh; line = words[i];
      } else line = test;
    }
    if (line) { g.fillText(line, x, y); y += lh; }
    return y;
  }

  function init() {
    var trip = document.getElementById('view-trip'), passport = document.getElementById('passport');
    if (!trip) return;
    card = document.createElement('section'); card.className = 'journal-card'; card.id = 'journal-card';
    if (passport && passport.parentNode === trip) passport.insertAdjacentElement('afterend', card);
    else trip.insertBefore(card, document.getElementById('saved-trip'));
    draw();
    document.addEventListener('archispotter:tab', draw);
    document.addEventListener('dimmi:data', function (e) {
      if (e.detail.kind !== 'journal' && e.detail.kind !== 'passport') return;
      draw();
      var typing = page && document.activeElement && document.activeElement.tagName === 'TEXTAREA' && page.contains(document.activeElement);
      if (e.detail.remote && page && !typing) { var body = page.querySelector('.journal-body'); body.replaceChildren(); fill(body); }
    });
    new MutationObserver(function () { draw(); if (page) { close(); open(); } }).observe(document.documentElement, {attributes: true, attributeFilter: ['lang']});
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { setTimeout(init, 0); }); else setTimeout(init, 0);
  return {addWalk: addWalk, open: open, trips: trips};
})();
