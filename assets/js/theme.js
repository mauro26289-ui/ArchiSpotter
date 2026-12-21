/* Ajustes > Apariencia: Automático (follows the phone), Claro or Oscuro. The choice is kept on the device.
   The inline script at the top of index.html applies it before the first paint, so the app never flashes the wrong
   theme; this module draws the buttons, saves the choice, follows the phone while on Automático, and tells the maps
   (event 'archispotter:theme') so they can switch tiles. Colours live in assets/css/theme.css. */
window.ArchiSpotterTheme = (function () {
  var KEY = 'archispotter_theme';
  var T = {
    es: {title: 'Apariencia', auto: 'Automático', light: 'Claro', dark: 'Oscuro'},
    en: {title: 'Appearance', auto: 'Automatic', light: 'Light', dark: 'Dark'},
    it: {title: 'Aspetto', auto: 'Automatico', light: 'Chiaro', dark: 'Scuro'}
  };
  var media = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;
  function choice() { try { var c = localStorage.getItem(KEY); return c === 'light' || c === 'dark' ? c : 'auto'; } catch (_) { return 'auto'; } }
  function resolved() { var c = choice(); return c === 'auto' ? (media && media.matches ? 'dark' : 'light') : c; }
  function current() { return document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light'; }
  function apply() {
    var theme = resolved(), before = current();
    document.documentElement.setAttribute('data-theme', theme);
    document.querySelectorAll('[data-theme-choice]').forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-theme-choice') === choice())); });
    if (theme !== before) document.dispatchEvent(new CustomEvent('archispotter:theme', {detail: theme}));
  }
  function labels() {
    var t = T[document.documentElement.lang] || T.es, title = document.getElementById('theme-title');
    if (title) title.textContent = t.title;
    document.querySelectorAll('[data-theme-choice]').forEach(function (b) { b.textContent = t[b.getAttribute('data-theme-choice')]; });
  }
  function set(value) {
    try { if (value === 'auto') localStorage.removeItem(KEY); else localStorage.setItem(KEY, value); } catch (_) {}
    apply();
  }
  if (media) { var follow = function () { if (choice() === 'auto') apply(); }; if (media.addEventListener) media.addEventListener('change', follow); else if (media.addListener) media.addListener(follow); }
  document.addEventListener('DOMContentLoaded', function () {
    document.querySelectorAll('[data-theme-choice]').forEach(function (b) { b.addEventListener('click', function () { set(b.getAttribute('data-theme-choice')); }); });
    labels(); apply();
    new MutationObserver(labels).observe(document.documentElement, {attributes: true, attributeFilter: ['lang']});
  });
  return {current: current, set: set, choice: choice};
})();
