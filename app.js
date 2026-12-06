/* Easy Site Maker (working title) – preview. Vanilla JS, no server needed.
 * Makerman Services. No tracking, no analytics, no emails sent by us. */
(function () {
  'use strict';
  var TPL = window.ESM_TEMPLATES, PAL = window.ESM_COLOURS, HINTS = window.ESM_HINTS || {}, CFG = window.ESM_CONFIG || {};
  var KEY = 'esm-v1', ACCT = 'esm-account-v1';
  var app = document.getElementById('app'), sheetRoot = document.getElementById('sheet-root'), savedEl = document.getElementById('saved');
  var ST = window.ESM_STARTER, PH = window.ESM_PHOTOS, MAN = ST ? ST.clean(null) : null;
  var TIDY = window.ESM_TIDY, IC = window.ESM_ICONS, BT = { cta: {}, types: [] };
  var manifestReady = Promise.all([
    ST ? ST.load().then(function (m) { MAN = m; }) : null,
    fetch('business-types.json', { cache: 'no-cache' }).then(function (r) { return r.ok ? r.json() : null; }).then(function (j) { if (j && Array.isArray(j.types)) BT = j; }, function () {})
  ]);
  var state = null, undoS = [], redoS = [], aux = null, account = loadJSON(ACCT) || {};
  var IDENT = 'Makerman Services, ABN 22 791 780 670';

  /* ---------- helpers ---------- */
  function el(tag, attrs) {
    var n = document.createElement(tag), k;
    attrs = attrs || {};
    for (k in attrs) {
      var v = attrs[k];
      if (v == null || v === false) continue;
      if (k === 'text') n.textContent = v;
      else if (k === 'class') n.className = v;
      else if (k.slice(0, 2) === 'on') n.addEventListener(k.slice(2), v);
      else if (k === 'style') n.style.cssText = v;
      else n.setAttribute(k, v === true ? '' : v);
    }
    for (var i = 2; i < arguments.length; i++) add(n, arguments[i]);
    return n;
  }
  function add(n, c) {
    if (c == null || c === false) return;
    if (Array.isArray(c)) { c.forEach(function (x) { add(n, x); }); return; }
    n.appendChild(typeof c === 'string' ? document.createTextNode(c) : c);
  }
  function btn(label, onclick, cls, attrs) { var a = attrs || {}; a.type = 'button'; a.class = 'btn ' + (cls || ''); a.onclick = onclick; return el('button', a, label); }
  function loadJSON(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }
  function tplById(id) { for (var i = 0; i < TPL.length; i++) if (TPL[i].id === id) return TPL[i]; return null; }
  function palById(id) { for (var i = 0; i < PAL.length; i++) if (PAL[i].id === id) return PAL[i]; return PAL[0]; }
  /* ---------- business types (business-types.json) ---------- */
  function typeById(id) { for (var i = 0; i < BT.types.length; i++) if (BT.types[i].id === id) return BT.types[i]; return null; }
  /* The type for a page: a listed type, or 'Other' with the customer's own words as its name. */
  function typeOf(st) {
    if (!st || !st.bt) return null;
    var ty = typeById(st.bt); if (!ty) return null;
    if (ty.id === 'other') { ty = JSON.parse(JSON.stringify(ty)); ty.label = TIDY.tidyLine(st.btl || '') || 'My business'; ty.tagline = ''; }
    return ty;
  }
  var EXTRA_KEYS = ['services', 'area', 'licence', 'licensed', 'years', 'hours', 'L_services', 'L_about', 'L_area', 'L_hours', 'L_reviews'];
  /* Starting words for a key: the business type's (picker pages) or the template's sample words. */
  function defaultFor(st, k) {
    var ty = typeOf(st), t = tplById(st.t);
    if (ty) {
      if (k === 'about') return ty.tagline || '';
      if (k === 'buttonLabel') return (BT.cta && BT.cta[ty.cta]) || 'Call now';
      if (k.slice(0, 2) === 'L_') return (ty.labels && ty.labels[k.slice(2)]) || '';
      return '';
    }
    if (k === 'L_services') return 'Services';
    if (k === 'L_about') return 'About us';
    if (k === 'L_area') return 'Service area';
    if (k === 'L_hours') return 'Opening hours';
    if (k === 'L_reviews') return 'What customers say';
    return (t && t.defaults[k]) || '';
  }
  function rid() { var a = new Uint8Array(6); crypto.getRandomValues(a); return Array.prototype.map.call(a, function (b) { return ('0' + b.toString(16)).slice(-2); }).join(''); }
  function val(k) { var v = state.f[k]; return (v != null && v !== '') ? v : defaultFor(state, k); }
  function hint(stepId, extra) {
    var h = HINTS[stepId] || {};
    return el('div', { class: 'hint', role: 'note' }, el('b', { 'aria-hidden': 'true', text: '?' }),
      el('div', {}, el('div', { text: extra || h.hint || '' }), h.stuck ? el('details', {}, el('summary', { text: 'Stuck?' }), el('div', { text: h.stuck })) : null));
  }
  function screen() { app.innerHTML = ''; for (var i = 0; i < arguments.length; i++) add(app, arguments[i]); window.scrollTo(0, 0); }
  function isPro() {
    var st = account.sub && account.sub.status;
    return st === 'active' || st === 'trialing';
  }
  function jwtSub(token) {
    try {
      var p = String(token || '').split('.')[1];
      if (!p) return null;
      var json = JSON.parse(atob(p.replace(/-/g, '+').replace(/_/g, '/')));
      return json.sub || null;
    } catch (e) { return null; }
  }
  function signedIn() { return !!(account && account.token && (account.userId || jwtSub(account.token))); }
  function userId() { return (account && account.userId) || jwtSub(account && account.token); }
  function formatUntil(iso) {
    if (!iso) return '';
    try { return new Date(iso).toLocaleString('en-AU', { timeZone: 'Australia/Sydney', dateStyle: 'medium' }); }
    catch (e) { return ''; }
  }
  function payLinkBase(u) {
    try {
      var x = new URL(u);
      if (x.protocol !== 'https:' || x.hostname !== 'buy.stripe.com') return '';
      return x.origin + x.pathname;
    } catch (e) { return ''; }
  }
  function withCheckoutParams(base) {
    var b = payLinkBase(base);
    if (!PAY_RE.test(b) || !signedIn()) return b;
    var x = new URL(b);
    var id = userId();
    if (id) x.searchParams.set('client_reference_id', id);
    if (account.email) x.searchParams.set('prefilled_email', account.email);
    return x.toString();
  }
  async function refreshSub() {
    account.sub = null;
    if (!signedIn() || !CFG.auth || !CFG.auth.supabaseUrl || !CFG.auth.supabaseAnonKey) { saveAccount(); return; }
    try {
      var r = await fetch(CFG.auth.supabaseUrl.replace(/\/$/, '') + '/rest/v1/subscriptions?select=*&limit=1', {
        headers: { apikey: CFG.auth.supabaseAnonKey, Authorization: 'Bearer ' + account.token, Accept: 'application/json' }
      });
      if (r.status === 401) { account.token = null; saveAccount(); return; }
      if (!r.ok) { saveAccount(); return; }
      var rows = await r.json();
      account.sub = (rows && rows[0]) || null;
    } catch (e) { account.sub = null; }
    saveAccount();
  }
  var ACL_TEXT = 'Our services come with guarantees that cannot be excluded under the Australian Consumer Law. If the service has a major failure you can choose a refund or compensation for the drop in value; for other failures you\'re entitled to a fix, a replacement or a refund as the law provides. To ask, contact makermanservices@gmail.com.';
  var CANCEL_TEXT = 'To cancel, email makermanservices@gmail.com and we will cancel within 1 business day. Pro runs to the end of the period you paid for. No exit fees.';


  /* ---------- saving ---------- */
  var saveTimer;
  function save() {
    if (!state) return;
    try { localStorage.setItem(KEY, JSON.stringify(state)); showSaved('Saved ✓'); }
    catch (e) {
      try { var s2 = JSON.parse(JSON.stringify(state)); s2.p = []; localStorage.setItem(KEY, JSON.stringify(s2)); showSaved('Saved, but photos are too big to keep', true); }
      catch (e2) { showSaved('Could not save on this phone', true); }
    }
  }
  function showSaved(t, warn) { savedEl.textContent = t; savedEl.className = 'saved' + (warn ? ' warn' : ''); clearTimeout(saveTimer); }
  function saveAccount() { try { localStorage.setItem(ACCT, JSON.stringify(account)); } catch (e) {} }

  function snapshot() { return JSON.stringify(state); }
  function commit(fn) {
    undoS.push(snapshot()); if (undoS.length > 40) undoS.shift(); redoS = [];
    fn(); save(); render();
  }
  function undo() { if (!undoS.length) return; redoS.push(snapshot()); state = JSON.parse(undoS.pop()); save(); render(); }
  function redo() { if (!redoS.length) return; undoS.push(snapshot()); state = JSON.parse(redoS.pop()); save(); render(); }

  function newState(tid, pre, trade, bt) {
    var t = tplById(tid);
    state = { v: 1, id: rid(), t: tid, c: t.colour, f: {}, b: { type: t.button, value: '' }, p: [], tr: trade || '', pay: { url: '' }, s: 'q0', agreed: false };
    if (bt) {
      var ty = typeById(bt.id);
      state.bt = bt.id; if (bt.id === 'other') state.btl = bt.label || '';
      state.c = (ty && ty.palette) || t.colour; state.b.type = 'call';
      state.rv = []; state.rvOn = !(ty && ty.reviewsOff);
    }
    if (pre) { for (var k in pre) state.f[k] = pre[k]; }
    undoS = []; redoS = []; save();
  }
  /* Start a page from the business-type picker (or describe-it when the words name a business type). */
  function startType(ty, otherLabel, desc) {
    var pre = {};
    if (desc) {
      pre.intro = desc.length > 600 ? desc.slice(0, 600) : desc;
      var nm = guessName(desc); if (nm) pre.name = nm;
      var found = TIDY.extractServices(desc, ty);
      pre.services = (found.length ? found : (ty.services || [])).join('\n');
    } else pre.services = (ty.services || []).join('\n');
    newState('business', pre, '', { id: ty.id, label: otherLabel });
    render();
  }
  function matchType(text) {
    var words = ' ' + String(text || '').toLowerCase().replace(/[^a-z0-9é\s-]/g, ' ').replace(/\s+/g, ' ') + ' ';
    var best = null, bestScore = 0;
    BT.types.forEach(function (ty) {
      var score = 0;
      (ty.keywords || []).forEach(function (kw) { if (words.indexOf(' ' + kw + ' ') >= 0 || words.indexOf(' ' + kw + 's ') >= 0) score += kw.indexOf(' ') > 0 ? 2 : 1; });
      if (score > bestScore) { bestScore = score; best = ty; }
    });
    return best;
  }

  /* ---------- "describe it" matching (keywords only, no AI) ---------- */
  function matchTemplate(text) {
    var words = (' ' + text.toLowerCase().replace(/[^a-z0-9’'\s-]/g, ' ') + ' ');
    var best = null, bestScore = 0;
    TPL.forEach(function (t) {
      if (t.pro && !isPro()) return;
      var score = 0;
      t.keywords.forEach(function (kw) { if (words.indexOf(' ' + kw + ' ') >= 0 || words.indexOf(' ' + kw + 's ') >= 0) score += kw.indexOf(' ') > 0 ? 2 : 1; });
      if (score > bestScore) { bestScore = score; best = t; }
    });
    return best || tplById('business');
  }
  function guessName(text) {
    var m = text.match(/(?:called|named|name is)\s+["“']?([A-Z0-9][^,.!?"”\n]{1,40})/i);
    return m ? m[1].trim() : '';
  }

  /* ---------- start ---------- */
  function icon(name, cls) { var sp = el('span', { class: 'icw' + (cls ? ' ' + cls : ''), 'aria-hidden': 'true' }); sp.innerHTML = IC ? IC.svg(name) : ''; return sp; }
  /* Business-type picker: search box, a chip per type, and 'Other' where the customer types their own. */
  function typePicker(onPick, current) {
    var wrap = el('div', { class: 'btpick' });
    var search = el('input', { type: 'search', id: 'bt-search', placeholder: 'Search, e.g. plumber, dentist, cafe', autocomplete: 'off', 'aria-label': 'Search business types' });
    var list = el('div', { class: 'bt-list', role: 'list' });
    var otherBox = el('div', { class: 'bt-other', hidden: true });
    var otherIn = el('input', { type: 'text', id: 'bt-other', placeholder: 'For example: dog groomer', autocomplete: 'off', 'aria-label': 'Your type of business' });
    add(otherBox, [el('label', { class: 'lbl', for: 'bt-other', text: 'What kind of business is it?' }), otherIn,
      btn('Use this', function () { var v = otherIn.value.trim(); if (!v) { otherIn.focus(); return; } onPick(typeById('other'), v); }, 'primary', { id: 'bt-other-go' })]);
    function draw() {
      var q = search.value.trim().toLowerCase(); list.innerHTML = '';
      var shown = BT.types.filter(function (ty) {
        if (ty.id === 'other') return false;
        if (!q) return true;
        return (ty.label + ' ' + (ty.search || []).join(' ')).toLowerCase().indexOf(q) >= 0;
      });
      shown.forEach(function (ty) {
        add(list, el('button', { type: 'button', class: 'bt-chip', role: 'listitem', 'data-bt': ty.id, 'aria-pressed': String(current === ty.id), onclick: function () { onPick(ty); } }, icon(ty.icon), el('span', { text: ty.label })));
      });
      if (q && !shown.length) add(list, el('p', { class: 'note bt-none', text: 'No match. Tap Other and type your own.' }));
      add(list, el('button', { type: 'button', class: 'bt-chip bt-chip-other', 'data-bt': 'other', onclick: function () { otherBox.hidden = false; if (q && !otherIn.value) otherIn.value = search.value.trim(); otherIn.focus(); } }, icon('chat'), el('span', { text: 'Other' })));
    }
    search.addEventListener('input', draw); draw();
    add(wrap, [el('div', { class: 'search-wrap' }, icon('search', 'search-ic'), search), list, otherBox]);
    return wrap;
  }
  function startScreen() {
    var saved = loadJSON(KEY);
    var cards = TPL.map(function (t) {
      var locked = t.pro && !isPro();
      return el('button', { type: 'button', class: 'card', 'aria-label': t.title + (locked ? ', Pro' : ''), onclick: function () {
          if (locked) { openAux('plans'); return; }
          newState(t.id); render();
        } },
        t.cover ? el('img', { class: 'cover', src: t.cover, alt: '' }) : el('div', { class: 'blk', style: 'background:' + t.block }),
        locked ? el('span', { class: 'badge', text: 'Pro' }) : null,
        el('div', { class: 'ct' }, el('div', { class: 'ctt', text: t.title }), el('div', { class: 'ctb', text: t.subtitle || t.blurb })));
    });
    var ta = el('textarea', { id: 'describe', placeholder: 'For example: I bake cakes at home and want people to order them', 'aria-label': 'Describe your page in your own words' });
    screen(
      el('div', { class: 'intro-card' },
        el('h1', { text: 'Make your own page' }),
        el('p', { class: 'lead', text: 'Pick your type of business, answer 5 quick questions, then share your link.' })),
      saved && saved.t && tplById(saved.t) ? btn('Carry on with my page', function () { state = saved; undoS = []; redoS = []; if (!state.s || state.s === 'start') state.s = 'edit'; render(); }, 'primary') : null,
      el('section', { class: 'panel' },
        el('h2', { text: 'What kind of business is it?' }),
        el('p', { class: 'note', text: 'We set up the right sections, a starter picture and colours. You can change all of it.' }),
        typePicker(function (ty, other) { startType(ty, other); })),
      el('section', { class: 'panel' },
        el('h2', { text: 'Or pick a starting point' }),
        hint('pick-a-template'),
        el('p', { class: 'note', text: 'Sample words for now. All words are drafts.' }),
        el('div', { class: 'grid' }, cards)),
      el('section', { class: 'panel' },
        el('h2', { text: 'Or describe it in your own words' }),
        ta,
        btn('Make my page from this', function () {
          var txt = ta.value.trim(); if (!txt) { ta.focus(); return; }
          var ty = matchType(txt);
          if (ty) { startType(ty, '', txt); return; }
          var t = matchTemplate(txt), nm = guessName(txt), trade = ST ? ST.tradeFor(txt, MAN) : '';
          var pre = { about: txt.length > 140 ? txt.slice(0, 137) + '…' : txt };
          if (nm) pre.name = nm;
          newState(t.id, pre, trade); render();
        }, 'primary')),
      moreLinks()
    );
  }
  function moreLinks() {
    return el('div', { class: 'more' },
      el('h2', { text: 'More' }),
      btn('Free and Pro plans', function () { openAux('plans'); }),
      btn('Use your own web address', function () { openAux('domain'); }),
      btn(account.email ? 'My account' : 'Sign in or create an account', function () { openAux(account.email ? 'account' : 'signin'); }),
      el('p', {}, el('a', { href: 'terms.html', text: 'Terms (draft)' }), ' · ', el('a', { href: 'privacy.html', text: 'Privacy notice (draft)' })));
  }

  /* ---------- questions ---------- */
  var QN = 5;
  function qHeader(i, title) {
    return [el('div', { class: 'steps', text: 'Question ' + (i + 1) + ' of ' + QN }), el('h1', { text: title }), hint('answer-questions')];
  }
  function qNav(i, beforeNext) {
    return el('div', { class: 'row' },
      btn('Back', function () { if (beforeNext) beforeNext(); state.s = i === 0 ? 'start' : 'q' + (i - 1); if (i === 0) { localStorage.removeItem(KEY); state = null; } else save(); render(); }),
      btn(i === QN - 1 ? 'See my page' : 'Next', function () { if (beforeNext) beforeNext(); state.s = i === QN - 1 ? 'edit' : 'q' + (i + 1); save(); render(); }, 'primary'));
  }
  function questionScreen(i) {
    var t = tplById(state.t);
    var ty = typeOf(state);
    if (ty && i === 1) {
      var sv = el('textarea', { id: 'q-in', placeholder: (ty.services && ty.services.length ? ty.services.slice(0, 3).join(', ') : 'For example: repairs, installs, call-outs'), 'aria-label': 'Your services' });
      sv.value = state.f.services || '';
      var keepS = function () { state.f.services = sv.value.trim(); };
      sv.addEventListener('input', function () { keepS(); save(); });
      screen(qHeader(i, 'What do you offer?'), sv, el('p', { class: 'note', text: 'One per line, or separate them with commas. We tidy them into a neat list on your page.' }), qNav(i, keepS));
      return;
    }
    if (i === 0 || i === 1) {
      var key = i === 0 ? 'name' : 'about', q = ty ? { question: 'What is your business called?', placeholder: 'Your business name' } : t.q[i];
      var inp = i === 0 ? el('input', { type: 'text', id: 'q-in', autocomplete: 'organization', placeholder: q.placeholder })
                        : el('textarea', { id: 'q-in', placeholder: q.placeholder });
      inp.value = state.f[key] || '';
      inp.setAttribute('aria-label', q.question);
      var keep = function () { state.f[key] = inp.value.trim(); };
      inp.addEventListener('input', function () { keep(); save(); });
      screen(qHeader(i, q.question), inp, el('p', { class: 'note', text: 'You can leave this blank and change it later.' }), qNav(i, keep));
      return;
    }
    if (i === 2) {
      var sw = PAL.map(function (p) {
        return el('button', { type: 'button', class: 'swatch', 'aria-pressed': String(state.c === p.id), style: 'background:' + p.accent + ';color:' + p.accentText,
          onclick: function () { state.c = p.id; save(); render(); } }, p.name);
      });
      screen(qHeader(i, 'Pick your colours'), el('div', { class: 'swatches' }, sw), qNav(i));
      return;
    }
    if (i === 3) {
      var thumbs = [];
      state.p.forEach(function (src, n) {
        if (!src) return;
        thumbs.push(el('div', { class: 'thumb' }, el('img', { src: src, alt: 'Your photo ' + (n + 1) }),
          btn('Remove', function () { removeSlot(n); save(); render(); }, 'danger')));
      });
      var qmsg = el('p', { class: 'photo-msg', role: 'status', 'aria-live': 'polite' });
      var fileIn = el('input', { type: 'file', accept: 'image/*', multiple: true, 'aria-label': 'Add photos' });
      fileIn.addEventListener('change', function () { var fl = fileIn.files; addPhotos(fl, qmsg, function () { render(); }); fileIn.value = ''; });
      screen(qHeader(i, 'Add some photos (up to 4)'),
        el('p', { text: 'Your page already comes with sample pictures. Add your own to replace them.' }),
        canUpload() ? el('p', { class: 'note', text: 'Photos you add are saved online, so the link you share can show them.' })
                    : el('div', { class: 'plan', id: 'photo-signin-prompt' }, el('p', { text: 'Sign in to save your photos online, so the link you share can show them. Without signing in, photos stay on this phone.' }),
                        btn('Sign in', function () { openAux('signin'); }, '', { id: 'photo-signin-btn' })),
        photoCount() < 4 ? el('label', { class: 'btn primary file-btn' }, 'Add photos from my phone', fileIn) : el('p', { class: 'note', text: 'That’s 4 photos. Remove one to add another.' }),
        el('p', { class: 'rights', text: PH.RIGHTS }), qmsg,
        el('div', { class: 'thumbs' }, thumbs), qNav(i));
      return;
    }
    if (i === 4) {
      screen(qHeader(i, 'How should people reach you?'), contactEditor(state.b, function () { save(); }), qNav(i));
    }
  }
  /* ---------- photos: slot 0 = main photo, 1 = section photo, 2-3 = gallery ---------- */
  function canUpload() { return !!(signedIn() && CFG.auth && CFG.auth.supabaseUrl && CFG.auth.supabaseAnonKey && account.token); }
  function store() { return { base: CFG.auth.supabaseUrl, anonKey: CFG.auth.supabaseAnonKey, token: account.token, uid: userId() }; }
  function photoCount() { return (state.p || []).filter(Boolean).length; }
  function setSlot(slot, v) {
    while (state.p.length <= slot) state.p.push('');
    state.p[slot] = v;
    while (state.p.length && !state.p[state.p.length - 1]) state.p.pop();
  }
  function dropOnline(url) {
    var path = PH && CFG.auth ? PH.ownedPath(url, CFG.auth.supabaseUrl) : '';
    if (path && canUpload() && path.split('/')[0].toLowerCase() === String(userId()).toLowerCase()) PH.remove(path, store());
  }
  function removeSlot(slot) { var old = state.p[slot]; setSlot(slot, ''); dropOnline(old); }
  function blobToDataUrl(b) { return new Promise(function (res, rej) { var r = new FileReader(); r.onload = function () { res(r.result); }; r.onerror = rej; r.readAsDataURL(b); }); }
  /* Checks, resizes, then saves online (signed in) or keeps on this phone (signed out). Resolves the value to keep, or throws a plain-words Error. */
  async function processPhoto(file, online) {
    var why = PH.check(file); if (why) throw new Error(why);
    if (online) { var r = await PH.resize(file); return (await PH.upload(r.blob, store())).url; }
    var r2 = await PH.resize(file, { max: 900, maxBytes: 150 * 1024, quality: 0.72 });
    return blobToDataUrl(r2.blob);
  }
  async function addPhotos(files, msg, done) {
    var list = Array.prototype.slice.call(files || [], 0, 4), online = canUpload(), added = false;
    msg.textContent = list.length ? 'Saving your photo…' : '';
    for (var k = 0; k < list.length; k++) {
      var slot = -1; for (var j = 0; j < 4; j++) if (!state.p[j]) { slot = j; break; }
      if (slot < 0) break;
      try { setSlot(slot, await processPhoto(list[k], online)); added = true; msg.textContent = ''; }
      catch (e) { msg.textContent = e.message || 'Couldn’t add that photo.'; }
    }
    if (added) { save(); done(); }
  }
  /* The "Tap to add or replace photo" control. Signed in: opens the camera or gallery straight away. Signed out: asks to sign in first. */
  function photoControl(slot, local) {
    var label = local ? 'Add on this phone only' : 'Tap to add or replace photo';
    var msg = el('p', { class: 'photo-msg', role: 'status', 'aria-live': 'polite' }), wrap = el('div', { class: 'photo-ctl', 'data-slot': String(slot) });
    if (local || canUpload()) {
      var inp = el('input', { type: 'file', accept: 'image/*', 'aria-label': label, 'data-photo-input': String(slot) });
      inp.addEventListener('change', async function () {
        var f = inp.files && inp.files[0]; inp.value = ''; if (!f) return;
        msg.textContent = 'Saving your photo…';
        try {
          var old = state.p[slot] || '', v = await processPhoto(f, !local);
          commit(function () { setSlot(slot, v); }); dropOnline(old);
        } catch (e) { msg.textContent = e.message || 'Couldn’t add that photo.'; }
      });
      add(wrap, el('label', { class: 'btn file-btn photo-btn' }, label, inp));
    } else {
      add(wrap, btn(label, function () { openEditor('photo:' + slot); }, 'photo-btn', { 'data-photo-signin': String(slot) }));
    }
    add(wrap, [el('p', { class: 'rights', text: PH.RIGHTS }), msg]);
    return wrap;
  }
  var CT = { call: { label: 'Call', ask: 'Your phone number', type: 'tel', ph: '0400 000 000', def: 'Call us' },
             message: { label: 'Text message', ask: 'Your mobile number', type: 'tel', ph: '0400 000 000', def: 'Send a message' },
             email: { label: 'Email', ask: 'Your email address', type: 'email', ph: 'you@example.com', def: 'Email us' },
             none: { label: 'No button', ask: '', type: '', ph: '', def: '' } };
  function contactEditor(b, onchange) {
    var wrap = el('div');
    function draw() {
      wrap.innerHTML = '';
      var choices = ['call', 'message', 'email', 'none'].map(function (k) {
        return btn(CT[k].label, function () { b.type = k; onchange(); draw(); }, 'choice', { 'aria-pressed': String(b.type === k) });
      });
      add(wrap, el('div', { class: 'grid' }, choices));
      if (b.type !== 'none') {
        var c = CT[b.type];
        var inp = el('input', { type: c.type, id: 'contact-value', placeholder: c.ph, inputmode: c.type === 'tel' ? 'tel' : 'email' });
        inp.value = b.value || '';
        inp.addEventListener('input', function () { b.value = inp.value.trim(); onchange(); });
        var lab = el('input', { type: 'text', id: 'contact-label', placeholder: (state && defaultFor(state, 'buttonLabel')) || c.def });
        lab.value = (state && state.f.buttonLabel) || '';
        lab.addEventListener('input', function () { state.f.buttonLabel = lab.value.trim(); onchange(); });
        add(wrap, [el('label', { class: 'lbl', for: 'contact-value', text: c.ask }), inp,
          el('label', { class: 'lbl', for: 'contact-label', text: 'What should the button say?' }), lab,
          el('p', { class: 'note', text: 'The button opens the phone’s own call, text or email app. We never send anything for you.' }),
          (state && typeOf(state) && typeOf(state).contactHint) ? el('p', { class: 'note contact-hint', id: 'contact-hint', text: typeOf(state).contactHint }) : null]);
      }
    }
    draw();
    return wrap;
  }
  function contactHref(b) {
    if (!b || !b.value) return '';
    if (b.type === 'call' || b.type === 'message') {
      var n = String(b.value).replace(/[^\d+]/g, ''); if (n.length < 6 || n.length > 16) return '';
      return (b.type === 'call' ? 'tel:' : 'sms:') + n;
    }
    if (b.type === 'email') {
      var e = String(b.value).trim(); if (!/^[^\s@<>"'()\\,;:]+@[^\s@<>"'()\\,;:]+\.[A-Za-z]{2,}$/.test(e) || e.length > 120) return '';
      return 'mailto:' + e;
    }
    return '';
  }
  /* Stripe Payment Link: TEST links only in this preview (buy.stripe.com/test_...). Never keys, never card details. */
  var PAY_RE = /^https:\/\/buy\.stripe\.com\/test_[A-Za-z0-9]{6,64}$/;
  var PAY_LIVE = /^https:\/\/buy\.stripe\.com\/[A-Za-z0-9]{6,64}$/;
  function payCheck(u) {
    u = String(u || '').trim();
    if (!u) return { ok: false, msg: '' };
    if (/sk_|rk_|pk_|whsec_/.test(u)) return { ok: false, msg: 'That looks like a secret key. Never paste keys here. Only paste a Payment Link.' };
    if (/\b\d{13,19}\b/.test(u.replace(/[\s-]/g, ''))) return { ok: false, msg: 'Never paste card numbers here.' };
    var b = payLinkBase(u) || u;
    if (PAY_RE.test(b) || (PAY_LIVE.test(b) && b.indexOf('/test_') < 0)) return { ok: true, url: b };
    return { ok: false, msg: 'That isn’t a Stripe Payment Link. It should start with https://buy.stripe.com/' };
  }

  /* ---------- the made page ---------- */
  /* Type scale (phone): 34 / 24 / 19 / 17 / 15. Spacing on an 8px grid. One accent + ink per palette. */
  var SITE_CSS = [
    '.site{background:var(--bg);color:var(--fg);font:17px/1.6 system-ui,-apple-system,"Segoe UI",Roboto,Arial,sans-serif;-webkit-font-smoothing:antialiased}',
    '.site *{box-sizing:border-box}',
    '.site .hero{position:relative;min-height:440px;display:flex;flex-direction:column;justify-content:flex-end;background:var(--accent);color:#fff;overflow:hidden}',
    '.site .hero>.slot{position:absolute;inset:0}',
    '.site .hero>.slot>.photo-ctl{position:absolute;left:0;right:0;top:0;z-index:3;background:rgba(244,246,248,.94);border-top:0;border-bottom:1px solid #C9CED6}',
    '.site .hphoto{display:block;width:100%;height:100%;object-fit:cover;object-position:100% 100%;background:var(--soft)}',
    '.site .hero-shade{position:absolute;inset:0;z-index:1;pointer-events:none;background:linear-gradient(to top right,rgba(8,12,20,.86) 0%,rgba(8,12,20,.62) 40%,rgba(8,12,20,.18) 80%,rgba(8,12,20,.05) 100%)}',
    '.site .hero-in{position:relative;z-index:2;padding:28px 22px 26px;pointer-events:none}',
    '.site .hero-in>*{pointer-events:auto}',
    '.site.editing .hero{min-height:500px}',
    /* wide layout: whole 16:9 picture (subject on the left stays in view, watermark corner kept), words on a dark band below */
    '.site .hero.hero-wide{min-height:0;display:block;background:#0B1220}',
    '.site .hero.hero-wide>.slot{position:relative;inset:auto}',
    '.site .hero.hero-wide .hphoto{height:auto;aspect-ratio:16/9}',
    '.site .hero.hero-wide>.slot>.photo-ctl{position:static}',
    '.site .hero.hero-wide .hero-shade{display:none}',
    '.site .hero.hero-wide .hero-in{padding:22px 22px 26px}',
    '.site.editing .hero.hero-wide .hero-in{padding-bottom:26px}',
    '.site .hero .sec{color:var(--fg)}',
    '.site.editing .hero{padding-top:110px}',
    '.site.editing .hero.hero-wide{padding-top:0}',
    '.site .eyebrow{display:inline-flex;align-items:center;gap:6px;font-size:13px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;background:rgba(255,255,255,.16);border:1px solid rgba(255,255,255,.28);border-radius:999px;padding:4px 10px;margin:0 0 12px}',
    '.site .eyebrow svg{width:16px;height:16px}',
    '.site h1{font-size:34px;line-height:1.12;letter-spacing:-.01em;margin:0 0 8px;color:#fff;font-weight:800}',
    '.site .about{font-size:19px;line-height:1.4;font-weight:500;margin:0 0 4px;color:rgba(255,255,255,.92)}',
    '.site .hblock{position:absolute;inset:0;display:flex;align-items:flex-start;justify-content:center;padding-top:40px;color:#fff;font-weight:700}',
    '.site .in{padding:8px 20px 8px}',
    '.site h2{font-size:24px;line-height:1.2;margin:36px 0 14px;color:var(--fg);font-weight:800;letter-spacing:-.01em}',
    '.site h2::after{content:"";display:block;width:40px;height:4px;border-radius:2px;background:var(--accent);margin-top:10px}',
    '.site .lede{font-size:17px;margin:0}',
    '.site .cbtn,.site .pbtn{display:flex;align-items:center;justify-content:center;gap:10px;min-height:56px;margin:18px 0 0;border-radius:14px;background:var(--accent);color:var(--accentText);font-weight:800;font-size:18px;text-decoration:none;padding:12px 18px;text-align:center;border:0;width:100%;font-family:inherit;box-shadow:0 6px 18px rgba(0,0,0,.22)}',
    '.site .cbtn svg,.site .callnow svg{width:22px;height:22px}',
    '.site .pbtn{background:#fff;color:#111}',
    '.site .cbtn.off{opacity:.75}',
    '.site .trust{list-style:none;margin:0;padding:14px 20px;display:flex;flex-wrap:wrap;gap:8px;background:var(--soft);border-bottom:1px solid rgba(0,0,0,.06)}',
    '.site .trust li{display:inline-flex;align-items:center;gap:6px;font-size:15px;font-weight:700;background:var(--bg);color:var(--fg);border-radius:999px;padding:6px 12px;box-shadow:0 1px 2px rgba(0,0,0,.08)}',
    '.site .trust svg{width:18px;height:18px;color:var(--accent)}',
    '.site .svc{display:grid;grid-template-columns:1fr 1fr;gap:12px}',
    '.site .svc>div{display:flex;flex-direction:column;gap:10px;background:var(--bg);border:1px solid rgba(127,127,127,.18);border-radius:16px;padding:16px 14px;box-shadow:0 2px 10px rgba(15,23,42,.06);font-weight:700;font-size:16px;line-height:1.3}',
    '.site .svc .icw{display:inline-flex;width:44px;height:44px;border-radius:12px;align-items:center;justify-content:center;background:var(--soft);color:var(--accent)}',
    '.site .svc svg{width:24px;height:24px}',
    '.site .sec{background:var(--soft);border-radius:16px;padding:16px 18px;margin:12px 0;box-shadow:0 1px 3px rgba(15,23,42,.05)}',
    '.site .sec h3{margin:0 0 6px;font-size:19px;line-height:1.3;color:var(--fg)}',
    '.site .sec p{margin:0}',
    '.site .info{display:flex;gap:14px;align-items:flex-start;background:var(--soft);border-radius:16px;padding:16px 18px;margin:12px 0}',
    '.site .info .icw{flex:none;display:inline-flex;width:40px;height:40px;border-radius:12px;align-items:center;justify-content:center;background:var(--bg);color:var(--accent)}',
    '.site .info svg{width:22px;height:22px}',
    '.site .info ul{margin:0;padding:0;list-style:none}',
    '.site .info li{padding:2px 0}',
    '.site .chips{display:flex;flex-wrap:wrap;gap:8px;margin:6px 0 0;padding:0;list-style:none}',
    '.site .chips li{background:var(--bg);border-radius:999px;padding:4px 12px;font-size:15px;font-weight:600}',
    '.site .rev{position:relative;background:var(--bg);border:1px solid rgba(127,127,127,.18);border-radius:16px;padding:18px 18px 16px 18px;margin:12px 0;box-shadow:0 2px 10px rgba(15,23,42,.06)}',
    '.site .rev svg{width:26px;height:26px;color:var(--accent)}',
    '.site .rev p{margin:6px 0 8px;font-size:17px}',
    '.site .rev .who{font-size:15px;font-weight:700;opacity:.8}',
    '.site .addcard{display:flex;flex-direction:column;gap:4px;border:2px dashed rgba(127,127,127,.6);border-radius:16px;padding:16px 18px;margin:12px 0;color:var(--fg)}',
    '.site .addcard b{font-size:17px}',
    '.site .addcard span{font-size:15px;opacity:.85}',
    '.site .sample{display:inline-block;font-size:12px;font-weight:800;letter-spacing:.04em;text-transform:uppercase;background:#FFF1B8;color:#5C4600;border-radius:6px;padding:2px 6px;margin:0 0 6px}',
    '.site .gal{display:grid;grid-template-columns:1fr 1fr;gap:10px;padding:8px 20px}',
    '.site .gal img,.site .gal .ph{width:100%;height:160px;object-fit:cover;border-radius:14px;background:var(--soft);display:flex;align-items:center;justify-content:center;font-weight:700;color:var(--fg)}',
    '.site .simg{width:100%;height:190px;overflow:hidden;border-radius:16px;margin:16px 0;background:var(--soft);box-shadow:0 2px 10px rgba(15,23,42,.08)}',
    '.site .simg img{display:block;width:100%;height:100%;object-fit:cover}',
    '.site .simg.real{height:auto;aspect-ratio:4/3}',
    '.site .sfoot{margin-top:40px;padding:28px 20px 32px;background:var(--fg);color:var(--bg);font-size:15px}',
    '.site .sfoot .fname{font-size:19px;font-weight:800;margin:0 0 6px}',
    '.site .sfoot p{margin:4px 0;opacity:.9}',
    '.site .sfoot a{color:inherit}',
    '.site .fn{font-size:14px;opacity:.75;margin-top:12px}',
    '.site .warnline{font-size:14px;font-weight:700;color:#8A1C1C;background:#FDECEC;border-radius:10px;padding:8px 10px;margin:8px 0}',
    '.site .testtag{display:inline-block;background:#A61B1B;color:#fff;font-weight:800;font-size:13px;border-radius:6px;padding:2px 6px;margin-left:6px}'
  ].join('\n');
  document.head.appendChild(el('style', { text: SITE_CSS }));
  /* Fields the visitor may see even when the customer left them as they were: labels, the button words, the type's plain tagline.
   * Everything else that is still sample or placeholder words shows in the editor only, never on a published page. */
  var PUBLIC_DEFAULTS = { buttonLabel: 1, L_services: 1, L_about: 1, L_area: 1, L_hours: 1, L_reviews: 1, s1t: 1, s2t: 1, s3t: 1, s4t: 1 };

  function renderSite(st, opt) {
    opt = opt || {};
    var t = tplById(st.t), ty = typeOf(st), p = palById(st.c), edit = !!opt.edit, photos = opt.photos !== false ? (st.p || []) : [];
    var raw = function (k) { var v = st.f[k]; return (v != null && v !== '') ? String(v) : ''; };
    var isSample = function (k) { return !raw(k) && !PUBLIC_DEFAULTS[k] && !(ty && k === 'about'); };
    /* What shows for a key: the customer's words (tidied), else the starting words (editor), else nothing (published). */
    var V = function (k) {
      var v = raw(k);
      if (!v) { if (!edit && k === 'name' && ty) return ty.label; if (!edit && isSample(k)) return ''; v = defaultFor(st, k); }
      if (k === 'name') return TIDY.tidyName(v);
      if (k === 'about' || k.slice(0, 2) === 'L_' || /^s\dt$/.test(k) || k === 'buttonLabel' || k === 'payLabel') return TIDY.tidyLine(v);
      return TIDY.tidyText(v);
    };
    var site = el('div', { class: 'site' + (edit ? ' editing' : ''), style: '--bg:' + p.bg + ';--fg:' + p.fg + ';--accent:' + p.accent + ';--accentText:' + p.accentText + ';--soft:' + p.soft });
    function tap(node, what, label) {
      if (!edit) return node;
      node.classList.add('tap'); node.setAttribute('role', 'button'); node.setAttribute('tabindex', '0');
      node.setAttribute('aria-label', 'Change ' + label); node.dataset.edit = what;
      node.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); opt.onTap(what); });
      node.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); opt.onTap(what); } });
      return node;
    }
    function text(tag, k, cls, label) {
      var v = V(k); if (!v && !edit) return null;
      var n = el(tag, { class: cls, text: v || ('[' + label + ']') });
      return tap(n, 'f:' + k, label);
    }
    function sampleTag(k) { return edit && isSample(k) && defaultFor(st, k) ? el('span', { class: 'sample', text: 'Sample words: tap to change' }) : null; }
    /* One picture slot: your own photo, else the starter picture (hero/section), else a tap-to-add box in the editor. */
    function starterImg(kind, cls) {
      var e = ty ? ST && ST.pickType(MAN, ty, kind) : ST && ST.pick(MAN, t, st.tr, kind);
      if (!e) return null;
      var img = el('img', { class: (cls ? cls + ' ' : '') + (e.interim ? 'starter' : 'starter real'), src: e.src, alt: '', 'data-starter': kind, 'data-interim': e.interim ? '1' : '0' });
      if (e.pos && kind !== 'hero') img.style.objectPosition = e.pos;
      if (e.zoom && kind !== 'hero') { img.style.transform = 'scale(' + e.zoom + ')'; img.style.transformOrigin = e.pos || '50% 50%'; }
      return img;
    }
    function ctl(i) { return edit ? photoControl(i) : null; }
    function photo(i, cls, label) {
      if (photos[i]) return el('div', { class: 'slot' }, tap(el('img', { class: cls, src: photos[i], alt: 'Photo ' + (i + 1) }), 'photo:' + i, label), ctl(i));
      if (!edit) return null;
      return el('div', { class: 'slot' }, tap(el('div', { class: cls === 'hphoto' ? 'hblock' : 'ph', text: 'Tap to add a photo' }), 'photo:' + i, label), ctl(i));
    }
    function heroPhoto() {
      if (photos[0]) return photo(0, 'hphoto', 'main photo');
      var img = starterImg('hero', 'hphoto');
      return img ? el('div', { class: 'slot' }, tap(img, 'photo:0', 'main photo'), ctl(0)) : photo(0, 'hphoto', 'main photo');
    }
    function sectionPhoto() {
      var node;
      if (photos[1]) node = el('img', { src: photos[1], alt: 'Your photo' });
      else { node = starterImg('section', ''); }
      if (!node) return ty ? (edit ? photo(1, '', 'photo 2') : null) : photo(1, '', 'photo 2');
      return el('div', { class: 'slot' }, tap(el('div', { class: 'simg' + (node.getAttribute('data-interim') === '0' ? ' real' : '') }, node), 'photo:1', 'section photo'), ctl(1));
    }
    function contact() {
      var href = contactHref(st.b);
      if (st.b.type === 'none') return edit ? tap(el('div', { class: 'cbtn off', text: 'No contact button (tap to add one)' }), 'button', 'contact button') : null;
      if (!href && !edit) return null;
      var a = el('a', { class: 'cbtn' + (href ? '' : ' off'), href: href || null }, st.b.type === 'call' ? icon('phone') : null, el('span', { text: V('buttonLabel') || CT[st.b.type].def }));
      if (!href) a.lastChild.textContent = V('buttonLabel') + ' (tap to add your ' + (st.b.type === 'email' ? 'email' : 'number') + ')';
      return tap(a, 'button', 'contact button');
    }
    function pay() {
      var pro = opt.pro; var u = st.pay && st.pay.url; var chk = payCheck(u);
      if (!pro) return edit ? tap(el('div', { class: 'sec' }, el('h3', { text: 'Add a Pay button' }), el('p', { text: 'Pro only. Tap to see plans.' })), 'pay', 'Pay button') : null;
      if (chk.ok) { var a = el('a', { class: 'pbtn', href: chk.url, target: '_blank', rel: 'noopener noreferrer' }, (st.f.payLabel || 'Pay now'), el('span', { class: 'testtag', text: 'TEST' })); return tap(a, 'pay', 'Pay button'); }
      if (!edit) return null;
      return tap(el('div', { class: 'pbtn' }, 'Pay button: tap to add your link', el('span', { class: 'testtag', text: 'TEST' })), 'pay', 'Pay button');
    }
    function heading(k, label) { var h = text('h2', k, '', label); return h; }
    /* Trust strip: only what the customer filled in or ticked. Never a default claim. */
    function trust() {
      var items = [], lic = raw('licence'), area = raw('area'), yrs = TIDY.tidyYears(raw('years'));
      if (lic) items.push(['shield', 'Licence no. ' + TIDY.clean(lic).slice(0, 40)]);
      else if (raw('licensed') === '1') items.push(['shield', 'Licensed']);
      var firstArea = area ? TIDY.splitList(area)[0] : '';
      if (firstArea) items.push(['pin', 'Local to ' + firstArea]);
      if (yrs) items.push(['calendar', yrs + (yrs === '1' ? ' year' : ' years') + ' in business']);
      if (!items.length) return edit && ty ? tap(el('div', { class: 'in' }, el('div', { class: 'addcard' }, el('b', { text: 'Add your details (optional)' }), el('span', { text: 'Licence number, area you cover, years in business, opening hours. Only what’s true for you shows on your page.' }))), 'details', 'your details') : null;
      var ul = el('ul', { class: 'trust' }, items.map(function (x) { return el('li', {}, icon(x[0]), el('span', { text: x[1] })); }));
      return tap(ul, 'details', 'your details');
    }
    function services() {
      var list = TIDY.splitList(raw('services'), { maxWords: 8 }).slice(0, 12);
      if (!list.length) return edit && ty ? el('div', {}, heading('L_services', 'services heading'), tap(el('div', { class: 'addcard' }, el('b', { text: 'Add your services' }), el('span', { text: 'Tap to list what you offer.' })), 'services', 'services')) : null;
      var fb = ty ? ty.icon : 'check';
      var grid = el('div', { class: 'svc' }, list.map(function (x) { return el('div', {}, icon(IC ? IC.forService(x, fb) : 'check'), el('span', { text: x })); }));
      return el('div', {}, heading('L_services', 'services heading'), tap(grid, 'services', 'services'));
    }
    function reviews() {
      var rv = (Array.isArray(st.rv) ? st.rv : []).filter(function (r) { return r && typeof r.t === 'string' && r.t.trim(); });
      if (!st.rvOn) {
        if (!edit || !ty) return null;
        return tap(el('div', { class: 'addcard', 'data-reviews': 'off' }, el('b', { text: 'Reviews are off' }), el('span', { text: ty.regulated ? 'Many professional bodies don’t allow testimonials. Check your professional body’s advertising rules before you turn them on.' : 'Tap to turn reviews on.' })), 'reviews', 'reviews');
      }
      if (!rv.length) {
        if (!edit) return null;
        return el('div', {}, heading('L_reviews', 'reviews heading'),
          tap(el('div', { class: 'addcard', id: 'reviews-empty' }, el('b', { text: 'Add real customer reviews here' }), el('span', { text: 'Only add real reviews from real customers. This box doesn’t show on your page until you add one.' })), 'reviews', 'reviews'));
      }
      return el('div', {}, heading('L_reviews', 'reviews heading'),
        tap(el('div', { class: 'revs' }, rv.slice(0, 6).map(function (r) {
          return el('figure', { class: 'rev', style: 'margin:12px 0' }, icon('quote'), el('p', { text: TIDY.tidyText(r.t).slice(0, 600) }), r.n && r.n.trim() ? el('figcaption', { class: 'who', text: '— ' + TIDY.tidyName(r.n).slice(0, 60) }) : null);
        })), 'reviews', 'reviews'));
    }
    function infoCard(ic, k, labelKey, body, what) {
      return el('div', {}, heading(labelKey, 'heading'), tap(el('div', { class: 'info' }, icon(ic), body), what || 'details', 'your details'));
    }
    function hours() {
      var h = raw('hours'); if (!h) return null;
      var lines = TIDY.clean(h).split(/\n|;/).map(function (x) { return TIDY.tidyLine(x); }).filter(Boolean);
      return infoCard('clock', 'hours', 'L_hours', el('ul', {}, lines.map(function (x) { return el('li', { text: x }); })));
    }
    function area() {
      var a = raw('area'); if (!a) return null;
      var parts = TIDY.splitList(a);
      return infoCard('pin', 'area', 'L_area', el('ul', { class: 'chips' }, parts.map(function (x) { return el('li', { text: x }); })));
    }
    function claimWarn() {
      if (!edit || !ty || !ty.regulated) return null;
      var all = ['name', 'about', 'intro', 'services', 's1d', 's2d', 's3d', 's4d'].map(raw).join(' ') + ' ' + (st.rv || []).map(function (r) { return r && r.t; }).join(' ');
      var hits = TIDY.claimWarnings(all);
      return hits.length ? el('p', { class: 'warnline', role: 'alert', id: 'claim-warning', text: 'Check these words before you publish: ' + hits.join(', ') + '. Your professional body may not allow claims about results.' }) : null;
    }
    var blocks = {
      hero: function () {
        return el('div', { class: 'hero' + (ty && ty.heroLayout === 'wide' && !photos[0] ? ' hero-wide' : '') }, heroPhoto(), el('div', { class: 'hero-shade' }),
          el('div', { class: 'hero-in' },
            ty ? el('div', { class: 'eyebrow' }, icon(ty.icon), el('span', { text: ty.label })) : null,
            text('h1', 'name', '', 'Your business name'), text('p', 'about', 'about', 'short line'), contact()));
      },
      sections: function () {
        var d = el('div', { class: 'in' });
        add(d, [pay(), claimWarn()]);
        if (ty) {
          var intro = V('intro');
          if (intro || edit) add(d, [heading('L_about', 'about heading'), text('p', 'intro', 'lede', 'A few words about your business')]);
          add(d, services());
        } else {
          add(d, text('p', 'intro', 'lede', 'opening words'));
          if (raw('services')) add(d, services());
        }
        add(d, sectionPhoto());
        for (var i = 1; i <= 4; i++) {
          var dk = 's' + i + 'd', tk = 's' + i + 't';
          if (ty && !raw(dk) && !raw(tk)) continue;
          if (!V(tk) && !V(dk)) continue;
          if (!edit && !V(dk)) continue; /* a heading with no words under it is not published */
          add(d, el('div', { class: 'sec' }, sampleTag(dk), text('h3', tk, '', 'heading ' + i), text('p', dk, '', 'words ' + i)));
        }
        add(d, [reviews(), hours(), area()]);
        return d;
      },
      gallery: function () {
        var g = el('div', { class: 'gal' }), any = false;
        for (var i = 2; i <= 3; i++) { var ph = photo(i, '', 'photo ' + (i + 1)); if (ph) { any = true; add(g, ph); } }
        return any ? g : null;
      }
    };
    if (edit) add(site, el('div', { class: 'edit-tools' },
      el('button', { type: 'button', class: 'tapchip', 'data-edit': 'colour', onclick: function () { opt.onTap('colour'); } }, el('span', { class: 'dot', style: 'background:' + p.accent }), 'Tap here to change colours'),
      ty ? el('button', { type: 'button', class: 'tapchip', 'data-edit': 'bt', onclick: function () { opt.onTap('bt'); } }, icon(ty.icon), 'Business type: ' + ty.label) : null));
    var order = t.blocks.slice();
    order.forEach(function (b) { add(site, blocks[b]()); if (b === 'hero') add(site, trust()); });
    var foot = el('footer', { class: 'sfoot' });
    var nm = V('name'); if (nm) add(foot, el('p', { class: 'fname', text: nm }));
    var ar = raw('area'); if (ar && ty) add(foot, el('p', { text: TIDY.splitList(ar).join(' · ') }));
    var href = contactHref(st.b);
    if (href) add(foot, el('p', {}, el('a', { href: href, text: st.b.type === 'email' ? st.b.value : (st.b.type === 'call' ? 'Call ' : 'Text ') + st.b.value })));
    var fnn = (ty && !raw('footnote')) ? null : text('div', 'footnote', 'fn', 'small print'); if (fnn) add(foot, fnn);
    add(site, foot);
    return site;
  }

  /* ---------- edit ---------- */
  function editScreen() {
    var ty = typeOf(state);
    var frame = el('div', { class: 'frame' }, renderSite(state, { edit: true, pro: isPro(), onTap: openEditor }));
    screen(
      el('div', { class: 'editbar' },
        el('div', { class: 'row' },
          btn('↶ Undo', undo, 'slim', { disabled: !undoS.length, 'aria-label': 'Undo' }),
          btn('↷ Redo', redo, 'slim', { disabled: !redoS.length, 'aria-label': 'Redo' }))),
      hint('tap-to-edit'),
      ty && ty.regulated ? el('div', { class: 'hint warn', role: 'note', id: 'regulated-hint' }, el('b', { 'aria-hidden': 'true', text: '!' }), el('div', {}, el('div', { text: ty.hint }), el('div', { class: 'small', text: 'We give you plain starting words with no claims. Keep it that way: no “best”, no guarantees, no promised results.' }))) : null,
      frame,
      el('div', { class: 'bottombar' },
        btn('Get my link', function () { state.s = 'link'; save(); render(); }, 'primary')),
        el('div', { class: 'row' },
          btn('Answer the questions again', function () { state.s = 'q0'; save(); render(); }),
          btn('Start again', function () { if (confirm('Start a new page? This one will be cleared from this phone.')) { localStorage.removeItem(KEY); state = null; render(); } }, 'danger')),
      moreLinks()
    );
  }
  function sheet(title, body, onDone, doneLabel) {
    var bg = el('div', { class: 'sheet-bg', onclick: function (e) { if (e.target === bg) close(); } });
    function close() { sheetRoot.innerHTML = ''; }
    var box = el('div', { class: 'sheet', role: 'dialog', 'aria-modal': 'true', 'aria-label': title },
      el('h2', { text: title }), body,
      el('div', { class: 'row' }, btn('Cancel', close), onDone ? btn(doneLabel || 'Done', function () { if (onDone() !== false) close(); }, 'primary') : null));
    add(bg, box); sheetRoot.innerHTML = ''; add(sheetRoot, bg);
    var f = box.querySelector('textarea,input'); if (f) setTimeout(function () { f.focus(); }, 30);
    return close;
  }
  function openEditor(what) {
    var t = tplById(state.t);
    if (what.indexOf('f:') === 0) {
      var k = what.slice(2), ta = el('textarea', { id: 'edit-text', 'aria-label': 'Your words' }); ta.value = val(k);
      var dflt = defaultFor(state, k);
      sheet('Change these words', [ta, el('p', { class: 'note', text: 'Type it any way you like. We tidy spacing and capitals on your page, and keep your words.' }),
        dflt ? btn('Use the starting words again', function () { ta.value = dflt; }) : null], function () {
        var v = ta.value.trim(); commit(function () { state.f[k] = (v === dflt) ? '' : v; });
      });
    } else if (what === 'services') {
      var ty = typeOf(state);
      var sta = el('textarea', { id: 'edit-services', 'aria-label': 'Your services', placeholder: 'One per line, or separate with commas' }); sta.value = state.f.services || '';
      var sug = (ty && ty.services || []).map(function (x) {
        return btn('+ ' + x, function () { var cur = TIDY.splitList(sta.value).map(function (y) { return y.toLowerCase(); }); if (cur.indexOf(x.toLowerCase()) < 0) sta.value = (sta.value.trim() ? sta.value.trim() + '\n' : '') + x; }, 'chipbtn');
      });
      sheet('Your services', [sta, el('p', { class: 'note', text: 'One per line, or separate them with commas. We show each one as a neat card with an icon.' }),
        sug.length ? el('p', { class: 'lbl', text: 'Ideas (tap to add)' }) : null, sug.length ? el('div', { class: 'chiprow' }, sug) : null], function () {
        var v = sta.value.trim(); commit(function () { state.f.services = v; });
      });
    } else if (what === 'details') {
      var mk = function (id, label, type, ph, v, extra) { var i = el('input', Object.assign({ type: type, id: id, placeholder: ph, autocomplete: 'off' }, extra || {})); i.value = v || ''; return [el('label', { class: 'lbl', for: id, text: label }), i]; };
      var lic = mk('d-licence', 'Licence number (optional)', 'text', 'Leave blank if you don’t have one', state.f.licence);
      var lchk = el('input', { type: 'checkbox', id: 'd-licensed' }); lchk.checked = state.f.licensed === '1';
      var ar = mk('d-area', 'Area you cover (optional)', 'text', 'For example: Inner West, Parramatta', state.f.area);
      var yr = mk('d-years', 'Years in business (optional)', 'text', 'For example: 8', state.f.years, { inputmode: 'numeric' });
      var hr = el('textarea', { id: 'd-hours', placeholder: 'For example:\nMon to Fri 7am to 5pm\nSat 8am to 12pm' }); hr.value = state.f.hours || '';
      var tyD = typeOf(state);
      sheet('Your details', [el('p', { class: 'note', text: 'Only fill in what’s true. Anything you leave blank doesn’t show on your page.' }),
        tyD && tyD.contactHint ? el('p', { class: 'note contact-hint', text: tyD.contactHint }) : null,
        lic[0], lic[1], el('label', { class: 'toggle', for: 'd-licensed' }, el('span', { text: 'Show “Licensed” (only if you hold the licence your work needs)' }), lchk),
        ar[0], ar[1], yr[0], yr[1], el('label', { class: 'lbl', for: 'd-hours', text: 'Opening hours (optional)' }), hr], function () {
        commit(function () {
          state.f.licence = lic[1].value.trim(); state.f.licensed = lchk.checked ? '1' : '';
          state.f.area = ar[1].value.trim(); state.f.years = TIDY.tidyYears(yr[1].value); state.f.hours = hr.value.trim();
        });
      });
    } else if (what === 'reviews') {
      var tyR = typeOf(state), rv = (state.rv || []).slice(0, 3), rows = [];
      while (rv.length < 3) rv.push({ t: '', n: '' });
      var on = el('input', { type: 'checkbox', id: 'rv-on' }); on.checked = !!state.rvOn;
      var body = [el('label', { class: 'toggle', for: 'rv-on' }, el('span', { text: 'Show reviews on my page' }), on)];
      if (tyR && tyR.regulated) body.push(el('p', { class: 'warnline', text: 'Check your professional body’s advertising rules first. Many don’t allow testimonials at all.' }));
      rv.forEach(function (r, n) {
        var tx = el('textarea', { id: 'rv-t-' + n, placeholder: '[Your customer’s words here]', 'aria-label': 'Review ' + (n + 1) }); tx.value = r.t || '';
        var nm = el('input', { type: 'text', id: 'rv-n-' + n, placeholder: '[Customer’s first name]', 'aria-label': 'Customer’s first name ' + (n + 1) }); nm.value = r.n || '';
        rows.push([tx, nm]); body.push(el('div', { class: 'rv-edit' }, el('p', { class: 'lbl', text: 'Review ' + (n + 1) }), tx, nm));
      });
      body.push(el('p', { class: 'rights', id: 'reviews-rule', text: 'Only add real reviews from real customers.' }));
      sheet('Customer reviews', body, function () {
        commit(function () {
          state.rvOn = on.checked;
          state.rv = rows.map(function (x) { return { t: x[0].value.trim().slice(0, 600), n: x[1].value.trim().slice(0, 60) }; }).filter(function (x) { return x.t; });
        });
      });
    } else if (what === 'bt') {
      var cur = state.bt;
      var close = sheet('Business type', [el('p', { class: 'note', text: 'Changes the starter picture, section names and button words. Your own words stay.' }),
        typePicker(function (ty2, other) {
          close();
          commit(function () {
            state.bt = ty2.id; state.btl = ty2.id === 'other' ? (other || '') : '';
            if (!state.f.services) state.f.services = (ty2.services || []).join('\n');
            if (ty2.reviewsOff && !(state.rv && state.rv.length)) state.rvOn = false;
          });
        }, cur)], null);
    } else if (what === 'colour') {
      var sw = el('div', { class: 'swatches' }, PAL.map(function (p) {
        return el('button', { type: 'button', class: 'swatch', 'aria-pressed': String(state.c === p.id), style: 'background:' + p.accent + ';color:' + p.accentText,
          onclick: function () { sheetRoot.innerHTML = ''; commit(function () { state.c = p.id; }); } }, p.name);
      }));
      sheet('Pick your colours', sw, null);
    } else if (what.indexOf('photo:') === 0) {
      var i = +what.slice(6), pbody;
      var rm = state.p[i] ? btn('Remove my photo (show the sample picture)', function () { sheetRoot.innerHTML = ''; commit(function () { removeSlot(i); }); }, 'danger', { id: 'photo-remove' }) : null;
      if (canUpload()) {
        pbody = [el('p', { text: 'Add a photo from your camera or gallery. It is saved online, so the link you share can show it.' }), photoControl(i), rm];
      } else {
        pbody = [el('p', { id: 'photo-signin-prompt', text: 'Sign in to save your photos online, so the link you share can show them.' }),
          btn('Sign in', function () { sheetRoot.innerHTML = ''; openAux('signin'); }, 'primary', { id: 'photo-signin-btn' }),
          el('p', { class: 'note', text: 'Or add a photo on this phone only. It won’t show on your shared link.' }), photoControl(i, true), rm];
      }
      sheet('Change this photo', pbody, null);
    } else if (what === 'button') {
      var b = JSON.parse(JSON.stringify(state.b)), keepLabel = state.f.buttonLabel;
      var before = snapshot();
      sheet('Change the contact button', contactEditor(state.b, function () {}), function () {
        undoS.push(before); redoS = []; save(); render();
      });
      // contactEditor edits state live; Cancel restores
      var cancel = sheetRoot.querySelector('.sheet .row .btn');
      cancel.addEventListener('click', function () { state.b = b; state.f.buttonLabel = keepLabel; render(); });
    } else if (what === 'pay') {
      if (!isPro()) { openAux('plans'); return; }
      var inp = el('input', { type: 'url', id: 'pay-url', placeholder: 'https://buy.stripe.com/test_...', autocomplete: 'off', inputmode: 'url', 'aria-label': 'Your Stripe Payment Link' });
      inp.value = (state.pay && state.pay.url) || '';
      var lab = el('input', { type: 'text', id: 'pay-label', placeholder: 'Pay now' }); lab.value = state.f.payLabel || '';
      var msg = el('p', { role: 'alert', style: 'color:#A61B1B;font-weight:700' });
      sheet('Your Pay button', [
        el('p', {}, el('span', { class: 'testtag', text: 'TEST' }), ' Test only. No real money moves in this preview.'),
        el('label', { class: 'lbl', for: 'pay-url', text: 'Paste your Stripe Payment Link' }), inp,
        el('label', { class: 'lbl', for: 'pay-label', text: 'What should the button say?' }), lab, msg,
        el('p', { class: 'note', text: 'Only paste the link. Never paste passwords, keys or card numbers. We don’t keep any of those.' }),
        btn('How do I get my Payment Link?', function () { sheetRoot.innerHTML = ''; openAux('payhelp'); }),
        el('p', {}, el('a', { href: 'terms.html#cant-sell', text: 'What you can’t sell' })),
        btn('Remove the Pay button', function () { sheetRoot.innerHTML = ''; commit(function () { state.pay.url = ''; }); }, 'danger')
      ], function () {
        var c = payCheck(inp.value);
        if (!c.ok) { msg.textContent = c.msg || 'Please paste your test Payment Link.'; inp.value = ''; return false; }
        commit(function () { state.pay = { url: c.url }; state.f.payLabel = lab.value.trim(); });
      }, 'Save');
    }
  }

  /* ---------- link ---------- */
  function b64u(bytes) { var s = ''; for (var i = 0; i < bytes.length; i += 8192) s += String.fromCharCode.apply(null, bytes.subarray(i, i + 8192)); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); }
  function unb64u(s) { s = s.replace(/-/g, '+').replace(/_/g, '/'); while (s.length % 4) s += '='; var b = atob(s), a = new Uint8Array(b.length); for (var i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); return a; }
  async function pack(obj) {
    var raw = new TextEncoder().encode(JSON.stringify(obj));
    if (window.CompressionStream) {
      var cs = new Blob([raw]).stream().pipeThrough(new CompressionStream('deflate-raw'));
      return 'z' + b64u(new Uint8Array(await new Response(cs).arrayBuffer()));
    }
    return 'j' + b64u(raw);
  }
  async function unpack(s) {
    var kind = s[0], bytes = unb64u(s.slice(1));
    if (kind === 'z') { var ds = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate-raw')); bytes = new Uint8Array(await new Response(ds).arrayBuffer()); }
    return JSON.parse(new TextDecoder().decode(bytes));
  }
  function shareData() {
    var f = {}; for (var k in state.f) if (state.f[k]) f[k] = String(state.f[k]).slice(0, 2000);
    var d = { v: 1, id: state.id, t: state.t, c: state.c, f: f, b: { type: state.b.type, value: state.b.value || '' } };
    if (state.tr) d.tr = state.tr;
    if (state.bt) { d.bt = state.bt; if (state.btl) d.btl = String(state.btl).slice(0, 60); }
    if (state.rvOn) { d.rvOn = 1; var rv = (state.rv || []).filter(function (r) { return r && r.t; }).slice(0, 6).map(function (r) { return { t: String(r.t).slice(0, 600), n: String(r.n || '').slice(0, 60) }; }); if (rv.length) d.rv = rv; }
    var online = (state.p || []).slice(0, 4).map(function (u) { return PH && CFG.auth && PH.ownedPath(u, CFG.auth.supabaseUrl) ? u : ''; });
    while (online.length && !online[online.length - 1]) online.pop();
    if (online.length) d.p = online;
    if (isPro()) { d.pro = 1; if (state.pay && payCheck(state.pay.url).ok) d.pay = state.pay.url; }
    return d;
  }
  async function linkScreen() {
    if (!state.agreed) {
      var cb = el('input', { type: 'checkbox', id: 'agree', style: 'width:32px;height:32px' });
      var go = btn('Make my link', function () { if (!cb.checked) return; state.agreed = true; save(); render(); }, 'primary', { disabled: true });
      cb.addEventListener('change', function () { go.disabled = !cb.checked; });
      screen(el('h1', { text: 'Before you share' }), hint('get-my-link'),
        el('p', { text: 'Anyone with your link can see your page, so please check the rules first.' }),
        el('div', { class: 'plan' }, el('h2', { text: 'What you can’t sell or promote' }), banList(),
          el('p', {}, el('a', { href: 'terms.html#cant-sell', text: 'Read the full terms (draft)' }), ' · ', el('a', { href: 'privacy.html', text: 'Privacy notice (draft)' }))),
        el('label', { class: 'toggle', for: 'agree' }, el('span', { text: 'I agree to the terms and will only sell things I’m allowed to sell in Australia.' }), cb),
        go, btn('Back to my page', function () { state.s = 'edit'; save(); render(); }));
      return;
    }
    var code = await pack(shareData());
    var url = location.origin + location.pathname + '#s=' + code;
    var copyBtn = btn('Copy my link', function () {
      (navigator.clipboard ? navigator.clipboard.writeText(url) : Promise.reject()).then(function () { copyBtn.textContent = 'Copied ✓'; }, function () { prompt('Copy your link:', url); });
    }, 'primary');
    screen(el('h1', { text: 'Here’s your link' }), hint('get-my-link'),
      el('div', { class: 'linkbox', id: 'share-link', text: url }),
      copyBtn,
      navigator.share ? btn('Share my link', function () { navigator.share({ title: val('name'), url: url }).catch(function () {}); }) : null,
      el('a', { class: 'btn', href: url, target: '_blank', rel: 'noopener', id: 'open-link' }, 'Open my page like a visitor'),
      el('p', { text: 'Your link shows your words, colours, sample pictures and any photos you saved online. Photos added while signed out stay on this phone.' }),
      state.p.length ? el('div', { class: 'plan' }, el('h2', { text: 'Want to share your photos too?' }),
        el('p', { text: 'Save your page as one file with your photos inside. You can send that file to people, and it opens on any phone.' }),
        btn('Save my page with photos', downloadPage)) : null,
      el('p', { class: 'note', text: 'This is a preview. Your link is free and works without an account. If you change your page, get a new link.' }),
      btn('Back to my page', function () { state.s = 'edit'; save(); render(); }));
  }
  function banList() {
    return el('ul', {}, ['Crypto or digital coins and tokens', 'Trading signals, trading bots or copy-trading', 'Financial products or financial advice', 'Gambling or betting',
      'Adult content', 'Weapons', 'Scams or get-rich-quick schemes', 'Multi-level marketing (MLM)', 'Anything that needs a licence you don’t have',
      'Fake or copied goods, or other people’s brand names', 'Fake, paid-for or made-up reviews or testimonials, or awards, licences or memberships you don’t hold', 'Anything on Stripe’s restricted businesses list'].map(function (x) { return el('li', { text: x }); }));
  }
  async function downloadPage() {
    var site = renderSite(state, { edit: false, pro: isPro() }), imgs = site.querySelectorAll('img');
    for (var ii = 0; ii < imgs.length; ii++) {
      var src = imgs[ii].getAttribute('src');
      if (src && src.indexOf('data:') !== 0) { try { imgs[ii].setAttribute('src', await blobToDataUrl(await (await fetch(src)).blob())); } catch (e) {} }
    }
    var html = '<!doctype html><html lang="en-AU"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex">' +
      '<title></title><style>body{margin:0}' + SITE_CSS + '</style></head><body>' + site.outerHTML +
      (isPro() ? '' : '<p style="text-align:center;font:14px system-ui;padding:10px">Made with Easy Site Maker (working title), a preview from Makerman Services</p>') + '</body></html>';
    var doc = new DOMParser().parseFromString(html, 'text/html'); doc.title = val('name'); html = '<!doctype html>' + doc.documentElement.outerHTML;
    var a = el('a', { href: URL.createObjectURL(new Blob([html], { type: 'text/html' })), download: (val('name').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'my-page') + '.html' });
    document.body.appendChild(a); a.click(); a.remove();
  }

  /* ---------- viewer (someone opened a link) ---------- */
  async function viewer(code) {
    document.body.classList.add('viewing'); savedEl.textContent = ''; savedEl.className = 'saved';
    await manifestReady;
    var d;
    try { d = await unpack(code); } catch (e) { d = null; }
    var t = d && tplById(d.t);
    if (!t) { screen(el('div', { class: 'pad' }, el('h1', { text: 'This link doesn’t work' }), el('p', { text: 'Part of the link may be missing. Ask the person who sent it to send it again.' }), el('a', { class: 'btn primary', href: location.pathname, text: 'Make my own page' }))); return; }
    var blocked = [];
    try { var r = await fetch('blocked.json', { cache: 'no-store' }); if (r.ok) blocked = (await r.json()).ids || []; } catch (e) {}
    if (d.id && blocked.indexOf(String(d.id)) >= 0) {
      screen(el('div', { class: 'pad' }, el('h1', { text: 'This page has been turned off' }), el('p', { text: 'Makerman Services turned this page off because it broke the rules for what can be shared.' }), el('a', { href: 'terms.html#cant-sell', text: 'See the rules' })));
      return;
    }
    var f = {}; if (d.f && typeof d.f === 'object') Object.keys(t.defaults).concat(['payLabel'], EXTRA_KEYS).forEach(function (k) { if (typeof d.f[k] === 'string') f[k] = d.f[k].slice(0, 2000); });
    var st = { t: t.id, c: palById(d.c).id, f: f, b: { type: (d.b && CT[d.b.type]) ? d.b.type : 'none', value: d.b && typeof d.b.value === 'string' ? d.b.value.slice(0, 120) : '' }, p: [], tr: (typeof d.tr === 'string' && MAN && MAN.trades[d.tr]) ? d.tr : '', pay: { url: typeof d.pay === 'string' ? d.pay : '' } };
    if (typeof d.bt === 'string' && typeById(d.bt)) { st.bt = d.bt; if (typeof d.btl === 'string') st.btl = d.btl.slice(0, 60); }
    st.rvOn = d.rvOn === 1;
    st.rv = Array.isArray(d.rv) ? d.rv.slice(0, 6).filter(function (r) { return r && typeof r.t === 'string'; }).map(function (r) { return { t: r.t.slice(0, 600), n: typeof r.n === 'string' ? r.n.slice(0, 60) : '' }; }) : [];
    if (Array.isArray(d.p) && PH && CFG.auth) for (var pi = 0; pi < 4; pi++) st.p.push(PH.ownedPath(d.p[pi], CFG.auth.supabaseUrl) ? d.p[pi] : '');
    var pro = d.pro === 1;
    document.title = TIDY.tidyName(st.f.name || '') || (typeOf(st) ? typeOf(st).label : t.title);
    /* Fixed bottom stack: slim preview banner on top, the Call button under it (only when a phone number was given). */
    var callHref = st.b.type === 'call' ? contactHref(st.b) : '';
    var stack = (!pro || callHref) ? el('div', { class: 'vstack' },
      pro ? null : el('div', { class: 'viewer-bar' }, el('span', { text: 'A preview page made with Easy Site Maker (working title).' }), el('a', { href: location.pathname, text: 'Make my own' })),
      callHref ? el('a', { class: 'callnow', href: callHref }, icon('phone'), el('span', { text: 'Call ' + st.b.value })) : null) : null;
    if (stack) document.body.classList.add('has-vstack');
    screen(renderSite(st, { edit: false, pro: pro }),
      el('p', { class: 'pad note' }, 'Report a site: email makermanservices@gmail.com and quote page ', el('b', { text: String(d.id || '').replace(/[^a-f0-9]/g, '') }), '. We will take it down within 1 business day if it breaks the rules.'), stack);
    if (stack) requestAnimationFrame(function () { document.body.style.paddingBottom = stack.offsetHeight + 'px'; });
  }

  /* ---------- extra screens ---------- */
  function openAux(name) { aux = name; render(); }
  function back() { aux = null; render(); }
  function plansScreen() {
    var pay = CFG.pay || {};
    function upgrade(id, url, label) {
      if (!url || !PAY_RE.test(payLinkBase(url) || url)) return el('p', { class: 'note', text: 'The test checkout is not wired yet.' });
      if (!signedIn()) return el('button', { type: 'button', class: 'btn primary', id: id, onclick: function () { openAux('signin'); } }, 'Sign in to upgrade (TEST checkout — no real charge)');
      return el('a', { class: 'btn primary', href: withCheckoutParams(url), target: '_blank', rel: 'noopener noreferrer', id: id }, label);
    }
    var status = isPro() ? el('p', { id: 'pro-status', style: 'font-weight:800', text: 'Pro active until ' + (formatUntil(account.sub && account.sub.current_period_end) || 'the end of your paid period') }) : null;
    screen(el('h1', { text: 'Free and Pro plans' }), hint('', 'Free is enough to make a page and share your link. Pro adds extras. In this preview, the Upgrade checkout is TEST mode only: no real charge.'),
      el('p', { class: 'note', id: 'seller-identity', text: IDENT + ' · makermanservices@gmail.com' }),
      el('div', { class: 'plan' }, el('h2', { text: 'Free' }), el('p', { text: 'No cost' }),
        el('ul', {}, ['6 starting points', 'Tap to change words, colours and photos', 'Your free link to share', 'A small “Made with Easy Site Maker” note on your page'].map(function (x) { return el('li', { text: x }); }))),
      el('div', { class: 'plan' }, el('h2', {}, 'Pro ', el('span', { class: 'badge', text: 'Pro' })),
        status,
        el('ul', {}, ['A Pay button that uses your own Stripe Payment Link', 'Use your own web address', '6 more starting points (cafe menu, tradie quotes, salon, classes, home for sale, clubs)', 'No “Made with” note on your page'].map(function (x) { return el('li', { text: x }); })),
        el('div', { class: 'plan', id: 'pro-monthly' },
          el('p', { style: 'font-size:22px;font-weight:800', text: 'A$9 (AUD) per month' }),
          el('p', { style: 'font-weight:700', text: 'Renews automatically every month until you cancel.' }),
          el('p', { text: CANCEL_TEXT }),
          el('p', { class: 'note', text: ACL_TEXT }),
          upgrade('pro-test-checkout-monthly', pay.monthlyUrl, 'Upgrade (TEST checkout — A$9 (AUD) per month, no real charge)')),
        el('div', { class: 'plan', id: 'pro-yearly' },
          el('p', { style: 'font-size:22px;font-weight:800', text: 'A$79 (AUD) per year' }),
          el('p', { style: 'font-weight:700', text: 'Save A$29 a year compared with monthly' }),
          el('p', { style: 'font-weight:700', text: 'Renews automatically every year until you cancel.' }),
          el('p', { text: CANCEL_TEXT }),
          el('p', { class: 'note', text: ACL_TEXT }),
          upgrade('pro-test-checkout-yearly', pay.yearlyUrl, 'Upgrade (TEST checkout — A$79 (AUD) per year, no real charge)'))),
      el('p', { class: 'note', text: 'Nothing on this page is pre-ticked. Pro is only switched on after Stripe confirms your test payment.' }),
      el('p', {}, el('a', { href: 'terms.html', text: 'Terms (draft)' }), ' · ', el('a', { href: 'privacy.html', text: 'Privacy notice (draft)' })),
      btn('Back', back, 'primary'));
  }
  function payHelpScreen() {
    screen(el('h1', { text: 'How to get your Stripe Payment Link' }), el('p', {}, el('span', { class: 'testtag', text: 'TEST' }), ' In this preview, use a test link. No real money moves.'),
      hint('', 'A Payment Link is a web link from Stripe that opens a safe checkout page. Stripe takes the payment, not us.'),
      el('ol', { class: 'ol' }, [
        'Sign in to your own Stripe account on stripe.com (or make one; Stripe checks who you are).',
        'Turn on “Test mode” (the switch near the top). Your link will start with buy.stripe.com/test_.',
        'Go to Payment Links and tap “New”.',
        'Add what you’re selling and its price.',
        'Tap “Create link”, then “Copy”.',
        'Come back here, tap your Pay button, and paste the link.'
      ].map(function (x) { return el('li', { text: x }); })),
      el('div', { class: 'plan' }, el('h2', { text: 'Keep safe' }), el('ul', {}, [
        'Only ever paste the link. Never paste keys, passwords or card numbers.',
        'You are the seller: you set the price, handle GST, receipts, refunds and support.',
        'Your buyers keep their rights under the Australian Consumer Law. Never say “no refunds”.'
      ].map(function (x) { return el('li', { text: x }); }))),
      el('div', { class: 'plan', id: 'cant-sell' }, el('h2', { text: 'What you can’t sell' }), banList()),
      btn('Back', back, 'primary'));
  }
  function domainScreen() {
    var host = CFG.freeHostName || location.host;
    screen(el('h1', { text: 'Use your own web address' }), hint('', 'Your free link works now and costs nothing. This screen is for later, if you buy your own name like samscakes.com.au.'),
      !isPro() ? el('p', {}, el('span', { class: 'badge', text: 'Pro' }), ' This is a Pro extra. In this preview these are steps to read only.') : null,
      el('h2', { text: 'What you need' }),
      el('ul', {}, [el('li', { text: 'A web address you already own, bought from a company like a name seller (for .com.au you need an ABN).' }), el('li', { text: 'Your sign-in for that company’s website.' })]),
      el('h2', { text: 'The steps' }),
      el('ol', { class: 'ol' }, [
        'Sign in where you bought your web address.',
        'Find the page called “DNS” or “Manage DNS”. DNS is just the address book that tells phones where your page lives.',
        'Add a new line (they call it a “record”). Choose the type “CNAME”. A CNAME says “this name is another name for that one”.',
        'In “Name” or “Host”, type www. In “Value” or “Points to”, type ' + host + '.',
        'If you want it to work without the www, the company may ask for an “A record” instead. An A record points your name at a number address. We’ll show you that number when this is switched on.',
        'Save. It can take from a few minutes to a day to start working.',
        'Come back here and tap “Check my address”. (Not switched on in this preview.)'
      ].map(function (x) { return el('li', { text: x }); })),
      el('table', { class: 'dns' }, el('tr', {}, el('th', { text: 'Type' }), el('th', { text: 'Name' }), el('th', { text: 'Points to' })),
        el('tr', {}, el('td', { text: 'CNAME' }), el('td', { text: 'www' }), el('td', { text: host }))),
      el('p', { class: 'note', text: 'Only use a name you own and that isn’t someone else’s brand.' }),
      btn('Check my address (coming later)', function () {}, '', { disabled: true }),
      btn('Back', back, 'primary'));
  }
  function signinScreen(mode) {
    mode = mode || 'login';
    var on = CFG.auth && CFG.auth.enabled && CFG.auth.supabaseUrl && CFG.auth.supabaseAnonKey;
    var em = el('input', { type: 'email', id: 'su-email', autocomplete: 'email', placeholder: 'you@example.com' });
    var pwAttrs = { type: 'password', id: 'su-pass', autocomplete: mode === 'create' ? 'new-password' : 'current-password', style: 'width:100%;min-height:56px;font:inherit;padding:12px;border:2px solid #5F6670;border-radius:12px' };
    if (!on) pwAttrs.disabled = true;
    var pw = el('input', pwAttrs);
    var agree = el('input', { type: 'checkbox', id: 'su-agree', style: 'width:32px;height:32px' });
    var msg = el('p', { role: 'alert', id: 'su-msg', style: 'font-weight:700' });
    async function go() {
      msg.textContent = '';
      if (mode === 'create' && !agree.checked) { msg.textContent = 'Please tick that you agree to the terms and privacy notice first.'; return; }
      if (!on) { msg.textContent = 'Preview only: sign-in isn’t switched on yet, so nothing was made or sent.'; return; }
      try {
        var ep = mode === 'create' ? '/auth/v1/signup' : '/auth/v1/token?grant_type=password';
        var r = await fetch(CFG.auth.supabaseUrl.replace(/\/$/, '') + ep, { method: 'POST', headers: { 'Content-Type': 'application/json', apikey: CFG.auth.supabaseAnonKey },
          body: JSON.stringify({ email: em.value.trim(), password: pw.value }) });
        var j = await r.json().catch(function () { return {}; });
        if (!r.ok) { msg.textContent = (j.msg || j.error_description || j.message || 'That didn’t work. Please check and try again.'); return; }
        var user = j.user || {};
        account.email = user.email || em.value.trim();
        account.token = j.access_token || null;
        account.userId = user.id || jwtSub(j.access_token);
        pw.value = '';
        await refreshSub();
        openAux('account');
      } catch (e) { msg.textContent = 'Couldn’t reach sign-in. Please try again.'; }
    }
    screen(el('h1', { text: mode === 'create' ? 'Create an account' : 'Sign in' }),
      on ? null : el('p', {}, el('span', { class: 'testtag', text: 'PREVIEW' }), ' Sign-in isn’t switched on yet. You don’t need an account to make a page or get your link.'),
      hint('', 'Use your email and a password. We won’t send you any emails.'),
      el('label', { class: 'lbl', for: 'su-email', text: 'Your email' }), em,
      el('label', { class: 'lbl', for: 'su-pass', text: mode === 'create' ? 'Make a password (at least 8 letters or numbers)' : 'Your password' }), pw,
      on ? null : el('p', { class: 'note', id: 'su-pass-off', text: "Sign-in isn't switched on in this preview yet." }),
      mode === 'create' ? el('p', { class: 'note', id: 'su-signup-off', text: "New accounts aren't open in this preview. If you have a test account, sign in instead." }) : el('p', { class: 'note', id: 'su-signin-on', text: "This is a test sign-in. We won't send you any emails." }),
      msg,
      mode === 'create' ? btn('Create my account', function () { msg.textContent = "New accounts aren't open in this preview."; }, '', { disabled: true, id: 'su-create-off' }) : btn('Sign in', go, 'primary'),
      mode === 'create' ? btn('I already have an account', function () { signinScreen('login'); }) : btn('New accounts are not open in this preview', function () { signinScreen('create'); }),
      mode === 'login' ? (CFG.auth && CFG.auth.resetEmails ? btn('Forgot my password', function () { msg.textContent = 'Password reset is coming later.'; }) :
        el('p', { class: 'note', text: 'Forgot your password? We can’t send reset emails in this preview. Contact makermanservices@gmail.com for help.' })) : null,
      el('p', { class: 'note', text: IDENT + ' · makermanservices@gmail.com' }),
      btn('Back', back));
  }
  function accountScreen() {
    var until = formatUntil(account.sub && account.sub.current_period_end);
    screen(el('h1', { text: 'My account' }), hint('', 'To cancel, email makermanservices@gmail.com and we\u2019ll cancel within 1 business day.'),
      el('p', { class: 'note', text: IDENT + ' · makermanservices@gmail.com' }),
      el('p', { text: account.email ? 'Signed in as ' + account.email : 'Not signed in (preview).' }),
      el('div', { class: 'plan' },
        el('h2', { id: 'account-plan', text: 'My plan: ' + (isPro() ? 'Pro' : 'Free') }),
        isPro() ? el('p', { id: 'pro-status', style: 'font-weight:800', text: 'Pro active until ' + (until || 'the end of your paid period') }) : el('p', { text: 'Pro is only switched on after Stripe confirms a test payment.' }),
        el('p', { text: CANCEL_TEXT }),
        el('p', { class: 'note', text: ACL_TEXT }),
        btn('See plans', function () { openAux('plans'); })),
      btn('Sign out', function () { account = {}; saveAccount(); back(); }),
      btn('Back', back, 'primary'));
  }
  function paidScreen() {
    var until = formatUntil(account.sub && account.sub.current_period_end);
    var amount = account.sub && account.sub.amount_total != null ? ('A$' + (account.sub.amount_total / 100).toFixed(2) + ' (' + String(account.sub.currency || 'AUD').toUpperCase() + ')') : '';
    var receipt = account.sub && account.sub.receipt_url;
    screen(el('h1', { text: 'Payment received' }),
      el('p', { class: 'note', text: IDENT + ' · makermanservices@gmail.com' }),
      hint('', 'This is a TEST checkout. No real charge. We do not send emails. Please keep your receipt from this page.'),
      isPro()
        ? el('div', { class: 'plan', id: 'receipt-summary' },
            el('h2', { text: 'Your receipt' }),
            el('p', { text: 'Plan: Pro ' + ((account.sub && account.sub.plan) || '') }),
            amount ? el('p', { text: 'Amount: ' + amount }) : null,
            el('p', { id: 'pro-status', text: 'Pro active until ' + (until || 'the end of your paid period') }),
            receipt ? el('p', {}, el('a', { href: receipt, target: '_blank', rel: 'noopener noreferrer', id: 'stripe-receipt-link', text: "Open Stripe's receipt" })) : el('p', { class: 'note', text: "If you still have Stripe's checkout page open, that page also has your receipt." }))
        : el('p', { id: 'payment-pending', text: 'We are confirming your payment. Pro will switch on once Stripe has told us it succeeded. You can refresh this page in a moment.' }),
      el('p', { text: CANCEL_TEXT }),
      el('p', { class: 'note', text: ACL_TEXT }),
      btn('Back to my page', function () { history.replaceState({}, '', location.pathname); aux = null; render(); }, 'primary'));
  }

  /* ---------- router ---------- */
  function render() {
    sheetRoot.innerHTML = '';
    if (aux) {
      ({ plans: plansScreen, payhelp: payHelpScreen, domain: domainScreen, signin: signinScreen, account: accountScreen, paid: paidScreen })[aux]();
      return;
    }
    if (!state) { startScreen(); return; }
    if (state.s && state.s[0] === 'q') { questionScreen(+state.s.slice(1)); return; }
    if (state.s === 'link') { linkScreen(); return; }
    state.s = 'edit'; editScreen();
  }
  function boot() { manifestReady.then(boot2, boot2); }
  function boot2() {
    var h = location.hash;
    if (h.indexOf('#s=') === 0) { viewer(h.slice(3)); return; }
    document.body.classList.remove('viewing'); document.body.classList.remove('has-vstack'); document.body.style.paddingBottom = '';
    account = loadJSON(ACCT) || {};
    if ('pro' in account) delete account.pro;
    var saved = loadJSON(KEY);
    state = (saved && saved.t && tplById(saved.t)) ? saved : null;
    if (state && !state.s) state.s = 'edit';
    if (state) showSaved('Saved ✓');
    aux = null;
    if (!state || state.s === 'start') state = null;
    var paid = new URLSearchParams(location.search).get('paid') === '1' || h === '#paid';
    if (paid) aux = 'paid';
    var go = function () { render(); };
    if (signedIn() || paid) refreshSub().then(go, go);
    else go();
  }
  window.addEventListener('hashchange', boot);
  document.addEventListener('keydown', function (e) {
    if (!state || aux || state.s !== 'edit' || sheetRoot.firstChild) return;
    if ((e.ctrlKey || e.metaKey) && e.key === 'z') { e.preventDefault(); e.shiftKey ? redo() : undo(); }
  });
  boot();
})();
