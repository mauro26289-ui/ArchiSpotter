/* Imperdibles: the key works of a museum, on its monument page, after "Antes de ir". A row of cards (photo, title,
   artist and date) that scrolls sideways; tapping one opens it large with its short story. The works come with the
   city's details file (content/<country>/<city>.json, monument "highlights"): photos are local, so they also work
   without internet once the city is saved. */
window.DimmiHighlights = (function () {
  var T = {
    es: {title: 'Imperdibles', sub: 'Las obras que no te puedes perder', close: 'Cerrar', of: ' de ', prev: 'Anterior', next: 'Siguiente', photo: 'Foto', pd: 'Imagen de dominio público · Wikimedia Commons'},
    en: {title: 'Must-sees', sub: 'The works you should not miss', close: 'Close', of: ' of ', prev: 'Previous', next: 'Next', photo: 'Photo', pd: 'Public domain image · Wikimedia Commons'},
    it: {title: 'Da non perdere', sub: 'Le opere che non puoi perderti', close: 'Chiudi', of: ' di ', prev: 'Precedente', next: 'Successiva', photo: 'Foto', pd: 'Immagine di pubblico dominio · Wikimedia Commons'}
  };
  function lang() { var l = document.documentElement.lang; return T[l] ? l : 'es'; }
  function el(tag, cls, text, parent) {
    var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text;
    if (parent) parent.appendChild(e); return e;
  }
  function pick(v, l) { return v ? (v[l] || v.es || '') : ''; }

  function update(name) {
    var box = document.getElementById('monument-highlights'), works = (window.ArchiSpotterHighlights || {})[name];
    if (!box) return;
    box.replaceChildren(); box.hidden = !(works && works.length);
    if (box.hidden) return;
    var l = lang(), t = T[l];
    el('h3', null, t.title, box);
    el('p', 'highlights-sub', t.sub, box);
    var row = el('div', 'highlights-row', null, box);
    row.setAttribute('role', 'list');
    works.forEach(function (w, i) {
      var card = el('button', 'highlight-card', null, row); card.type = 'button'; card.setAttribute('role', 'listitem');
      var img = el('img', null, null, card); if (window.DimmiThumbs) window.DimmiThumbs.set(img, w.photo.url); else img.src = w.photo.url; img.alt = ''; img.loading = 'lazy'; img.decoding = 'async';
      el('span', 'highlight-name', pick(w.names, l), card);
      el('span', 'highlight-by', pick(w.by, l), card);
      card.addEventListener('click', function () { open(works, i); });
    });
  }

  var sheet = null;
  function close() {
    if (!sheet) return;
    var s = sheet; sheet = null;
    document.removeEventListener('keydown', key, true);
    s.root.classList.add('is-closing'); document.body.classList.remove('dimmi-dialog-open');
    setTimeout(function () { s.root.remove(); }, 160);
    if (s.before && s.before.focus) s.before.focus({preventScroll: true});
  }
  function key(e) {
    if (!sheet) return;
    if (e.key === 'Escape') { e.preventDefault(); close(); }
    else if (e.key === 'ArrowRight') sheet.go(1);
    else if (e.key === 'ArrowLeft') sheet.go(-1);
  }
  function open(works, index) {
    close();
    var l = lang(), t = T[l];
    var root = el('div', 'highlight-sheet', null, document.body);
    root.setAttribute('role', 'dialog'); root.setAttribute('aria-modal', 'true');
    var card = el('div', 'highlight-sheet-card', null, root); card.tabIndex = -1;
    var x = el('button', 'highlight-sheet-close', '×', card); x.type = 'button'; x.setAttribute('aria-label', t.close);
    var fig = el('figure', 'highlight-sheet-figure', null, card);
    var img = el('img', null, null, fig);
    var credit = el('figcaption', 'highlight-sheet-credit', null, fig);
    var h = el('h3', null, null, card); h.id = 'highlight-sheet-title'; root.setAttribute('aria-labelledby', h.id);
    var by = el('p', 'highlight-sheet-by', null, card);
    var p = el('p', 'highlight-sheet-text', null, card);
    var nav = el('div', 'highlight-sheet-nav', null, card);
    var prev = el('button', null, '‹ ' + t.prev, nav); prev.type = 'button';
    var count = el('span', 'highlight-sheet-count', null, nav);
    var next = el('button', null, t.next + ' ›', nav); next.type = 'button';
    function show(i) {
      index = (i + works.length) % works.length;
      var w = works[index];
      img.src = w.photo.url; img.alt = pick(w.names, l);
      credit.textContent = /^public domain/i.test(w.photo.license) ? t.pd : t.photo + ': ' + w.photo.artist + ' · ' + w.photo.license;
      h.textContent = pick(w.names, l); by.textContent = pick(w.by, l); p.textContent = pick(w.text, l);
      count.textContent = (index + 1) + t.of + works.length;
      card.scrollTop = 0;
    }
    sheet = {root: root, before: document.activeElement, go: function (d) { show(index + d); }};
    prev.onclick = function () { show(index - 1); };
    next.onclick = function () { show(index + 1); };
    x.onclick = close;
    root.addEventListener('click', function (e) { if (e.target === root) close(); });
    // swipe sideways on the photo to move between works
    var sx = null;
    fig.addEventListener('touchstart', function (e) { sx = e.touches[0].clientX; }, {passive: true});
    fig.addEventListener('touchend', function (e) {
      if (sx == null) return; var dx = e.changedTouches[0].clientX - sx; sx = null;
      if (Math.abs(dx) > 50) show(index + (dx < 0 ? 1 : -1));
    });
    document.addEventListener('keydown', key, true);
    document.body.classList.add('dimmi-dialog-open');
    show(index);
    card.focus({preventScroll: true});
  }
  /* From the search: the museum page is opening and its details may still be loading; open the work once they are in. */
  function openWork(name, id) {
    var tries = 0;
    (function wait() {
      var works = (window.ArchiSpotterHighlights || {})[name], i = works ? works.findIndex(function (w) { return w.id === id; }) : -1;
      if (i >= 0) {
        var card = document.querySelectorAll('#monument-highlights .highlight-card')[i];
        if (card) card.scrollIntoView({block: 'nearest', inline: 'center'});
        open(works, i); return;
      }
      if (++tries < 40) setTimeout(wait, 150);
    })();
  }
  return {update: update, open: open, close: close, openWork: openWork};
})();
