/* Dimmi's own notices, in place of the phone's system boxes (alert/confirm):
   DimmiDialog.confirm(text, {ok, cancel, danger}) → Promise<boolean>   a card from the bottom with two buttons
   DimmiDialog.notice(text)                                              a short note at the bottom that goes away
   They follow the app's language, colours and dark mode, close with Esc or by tapping outside (= cancel), and keep
   the focus inside while open. */
window.DimmiDialog = (function () {
  var WORDS = {es: {ok: 'Aceptar', cancel: 'Cancelar'}, en: {ok: 'OK', cancel: 'Cancel'}, it: {ok: 'OK', cancel: 'Annulla'}};
  function lang() { var l = document.documentElement.lang; return WORDS[l] ? l : 'es'; }
  function el(tag, cls, text, parent) {
    var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text;
    if (parent) parent.appendChild(e); return e;
  }
  var open = null;
  function confirm(text, options) {
    options = options || {};
    if (open) open(false);
    return new Promise(function (resolve) {
      var before = document.activeElement, w = WORDS[lang()];
      var root = el('div', 'dimmi-dialog', null, document.body);
      root.setAttribute('role', 'alertdialog'); root.setAttribute('aria-modal', 'true');
      var card = el('div', 'dimmi-dialog-card', null, root);
      var p = el('p', 'dimmi-dialog-text', text, card); p.id = 'dimmi-dialog-text'; root.setAttribute('aria-describedby', p.id);
      var row = el('div', 'dimmi-dialog-buttons', null, card);
      var no = el('button', 'dimmi-dialog-cancel', options.cancel || w.cancel, row); no.type = 'button';
      var yes = el('button', 'dimmi-dialog-ok' + (options.danger ? ' is-danger' : ''), options.ok || w.ok, row); yes.type = 'button';
      document.body.classList.add('dimmi-dialog-open');
      function done(value) {
        if (open !== done) return;
        open = null; document.removeEventListener('keydown', key, true);
        root.classList.add('is-closing'); document.body.classList.remove('dimmi-dialog-open');
        setTimeout(function () { root.remove(); }, 160);
        if (before && before.focus) before.focus({preventScroll: true});
        resolve(value);
      }
      function key(e) {
        if (e.key === 'Escape') { e.preventDefault(); done(false); }
        else if (e.key === 'Tab') { e.preventDefault(); (document.activeElement === no ? yes : no).focus(); }
      }
      open = done;
      no.onclick = function () { done(false); };
      yes.onclick = function () { done(true); };
      root.addEventListener('click', function (e) { if (e.target === root) done(false); });
      document.addEventListener('keydown', key, true);
      card.tabIndex = -1; setTimeout(function () { card.focus({preventScroll: true}); }, 30);   // the card, so screen readers read it (no ring on a button)
    });
  }
  var current = null, timer = null;
  function notice(text) {
    if (current) current.remove();
    clearTimeout(timer);
    var t = el('div', 'dimmi-notice', null, document.body); t.setAttribute('role', 'status');
    el('span', 'dimmi-notice-mark', null, t).setAttribute('aria-hidden', 'true');
    el('span', null, text, t);
    current = t;
    timer = setTimeout(function () { t.classList.add('is-closing'); setTimeout(function () { t.remove(); if (current === t) current = null; }, 200); }, 2600);
  }
  return {confirm: confirm, notice: notice};
})();
