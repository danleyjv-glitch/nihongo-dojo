// Nihongo dojo, romaji edition: learn to speak and understand Japanese, written only in English letters.
// Japanese script stays hidden in the data; it is used only so the voice can speak and speech can be checked.
{
'use strict';
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
const pick = a => a[Math.random() * a.length | 0];
const pct = (a, b) => b ? Math.round(100 * a / b) : 0;
const MIN = 6e4, DAY = 864e5;
const dkey = (d = new Date()) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
const K = window.KANA, A = window.ADAPT;
const SPK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9H4z" fill="currentColor" stroke="none"/><path d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12"/></svg>';
const MIC = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3" fill="currentColor" stroke="none"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg>';
const spk = (jp, label = 'Play audio') => `<button class="icon ghost" data-say="${esc(jp)}" aria-label="${label}" data-need="voice">${SPK}</button>`;
const HAS_JP = /[぀-ヿ㐀-鿿]/, HAS_KANJI = /[㐀-鿿]/;

// Answers are compared through kana, so "shi"/"si", "tsu"/"tu", "ou"/"ō" and "wa"/"ha" all count as the same.
const clean = s => String(s || '').toLowerCase().replace(/[āâ]/g, 'aa').replace(/[īî]/g, 'ii').replace(/[ūû]/g, 'uu').replace(/[ēê]/g, 'ee').replace(/[ōô]/g, 'ou');
const norm2 = s => K.norm(K.romajiToKana(clean(s).trim(), true)).replace(/は/g, 'わ').replace(/を/g, 'お').replace(/へ/g, 'え').replace(/ぢ/g, 'じ').replace(/づ/g, 'ず');
function sim(a, b) {
  if (!a && !b) return 1; if (!a || !b) return 0;
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    for (let j = 1; j <= b.length; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    prev = cur;
  }
  return 1 - prev[b.length] / Math.max(a.length, b.length);
}
// How close a spoken (Japanese-script) answer is to the target.
const spokenScore = (heard, jp, kana) => Math.round(100 * Math.max(
  sim(norm2(heard), norm2(kana || jp)),
  sim(K.toHira(heard).replace(/[\s。、！？!?.,]/g, ''), K.toHira(jp).replace(/[\s。、！？!?.,]/g, ''))));
// Show what speech recognition heard, in romaji when it came back as kana.
const heardText = t => !HAS_JP.test(t) ? t : HAS_KANJI.test(t) ? '' : K.kanaToRomaji(t);

// ---------- items ----------
const ITEMS = {}, IDS = [];
WORDS.forEach(w => { const id = 'w:' + w[0] + '|' + w[1]; ITEMS[id] = { id, r: w[0], m: w[1], c: w[2], lv: w[3], k: w[4], w: w[5] }; IDS.push(id); });
const LESSON = Object.fromEntries(LESSONS.map((g, i) => [g.id, { ...g, n: i + 1 }]));
const romFs = r => r.length <= 9 ? '' : r.length <= 15 ? 'font-size:clamp(34px,6.5vw,60px)' : 'font-size:clamp(26px,5vw,42px)';

// ---------- storage & profiles ----------
const LS = {
  get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { } },
  del(k) { try { localStorage.removeItem(k); } catch { } },
};
const LVN = { 5: 'Beginner', 4: 'Elementary', 3: 'Intermediate' }, lvName = l => LVN[String(l).replace('N', '')] || l;
// ---- hover (or tap) a romaji word to see its meaning ----
const PART = { wa: 'topic marker', ga: 'subject marker', o: 'object marker', wo: 'object marker', ni: 'to / at / in', de: 'at / by / with', e: 'to (direction)', to: 'and / with', mo: 'also / too', no: "'s / of", ka: 'question marker', ne: "right? / isn't it", yo: '(emphasis)', kara: 'from / because', made: 'until / as far as', desu: 'is / am / are', deshita: 'was / were', ja: '(not)', arimasen: 'is not', masu: '(polite ending)', imasu: 'is (there) / is ...-ing', imashita: 'was (there) / was ...-ing', imasen: 'is not (there)' };
let GLD;
function glossDict() {
  if (GLD) return GLD;
  const norm = r => r.toLowerCase().replace(/[^a-z' ]/g, ' ').split(/\s+/).filter(Boolean);
  const stems = r => /suru$/.test(r) ? [r.slice(0, -4) + 'shi'] : r === 'kuru' ? ['ki'] : /tsu$/.test(r) ? [r.slice(0, -3) + 'chi'] : /su$/.test(r) ? [r.slice(0, -2) + 'shi'] : /ru$/.test(r) ? [r.slice(0, -2), r.slice(0, -2) + 'ri'] : [r.slice(0, -1) + 'i'];
  const teForm = r => r === 'iku' ? 'itte' : /suru$/.test(r) ? r.slice(0, -4) + 'shite' : r === 'kuru' ? 'kite' : /(iru|eru)$/.test(r) ? r.slice(0, -2) + 'te'
    : /(u|tsu|ru)$/.test(r) && !/(mu|bu|nu|ku|gu|su)$/.test(r) ? r.replace(/(tsu|ru|u)$/, 'tte') : /(mu|bu|nu)$/.test(r) ? r.slice(0, -2) + 'nde'
    : /ku$/.test(r) ? r.slice(0, -2) + 'ite' : /gu$/.test(r) ? r.slice(0, -2) + 'ide' : /su$/.test(r) ? r.slice(0, -2) + 'shite' : null;
  GLD = { one: new Map(), multi: [], verb: [] };
  IDS.forEach(id => {
    const it = ITEMS[id], t = norm(it.r);
    if (t.length > 1) { GLD.multi.push([t, it.m]); if (t.length === 2 && t[1] === 'suru') GLD.verb.push([t[0] + 'shi', it.m]); }
    else if (t.length) {
      if (!GLD.one.has(t[0])) GLD.one.set(t[0], it.m);
      if (it.c === 'verbs') { stems(t[0]).forEach(st => st.length > 1 && GLD.verb.push([st + 'mas', it.m])); const te = teForm(t[0]); if (te && te.length > 3) GLD.verb.push([te, it.m]); }
    }
  });
  GLD.multi.sort((a, b) => b[0].length - a[0].length);
  GLD.verb.sort((a, b) => b[0].length - a[0].length);
  return GLD;
}
const tip = (w, m) => `<span class="gl" tabindex="0" data-m="${esc(m)}">${esc(w)}</span>`;
function gloss(text) {
  const D = glossDict(), p = String(text ?? '').split(/([A-Za-z']+)/);
  let out = '';
  for (let i = 0; i < p.length;) {
    if (i % 2 === 0) { out += esc(p[i]); i++; continue; }
    const hit = D.multi.find(([t]) => t.every((w, k) => (p[i + 2 * k] || '').toLowerCase() === w && (k === 0 || /^\s+$/.test(p[i + 2 * k - 1]))));
    if (hit) { const end = i + 2 * (hit[0].length - 1); out += tip(p.slice(i, end + 1).join(''), hit[1]); i = end + 1; continue; }
    const w = p[i].toLowerCase(), m = D.one.get(w) || D.verb.find(([st]) => w.startsWith(st))?.[1] || PART[w];
    out += m ? tip(p[i], m) : esc(p[i]); i++;
  }
  return out;
}
// Phones have no hover: a tap shows the meaning instead (and doesn't also press the sentence under it).
document.addEventListener('click', e => {
  const g = e.target.closest?.('.gl');
  document.querySelectorAll('.gl.on').forEach(x => x !== g && x.classList.remove('on'));
  if (g && !matchMedia('(hover: hover)').matches) { g.classList.toggle('on'); e.stopPropagation(); e.preventDefault(); }
}, true);
const DEF = { newPerDay: 10, goal: 60, voice: 'auto', rate: 0.9, auto: true, adapt: true, tutor: 'quick', tlvl: 'N5' };
const blank = name => ({ v: 1, name, t: Date.now(), xp: 0, days: {}, srs: {}, gram: {}, read: {}, rv: { n: 0, ok: 0 }, tutorN: 0, gen: [], set: { ...DEF } });
function fix(s) {
  s.set = { ...DEF, ...(s.set || {}) };
  for (const k of ['days', 'srs', 'gram', 'read', 'sk', 'q', 'dlg', 'vf']) s[k] = s[k] || {};
  s.ear = typeof s.ear === 'number' ? s.ear : 1; // listening level
  s.rv = s.rv || { n: 0, ok: 0 }; s.gen = s.gen || []; s.xp = s.xp || 0; s.tutorN = s.tutorN || 0;
  return s;
}
let profiles = LS.get('rj.profiles') || [];
let pid = LS.get('rj.active');
let S = null;
function loadProfile(id) {
  pid = id; LS.set('rj.active', id);
  const p = profiles.find(p => p.id === id);
  S = fix(LS.get('rj.p.' + id) || blank(p?.name || 'Learner'));
  hdr();
}
function save() { if (!S) return; S.t = Date.now(); LS.set('rj.p.' + pid, S); queueCloud(); }
function newProfile(name) {
  const id = 'p' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  profiles.push({ id, name }); LS.set('rj.profiles', profiles);
  LS.set('rj.p.' + id, blank(name));
  return id;
}

// ---------- cloud sync (per signed-in person, one document per profile) ----------
let db = null, uid = null, cloudOK = false, cloudTimer = 0, chain = Promise.resolve();
let cloudWhere = 'your Claude account', colBase = () => 'data/romaji/' + uid;
const col = () => colBase();
const setSync = t => { $('#syncState').textContent = t; };
function queueCloud() { if (!cloudOK) return; clearTimeout(cloudTimer); cloudTimer = setTimeout(() => pushProfile(pid), 2500); }
function pushProfile(id) {
  if (!cloudOK || !id) return;
  const s = id === pid ? S : LS.get('rj.p.' + id); if (!s) return;
  const data = { name: s.name, s: JSON.stringify(s), t: s.t || Date.now() };
  chain = chain.then(() => db.doc(col() + '/' + id).set(data))
    .then(() => { setSync('Synced to ' + cloudWhere + '.'); if (id === pid && typeof pushSummary === 'function') pushSummary(); }, () => setSync('Cloud sync failed; progress is saved in this browser.'));
}
async function initCloud(attempt = 0) {
  try {
    const [d, u] = await Promise.all([claude.use('db'), claude.use('user')]);
    if (!d || !u) return;
    const id = await u.id(); if (!id) return;
    await syncWith(d, id, attempt);
  } catch { /* stay local */ }
}
// Merge this browser's profiles with the cloud copy: the newer copy of each profile wins.
async function syncWith(d, id, attempt = 0, retry = () => initCloud(attempt + 1)) {
  try {
    uid = id; db = d;
    const snap = await db.collection(col()).get();
    if (snap.metadata && snap.metadata.fromCache) { if (attempt < 2) setTimeout(retry, 5000); return; }
    const cloudT = {}; let reloadActive = false;
    for (const doc of snap.docs) {
      const id = doc.id ?? doc.ref?.id; const c = doc.data();
      if (!id || !c || typeof c.s !== 'string') continue;
      cloudT[id] = c.t || 0;
      if (!profiles.find(p => p.id === id)) profiles.push({ id, name: String(c.name || 'Learner') });
      const local = LS.get('rj.p.' + id);
      if (!local || (c.t || 0) > (local.t || 0)) {
        try { LS.set('rj.p.' + id, JSON.parse(c.s)); if (id === pid) reloadActive = true; } catch { }
      }
    }
    LS.set('rj.profiles', profiles);
    cloudOK = true;
    for (const p of profiles) { const l = LS.get('rj.p.' + p.id); if (l && (!(p.id in cloudT) || (l.t || 0) > cloudT[p.id])) pushProfile(p.id); }
    if (!S && profiles.length) { loadProfile(profiles[0].id); if ($('#dlg').open) $('#dlg').close(); route(); }
    else if (reloadActive) { loadProfile(pid); route(); }
    setSync('Synced to ' + cloudWhere + '.');
  } catch { setSync('Cloud sync failed; progress is saved in this browser.'); }
}

// ---------- accounts (Firebase): Google, email + password, guest; unique usernames; admin ----------
const FB_CFG = { apiKey: 'AIzaSyCFcp3TlqcyiUXWY0KCwDSKJUI8NcYNKRQ', authDomain: 'nihongo-dojo-1.firebaseapp.com', projectId: 'nihongo-dojo-1', storageBucket: 'nihongo-dojo-1.firebasestorage.app', messagingSenderId: '205920348028', appId: '1:205920348028:web:5b2be04ba66a022d4e66f9' };
const ADMIN_EMAIL = 'danleyjv@gmail.com';
const RESERVED = ['admin', 'administrator', 'moderator', 'support', 'nihongo', 'nihongodojo', 'dojo', 'guest', 'system', 'root'];
let fbAuth = null, fbUser = null, acct = null, fs = null;
const isGuest = () => !!LS.get('rj.guest');
const usesPassword = u => !!u && u.providerData.some(p => p.providerId === 'password');
const isAdmin = () => !!fbUser && fbUser.emailVerified && (fbUser.email || '').toLowerCase() === ADMIN_EMAIL;
const unameOK = n => /^[A-Za-z0-9_-]{3,20}$/.test(n);
const AUTH_MSG = {
  'auth/email-already-in-use': 'There is already an account with that email. Sign in instead.',
  'auth/invalid-email': 'That email address doesn\'t look right.',
  'auth/weak-password': 'Use a password of at least 6 characters.',
  'auth/invalid-credential': 'Wrong email or password.', 'auth/wrong-password': 'Wrong email or password.', 'auth/user-not-found': 'Wrong email or password.',
  'auth/too-many-requests': 'Too many tries. Wait a few minutes and try again.',
  'auth/network-request-failed': 'No connection. Check your internet and try again.',
  'auth/popup-blocked': 'Your browser blocked the sign-in window. Allow pop-ups for this site and try again.',
};
const authMsg = e => AUTH_MSG[e?.code] || 'Something went wrong. Please try again.';

function initFirebase() {
  if (!window.firebase || fbAuth) return;
  try { firebase.initializeApp(FB_CFG); fbAuth = firebase.auth(); fs = firebase.firestore(); }
  catch { fbAuth = null; return; }
  fbAuth.onAuthStateChanged(u => {
    fbUser = u; acct = null; navAdmin();
    if (u) afterAuth(u);
    else {
      cloudOK = false; uid = null; setSync('');
      if (S) { if (!isGuest()) LS.set('rj.guest', 1); } // used the app before accounts existed: keep going as a guest
      else loginDlg();
    }
    acctUI();
  });
}

// Signed in: verified email first, then the account record and a username, then sync.
async function afterAuth(u) {
  if (usesPassword(u) && !u.emailVerified) return verifyDlg(u);
  const ref = fs.doc('users/' + u.uid);
  try {
    const snap = await ref.get();
    acct = snap.exists ? snap.data() : {};
    const base = { email: u.email || '', provider: u.providerData[0]?.providerId || 'password', last: firebase.firestore.FieldValue.serverTimestamp() };
    await ref.set(snap.exists ? base : { ...base, created: firebase.firestore.FieldValue.serverTimestamp() }, { merge: true });
  } catch { setSync('Couldn\'t reach your account. Progress is saved in this browser.'); return; }
  if (!acct.username) return usernameDlg(u);
  startSync(u);
}
async function startSync(u) {
  cloudWhere = 'your account'; colBase = () => 'users/' + uid + '/profiles';
  const was = S;
  await syncWith(fs, u.uid, 0, () => startSync(u));
  if (!S) { loadProfile(newProfile(acct.username)); save(); }
  LS.del('rj.guest');
  if ($('#dlg').open && $('#dlgBody [data-gate]')) closeDlg();
  navAdmin(); acctUI(); hdr();
  if (S !== was || cur === 'admin') route(); // redraw only if the profile changed, so a page in use isn't reset
}

function gateDlg(html, bind, skip = false) { openDlg(`<div class="in" data-gate${skip ? ' data-skip' : ''}>${html}</div>`, bind); }
function loginDlg(mode = '') {
  const back = `<button class="ghost sm" data-back style="margin-top:10px">Back</button>`;
  if (mode === 'signup' || mode === 'signin') {
    const up = mode === 'signup';
    return gateDlg(`<h2>${up ? 'Create an account' : 'Sign in with email'}</h2>
      <form id="ef"><label class="field"><span>Email</span><input id="em" type="email" required autocomplete="email"></label>
      <label class="field"><span>Password${up ? ' (at least 6 characters)' : ''}</span><input id="pw" type="password" required minlength="6" autocomplete="${up ? 'new-password' : 'current-password'}"></label>
      <p class="small badt hidden" id="eerr"></p>
      <button class="pri" style="width:100%">${up ? 'Create account' : 'Sign in'}</button></form>
      <div class="row" style="justify-content:space-between;margin-top:8px">${up ? '<button class="ghost sm" data-to="signin">I already have an account</button>' : '<button class="ghost sm" data-to="signup">Create an account</button><button class="ghost sm" id="forgot">Forgot password?</button>'}</div>${back}`, root => {
      const err = t => { const el = $('#eerr', root); el.textContent = t; el.classList.toggle('hidden', !t); };
      setTimeout(() => $('#em', root).focus(), 50);
      $('[data-back]', root).onclick = () => loginDlg();
      root.querySelectorAll('[data-to]').forEach(b => b.onclick = () => loginDlg(b.dataset.to));
      $('#ef', root).onsubmit = async e => {
        e.preventDefault(); err('');
        const em = $('#em', root).value.trim(), pw = $('#pw', root).value, btn = $('#ef button', root);
        btn.disabled = true;
        try {
          if (up) { const c = await fbAuth.createUserWithEmailAndPassword(em, pw); await c.user.sendEmailVerification(); verifyDlg(c.user); }
          else await fbAuth.signInWithEmailAndPassword(em, pw);
        } catch (x) { err(authMsg(x)); btn.disabled = false; }
      };
      const f = $('#forgot', root);
      if (f) f.onclick = async () => {
        const em = $('#em', root).value.trim(); if (!em) { err('Type your email above first.'); return; }
        try { await fbAuth.sendPasswordResetEmail(em); err(''); toast('If that email has an account, a reset link is on its way.'); }
        catch (x) { err(authMsg(x)); }
      };
    });
  }
  gateDlg(`<div style="text-align:center">
      <div class="jp" style="font-size:56px;color:var(--shu);line-height:1">youkoso!</div>
      <p class="mut" style="margin:4px 0 0">(welcome)</p>
      <h2 style="margin-top:12px">Welcome to the dojo</h2>
      <p class="mut">Learn to speak and understand Japanese, all in English letters. Sign in to keep your progress on every device.</p></div>
    <div style="display:grid;gap:10px;margin-top:14px">
      <button class="pri" id="lg">Sign in with Google</button>
      <button class="sec" data-to="signup">Create an account</button>
      <button class="ghost" data-to="signin">Sign in with email</button>
      ${S ? '' : '<button class="ghost" id="guest">Continue as guest</button>'}</div>
    <p class="small mut" style="margin-top:10px">${S ? 'Your progress on this device comes with you when you sign in.' : 'As a guest, progress stays in this browser only. You can create an account later and keep it.'}</p>`, root => {
    $('#lg', root).onclick = signInGoogle;
    root.querySelectorAll('[data-to]').forEach(b => b.onclick = () => loginDlg(b.dataset.to));
    const g = $('#guest', root); if (g) g.onclick = () => { LS.set('rj.guest', 1); onboard(); };
  }, !!S);
}
function signInGoogle() {
  if (!fbAuth) { toast('Sign-in isn\'t available right now.'); return; }
  const prov = new firebase.auth.GoogleAuthProvider(); prov.setCustomParameters({ prompt: 'select_account' });
  fbAuth.signInWithPopup(prov).catch(e => { if (!/popup-closed|cancelled-popup/.test(e?.code || '')) toast(authMsg(e)); });
}
function verifyDlg(u) {
  gateDlg(`<h2>Check your email</h2>
    <p>We sent a link to <b>${esc(u.email)}</b>. Open it to verify your account, then come back here.</p>
    <p class="small mut">Can't find it? Look in your spam folder.</p>
    <p class="small badt hidden" id="verr"></p>
    <div style="display:grid;gap:10px;margin-top:12px">
      <button class="pri" id="vdone">I've verified my email</button>
      <button class="sec" id="vagain">Send the email again</button>
      <button class="ghost" id="vout">Use a different account</button></div>`, root => {
    const err = t => { const el = $('#verr', root); el.textContent = t; el.classList.toggle('hidden', !t); };
    $('#vdone', root).onclick = async () => {
      try { await u.reload(); if (!fbAuth.currentUser.emailVerified) { err('Not verified yet. Open the link in the email first.'); return; }
        await fbAuth.currentUser.getIdToken(true); fbUser = fbAuth.currentUser; afterAuth(fbUser);
      } catch (x) { err(authMsg(x)); }
    };
    $('#vagain', root).onclick = () => u.sendEmailVerification().then(() => toast('Sent. Check your inbox.'), x => err(authMsg(x)));
    $('#vout', root).onclick = () => fbAuth.signOut();
  });
}
function usernameDlg(u) {
  gateDlg(`<h2>Pick a username</h2>
    <p class="mut">This is the name other learners see. 3 to 20 letters, numbers, - or _.</p>
    <form id="uf"><label class="field"><span>Username</span><input id="un" required maxlength="20" autocomplete="username" autocapitalize="off" spellcheck="false"></label>
    <p class="small" id="ust" style="min-height:1.4em"></p>
    <button class="pri" style="width:100%" id="ugo">Save username</button></form>
    <button class="ghost sm" id="uout" style="margin-top:10px">Sign out</button>`, root => {
    const inp = $('#un', root), st = $('#ust', root);
    const say = (t, ok) => { st.textContent = t; st.className = 'small ' + (ok ? 'okt' : ok === false ? 'badt' : 'mut'); };
    const suggest = (u.displayName || (u.email || '').split('@')[0]).replace(/[^A-Za-z0-9_-]/g, '').slice(0, 20);
    inp.value = suggest.length >= 3 ? suggest : '';
    let t = 0, seq = 0;
    const check = async (final = false) => {
      const n = inp.value.trim(), my = ++seq;
      if (!n) { say(''); return false; }
      if (!unameOK(n)) { say('Use 3 to 20 letters, numbers, - or _ (no spaces).', false); return false; }
      if (RESERVED.includes(n.toLowerCase()) && !isAdmin()) { say('That name is reserved. Try another.', false); return false; }
      say('Checking…');
      try { const d = await fs.doc('usernames/' + n.toLowerCase()).get(); if (my !== seq && !final) return false;
        if (d.exists && d.data().uid !== u.uid) { say('Taken. Try another.', false); return false; }
        say('Available!', true); return true;
      } catch { say('Couldn\'t check right now.', false); return false; }
    };
    inp.addEventListener('input', () => { clearTimeout(t); t = setTimeout(check, 350); });
    if (inp.value) check();
    setTimeout(() => inp.focus(), 50);
    $('#uout', root).onclick = () => fbAuth.signOut();
    $('#uf', root).onsubmit = async e => {
      e.preventDefault(); clearTimeout(t);
      const btn = $('#ugo', root); btn.disabled = true;
      if (!(await check(true))) { btn.disabled = false; return; }
      const n = inp.value.trim(), key = n.toLowerCase();
      try {
        await fs.runTransaction(async tx => {
          const r = fs.doc('usernames/' + key), d = await tx.get(r);
          if (d.exists && d.data().uid !== u.uid) throw { code: 'taken' };
          if (!d.exists) tx.set(r, { uid: u.uid, name: n });
          tx.set(fs.doc('users/' + u.uid), { username: n, uname: key }, { merge: true });
        });
        acct = { ...(acct || {}), username: n, uname: key };
        if (S && profiles.length === 1 && isGuest()) { S.name = n; profiles[0].name = n; LS.set('rj.profiles', profiles); save(); }
        startSync(u);
      } catch (x) { btn.disabled = false; say(x?.code === 'taken' ? 'Someone just took that name. Try another.' : 'Couldn\'t save it. Please try again.', false); }
    };
  });
}
async function signOut() {
  if (!fbAuth) return;
  await chain.catch(() => { });
  // The account keeps this progress; clear this device's copy so the next person starts fresh.
  if (cloudOK) { profiles.forEach(p => LS.del('rj.p.' + p.id)); profiles = []; LS.del('rj.profiles'); LS.del('rj.active'); S = null; pid = null; }
  await fbAuth.signOut();
  view('<div class="wrap band"><h1>Nihongo dojo</h1><p class="mut">Signed out.</p></div>');
  toast('Signed out. Your progress is saved in your account.');
}
const acctHTML = () => !fbAuth ? '' : fbUser && !acct?.username
  ? `<div class="row" style="justify-content:space-between"><span class="small">Signed in as <b>${esc(fbUser.email || '')}</b>. Pick a username to finish setting up.</span><button class="sm pri" data-finish>Pick a username</button></div>`
  : fbUser && acct?.username
  ? `<div class="row" style="justify-content:space-between"><span class="small">Signed in as <b>${esc(acct.username)}</b> <span class="mut">(${esc(fbUser.email || '')})</span>${isAdmin() ? ' · <a href="#admin">Admin</a>' : ''}</span><button class="sm ghost" data-signout>Sign out</button></div>`
  : `<div class="row" style="justify-content:space-between"><span class="small mut">Guest: progress stays in this browser only.</span><button class="sm sec" data-signin>Sign in or create an account</button></div>`;
function acctUI() {
  $$('[data-acct]').forEach(el => { el.innerHTML = acctHTML(); });
  $$('[data-signin]').forEach(b => b.onclick = () => loginDlg());
  $$('[data-finish]').forEach(b => b.onclick = () => afterAuth(fbUser));
  $$('[data-signout]').forEach(b => b.onclick = () => { closeDlg(); signOut(); });
}
function navAdmin() { const a = $('#navAdmin'); if (a) a.classList.toggle('hidden', !isAdmin()); }
// A small summary on the account record, for the admin page.
function pushSummary() {
  if (!cloudOK || !fs || !fbUser || !S) return;
  fs.doc('users/' + fbUser.uid).set({ last: firebase.firestore.FieldValue.serverTimestamp(), xp: S.xp || 0, words: Object.keys(S.srs || {}).length, lessons: Object.values(S.gram || {}).filter(g => g.done).length }, { merge: true }).catch(() => { });
}


// ---------- platform capabilities: voice, Claude, speech recognition ----------
let tts = null, dict = null, sample = null, jaVoice = null;
const caps = () => ({ voice: !!(jaVoice || tts), novoice: !(jaVoice || tts), sample: !!sample, nosample: !sample, dict: !!dict, nodict: !dict });
function refreshCaps() { const c = caps(); $$('[data-need]').forEach(el => el.classList.toggle('hidden', !c[el.dataset.need])); }
function pickVoice() {
  try {
    const vs = speechSynthesis.getVoices().filter(v => /^ja/i.test(v.lang));
    jaVoice = vs.find(v => /natural|online|google/i.test(v.name)) || vs[0] || null;
  } catch { }
  refreshCaps();
}
if ('speechSynthesis' in window) { pickVoice(); speechSynthesis.onvoiceschanged = pickVoice; }
const mic = { cb: null, live: false };
if (window.claude && claude.use) {
  claude.use('tts').then(t => { tts = t; refreshCaps(); }).catch(() => { });
  claude.use('sample').then(s => { sample = s; refreshCaps(); }).catch(() => { });
  claude.use('dictation').then(d => {
    if (!d) return; dict = d;
    d.onPartial(({ text }) => mic.cb && mic.cb({ partial: text }));
    d.onFinal(({ text }) => mic.cb && mic.cb({ final: text }));
    d.onState(({ state, reason }) => { mic.live = state === 'listening'; mic.cb && mic.cb({ state, reason }); });
    refreshCaps();
  }).catch(() => { });
  initCloud();
}
// Wireless headphones and some speakers sleep when nothing is playing and drop the first moment of sound while
// they wake. An inaudible signal wakes them before a word and keeps them awake for a while afterwards.
const WAKE_LEAD = 700, WAKE_HOLD = 12e4, WAKE_MAX = 2500;
const wake = { ctx: null, ready: 0, timer: 0 };
function wakeAudio() {
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  clearTimeout(wake.timer);
  wake.timer = setTimeout(() => { wake.ready = 0; wake.ctx && wake.ctx.suspend().catch(() => { }); }, WAKE_HOLD);
  if (wake.ctx && wake.ctx.state === 'running' && wake.ready && Date.now() >= wake.ready) return null; // already awake
  try {
    if (!wake.ctx) {
      const c = wake.ctx = new AC(), buf = c.createBuffer(1, c.sampleRate, c.sampleRate), d = buf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * 1e-4;
      const n = c.createBufferSource(); n.buffer = buf; n.loop = true; n.connect(c.destination); n.start();
    }
    const c = wake.ctx;
    if (c.state !== 'running') wake.ready = 0;
    const started = c.resume().then(() => { if (!wake.ready) wake.ready = Date.now() + WAKE_LEAD; return new Promise(r => setTimeout(r, Math.max(0, wake.ready - Date.now()))); });
    // Never hold speech back for long if the browser won't start the signal.
    return Promise.race([started, new Promise(r => setTimeout(r, WAKE_MAX))]).catch(() => { });
  } catch { return null; }
}
let sayId = 0;
function say(text, rate) {
  const id = ++sayId, waiting = (jaVoice || tts) && wakeAudio();
  if (!waiting) return speakNow(text, rate);
  try { speechSynthesis.cancel(); } catch { }
  return waiting.then(() => id === sayId ? speakNow(text, rate) : undefined); // a newer word or Stop replaces this one
}
function speakNow(text, rate) {
  const t = String(text || '').replace(/[〜~＿_]/g, '');
  if (!t) return Promise.resolve();
  const r = rate || (S ? S.set.rate : 0.9);
  const mode = S ? S.set.voice : 'auto';
  const useClaude = tts && (mode === 'claude' || !jaVoice);
  if (useClaude) return tts.speak(t, { language: 'ja', rate: Math.min(1.5, Math.max(0.7, r)) }).catch(e => { if (e && e.code === 'not_granted') { tts = null; refreshCaps(); } });
  if (jaVoice) return new Promise(res => {
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(t); u.voice = jaVoice; u.lang = jaVoice.lang; u.rate = r;
    u.onend = u.onerror = res; speechSynthesis.speak(u);
  });
  if (!say.warned) { say.warned = true; toast('No Japanese voice found on this device. Add a Japanese voice in your system language settings, or open this page on claude.ai.'); }
  return Promise.resolve();
}
function stopSay() { sayId++; try { speechSynthesis.cancel(); } catch { } try { tts && tts.stop(); } catch { } }
// Start speech recognition; cb gets {partial}, {final}, {state}.
function listen(cb, onIdle) {
  if (!dict) return;
  if (mic.live) { dict.stop().catch(() => { }); return; }
  mic.cb = ev => {
    cb(ev);
    if (ev.state === 'idle') onIdle && onIdle();
    if (ev.err === 'not_granted') { dict = null; refreshCaps(); }
  };
  dict.start().catch(e => { if (e && e.code === 'not_granted') { dict = null; refreshCaps(); } });
}

// ---------- XP, streak, SRS ----------
function today() { const k = dkey(); return S.days[k] || (S.days[k] = { x: 0, r: 0, n: 0 }); }
function addXP(n, kind) {
  const d = today(), before = d.x;
  d.x += n; S.xp += n; if (kind) d[kind] = (d[kind] || 0) + 1;
  save(); hdr();
  if (before < S.set.goal && d.x >= S.set.goal) toast('Daily goal reached. otsukaresama deshita!');
}
function streak() {
  let n = 0; const d = new Date();
  if (!(S.days[dkey(d)]?.x > 0)) d.setDate(d.getDate() - 1);
  while (S.days[dkey(d)]?.x > 0) { n++; d.setDate(d.getDate() - 1); }
  return n;
}
const level = xp => Math.floor(Math.sqrt(xp / 40)) + 1;
const lvXP = L => 40 * (L - 1) ** 2;
function dayDue(n) {
  const d = new Date(); if (d.getHours() < 4) d.setDate(d.getDate() - 1);
  d.setHours(4, 0, 0, 0); d.setDate(d.getDate() + Math.round(n)); return d.getTime();
}
const STEPS = [1, 10];
function grad(c, i) { c.s = 1; c.st = 0; c.rl = 0; c.i = i; c.d = dayDue(i); }
function schedule(c0, g, fuzz = true) {
  const now = Date.now();
  const c = c0 ? { ...c0 } : { s: 0, i: 0, e: 2.5, d: now, r: 0, l: 0, st: 0 };
  c.r++;
  if (c.s === 0) {
    if (g === 1) { c.st = 0; c.d = now + STEPS[0] * MIN; }
    else if (g === 2) c.d = now + Math.round(STEPS[Math.min(c.st, STEPS.length - 1)] * 1.5) * MIN;
    else if (g === 3) { c.st++; if (c.st >= STEPS.length) grad(c, c.rl ? Math.max(1, c.i) : 1); else c.d = now + STEPS[c.st] * MIN; }
    else grad(c, c.rl ? Math.max(2, Math.round(c.i * 1.5)) : 4);
  } else if (g === 1) {
    c.l++; c.e = Math.max(1.3, c.e - .2); c.s = 0; c.st = 1; c.rl = 1; c.i = Math.max(1, Math.round(c.i * .3)); c.d = now + 10 * MIN;
  } else {
    let i;
    if (g === 2) { c.e = Math.max(1.3, c.e - .15); i = Math.max(c.i + 1, c.i * 1.2); }
    else if (g === 3) i = Math.max(c.i + 1, c.i * c.e);
    else { c.e += .15; i = Math.max(c.i + 2, c.i * c.e * 1.3); }
    if (fuzz && i > 4) i *= .95 + Math.random() * .1;
    c.i = Math.min(365, Math.round(i)); c.d = dayDue(c.i);
  }
  return c;
}
function fmtIv(ms) {
  const m = ms / MIN;
  if (m < 60) return Math.max(1, Math.round(m)) + 'm';
  if (m < 1440) return Math.round(m / 60) + 'h';
  const d = Math.round(ms / DAY); return d < 30 ? d + 'd' : (d / 30).toFixed(1) + 'mo';
}
function status(id) { const c = S.srs[id]; if (!c) return 'new'; if (c.s === 0) return c.rl ? 'yng' : 'lrn'; return c.i >= 21 ? 'mat' : 'yng'; }
const STL = { new: 'New', lrn: 'Learning', yng: 'Reviewing', mat: 'Mastered' };
const chip = st => `<span class="chip ${st}">${STL[st]}</span>`;
const learned = ids => ids.filter(id => S.srs[id] && (S.srs[id].s === 1 || S.srs[id].rl)).length;
function dueList() {
  const now = Date.now();
  return Object.entries(S.srs).filter(([id, c]) => c.d <= now && ITEMS[id]).sort((a, b) => a[1].d - b[1].d).map(e => e[0]);
}
// How many new words today. Settled once a day so it doesn't move while you study.
function newToday() {
  const base = S.set.newPerDay;
  if (!S.set.adapt) return { n: base, why: '' };
  const d = today();
  if (!d.nt || d.nt.base !== base) {
    const past = Object.keys(S.days).filter(k => k < dkey()).sort().reverse().slice(0, 14).map(k => S.days[k]);
    d.nt = { base, ...A.newTarget(base, past, dueList().length) };
  }
  return d.nt;
}
const newLeft = () => Math.max(0, newToday().n - (S.days[dkey()]?.n || 0));

// ---------- adapting to the learner ----------
const SKL = { read: 'Recognising words', listen: 'Listening', type: 'Recalling and spelling', speak: 'Speaking' };
const SKMODE = { read: 'recog', listen: 'listen', type: 'produce', speak: 'speak' };
const MODESK = { recog: 'read', listen: 'listen', produce: 'type', speak: 'speak' };
const skillsHere = () => A.SKILLS.filter(k => k === 'listen' ? caps().voice : k === 'speak' ? !!dict : true);
function practised(skill, ok) { A.recordSkill(S.sk, skill, ok); }
const QS = {};
LESSONS.forEach(l => l.qs.forEach(q => { QS[l.id + '|' + (q.q || q.tiles.join(' '))] = { q, l }; }));
const qKey = (l, q) => l.id + '|' + (q.q || q.tiles.join(' '));
function recordQ(key, ok) {
  const r = A.questionResult(S.q[key], ok, Date.now(), dayDue);
  if (r) S.q[key] = r; else delete S.q[key];
}
const missedQs = (dueOnly = true) => Object.keys(S.q).filter(k => QS[k] && (!dueOnly || S.q[k].d <= Date.now())).sort((a, b) => S.q[a].d - S.q[b].d);
function todayPlan() {
  const nl = newLeft(), weak = A.weakest(S.sk, skillsHere());
  const p = A.plan({ due: dueList(), fresh: newQueue(nl), questions: missedQs(), canListen: caps().voice, known: learned(IDS), weak });
  const n = (k, one, many) => k ? [`${k} ${k === 1 ? one : many}`] : [];
  const parts = [...n(p.words.length, 'word to review', 'words to review'), ...n(p.fresh.length, 'new word', 'new words'), ...n(p.q.length, 'lesson question you missed', 'lesson questions you missed'), ...n(p.s, 'listening sentence', 'listening sentences')];
  const list = parts.length > 1 ? parts.slice(0, -1).join(', ') + ' and ' + parts[parts.length - 1] : parts[0] || '';
  const t = newToday(), why = [];
  if (weak) why.push(`Includes extra practice for ${SKL[weak].toLowerCase()}, where you miss the most.`);
  if (t.why === 'backlog') why.push(t.n ? 'Fewer new words today while you catch up on reviews.' : 'No new words today, so you can catch up on reviews.');
  else if (t.why === 'hard') why.push('Fewer new words today, because recent ones have been hard to remember.');
  else if (t.why === 'easy') why.push('A few more new words today, because you\'re remembering so well.');
  return { ...p, list, why: why.join(' ') };
}
function startToday() {
  const p = todayPlan(); if (!p.total) return toast('Nothing to practise right now.');
  startQueue(A.interleave([...p.words], p.fresh, p.q.map(k => 'q:' + k), Array.from({ length: p.s }, (_, i) => 's:' + i)), { today: true });
}
function startQueue(queue, opt = {}) {
  if (!queue.length) return toast('Nothing to practise here yet.');
  SES = { queue, done: 0, stats: [0, 0, 0, 0, 0], ...opt };
  if (location.hash === '#study') route(); else location.hash = '#study';
}
// New words: everyday phrases first, then N5 by topic, then N4.
const newQueue = n => [...IDS].filter(id => !S.srs[id]).sort((a, b) => (ITEMS[b].lv - ITEMS[a].lv) || ((ITEMS[b].c === 'phrases') - (ITEMS[a].c === 'phrases'))).slice(0, n);

// ---------- UI helpers ----------
let toastT;
function toast(t) { const el = $('#toast'); el.textContent = t; el.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(() => el.classList.remove('show'), 2800); }
function openDlg(html, bind) { $('#dlgBody').innerHTML = html; const d = $('#dlg'); if (!d.open) d.showModal(); bind && bind($('#dlgBody')); refreshCaps(); }
const closeDlg = () => { $('#dlgBody').innerHTML = ''; $('#dlg').close(); }; // emptied first, so a sign-in step closed by the app isn't reopened
const gateOpen = () => !!$('#dlgBody [data-gate]') && !$('#dlgBody [data-gate]').hasAttribute('data-skip');
$('#dlg').addEventListener('click', e => { if (e.target === $('#dlg') && S && !gateOpen()) closeDlg(); });
$('#dlg').addEventListener('close', () => { stopSay(); if (gateOpen()) $('#dlg').showModal(); }); // sign-in steps can't be skipped
$('#dlg').addEventListener('cancel', e => { if (!S || gateOpen()) e.preventDefault(); });
function hdr() {
  if (!S) return;
  $('#hStreak span').textContent = streak();
  const who = typeof acct !== 'undefined' && fbUser && acct?.username && profiles.length === 1 ? acct.username : S.name;
  $('#hProfile').textContent = who + ' · Lv ' + level(S.xp);
}
const typeBox = (id, ph = 'type it in English letters') => `<input class="ans-in" id="${id}" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="${ph}" aria-label="Your answer" style="font-family:inherit">`;
const micBtn = (id, label = 'Tap and say it') => `<button class="pri mic" id="${id}">${MIC.replace('aria-hidden', 'width="20" height="20" style="vertical-align:-4px" aria-hidden')} <span>${label}</span></button>`;

// ---------- routing ----------
const V = {};
let cur = 'home';
function route() {
  if (!S) return;
  const h = decodeURIComponent(location.hash.slice(1)) || 'home';
  stopSay(); if (mic.live && dict) dict.stop().catch(() => { });
  let base = h, arg = '';
  if (h.startsWith('lesson-')) { base = 'lesson'; arg = h.slice(7); }
  else if (h.startsWith('story-')) { base = 'story'; arg = h.slice(6); }
  else if (h.startsWith('talk-')) { base = 'talkOne'; arg = h.slice(5); }
  if (!V[base]) base = 'home';
  cur = base;
  const navKey = base === 'lesson' || base === 'verbs' || base === 'build' ? 'lessons' : base === 'story' ? 'stories' : base === 'talkOne' ? 'talk' : base;
  $$('#nav a').forEach(a => a.classList.toggle('on', a.getAttribute('href') === '#' + navKey));
  V[base](arg);
  refreshCaps();
  window.scrollTo(0, 0);
}
addEventListener('hashchange', route);
document.addEventListener('click', e => {
  const b = e.target.closest('[data-say]');
  if (b) { e.preventDefault(); say(b.dataset.say); }
});
const view = html => { $('#view').innerHTML = html; return $('#view'); };

// ---------- progress model ----------
const drills = () => Object.values(S.days).reduce((a, d) => a + (d.listen || 0) + (d.speak || 0), 0);
function model() {
  const lv = n => IDS.filter(id => ITEMS[id].lv === n), ph = IDS.filter(id => ITEMS[id].c === 'phrases');
  const w5 = lv(5), w4 = lv(4);
  const gl = n => LESSONS.filter(g => g.lv === n), done = gs => gs.filter(g => S.gram[g.id]?.done).length;
  const g5 = gl(5), g4 = gl(4), g3 = gl(3);
  const st = [
    { name: 'First phrases', sub: `${learned(ph)} / ${ph.length}`, p: learned(ph) / ph.length, href: '#study' },
    { name: 'Beginner words', sub: `${learned(w5)} / ${w5.length}`, p: learned(w5) / w5.length, href: '#study' },
    { name: 'Beginner grammar', sub: `${done(g5)} / ${g5.length} lessons`, p: done(g5) / g5.length, href: '#lessons' },
    { name: 'Listening', sub: `${drills()} / 100 drills`, p: Math.min(1, drills() / 100), href: '#listen' },
    { name: 'Elementary', sub: 'words and grammar', p: (learned(w4) / w4.length + done(g4) / g4.length) / 2, href: '#lessons' },
    { name: 'Conversation', sub: `${S.tutorN} tutor messages`, p: (done(g3) / g3.length + Math.min(1, S.tutorN / 100)) / 2, href: '#tutor' },
  ];
  const curI = st.findIndex(s => s.p < .9);
  return { st, cur: curI < 0 ? st.length - 1 : curI, wL: learned(IDS), gDone: done(LESSONS) };
}
function heat(weeks = 15) {
  const t = new Date(); const start = new Date(t); start.setDate(t.getDate() - (weeks - 1) * 7 - t.getDay());
  let cells = '';
  for (const d = new Date(start); d <= t; d.setDate(d.getDate() + 1)) {
    const x = S.days[dkey(d)]?.x || 0;
    cells += `<i class="${x ? x >= S.set.goal ? 'l3' : x >= S.set.goal / 2 ? 'l2' : 'l1' : ''}" title="${dkey(d)}: ${x} XP"></i>`;
  }
  return `<div class="scroll"><div class="heat">${cells}</div></div>`;
}
const nextLesson = () => LESSONS.find(g => !S.gram[g.id]?.done) || LESSONS[0];
const shortTitle = t => t.split('—')[0].trim();

// ---------- HOME ----------
V.home = () => {
  const m = model(), d = today(), due = dueList().length, nl = newLeft(), L = level(S.xp);
  const ph = IDS.filter(id => ITEMS[id].c === 'phrases' || ITEMS[id].c === 'verbs');
  const w = ITEMS[ph[(Math.floor(Date.now() / DAY) * 7919) % ph.length]];
  const nxt = nextLesson(), plan = todayPlan(), open = SES && SES.queue.length;
  const tiles = [
    ['#study', 'fukushuu', 'Review', `${m.wL} of ${IDS.length} words learned`, m.wL / IDS.length],
    ['#words', 'kotoba', 'Words', `${IDS.length} everyday words and phrases`, 0],
    ['#lessons', 'bunpou', 'Lessons', `${m.gDone} of ${LESSONS.length} grammar lessons done`, m.gDone / LESSONS.length],
    ['#listen', 'kiku', 'Listen & speak', 'Understand real sentences and say them out loud', Math.min(1, drills() / 100)],
    ['#stories', 'hanashi', 'Stories', `${Object.keys(S.read).length} stories read`, Object.keys(S.read).length / (STORIES.length + S.gen.length || 1)],
    ['#tutor', 'kaiwa', 'AI tutor', `${S.tutorN} messages sent`, Math.min(1, S.tutorN / 100)],
    ['#progress', 'shinpo', 'Progress', `${S.rv.n} reviews · ${pct(S.rv.ok, S.rv.n)}% recalled`, 0],
  ];
  view(`
  <section class="hero band"><div class="wrap">
    <div>
      <p class="mut">okaerinasai, ${esc(S.name)}-san (welcome back)</p>
      <h1>${due ? `${due} card${due > 1 ? 's' : ''} ready for review` : nl ? `${nl} new words waiting today` : 'All caught up for today'}</h1>
      <div class="stats">
        <div class="stat"><b>${due}</b><span>due now</span></div>
        <div class="stat"><b>${nl}</b><span>new left today</span></div>
        <div class="stat"><b>${streak()}</b><span>day streak</span></div>
        <div class="stat"><b>${L}</b><span>level · ${S.xp} XP</span></div>
      </div>
      <div class="row small" style="justify-content:space-between"><span>Today's goal</span><span>${d.x} / ${S.set.goal} XP</span></div>
      <div class="bar" style="margin:6px 0 20px"><i style="width:${Math.min(100, pct(d.x, S.set.goal))}%"></i></div>
      ${plan.total && !open ? `<p><b>Picked for you:</b> ${plan.list}. ${plan.why}</p>` : ''}
      <div class="row">
        ${open ? '<a class="btn pri" href="#study">Continue practice</a>' : plan.total ? '<button class="pri" id="today">Today\'s practice</button>' : '<a class="btn pri" href="#study">Open review</a>'}
        <a class="btn ghost" href="#lesson-${nxt.id}" style="color:#fff;border-color:rgba(255,255,255,.4)">Lesson ${LESSON[nxt.id].n}: ${esc(shortTitle(nxt.title))}</a>
      </div>
    </div>
    <div class="wotd">
      <span class="tag">Phrase of the day</span>
      <div class="big" style="font-size:clamp(36px,6vw,64px);margin-top:18px">${esc(w.r)}</div>
      <p style="font-size:20px;font-weight:700;margin:6px 0 10px">${esc(w.m)}</p>
      <div class="row" style="justify-content:center">${spk(w.k)}<span class="chip">${lvName(w.lv)} · ${esc(CATS[w.c] || w.c)}</span></div>
    </div>
  </div></section>
  <section class="band"><div class="wrap">
    <h2>Your path to conversation</h2>
    <div class="path">${m.st.map((s, i) => `<a class="step ${s.p >= .9 ? 'done' : i === m.cur ? 'cur' : ''}" href="${s.href}" style="text-decoration:none">
      <span class="pct">${Math.round(s.p * 100)}%</span><b>${i + 1}. ${s.name}</b><span class="small mut">${s.sub}</span></a>`).join('')}</div>
  </div></section>
  <section class="band" style="padding-top:0"><div class="wrap">
    <div class="grid">${tiles.map(t => `<a class="tile" href="${t[0]}"><div class="row" style="justify-content:space-between;align-items:flex-start"><div><h3>${t[2]}</h3><p class="small mut">${t[3]}</p></div><span class="glyph" style="font-size:20px">${t[1]}</span></div>
      ${t[4] ? `<div class="bar ai"><i style="width:${Math.round(t[4] * 100)}%"></i></div>` : ''}</a>`).join('')}</div>
    <h3 style="margin-top:28px">Activity</h3>${heat()}
  </div></section>`);
  const tb = $('#today'); if (tb) tb.onclick = startToday;
};

// ---------- REVIEW (spaced repetition over words) ----------
let SES = null;
V.study = () => {
  if (SES && (SES.queue.length || SES.cur)) return showCard();
  SES = null;
  const due = dueList().length, nl = newLeft(), total = due + newQueue(nl).length;
  view(`<section class="band"><div class="wrap stage">
    <h1>Review</h1>
    <p class="mut">Each word comes back just before you'd forget it. You'll hear it, read it in romaji, say it and type it. Grade yourself honestly: "Again" brings it back in a minute.</p>
    <div class="grid" style="margin:18px 0">
      <div class="card"><div class="big-n">${due}</div><div class="mut">words due</div></div>
      <div class="card"><div class="big-n">${nl}</div><div class="mut">new words left today</div></div>
      <div class="card"><div class="big-n">${learned(IDS)}</div><div class="mut">words learned</div></div>
    </div>
    <div class="row">
      <button class="pri" id="go" ${total ? '' : 'disabled'}>Start (${total} card${total === 1 ? '' : 's'})</button>
      <button class="ghost" id="extra">Learn 5 extra new words</button>
      <button class="ghost" id="cram">Practise learned words early</button>
    </div>
    ${total ? '' : '<p class="mut" style="margin-top:16px">Nothing due. Try a lesson, a listening drill or a chat with the tutor, or learn a few extra words.</p>'}
    <p class="small mut" style="margin-top:22px">Keys: Space shows the answer · 1–4 grade · Enter checks typed answers.</p>
  </div></section>`);
  $('#go').onclick = () => startSes(nl);
  $('#extra').onclick = () => startSes(5, true);
  $('#cram').onclick = () => {
    const ids = shuffle(Object.keys(S.srs).filter(id => ITEMS[id] && S.srs[id].s === 1)).slice(0, 20);
    if (!ids.length) return toast('No learned words yet.');
    SES = { queue: ids, done: 0, stats: [0, 0, 0, 0, 0], cram: true }; showCard();
  };
};
function startSes(n, extraOnly) {
  const due = extraOnly ? [] : dueList(), nw = newQueue(n);
  const q = [...due];
  nw.forEach((id, i) => q.splice(Math.min(q.length, Math.round((i + 1) * (q.length / (nw.length + 1))) + i), 0, id));
  if (!q.length) return toast('Nothing to study right now.');
  SES = { queue: q, done: 0, stats: [0, 0, 0, 0, 0] };
  showCard();
}
function chooseMode(c) {
  if (!c) return 'intro';
  const here = skillsHere();
  if (c.r < 2) return here.includes('listen') && Math.random() < .4 ? 'listen' : 'recog';
  return SKMODE[A.pickWeighted(A.skillWeights(S.sk, here))];
}
function showCard() {
  if (!SES.queue.length) return endSes();
  if (/^[qs]:/.test(SES.queue[0])) return showExtra(SES.queue[0]);
  const id = SES.queue[0], it = ITEMS[id], c = S.srs[id];
  SES.cur = id; SES.mode = SES.force || (SES.cram ? pick(['recog', 'produce']) : chooseMode(c)); SES.rev = false; SES.sug = 0;
  const total = SES.done + SES.queue.length;
  const kind = { intro: 'New word', recog: 'What does this mean?', listen: 'Listen. What does it mean?', produce: 'How do you say this in Japanese?', speak: 'Say it in Japanese' }[SES.mode];
  view(`<section class="band"><div class="wrap stage">
    <div class="progress"><span class="small mut">${SES.done} / ${total}</span><div class="bar"><i style="width:${pct(SES.done, total)}%"></i></div><button class="sm ghost" id="quit">End</button></div>
    <div class="flash" id="flash"><div class="kind">${kind} ${c ? chip(status(id)) : ''}</div><div id="front"></div><div id="back"></div></div>
    <div id="act"></div>
  </div></section>`);
  $('#quit').onclick = () => { SES = null; location.hash = '#home'; };
  const front = $('#front'), act = $('#act');
  const showBtn = () => { act.innerHTML = `<button class="pri" id="rev" style="width:100%;margin-top:14px">Show answer <span class="small" style="opacity:.8">(Space)</span></button>`; $('#rev').onclick = () => reveal(); };
  const english = `<div class="meaning" style="font-size:26px">${esc(it.m)}</div><div class="kind">${esc(CATS[it.c] || '')}</div>`;
  if (SES.mode === 'intro') {
    front.innerHTML = wordFull(it) + `<p class="small mut">Listen, then say it out loud a couple of times.</p>`;
    act.innerHTML = `<div class="row" style="margin-top:14px"><button class="pri" id="got" style="flex:1">Got it, start learning</button><button class="ghost" id="know">I already know this</button></div>`;
    $('#got').onclick = () => grade(3); $('#know').onclick = () => grade(4);
    SES.rev = true; if (S.set.auto) say(it.k);
  } else if (SES.mode === 'recog') { front.innerHTML = `<div class="big" style="${romFs(it.r)}">${esc(it.r)}</div>`; showBtn(); }
  else if (SES.mode === 'listen') {
    front.innerHTML = `<button class="sec" id="play" style="margin:0 auto;font-size:18px;padding:14px 26px">${SPK.replace('aria-hidden', 'width="22" height="22" aria-hidden')} Play again</button><p class="mut">Listen, recall the meaning, then reveal.</p>`;
    $('#play').onclick = () => say(it.k); say(it.k); showBtn();
  } else if (SES.mode === 'produce') {
    front.innerHTML = english + typeBox('ans') + `<div class="small mut">Spell it the way it sounds, e.g. "taberu". Long vowels: "koohii", "gakkou".</div>`;
    const ans = $('#ans'); setTimeout(() => ans.focus(), 30);
    act.innerHTML = `<button class="pri" id="chk" style="width:100%;margin-top:14px">Check (Enter)</button>`;
    const check = () => {
      const v = ans.value.trim(); if (!v) return;
      const ok = norm2(v) === norm2(it.k) || norm2(v) === norm2(it.r);
      SES.sug = ok ? 3 : sim(norm2(v), norm2(it.k)) >= .75 ? 2 : 1; ans.disabled = true;
      reveal(ok ? `<p class="okt">Correct!</p>` : `<p class="badt">${SES.sug === 2 ? 'Close' : 'Not quite'}: you wrote "${esc(v)}"</p>`);
    };
    $('#chk').onclick = check;
    ans.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); if (!SES.rev) check(); } });
  } else if (SES.mode === 'speak') {
    front.innerHTML = english + `<div style="margin-top:10px">${micBtn('rec')}</div><p id="heard" style="font-size:20px;min-height:30px"></p>`;
    let heard = '';
    act.innerHTML = `<button class="ghost" id="skip" style="width:100%;margin-top:14px">I can't say it right now, show me</button>`;
    $('#skip').onclick = () => reveal();
    $('#rec').onclick = () => listen(ev => {
      if (cur !== 'study' || SES?.cur !== id) return;
      if (ev.partial != null) $('#heard').textContent = heardText(heard + ev.partial);
      if (ev.final != null) { heard += ev.final; $('#heard').textContent = heardText(heard); }
      if (ev.state) { const b = $('#rec'); if (b) { b.classList.toggle('live', ev.state === 'listening'); b.lastChild.textContent = ev.state === 'listening' ? 'Listening… tap to stop' : 'Tap and say it again'; } }
    }, () => {
      if (!heard.trim() || SES?.cur !== id || SES.rev) return;
      const s = spokenScore(heard, it.w, it.k);
      SES.sug = s >= 80 ? 3 : s >= 60 ? 2 : 1;
      reveal(`<p class="${s >= 80 ? 'okt' : 'badt'}">${s}% match. ${s >= 90 ? 'Excellent!' : s >= 80 ? 'Good!' : s >= 60 ? 'Close. Listen and try again next time.' : 'Listen to the answer and repeat it.'}</p>`);
    });
  }
  function reveal(prefix = '') {
    if (SES.rev) return; SES.rev = true;
    $('#back').innerHTML = `<div class="answer">${prefix}${wordFull(it, SES.mode === 'recog')}</div>`;
    if (S.set.auto && SES.mode !== 'listen') say(it.k);
    const cc = S.srs[id];
    const lbl = g => { const n = schedule(cc, g, false); return n.s === 1 ? (n.i < 30 ? n.i + 'd' : (n.i / 30).toFixed(1) + 'mo') : fmtIv(n.d - Date.now()); };
    act.innerHTML = `<div class="grades">${[[1, 'Again'], [2, 'Hard'], [3, 'Good'], [4, 'Easy']].map(([g, l]) =>
      `<button class="g${g} ${SES.sug === g ? 'sug' : ''}" data-g="${g}">${l}<small>${g} · ${lbl(g)}</small></button>`).join('')}</div>`;
    act.querySelectorAll('[data-g]').forEach(b => b.onclick = () => grade(+b.dataset.g));
    refreshCaps();
  }
  SES.reveal = reveal;
  refreshCaps();
}
// A missed lesson question or a listening sentence inside a session.
function showExtra(entry) {
  const total = SES.done + SES.queue.length, isQ = entry[0] === 'q', key = entry.slice(2);
  SES.cur = entry; SES.mode = 'extra'; SES.rev = false; SES.sug = 0;
  view(`<section class="band"><div class="wrap stage">
    <div class="progress"><span class="small mut">${SES.done} / ${total}</span><div class="bar"><i style="width:${pct(SES.done, total)}%"></i></div><button class="sm ghost" id="quit">End</button></div>
    ${isQ ? `<div class="q"><div class="small mut">From lesson ${LESSON[QS[key].l.id].n}: ${esc(shortTitle(QS[key].l.title))}</div><div class="qbody"></div><div class="fb"></div></div>` : '<div class="flash" id="lf"></div>'}
    <div id="act"></div>
  </div></section>`);
  $('#quit').onclick = () => { SES = null; location.hash = '#home'; };
  const done = ok => {
    SES.rev = true; SES.queue.shift(); SES.done++; SES.stats[ok ? 3 : 1]++; SES.cur = null;
    addXP(ok ? 3 : 1, isQ ? undefined : 'listen');
    $('#act').innerHTML = '<button class="pri" id="nx" style="width:100%;margin-top:14px">Next</button>';
    $('#nx').onclick = showCard; $('#nx').focus();
  };
  if (isQ) mountQ($('.q'), QS[key].q, ok => { recordQ(key, ok); done(ok); });
  else { const pool = sentencePool(); mountMeaning($('#lf'), pickSentence(pool), pool, done); }
  refreshCaps();
}
function wordFull(it, hideWord) {
  return `${hideWord ? '' : `<div class="big" style="${romFs(it.r)}">${esc(it.r)}</div>`}
    <div class="ex" style="justify-content:center">${spk(it.k)}</div>
    <div class="meaning">${esc(it.m)}</div><div class="kind">${esc(CATS[it.c] || it.c)} · ${lvName(it.lv)}</div>`;
}
function grade(g) {
  const id = SES.cur, wasNew = !S.srs[id];
  if (!SES.cram || g === 1) S.srs[id] = schedule(S.srs[id], g);
  const d = today(); d.r++; S.rv.n++; if (g > 1) S.rv.ok++; if (wasNew) d.n++;
  else { d.a = (d.a || 0) + 1; if (g > 1) d.o = (d.o || 0) + 1; if (MODESK[SES.mode]) practised(MODESK[SES.mode], g > 1); }
  SES.queue.shift(); SES.done++; SES.stats[g]++;
  const c = S.srs[id];
  if (c && c.s === 0 && c.d - Date.now() < 20 * MIN) SES.queue.splice(Math.min(SES.queue.length, 3 + (Math.random() * 3 | 0)), 0, id);
  SES.cur = null;
  addXP(wasNew ? 5 : g > 1 ? 3 : 1);
  showCard();
}
function endSes() {
  const st = SES.stats, n = SES.done, nxt = SES.today && nextLesson(); SES = null;
  view(`<section class="band"><div class="wrap stage" style="text-align:center">
    <div class="jp" style="font-size:64px;color:var(--shu);line-height:1">otsukaresama!</div>
    <h1>Session complete</h1>
    <p class="mut">${n} cards · ${pct(n - st[1], n)}% recalled first time or better · ${today().x} XP today</p>
    <div class="row" style="justify-content:center;margin-top:16px"><a class="btn pri" href="#home">Back home</a>${nxt ? `<a class="btn ghost" href="#lesson-${nxt.id}">Lesson ${LESSON[nxt.id].n}: ${esc(shortTitle(nxt.title))}</a>` : ''}<a class="btn ghost" href="#progress">See your weak spots</a><a class="btn ghost" href="#listen">Listen &amp; speak</a><a class="btn ghost" href="#tutor">Chat with the tutor</a></div>
  </div></section>`);
}
document.addEventListener('keydown', e => {
  if (cur !== 'study' || !SES || !SES.cur || SES.mode === 'extra' || $('#dlg').open) return;
  const typing = /input|textarea/i.test(document.activeElement?.tagName);
  if (e.key === ' ' && !typing && !SES.rev && SES.mode !== 'produce') { e.preventDefault(); SES.reveal(); }
  else if (SES.rev && SES.mode !== 'intro' && /^[1-4]$/.test(e.key) && !typing) grade(+e.key);
  else if (SES.rev && SES.mode !== 'intro' && e.key === 'Enter' && SES.sug) { e.preventDefault(); grade(SES.sug); }
});

// ---------- WORDS ----------
const WF = { q: '', cat: '', lv: '', st: '' };
V.words = () => {
  const counts = { new: 0, lrn: 0, yng: 0, mat: 0 }; IDS.forEach(id => counts[status(id)]++);
  view(`<section class="band"><div class="wrap">
    <h1>Words</h1>
    <p class="mut">${IDS.length} everyday words and phrases for beginners. New words join your daily review automatically, ${S.set.newPerDay} a day. Tap the speaker to hear one.</p>
    <div class="row" style="margin:12px 0">${Object.entries(counts).map(([k, n]) => `<span class="chip ${k}">${STL[k]} · ${n}</span>`).join('')}</div>
    <div class="row" style="margin-bottom:12px">
      <input id="wq" placeholder="Search romaji or English" value="${esc(WF.q)}" style="flex:2 1 220px" aria-label="Search">
      <select id="wc" aria-label="Topic"><option value="">All topics</option>${Object.entries(CATS).map(([k, l]) => `<option value="${k}" ${WF.cat === k ? 'selected' : ''}>${l}</option>`).join('')}</select>
      <select id="wl" aria-label="Level"><option value="">All levels</option><option value="5" ${WF.lv === '5' ? 'selected' : ''}>Beginner</option><option value="4" ${WF.lv === '4' ? 'selected' : ''}>Elementary</option></select>
      <select id="ws" aria-label="Status"><option value="">Any status</option>${Object.entries(STL).map(([k, l]) => `<option value="${k}" ${WF.st === k ? 'selected' : ''}>${l}</option>`).join('')}</select>
    </div>
    <div class="vlist" id="wlist"></div>
  </div></section>`);
  const draw = () => {
    const q = WF.q.trim().toLowerCase(), qs = q.replace(/\s+/g, ''), qre = new RegExp('\\b' + q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
    const rows = IDS.map(id => ITEMS[id]).filter(it => (!WF.cat || it.c === WF.cat) && (!WF.lv || it.lv === +WF.lv) && (!WF.st || status(it.id) === WF.st)
      && (!q || it.r.replace(/\s+/g, '').includes(qs) || qre.test(it.m.toLowerCase()) || (qs.length > 1 && norm2(it.k).startsWith(norm2(qs)))));
    $('#wlist').innerHTML = rows.length ? rows.map(it => `<div class="vrow"><div><div class="w">${esc(it.r)}</div><div class="rd">${esc(CATS[it.c] || it.c)} · ${lvName(it.lv)}</div></div>
      <div class="mn">${esc(it.m)}</div>${chip(status(it.id))}${spk(it.k)}</div>`).join('') : '<p class="mut">No words match.</p>';
    refreshCaps();
  };
  draw();
  $('#wq').oninput = e => { WF.q = e.target.value; draw(); };
  $('#wc').onchange = e => { WF.cat = e.target.value; draw(); };
  $('#wl').onchange = e => { WF.lv = e.target.value; draw(); };
  $('#ws').onchange = e => { WF.st = e.target.value; draw(); };
};
addEventListener('claude:export', e => {
  if (!S) return;
  if ($('#wlist')) e.detail.setRows('#wlist', IDS.map(id => { const it = ITEMS[id]; return { Romaji: it.r, Meaning: it.m, Topic: CATS[it.c] || it.c, Level: lvName(it.lv), Status: STL[status(id)] }; }));
});

// ---------- Claude helpers ----------
const ROMAJI_RULE = 'Write all Japanese in romaji only (Hepburn, lowercase, words separated by spaces, particles written wa / o / e, long vowels as ou / ii / ee / aa / uu). Never use Japanese characters (no hiragana, katakana or kanji).';
function aiError(e, out) {
  if (e.code === 'cancelled') return;
  if (e.code === 'not_granted' || e.code === 'sampling_disabled') { sample = null; refreshCaps(); return; }
  if (out) out.innerHTML = `<div class="ai-out">${e.code === 'rate_limited' ? 'The tutor is busy. Try again in a minute.' : 'Something went wrong. Try again.'}</div>`;
}

// ---------- LESSONS ----------
V.lessons = () => {
  const grp = [5, 4, 3].map(lv => ({ lv, ls: LESSONS.filter(g => g.lv === lv) }));
  view(`<section class="band"><div class="wrap">
    <h1>Lessons</h1>
    <p class="mut">${LESSONS.length} grammar lessons, from your first sentences to polite speech. Each has a short explanation, examples you can hear, and practice.</p>
    <div class="row" style="margin-top:12px"><a class="btn sec" href="#verbs">Verb drill</a><a class="btn ghost" href="#build">Sentence builder</a></div>
    ${grp.map(g => `<h2 style="margin-top:24px">${lvName(g.lv)}</h2><div class="lessons">${g.ls.map(l => {
    const r = S.gram[l.id]; return `<a class="lesson ${r?.done ? 'done' : ''}" href="#lesson-${l.id}"><span class="n">${LESSON[l.id].n}</span><div><b>${esc(l.title)}</b><div class="small mut">${esc(l.pattern)}</div></div><span class="small mut">${r ? `Best ${r.best}%` : 'Start'}</span></a>`;
  }).join('')}</div>`).join('')}
  </div></section>`);
};
V.lesson = id => {
  const L = LESSON[id]; if (!L) { location.hash = '#lessons'; return; }
  const i = LESSONS.findIndex(g => g.id === id), nx = LESSONS[i + 1];
  view(`<section class="band"><div class="wrap" style="max-width:860px">
    <a href="#lessons" class="small mut">← All lessons</a>
    <p class="small mut" style="margin:14px 0 4px">Lesson ${L.n} · ${lvName(L.lv)}</p>
    <h1>${esc(L.title)}</h1>
    <div class="pattern">${esc(L.pattern)}</div>
    <div style="margin-top:16px">${L.body.map(p => `<p style="line-height:1.8">${esc(p)}</p>`).join('')}</div>
    <h2 style="margin-top:22px">Examples</h2>
    <p class="small mut">Play each one and repeat it out loud.</p>
    ${L.ex.map(e => `<div class="exl"><div class="row" style="flex-wrap:nowrap;align-items:flex-start"><span class="j" style="flex:1;font-weight:600">${gloss(e[0])}</span>${spk(e[2])}</div><span class="mut">${esc(e[1])}</span></div>`).join('')}
    <div class="card" style="margin-top:18px" data-need="sample">
      <h3>Ask the tutor about this lesson</h3>
      <div class="row"><input id="askq" placeholder="e.g. When do I use ni instead of de?" style="flex:1 1 240px" aria-label="Question"><button class="sec" id="ask">Ask</button><button class="ghost" id="more">More examples</button></div>
      <div id="askout"></div>
    </div>
    <h2 style="margin-top:26px">Practice</h2>
    <div id="quiz"></div>
    <div id="qres"></div>
    ${nx ? `<p style="margin-top:20px"><a href="#lesson-${nx.id}">Next lesson: ${esc(nx.title)} →</a></p>` : ''}
  </div></section>`);
  let ctl = null;
  const askAI = async prompt => {
    if (!sample) return;
    const out = $('#askout'); out.innerHTML = '<div class="ai-out mut">Thinking…</div>';
    ctl && ctl.abort(); ctl = new AbortController();
    try { await sample(prompt, { signal: ctl.signal, onText: ({ text }) => { const el = $('#askout .ai-out'); if (el) { el.classList.remove('mut'); el.textContent = text; } } }); }
    catch (e) { aiError(e, out); }
  };
  const ctx = `You are a concise Japanese tutor for an English-speaking learner who is learning to speak and understand Japanese, not to read it. Lesson: "${L.title}". Pattern: ${L.pattern}. ${ROMAJI_RULE} Plain text only, no Markdown; keep it under 180 words.`;
  $('#ask').onclick = () => { const q = $('#askq').value.trim(); if (q) askAI(`${ctx}\n\nLearner's question: ${q}`); };
  $('#askq').onkeydown = e => { if (e.key === 'Enter') $('#ask').click(); };
  $('#more').onclick = () => askAI(`${ctx}\n\nGive 5 new, natural example sentences that use this pattern, each on its own line as: romaji — English. Vary the vocabulary and situations, level N${L.lv}.`);
  // practice
  const res = new Array(L.qs.length).fill(null);
  $('#quiz').innerHTML = L.qs.map((q, n) => `<div class="q" data-n="${n}"><div class="small mut">Question ${n + 1} of ${L.qs.length}</div><div class="qbody"></div><div class="fb"></div></div>`).join('');
  L.qs.forEach((q, n) => mountQ($(`.q[data-n="${n}"]`), q, ok => {
    res[n] = ok; recordQ(qKey(L, q), ok); save();
    if (res.every(r => r !== null)) finishQuiz();
  }));
  function finishQuiz() {
    const ok = res.filter(Boolean).length, sc = pct(ok, res.length), prev = S.gram[id];
    S.gram[id] = { done: sc >= 60 || !!prev?.done, best: Math.max(sc, prev?.best || 0) };
    const xp = ok * 3 + (prev?.done ? 0 : sc >= 60 ? 20 : 0);
    addXP(xp, 'gram');
    $('#qres').innerHTML = `<div class="card" style="text-align:center"><div class="big-n">${sc}%</div><p>${ok} of ${res.length} correct · +${xp} XP${sc >= 60 ? ' · Lesson complete' : ' · Score 60% to complete the lesson'}</p>
      <div class="row" style="justify-content:center"><button class="ghost" id="retry">Try again</button>${nx ? `<a class="btn pri" href="#lesson-${nx.id}">Next lesson</a>` : ''}</div></div>`;
    $('#retry').onclick = () => V.lesson(id);
  }
};

// Draws one practice question inside box (.qbody and .fb) and calls onDone(ok) once it is answered.
function mountQ(box, q, onDone) {
  const body = $('.qbody', box);
  let over = false;
  const mark = (ok, extra = '') => {
    if (over) return; over = true;
    const full = q.t === 'mc' ? q.full : q.t === 'order' ? q.tiles.join(' ') : '';
    $('.fb', box).innerHTML = `<p class="${ok ? 'okt' : 'badt'}">${ok ? 'Correct!' : 'Not quite.'} ${extra}</p>${full ? `<div class="row"><span style="font-size:20px;font-weight:600">${gloss(full)}</span>${q.jp ? spk(q.jp) : ''}</div>` : ''}${q.en ? `<div class="mut">${esc(q.en)}</div>` : ''}`;
    refreshCaps();
    if (ok && q.jp && S.set.auto) say(q.jp);
    onDone(ok);
  };
  // The English the learner is aiming for, shown before they answer.
  const goal = q.en ? `<div style="margin-bottom:4px"><span class="mut">Say in Japanese:</span> <b>“${esc(q.en)}”</b></div>` : '';
  if (q.t === 'mc') {
    const order = shuffle(q.o.map((o, i) => i));
    body.innerHTML = `${goal}<div class="j" style="font-family:inherit;font-weight:600">${esc(q.q)}</div><div class="choices" style="margin:8px 0 0;max-width:none">${order.map(i => `<button style="font-size:18px" data-i="${i}">${esc(q.o[i])}</button>`).join('')}</div>`;
    body.querySelectorAll('[data-i]').forEach(b => b.onclick = () => {
      if (over) return;
      const ok = +b.dataset.i === q.a; b.classList.add(ok ? 'right' : 'wrong'); body.querySelector(`[data-i="${q.a}"]`).classList.add('right'); mark(ok);
    });
  } else if (q.t === 'order') {
    const pool = shuffle(q.tiles.map((t, i) => i)); const ans = [];
    body.innerHTML = `${goal}<div class="tiles" data-a></div><div class="tiles pool" data-p></div><button class="sec sm" data-c>Check</button>`;
    const draw = () => {
      body.querySelector('[data-a]').innerHTML = ans.map((i, k) => `<button data-k="${k}" style="font-family:inherit">${esc(q.tiles[i])}</button>`).join('');
      body.querySelector('[data-p]').innerHTML = pool.filter(i => !ans.includes(i)).map(i => `<button data-i="${i}" style="font-family:inherit">${esc(q.tiles[i])}</button>`).join('');
      body.querySelectorAll('[data-a] button').forEach(b => b.onclick = () => { if (!over) { ans.splice(+b.dataset.k, 1); draw(); } });
      body.querySelectorAll('[data-p] button').forEach(b => b.onclick = () => { if (!over) { ans.push(+b.dataset.i); draw(); } });
    };
    draw();
    body.querySelector('[data-c]').onclick = () => {
      if (ans.length < q.tiles.length) return toast('Use all the tiles.');
      mark(ans.map(i => q.tiles[i]).join(' ') === q.tiles.join(' '));
    };
  } else {
    body.innerHTML = `<div class="j" style="font-family:inherit;font-weight:600">${esc(q.q)}</div><div class="row"><input data-in style="flex:1 1 220px;font-size:19px" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="type it in English letters" aria-label="Answer"><button class="sec" data-c>Check</button></div>`;
    const inp = body.querySelector('[data-in]');
    const go = () => { if (over || !inp.value.trim()) return; const v = inp.value; const ok = q.a.some(a => norm2(a) === norm2(v)) || norm2(q.show) === norm2(v); mark(ok, ok ? '' : `Answer: ${esc(q.show)}`); };
    body.querySelector('[data-c]').onclick = go;
    inp.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); go(); } };
  }
}

