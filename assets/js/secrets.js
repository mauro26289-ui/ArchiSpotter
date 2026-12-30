/* Rincones secretos: a few lesser-known places chosen for each city (content/<cc>/<city>.json, "secrets"),
   shown on the city page after its story. Each card says what it is and links to walking directions. */
window.DimmiSecrets = (function () {
  'use strict';
  var W = {
    es: {kicker: 'Fuera del circuito', title: 'Rincones secretos', sub: 'Lugares que pocos visitantes conocen', go: 'Cómo llegar', more: 'Fuente'},
    en: {kicker: 'Off the beaten track', title: 'Secret corners', sub: 'Places few visitors know about', go: 'Directions', more: 'Source'},
    it: {kicker: 'Fuori dai percorsi', title: 'Angoli segreti', sub: 'Luoghi che pochi visitatori conoscono', go: 'Indicazioni', more: 'Fonte'}
  };
  function el(tag, cls, text, parent) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; if (parent) parent.appendChild(e); return e; }
  function render(city) {
    var box = document.getElementById('city-secrets');
    if (!box) return;
    var lang = W[document.documentElement.lang] ? document.documentElement.lang : 'es', w = W[lang];
    var list = (window.ArchiSpotterCitySecrets || {})[city[0]];
    box.replaceChildren();
    box.hidden = !(list && list.length);
    if (box.hidden) return;
    el('div', 'city-secrets-kicker', w.kicker, box);
    el('h2', null, w.title, box);
    el('p', 'city-secrets-sub', w.sub, box);
    var ol = el('ol', 'city-secrets-list', null, box);
    list.forEach(function (s, n) {
      var li = el('li', 'secret-card', null, ol);
      var head = el('div', 'secret-head', null, li);
      el('span', 'secret-num', String(n + 1), head);
      el('h3', null, s.names[lang] || s.names.es, head);
      el('p', null, s.text[lang] || s.text.es, li);
      var row = el('div', 'secret-links', null, li);
      var go = el('a', 'secret-go', w.go + ' ↗', row);
      go.href = 'https://www.google.com/maps/dir/?api=1&travelmode=walking&destination=' + s.coordinates.join(',');
      go.target = '_blank'; go.rel = 'noopener noreferrer';
      if (s.source) { var src = el('a', 'secret-source', w.more, row); src.href = s.source; src.target = '_blank'; src.rel = 'noopener noreferrer'; }
    });
  }
  return {render: render};
})();
