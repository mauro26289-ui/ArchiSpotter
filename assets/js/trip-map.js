/* "Planear mi viaje": the world map where the trip is drawn. One dot per city; tapping a dot opens a card to add it,
   and each city added is joined to the one before by a dotted arc. Drawn from assets/data/world-map.js, so it works
   without internet. The element is built once and kept, so the zoom stays put while the planner redraws around it.
   DimmiTripMap.element(options) returns it, up to date. options: items [{key, name, sub, lat, lon, photo}],
   selected [keys, in trip order], onToggle(key), words {search, world, add, remove, close, empty, zoomIn, zoomOut, regions}. */
window.DimmiTripMap = (function () {
  'use strict';
  var NS = 'http://www.w3.org/2000/svg';
  var root = null, svg, stage, gCountries, gRoutes, gDots, gLabels, card, search, results, chips, hint;
  var opts = null, items = [], byKey = {}, vb = null, target = null, frame = 0, drawn = [], openKey = null;
  var REGIONS = [['europe', -11, 34, 30, 60], ['asia', 30, -8, 145, 46], ['americas', -125, -45, -55, 50], ['africa', -18, -35, 52, 37], ['oceania', 110, -45, 180, -8]];

  function el(tag, attrs, parent) {
    var n = document.createElementNS(NS, tag);
    Object.keys(attrs || {}).forEach(function (k) { n.setAttribute(k, attrs[k]); });
    if (parent) parent.appendChild(n);
    return n;
  }
  function html(tag, cls, parent, text) {
    var n = document.createElement(tag); if (cls) n.className = cls; if (text) n.textContent = text; if (parent) parent.appendChild(n); return n;
  }
  /* Natural Earth projection, as d3-geo draws the outline (scale and offset written by the generator). */
  function project(lat, lon) {
    var M = window.DimmiWorldMap, r = Math.PI / 180, l = lon * r, p = lat * r, p2 = p * p, p4 = p2 * p2;
    var x = l * (0.8707 - 0.131979 * p2 + p4 * (-0.013791 + p4 * (0.003971 * p2 - 0.001529 * p4)));
    var y = p * (1.007226 + p2 * (0.015085 + p4 * (-0.044475 + 0.028874 * p2 - 0.005916 * p4)));
    return [M.t[0] + M.k * x, M.t[1] - M.k * y];
  }
  function size() { var b = stage.getBoundingClientRect(); return {w: b.width || 350, h: b.height || 380}; }
  function unit() { return vb.w / size().w; }   // map units per screen pixel
  function aspect() { var s = size(); return s.h / s.w; }
  function box(points, pad, minW) {
    var x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    points.forEach(function (p) { x0 = Math.min(x0, p[0]); y0 = Math.min(y0, p[1]); x1 = Math.max(x1, p[0]); y1 = Math.max(y1, p[1]); });
    var w = Math.max(minW || 40, (x1 - x0) * (1 + 2 * pad)), h = Math.max(w * aspect(), (y1 - y0) * (1 + 2 * pad));
    w = Math.max(w, h / aspect()); h = w * aspect();
    return {x: (x0 + x1) / 2 - w / 2, y: (y0 + y1) / 2 - h / 2, w: w, h: h};
  }
  function clamp(v) {
    var M = window.DimmiWorldMap, w = Math.min(Math.max(v.w, 18), M.w * 1.25), h = w * aspect();
    var x = Math.min(Math.max(v.x, -w * 0.4), M.w - w * 0.6), y = Math.min(Math.max(v.y, -h * 0.4), M.h - h * 0.6);
    return {x: x, y: y, w: w, h: h};
  }
  function apply() {
    svg.setAttribute('viewBox', [vb.x, vb.y, vb.w, vb.h].map(function (n) { return n.toFixed(2); }).join(' '));
    var u = unit(), zoomed = vb.w < 330;
    items.forEach(function (it) {
      var on = opts.selected.indexOf(it.key) >= 0;
      it.dot.setAttribute('r', (on ? 9 : 5.5) * u);
      it.ring.setAttribute('r', 14 * u);
      it.dot.setAttribute('stroke-width', 2 * u);
      it.num.setAttribute('font-size', 10 * u);
      it.num.setAttribute('y', it.p[1] + 3.6 * u);
    });
    drawn.forEach(function (s) { s.setAttribute('stroke-width', 3 * u); if (!s.classList.contains('is-new')) s.setAttribute('stroke-dasharray', (0.01 * u) + ' ' + (6.5 * u)); });
    labels(u, zoomed);
    root.classList.toggle('is-zoomed', zoomed);
  }
  /* Names next to the dots: the trip's cities always, the others once the map is close enough; none overlap. */
  function labels(u, zoomed) {
    gLabels.replaceChildren();
    var placed = [], fs = 11.5 * u;
    var list = items.slice().sort(function (a, b) { return (opts.selected.indexOf(b.key) >= 0) - (opts.selected.indexOf(a.key) >= 0); });
    list.forEach(function (it) {
      var on = opts.selected.indexOf(it.key) >= 0;
      if (!on && (!zoomed || vb.w > 260)) return;
      var w = it.name.length * fs * 0.56, x = it.p[0] + (on ? 12 : 8) * u, y = it.p[1] - fs * 0.62, r = {x0: x, y0: y, x1: x + w, y1: y + fs * 1.25};
      if (r.x0 < vb.x || r.x1 > vb.x + vb.w || r.y0 < vb.y || r.y1 > vb.y + vb.h) { r = {x0: it.p[0] - (on ? 12 : 8) * u - w, y0: y, x1: it.p[0] - (on ? 12 : 8) * u, y1: y + fs * 1.25}; }
      if (placed.some(function (q) { return r.x0 < q.x1 && r.x1 > q.x0 && r.y0 < q.y1 && r.y1 > q.y0; })) return;
      placed.push(r);
      var t = el('text', {x: r.x0, y: r.y0 + fs * 0.95, 'font-size': fs, 'stroke-width': 3 * u, class: on ? 'is-on' : ''}, gLabels);
      t.textContent = it.name;
    });
  }
  function fly(to, ms) {
    target = clamp(to); var from = vb, start = performance.now(), d = ms == null ? 420 : ms;
    cancelAnimationFrame(frame);
    if (!d || window.matchMedia('(prefers-reduced-motion: reduce)').matches) { vb = target; apply(); return; }
    (function step(now) {
      var k = Math.min(1, (now - start) / d), e = 1 - Math.pow(1 - k, 3);
      vb = {x: from.x + (target.x - from.x) * e, y: from.y + (target.y - from.y) * e, w: from.w + (target.w - from.w) * e, h: from.h + (target.h - from.h) * e};
      apply(); if (k < 1) frame = requestAnimationFrame(step);
    })(start);
  }
  function world() { return box(items.map(function (i) { return i.p; }), 0.06, 300); }
  function zoomAt(px, py, factor) {
    var w = vb.w / factor, h = w * aspect();
    fly({x: px - (px - vb.x) * (w / vb.w), y: py - (py - vb.y) * (h / vb.h), w: w, h: h}, 300);
  }
  function toMap(clientX, clientY) {
    var b = stage.getBoundingClientRect();
    return [vb.x + (clientX - b.left) / b.width * vb.w, vb.y + (clientY - b.top) / b.height * vb.h];
  }

  /* Trip line: a gentle arc from each city to the next. A new leg draws itself, then turns into dots. */
  function arc(a, b) {
    var mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2, dx = b[0] - a[0], dy = b[1] - a[1], bend = 0.18;
    return 'M' + a[0].toFixed(1) + ' ' + a[1].toFixed(1) + 'Q' + (mx - dy * bend).toFixed(1) + ' ' + (my + dx * bend).toFixed(1) + ' ' + b[0].toFixed(1) + ' ' + b[1].toFixed(1);
  }
  function routes(previous) {
    var sel = opts.selected.filter(function (k) { return byKey[k]; }), legs = [];
    for (var i = 1; i < sel.length; i++) legs.push(sel[i - 1] + '>' + sel[i]);
    var old = {}; drawn.forEach(function (s) { old[s.getAttribute('data-leg')] = s; });
    drawn = legs.map(function (leg) {
      if (old[leg]) { var keep = old[leg]; delete old[leg]; return keep; }
      var ab = leg.split('>'), s = el('path', {d: arc(byKey[ab[0]].p, byKey[ab[1]].p), 'data-leg': leg, class: 'trip-leg'}, gRoutes);
      if (previous && previous.indexOf(ab[1]) < 0 && s.getTotalLength) {
        var L = s.getTotalLength(); s.classList.add('is-new'); s.setAttribute('stroke-dasharray', L + ' ' + L); s.style.strokeDashoffset = L;
        requestAnimationFrame(function () { requestAnimationFrame(function () { s.style.strokeDashoffset = '0'; }); });
        setTimeout(function () { s.classList.remove('is-new'); s.style.strokeDashoffset = ''; apply(); }, 900);
      }
      return s;
    });
    Object.keys(old).forEach(function (k) { old[k].remove(); });
  }

  function showCard(key) {
    var it = byKey[key]; openKey = key; card.replaceChildren();
    if (!it) { card.hidden = true; return; }
    var w = opts.words, on = opts.selected.indexOf(key) >= 0;
    var photo = html('span', 'trip-card-photo', card);
    if (it.photo) { var img = html('img', '', photo); window.DimmiThumbs.set(img, it.photo); img.alt = ''; img.onerror = function () { img.remove(); }; }
    var text = html('span', 'trip-card-text', card); html('strong', '', text, it.name); html('small', '', text, it.sub);
    var add = html('button', 'trip-card-add' + (on ? ' is-on' : ''), text, on ? w.remove : w.add); add.type = 'button';
    add.onclick = function () { opts.onToggle(key); };
    var close = html('button', 'trip-card-close', card, '×'); close.type = 'button'; close.setAttribute('aria-label', w.close);
    close.onclick = function () { card.hidden = true; openKey = null; };
    card.hidden = false;
  }
  function choose(it) {
    if (vb.w > 330) fly(box([it.p], 0, 150), 380);
    showCard(it.key);
  }
  /* A tap: on a dot opens its card; on a crowded spot zooms in first; elsewhere zooms in around the finger. */
  function tap(clientX, clientY) {
    var m = toMap(clientX, clientY), u = unit(), near = [];
    items.forEach(function (it) { var d = Math.hypot(it.p[0] - m[0], it.p[1] - m[1]) / u; if (d < 24) near.push({it: it, d: d}); });
    near.sort(function (a, b) { return a.d - b.d; });
    if (!near.length) { if (vb.w > 60) zoomAt(m[0], m[1], 2.2); return; }
    var crowd = items.filter(function (it) { return Math.hypot(it.p[0] - near[0].it.p[0], it.p[1] - near[0].it.p[1]) / u < 20; });
    if (crowd.length > 1 && vb.w > 70) { fly(box(crowd.map(function (c) { return c.p; }), 0.35, 30), 420); card.hidden = true; return; }
    showCard(near[0].it.key);
  }
  function gestures() {
    var pts = new Map(), start = null, moved = false, pinch = null;
    stage.addEventListener('pointerdown', function (e) {
      if (e.target.closest('.trip-map-card,.trip-map-zoom,.trip-map-over')) return;
      try { stage.setPointerCapture(e.pointerId); } catch (x) { /* a pointer the page cannot capture */ } pts.set(e.pointerId, [e.clientX, e.clientY]);
      cancelAnimationFrame(frame);
      if (pts.size === 1) { start = {x: e.clientX, y: e.clientY, vb: vb}; moved = false; pinch = null; }
      if (pts.size === 2) { var p = Array.from(pts.values()); pinch = {d: Math.hypot(p[0][0] - p[1][0], p[0][1] - p[1][1]), vb: vb, mid: toMap((p[0][0] + p[1][0]) / 2, (p[0][1] + p[1][1]) / 2)}; moved = true; }
    });
    stage.addEventListener('pointermove', function (e) {
      if (!pts.has(e.pointerId)) return; pts.set(e.pointerId, [e.clientX, e.clientY]);
      if (pinch && pts.size === 2) {
        var p = Array.from(pts.values()), d = Math.hypot(p[0][0] - p[1][0], p[0][1] - p[1][1]), f = d / pinch.d, w = pinch.vb.w / f, h = w * aspect();
        vb = clamp({x: pinch.mid[0] - (pinch.mid[0] - pinch.vb.x) / f, y: pinch.mid[1] - (pinch.mid[1] - pinch.vb.y) / f, w: w, h: h}); apply(); return;
      }
      if (!start) return;
      var dx = e.clientX - start.x, dy = e.clientY - start.y;
      if (!moved && Math.hypot(dx, dy) < 7) return;
      moved = true; var s = size();
      vb = clamp({x: start.vb.x - dx / s.w * start.vb.w, y: start.vb.y - dy / s.h * start.vb.h, w: start.vb.w, h: start.vb.h}); apply();
    });
    function end(e) {
      if (!pts.has(e.pointerId)) return; pts.delete(e.pointerId);
      if (!pts.size) { if (!moved && start && e.type === 'pointerup') tap(e.clientX, e.clientY); start = null; pinch = null; }
      /* One finger lifted after a pinch: the other goes on dragging from the zoom the pinch left, not from before it. */
      else if (pts.size === 1) { var rest = Array.from(pts.values())[0]; start = {x: rest[0], y: rest[1], vb: vb}; pinch = null; moved = true; }
    }
    stage.addEventListener('pointerup', end); stage.addEventListener('pointercancel', end);
    stage.addEventListener('wheel', function (e) { if (e.target.closest('.trip-map-over,.trip-map-card')) return; e.preventDefault(); var m = toMap(e.clientX, e.clientY); zoomAt(m[0], m[1], e.deltaY < 0 ? 1.6 : 1 / 1.6); }, {passive: false});
  }

  function build() {
    var M = window.DimmiWorldMap;
    root = html('div', 'trip-map');
    stage = html('div', 'trip-map-stage', root);
    var over = html('div', 'trip-map-over', stage);
    var top = html('div', 'trip-map-search', over);
    search = html('input', '', top); search.type = 'search'; search.autocomplete = 'off'; search.setAttribute('enterkeyhint', 'search');
    results = html('div', 'trip-map-results', top); results.hidden = true;
    search.addEventListener('input', function () {
      var q = norm(search.value.trim()); results.replaceChildren(); results.hidden = !q;
      if (!q) return;
      var found = items.filter(function (it) { return norm(it.name + ' ' + it.sub).indexOf(q) >= 0; }).slice(0, 6);
      if (!found.length) { html('p', 'trip-map-none', results, opts.words.empty); return; }
      found.forEach(function (it) {
        var b = html('button', '', results); b.type = 'button'; html('strong', '', b, it.name); html('small', '', b, it.sub);
        b.onclick = function () { search.value = ''; results.hidden = true; search.blur(); choose(it); };
      });
    });
    chips = html('div', 'trip-map-chips', over);
    svg = el('svg', {class: 'trip-map-svg', role: 'group'});
    stage.insertBefore(svg, over);
    el('rect', {x: -2000, y: -2000, width: 5000, height: 4000, class: 'trip-sea'}, svg);
    el('path', {d: M.land, class: 'trip-land'}, svg);
    gCountries = el('g', {class: 'trip-countries'}, svg);
    Object.keys(M.countries).forEach(function (code) { el('path', {d: M.countries[code], 'data-country': code}, gCountries); });
    gRoutes = el('g', {class: 'trip-routes'}, svg);
    gDots = el('g', {class: 'trip-dots'}, svg);
    gLabels = el('g', {class: 'trip-labels'}, svg);
    var zoom = html('div', 'trip-map-zoom', stage);
    [['+', 1.8, 'zoomIn'], ['−', 1 / 1.8, 'zoomOut']].forEach(function (z) {
      var b = html('button', '', zoom, z[0]); b.type = 'button'; b.dataset.zoom = z[2];
      b.onclick = function () { zoomAt(vb.x + vb.w / 2, vb.y + vb.h / 2, z[1]); };
    });
    hint = html('p', 'trip-map-hint', stage);
    card = html('div', 'trip-map-card', stage); card.hidden = true;
    gestures();
    window.addEventListener('resize', function () { if (vb && root.isConnected) { vb = clamp(vb); apply(); } });
  }
  function norm(s) { return String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(); }

  function element(o) {
    if (!window.DimmiWorldMap) return null;
    opts = o; if (!root) build();
    var w = o.words;
    search.placeholder = w.search; search.setAttribute('aria-label', w.search);
    svg.setAttribute('aria-label', w.map);
    hint.textContent = w.hint;
    root.querySelector('[data-zoom="zoomIn"]').setAttribute('aria-label', w.zoomIn);
    root.querySelector('[data-zoom="zoomOut"]').setAttribute('aria-label', w.zoomOut);
    // Dots: rebuilt only when the list of cities changes.
    var sig = o.items.map(function (i) { return i.key; }).join(',');
    if (sig !== root.getAttribute('data-sig')) {
      root.setAttribute('data-sig', sig); gDots.replaceChildren(); byKey = {};
      items = o.items.filter(function (i) { return isFinite(i.lat) && isFinite(i.lon); }).map(function (i) {
        var it = Object.assign({}, i), p = project(i.lat, i.lon); it.p = p;
        var g = el('g', {class: 'trip-dot', tabindex: '0', role: 'button'}, gDots);
        it.ring = el('circle', {cx: p[0], cy: p[1], class: 'trip-dot-ring'}, g);
        it.dot = el('circle', {cx: p[0], cy: p[1], class: 'trip-dot-core'}, g);
        it.num = el('text', {x: p[0], 'text-anchor': 'middle', class: 'trip-dot-num'}, g);
        g.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); choose(it); } });
        it.g = g; byKey[it.key] = it; return it;
      });
      vb = null;
    }
    items.forEach(function (it) {
      var n = o.selected.indexOf(it.key);
      it.g.classList.toggle('is-on', n >= 0); it.num.textContent = n >= 0 ? String(n + 1) : '';
      it.g.setAttribute('aria-label', it.name + ', ' + it.sub + (n >= 0 ? ' · ' + w.inTrip + ' ' + (n + 1) : ''));
      it.g.setAttribute('aria-pressed', String(n >= 0));
    });
    // Region shortcuts: only those with cities.
    chips.replaceChildren();
    var all = html('button', '', chips, w.world); all.type = 'button'; all.onclick = function () { card.hidden = true; fly(world()); };
    REGIONS.forEach(function (r) {
      var inside = items.filter(function (it) { return it.lon >= r[1] && it.lon <= r[3] && it.lat >= r[2] && it.lat <= r[4]; });
      if (!inside.length) return;
      var b = html('button', '', chips, w.regions[r[0]]); b.type = 'button';
      b.onclick = function () { card.hidden = true; fly(box(inside.map(function (it) { return it.p; }), 0.12, 60)); };
    });
    return root;
  }
  /* Called once the element is on the page: sizes the view, draws the trip line and keeps the open card current. */
  function mounted() {
    if (!root || !root.isConnected) return;
    if (!vb) vb = clamp(world()); else vb = clamp(vb);
    routes(opts._previous);
    apply();
    if (openKey && !card.hidden) showCard(openKey);
  }
  return {element: function (o) { var prev = opts ? opts.selected.slice() : null; var r = element(o); if (opts) opts._previous = prev; return r; }, mounted: mounted, project: project};
})();