// ---------- LISTEN & SPEAK ----------
const LSN = { mode: 'meaning' };
let SENTS = null; const heardLately = [];
function sentencePool() {
  if (!SENTS) {
    const all = IDS.map(id => ITEMS[id]), add = (e, lv) => SENTS.push({ r: e[0].replace(/^\w+: /, ''), en: e[1].replace(/^[A-Za-z]+: /, ''), jp: e[2], k: e[3], lv });
    SENTS = []; LESSONS.forEach(g => g.ex.forEach(e => add(e, g.lv))); STORIES.forEach(st => st.s.forEach(e => add(e, st.lv)));
    SENTS.forEach(p => { p.ws = A.wordsIn(p.r, all); });
  }
  return SENTS;
}
// Favours sentences near the learner's listening level, built from words they know, and not heard recently.
function pickSentence(pool) {
  const w = pool.map(p => heardLately.includes(p) ? 0 : A.fit(A.difficulty(p.r, p.lv, p.ws.length ? learned(p.ws) / p.ws.length : null), S.ear));
  const it = pool[+A.pickWeighted(w)];
  heardLately.push(it); if (heardLately.length > 12) heardLately.shift();
  return it;
}
function heardSentence(skill, ok) { practised(skill, ok); if (skill === 'listen') S.ear = A.nextAbility(S.ear, ok); save(); }
const playRow = `<div class="row" style="justify-content:center"><button class="sec" id="p1">${SPK.replace('aria-hidden', 'width="20" height="20" aria-hidden')} Play</button><button class="ghost" id="p2">Slow</button></div>`;
const bindPlayRow = it => { $('#p1').onclick = () => say(it.jp); $('#p2').onclick = () => say(it.jp, .65); };
const sentenceAnswer = it => `<div class="answer"><div style="font-size:24px;font-weight:600;line-height:1.5">${gloss(it.r)}</div><div class="mut">${esc(it.en)}</div></div>`;
function mountMeaning(fl, it, pool, onDone) {
  const opts = shuffle([it, ...shuffle(pool.filter(p => p.en !== it.en)).slice(0, 3)]);
  fl.innerHTML = `<div class="kind">Listen and choose the meaning</div>${playRow}<div class="choices" style="grid-template-columns:1fr;max-width:none">${opts.map((o, i) => `<button data-i="${i}" style="font-size:17px;text-align:left">${esc(o.en)}</button>`).join('')}</div><div id="lb"></div>`;
  bindPlayRow(it); say(it.jp);
  fl.querySelectorAll('[data-i]').forEach(b => b.onclick = () => {
    if ($('#lb').innerHTML) return;
    const ok = opts[+b.dataset.i] === it; b.classList.add(ok ? 'right' : 'wrong'); fl.querySelector(`[data-i="${opts.indexOf(it)}"]`).classList.add('right');
    $('#lb').innerHTML = sentenceAnswer(it); heardSentence('listen', ok); onDone(ok); refreshCaps();
  });
}
V.listen = () => {
  const pool = sentencePool(), it = pickSentence(pool);
  view(`<section class="band"><div class="wrap stage">
    <h1>Listen &amp; speak</h1>
    <p class="mut">Train your ear and your mouth with real sentences from the lessons and stories, chosen to suit your level.</p>
    <div class="seg" id="lm" style="margin:12px 0 18px">${[['meaning', 'What does it mean?'], ['dictation', 'Write what you hear'], ['speak', 'Say it']].map(([k, l]) => `<button data-k="${k}" class="${LSN.mode === k ? 'on' : ''}">${l}</button>`).join('')}</div>
    <p class="badt" data-need="novoice">No Japanese voice is available here, so these drills can't play audio. Add a Japanese voice to your system, or open this page on claude.ai.</p>
    <div class="flash" id="lf"></div><div id="la"></div>
  </div></section>`);
  $('#lm').onclick = e => { const b = e.target.closest('button'); if (b) { LSN.mode = b.dataset.k; V.listen(); } };
  const fl = $('#lf'), act = $('#la');
  const playBtns = playRow, bindPlay = () => bindPlayRow(it), answer = () => sentenceAnswer(it);
  const nextBtn = () => `<button class="pri" id="lnext" style="width:100%;margin-top:14px">Next sentence</button>`;
  const bindNext = () => { $('#lnext').onclick = () => V.listen(); };
  if (LSN.mode === 'meaning') {
    mountMeaning(fl, it, pool, ok => { act.innerHTML = nextBtn(); bindNext(); if (ok) addXP(3, 'listen'); });
  } else if (LSN.mode === 'dictation') {
    fl.innerHTML = `<div class="kind">Type what you hear, in English letters</div>${playBtns}${typeBox('din', 'e.g. watashi wa gakusei desu')}<div id="lb"></div>`;
    bindPlay(); say(it.jp); const inp = $('#din'); setTimeout(() => inp.focus(), 30);
    act.innerHTML = `<button class="pri" id="dchk" style="width:100%;margin-top:14px">Check</button>`;
    const go = () => {
      if ($('#lb').innerHTML || !inp.value.trim()) return;
      const s = Math.round(100 * Math.max(sim(norm2(inp.value), norm2(it.k)), sim(norm2(inp.value), norm2(it.r))));
      $('#lb').innerHTML = `<p class="${s >= 85 ? 'okt' : 'badt'}">${s}% match</p>${answer()}`;
      act.innerHTML = nextBtn(); bindNext(); heardSentence('listen', s >= 85); if (s >= 85) addXP(4, 'listen'); refreshCaps();
    };
    $('#dchk').onclick = go; inp.onkeydown = e => { if (e.key === 'Enter') go(); };
  } else {
    fl.innerHTML = `<div class="kind">Listen, then say it yourself</div><div style="font-size:26px;font-weight:600;line-height:1.5">${gloss(it.r)}</div><div class="mut">${esc(it.en)}</div>${playBtns}
      <div data-need="dict" style="margin-top:12px">${micBtn('rec', 'Tap and speak')}<p id="heard" style="font-size:20px;min-height:30px"></p><p id="sres"></p></div>
      <div data-need="nodict" style="margin-top:12px"><p class="small mut">Speech checking isn't available here. Copy the audio out loud (shadowing), then rate yourself.</p><div class="row" style="justify-content:center"><button class="ghost" id="selfok">I said it smoothly</button><button class="ghost" id="selfno">Needs more practice</button></div></div>`;
    bindPlay(); say(it.jp);
    let heard = '';
    const score = () => {
      if (!heard.trim()) return;
      const s = spokenScore(heard, it.jp, it.k);
      $('#sres').innerHTML = `<b class="${s >= 75 ? 'okt' : 'badt'}">${s}% match</b>. ${s >= 90 ? 'Excellent pronunciation!' : s >= 75 ? 'Good! Small differences.' : 'Listen again and try once more.'}`;
      if (!act.innerHTML) { heardSentence('speak', s >= 75); if (s >= 75) addXP(5, 'speak'); }
      act.innerHTML = nextBtn(); bindNext();
    };
    $('#rec').onclick = () => { heard = ''; $('#heard').textContent = ''; $('#sres').textContent = ''; listen(ev => {
      if (cur !== 'listen') return;
      if (ev.partial != null) $('#heard').textContent = heardText(heard + ev.partial);
      if (ev.final != null) { heard += ev.final; $('#heard').textContent = heardText(heard); }
      if (ev.state) { const b = $('#rec'); if (b) { b.classList.toggle('live', ev.state === 'listening'); b.lastChild.textContent = ev.state === 'listening' ? 'Listening… tap to stop' : 'Tap and speak again'; } }
    }, score); };
    $('#selfok').onclick = () => { heardSentence('speak', true); addXP(3, 'speak'); V.listen(); };
    $('#selfno').onclick = () => { heardSentence('speak', false); V.listen(); };
  }
  refreshCaps();
};

