/* "Esplendor": a monument as it was, compared with today (slider), plus a 3D model that can be put
   on a table in augmented reality (Quick Look on iPhone, Scene Viewer or WebXR on Android).
   The 3D viewer (model-viewer) is loaded only the first time the model is shown. */
window.ArchiSpotterSplendor = (function () {
  var data = window.ArchiSpotterSplendorData || {};
  var WORDS = {
    es: {open: 'Verlo en su esplendor', badge: 'Premium · vista previa', back: '← Volver al monumento', today: 'Hoy',
      compare: 'Desliza para comparar', model: 'Maqueta 3D', hint: 'Gírala con el dedo y acércala con dos dedos.',
      ar: 'Ver en tu espacio', noAr: 'Este dispositivo no abre la realidad aumentada desde la app; igual puedes girar la maqueta.',
      loading: 'Cargando maqueta…', failed: 'No se pudo cargar la maqueta. Prueba de nuevo con conexión.',
      note: 'Recreación aproximada hecha por Dimmi con las medidas del edificio. Colores, estatuas y público son ilustrativos.',
      slider: 'Comparar hoy con ', full: 'Ver en pantalla completa', exitFull: 'Salir de pantalla completa',
      rotate: 'Gira el teléfono para verla más grande', share: 'Compartir antes y después', story: 'ASÍ ERA · ASÍ ES', making: 'Preparando la imagen…',
      shareText: '{name}: hoy y {year}. Míralo en Dimmi', shareFailed: 'No se pudo compartir'},
    en: {open: 'See it in its glory', badge: 'Premium · preview', back: '← Back to the monument', today: 'Today',
      compare: 'Slide to compare', model: '3D model', hint: 'Turn it with your finger, zoom with two fingers.',
      ar: 'View in your space', noAr: 'This device cannot open augmented reality from the app; you can still turn the model.',
      loading: 'Loading model…', failed: 'The model could not be loaded. Try again when online.',
      note: 'Approximate reconstruction made by Dimmi from the measurements of the building. Colours, statues and crowd are illustrative.',
      slider: 'Compare today with ', full: 'View full screen', exitFull: 'Exit full screen',
      rotate: 'Turn your phone sideways to see it bigger', share: 'Share then and now', story: 'THEN AND NOW', making: 'Preparing the image…',
      shareText: '{name}: today and {year}. See it on Dimmi', shareFailed: 'Could not share'},
    it: {open: 'Vederlo nel suo splendore', badge: 'Premium · anteprima', back: '← Torna al monumento', today: 'Oggi',
      compare: 'Scorri per confrontare', model: 'Modello 3D', hint: 'Giralo con il dito e ingrandiscilo con due dita.',
      ar: 'Vedi nel tuo spazio', noAr: 'Questo dispositivo non apre la realtà aumentata dall’app; puoi comunque girare il modello.',
      loading: 'Caricamento del modello…', failed: 'Impossibile caricare il modello. Riprova con la connessione.',
      note: 'Ricostruzione approssimativa realizzata da Dimmi con le misure dell’edificio. Colori, statue e pubblico sono illustrativi.',
      slider: 'Confronta oggi con ', full: 'Vedi a schermo intero', exitFull: 'Esci dallo schermo intero',
      rotate: 'Gira il telefono per vederla più grande', share: 'Condividi prima e dopo', story: 'COM’ERA · COM’È', making: 'Preparazione dell’immagine…',
      shareText: '{name}: oggi e {year}. Guardalo su Dimmi', shareFailed: 'Impossibile condividere'}
  };
  var current = null, viewIndex = 0, viewerReady = null, returnFocus = null;

  function lang() { var l = document.documentElement.lang; return l === 'en' || l === 'it' ? l : 'es'; }
  function w() { return WORDS[lang()]; }
  function el(tag, cls, text, parent) {
    var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text;
    if (parent) parent.appendChild(e); return e;
  }

  /* Monument page: the entry button appears only for monuments that have a reconstruction. */
  function update(name) {
    var button = document.getElementById('monument-splendor'); if (!button) return;
    current = data[name] ? name : null;
    button.hidden = !current;
    if (!current) return;
    button.querySelector('.monument-splendor-title').textContent = w().open;
    button.querySelector('.monument-splendor-year').textContent = data[name].year[lang()];
    button.querySelector('.monument-splendor-badge').textContent = w().badge;
  }

  function setPosition(box, value) {
    box.style.setProperty('--split', value + '%');
  }

  function renderView(root) {
    var entry = data[current], view = entry.views[viewIndex], l = lang();
    var tabs = root.querySelector('.splendor-tabs');
    tabs.querySelectorAll('button').forEach(function (b, i) { b.setAttribute('aria-pressed', String(i === viewIndex)); });
    var box = root.querySelector('.splendor-compare');
    box.querySelector('.splendor-then').src = view.then;
    box.querySelector('.splendor-today img').src = view.today;
    box.querySelector('.splendor-then').alt = entry.year[l] + ' · ' + view.label[l];
    box.querySelector('.splendor-today img').alt = w().today + ' · ' + view.label[l];
    var range = box.querySelector('input'); range.value = 50; setPosition(box, 50);
    root.querySelector('.splendor-text').textContent = view.text[l];
  }

  /* Share the comparison as a picture for stories (1080 x 1920): then above, today below, the name and the year,
     with the phone's share sheet (or downloaded where there is none). Made on the phone from the pictures shown. */
  function loadImage(src) {
    return new Promise(function (ok, fail) { var i = new Image(); i.decoding = 'async'; i.onload = function () { ok(i); }; i.onerror = fail; i.src = src; });
  }
  function cover(ctx, img, x, y, w, h) {
    var r = Math.max(w / img.width, h / img.height), sw = w / r, sh = h / r;
    ctx.drawImage(img, (img.width - sw) / 2, (img.height - sh) / 2, sw, sh, x, y, w, h);
  }
  function tag(ctx, text, x, y) {
    ctx.font = '600 38px Inter, sans-serif';
    var w = ctx.measureText(text).width + 44;
    ctx.fillStyle = 'rgba(30,20,12,.78)'; ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(x, y, w, 64, 32); else ctx.rect(x, y, w, 64);
    ctx.fill(); ctx.fillStyle = '#fff'; ctx.textBaseline = 'middle'; ctx.fillText(text, x + 22, y + 33);
  }
  function shareStory(button) {
    var entry = data[current], view = entry.views[viewIndex], l = lang(), t = w(), name = current, year = entry.year[l];
    var label = button.textContent; button.disabled = true; button.textContent = t.making;
    function done() { button.disabled = false; button.textContent = label; }
    var fonts = document.fonts && document.fonts.load ? Promise.all([document.fonts.load('600 96px Fraunces'), document.fonts.load('600 38px Inter')]).catch(function () {}) : Promise.resolve();
    Promise.all([loadImage(view.then), loadImage(view.today), fonts]).then(function (r) {
      var c = document.createElement('canvas'); c.width = 1080; c.height = 1920;
      var ctx = c.getContext('2d');
      ctx.fillStyle = '#2b1d14'; ctx.fillRect(0, 0, 1080, 1920);
      ctx.fillStyle = '#f5ebdd'; ctx.textBaseline = 'alphabetic'; ctx.textAlign = 'left';
      ctx.font = '600 64px Fraunces, serif'; ctx.fillText('Dimmi', 72, 150);
      ctx.fillStyle = '#d9a27f'; ctx.font = '600 30px Inter, sans-serif';
      ctx.fillText(t.story, 72, 205);
      cover(ctx, r[0], 0, 260, 1080, 700); tag(ctx, year, 40, 290);
      ctx.fillStyle = '#2b1d14'; ctx.fillRect(0, 960, 1080, 8);
      cover(ctx, r[1], 0, 968, 1080, 700); tag(ctx, t.today, 40, 998);
      ctx.fillStyle = '#f5ebdd'; ctx.font = '600 84px Fraunces, serif';
      var size = 84; while (ctx.measureText(name).width > 936 && size > 48) { size -= 4; ctx.font = '600 ' + size + 'px Fraunces, serif'; }
      ctx.fillText(name, 72, 1790);
      ctx.fillStyle = '#d9a27f'; ctx.font = '500 32px Inter, sans-serif'; ctx.fillText(t.note.split('.')[0] + '.', 72, 1850, 936);
      c.toBlob(function (blob) {
        done();
        if (!blob) return;
        var file = new File([blob], 'dimmi-' + name.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') + '.png', {type: 'image/png'});
        var text = t.shareText.replace('{name}', name).replace('{year}', year.charAt(0).toLowerCase() + year.slice(1));
        if (navigator.canShare && navigator.canShare({files: [file]})) {
          navigator.share({files: [file], title: name, text: text}).catch(function () {});
        } else {
          var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = file.name;
          document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(a.href); }, 4000);
        }
      }, 'image/png');
    }, function () { done(); button.textContent = t.shareFailed; setTimeout(function () { button.textContent = label; }, 2500); });
  }

  function build(root) {
    var entry = data[current], l = lang(), t = w();
    root.replaceChildren();
    var head = el('div', 'splendor-head', null, root);
    var back = el('button', 'splendor-back', t.back, head); back.type = 'button'; back.id = 'splendor-close';
    back.addEventListener('click', close);
    el('span', 'splendor-badge', t.badge, head);
    var title = el('h2', 'splendor-title', null, root);
    el('span', 'splendor-kicker', entry.year[l], title);
    el('span', null, current, title);

    var tabs = el('div', 'splendor-tabs', null, root);
    entry.views.forEach(function (v, i) {
      var b = el('button', null, v.label[l], tabs); b.type = 'button';
      b.addEventListener('click', function () { viewIndex = i; renderView(root); });
    });
    var box = el('div', 'splendor-compare', null, root);
    el('img', 'splendor-then', null, box).decoding = 'async';
    var today = el('div', 'splendor-today', null, box); el('img', null, null, today).decoding = 'async';
    el('span', 'splendor-tag splendor-tag-today', t.today, box);
    el('span', 'splendor-tag splendor-tag-then', entry.year[l], box);
    var handle = el('span', 'splendor-handle', null, box); handle.setAttribute('aria-hidden', 'true');
    var range = el('input', null, null, box);
    range.type = 'range'; range.min = 0; range.max = 100; range.step = 1; range.value = 50;
    range.setAttribute('aria-label', t.slider + entry.year[l]);
    range.addEventListener('input', function () { setPosition(box, range.value); });
    // Dragging anywhere on the picture moves the split (the range input stays for keyboards and screen readers).
    var dragging = false;
    function follow(e) {
      var r = box.getBoundingClientRect(), v = Math.round(Math.min(100, Math.max(0, (e.clientX - r.left) / r.width * 100)));
      range.value = v; setPosition(box, v);
    }
    box.addEventListener('pointerdown', function (e) { dragging = true; box.setPointerCapture(e.pointerId); follow(e); });
    box.addEventListener('pointermove', function (e) { if (dragging) follow(e); });
    ['pointerup', 'pointercancel'].forEach(function (type) { box.addEventListener(type, function () { dragging = false; }); });
    // Full screen: the comparison fills the screen (keeping its 3:2 shape); on phones that allow it the
    // browser bars are hidden too and the screen turns sideways.
    var full = el('button', 'splendor-full-open', '⤢', box); full.type = 'button';
    full.setAttribute('aria-label', t.full); full.title = t.full;
    full.addEventListener('pointerdown', function (e) { e.stopPropagation(); });
    full.addEventListener('click', function () { enterFull(root); });
    var exit = el('button', 'splendor-full-close', '✕', root); exit.type = 'button';
    exit.setAttribute('aria-label', t.exitFull); exit.title = t.exitFull;
    exit.addEventListener('click', exitFull);
    el('p', 'splendor-rotate', t.rotate, root);
    el('p', 'splendor-hint', t.compare, root);
    var share = el('button', 'splendor-share', '↗ ' + t.share, root); share.type = 'button';
    share.addEventListener('click', function () { shareStory(share); });
    el('p', 'splendor-text', null, root);

    var model = el('section', 'splendor-model', null, root);
    el('h3', null, t.model, model);
    el('p', 'splendor-scale', entry.model.scale[l] + ' · ' + t.hint, model);
    var stage = el('div', 'splendor-stage', null, model);
    var status = el('p', 'splendor-status', t.loading, stage);
    var arNote = el('p', 'splendor-ar-note', t.noAr, model); arNote.hidden = true;
    el('p', 'splendor-note', t.note, root);
    renderView(root);
    showModel(stage, status, arNote);
  }

  function loadViewer() {
    if (!viewerReady) {
      viewerReady = customElements.get('model-viewer') ? Promise.resolve() :
        import('../vendor/model-viewer/model-viewer.min.js').then(function () { return customElements.whenDefined('model-viewer'); });
      viewerReady.catch(function () { viewerReady = null; });
    }
    return viewerReady;
  }

  function showModel(stage, status, arNote) {
    var entry = data[current], t = w(), name = current;
    loadViewer().then(function () {
      if (current !== name || !stage.isConnected) return;
      var mv = document.createElement('model-viewer');
      mv.setAttribute('src', entry.model.glb);
      mv.setAttribute('ios-src', entry.model.usdz);
      mv.setAttribute('alt', t.model + ' · ' + name);
      mv.setAttribute('ar', '');
      mv.setAttribute('ar-modes', 'webxr scene-viewer quick-look');
      mv.setAttribute('ar-scale', 'auto');
      mv.setAttribute('camera-controls', '');
      mv.setAttribute('touch-action', 'pan-y');
      mv.setAttribute('auto-rotate', '');
      mv.setAttribute('auto-rotate-delay', '1500');
      mv.setAttribute('rotation-per-second', '12deg');
      mv.setAttribute('camera-orbit', entry.model.orbit || '30deg 62deg auto');
      mv.setAttribute('shadow-intensity', '0.9');
      mv.setAttribute('exposure', entry.model.exposure || '1.05');
      mv.setAttribute('interaction-prompt', 'none');
      var ar = el('button', 'splendor-ar', '◎ ' + t.ar, mv); ar.type = 'button'; ar.slot = 'ar-button';
      mv.addEventListener('load', function () {
        status.remove();
        arNote.hidden = !!mv.canActivateAR;
      });
      mv.addEventListener('error', function () { status.textContent = t.failed; });
      stage.appendChild(mv);
    }, function () { status.textContent = t.failed; });
  }

  function isFull() { var root = document.getElementById('splendor-view'); return !!(root && !root.hidden && root.classList.contains('is-full')); }
  function enterFull(root) {
    if (root.classList.contains('is-full')) return;
    root.classList.add('is-full');
    root.querySelector('.splendor-full-close').focus({preventScroll: true});
    if (root.requestFullscreen && !document.fullscreenElement) {
      root.requestFullscreen({navigationUI: 'hide'}).then(function () {
        if (screen.orientation && screen.orientation.lock) screen.orientation.lock('landscape').catch(function () {});
      }).catch(function () {});
    }
    document.dispatchEvent(new CustomEvent('archispotter:tab'));
  }
  function exitFull() {
    var root = document.getElementById('splendor-view'); if (!root || !root.classList.contains('is-full')) return;
    root.classList.remove('is-full');
    if (document.fullscreenElement && document.exitFullscreen) {
      if (screen.orientation && screen.orientation.unlock) { try { screen.orientation.unlock(); } catch (e) {} }
      document.exitFullscreen().catch(function () {});
    }
    var open = root.querySelector('.splendor-full-open'); if (open) open.focus({preventScroll: true});
    document.dispatchEvent(new CustomEvent('archispotter:tab'));
  }

  function open() {
    if (!current) return;
    var root = document.getElementById('splendor-view'); if (!root) return;
    returnFocus = document.activeElement;
    viewIndex = 0;
    build(root);
    root.hidden = false;
    root.scrollTop = 0;
    document.body.classList.add('splendor-open');
    root.querySelector('#splendor-close').focus({preventScroll: true});
    document.dispatchEvent(new CustomEvent('archispotter:tab'));
  }
  function close() {
    var root = document.getElementById('splendor-view'); if (!root || root.hidden) return;
    exitFull();
    root.hidden = true;
    root.replaceChildren();   // stops the 3D view
    document.body.classList.remove('splendor-open');
    if (returnFocus && returnFocus.focus) returnFocus.focus({preventScroll: true});
    document.dispatchEvent(new CustomEvent('archispotter:tab'));
  }
  function isOpen() { var root = document.getElementById('splendor-view'); return !!(root && !root.hidden); }

  function init() {
    var button = document.getElementById('monument-splendor');
    if (button) button.addEventListener('click', open);
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && isOpen()) { if (isFull()) exitFull(); else close(); } });
    // Leaving the browser's full screen by itself (system back, swipe) also leaves ours.
    document.addEventListener('fullscreenchange', function () { if (!document.fullscreenElement && isFull()) exitFull(); });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
  return {update: update, open: open, close: close, isOpen: isOpen, isFull: isFull, exitFull: exitFull};
})();
