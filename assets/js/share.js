/* Compartir: sends a link to a monument or a city with the phone's share sheet (WhatsApp, Mail, ...), or copies
   it when there is none. The link opens the same app (dev, beta or the official site) on that page:
   ?m=<country>/<city>/<monument> or ?c=<country>/<city>, with the Spanish names of the data. */
window.ArchiSpotterShare = (function () {
  var T = {
    es: {share: 'Compartir', monument: 'Mira {name} en Dimmi', city: 'Descubre {name} con Dimmi', copied: 'Link copiado', failed: 'No se pudo compartir'},
    en: {share: 'Share', monument: 'Take a look at {name} on Dimmi', city: 'Discover {name} with Dimmi', copied: 'Link copied', failed: 'Could not share'},
    it: {share: 'Condividi', monument: 'Guarda {name} su Dimmi', city: 'Scopri {name} con Dimmi', copied: 'Link copiato', failed: 'Impossibile condividere'}
  };
  function lang() { return T[document.documentElement.lang] ? document.documentElement.lang : 'es'; }
  function idx() { return {es: 0, en: 1, it: 2}[lang()] || 0; }
  function country() { return document.getElementById('country-detail').getAttribute('data-selected') || ''; }
  function base() { return location.origin + location.pathname.replace(/index\.html$/, ''); }
  function toast(text) {
    var t = document.createElement('div'); t.className = 'share-toast'; t.setAttribute('role', 'status'); t.textContent = text;
    document.body.appendChild(t); setTimeout(function () { t.remove(); }, 2200);
  }
  function send(title, text, url) {
    if (navigator.share) {
      navigator.share({title: title, text: text, url: url}).catch(function (e) { if (e && e.name !== 'AbortError') toast(T[lang()].failed); });
    } else if (navigator.clipboard) {
      navigator.clipboard.writeText(text + ' ' + url).then(function () { toast(T[lang()].copied); }, function () { toast(T[lang()].failed); });
    } else toast(T[lang()].failed);
  }
  function link(kind, parts) { return base() + '?' + kind + '=' + parts.map(encodeURIComponent).join('/'); }
  function shareMonument() {
    var cur = window.ArchiSpotterMonuments.current && window.ArchiSpotterMonuments.current();
    if (!cur) return;
    var name = cur.place[idx()] || cur.place[0];
    send(name, T[lang()].monument.replace('{name}', name), link('m', [country(), cur.city[0], cur.place[0]]));
  }
  function shareCity() {
    var city = window.ArchiSpotterExplore.currentCity && window.ArchiSpotterExplore.currentCity();
    if (!city) return;
    var name = city[idx()] || city[0];
    send(name, T[lang()].city.replace('{name}', name), link('c', [country(), city[0]]));
  }
  // A shared link: open its page once the app is on screen, then clean the address.
  function openLink() {
    var q = new URLSearchParams(location.search), m = q.get('m'), c = q.get('c');
    if (!m && !c) return;
    var parts = (m || c).split('/').map(function (s) { try { return decodeURIComponent(s); } catch (_) { return s; } });
    var cities = (window.ArchiSpotterData.countryCitySamples || {})[parts[0]] || [];
    var city = cities.find(function (x) { return x[0] === parts[1]; });
    history.replaceState(history.state, '', location.pathname + location.hash);
    if (!city) return;
    if (m) {
      var place = (city[4] || []).find(function (x) { return x[0] === parts[2]; });
      if (place && window.ArchiSpotterMap && window.ArchiSpotterMap.openMonument) window.ArchiSpotterMap.openMonument(place, city, parts[0]);
      else window.ArchiSpotterExplore.openCityPage(parts[0], city);
    } else window.ArchiSpotterExplore.openCityPage(parts[0], city);
  }
  function labels() {
    var t = T[lang()];
    ['monument-share', 'city-share'].forEach(function (id) { var b = document.getElementById(id); if (b) { b.setAttribute('aria-label', t.share); b.title = t.share; } });
  }
  document.addEventListener('DOMContentLoaded', function () {
    document.getElementById('monument-share').addEventListener('click', shareMonument);
    document.getElementById('city-share').addEventListener('click', shareCity);
    labels();
    new MutationObserver(labels).observe(document.documentElement, {attributes: true, attributeFilter: ['lang']});
    if (document.body.classList.contains('is-in-app')) setTimeout(openLink, 0);
    else {
      var watch = new MutationObserver(function () {
        if (!document.body.classList.contains('is-in-app')) return;
        watch.disconnect(); setTimeout(openLink, 50);
      });
      watch.observe(document.body, {attributes: true, attributeFilter: ['class']});
    }
  });
  return {link: link, openLink: openLink};
})();