// ---------- STORIES ----------
const allStories = () => [...STORIES, ...S.gen];
V.stories = () => {
  view(`<section class="band"><div class="wrap">
    <h1>Stories</h1>
    <p class="mut">Short stories and conversations in romaji with audio. Listen first, then tap a line to see the English.</p>
    <div class="grid" style="margin-top:16px">${allStories().map(r => `<a class="tile" href="#story-${r.id}"><div class="row" style="justify-content:space-between"><span class="chip">${lvName(r.lv)}${r.ai ? ' · AI' : ''}</span>${S.read[r.id] ? '<span class="chip mat">Done</span>' : ''}</div>
      <h3 style="font-size:22px;margin-top:10px">${esc(r.title)}</h3><p class="mut small">${esc(r.en)} · ${r.s.length} lines</p></a>`).join('')}</div>
    <div class="card" style="margin-top:22px" data-need="sample">
      <h2>Make a new story</h2>
      <p class="small mut">Claude writes a fresh story at your level, in romaji with English and audio. It's saved here for you.</p>
      <div class="row"><select id="glv" aria-label="Level">${['N5', 'N4', 'N3'].map(l => `<option value="${l}" ${S.set.tlvl === l ? 'selected' : ''}>${lvName(l)}</option>`).join('')}</select>
      <input id="gtopic" placeholder="Topic, e.g. a rainy day in Osaka" style="flex:1 1 240px" aria-label="Topic"><button class="pri" id="gen">Write it</button></div>
      <p id="gstat" class="small mut"></p>
    </div>
  </div></section>`);
  const g = $('#gen');
  if (g) g.onclick = async () => {
    if (!sample) return;
    const lv = $('#glv').value, topic = $('#gtopic').value.trim() || 'everyday life in Japan';
    g.disabled = true; $('#gstat').textContent = 'Writing… this can take up to a minute.';
    const guide = { N5: 'Use only N5 grammar (desu/masu, basic particles, simple past) and very common words.', N4: 'Use N4 grammar (te-form, plain forms, tai, kara, potential) and everyday vocabulary.', N3: 'Use natural N3-level grammar and vocabulary; mix polite and plain styles where natural.' }[lv];
    try {
      const r = await sample.json(`Write a short graded Japanese story for an English-speaking learner at JLPT ${lv} level who learns by listening and speaking. Topic: ${topic}. ${guide} 7 to 10 short sentences forming a small story with a clear ending.
For each sentence give: "romaji" (Hepburn, lowercase, words separated by spaces, particles written wa / o / e), "jp" (the same sentence in normal Japanese writing, used only for text-to-speech) and "en" (English translation).
Reply with only JSON: {"title":"title in romaji","en":"English title","s":[{"romaji":"...","jp":"...","en":"..."}]}`, { cache: false });
      const s = Array.isArray(r?.s) ? r.s.filter(x => x && x.romaji && x.jp).map(x => [String(x.romaji), String(x.en || ''), String(x.jp), '']) : [];
      if (!s.length) throw { code: 'invalid_json' };
      const st = { id: 'g' + Date.now().toString(36), lv: +lv.slice(1), ai: 1, title: String(r.title || topic).replace(/[぀-ヿ㐀-鿿]/g, ''), en: String(r.en || topic), s };
      S.gen.unshift(st); S.gen = S.gen.slice(0, 12); save();
      location.hash = '#story-' + st.id;
    } catch (e) {
      if (e.code === 'not_granted' || e.code === 'sampling_disabled') { sample = null; refreshCaps(); }
      $('#gstat').textContent = e.code === 'rate_limited' ? 'Claude is busy. Try again shortly.' : 'Couldn\'t write a story that time. Try again.';
      g.disabled = false;
    }
  };
};
V.story = id => {
  const r = allStories().find(x => x.id === id); if (!r) { location.hash = '#stories'; return; }
  let showAll = false, playing = false;
  view(`<section class="band"><div class="wrap" style="max-width:860px">
    <a href="#stories" class="small mut">← All stories</a>
    <p class="small mut" style="margin:14px 0 0">${lvName(r.lv)}${r.ai ? ' · written by Claude' : ''}</p>
    <h1>${esc(r.title)}</h1><p class="mut">${esc(r.en)}</p>
    <div class="row" style="margin:12px 0"><button class="sec" id="pall" data-need="voice">Play all</button><button class="ghost" id="tall">Show all English</button></div>
    <div id="sents">${r.s.map((s, i) => `<button class="sent" data-i="${i}" style="font-family:inherit;font-weight:500;line-height:1.6">${gloss(s[0])}<span class="en hidden">${esc(s[1])}</span></button>`).join('')}</div>
    ${r.q ? `<h2 style="margin-top:24px">Check your understanding</h2><div id="sq">${r.q.map((q, i) => `<div class="card" style="margin-top:10px" data-q="${i}"><p style="margin:0 0 8px;font-weight:600">${esc(q[0])}</p><div class="row">${q[1].map((c, j) => `<button class="ghost sm" data-c="${j}">${esc(c)}</button>`).join('')}</div><p class="small fb" style="margin:6px 0 0"></p></div>`).join('')}</div>` : ''}
    <div class="row" style="margin-top:18px"><button class="pri" id="fin">${S.read[r.id] ? 'Done again' : 'Finished'}</button>${r.ai ? '<button class="ghost" id="del">Delete this story</button>' : ''}</div>
  </div></section>`);
  const lines = $$('.sent');
  lines.forEach(b => b.onclick = () => { b.querySelector('.en').classList.toggle('hidden'); say(r.s[+b.dataset.i][2]); });
  $('#tall').onclick = () => { showAll = !showAll; lines.forEach(b => b.querySelector('.en').classList.toggle('hidden', !showAll)); $('#tall').textContent = showAll ? 'Hide English' : 'Show all English'; };
  $('#pall').onclick = async () => {
    if (playing) { playing = false; stopSay(); $('#pall').textContent = 'Play all'; return; }
    playing = true; $('#pall').textContent = 'Stop';
    for (let i = 0; i < r.s.length && playing && cur === 'story'; i++) {
      lines.forEach(l => l.classList.remove('playing')); lines[i].classList.add('playing');
      await say(r.s[i][2]); await new Promise(res => setTimeout(res, 350));
    }
    lines.forEach(l => l.classList.remove('playing')); playing = false; const b = $('#pall'); if (b) b.textContent = 'Play all';
  };
  $$('#sq [data-q]').forEach(card => card.querySelectorAll('[data-c]').forEach(btn => btn.onclick = () => {
    const q = r.q[+card.dataset.q], ok = +btn.dataset.c === q[2];
    card.querySelectorAll('[data-c]').forEach(x => { x.disabled = true; if (+x.dataset.c === q[2]) x.classList.add('sec'); });
    $('.fb', card).innerHTML = ok ? '<span class="okt">Correct!</span>' : `<span class="badt">Not quite.</span> The answer is "${esc(q[1][q[2]])}".`;
    if (ok) addXP(2, 'read');
  }));
  $('#fin').onclick = () => { const first = !S.read[r.id]; S.read[r.id] = 1; addXP(first ? 15 : 5, 'read'); toast(first ? '+15 XP. yoku dekimashita!' : '+5 XP'); location.hash = '#stories'; };
  const del = $('#del'); if (del) del.onclick = () => { S.gen = S.gen.filter(x => x.id !== r.id); delete S.read[r.id]; save(); location.hash = '#stories'; };
};

