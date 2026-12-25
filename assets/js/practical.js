/* Antes de ir: a card on the monument page with how long a visit takes, what kind of entry it has, how to get
   there and a tip, from the monument's "practical" in content/. Opening hours and prices are left to the official site. */
window.ArchiSpotterPracticalView = (function () {
  var T = {
    es: {title: 'Antes de ir', visit: 'Visita', entry: 'Entrada', go: 'Cómo llegar', h: 'h', min: 'min',
      note: 'Horarios y precios cambian: confírmalos en el sitio oficial antes de ir.', noteNoSite: 'Horarios y precios cambian: confírmalos antes de ir.',
      kinds: {open: 'Acceso libre', free: 'Gratis', ticket: 'Entrada en el lugar', book: 'Conviene reservar', must: 'Reserva imprescindible'}},
    en: {title: 'Before you go', visit: 'Visit', entry: 'Entry', go: 'Getting there', h: 'h', min: 'min',
      note: 'Opening hours and prices change: check them on the official site before you go.', noteNoSite: 'Opening hours and prices change: check them before you go.',
      kinds: {open: 'Open access', free: 'Free', ticket: 'Ticket at the door', book: 'Booking advised', must: 'Book ahead'}},
    it: {title: 'Prima di andare', visit: 'Visita', entry: 'Ingresso', go: 'Come arrivare', h: 'h', min: 'min',
      note: 'Orari e prezzi cambiano: verificali sul sito ufficiale prima di andare.', noteNoSite: 'Orari e prezzi cambiano: verificali prima di andare.',
      kinds: {open: 'Accesso libero', free: 'Gratuito', ticket: 'Biglietto in loco', book: 'Meglio prenotare', must: 'Prenotazione necessaria'}}
  };
  // The few Spanish words in the "go" lines (the rest are names of stops and lines).
  var WORDS = [
    ['+ 25 min a pie o trencito', '+ 25 min on foot or little train', '+ 25 min a piedi o trenino'],
    ['(20 min a pie, en subida)', '(20 min on foot, uphill)', '(20 min a piedi, in salita)'],
    ['desde Atenas (unas 3 h)', 'from Athens (about 3 h)', 'da Atene (circa 3 h)'],
    ['(al lado de la estación)', '(next to the station)', '(accanto alla stazione)'],
    ['+ funicular de Montmartre', '+ Montmartre funicular', '+ funicolare di Montmartre'],
    ['Funicular desde', 'Funicular from', 'Funicolare da'],
    ['(punta sur)', '(southern tip)', '(punta sud)'],
    ['Tren o bus', 'Train or bus', 'Treno o bus'],
    ['min a pie', 'min on foot', 'min a piedi'],
    ['Tranvía', 'Tram', 'Tram']
  ];
  function lang() { return T[document.documentElement.lang] ? document.documentElement.lang : 'es'; }
  function duration(m, t) {
    function one(x) { return x < 60 ? x + ' ' + t.min : (x % 60 ? (Math.floor(x / 60) + ' ' + t.h + ' ' + (x % 60)) : (x / 60 + ' ' + t.h)); }
    if (m[0] < 60 && m[1] <= 60) return m[0] + '–' + m[1] + ' ' + t.min;
    if (m[0] % 60 === 0 && m[1] % 60 === 0) return m[0] / 60 + '–' + m[1] / 60 + ' ' + t.h;
    return one(m[0]) + ' – ' + one(m[1]);
  }
  function words(text, l) {
    var i = {es: 0, en: 1, it: 2}[l] || 0;
    if (!i) return text;
    WORDS.forEach(function (w) { text = text.split(w[0]).join(w[i]); });
    return text;
  }
  /* Line icons, drawn like the rest of the app's icons (fixed strings, no user text). */
  var SVG = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">';
  var ICONS = {visit: SVG + '<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 2.5M9.5 2.5h5"/></svg>',
    entry: SVG + '<path d="M3 8a2 2 0 0 0 2-2h14a2 2 0 0 0 2 2v2a2 2 0 0 0 0 4v2a2 2 0 0 0-2 2H5a2 2 0 0 0-2-2v-2a2 2 0 0 0 0-4Z"/><path d="M14 6v12" stroke-dasharray="2 2.2"/></svg>',
    go: SVG + '<rect x="5" y="3" width="14" height="14" rx="3"/><path d="M5 11h14M9 21l1.5-4M15 21l-1.5-4"/><circle cx="9" cy="14" r=".6" fill="currentColor"/><circle cx="15" cy="14" r=".6" fill="currentColor"/></svg>'};
  function row(card, icon, label, value) {
    var r = document.createElement('div'); r.className = 'practical-row';
    var ic = document.createElement('span'); ic.className = 'practical-icon'; ic.setAttribute('aria-hidden', 'true'); ic.innerHTML = ICONS[icon];
    var tx = document.createElement('div'); var lb = document.createElement('span'); lb.className = 'practical-label'; lb.textContent = label;
    var vl = document.createElement('span'); vl.className = 'practical-value'; vl.textContent = value;
    tx.appendChild(lb); tx.appendChild(vl); r.appendChild(ic); r.appendChild(tx); card.appendChild(r);
  }
  function update(name) {
    var card = document.getElementById('monument-practical'), data = (window.ArchiSpotterPractical || {})[name];
    if (!card) return;
    card.replaceChildren(); card.hidden = !data;
    if (!data) return;
    var l = lang(), t = T[l], i = {es: 0, en: 1, it: 2}[l] || 0;
    var h = document.createElement('h3'); h.textContent = t.title; card.appendChild(h);
    if (data.visit) row(card, 'visit', t.visit, duration(data.visit, t));
    if (data.entry) { row(card, 'entry', t.entry, t.kinds[data.entry] || ''); card.lastChild.classList.add('practical-entry-' + data.entry); }
    if (data.go) row(card, 'go', t.go, words(data.go, l));
    if (data.tip) { var p = document.createElement('p'); p.className = 'practical-tip'; p.textContent = data.tip[i] || data.tip[0]; card.appendChild(p); }
    var n = document.createElement('p'); n.className = 'practical-note'; var site = document.getElementById('monument-official-site'); n.textContent = site && !site.hidden ? t.note : t.noteNoSite; card.appendChild(n);
  }
  return {update: update, duration: duration};
})();
