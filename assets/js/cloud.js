/* Cuentas y viajes compartidos (Supabase; esquema en supabase/schema.sql).
   Optional: the app keeps working without an account. An account is asked for only to share the trip or to keep
   favorites, passport, interests and travel journal on several devices; signing in is a code sent by email (its length is set in Supabase: 6 to 10 digits).
   - Shared trip: "Mi viaje" (itinerary + saved monuments) is a row of `trips`. Local changes are sent a moment later
     (only over the version they were made on: if someone changed it meanwhile, both are merged); changes of the
     others arrive live and when the app comes back to the screen. Offline changes wait and go when back online.
   - Invitations: a link with ?join=<code> (valid 7 days); opening it asks to sign in and joins the trip.
   - Personal data (favorites, passport, interests, journal): one row of `user_data`, the newest of each kind wins.
   The Supabase library (assets/vendor/supabase) is loaded only when there is a session or an account is asked for.
   Not on the official site yet: the official app gets it when it has its own Supabase project. */
window.DimmiCloud = (function () {
  var URL_ = 'https://aiqojtytbghzdkvyiczj.supabase.co', KEY = 'sb_publishable_8TPYHmoELpoLzw1SHBRpTA_2ytPh7md';
  var enabled = !/^\/ArchiSpotter\//.test(location.pathname) && 'fetch' in window && 'Promise' in window;
  var AUTH = 'dimmi_auth', SHARED = 'dimmi_shared_trip', LINKED = 'dimmi_user_linked';
  var S = window.ArchiSpotterStorage;
  var WORDS = {
    es: {account: 'Cuenta', signedAs: 'Conectado como {email}', noAccount: 'No necesitas una cuenta para usar Dimmi. Con una puedes compartir tu viaje y tener tus favoritos, tu pasaporte y tu bitácora en todos tus dispositivos.',
      signIn: 'Iniciar sesión', signOut: 'Cerrar sesión', del: 'Borrar mi cuenta', download: 'Descargar mis datos',
      delAsk: '¿Borrar tu cuenta? Se borran tu nombre y tus datos guardados en la nube. Los viajes que compartiste quedan para los demás. Lo que tienes en este teléfono no se borra.',
      deleted: 'Cuenta borrada', signedOut: 'Sesión cerrada',
      shareTitle: 'Viaja acompañado', shareText: 'Comparte este viaje: los dos lo verán y podrán cambiarlo, cada uno desde su teléfono.',
      invite: 'Invitar a alguien', inviteMore: 'Invitar a alguien más', shared: 'Viaje compartido', with: 'Con {names}', alone: 'Todavía no se sumó nadie. Mándale la invitación a quien viaja contigo.',
      leave: 'Dejar de compartir', leaveAsk: '¿Dejar de compartir este viaje? Te quedas con una copia en tu teléfono; los demás lo siguen teniendo.',
      synced: 'Al día', saving: 'Guardando…', offline: 'Sin conexión: se guardará cuando vuelva',
      inviteText: 'Súmate a mi viaje en Dimmi: abre el link y entra con tu email.', copied: 'Link copiado', joined: 'Te sumaste al viaje', badInvite: 'La invitación ya no es válida. Pide una nueva.',
      replace: 'Reemplazar', replaceAsk: 'Te invitaron a un viaje compartido. ¿Reemplazar tu viaje actual por ese?', adoptAsk: 'Tu cuenta tiene un viaje compartido. ¿Reemplazar el viaje de este dispositivo por ese?',
      sheetTitle: 'Entra a Dimmi', sheetShare: 'Para compartir el viaje necesitas una cuenta. Es gratis y no usa contraseña.', sheetJoin: 'Te invitaron a un viaje. Entra para sumarte: es gratis y no usa contraseña.', sheetPlain: 'Te mandamos un código por email. No usa contraseña.',
      email: 'Tu email', sendCode: 'Mandarme el código', codeSent: 'Te mandamos un código a {email}. Escríbelo aquí:', code: 'Código', enter: 'Entrar', otherEmail: 'Usar otro email',
      nameTitle: '¿Cómo te llamas?', nameText: 'Así te verán las personas con las que compartas un viaje.', name: 'Tu nombre', save: 'Guardar', cancel: 'Cancelar', someone: 'alguien',
      errEmail: 'Revisa el email.', errCode: 'El código no es correcto o ya venció.', errWait: 'Espera un momento antes de pedir otro código.', errNet: 'No hay conexión. Prueba de nuevo.', err: 'Algo salió mal. Prueba de nuevo.'},
    en: {account: 'Account', signedAs: 'Signed in as {email}', noAccount: 'You don’t need an account to use Dimmi. With one you can share your trip and have your favorites, passport and travel journal on all your devices.',
      signIn: 'Sign in', signOut: 'Sign out', del: 'Delete my account', download: 'Download my data',
      delAsk: 'Delete your account? Your name and your data saved in the cloud are deleted. Trips you shared stay with the others. What is on this phone is not deleted.',
      deleted: 'Account deleted', signedOut: 'Signed out',
      shareTitle: 'Travel together', shareText: 'Share this trip: you will both see it and can change it, each from your own phone.',
      invite: 'Invite someone', inviteMore: 'Invite someone else', shared: 'Shared trip', with: 'With {names}', alone: 'Nobody has joined yet. Send the invitation to whoever travels with you.',
      leave: 'Stop sharing', leaveAsk: 'Stop sharing this trip? You keep a copy on your phone; the others still have it.',
      synced: 'Up to date', saving: 'Saving…', offline: 'Offline: it will be saved when you are back',
      inviteText: 'Join my trip on Dimmi: open the link and sign in with your email.', copied: 'Link copied', joined: 'You joined the trip', badInvite: 'The invitation is no longer valid. Ask for a new one.',
      replace: 'Replace', replaceAsk: 'You were invited to a shared trip. Replace your current trip with it?', adoptAsk: 'Your account has a shared trip. Replace the trip on this device with it?',
      sheetTitle: 'Sign in to Dimmi', sheetShare: 'To share the trip you need an account. It is free and has no password.', sheetJoin: 'You were invited to a trip. Sign in to join: it is free and has no password.', sheetPlain: 'We will email you a code. No password needed.',
      email: 'Your email', sendCode: 'Send me the code', codeSent: 'We sent a code to {email}. Type it here:', code: 'Code', enter: 'Sign in', otherEmail: 'Use another email',
      nameTitle: 'What is your name?', nameText: 'This is how the people you share a trip with will see you.', name: 'Your name', save: 'Save', cancel: 'Cancel', someone: 'someone',
      errEmail: 'Check the email.', errCode: 'The code is wrong or has expired.', errWait: 'Wait a moment before asking for another code.', errNet: 'No connection. Try again.', err: 'Something went wrong. Try again.'},
    it: {account: 'Account', signedAs: 'Accesso come {email}', noAccount: 'Non serve un account per usare Dimmi. Con un account puoi condividere il viaggio e avere preferiti, passaporto e diario di viaggio su tutti i tuoi dispositivi.',
      signIn: 'Accedi', signOut: 'Esci', del: 'Elimina il mio account', download: 'Scarica i miei dati',
      delAsk: 'Eliminare l’account? Vengono cancellati il tuo nome e i dati salvati nel cloud. I viaggi condivisi restano agli altri. Ciò che hai su questo telefono non viene cancellato.',
      deleted: 'Account eliminato', signedOut: 'Disconnesso',
      shareTitle: 'Viaggia in compagnia', shareText: 'Condividi questo viaggio: lo vedrete entrambi e potrete modificarlo, ognuno dal proprio telefono.',
      invite: 'Invita qualcuno', inviteMore: 'Invita un’altra persona', shared: 'Viaggio condiviso', with: 'Con {names}', alone: 'Non si è ancora unito nessuno. Manda l’invito a chi viaggia con te.',
      leave: 'Smetti di condividere', leaveAsk: 'Smettere di condividere questo viaggio? Tieni una copia sul telefono; gli altri continuano ad averlo.',
      synced: 'Aggiornato', saving: 'Salvataggio…', offline: 'Offline: verrà salvato quando torni online',
      inviteText: 'Unisciti al mio viaggio su Dimmi: apri il link e accedi con la tua email.', copied: 'Link copiato', joined: 'Ti sei unito al viaggio', badInvite: 'L’invito non è più valido. Chiedine uno nuovo.',
      replace: 'Sostituisci', replaceAsk: 'Ti hanno invitato a un viaggio condiviso. Sostituire il tuo viaggio attuale con quello?', adoptAsk: 'Il tuo account ha un viaggio condiviso. Sostituire il viaggio di questo dispositivo con quello?',
      sheetTitle: 'Accedi a Dimmi', sheetShare: 'Per condividere il viaggio serve un account. È gratis e senza password.', sheetJoin: 'Ti hanno invitato a un viaggio. Accedi per unirti: è gratis e senza password.', sheetPlain: 'Ti mandiamo un codice via email. Nessuna password.',
      email: 'La tua email', sendCode: 'Mandami il codice', codeSent: 'Abbiamo mandato un codice a {email}. Scrivilo qui:', code: 'Codice', enter: 'Accedi', otherEmail: 'Usa un’altra email',
      nameTitle: 'Come ti chiami?', nameText: 'Così ti vedranno le persone con cui condividi un viaggio.', name: 'Il tuo nome', save: 'Salva', cancel: 'Annulla', someone: 'qualcuno',
      errEmail: 'Controlla l’email.', errCode: 'Il codice non è corretto o è scaduto.', errWait: 'Aspetta un momento prima di chiedere un altro codice.', errNet: 'Nessuna connessione. Riprova.', err: 'Qualcosa è andato storto. Riprova.'}
  };
  function lang() { var l = document.documentElement.lang; return l === 'en' || l === 'it' ? l : 'es'; }
  function w() { return WORDS[lang()]; }
  function el(tag, cls, text, parent) {
    var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text;
    if (parent) parent.appendChild(e); return e;
  }
  function button(text, cls, parent, onclick) { var b = el('button', cls, text, parent); b.type = 'button'; b.onclick = onclick; return b; }
  function toast(text) { window.DimmiDialog.notice(text); }
  function read(key) { try { return JSON.parse(localStorage.getItem(key) || 'null'); } catch (_) { return null; } }
  function keep(key, v) { try { if (v == null) localStorage.removeItem(key); else localStorage.setItem(key, JSON.stringify(v)); } catch (_) {} }
  function base() { return location.origin + location.pathname.replace(/index\.html$/, ''); }

  /* The library and the session */
  var client = null, loading = null, user = null;
  function load() {
    if (client) return Promise.resolve(client);
    if (loading) return loading;
    loading = new Promise(function (ok, fail) {
      var s = document.createElement('script'); s.src = './assets/vendor/supabase/supabase.js?v=2.121.0';
      s.onload = function () {
        client = window.supabase.createClient(URL_, KEY, {auth: {storageKey: AUTH, persistSession: true, autoRefreshToken: true, detectSessionInUrl: false}});
        client.auth.onAuthStateChange(function (_event, session) {
          user = session ? session.user : null;
          setTimeout(function () { if (user) start(); else if (startedFor) stop(); else renderAll(); }, 0);   // not inside the library's lock
        });
        ok(client);
      };
      s.onerror = function () { loading = null; fail(new Error('offline')); };
      document.head.appendChild(s);
    });
    return loading;
  }
  function hasSession() { try { return !!localStorage.getItem(AUTH); } catch (_) { return false; } }
  function session() { return load().then(function (c) { return c.auth.getSession(); }).then(function (r) { user = r.data.session ? r.data.session.user : null; return user; }); }
  function message(error) {
    var t = w(), m = String(error && (error.message || error.code) || '');
    if (/rate|seconds|too many/i.test(m)) return t.errWait;
    if (/fetch|network|offline|Failed/i.test(m)) return t.errNet;
    return t.err;
  }

  /* Sign in: email → code → name. Resolves with the user, or null if closed. */
  function signIn(reason) {
    return session().then(function (u) { return u || sheet(reason); });
  }
  function sheet(reason) {
    return new Promise(function (resolve) {
      var t = w(), email = '';
      var root = el('div', 'cloud-sheet', null, document.body); root.setAttribute('role', 'dialog'); root.setAttribute('aria-modal', 'true');
      var card = el('div', 'cloud-card', null, root);
      document.body.classList.add('cloud-open');
      function close(value) { root.remove(); document.body.classList.remove('cloud-open'); resolve(value); }
      root.addEventListener('click', function (e) { if (e.target === root) close(null); });
      function form(title, text, label, type, value, submitText, onSubmit, extra) {
        card.replaceChildren();
        var h = el('h2', null, title, card); h.id = 'cloud-title'; root.setAttribute('aria-labelledby', 'cloud-title');
        el('p', null, text, card);
        var f = el('form', null, null, card); f.noValidate = true;
        var lab = el('label', null, label, f);
        var input = el('input', null, null, lab); input.type = type; input.value = value || '';
        if (type === 'email') { input.autocomplete = 'email'; input.inputMode = 'email'; }
        if (type === 'text' && label === t.code) { input.autocomplete = 'one-time-code'; input.inputMode = 'numeric'; input.maxLength = 10; input.pattern = '[0-9]*'; }
        var err = el('p', 'cloud-error', null, f); err.setAttribute('role', 'alert');
        var row = el('div', 'cloud-buttons', null, f);
        button(t.cancel, 'cloud-secondary', row, function () { close(null); });
        var go = el('button', 'cloud-primary', submitText, row); go.type = 'submit';
        if (extra) extra(card);
        f.onsubmit = function (e) {
          e.preventDefault(); err.textContent = ''; go.disabled = true;
          onSubmit(input.value.trim(), function (text) { err.textContent = text; go.disabled = false; });
        };
        setTimeout(function () { input.focus(); }, 50);
      }
      function askEmail() {
        form(t.sheetTitle, reason === 'join' ? t.sheetJoin : reason === 'share' ? t.sheetShare : t.sheetPlain, t.email, 'email', email, t.sendCode, function (value, fail) {
          if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value)) { fail(t.errEmail); return; }
          email = value;
          client.auth.signInWithOtp({email: email, options: {shouldCreateUser: true}}).then(function (r) {
            if (r.error) fail(message(r.error)); else askCode();
          }, function (e) { fail(message(e)); });
        });
      }
      function askCode() {
        form(t.sheetTitle, t.codeSent.replace('{email}', email), t.code, 'text', '', t.enter, function (value, fail) {
          client.auth.verifyOtp({email: email, token: value.replace(/\D/g, ''), type: 'email'}).then(function (r) {
            if (r.error || !r.data.session) { fail(/fetch|network/i.test(String(r.error && r.error.message)) ? t.errNet : t.errCode); return; }
            user = r.data.session.user; askName();
          }, function (e) { fail(message(e)); });
        }, function (c) { button(t.otherEmail, 'cloud-link', c, askEmail); });
      }
      function askName() {
        client.from('profiles').select('display_name').eq('id', user.id).maybeSingle().then(function (r) {
          var name = r.data && r.data.display_name;
          if (name) { close(user); return; }
          form(t.nameTitle, t.nameText, t.name, 'text', (email.split('@')[0] || '').slice(0, 40), t.save, function (value, fail) {
            client.from('profiles').upsert({id: user.id, display_name: value.slice(0, 40) || null}).then(function (x) {
              if (x.error) fail(message(x.error)); else close(user);
            }, function (e) { fail(message(e)); });
          });
        }, function () { close(user); });
      }
      askEmail();
    });
  }

  /* Shared trip */
  var channel = null, members = [], state = 'synced', pending = false, timer = null, busy = false;
  function shared() { var v = read(SHARED); return v && v.id && user && v.user === user.id ? v : null; }
  function setShared(v) { keep(SHARED, v); }
  function setState(s) { state = s; var p = document.querySelector('.trip-share-state'); if (p) p.textContent = w()[s] || ''; }
  function strings(a) { return Array.isArray(a) ? a.filter(function (x) { return typeof x === 'string'; }) : []; }
  // Saved monuments: what was removed here since the last sync stays removed, what was added here stays added.
  function merge(baseList, local, remote) {
    baseList = strings(baseList); local = strings(local); remote = strings(remote);
    var out = remote.filter(function (x) { return !(baseList.indexOf(x) >= 0 && local.indexOf(x) < 0); });
    local.forEach(function (x) { if (baseList.indexOf(x) < 0 && out.indexOf(x) < 0) out.push(x); });
    return out;
  }
  function takeRemote(row, sh) {
    S.apply({plan: row.plan, trip: strings(row.monuments)}, true);
    sh.version = row.version; sh.base = strings(row.monuments); setShared(sh);
  }
  function pull() {
    var sh = shared(); if (!sh || !client) return Promise.resolve();
    return client.from('trips').select('plan, monuments, version').eq('id', sh.id).maybeSingle().then(function (r) {
      if (r.error) throw r.error;
      if (!r.data) { setShared(null); stopChannel(); renderTrip(); return; }   // no longer in it
      if (r.data.version > sh.version) { if (pending) return push(); takeRemote(r.data, sh); }
      setState('synced'); loadMembers();   // who is in it may have changed while away
    }).catch(function () { setState('offline'); });
  }
  function schedule() { pending = true; setState('saving'); clearTimeout(timer); timer = setTimeout(push, 900); }
  function push(attempt) {
    var sh = shared(); if (!sh || !client) return Promise.resolve();
    if (busy) { clearTimeout(timer); timer = setTimeout(push, 600); return Promise.resolve(); }
    busy = true; attempt = attempt || 0;
    var snap = S.snapshot();
    return client.from('trips').update({plan: snap.plan, monuments: snap.trip}).eq('id', sh.id).eq('version', sh.version).select('version').then(function (r) {
      if (r.error) throw r.error;
      if (r.data && r.data.length) { sh.version = r.data[0].version; sh.base = snap.trip; setShared(sh); pending = false; setState('synced'); return; }
      // Someone changed it meanwhile: take their version, keep what was done here, and try again.
      return client.from('trips').select('plan, monuments, version').eq('id', sh.id).maybeSingle().then(function (x) {
        if (x.error) throw x.error;
        if (!x.data) { setShared(null); stopChannel(); renderTrip(); return; }
        var monuments = merge(sh.base, snap.trip, x.data.monuments);
        S.apply({trip: monuments, plan: snap.plan}, true);
        sh.version = x.data.version; sh.base = strings(x.data.monuments); setShared(sh);
        if (attempt < 3) { busy = false; return push(attempt + 1); }
      });
    }).catch(function () { setState('offline'); }).then(function () { busy = false; });
  }
  function stopChannel() { if (channel && client) client.removeChannel(channel); channel = null; members = []; }
  function listen() {
    var sh = shared(); if (!sh || !client) return;
    if (channel && channel.topic === 'realtime:trip-' + sh.id) return;
    stopChannel();
    channel = client.channel('trip-' + sh.id)
      .on('postgres_changes', {event: '*', schema: 'public', table: 'trips', filter: 'id=eq.' + sh.id}, function (p) {
        if (p.eventType === 'DELETE') { setShared(null); stopChannel(); renderTrip(); return; }
        if (p.new && p.new.version > (shared() || {}).version) pull();
      })
      .on('postgres_changes', {event: '*', schema: 'public', table: 'trip_members', filter: 'trip_id=eq.' + sh.id}, loadMembers)
      .subscribe();
    loadMembers();
  }
  function loadMembers() {
    var sh = shared(); if (!sh || !client) return;
    client.from('trip_members').select('user_id').eq('trip_id', sh.id).then(function (r) {
      var ids = (r.data || []).map(function (m) { return m.user_id; }).filter(function (id) { return id !== user.id; });
      if (!ids.length) { members = []; renderTrip(); return; }
      return client.from('profiles').select('id, display_name').in('id', ids).then(function (p) {
        var names = {}; (p.data || []).forEach(function (x) { names[x.id] = x.display_name; });
        members = ids.map(function (id) { return names[id] || w().someone; }); renderTrip();
      });
    }).catch(function () {});
  }
  function share() {
    signIn('share').then(function (u) {
      if (!u) return;
      var sh = shared();
      if (sh) return invite();
      var snap = S.snapshot(), id = crypto.randomUUID ? crypto.randomUUID() : null;
      if (!id) { toast(w().err); return; }
      return client.from('trips').insert({id: id, plan: snap.plan, monuments: snap.trip}).then(function (r) {
        if (r.error) throw r.error;
        setShared({id: id, user: u.id, version: 1, base: snap.trip}); listen(); renderTrip();
        return invite();
      });
    }).catch(function (e) { toast(message(e)); });
  }
  function invite() {
    var sh = shared(); if (!sh) return;
    return client.rpc('create_invite', {trip: sh.id}).then(function (r) {
      if (r.error) throw r.error;
      var link = base() + '?join=' + encodeURIComponent(r.data), t = w();
      if (navigator.share) return navigator.share({title: 'Dimmi', text: t.inviteText, url: link}).catch(function () {});
      if (navigator.clipboard) return navigator.clipboard.writeText(t.inviteText + ' ' + link).then(function () { toast(t.copied); });
      window.DimmiDialog.notice(link);
    }).catch(function (e) { toast(message(e)); });
  }
  function join(code) {
    joining = true;
    signIn('join').then(function (u) {
      if (!u) return;
      return client.rpc('accept_invite', {invite: code}).then(function (r) {
        if (r.error) { toast(w().badInvite); return; }
        var id = r.data;
        return client.from('trips').select('plan, monuments, version').eq('id', id).single().then(function (x) {
          if (x.error) throw x.error;
          var sh = shared(), snap = S.snapshot();
          var mine = (snap.plan && snap.plan.cities && snap.plan.cities.length) || snap.trip.length;
          var ask = mine && (!sh || sh.id !== id) ? window.DimmiDialog.confirm(w().replaceAsk, {ok: w().replace}) : Promise.resolve(true);
          return ask.then(function (yes) {
            if (!yes) return;
            var next = {id: id, user: u.id, version: 0, base: []};
            takeRemote(x.data, next); listen(); renderTrip(); toast(w().joined);
            if (window.ArchiSpotterNavigation && window.ArchiSpotterNavigation.showTab) window.ArchiSpotterNavigation.showTab('trip');
          });
        });
      });
    }).catch(function (e) { toast(message(e)); }).then(function () { joining = false; if (!shared()) adopt(); });
  }
  function leave() {
    var sh = shared(); if (!sh) return;
    window.DimmiDialog.confirm(w().leaveAsk, {ok: w().leave, danger: true}).then(function (yes) {
      if (!yes) return;
      return client.rpc('leave_trip', {trip: sh.id}).then(function (r) {
        if (r.error) throw r.error;
        setShared(null); stopChannel(); renderTrip();
      });
    }).catch(function (e) { toast(message(e)); });
  }

  /* Personal data: favorites, passport, interests, journal (the newest of each kind wins; the first time, both are joined). */
  var userTimer = null;
  var KINDS = ['favorites', 'passport', 'interests', 'journal'];
  function personal(snap) { var d = {changed: {}}; KINDS.forEach(function (k) { d[k] = snap[k]; d.changed[k] = (snap.changed || {})[k] || null; }); return d; }
  function syncUser() {
    if (!user || !client) return;
    client.from('user_data').select('data').eq('user_id', user.id).maybeSingle().then(function (r) {
      if (r.error) throw r.error;
      var remote = r.data && r.data.data || {}, snap = S.snapshot(), linked = read(LINKED) === user.id, take = {};
      KINDS.forEach(function (k) {
        var rv = remote[k]; if (rv == null) return;
        if (!linked) {   // first time on this phone with this account: join both
          if (k === 'favorites') take[k] = snap[k].concat(strings(rv).filter(function (x) { return snap[k].indexOf(x) < 0; }));
          else if (k === 'passport') { var p = Object.assign({}, rv); Object.keys(snap[k]).forEach(function (id) { if (!p[id] || snap[k][id] < p[id]) p[id] = snap[k][id]; }); take[k] = p; }
          else if (k === 'journal') take[k] = joinJournal(snap[k], rv);
          else if (!snap[k].length) take[k] = rv;
        } else if ((remote.changed || {})[k] && (remote.changed[k] > ((snap.changed || {})[k] || ''))) take[k] = rv;
      });
      if (Object.keys(take).length) S.apply(take, true);
      keep(LINKED, user.id);
      return pushUser();
    }).catch(function () {});
  }
  /* The journal of this phone and the one of the account, joined: every walk once, and every day's note
     (when both have a different note for the same day, both are kept, this phone's first). */
  function joinJournal(mine, theirs) {
    mine = mine || {}; theirs = theirs || {};
    var notes = Object.assign({}, theirs.notes || {}), walks = [], seen = {};
    Object.keys(mine.notes || {}).forEach(function (d) {
      var a = mine.notes[d], b = notes[d];
      notes[d] = b && b !== a && a.indexOf(b) < 0 ? (a + '\n\n' + b).slice(0, 4000) : a;
    });
    (Array.isArray(mine.walks) ? mine.walks : []).concat(Array.isArray(theirs.walks) ? theirs.walks : []).forEach(function (w) {
      var k = w && [w.date, w.title, w.stops, w.meters].join('|');
      if (w && !seen[k]) { seen[k] = 1; walks.push(w); }
    });
    walks.sort(function (a, b) { return a.date < b.date ? -1 : a.date > b.date ? 1 : 0; });
    return {notes: notes, walks: walks.slice(-500)};
  }
  function pushUser() {
    if (!user || !client) return Promise.resolve();
    return client.from('user_data').upsert({user_id: user.id, data: personal(S.snapshot())}).then(function () {}, function () {});
  }

  var startedFor = null;
  function start() {
    if (!user || startedFor === user.id) { renderAll(); return; }
    startedFor = user.id;
    syncUser();
    if (shared()) { listen(); pull().then(function () { if (pending) push(); }); }
    else adopt();
    renderAll();
  }
  /* Signed in on a phone (or in the installed app) that does not know the shared trip yet: the account is already
     in one (it joined from the link in the browser, or on another device), so bring it here. */
  var joining = false, DECLINED = 'dimmi_trip_declined';
  function adopt() {
    if (!user || !client || joining) return;
    client.from('trip_members').select('trip_id, joined_at').eq('user_id', user.id).order('joined_at', {ascending: false}).limit(1).then(function (r) {
      var m = r.data && r.data[0];
      if (!m || shared() || joining || read(DECLINED) === m.trip_id) return;
      return client.from('trips').select('plan, monuments, version').eq('id', m.trip_id).maybeSingle().then(function (x) {
        if (!x.data || shared() || joining) return;
        var snap = S.snapshot(), mine = (snap.plan && snap.plan.cities && snap.plan.cities.length) || snap.trip.length;
        var same = JSON.stringify(strings(x.data.monuments).slice().sort()) === JSON.stringify(snap.trip.slice().sort());
        var ask = mine && !same ? window.DimmiDialog.confirm(w().adoptAsk, {ok: w().replace}) : Promise.resolve(true);
        return ask.then(function (yes) {
          if (!yes) { keep(DECLINED, m.trip_id); return; }
          if (shared()) return;
          takeRemote(x.data, {id: m.trip_id, user: user.id, version: 0, base: []}); listen(); renderTrip();
        });
      });
    }).catch(function () {});
  }
  function stop() { startedFor = null; stopChannel(); renderAll(); }
  function signOut() {
    if (!client) return;
    stopChannel(); keep(SHARED, null); keep(LINKED, null);
    client.auth.signOut().then(function () { toast(w().signedOut); renderAll(); });
  }
  function deleteAccount() {
    if (!client) return;
    window.DimmiDialog.confirm(w().delAsk, {ok: w().del, danger: true}).then(function (yes) {
      if (!yes) return;
      return client.rpc('delete_my_account').then(deleted);
    }).catch(function (e) { toast(message(e)); });
  }
  function deleted(r) {
    if (r.error) throw r.error;
    stopChannel(); keep(SHARED, null); keep(LINKED, null);
    return client.auth.signOut({scope: 'local'}).then(function () { toast(w().deleted); renderAll(); });
  }
  function download() {
    if (!user || !client) return;
    Promise.all([
      client.from('profiles').select('*').eq('id', user.id),
      client.from('user_data').select('*').eq('user_id', user.id),
      client.from('trips').select('*')
    ]).then(function (r) {
      var data = {account: {id: user.id, email: user.email || null, created_at: user.created_at}, profile: r[0].data, personal: r[1].data, trips: r[2].data};
      var blob = new Blob([JSON.stringify(data, null, 2)], {type: 'application/json'});
      var a = el('a', null, null, document.body); a.href = URL.createObjectURL(blob); a.download = 'dimmi-mis-datos.json';
      a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(a.href); }, 4000);
    }).catch(function (e) { toast(message(e)); });
  }

  /* Screens */
  function renderTrip() {
    var view = document.getElementById('view-trip'); if (!view) return;
    var box = document.getElementById('trip-share');
    var sh = shared(), snap = S.snapshot(), t = w();
    var hasTrip = (snap.plan && Array.isArray(snap.plan.cities) && snap.plan.cities.length) || snap.trip.length;
    if (!sh && !hasTrip) { if (box) box.remove(); return; }
    if (!box) { box = el('section', 'trip-share'); box.id = 'trip-share'; var h = view.querySelector('h2'); view.insertBefore(box, h ? h.nextSibling : view.firstChild); }
    box.replaceChildren();
    if (!sh) {
      el('h3', null, t.shareTitle, box); el('p', null, t.shareText, box);
      button(t.invite, 'trip-share-main', box, share);
      return;
    }
    el('h3', null, t.shared, box);
    el('p', null, members.length ? t.with.replace('{names}', members.join(', ')) : t.alone, box);
    el('p', 'trip-share-state', t[state] || '', box).setAttribute('aria-live', 'polite');
    var row = el('div', 'trip-share-buttons', null, box);
    button(t.inviteMore, 'trip-share-main', row, invite);
    button(t.leave, 'trip-share-leave', row, leave);
  }
  function renderAccount() {
    var settings = document.getElementById('view-settings'); if (!settings) return;
    var box = document.getElementById('cloud-account'), t = w();
    if (!box) {
      box = el('div', 'app-panel cloud-account'); box.id = 'cloud-account';
      var links = settings.querySelector('.settings-links'); settings.insertBefore(box, links);
    }
    box.replaceChildren();
    el('h3', null, t.account, box);
    if (user) {
      el('p', null, t.signedAs.replace('{email}', user.email || '—'), box);
      var row = el('div', 'cloud-account-buttons', null, box);
      button(t.download, 'cloud-secondary', row, download);
      button(t.signOut, 'cloud-secondary', row, signOut);
      button(t.del, 'cloud-danger', row, deleteAccount);
    } else {
      el('p', null, t.noAccount, box);
      button(t.signIn, 'cloud-primary', box, function () { signIn('plain').catch(function (e) { toast(message(e)); }); });
    }
  }
  function renderAll() { renderTrip(); renderAccount(); }

  function init() {
    if (!enabled || !S || !S.snapshot) return;
    renderAll();
    document.addEventListener('dimmi:data', function (e) {
      if (e.detail.remote) { if (e.detail.kind === 'plan' || e.detail.kind === 'trip') renderTrip(); return; }
      if ((e.detail.kind === 'plan' || e.detail.kind === 'trip')) { if (shared()) schedule(); else renderTrip(); }
      if (KINDS.indexOf(e.detail.kind) >= 0 && user) { clearTimeout(userTimer); userTimer = setTimeout(pushUser, 1500); }
    });
    new MutationObserver(renderAll).observe(document.documentElement, {attributes: true, attributeFilter: ['lang']});
    window.addEventListener('online', function () { if (shared()) pull().then(function () { if (pending) push(); }); });
    document.addEventListener('visibilitychange', function () { if (!document.hidden && shared()) pull(); });
    var q = new URLSearchParams(location.search), code = q.get('join');
    if (code) {
      q.delete('join'); var rest = q.toString();
      history.replaceState(history.state, '', location.pathname + (rest ? '?' + rest : '') + location.hash);
      setTimeout(function () { join(code); }, 600);
    } else if (hasSession()) {
      session().then(function (u) { if (u) start(); }).catch(function () {});   // start() runs once per account
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else setTimeout(init, 0);
  var api = {enabled: enabled, signIn: signIn, share: share, invite: invite, leave: leave};
  // Automated tests only (the project must allow anonymous sign-ins, which the official one will not).
  if (/[?&]cloudtest=1\b/.test(location.search)) {
    api.testSignIn = function () { return load().then(function (c) { return c.auth.signInAnonymously(); }).then(function (r) { user = r.data.user; start(); return user.id; }); };
    api.testInvite = function () { var sh = shared(); return client.rpc('create_invite', {trip: sh.id}).then(function (r) { return r.data; }); };
    api.testCreate = function () { var snap = S.snapshot(), id = crypto.randomUUID(); return client.from('trips').insert({id: id, plan: snap.plan, monuments: snap.trip}).then(function (r) { if (r.error) throw r.error; setShared({id: id, user: user.id, version: 1, base: snap.trip}); listen(); renderTrip(); return id; }); };
    api.testState = function () { return {shared: shared(), members: members, state: state}; };
    api.testDelete = function () { return client.rpc('delete_my_account'); };
  }
  return api;
})();