// ---------- verb drill: type the asked form; weak forms come up more ----------
const VB = window.VERBS, VERB_IDS = IDS.filter(id => ITEMS[id].c === 'verbs');
const VD = { forms: null };
V.verbs = () => {
  const all = Object.keys(VB.FORMS), on = VD.forms || all;
  const stat = f => S.vf[f] || { n: 0, ok: 0 };
  view(`<section class="band"><div class="wrap" style="max-width:760px">
    <a href="#lessons" class="small mut">← Lessons</a>
    <h1>Verb drill</h1>
    <p class="mut">Type the form that's asked for, in English letters. Forms you get wrong come up more often.</p>
    <div class="row" id="vfs" style="margin:10px 0">${all.map(f => { const t = stat(f); return `<button class="sm ${on.includes(f) ? 'sec' : 'ghost'}" data-f="${f}">${VB.FORMS[f].label}${t.n ? ` · ${Math.round(100 * t.ok / t.n)}%` : ''}</button>`; }).join('')}</div>
    <div class="card" id="vcard"></div>
  </div></section>`);
  $$('#vfs [data-f]').forEach(b => b.onclick = () => {
    const f = b.dataset.f, cur = VD.forms || all.slice();
    const next = cur.includes(f) ? cur.filter(x => x !== f) : [...cur, f];
    VD.forms = next.length ? next : all.slice(); V.verbs();
  });
  let n = 0, right = 0;
  const pickForm = () => {
    const fs = VD.forms || all, w = fs.map(f => { const t = stat(f); return t.n ? 1 + 3 * (1 - t.ok / t.n) : 2; });
    let r = Math.random() * w.reduce((a, b) => a + b, 0); for (let i = 0; i < fs.length; i++) { r -= w[i]; if (r <= 0) return fs[i]; } return fs[0];
  };
  const pickVerb = () => { const known = VERB_IDS.filter(id => S.srs[id]); const pool = known.length >= 8 && Math.random() < .7 ? known : VERB_IDS; return ITEMS[pool[Math.floor(Math.random() * pool.length)]]; };
  const ask = () => {
    if (n >= 10) {
      $('#vcard').innerHTML = `<div style="text-align:center"><h2>otsukaresama!</h2><p>You got ${right} of 10.</p><div class="row" style="justify-content:center"><button class="pri" id="vagain">Another 10</button><a class="btn ghost" href="#lessons">Back to lessons</a></div></div>`;
      $('#vagain').onclick = () => V.verbs(); return;
    }
    const it = pickVerb(), f = pickForm(), ans = VB.conjugate(it.r, f);
    $('#vcard').innerHTML = `<div class="small mut">${n + 1} of 10 · ${VB.FORMS[f].label}</div>
      <p style="font-size:20px;margin:8px 0 12px">${esc(VB.FORMS[f].en[0].toUpperCase() + VB.FORMS[f].en.slice(1))} of <b>${esc(it.r)}</b> <span class="mut">(${esc(it.m)})</span></p>
      <div class="row"><input class="ans-in" id="vin" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="type it in English letters" aria-label="Your answer" style="flex:1 1 220px;font-family:inherit"><button class="sec" id="vck">Check</button></div>
      <div id="vfb" style="margin-top:10px"></div>`;
    const inp = $('#vin'); inp.focus();
    const check = () => {
      const v = inp.value.trim(); if (!v) return;
      const ok = norm2(v.replace(/\s+/g, '')) === norm2(ans.replace(/\s+/g, ''));
      const t = S.vf[f] = stat(f); t.n++; if (ok) { t.ok++; right++; addXP(2, 'verb'); } else save();
      n++;
      $('#vfb').innerHTML = `<p class="${ok ? 'okt' : 'badt'}" style="margin:0">${ok ? 'Correct!' : 'Not quite.'}</p><div class="row" style="margin-top:4px"><span style="font-size:22px;font-weight:600">${esc(ans)}</span>${spk(K.romajiToKana(ans.replace(/\s+/g, '')))}</div>${ok ? '' : `<div class="small mut">You typed: ${esc(v)}</div>`}
        <button class="pri" id="vnext" style="margin-top:10px">${n >= 10 ? 'See results' : 'Next'}</button>`;
      inp.disabled = true; $('#vck').disabled = true; refreshCaps();
      if (S.set.auto) say(K.romajiToKana(ans.replace(/\s+/g, '')));
      const nx = $('#vnext'); nx.focus(); nx.onclick = ask;
    };
    $('#vck').onclick = check; inp.addEventListener('keydown', e => { if (e.key === 'Enter') check(); });
  };
  ask();
};

