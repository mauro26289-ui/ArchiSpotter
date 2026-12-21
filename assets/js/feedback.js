/* Ajustes > Enviar comentarios: opens an email to Dimmi, ready to write, with a few lines that help to
   understand a problem (which version, which screen, which kind of phone). Nothing is sent by the app:
   the tester sees the email in their own mail app, can delete those lines, and decides whether to send it. */
window.ArchiSpotterFeedback = (function () {
  var T = {
    es: {button: 'Enviar comentarios', subject: 'Comentarios sobre Dimmi', write: 'Escribe aquí tu comentario:',
      data: '— Datos para entender el problema (puedes borrarlos) —', version: 'Versión', screen: 'Pantalla', device: 'Dispositivo',
      language: 'Idioma', installed: 'Instalada', yes: 'sí', no: 'no', home: 'Inicio', monument: 'Monumento', city: 'Ciudad',
      country: 'País', splendor: 'Esplendor', map: 'Mapa', trip: 'Viaje', saved: 'Favoritos', settings: 'Ajustes', hint: '¿Algo no funciona o se te ocurre una mejora? Cuéntanos.'},
    en: {button: 'Send feedback', subject: 'Feedback on Dimmi', write: 'Write your comment here:',
      data: '— Details that help us understand the problem (you can delete them) —', version: 'Version', screen: 'Screen', device: 'Device',
      language: 'Language', installed: 'Installed', yes: 'yes', no: 'no', home: 'Home', monument: 'Monument', city: 'City',
      country: 'Country', splendor: 'Splendour', map: 'Map', trip: 'Trip', saved: 'Favourites', settings: 'Settings', hint: 'Something not working, or an idea to make it better? Tell us.'},
    it: {button: 'Invia un commento', subject: 'Commenti su Dimmi', write: 'Scrivi qui il tuo commento:',
      data: '— Dati che ci aiutano a capire il problema (puoi cancellarli) —', version: 'Versione', screen: 'Schermata', device: 'Dispositivo',
      language: 'Lingua', installed: 'Installata', yes: 'sì', no: 'no', home: 'Home', monument: 'Monumento', city: 'Città',
      country: 'Paese', splendor: 'Splendore', map: 'Mappa', trip: 'Viaggio', saved: 'Preferiti', settings: 'Impostazioni', hint: 'Qualcosa non va o hai un\'idea per migliorarla? Raccontacelo.'}
  };
  var FALLBACK = 'contact.dimmi.dev@gmail.com';
  var last = '';   // the last place visited outside Ajustes, so the email says where the problem was
  function lang() { return T[document.documentElement.lang] ? document.documentElement.lang : 'es'; }
  function shown(id) { var e = document.getElementById(id); return !!e && !e.hidden; }
  function text(id) { var e = document.getElementById(id); return e ? (e.textContent || '').trim() : ''; }
  function place() {
    var t = T[lang()], sel = document.querySelector('[data-tab][aria-selected="true"]'), tab = sel ? sel.getAttribute('data-tab') : '';
    var where;
    if (tab === 'settings') return last || t.settings;
    if (shown('monument-detail')) where = t.monument + ' · ' + text('monument-name');
    else if (shown('city-detail')) where = t.city + ' · ' + text('city-detail-name');
    else if (shown('country-detail')) where = t.country + ' · ' + (document.getElementById('country-detail').getAttribute('data-selected') || '');
    else where = {map: t.map, trip: t.trip, favorites: t.saved}[tab] || t.home;
    if (shown('splendor-view')) where += ' · ' + t.splendor;
    return where;
  }
  function device() {
    var ua = navigator.userAgent, os = '', browser = '', m;
    if ((m = /(iPhone|iPad|iPod).*? OS (\d+)[_.](\d+)/.exec(ua))) os = m[1] + ' · iOS ' + m[2] + '.' + m[3];
    else if ((m = /Android (\d+(?:\.\d+)?)/.exec(ua))) os = 'Android ' + m[1];
    else if (/Macintosh/.test(ua)) os = navigator.maxTouchPoints > 1 ? 'iPad' : 'Mac';
    else if (/Windows/.test(ua)) os = 'Windows';
    else if (/Linux/.test(ua)) os = 'Linux';
    if (/SamsungBrowser/.test(ua)) browser = 'Samsung Internet';
    else if (/CriOS|Chrome\//.test(ua) && !/Edg/.test(ua)) browser = 'Chrome';
    else if (/FxiOS|Firefox\//.test(ua)) browser = 'Firefox';
    else if (/Edg/.test(ua)) browser = 'Edge';
    else if (/Safari\//.test(ua)) browser = 'Safari';
    return [os, browser, window.screen.width + '×' + window.screen.height].filter(Boolean).join(' · ');
  }
  function url() {
    var t = T[lang()], to = (window.ArchiSpotterPrivacy && window.ArchiSpotterPrivacy.contact) || FALLBACK;
    var channel = document.getElementById('dev-city-panel') ? 'Dimmi Dev' : /\/beta\//.test(location.pathname) ? 'Dimmi Beta' : 'Dimmi';
    var date = new Date(document.lastModified), published = isNaN(date) ? '' : ' (' + date.toISOString().slice(0, 10) + ')';
    var installed = (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) || navigator.standalone === true;
    var body = [t.write, '', '', '', t.data,
      t.version + ': ' + channel + published,
      t.screen + ': ' + place(),
      t.device + ': ' + device(),
      t.language + ': ' + lang() + ' · ' + t.installed + ': ' + (installed ? t.yes : t.no)].join('\n');
    return 'mailto:' + to + '?subject=' + encodeURIComponent(t.subject) + '&body=' + encodeURIComponent(body);
  }
  function labels() {
    var t = T[lang()], b = document.getElementById('feedback-link'), hint = document.getElementById('feedback-hint');
    if (b) b.textContent = t.button + ' ›';
    if (hint) hint.textContent = t.hint;
  }
  document.addEventListener('DOMContentLoaded', function () {
    var b = document.getElementById('feedback-link');
    if (b) b.addEventListener('click', function () { window.location.href = url(); });
    // remember where the tester was when they went to Ajustes
    document.addEventListener('click', function (e) {
      var tab = e.target.closest && e.target.closest('[data-tab="settings"]');
      if (tab) { var current = document.querySelector('[data-tab][aria-selected="true"]'); if (!current || current.getAttribute('data-tab') !== 'settings') last = place(); }
    }, true);
    labels();
    new MutationObserver(labels).observe(document.documentElement, {attributes: true, attributeFilter: ['lang']});
  });
  return {url: url, place: place};
})();
