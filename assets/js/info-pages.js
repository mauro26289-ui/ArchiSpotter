/* Ajustes > Acerca de, Ajustes > Créditos y licencias, and Ajustes > Privacidad.
   The credits are built when the page opens from the data the app already carries (monument
   galleries, opening photos, city and country covers, dish photos), so new photos appear by themselves. */
window.ArchiSpotterInfo = (function () {
  var APP = 'Dimmi';  // the app's name in the About page: change it here when the app is renamed
  var ABOUT = {
    es: ['Viajando me pasaba seguido: veía un edificio antiguo, una ruina o un monumento y no encontraba información sobre qué era. Y no siempre tenía tiempo o plata para un tour guiado.',
      'Por eso hice {app}, una guía para llevar en el bolsillo que junta cuatro cosas que me gustan: viajar, la historia, la arquitectura y la gastronomía.'],
    en: ['When I travelled, it kept happening: I would see an old building, a ruin or a monument and find nothing about what it was. And I didn’t always have the time or money for a guided tour.',
      'So I made {app}, a pocket guide that brings together four things I love: travel, history, architecture and food.'],
    it: ['Viaggiando mi capitava spesso: vedevo un edificio antico, una rovina o un monumento e non trovavo informazioni su cosa fosse. E non sempre avevo il tempo o i soldi per una visita guidata.',
      'Così ho creato {app}, una guida da tenere in tasca che unisce quattro cose che amo: viaggiare, la storia, l’architettura e la gastronomia.']
  };
  var T = {
    es: {settings: '← Volver a Ajustes', about: 'Acerca de ' + APP, credits: 'Créditos y licencias', privacy: 'Privacidad',
      intro: 'Dimmi usa fotografías, mapas, tipografías y programas de otras personas. Gracias a todas ellas. Toca una sección para ver el detalle.',
      monuments: 'Fotografías de monumentos', artworks: 'Obras de los museos (Imperdibles)', splash: 'Fotos de inicio', cities: 'Portadas de ciudades', countries: 'Portadas de países',
      food: 'Gastronomía', maps: 'Mapas', software: 'Tipografías y programas', texts: 'Textos y audio', own: 'Foto propia de Dimmi',
      original: 'original', unsplash: 'Las demás portadas de ciudades y países son de Unsplash (Licencia de Unsplash).',
      textsBody: ['Textos de Dimmi.', 'Audioguías con la voz del dispositivo; algunas grabaciones se generaron con ElevenLabs.'],
      mapsBody: 'Mapa base de CARTO (Voyager). Datos del mapa y días de cierre de algunos monumentos © colaboradores de OpenStreetMap, con licencia ODbL. Mapa del mundo de Planear mi viaje: Natural Earth, de dominio público.'},
    en: {settings: '← Back to Settings', about: 'About ' + APP, credits: 'Credits and licenses', privacy: 'Privacy',
      intro: 'Dimmi uses photographs, maps, fonts and software by other people. Thanks to all of them. Tap a section to see the details.',
      monuments: 'Monument photographs', artworks: 'Museum works (Must-sees)', splash: 'Opening photos', cities: 'City covers', countries: 'Country covers',
      food: 'Food', maps: 'Maps', software: 'Fonts and software', texts: 'Texts and audio', own: 'Dimmi’s own photo',
      original: 'original', unsplash: 'The other city and country covers are from Unsplash (Unsplash License).',
      textsBody: ['Texts by Dimmi.', 'Audio guides use the device’s voice; some recordings were generated with ElevenLabs.'],
      mapsBody: 'Base map by CARTO (Voyager). Map data and the closing days of some monuments © OpenStreetMap contributors, under the ODbL license. World map in Plan my trip: Natural Earth, in the public domain.'},
    it: {settings: '← Torna alle Impostazioni', about: 'Informazioni su ' + APP, credits: 'Crediti e licenze', privacy: 'Privacy',
      intro: 'Dimmi usa fotografie, mappe, caratteri e programmi di altre persone. Grazie a tutte. Tocca una sezione per vedere i dettagli.',
      monuments: 'Fotografie dei monumenti', artworks: 'Opere dei musei (Da non perdere)', splash: 'Foto iniziali', cities: 'Copertine delle città', countries: 'Copertine dei paesi',
      food: 'Gastronomia', maps: 'Mappe', software: 'Caratteri e programmi', texts: 'Testi e audio', own: 'Foto originale di Dimmi',
      original: 'originale', unsplash: 'Le altre copertine di città e paesi sono di Unsplash (Licenza Unsplash).',
      textsBody: ['Testi di Dimmi.', 'Le audioguide usano la voce del dispositivo; alcune registrazioni sono state generate con ElevenLabs.'],
      mapsBody: 'Mappa di base di CARTO (Voyager). Dati della mappa e giorni di chiusura di alcuni monumenti © contributori di OpenStreetMap, con licenza ODbL. Mappa del mondo di Pianifica il viaggio: Natural Earth, di pubblico dominio.'}
  };
  var SOFTWARE = [
    ['Fraunces', 'The Fraunces Project Authors', 'SIL Open Font License 1.1', 'https://openfontlicense.org'],
    ['Inter', 'The Inter Project Authors', 'SIL Open Font License 1.1', 'https://openfontlicense.org'],
    ['Leaflet 1.9.4', 'Volodymyr Agafonkin', 'BSD 2-Clause', 'https://github.com/Leaflet/Leaflet/blob/main/LICENSE'],
    ['Leaflet.markercluster 1.5.3', 'Dave Leaver', 'MIT', 'https://github.com/Leaflet/Leaflet.markercluster/blob/master/MIT-LICENCE.txt'],
    ['model-viewer 4.4', 'Google LLC', 'Apache License 2.0', 'https://github.com/google/model-viewer/blob/master/LICENSE'],
    ['three.js', 'three.js authors', 'MIT', 'https://github.com/mrdoob/three.js/blob/dev/LICENSE'],
    ['Lit', 'Google LLC', 'BSD 3-Clause', 'https://github.com/lit/lit/blob/main/LICENSE'],
    ['supabase-js 2.121', 'Supabase', 'MIT', 'https://github.com/supabase/supabase-js/blob/master/LICENSE']
  ];
  function lang() { return T[document.documentElement.lang] ? document.documentElement.lang : 'es'; }
  function el(tag, text, cls, parent) { var e = document.createElement(tag); if (text) e.textContent = text; if (cls) e.className = cls; if (parent) parent.append(e); return e; }
  function link(text, href, parent) {
    if (!href) return el('span', text, '', parent);
    var a = el('a', text, '', parent); a.href = href; a.target = '_blank'; a.rel = 'noopener noreferrer'; return a;
  }
  function pexelsAuthor(photo) {  // older Pexels records keep the author only in the file name
    var m = /^pexels-(.+?)(?:-\d+)?-\d+\.\w+$/.exec(photo.file || '');
    return m ? m[1].replace(/-/g, ' ') : '';
  }
  function line(list, label, photo, t) {
    var li = el('li', '', '', list);
    if (label) el('b', label + ' · ', '', li);
    if (photo.own) { li.append(t.own); return; }
    var artist = photo.artist || photo.author || pexelsAuthor(photo) || (/pexels/.test(photo.source || '') ? 'Pexels' : '');
    li.append(artist ? artist + ' · ' : '');
    link(photo.license || '', photo.licenseUrl, li);
    var source = photo.source || photo.original;
    if (source) { li.append(' · '); link(t.original, source, li); }
  }
  function section(host, title, count) {
    var d = el('details', '', 'info-section', host);
    el('summary', title + (count ? ' (' + count + ')' : ''), '', d);
    return d;
  }
  function credits(host) {
    var t = T[lang()], idx = {es: 0, en: 1, it: 2}[lang()];
    el('p', t.intro, 'info-intro', host);
    var pairs = window.ArchiSpotterPhotoPairs || {};
    var names = Object.keys(pairs).filter(function (n) { return (pairs[n] || []).length; }).sort(function (a, b) { return a.localeCompare(b); });
    var total = names.reduce(function (n, k) { return n + pairs[k].length; }, 0);
    var mon = section(host, t.monuments, total);
    names.forEach(function (name) {
      el('h4', name, '', mon);
      var list = el('ul', '', 'info-list', mon);
      pairs[name].forEach(function (photo) { line(list, '', photo, t); });
    });
    var museums = [];
    ((window.DimmiContent || {}).cities || []).forEach(function (c) { (c.monuments || []).forEach(function (m) { if ((m.highlightPhotos || []).length) museums.push(m); }); });
    if (museums.length) {
      var art = section(host, t.artworks, museums.reduce(function (n, m) { return n + m.highlightPhotos.length; }, 0));
      museums.forEach(function (m) {
        el('h4', m.names[lang()] || m.names.es, '', art);
        var list = el('ul', '', 'info-list', art);
        m.highlightPhotos.forEach(function (p) { line(list, p.name[lang()] || p.name.es, p, t); });
      });
    }
    var splash = window.ArchiSpotterSplash || [];
    var sp = section(host, t.splash, splash.length), spList = el('ul', '', 'info-list', sp);
    splash.forEach(function (p) { line(spList, (p.label || [])[idx] || '', p.artist === 'Dimmi' && !p.source ? {own: true} : p, t); });
    var covers = window.ArchiSpotterCityCovers || {}, coverNames = Object.keys(covers).sort();
    var ci = section(host, t.cities, coverNames.length), ciList = el('ul', '', 'info-list', ci);
    coverNames.forEach(function (c) { line(ciList, c, covers[c], t); });
    el('p', t.unsplash, 'info-note', ci);
    var cards = window.ArchiSpotterCountryCardPhotos || {};
    var countryCovers = window.ArchiSpotterCountryCovers || {}, countryNames = (window.ArchiSpotterData || {}).countryNames || {};
    var countryPhotos = Object.keys(cards).map(function (code) { return {country: code, countryNames: countryNames[code], countryPhoto: cards[code]}; });
    var co = section(host, t.countries, countryPhotos.length + Object.keys(countryCovers).length), coList = el('ul', '', 'info-list', co);
    Object.keys(countryCovers).forEach(function (code) { line(coList, (countryNames[code] || [])[idx] || code, countryCovers[code], t); });
    countryPhotos.forEach(function (e) { line(coList, (e.countryNames || [])[idx] || e.country, e.countryPhoto, t); });
    el('p', t.unsplash, 'info-note', co);
    var food = window.ArchiSpotterFoodCatalog || {}, foodKeys = Object.keys(food);
    var foodTotal = foodKeys.reduce(function (n, k) { return n + (food[k].photos || []).filter(Boolean).length; }, 0);
    var fo = section(host, t.food, foodTotal);
    foodKeys.forEach(function (k) {
      var entry = food[k], photos = (entry.photos || []), dishes = [].concat.apply([], entry.groups || []);
      if (!photos.filter(Boolean).length) return;
      el('h4', (entry.names || [])[idx] || entry.city || k.split('|')[1], '', fo);
      var list = el('ul', '', 'info-list', fo);
      photos.forEach(function (p, n) { if (p) line(list, dishes[n] || '', p, t); });
    });
    var ma = section(host, t.maps); el('p', t.mapsBody, 'info-note', ma);
    var so = section(host, t.software), soList = el('ul', '', 'info-list', so);
    SOFTWARE.forEach(function (s) { var li = el('li', '', '', soList); el('b', s[0] + ' · ', '', li); li.append(s[1] + ' · '); link(s[2], s[3], li); });
    var te = section(host, t.texts); t.textsBody.forEach(function (p) { el('p', p, 'info-note', te); });
  }
  function privacy(host, language) {
    var data = window.ArchiSpotterPrivacy || {}, text = data[language || lang()] || data.es;
    if (!text) return;
    el('p', text.updatedLabel + ': ' + data.updated, 'info-intro', host);
    text.sections.forEach(function (s) {
      el('h4', s[0], '', host);
      s.slice(1).forEach(function (p) { el('p', p, 'info-note', host); });
    });
    if (data.contact) { var p = el('p', text.contactLabel + ': ', 'info-note', host); link(data.contact, 'mailto:' + data.contact, p); }
  }
  function about(host) {
    ABOUT[lang()].forEach(function (p) { el('p', p.replace('{app}', APP), 'info-note about-text', host); });
  }
  var page = null;
  function open(kind) {
    var view = document.getElementById('view-settings'), box = document.getElementById('settings-page');
    if (!view || !box) return;
    var t = T[lang()];
    page = kind;
    [].forEach.call(view.children, function (child) { if (child !== box && !child.hidden) { child.hidden = true; child.setAttribute('data-info-hid', ''); } });
    box.hidden = false;
    document.getElementById('settings-page-back').textContent = t.settings;
    document.getElementById('settings-page-title').textContent = kind === 'about' ? t.about : kind === 'credits' ? t.credits : (window.ArchiSpotterPrivacy || {})[lang()] ? window.ArchiSpotterPrivacy[lang()].title : t.privacy;
    var body = document.getElementById('settings-page-body');
    body.replaceChildren();
    if (kind === 'about') about(body); else if (kind === 'credits') credits(body); else privacy(body);
    document.querySelector('.app-content').scrollTop = 0;
  }
  function close() {
    var view = document.getElementById('view-settings'), box = document.getElementById('settings-page');
    if (!view || !box || box.hidden) return;
    page = null;
    box.hidden = true;
    [].forEach.call(view.querySelectorAll('[data-info-hid]'), function (child) { child.hidden = false; child.removeAttribute('data-info-hid'); });
  }
  function labels() {
    var t = T[lang()];
    [].forEach.call(document.querySelectorAll('[data-settings-page]'), function (b) { b.textContent = t[b.getAttribute('data-settings-page')] + ' ›'; });
    if (page) open(page);
  }
  document.addEventListener('DOMContentLoaded', function () {
    [].forEach.call(document.querySelectorAll('[data-settings-page]'), function (b) { b.addEventListener('click', function () { open(b.getAttribute('data-settings-page')); }); });
    var back = document.getElementById('settings-page-back');
    if (back) back.addEventListener('click', close);
    labels();
    new MutationObserver(labels).observe(document.documentElement, {attributes: true, attributeFilter: ['lang']});
    document.addEventListener('archispotter:tab', function (e) { if (e.detail !== 'settings') close(); });
  });
  return {open: open, close: close, isOpen: function () { return page !== null; }, privacy: privacy};
})();