// ---------- sentence builder: tap the words into order ----------
let SBP = null;
function buildPool() {
  if (SBP) return SBP;
  const add = (r, en, jp, lv) => {
    const t = String(r).toLowerCase().replace(/^[a-z ]+: /, '').replace(/[^a-z' ]/g, ' ').split(/\s+/).filter(Boolean);
    const e = String(en).replace(/^[A-Za-z]+: /, '');
    if (t.length >= 3 && t.length <= 9 && !/[“"]/.test(e)) SBP.push({ t, en: e, jp, lv });
  };
  SBP = [];
  LESSONS.forEach(g => g.ex.forEach(e => add(e[0], e[1], e[2], g.lv)));
  STORIES.forEach(st => st.s.forEach(e => add(e[0], e[1], e[2], st.lv)));
  (window.DIALOGUES || []).forEach(d => d.l.forEach(e => add(e[1], e[2], e[3], d.lv)));
  return SBP;
}
const SBS = { lv: 5 };
V.build = () => {
  const pool = buildPool().filter(x => x.lv === SBS.lv || (SBS.lv === 4 && x.lv === 3));
  view(`<section class="band"><div class="wrap" style="max-width:760px">
    <a href="#lessons" class="small mut">← Lessons</a>
    <h1>Sentence builder</h1>
    <p class="mut">Tap the words to build the Japanese sentence. Tap a word in your sentence to take it back.</p>
    <div class="row" style="margin:10px 0">${[5, 4].map(l => `<button class="sm ${SBS.lv === l ? 'sec' : 'ghost'}" data-lv="${l}">${lvName(l)}</button>`).join('')}<span class="small mut">${pool.length} sentences</span></div>
    <div class="card" id="sbc"></div>
  </div></section>`);
  $$('[data-lv]').forEach(b => b.onclick = () => { SBS.lv = +b.dataset.lv; V.build(); });
  let n = 0, right = 0; const used = new Set();
  const ask = () => {
    if (n >= 10) {
      $('#sbc').innerHTML = `<div style="text-align:center"><h2>otsukaresama!</h2><p>You built ${right} of 10 sentences right the first time.</p><div class="row" style="justify-content:center"><button class="pri" id="sbagain">Another 10</button><a class="btn ghost" href="#lessons">Back to lessons</a></div></div>`;
      $('#sbagain').onclick = () => V.build(); return;
    }
    let it; do { it = pool[Math.floor(Math.random() * pool.length)]; } while (used.has(it) && used.size < pool.length); used.add(it);
    const tiles = it.t.map((w, i) => ({ w, i }));
    for (let i = tiles.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [tiles[i], tiles[j]] = [tiles[j], tiles[i]]; }
    if (tiles.every((x, k) => x.w === it.t[k]) && tiles.length > 1) tiles.push(tiles.shift());
    let built = [], tries = 0;
    $('#sbc').innerHTML = `<div class="small mut">${n + 1} of 10</div>
      <p style="font-size:20px;margin:8px 0 12px">“${esc(it.en)}”</p>
      <div id="sbans" class="sbrow ans"></div><div id="sbbank" class="sbrow"></div>
      <div class="row" style="margin-top:12px"><button class="sec" id="sbck" disabled>Check</button><button class="ghost" id="sbsk">Show me</button></div><div id="sbfb" style="margin-top:10px"></div>`;
    const draw = () => {
      $('#sbans').innerHTML = built.length ? built.map((x, k) => `<button class="tile-w on" data-k="${k}">${esc(x.w)}</button>`).join('') : '<span class="small mut">Your sentence appears here</span>';
      $('#sbbank').innerHTML = tiles.map((x, k) => built.includes(x) ? `<button class="tile-w gone" disabled>${esc(x.w)}</button>` : `<button class="tile-w" data-b="${k}">${esc(x.w)}</button>`).join('');
      $$('#sbans [data-k]').forEach(b => b.onclick = () => { built.splice(+b.dataset.k, 1); draw(); });
      $$('#sbbank [data-b]').forEach(b => b.onclick = () => { built.push(tiles[+b.dataset.b]); draw(); });
      $('#sbck').disabled = built.length !== tiles.length;
    };
    const finish = ok => {
      n++; if (ok && tries === 1) { right++; addXP(3, 'build'); } else save();
      $('#sbans').innerHTML = `<span style="font-size:22px;font-weight:600;line-height:1.6">${gloss(it.t.join(' '))}</span>`;
      $('#sbbank').innerHTML = ''; $('#sbck').remove(); $('#sbsk').remove();
      $('#sbfb').innerHTML = `<p class="${ok ? 'okt' : 'mut'}" style="margin:0">${ok ? (tries === 1 ? 'Correct!' : 'Got it!') : 'Here is the sentence.'}</p><div class="row" style="margin-top:6px">${spk(it.jp)}<button class="pri" id="sbnext">${n >= 10 ? 'See results' : 'Next'}</button></div>`;
      refreshCaps(); if (S.set.auto) say(it.jp);
      const nx = $('#sbnext'); nx.focus(); nx.onclick = ask;
    };
    $('#sbck').onclick = () => {
      tries++;
      if (built.map(x => x.w).join(' ') === it.t.join(' ')) finish(true);
      else { $('#sbfb').innerHTML = '<p class="badt" style="margin:0">Not quite. Tap words in your sentence to move them back, then try again.</p>'; }
    };
    $('#sbsk').onclick = () => finish(false);
    draw();
  };
  ask();
};

// ---------- dialogues: listen, then play one side ----------
const DLGS = window.DIALOGUES || [];
const bare = r => String(r).toLowerCase().replace(/^[a-z ]+: /, '').replace(/[^a-z' ]/g, ' ').replace(/\s+/g, ' ').trim();
V.talk = () => {
  const grp = [5, 4].map(lv => ({ lv, ds: DLGS.filter(d => d.lv === lv) }));
  view(`<section class="band"><div class="wrap">
    <h1>Dialogues</h1>
    <p class="mut">Everyday conversations. Listen first, then play one side: you see what to say in English and type it in Japanese (English letters).</p>
    ${grp.map(g => `<h2 style="margin-top:24px">${lvName(g.lv)}</h2><div class="grid">${g.ds.map(d => `<a class="tile" href="#talk-${d.id}"><div class="row" style="justify-content:space-between"><span class="chip">${d.l.length} lines</span>${S.dlg[d.id] ? '<span class="chip mat">Done</span>' : ''}</div><h3 style="margin-top:8px">${esc(d.title)}</h3><p class="small mut">${esc(d.who.join(' and '))}</p></a>`).join('')}</div>`).join('')}
  </div></section>`);
};
V.talkOne = id => {
  const d = DLGS.find(x => x.id === id); if (!d) { location.hash = '#talk'; return; }
  let run = 0;
  const bubble = (ln, i, body) => `<div class="bub ${ln[0] ? 'b1' : 'b0'}" data-i="${i}"><div class="small mut">${esc(d.who[ln[0]])}</div>${body}</div>`;
  const said = (ln, i) => bubble(ln, i, `<div class="row" style="flex-wrap:nowrap;align-items:flex-start"><span style="flex:1;font-weight:600;line-height:1.6">${gloss(ln[1])}</span>${spk(ln[3])}</div><div class="small mut">${esc(ln[2])}</div>`);
  view(`<section class="band"><div class="wrap" style="max-width:760px">
    <a href="#talk" class="small mut">← All dialogues</a>
    <p class="small mut" style="margin:14px 0 0">${lvName(d.lv)}</p>
    <h1>${esc(d.title)}</h1>
    <div class="row" style="margin:12px 0"><button class="sec" id="dl">Listen</button>${d.who.map((w, k) => `<button class="ghost" data-be="${k}">Be ${esc(w)}</button>`).join('')}</div>
    <div id="chat"></div><div id="dfoot"></div>
  </div></section>`);
  const chat = $('#chat'), foot = $('#dfoot');
  const scroll = () => chat.lastElementChild?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  $('#dl').onclick = async () => {
    const me = ++run; stopSay(); chat.innerHTML = ''; foot.innerHTML = '';
    for (let i = 0; i < d.l.length && me === run && cur === 'talkOne'; i++) { chat.insertAdjacentHTML('beforeend', said(d.l[i], i)); scroll(); await say(d.l[i][3]); await new Promise(r => setTimeout(r, 350)); }
  };
  $$('[data-be]').forEach(b => b.onclick = async () => {
    const me = ++run, side = +b.dataset.be; stopSay(); chat.innerHTML = ''; foot.innerHTML = '';
    let right = 0, mine = 0;
    for (let i = 0; i < d.l.length && me === run && cur === 'talkOne'; i++) {
      const ln = d.l[i];
      if (ln[0] !== side) { chat.insertAdjacentHTML('beforeend', said(ln, i)); scroll(); await say(ln[3]); continue; }
      mine++;
      chat.insertAdjacentHTML('beforeend', bubble(ln, i, `<div class="small">Say: <b>“${esc(ln[2])}”</b></div>
        <div class="row" style="margin-top:6px"><input class="ans-in" data-in autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="type it in English letters" aria-label="Your line" style="flex:1 1 200px;font-family:inherit"><button class="sec sm" data-ck>Check</button><button class="ghost sm" data-sk>Show me</button></div>`));
      const el = chat.lastElementChild, inp = $('[data-in]', el); scroll(); inp.focus();
      const ok = await new Promise(res => {
        const go = skip => {
          const v = inp.value.trim(); if (!skip && !v) return;
          const score = skip ? 0 : sim(norm2(bare(v)), norm2(bare(ln[1])));
          res(score >= .85 ? 2 : score >= .75 ? 1 : 0);
        };
        $('[data-ck]', el).onclick = () => go(false); $('[data-sk]', el).onclick = () => go(true);
        inp.addEventListener('keydown', e => { if (e.key === 'Enter') go(false); });
      });
      if (me !== run) return;
      const typed = inp.value.trim();
      el.outerHTML = said(ln, i);
      const shown = chat.lastElementChild;
      shown.insertAdjacentHTML('beforeend', `<p class="small" style="margin:6px 0 0">${ok === 2 ? '<span class="okt">Correct!</span>' : ok === 1 ? `<span class="okt">Close!</span> <span class="mut">You typed: ${esc(typed)}</span>` : typed ? `<span class="badt">Not quite.</span> <span class="mut">You typed: ${esc(typed)}</span>` : '<span class="mut">Here is the line.</span>'}</p>`);
      if (ok) { right++; addXP(3, 'talk'); }
      await say(ln[3]);
    }
    if (me !== run) return;
    const first = !S.dlg[d.id]; S.dlg[d.id] = 1; addXP(first ? 10 : 3, 'talk'); save();
    foot.innerHTML = `<div class="card" style="margin-top:16px;text-align:center"><h2>otsukaresama!</h2><p>You got ${right} of ${mine} lines.</p><div class="row" style="justify-content:center"><button class="ghost" data-again>Try again</button><button class="ghost" data-other>Play the other side</button><a class="btn pri" href="#talk">More dialogues</a></div></div>`;
    $('[data-again]', foot).onclick = () => b.click();
    $('[data-other]', foot).onclick = () => $(`[data-be="${1 - side}"]`).click();
  });
};

// ---------- AI TUTOR ----------
const SCEN = [
  ['free', 'Free conversation', 'Chat about anything; follow the learner\'s lead.'],
  ['intro', 'Introducing yourself', 'Two people meeting for the first time: name, country, job, hobbies.'],
  ['cafe', 'Ordering at a café', 'The learner is a customer; you are the café staff.'],
  ['directions', 'Asking for directions', 'The learner is lost near a Tokyo train station; you are a helpful passer-by.'],
  ['shop', 'Shopping for clothes', 'You are a shop clerk: sizes, colours, prices, paying.'],
  ['hotel', 'Hotel check-in', 'You are the front desk: reservation, room, breakfast, check-out time.'],
  ['doctor', 'At the doctor', 'You are a doctor asking about symptoms and giving simple advice.'],
  ['weekend', 'Talking about the weekend', 'A friend asks what the learner did last weekend (practise past tense).'],
  ['plans', 'Making plans', 'Friends making plans to meet, in casual speech (plain forms).'],
  ['work', 'Job interview', 'You are an interviewer at a Japanese company; use polite speech and some keigo.'],
];
const TLV = { N5: 'absolute beginner (JLPT N5): very short, simple desu/masu sentences, the most common words', N4: 'elementary (JLPT N4): everyday polite Japanese, te-form, plain forms', N3: 'intermediate (JLPT N3): natural conversational Japanese' };
const TUT = { scen: 'free', msgs: [], turns: [], busy: false, ctl: null, en: false };
function tutorRules() {
  const sc = SCEN.find(s => s[0] === TUT.scen);
  return `You are a warm, encouraging Japanese conversation partner inside a language app. The learner is learning to SPEAK and UNDERSTAND Japanese and does not read Japanese script. Learner level: ${TLV[S.set.tlvl]}. Scenario: ${sc[1]} — ${sc[2]}
Rules:
- Stay in the scenario and reply in natural Japanese suited to the level, 1–3 short sentences, ending with a question or prompt that keeps the conversation going.
- The learner types Japanese in romaji (or speaks it, or writes English). Treat romaji as valid Japanese and never comment on spelling style (ou vs ō, si vs shi).
- If the learner's latest message has Japanese mistakes (grammar, particles, word choice, politeness), explain the fix briefly in English and give the corrected sentence in romaji, in "correction". If it was correct, "correction" is "". If they wrote in English, show how to say it in Japanese (romaji) in "correction", then continue.
- In every field the learner sees ("romaji", "correction", "suggest[].romaji", "you_said"), ${ROMAJI_RULE}
- "jp" is the same reply in normal Japanese writing. It is never shown; it is only used for text-to-speech.
- "you_said" is the learner's latest message written in romaji (useful when they spoke it). Use "" for the opening turn.
- "suggest" gives two short replies the learner could say next, at their level.
Reply with only JSON: {"romaji":"reply in romaji","jp":"reply in Japanese writing","en":"English translation of reply","correction":"","you_said":"","suggest":[{"romaji":"","jp":"","en":""},{"romaji":"","jp":"","en":""}]}`;
}
const noJP = s => String(s || '').replace(/[぀-ヿ㐀-鿿！-～]+/g, '').replace(/\s{2,}/g, ' ').trim();
V.tutor = () => {
  view(`<section class="band"><div class="wrap">
    <h1>Conversation tutor</h1>
    <p class="mut">Role-play real situations with Claude. Type in romaji or tap the mic and speak. It answers at your level, reads its reply out loud, corrects your mistakes and suggests what to say next.</p>
    <div data-need="sample">
    <div class="chatwrap" style="margin-top:14px">
      <div>
        <div class="field"><span>Level</span><div class="seg" id="tlv">${['N5', 'N4', 'N3'].map(l => `<button data-k="${l}" class="${S.set.tlvl === l ? 'on' : ''}">${lvName(l)}</button>`).join('')}</div></div>
        <div class="field"><span>Scenario</span><div class="scen" id="scen">${SCEN.map(s => `<button data-k="${s[0]}" class="${TUT.scen === s[0] ? 'on' : ''}">${s[1]}</button>`).join('')}</div></div>
      </div>
      <div class="card">
        <div class="row" style="justify-content:space-between"><b>${SCEN.find(s => s[0] === TUT.scen)[1]}</b>
          <div class="row"><label class="ck small"><input type="checkbox" id="ten" ${TUT.en ? 'checked' : ''}> English</label><button class="sm ghost" id="treset">New chat</button></div></div>
        <div class="log" id="log"></div>
        <div class="composer">
          <textarea id="tin" rows="2" placeholder="Type in romaji or English… (Enter to send)" aria-label="Your message" style="font-family:inherit"></textarea>
          <button class="icon ghost mic" id="tmic" data-need="dict" aria-label="Speak">${MIC}</button>
          <button class="pri" id="tsend">Send</button>
        </div>
        <div class="row small" style="margin-top:6px"><span class="mut">Speed:</span>
          <select id="tspd" style="min-height:36px;padding:4px 8px" aria-label="Tutor speed"><option value="quick" ${S.set.tutor === 'quick' ? 'selected' : ''}>Fast</option><option value="thorough" ${S.set.tutor === 'thorough' ? 'selected' : ''}>Thorough</option></select></div>
      </div>
    </div></div>
    <div class="card" data-need="nosample" style="margin-top:14px"><p>The AI tutor runs when this page is opened on claude.ai, using Claude from your own account. Everything else works here.</p></div>
  </div></section>`);
  drawLog();
  $('#tlv').onclick = e => { const b = e.target.closest('button'); if (b) { S.set.tlvl = b.dataset.k; save(); $$('#tlv button').forEach(x => x.classList.toggle('on', x === b)); } };
  $('#scen').onclick = e => { const b = e.target.closest('button'); if (!b) return; TUT.scen = b.dataset.k; resetChat(); V.tutor(); };
  $('#treset').onclick = () => { resetChat(); drawLog(); };
  $('#ten').onchange = e => { TUT.en = e.target.checked; drawLog(); };
  $('#tspd').onchange = e => { S.set.tutor = e.target.value; save(); };
  const tin = $('#tin');
  const send = () => { const v = tin.value.trim(); if (!v || TUT.busy) return; tin.value = ''; tutorSend(v); };
  $('#tsend').onclick = send;
  tin.onkeydown = e => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); send(); } };
  // Speaking sends the message straight away; the tutor writes back what you said in romaji.
  $('#tmic').onclick = () => {
    let heard = '';
    listen(ev => {
      if (cur !== 'tutor') return;
      if (ev.final != null) heard += ev.final;
      if (ev.state) $('#tmic')?.classList.toggle('live', ev.state === 'listening');
    }, () => { if (heard.trim() && cur === 'tutor') tutorSend(heard.trim(), true); });
  };
};
function resetChat() { TUT.ctl && TUT.ctl.abort(); TUT.msgs = []; TUT.turns = []; TUT.busy = false; }
function drawLog() {
  const log = $('#log'); if (!log) return;
  if (!TUT.msgs.length && !TUT.busy) {
    log.innerHTML = `<div style="margin:auto;text-align:center"><div class="jp" style="font-size:48px;color:var(--shu)">kaiwa</div><p class="mut">Start the role-play and the tutor will open the conversation.</p><button class="pri" id="tstart">Start conversation</button></div>`;
    $('#tstart').onclick = () => tutorSend('');
    return;
  }
  log.innerHTML = TUT.msgs.map((m, i) => m.me != null ? `<div class="msg me" style="font-family:inherit">${m.spoken ? (m.rom ? esc(m.rom) : '<span style="opacity:.8">(spoken)</span>') : esc(m.me)}</div>` : m.err ? `<div class="msg ai badt">${esc(m.err)}</div>` :
    `<div class="msg ai"><div class="row" style="flex-wrap:nowrap;align-items:flex-start"><div style="flex:1;font-size:19px;font-weight:600;line-height:1.5">${esc(m.ai.romaji)}</div>${spk(m.ai.jp)}</div>
     <div class="small mut ${TUT.en ? '' : 'hidden'}" data-en>${esc(m.ai.en)}</div>${TUT.en ? '' : `<button class="sm ghost" data-show="${i}" style="margin-top:4px">Show English</button>`}
     ${m.ai.corr ? `<div class="corr"><b>Correction:</b> ${esc(m.ai.corr)}</div>` : ''}
     ${i === TUT.msgs.length - 1 && m.ai.sug.length ? `<div class="sugs">${m.ai.sug.map(s => `<button data-sug="${esc(s.romaji)}" style="font-family:inherit">${esc(s.romaji)}<small>${esc(s.en)}</small></button>`).join('')}</div>` : ''}</div>`).join('')
    + (TUT.busy ? `<div class="msg ai mut">kangaechuu… (thinking) <button class="sm ghost" id="tstop">Stop</button></div>` : '');
  log.querySelectorAll('[data-show]').forEach(b => b.onclick = () => { b.previousElementSibling.classList.remove('hidden'); b.remove(); });
  log.querySelectorAll('[data-sug]').forEach(b => b.onclick = () => { const t = $('#tin'); t.value = b.dataset.sug; t.focus(); });
  const st = $('#tstop'); if (st) st.onclick = () => TUT.ctl && TUT.ctl.abort();
  log.scrollTop = log.scrollHeight;
  refreshCaps();
}
async function tutorSend(text, spoken) {
  if (!sample || TUT.busy) return;
  let mine = null;
  if (text) { mine = { me: text, spoken: !!spoken }; TUT.msgs.push(mine); TUT.turns.push({ role: 'user', content: spoken ? `(spoken) ${text}` : text }); S.tutorN++; addXP(5, 'tutor'); }
  else TUT.turns.push({ role: 'user', content: '(Start the role-play: greet me and open the scenario with a first question.)' });
  TUT.busy = true; drawLog();
  const ctl = new AbortController(); TUT.ctl = ctl;
  try {
    const r = await sample.json([{ role: 'user', content: tutorRules() }, ...TUT.turns.slice(-16)], { cache: false, signal: ctl.signal, modelTier: S.set.tutor === 'thorough' ? 'default' : 'quick' });
    const m = { romaji: noJP(r?.romaji), jp: String(r?.jp || ''), en: String(r?.en || ''), corr: noJP(r?.correction), sug: Array.isArray(r?.suggest) ? r.suggest.slice(0, 3).filter(s => s && s.romaji).map(s => ({ romaji: noJP(s.romaji), en: String(s.en || '') })) : [] };
    if (!m.romaji) throw { code: 'invalid_json' };
    if (mine && spoken) mine.rom = noJP(r?.you_said);
    TUT.msgs.push({ ai: m }); TUT.turns.push({ role: 'assistant', content: JSON.stringify(r) });
    if (S.set.auto && m.jp) say(m.jp);
  } catch (e) {
    if (e.code === 'not_granted' || e.code === 'sampling_disabled') { sample = null; if (cur === 'tutor') V.tutor(); return; }
    if (e.code !== 'cancelled') TUT.msgs.push({ err: e.code === 'rate_limited' ? 'The tutor is busy right now. Wait a minute and send again.' : 'That reply didn\'t come through. Send your message again.' });
  } finally {
    if (TUT.ctl === ctl) { TUT.busy = false; TUT.ctl = null; }
    if (cur === 'tutor') drawLog();
  }
}

// ---------- PROGRESS ----------
function weakSpots() {
  const here = skillsHere(), weak = A.weakest(S.sk, here);
  const byL = {}; missedQs(false).forEach(k => { const l = QS[k].l.id; (byL[l] = byL[l] || []).push(k); });
  const ls = Object.entries(byL).sort((a, b) => b[1].length - a[1].length).slice(0, 4);
  const hard = Object.keys(S.srs).filter(id => ITEMS[id] && S.srs[id].l >= 2 && S.srs[id].i < 21).sort((a, b) => S.srs[b].l - S.srs[a].l).slice(0, 10);
  return { here, weak, ls, hard };
}
function weakHTML(w) {
  const row = (name, note, bar, act) => `<div style="margin-bottom:14px"><div class="row" style="justify-content:space-between;flex-wrap:nowrap"><span><b>${name}</b><br><span class="small mut">${note}</span></span>${act}</div>${bar}</div>`;
  const skills = w.here.map(k => { const s = S.sk[k], ok = A.judged(S.sk, k), p = ok ? Math.round(s.p * 100) : 0;
    return row(SKL[k], ok ? `${p}% right lately${k === w.weak ? ' · your weakest, so you get more of it' : ''}` : 'Not enough practice yet to judge',
      `<div class="bar ai" style="margin-top:6px"><i style="width:${p}%"></i></div>`, `<button class="sm ghost" data-wk="${k}" style="flex:none" aria-label="Practise ${SKL[k].toLowerCase()}">Practise</button>`); }).join('');
  const lessons = w.ls.map(([id, ks]) => row(`Lesson ${LESSON[id].n}: ${esc(shortTitle(LESSON[id].title))}`, `${ks.length} question${ks.length > 1 ? 's' : ''} to get right`, '', `<button class="sm ghost" data-wl="${id}" style="flex:none" aria-label="Practise lesson ${LESSON[id].n}">Practise</button>`)).join('');
  return `<h2 style="margin-top:24px">Your weak spots</h2><div class="two">
    <div><h3>Skills</h3>${skills}</div>
    <div><h3>Lessons</h3>${lessons || '<p class="mut">No missed lesson questions waiting.</p>'}
      <h3 style="margin-top:20px">Words that keep slipping</h3>${w.hard.length ? `<p>${w.hard.map(id => `<b>${esc(ITEMS[id].r)}</b> (${esc(ITEMS[id].m)})`).join(', ')}</p><button class="sm ghost" id="wh">Practise these words</button>` : '<p class="mut">None so far.</p>'}</div>
  </div>`;
}
function bindWeak(w) {
  $$('[data-wk]').forEach(b => b.onclick = () => startQueue(shuffle(Object.keys(S.srs).filter(id => ITEMS[id])).slice(0, 12), { cram: true, force: SKMODE[b.dataset.wk] }));
  $$('[data-wl]').forEach(b => b.onclick = () => startQueue(w.ls.find(e => e[0] === b.dataset.wl)[1].map(k => 'q:' + k)));
  const h = $('#wh'); if (h) h.onclick = () => startQueue(shuffle(w.hard), { cram: true });
}
V.progress = () => {
  const ws = weakSpots();
  const m = model(), L = level(S.xp), base = lvXP(L), nextX = lvXP(L + 1);
  const start = dayDue(0), fc = new Array(7).fill(0);
  Object.entries(S.srs).forEach(([id, c]) => { if (!ITEMS[id]) return; const i = c.d <= Date.now() ? 0 : Math.floor((c.d - start) / DAY); if (i >= 0 && i < 7) fc[i]++; });
  const mx = Math.max(1, ...fc), dn = ['Today', 'Tmrw'], wd = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const last14 = Array.from({ length: 14 }, (_, i) => { const d = new Date(); d.setDate(d.getDate() - 13 + i); return { d, x: S.days[dkey(d)]?.x || 0 }; });
  const mx14 = Math.max(S.set.goal, ...last14.map(x => x.x));
  const cats = Object.entries(CATS).map(([k, l]) => { const ids = IDS.filter(id => ITEMS[id].c === k); return { l, n: learned(ids), t: ids.length }; });
  const tot = k => Object.values(S.days).reduce((a, d) => a + (d[k] || 0), 0);
  let best = 0, run = 0; Object.keys(S.days).sort().forEach((k, i, arr) => { const prev = i && (new Date(k) - new Date(arr[i - 1])) / DAY; run = S.days[k].x > 0 ? (prev === 1 ? run + 1 : 1) : 0; best = Math.max(best, run); });
  view(`<section class="band"><div class="wrap">
    <h1>Progress</h1>
    <div class="grid" style="margin-top:14px">
      <div class="card"><div class="big-n">Lv ${L}</div><div class="mut">${S.xp} XP · ${nextX - S.xp} to level ${L + 1}</div><div class="bar" style="margin-top:8px"><i style="width:${pct(S.xp - base, nextX - base)}%"></i></div></div>
      <div class="card"><div class="big-n">${streak()}</div><div class="mut">day streak · best ${Math.max(best, streak())}</div></div>
      <div class="card"><div class="big-n">${pct(S.rv.ok, S.rv.n)}%</div><div class="mut">recall rate over ${S.rv.n} reviews</div></div>
      <div class="card"><div class="big-n">${m.wL}</div><div class="mut">words learned of ${IDS.length}</div></div>
    </div>
    <div class="two" style="margin-top:24px">
      <div><h2>Reviews coming up</h2><div class="fbars">${fc.map((n, i) => { const d = new Date(); d.setDate(d.getDate() + i); return `<div><span>${n}</span><i class="${i ? '' : 't'}" style="height:${(n / mx) * 100}%"></i><span class="mut">${dn[i] || wd[d.getDay()]}</span></div>`; }).join('')}</div></div>
      <div><h2>XP, last 14 days</h2><div class="fbars" style="grid-template-columns:repeat(14,minmax(0,1fr))">${last14.map(x => `<div><i class="${x.x >= S.set.goal ? 't' : ''}" style="height:${(x.x / mx14) * 100}%" title="${x.x} XP"></i><span class="mut" style="font-size:11px">${x.d.getDate()}</span></div>`).join('')}</div><p class="small mut">Red bars met your goal of ${S.set.goal} XP.</p></div>
    </div>
    ${weakHTML(ws)}
    <h2 style="margin-top:24px">Activity</h2>${heat(26)}
    <div class="two" style="margin-top:24px">
      <div><h2>Words by topic</h2>${cats.map(c => `<div style="margin-bottom:8px"><div class="row small" style="justify-content:space-between"><span>${c.l}</span><span class="mut">${c.n} / ${c.t}</span></div><div class="bar ai"><i style="width:${pct(c.n, c.t)}%"></i></div></div>`).join('')}</div>
      <div><h2>Listening and speaking</h2><p>${tot('listen')} listening drills · ${tot('speak')} speaking drills · ${S.tutorN} tutor messages</p>
        <h2 style="margin-top:20px">Lessons</h2><p>${m.gDone} of ${LESSONS.length} lessons complete.</p><a class="btn pri" href="#lesson-${nextLesson().id}">Next lesson: ${esc(shortTitle(nextLesson().title))}</a></div>
    </div>
  </div></section>`);
  bindWeak(ws);
};

// ---------- admin page ----------
const fmtD = t => t?.toDate ? t.toDate().toLocaleDateString() : '—';
V.admin = async () => {
  if (!isAdmin()) { view('<div class="wrap band"><h1>Admin</h1><p class="mut">Only the admin account can see this page.</p></div>'); return; }
  view('<div class="wrap band"><h1>Admin</h1><p class="mut">Loading accounts…</p></div>');
  let rows;
  try { rows = (await fs.collection('users').get()).docs.map(d => ({ id: d.id, ...d.data() })); }
  catch { view('<div class="wrap band"><h1>Admin</h1><p class="badt">Couldn\'t load accounts.</p></div>'); return; }
  if (cur !== 'admin') return;
  rows.sort((a, b) => (b.last?.seconds || 0) - (a.last?.seconds || 0));
  view(`<div class="wrap band"><h1>Admin</h1>
    <p class="mut">${rows.length} account${rows.length === 1 ? '' : 's'}. Guests aren't listed: their progress stays in their own browser.</p>
    <div style="overflow-x:auto"><table class="adm"><thead><tr><th>Username</th><th>Email</th><th>Sign-in</th><th>Joined</th><th>Last active</th><th>XP</th><th>Words</th><th>Lessons</th><th></th></tr></thead><tbody>
    ${rows.map(r => `<tr data-u="${esc(r.id)}"><td><b>${esc(r.username || '—')}</b></td><td>${esc(r.email || '')}</td><td>${r.provider === 'google.com' ? 'Google' : 'Email'}</td><td>${fmtD(r.created)}</td><td>${fmtD(r.last)}</td><td>${r.xp ?? '—'}</td><td>${r.words ?? '—'}</td><td>${r.lessons ?? '—'}</td>
      <td style="white-space:nowrap">${r.id === fbUser.uid ? '<span class="small mut">you</span>' : `${r.uname ? '<button class="sm ghost" data-a="name">Reset username</button>' : ''}<button class="sm ghost" data-a="del">Delete data</button>`}</td></tr>`).join('')}
    </tbody></table></div>
    <p class="small mut" style="margin-top:12px">Delete data removes the account's username and saved progress. Their sign-in itself can only be removed in the Firebase console (Authentication → Users).</p>
    <div id="admc"></div></div>`);
  $$('.adm [data-a]').forEach(b => b.onclick = () => {
    const tr = b.closest('tr'), r = rows.find(x => x.id === tr.dataset.u), who = esc(r.username || r.email || 'this account');
    const del = b.dataset.a === 'del';
    $('#admc').innerHTML = `<div class="card" style="margin-top:12px;background:var(--shu-soft)"><p>${del ? `Delete all saved progress and the username for <b>${who}</b>? This can't be undone.` : `Reset the username <b>${who}</b>? They'll pick a new one next time they sign in.`}</p>
      <div class="row"><button class="pri" id="ay">${del ? 'Delete data' : 'Reset username'}</button><button class="ghost" id="an">Cancel</button></div></div>`;
    $('#an').onclick = () => { $('#admc').innerHTML = ''; };
    $('#ay').onclick = async () => {
      try {
        const batch = fs.batch();
        if (r.uname) batch.delete(fs.doc('usernames/' + r.uname));
        if (del) {
          (await fs.collection('users/' + r.id + '/profiles').get()).docs.forEach(d => batch.delete(d.ref));
          batch.delete(fs.doc('users/' + r.id));
        } else batch.update(fs.doc('users/' + r.id), { username: firebase.firestore.FieldValue.delete(), uname: firebase.firestore.FieldValue.delete() });
        await batch.commit(); toast(del ? 'Data deleted.' : 'Username reset.'); V.admin();
      } catch { toast('That didn\'t work. Please try again.'); }
    };
  });
};

// ---------- profiles & settings ----------
function onboard() {
  openDlg(`<div class="in" style="text-align:center">
    <div class="jp" style="font-size:56px;color:var(--shu);line-height:1">youkoso!</div>
    <p class="mut" style="margin:4px 0 0">(welcome)</p>
    <h2 style="margin-top:12px">Welcome to the dojo</h2>
    <p class="mut">Learn to speak and understand Japanese, all in English letters. Each learner gets their own profile with separate reviews, streak and progress. You can add more people later from the profile menu.</p>
    <form id="ob"><div class="field" style="text-align:left"><span>Your name</span><input id="obn" required maxlength="30" autocomplete="given-name"></div>
    <button class="pri" style="width:100%">Start learning</button></form>
    <div data-acct style="margin-top:16px"></div></div>`, root => {
    acctUI();
    setTimeout(() => $('#obn', root).focus(), 50);
    $('#ob', root).onsubmit = e => { e.preventDefault(); const n = $('#obn', root).value.trim(); if (!n) return; loadProfile(newProfile(n)); save(); closeDlg(); route(); };
  });
}
function profileDlg() {
  const s = S.set;
  const voiceNote = jaVoice ? `Device voice: ${esc(jaVoice.name)}` : 'No Japanese device voice found';
  openDlg(`<div class="in">
    <div data-acct style="margin-bottom:14px"></div>
    <h2>Learners</h2>
    <div class="profile-list">${profiles.map(p => `<div class="p ${p.id === pid ? 'on' : ''}"><span>${esc(p.name)}${p.id === pid ? ' <span class="small mut">(active)</span>' : ''}</span>
      ${p.id === pid ? '<span></span>' : `<button class="sm" data-sw="${p.id}">Switch</button>`}<button class="sm ghost" data-rn="${p.id}">Rename</button></div>`).join('')}</div>
    <div class="row"><input id="np" placeholder="Add a learner" maxlength="30" style="flex:1" aria-label="New learner name"><button class="sec" id="addp">Add</button></div>
    <h2 style="margin-top:20px">Settings</h2>
    <div class="grid" style="grid-template-columns:repeat(auto-fill,minmax(min(100%,200px),1fr))">
      <label class="field"><span>New words per day</span><input type="number" id="sNew" min="0" max="50" value="${s.newPerDay}"></label>
      <label class="field"><span>Daily XP goal</span><select id="sGoal">${[30, 60, 100, 150, 250].map(n => `<option ${s.goal === n ? 'selected' : ''}>${n}</option>`).join('')}</select></label>
      <label class="field"><span>Voice</span><select id="sVoice"><option value="auto" ${s.voice === 'auto' ? 'selected' : ''}>Automatic</option><option value="device" ${s.voice === 'device' ? 'selected' : ''}>Device voice</option><option value="claude" ${s.voice === 'claude' ? 'selected' : ''}>Claude voice</option></select><span class="small mut">${voiceNote}${tts ? ' · Claude voice available' : ''}</span></label>
      <label class="field"><span>Speech speed: <b id="rateV">${s.rate}</b></span><input type="range" id="sRate" min="0.6" max="1.3" step="0.05" value="${s.rate}" style="padding:0"></label>
    </div>
    <label class="ck"><input type="checkbox" id="sAuto" ${s.auto ? 'checked' : ''}> Play audio automatically</label>
    <label class="ck"><input type="checkbox" id="sAdapt" ${s.adapt ? 'checked' : ''}> Adjust new words per day to how I'm doing</label>
    <h2 style="margin-top:20px">Backup</h2>
    <p class="small mut">Copy your progress to keep it safe or move it to another browser.</p>
    <div class="row"><button class="ghost" id="bCopy">Copy my progress</button><button class="ghost" id="bShow">Import progress…</button></div>
    <div id="imp" class="hidden" style="margin-top:8px"><textarea id="impT" rows="3" style="width:100%" placeholder="Paste copied progress here" aria-label="Progress to import"></textarea><button class="sec sm" id="impGo">Import into this profile</button></div>
    <h2 style="margin-top:20px">Danger zone</h2>
    <div class="row"><button class="ghost" id="reset">Reset this profile's progress</button>${profiles.length > 1 ? '<button class="ghost" id="delp">Delete this profile</button>' : ''}</div>
    <div id="confirm"></div>
  </div><div class="foot"><button class="pri" id="done">Done</button></div>`, root => {
    const q = s => $(s, root);
    acctUI();
    q('#done').onclick = closeDlg;
    root.querySelectorAll('[data-sw]').forEach(b => b.onclick = () => { save(); loadProfile(b.dataset.sw); SES = null; resetChat(); closeDlg(); route(); toast('Switched to ' + S.name); });
    root.querySelectorAll('[data-rn]').forEach(b => b.onclick = () => {
      const p = profiles.find(x => x.id === b.dataset.rn), row = b.parentElement;
      row.innerHTML = `<input value="${esc(p.name)}" maxlength="30" aria-label="Name"><button class="sm sec">Save</button><span></span>`;
      const inp = row.querySelector('input'); inp.focus();
      row.querySelector('button').onclick = () => {
        const n = inp.value.trim(); if (!n) return; p.name = n; LS.set('rj.profiles', profiles);
        if (p.id === pid) { S.name = n; save(); hdr(); } else { const o = LS.get('rj.p.' + p.id); if (o) { o.name = n; o.t = Date.now(); LS.set('rj.p.' + p.id, o); pushProfile(p.id); } }
        profileDlg();
      };
    });
    q('#addp').onclick = () => { const n = q('#np').value.trim(); if (!n) return; const id = newProfile(n); pushProfile(id); profileDlg(); toast('Added ' + n); };
    const upd = () => {
      s.newPerDay = Math.max(0, Math.min(50, +q('#sNew').value || 0)); s.goal = +q('#sGoal').value; s.voice = q('#sVoice').value; s.rate = +q('#sRate').value; s.auto = q('#sAuto').checked; s.adapt = q('#sAdapt').checked;
      q('#rateV').textContent = s.rate; save();
    };
    ['#sNew', '#sGoal', '#sVoice', '#sRate', '#sAuto', '#sAdapt'].forEach(id => q(id).addEventListener('change', upd));
    q('#sRate').addEventListener('input', () => { q('#rateV').textContent = q('#sRate').value; });
    q('#bCopy').onclick = () => navigator.clipboard.writeText(JSON.stringify(S)).then(() => toast('Progress copied. Paste it somewhere safe.'), () => toast('Copy was blocked by the browser.'));
    q('#bShow').onclick = () => q('#imp').classList.toggle('hidden');
    q('#impGo').onclick = () => {
      try { const o = JSON.parse(q('#impT').value); if (!o || typeof o !== 'object' || !o.srs) throw 0; const name = S.name; S = fix(o); S.name = name; save(); hdr(); closeDlg(); route(); toast('Progress imported.'); }
      catch { toast('That doesn\'t look like copied progress.'); }
    };
    const confirmBox = (msg, label, fn) => {
      q('#confirm').innerHTML = `<div class="card" style="margin-top:10px;background:var(--shu-soft)"><p>${msg}</p><div class="row"><button class="pri" id="cy">${label}</button><button class="ghost" id="cn">Cancel</button></div></div>`;
      q('#cy').onclick = fn; q('#cn').onclick = () => { q('#confirm').innerHTML = ''; };
    };
    q('#reset').onclick = () => confirmBox(`Erase all reviews, XP and streak for ${esc(S.name)}? This can't be undone unless you copied a backup.`, 'Erase progress', () => {
      const name = S.name, set = S.set; S = fix(blank(name)); S.set = set; save(); SES = null; hdr(); closeDlg(); route(); toast('Progress reset.');
    });
    const dp = q('#delp');
    if (dp) dp.onclick = () => confirmBox(`Delete the profile "${esc(S.name)}" and all its progress? This can't be undone.`, 'Delete profile', () => {
      const gone = pid; profiles = profiles.filter(p => p.id !== gone); LS.set('rj.profiles', profiles); LS.del('rj.p.' + gone);
      if (cloudOK) chain = chain.then(() => db.doc(col() + '/' + gone).delete()).catch(() => { });
      loadProfile(profiles[0].id); SES = null; resetChat(); closeDlg(); route(); toast('Profile deleted.');
    });
  });
}
$('#hProfile').onclick = () => { if (S) profileDlg(); };

// ---------- boot ----------
if (pid && profiles.find(p => p.id === pid)) loadProfile(pid);
else if (profiles.length) loadProfile(profiles[0].id);
const onWeb = !(window.claude && claude.use) && !!window.firebase;
if (S) route(); else { view('<div class="wrap band"><h1>Nihongo dojo</h1><p class="mut">Sign in or continue as a guest to begin.</p></div>'); if (!onWeb || isGuest()) onboard(); }
setInterval(hdr, 60000);
if (onWeb) initFirebase();
}
