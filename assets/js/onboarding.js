/* First opening: three short screens with what makes the app different (Esplendor, audio guides and "Cerca de
   ti", planner and passport) and a fourth that asks what the traveller likes. Their choice (themes of
   content/themes.json) is kept on the phone and puts those monuments first on the home page (home-hooks.js).
   Shown once; Ajustes > "Ver la presentación" shows it again. Not shown to automated browsers (the test scripts),
   unless the address has ?onboarding=1. */
window.DimmiOnboarding = (function () {
  var DONE = 'dimmi_onboarded';   // the interests are kept by storage.js ('dimmi_interests')
  var THEMES = ['romans', 'greeks', 'egyptians', 'wonders', 'medieval', 'renaissance', 'islamic', 'temples', 'palaces', 'castles', 'modern'];
  var WORDS = {
    es: {skip: 'Saltar', next: 'Siguiente', start: 'Empezar a explorar', again: 'Ver la presentación',
      slides: [['Míralos en su esplendor', 'Desliza para ver cómo eran los grandes monumentos hace siglos, y pon la maqueta en tu mesa con realidad aumentada.'],
        ['Su historia, donde estés', 'Audioguías en tu idioma, también sin conexión. Toca «Cerca de ti» y escucha lo que tienes al lado.'],
        ['Planea y colecciona', 'Arma tu itinerario día por día y junta un sello en tu pasaporte por cada monumento que visites.'],
        ['¿Qué te interesa?', 'Elige lo que más te gusta y lo verás primero. Puedes cambiarlo cuando quieras.']]},
    en: {skip: 'Skip', next: 'Next', start: 'Start exploring', again: 'See the introduction',
      slides: [['See them in their glory', 'Slide to see how great monuments looked centuries ago, and put the model on your table in augmented reality.'],
        ['Their story, wherever you are', 'Audio guides in your language, offline too. Tap “Near you” and hear what is next to you.'],
        ['Plan and collect', 'Build your itinerary day by day and get a stamp in your passport for every monument you visit.'],
        ['What do you like?', 'Pick what you like most and you will see it first. You can change it any time.']]},
    it: {skip: 'Salta', next: 'Avanti', start: 'Inizia a esplorare', again: 'Rivedi la presentazione',
      slides: [['Guardali nel loro splendore', 'Scorri per vedere com’erano i grandi monumenti secoli fa, e metti il modello sul tavolo in realtà aumentata.'],
        ['La loro storia, ovunque tu sia', 'Audioguide nella tua lingua, anche offline. Tocca «Vicino a te» e ascolta cosa hai accanto.'],
        ['Pianifica e colleziona', 'Costruisci l’itinerario giorno per giorno e raccogli un timbro sul passaporto per ogni monumento visitato.'],
        ['Cosa ti interessa?', 'Scegli ciò che ti piace di più e lo vedrai per primo. Puoi cambiarlo quando vuoi.']]}
  };
  function lang() { var l = document.documentElement.lang; return l === 'en' || l === 'it' ? l : 'es'; }
  function idx() { return {es: 0, en: 1, it: 2}[lang()]; }
  function el(tag, cls, text, parent) {
    var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text;
    if (parent) parent.appendChild(e); return e;
  }
  function get(key, fallback) { try { var v = JSON.parse(localStorage.getItem(key)); return v == null ? fallback : v; } catch (_) { return fallback; } }
  function set(key, v) { try { localStorage.setItem(key, JSON.stringify(v)); } catch (_) {} }
  function interests() { var v = window.ArchiSpotterStorage.value('interests'); return Array.isArray(v) ? v.filter(function (t) { return typeof t === 'string'; }) : []; }

  /* Pictures of the screens: a reconstruction, a monument, a city. */
  function pictures() {
    var splendor = window.ArchiSpotterSplendorData || {}, out = [];
    var then = splendor['Partenón'] || splendor[Object.keys(splendor)[0]];
    out.push(then ? then.views[0].then : '');
    var photos = window.ArchiSpotterPhotoPairs || {}, colosseum = photos['Coliseo'];
    out.push(colosseum && colosseum[0] ? colosseum[0].url : '');
    var covers = window.ArchiSpotterCityCovers || {}, rome = covers['Florencia'] || covers['Roma'];
    out.push(rome && rome.url ? rome.url : '');
    return out;
  }

  var root = null, step = 0, chosen = [];
  function close() {
    set(DONE, 1); window.ArchiSpotterStorage.setValue('interests', chosen);
    if (root) { root.remove(); root = null; }
    document.body.classList.remove('onboarding-open');
    document.dispatchEvent(new CustomEvent('dimmi:interests'));
  }
  function render() {
    var w = WORDS[lang()], pics = pictures(), slide = w.slides[step], last = step === w.slides.length - 1;
    root.replaceChildren();
    var skip = el('button', 'onboarding-skip', w.skip, root); skip.type = 'button'; skip.onclick = close;
    var card = el('div', 'onboarding-card', null, root);
    if (!last && pics[step]) {
      var img = el('img', 'onboarding-picture', null, card); img.alt = ''; img.decoding = 'async';
      if (window.DimmiThumbs && step) window.DimmiThumbs.set(img, pics[step]); else img.src = pics[step];
      img.onerror = function () { img.remove(); };
    }
    var h = el('h2', null, slide[0], card); h.id = 'onboarding-title';
    el('p', null, slide[1], card);
    if (last) {
      var chips = el('div', 'onboarding-chips', null, card);
      THEMES.forEach(function (id) {
        if (!window.DimmiThemes || !window.DimmiThemes.get(id)) return;
        var b = el('button', null, window.DimmiThemes.name(id, idx()), chips); b.type = 'button';
        b.setAttribute('aria-pressed', String(chosen.indexOf(id) >= 0));
        b.onclick = function () {
          var i = chosen.indexOf(id); if (i >= 0) chosen.splice(i, 1); else chosen.push(id);
          b.setAttribute('aria-pressed', String(i < 0));
        };
      });
    }
    var foot = el('div', 'onboarding-foot', null, root);
    var dots = el('div', 'onboarding-dots', null, foot); dots.setAttribute('aria-hidden', 'true');
    w.slides.forEach(function (_, i) { el('span', i === step ? 'is-on' : '', null, dots); });
    var next = el('button', 'onboarding-next', last ? w.start : w.next, foot); next.type = 'button';
    next.onclick = function () { if (last) close(); else { step++; render(); } };
  }
  function show() {
    if (root) return;
    step = 0; chosen = interests();
    root = document.createElement('div'); root.className = 'onboarding'; root.setAttribute('role', 'dialog');
    root.setAttribute('aria-modal', 'true'); root.setAttribute('aria-labelledby', 'onboarding-title');
    document.body.appendChild(root); document.body.classList.add('onboarding-open');
    render();
    root.tabIndex = -1; root.focus({preventScroll: true});   // the dialog, so screen readers start on it
    // Swipe left / right between screens.
    var x0 = null;
    root.addEventListener('touchstart', function (e) { x0 = e.touches[0].clientX; }, {passive: true});
    root.addEventListener('touchend', function (e) {
      if (x0 == null) return; var dx = e.changedTouches[0].clientX - x0; x0 = null;
      if (Math.abs(dx) < 50 || (e.target.closest && e.target.closest('.onboarding-chips'))) return;
      if (dx < 0 && step < WORDS[lang()].slides.length - 1) { step++; render(); } else if (dx > 0 && step > 0) { step--; render(); }
    });
  }
  function settingsLink() {
    var links = document.querySelector('#view-settings .settings-links'); if (!links) return;
    var b = document.getElementById('onboarding-again');
    if (!b) { b = el('button', 'settings-link', null, links); b.type = 'button'; b.id = 'onboarding-again'; b.onclick = show; }
    b.textContent = WORDS[lang()].again + ' ›';
  }
  function init() {
    settingsLink();
    new MutationObserver(function () { settingsLink(); if (root) render(); }).observe(document.documentElement, {attributes: true, attributeFilter: ['lang']});
    var forced = /[?&]onboarding=1\b/.test(location.search);
    if (get(DONE, 0) || (navigator.webdriver && !forced)) return;
    var home = document.getElementById('home');
    function ready() { return home && home.classList.contains('is-active'); }
    if (ready()) { setTimeout(show, 400); return; }
    var watch = new MutationObserver(function () { if (ready()) { watch.disconnect(); setTimeout(show, 400); } });
    if (home) watch.observe(home, {attributes: true, attributeFilter: ['class']});
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else setTimeout(init, 0);
  return {show: show, interests: interests};
})();
