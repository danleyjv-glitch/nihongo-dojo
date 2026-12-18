// Nihongo dojo — app engine and views.
{
'use strict';
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const FURI = /\{([^|{}]+)\|([^{}]+)\}/g;
const ruby = s => esc(s).replace(FURI, '<ruby>$1<rt>$2</rt></ruby>');
const plain = s => String(s ?? '').replace(FURI, '$1');
const reading = s => String(s ?? '').replace(FURI, '$2');
const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
const pick = a => a[Math.random() * a.length | 0];
const pct = (a, b) => b ? Math.round(100 * a / b) : 0;
const MIN = 6e4, DAY = 864e5;
const dkey = (d = new Date()) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
const K = window.KANA;
const SPK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9H4z" fill="currentColor" stroke="none"/><path d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12"/></svg>';
const MIC = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3" fill="currentColor" stroke="none"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg>';
const spk = (text, label = 'Play audio') => `<button class="icon ghost" data-say="${esc(text)}" aria-label="${label}" data-need="voice">${SPK}</button>`;

// Lenient answer compare: hiragana, no punctuation, long vowels spelled out, particles は/を/へ read as spoken.
const norm2 = s => K.norm(K.romajiToKana(String(s || '').trim(), true)).replace(/は/g, 'わ').replace(/を/g, 'お').replace(/へ/g, 'え').replace(/ぢ/g, 'じ').replace(/づ/g, 'ず');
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

// ---------- items ----------
const ITEMS = {}, VIDS = [], KIDS = [];
VOCAB.forEach(v => { const id = 'v:' + v[0] + '|' + v[1]; ITEMS[id] = { id, type: 'v', w: v[0], r: v[1], m: v[2], c: v[3], lv: v[4] }; VIDS.push(id); });
KANJI.forEach(k => { const id = 'k:' + k[0]; ITEMS[id] = { id, type: 'k', w: k[0], on: k[1], kun: k[2], m: k[3], n: k[4], lv: k[5], ex: k[6].split(';').map(x => x.split(':')) }; KIDS.push(id); });
const byLevel = ids => [...ids].sort((a, b) => ITEMS[b].lv - ITEMS[a].lv);
const LESSON = Object.fromEntries(GRAMMAR.map((g, i) => [g.id, { ...g, n: i + 1 }]));

// ---------- storage & profiles ----------
const LS = {
  get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { } },
  del(k) { try { localStorage.removeItem(k); } catch { } },
};
const DEF = { newPerDay: 10, goal: 60, furi: true, romaji: false, voice: 'auto', rate: 0.9, auto: true, tutor: 'quick', tlvl: 'N5', mix: 'both', rfirst: true };
const blank = name => ({ v: 1, name, t: Date.now(), xp: 0, days: {}, srs: {}, kana: {}, gram: {}, read: {}, rv: { n: 0, ok: 0 }, tutorN: 0, gen: [], set: { ...DEF } });
function fix(s) {
  s.set = { ...DEF, ...(s.set || {}) };
  for (const k of ['days', 'srs', 'kana', 'gram', 'read']) s[k] = s[k] || {};
  s.rv = s.rv || { n: 0, ok: 0 }; s.gen = s.gen || []; s.xp = s.xp || 0; s.tutorN = s.tutorN || 0;
  return s;
}
let profiles = LS.get('jd.profiles') || [];
let pid = LS.get('jd.active');
let S = null;
function loadProfile(id) {
  pid = id; LS.set('jd.active', id);
  const p = profiles.find(p => p.id === id);
  S = fix(LS.get('jd.p.' + id) || blank(p?.name || 'Learner'));
  applySettings(); hdr();
}
function save() { if (!S) return; S.t = Date.now(); LS.set('jd.p.' + pid, S); queueCloud(); }
function newProfile(name) {
  const id = 'p' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  profiles.push({ id, name }); LS.set('jd.profiles', profiles);
  const s = blank(name); LS.set('jd.p.' + id, s);
  return id;
}

// ---------- cloud sync (per signed-in person, one document per profile) ----------
let db = null, uid = null, cloudOK = false, cloudTimer = 0, chain = Promise.resolve();
const col = () => 'data/users/' + uid;
const setSync = t => { $('#syncState').textContent = t; };
function queueCloud() { if (!cloudOK) return; clearTimeout(cloudTimer); cloudTimer = setTimeout(() => pushProfile(pid), 2500); }
function pushProfile(id) {
  if (!cloudOK || !id) return;
  const s = id === pid ? S : LS.get('jd.p.' + id); if (!s) return;
  const data = { name: s.name, s: JSON.stringify(s), t: s.t || Date.now() };
  chain = chain.then(() => db.doc(col() + '/' + id).set(data))
    .then(() => setSync('Synced to your Claude account.'), () => setSync('Cloud sync failed; progress is saved in this browser.'));
}
async function initCloud(attempt = 0) {
  try {
    const [d, u] = await Promise.all([claude.use('db'), claude.use('user')]);
    if (!d || !u) return;
    uid = await u.id(); if (!uid) return;
    db = d;
    const snap = await db.collection(col()).get();
    if (snap.metadata && snap.metadata.fromCache) { if (attempt < 2) setTimeout(() => initCloud(attempt + 1), 5000); return; }
    const cloudT = {}; let reloadActive = false;
    for (const doc of snap.docs) {
      const id = doc.id ?? doc.ref?.id; const c = doc.data();
      if (!id || !c || typeof c.s !== 'string') continue;
      cloudT[id] = c.t || 0;
      if (!profiles.find(p => p.id === id)) profiles.push({ id, name: String(c.name || 'Learner') });
      const local = LS.get('jd.p.' + id);
      if (!local || (c.t || 0) > (local.t || 0)) {
        try { LS.set('jd.p.' + id, JSON.parse(c.s)); if (id === pid) reloadActive = true; } catch { }
      }
    }
    LS.set('jd.profiles', profiles);
    cloudOK = true;
    for (const p of profiles) { const l = LS.get('jd.p.' + p.id); if (l && (!(p.id in cloudT) || (l.t || 0) > cloudT[p.id])) pushProfile(p.id); }
    if (!S && profiles.length) { loadProfile(profiles[0].id); if ($('#dlg').open) $('#dlg').close(); route(); }
    else if (reloadActive) { loadProfile(pid); route(); }
    setSync('Synced to your Claude account.');
  } catch { /* stay local */ }
}

// ---------- platform capabilities ----------
let tts = null, dict = null, sample = null, jaVoice = null;
const caps = () => ({ voice: !!(jaVoice || tts), sample: !!sample, nosample: !sample, dict: !!dict, nodict: !dict });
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
function say(text, rate) {
  const t = plain(text).replace(/[〜~＿]/g, '');
  const r = rate || (S ? S.set.rate : 0.9);
  const mode = S ? S.set.voice : 'auto';
  const useClaude = tts && (mode === 'claude' || !jaVoice);
  if (useClaude) return tts.speak(t, { language: 'ja', rate: Math.min(1.5, Math.max(0.7, r)) }).catch(e => { if (e && e.code === 'not_granted') { tts = null; refreshCaps(); } });
  if (jaVoice) return new Promise(res => {
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(t); u.voice = jaVoice; u.lang = jaVoice.lang; u.rate = r;
    u.onend = u.onerror = res; speechSynthesis.speak(u);
  });
  if (!say.warned) { say.warned = true; toast('No Japanese voice found on this device. Add one in your system language settings.'); }
  return Promise.resolve();
}
function stopSay() { try { speechSynthesis.cancel(); } catch { } try { tts && tts.stop(); } catch { } }

// ---------- XP, streak, SRS ----------
function today() { const k = dkey(); return S.days[k] || (S.days[k] = { x: 0, r: 0, n: 0 }); }
function addXP(n, kind) {
  const d = today(), before = d.x;
  d.x += n; S.xp += n; if (kind) d[kind] = (d[kind] || 0) + 1;
  save(); hdr();
  if (before < S.set.goal && d.x >= S.set.goal) toast('Daily goal reached — お疲れ様でした！');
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
function dueList(mix = 'both') {
  const now = Date.now();
  return Object.entries(S.srs).filter(([id, c]) => c.d <= now && ITEMS[id] && (mix === 'both' || (mix === 'vocab') === (ITEMS[id].type === 'v')))
    .sort((a, b) => a[1].d - b[1].d).map(e => e[0]);
}
const newLeft = () => Math.max(0, S.set.newPerDay - (S.days[dkey()]?.n || 0));
function newQueue(mix, n) {
  const vs = byLevel(VIDS.filter(id => !S.srs[id])), ks = kanjiLocked() ? [] : byLevel(KIDS.filter(id => !S.srs[id]));
  const out = []; let vi = 0, ki = 0;
  while (out.length < n) {
    const wantK = mix === 'kanji' || (mix === 'both' && out.length % 3 === 2);
    if (wantK && ki < ks.length) out.push(ks[ki++]);
    else if (mix !== 'kanji' && vi < vs.length) out.push(vs[vi++]);
    else if (mix !== 'vocab' && ki < ks.length) out.push(ks[ki++]);
    else break;
  }
  return out;
}

// ---------- UI helpers ----------
let toastT;
function toast(t) { const el = $('#toast'); el.textContent = t; el.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(() => el.classList.remove('show'), 2800); }
function openDlg(html, bind) { $('#dlgBody').innerHTML = html; const d = $('#dlg'); if (!d.open) d.showModal(); bind && bind($('#dlgBody')); refreshCaps(); }
const closeDlg = () => $('#dlg').close();
$('#dlg').addEventListener('click', e => { if (e.target === $('#dlg') && S) closeDlg(); });
$('#dlg').addEventListener('close', () => { pads = pads.filter(p => { if (p.inDlg) { p.destroy(); return false; } return true; }); stopSay(); });
$('#dlg').addEventListener('cancel', e => { if (!S) e.preventDefault(); });
function applySettings() { document.body.classList.toggle('nofuri', !S.set.furi); }
function hdr() {
  if (!S) return;
  $('#hStreak span').textContent = streak();
  $('#hProfile').textContent = S.name + ' · Lv ' + level(S.xp);
}
function ime(el) {
  el.addEventListener('input', e => {
    if (el.dataset.ime !== 'on' || e.isComposing) return;
    const atEnd = el.selectionStart === el.value.length;
    const v = K.romajiToKana(el.value, false);
    if (v !== el.value) { el.value = v; if (atEnd) el.setSelectionRange(v.length, v.length); }
  });
}
// Romaji for a word's reading; greetings end in the particle は, which is said "wa".
const rom = kana => K.kanaToRomaji(String(kana).replace(/^(こんにち|こんばん)は$/, '$1わ'));
const romaji = kana => S.set.romaji || S.set.rfirst ? `<div class="small mut">${esc(rom(kana))}</div>` : '';
// Romaji first: a word is learned in English letters; its Japanese characters unlock once it has had CH_AT reviews
// and been learned. New kanji cards wait until KANJI_AFTER words have their characters unlocked.
const CH_AT = 3, KANJI_AFTER = 20;
const charsOn = id => { if (!S.set.rfirst) return true; const c = S.srs[id]; return !!c && c.r >= CH_AT && (c.s === 1 || !!c.rl); };
const unlockedN = () => VIDS.filter(id => S.srs[id] && charsOn(id)).length;
const kanjiLocked = () => S.set.rfirst && unlockedN() < KANJI_AFTER;
const romFs = r => r.length <= 7 ? '' : r.length <= 12 ? 'font-size:clamp(36px,7vw,64px)' : 'font-size:clamp(26px,5vw,42px)';

// ---------- handwriting pad with shape scoring ----------
let pads = [];
function makePad(host, char, opts = {}) {
  host.innerHTML = `<div class="pad"><div class="cross"></div><div class="guide"></div><canvas></canvas></div>
  <div class="row" style="justify-content:center;margin-top:8px"><button class="sm ghost" data-p="undo">Undo</button><button class="sm ghost" data-p="clear">Clear</button>
  <label class="ck small"><input type="checkbox" data-p="guide" ${opts.guide ? 'checked' : ''}> Show guide</label></div>`;
  const pad = $('.pad', host), cv = $('canvas', host), g = $('.guide', host), ctx = cv.getContext('2d');
  let strokes = [], cur = null;
  const showGuide = on => { g.textContent = on ? char : ''; $('[data-p=guide]', host).checked = on; };
  function draw() {
    const w = cv.width; ctx.clearRect(0, 0, w, w);
    ctx.lineCap = ctx.lineJoin = 'round'; ctx.strokeStyle = getComputedStyle(pad).color; ctx.lineWidth = w * .045;
    for (const s of strokes) {
      ctx.beginPath(); ctx.moveTo(s[0][0] * w, s[0][1] * w);
      if (s.length === 1) ctx.lineTo(s[0][0] * w + .5, s[0][1] * w); else s.forEach(p => ctx.lineTo(p[0] * w, p[1] * w));
      ctx.stroke();
    }
  }
  function size() { const r = pad.getBoundingClientRect(), dpr = devicePixelRatio || 1; cv.width = cv.height = Math.max(10, r.width * dpr); g.style.fontSize = r.width * .78 + 'px'; draw(); }
  const pt = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height]; };
  cv.addEventListener('pointerdown', e => { e.preventDefault(); cv.setPointerCapture(e.pointerId); cur = [pt(e)]; strokes.push(cur); draw(); });
  cv.addEventListener('pointermove', e => { if (!cur) return; cur.push(pt(e)); draw(); });
  const end = () => { cur = null; };
  cv.addEventListener('pointerup', end); cv.addEventListener('pointercancel', end);
  $('[data-p=undo]', host).onclick = () => { strokes.pop(); draw(); };
  $('[data-p=clear]', host).onclick = () => { strokes = []; draw(); };
  $('[data-p=guide]', host).onchange = e => showGuide(e.target.checked);
  showGuide(!!opts.guide);
  const padRO = new ResizeObserver(size); padRO.observe(pad);
  const api = {
    inDlg: !!opts.inDlg, showGuide, hasInk: () => strokes.length > 0,
    clear() { strokes = []; draw(); },
    destroy() { padRO.disconnect(); },
    score: () => scoreInk(strokes, char),
  };
  pads.push(api);
  return api;
}
async function scoreInk(strokes, char) {
  if (!strokes.length) return 0;
  const N = 96, F = `600 ${N * .8}px "Klee One", "Zen Kaku Gothic New", sans-serif`;
  try { await document.fonts.load(F, char); } catch { }
  const c = document.createElement('canvas'); c.width = c.height = N;
  const x = c.getContext('2d', { willReadFrequently: true });
  x.fillStyle = '#000'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = F; x.fillText(char, N / 2, N / 2);
  const mask = () => { const d = x.getImageData(0, 0, N, N).data, m = new Uint8Array(N * N); for (let i = 0; i < N * N; i++) m[i] = d[i * 4 + 3] > 80 ? 1 : 0; return m; };
  const T = mask();
  const bb = m => { let x0 = N, y0 = N, x1 = -1, y1 = -1; for (let y = 0; y < N; y++) for (let xx = 0; xx < N; xx++) if (m[y * N + xx]) { x0 = Math.min(x0, xx); x1 = Math.max(x1, xx); y0 = Math.min(y0, y); y1 = Math.max(y1, y); } return { x0, y0, x1, y1 }; };
  const tb = bb(T); if (tb.x1 < 0) return 0;
  // fit the drawing onto the glyph's box (uniform scale), so size/position don't matter
  let ux0 = 1, uy0 = 1, ux1 = 0, uy1 = 0;
  strokes.flat().forEach(([a, b]) => { ux0 = Math.min(ux0, a); ux1 = Math.max(ux1, a); uy0 = Math.min(uy0, b); uy1 = Math.max(uy1, b); });
  const tw = tb.x1 - tb.x0 + 1, th = tb.y1 - tb.y0 + 1, uw = Math.max(ux1 - ux0, .02), uh = Math.max(uy1 - uy0, .02);
  const sc = Math.max(tw, th) / Math.max(uw, uh);
  const tcx = (tb.x0 + tb.x1) / 2, tcy = (tb.y0 + tb.y1) / 2, ucx = (ux0 + ux1) / 2, ucy = (uy0 + uy1) / 2;
  const P = ([a, b]) => [tcx + (a - ucx) * sc, tcy + (b - ucy) * sc];
  x.clearRect(0, 0, N, N); x.strokeStyle = '#000'; x.lineWidth = N * .07; x.lineCap = x.lineJoin = 'round';
  for (const s of strokes) { x.beginPath(); const p0 = P(s[0]); x.moveTo(p0[0], p0[1]); if (s.length === 1) x.lineTo(p0[0] + .5, p0[1]); else s.forEach(p => { const q = P(p); x.lineTo(q[0], q[1]); }); x.stroke(); }
  const U = mask();
  const W = N + 1, integ = m => { const I = new Uint32Array(W * W); for (let y = 0; y < N; y++) for (let xx = 0; xx < N; xx++) I[(y + 1) * W + xx + 1] = m[y * N + xx] + I[y * W + xx + 1] + I[(y + 1) * W + xx] - I[y * W + xx]; return I; };
  const box = (I, xx, y, r) => { const a = Math.max(0, xx - r), b = Math.max(0, y - r), cc = Math.min(N, xx + r + 1), d = Math.min(N, y + r + 1); return I[d * W + cc] - I[b * W + cc] - I[d * W + a] + I[b * W + a]; };
  const IT = integ(T), IU = integ(U), R = 4;
  let u = 0, uh2 = 0, t = 0, th2 = 0;
  for (let y = 0; y < N; y++) for (let xx = 0; xx < N; xx++) {
    if (U[y * N + xx]) { u++; if (box(IT, xx, y, R)) uh2++; }
    if (T[y * N + xx]) { t++; if (box(IU, xx, y, R)) th2++; }
  }
  if (!u || !t) return 0;
  const pr = uh2 / u, rc = th2 / t;
  // coverage of the model glyph (missing strokes) weighs more than stray ink
  return Math.round(100 * rc ** 1.5 * pr ** .5);
}
const scoreWord = s => s >= 80 ? 'Excellent' : s >= 65 ? 'Good shape' : s >= 50 ? 'Close — check the guide' : 'Keep practising';

// ---------- router ----------
let cur = 'home';
const V = {};
function route() {
  if (!S) return;
  const h = decodeURIComponent(location.hash.slice(1)) || 'home';
  stopSay(); if (mic.live && dict) dict.stop().catch(() => { });
  pads.forEach(p => p.destroy()); pads = [];
  let base = h, arg = '';
  if (h.startsWith('lesson-')) { base = 'lesson'; arg = h.slice(7); }
  else if (h.startsWith('story-')) { base = 'story'; arg = h.slice(6); }
  if (!V[base]) base = 'home';
  cur = base;
  const navKey = base === 'lesson' ? 'grammar' : base === 'story' ? 'read' : base;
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
function model() {
  const kAll = K.all(); let kanaM = 0;
  kAll.forEach(p => [p.k, K.toKata(p.k)].forEach(ch => { const s = S.kana[ch]; if (s && s[0] >= 3 && s[1] / s[0] >= .8) kanaM++; }));
  const lv = (ids, n) => ids.filter(id => ITEMS[id].lv === n);
  const v5 = lv(VIDS, 5), v4 = lv(VIDS, 4), k5 = lv(KIDS, 5), k4 = lv(KIDS, 4);
  const gl = n => GRAMMAR.filter(g => g.lv === n), done = gs => gs.filter(g => S.gram[g.id]?.done).length;
  const g5 = gl(5), g4 = gl(4), g3 = gl(3);
  const st = [
    { name: 'Kana', sub: 'hiragana + katakana', p: kanaM / (kAll.length * 2), href: '#kana' },
    { name: 'N5 words', sub: `${learned(v5)} / ${v5.length}`, p: learned(v5) / v5.length, href: '#study' },
    { name: 'N5 grammar', sub: `${done(g5)} / ${g5.length} lessons`, p: done(g5) / g5.length, href: '#grammar' },
    { name: 'N5 kanji', sub: `${learned(k5)} / ${k5.length}`, p: learned(k5) / k5.length, href: '#kanji' },
    { name: 'N4', sub: 'words, kanji, grammar', p: (learned(v4) / v4.length + learned(k4) / k4.length + done(g4) / g4.length) / 3, href: '#grammar' },
    { name: 'N3 & conversation', sub: `${S.tutorN} tutor messages`, p: (done(g3) / g3.length + Math.min(1, S.tutorN / 100)) / 2, href: '#tutor' },
  ];
  const curI = st.findIndex(s => s.p < .9);
  return { st, cur: curI < 0 ? st.length - 1 : curI, kanaM, kTotal: kAll.length * 2, vL: learned(VIDS), kL: learned(KIDS), gDone: done(GRAMMAR) };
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
const nextLesson = () => GRAMMAR.find(g => !S.gram[g.id]?.done) || GRAMMAR[0];

// ---------- HOME ----------
V.home = () => {
  const m = model(), d = today(), due = dueList().length, nl = newLeft(), L = level(S.xp);
  const wl = VIDS.filter(id => ITEMS[id].w !== ITEMS[id].r);
  const w = ITEMS[wl[(Math.floor(Date.now() / DAY) * 7919) % wl.length]];
  const nxt = nextLesson();
  const tiles = [
    ['#kana', 'あ', 'Kana', `${pct(m.kanaM, m.kTotal)}% of 208 characters mastered`, m.kanaM / m.kTotal],
    ['#vocab', '語', 'Vocabulary', `${m.vL} of ${VIDS.length} words learned`, m.vL / VIDS.length],
    ['#kanji', '漢', 'Kanji', `${m.kL} of ${KIDS.length} kanji learned`, m.kL / KIDS.length],
    ['#grammar', '文', 'Grammar', `${m.gDone} of ${GRAMMAR.length} lessons done`, m.gDone / GRAMMAR.length],
    ['#listen', '聞', 'Listen & speak', 'Dictation, meaning and pronunciation drills', 0],
    ['#read', '読', 'Reading', `${Object.keys(S.read).length} stories read`, Object.keys(S.read).length / (READINGS.length + S.gen.length || 1)],
    ['#tutor', '話', 'AI tutor', `${S.tutorN} messages sent`, Math.min(1, S.tutorN / 100)],
    ['#progress', '進', 'Progress', `${S.rv.n} reviews · ${pct(S.rv.ok, S.rv.n)}% recalled`, 0],
  ];
  view(`
  <section class="hero band"><div class="wrap">
    <div>
      <p class="mut">おかえりなさい、${esc(S.name)}さん</p>
      <h1>${due ? `${due} card${due > 1 ? 's' : ''} ready for review` : nl ? `${nl} new words waiting today` : 'All caught up for today'}</h1>
      <div class="stats">
        <div class="stat"><b>${due}</b><span>due now</span></div>
        <div class="stat"><b>${nl}</b><span>new left today</span></div>
        <div class="stat"><b>${streak()}</b><span>day streak</span></div>
        <div class="stat"><b>${L}</b><span>level · ${S.xp} XP</span></div>
      </div>
      <div class="row small" style="justify-content:space-between"><span>Today's goal</span><span>${d.x} / ${S.set.goal} XP</span></div>
      <div class="bar" style="margin:6px 0 20px"><i style="width:${Math.min(100, pct(d.x, S.set.goal))}%"></i></div>
      <div class="row">
        <a class="btn pri" href="#study">${due + nl ? `Start session (${due + nl})` : 'Open review'}</a>
        <a class="btn ghost" href="#lesson-${nxt.id}" style="color:#fff;border-color:rgba(255,255,255,.4)">Lesson ${LESSON[nxt.id].n}: ${esc(nxt.title.split('—')[0].trim())}</a>
      </div>
    </div>
    <div class="wotd">
      <span class="tag">Word of the day</span><span class="seal">今日</span>
      ${charsOn(w.id) ? `<div class="big">${esc(w.w)}</div>
      <div class="mid jp" style="font-size:24px">${esc(w.r)}</div>
      ${romaji(w.r)}` : `<div class="big" style="font-size:clamp(36px,6vw,64px)">${esc(rom(w.r))}</div>
      <div class="small mut jp">${esc(w.w)}</div>`}
      <p style="font-size:20px;font-weight:700;margin:6px 0 10px">${esc(w.m)}</p>
      <div class="row" style="justify-content:center">${spk(w.r)}<span class="chip">N${w.lv} · ${esc(VOCAB_CATS[w.c] || w.c)}</span></div>
    </div>
  </div></section>
  <section class="band"><div class="wrap">
    <h2>Your path to conversation</h2>
    <div class="path">${m.st.map((s, i) => `<a class="step ${s.p >= .9 ? 'done' : i === m.cur ? 'cur' : ''}" href="${s.href}" style="text-decoration:none">
      <span class="pct">${Math.round(s.p * 100)}%</span><b>${i + 1}. ${s.name}</b><span class="small mut">${s.sub}</span></a>`).join('')}</div>
  </div></section>
  <section class="band" style="padding-top:0"><div class="wrap">
    <div class="grid">${tiles.map(t => `<a class="tile" href="${t[0]}"><div class="row" style="justify-content:space-between;align-items:flex-start"><div><h3>${t[2]}</h3><p class="small mut">${t[3]}</p></div><span class="glyph">${t[1]}</span></div>
      ${t[4] ? `<div class="bar ai"><i style="width:${Math.round(t[4] * 100)}%"></i></div>` : ''}</a>`).join('')}</div>
    <h3 style="margin-top:28px">Activity</h3>${heat()}
  </div></section>`);
};

// ---------- STUDY (spaced repetition) ----------
let SES = null;
V.study = () => {
  if (SES && (SES.queue.length || SES.cur)) return showCard();
  SES = null;
  const mix = S.set.mix, dv = dueList('vocab').length, dk = dueList('kanji').length, nl = newLeft();
  const total = dueList(mix).length + newQueue(mix, nl).length;
  view(`<section class="band"><div class="wrap stage">
    <h1>Review</h1>
    <p class="mut">Spaced repetition: each card returns just before you'd forget it. Grade yourself honestly — "Again" brings it back in a minute.</p>
    <div class="grid" style="margin:18px 0">
      <div class="card"><div class="big-n">${dv}</div><div class="mut">vocabulary due</div></div>
      <div class="card"><div class="big-n">${dk}</div><div class="mut">kanji due</div></div>
      <div class="card"><div class="big-n">${nl}</div><div class="mut">new cards left today</div></div>
    </div>
    <div class="row" style="margin-bottom:16px"><span class="mut">Study:</span>
      <div class="seg" id="mix">${[['both', 'Words + kanji'], ['vocab', 'Words only'], ['kanji', 'Kanji only']].map(([k, l]) => `<button data-k="${k}" class="${mix === k ? 'on' : ''}">${l}</button>`).join('')}</div></div>
    <div class="row">
      <button class="pri" id="go" ${total ? '' : 'disabled'}>Start (${total} card${total === 1 ? '' : 's'})</button>
      <button class="ghost" id="extra">Learn 5 extra new cards</button>
      <button class="ghost" id="cram">Practise learned cards early</button>
    </div>
    ${kanjiLocked() ? `<p class="small mut" style="margin-top:16px">Romaji first: you learn words in English letters, and their Japanese characters appear after ${CH_AT} reviews. New kanji cards start once ${KANJI_AFTER} words show their characters (${unlockedN()} / ${KANJI_AFTER}).</p>` : ''}
    ${total ? '' : '<p class="mut" style="margin-top:16px">Nothing due. Try a kana drill, a grammar lesson or a chat with the tutor — or learn a few extra cards.</p>'}
    <p class="small mut" style="margin-top:22px">Keys: Space shows the answer · 1–4 grade · Enter checks typed answers.</p>
  </div></section>`);
  $('#mix').onclick = e => { const b = e.target.closest('button'); if (!b) return; S.set.mix = b.dataset.k; save(); V.study(); };
  $('#go').onclick = () => startSes(mix, nl);
  $('#extra').onclick = () => startSes(mix, 5, true);
  $('#cram').onclick = () => {
    const ids = shuffle(Object.keys(S.srs).filter(id => ITEMS[id] && S.srs[id].s === 1 && (mix === 'both' || (mix === 'vocab') === (ITEMS[id].type === 'v')))).slice(0, 20);
    if (!ids.length) return toast('No learned cards yet.');
    SES = { queue: ids, done: 0, stats: [0, 0, 0, 0, 0], cram: true }; showCard();
  };
};
function startSes(mix, n, extraOnly) {
  const due = extraOnly ? [] : dueList(mix), nw = newQueue(mix, n);
  const q = [...due];
  nw.forEach((id, i) => q.splice(Math.min(q.length, Math.round((i + 1) * (q.length / (nw.length + 1))) + i), 0, id));
  if (!q.length) return toast('Nothing to study right now.');
  SES = { queue: q, done: 0, stats: [0, 0, 0, 0, 0] };
  showCard();
}
function chooseMode(it, c) {
  if (!c) return 'intro';
  if (it.type === 'k') return c.r >= 3 && Math.random() < .25 ? 'write' : 'krecog';
  if (c.r < 2) return 'recog';
  const r = Math.random();
  if (r < .4) return 'recog';
  if (r < .75 || !caps().voice) return 'produce';
  return 'listen';
}
function showCard() {
  if (!SES.queue.length) return endSes();
  const id = SES.queue[0], it = ITEMS[id], c = S.srs[id];
  SES.cur = id; SES.mode = SES.cram && it.type === 'v' ? pick(['recog', 'produce']) : chooseMode(it, c); SES.rev = false; SES.sug = 0;
  const rf = it.type === 'v' && !charsOn(id), rr = it.type === 'v' ? rom(it.r) : '';
  if (it.type === 'v' && S.set.rfirst && !rf && !c.ch && SES.mode !== 'intro') SES.mode = 'chars';
  const total = SES.done + SES.queue.length;
  const kind = { intro: 'New ' + (it.type === 'k' ? 'kanji' : 'word'), recog: 'What does this mean?', chars: 'Now in Japanese characters — what does it mean?', produce: rf ? 'Say it in Japanese' : 'Type the reading', listen: 'Listen', krecog: 'Kanji — meaning and readings?', write: 'Write this kanji' }[SES.mode];
  view(`<section class="band"><div class="wrap stage">
    <div class="progress"><span class="small mut">${SES.done} / ${total}</span><div class="bar"><i style="width:${pct(SES.done, total)}%"></i></div><button class="sm ghost" id="quit">End</button></div>
    <div class="flash" id="flash"><div class="kind">${kind} ${c ? chip(status(id)) : ''}</div><div id="front"></div><div id="back"></div></div>
    <div id="act"></div>
  </div></section>`);
  $('#quit').onclick = () => { SES = null; location.hash = '#home'; };
  const front = $('#front'), act = $('#act');
  const showBtn = () => { act.innerHTML = `<button class="pri" id="rev" style="width:100%;margin-top:14px">Show answer <span class="small" style="opacity:.8">(Space)</span></button>`; $('#rev').onclick = reveal; };
  if (SES.mode === 'intro') {
    front.innerHTML = it.type === 'v' ? (rf ? vRom(it) : vFull(it)) : kFull(it);
    act.innerHTML = `<div class="row" style="margin-top:14px"><button class="pri" id="got" style="flex:1">Got it — start learning</button><button class="ghost" id="know">I already know this</button></div>`;
    $('#got').onclick = () => grade(3); $('#know').onclick = () => grade(4);
    SES.rev = true; if (S.set.auto) say(it.type === 'v' ? it.r : it.ex[0][1]);
  } else if (SES.mode === 'recog') { front.innerHTML = rf ? `<div class="big" style="${romFs(rr)}">${esc(rr)}</div>` : `<div class="big" style="${bigFs(it.w)}">${esc(it.w)}</div>`; showBtn(); }
  else if (SES.mode === 'chars') { front.innerHTML = `<div class="big" style="${bigFs(it.w)}">${esc(it.w)}</div>${it.w !== it.r ? `<div class="mid jp">${esc(it.r)}</div>` : ''}<div class="small mut">${esc(rr)}</div>`; showBtn(); }
  else if (SES.mode === 'krecog') { front.innerHTML = `<div class="big">${esc(it.w)}</div>`; showBtn(); }
  else if (SES.mode === 'listen') {
    front.innerHTML = `<button class="sec" id="play" style="margin:0 auto;font-size:18px;padding:14px 26px">${SPK.replace('aria-hidden', 'width="22" height="22" aria-hidden')} Play again</button><p class="mut">Listen, recall the meaning, then reveal.</p>`;
    $('#play').onclick = () => say(it.r); say(it.r); showBtn();
  } else if (SES.mode === 'produce') {
    front.innerHTML = `<div class="meaning" style="font-size:26px">${esc(it.m)}</div><div class="kind">${esc(VOCAB_CATS[it.c] || '')}</div>
      <input class="ans-in" id="ans" data-ime="${rf ? 'off' : 'on'}" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="${rf ? 'type it in English letters' : 'type in romaji or kana'}" aria-label="Reading">
      <div class="small mut">${rf ? 'Spell the Japanese word in English letters, e.g. "taberu". Long vowels: "koohii".' : 'Romaji turns into kana as you type: "taberu" → たべる. Long vowels: "koohii" or "ko-hi-".'}</div>`;
    const ans = $('#ans'); ime(ans); setTimeout(() => ans.focus(), 30);
    act.innerHTML = `<button class="pri" id="chk" style="width:100%;margin-top:14px">Check (Enter)</button>`;
    const check = () => {
      const typed = ans.value.trim(), v = K.romajiToKana(ans.value, true); if (!rf) ans.value = v;
      const ok = v.trim() === it.w || norm2(v) === norm2(it.r);
      SES.sug = ok ? 3 : 1; ans.disabled = true;
      reveal(ok ? `<p class="okt">Correct!</p>` : `<p class="badt">Not quite — you wrote <span class="jp">${esc((rf ? typed : v) || '…')}</span></p>`);
    };
    $('#chk').onclick = check;
    ans.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); e.stopPropagation(); if (!SES.rev) check(); } });
  } else if (SES.mode === 'write') {
    front.innerHTML = `<div class="meaning">${esc(it.m)}</div><div class="small mut jp">${esc(it.on)} ・ ${esc(it.kun)}</div><div id="padHost" style="margin-top:8px"></div>`;
    const pad = makePad($('#padHost'), it.w);
    act.innerHTML = `<button class="pri" id="chk" style="width:100%;margin-top:14px">Check my writing</button>`;
    $('#chk').onclick = async () => {
      const s = await pad.score(); pad.showGuide(true);
      SES.sug = s >= 70 ? 3 : s >= 50 ? 2 : 1;
      reveal(`<p class="${s >= 65 ? 'okt' : 'badt'}">Shape match ${s}% — ${scoreWord(s)} · ${it.n} strokes</p>`);
    };
  }
  function reveal(prefix = '') {
    if (SES.rev) return; SES.rev = true;
    const back = $('#back');
    if (SES.mode === 'write') back.innerHTML = `<div class="answer">${prefix}<div class="big" style="font-size:64px">${esc(it.w)}</div></div>`;
    else back.innerHTML = `<div class="answer">${prefix}${it.type === 'v' ? (rf ? vRom(it, SES.mode === 'recog') : SES.mode === 'chars' ? `<div class="ex">${spk(it.r)}</div><div class="meaning">${esc(it.m)}</div><div class="kind">${esc(VOCAB_CATS[it.c] || it.c)} · JLPT N${it.lv}</div>` : vFull(it, SES.mode === 'recog')) : kFull(it, true)}</div>`;
    if (S.set.auto && SES.mode !== 'listen') say(it.type === 'v' ? it.r : it.ex[0][1]);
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
const bigFs = w => w.length <= 3 ? '' : w.length <= 6 ? 'font-size:clamp(40px,8vw,72px)' : 'font-size:clamp(30px,5.5vw,48px)';
function vFull(it, hideWord) {
  return `${hideWord ? '' : `<div class="big" style="${bigFs(it.w)}">${esc(it.w)}</div>`}
    <div class="ex">${it.w !== it.r || hideWord ? `<span class="mid jp">${esc(it.r)}</span>` : ''}${spk(it.r)}</div>${romaji(it.r)}
    <div class="meaning">${esc(it.m)}</div><div class="kind">${esc(VOCAB_CATS[it.c] || it.c)} · JLPT N${it.lv}</div>`;
}
function vRom(it, hideWord) {
  const r = rom(it.r);
  return `${hideWord ? '' : `<div class="big" style="${romFs(r)}">${esc(r)}</div>`}
    <div class="ex">${spk(it.r)}</div>
    <div class="meaning">${esc(it.m)}</div><div class="kind">${esc(VOCAB_CATS[it.c] || it.c)} · JLPT N${it.lv}</div>
    <p class="small mut">Japanese characters come later, once you know this word.</p>`;
}
function kFull(it, hideChar) {
  return `${hideChar ? '' : `<div class="big">${esc(it.w)}</div>`}
    <div class="meaning">${esc(it.m)}</div>
    <div class="small"><b>On:</b> <span class="jp">${esc(it.on)}</span> · <b>Kun:</b> <span class="jp">${esc(it.kun)}</span> · ${it.n} strokes · N${it.lv}</div>
    <div style="margin-top:8px">${it.ex.map(e => `<div class="ex"><span class="jp" style="font-size:20px">${esc(e[0])}</span><span class="jp mut">${esc(e[1])}</span><span>${esc(e[2])}</span>${spk(e[1])}</div>`).join('')}</div>`;
}
function grade(g) {
  const id = SES.cur, wasNew = !S.srs[id];
  if (!SES.cram || g === 1) S.srs[id] = schedule(S.srs[id], g);
  if (SES.mode === 'chars' && S.srs[id]) S.srs[id].ch = 1;
  const d = today(); d.r++; S.rv.n++; if (g > 1) S.rv.ok++; if (wasNew) d.n++;
  SES.queue.shift(); SES.done++; SES.stats[g]++;
  const c = S.srs[id];
  if (c && c.s === 0 && c.d - Date.now() < 20 * MIN) SES.queue.splice(Math.min(SES.queue.length, 3 + (Math.random() * 3 | 0)), 0, id);
  SES.cur = null;
  addXP(wasNew ? 5 : g > 1 ? 3 : 1);
  showCard();
}
function endSes() {
  const st = SES.stats, n = SES.done; SES = null;
  view(`<section class="band"><div class="wrap stage" style="text-align:center">
    <div class="jp" style="font-size:90px;color:var(--shu);line-height:1">完</div>
    <h1>Session complete</h1>
    <p class="mut">${n} cards · ${pct(n - st[1], n)}% recalled first time or better · ${today().x} XP today</p>
    <div class="row" style="justify-content:center;margin-top:16px"><a class="btn pri" href="#home">Back home</a><a class="btn ghost" href="#grammar">Grammar lessons</a><a class="btn ghost" href="#tutor">Chat with the tutor</a></div>
  </div></section>`);
}
document.addEventListener('keydown', e => {
  if (cur !== 'study' || !SES || !SES.cur || $('#dlg').open) return;
  const typing = /input|textarea/i.test(document.activeElement?.tagName);
  if (e.key === ' ' && !typing && !SES.rev && SES.mode !== 'produce' && SES.mode !== 'write') { e.preventDefault(); SES.reveal(); }
  else if (SES.rev && SES.mode !== 'intro' && /^[1-4]$/.test(e.key) && !typing) grade(+e.key);
  else if (SES.rev && SES.mode !== 'intro' && e.key === 'Enter' && SES.sug) { e.preventDefault(); grade(SES.sug); }
});

// ---------- KANA ----------
const KS = { script: 'h', groups: { basic: true, dakuten: false, combo: false }, mode: 'type', run: null };
const kanaMastery = ch => { const s = S.kana[ch]; if (!s || !s[0]) return ''; const a = s[1] / s[0]; return a >= .9 && s[0] >= 5 ? 'm3' : a >= .7 && s[0] >= 3 ? 'm2' : 'm1'; };
const sameKana = (a, b) => K.toHira(a).replace(/ぢ/g, 'じ').replace(/づ/g, 'ず').replace(/を/g, 'お') === K.toHira(b).replace(/ぢ/g, 'じ').replace(/づ/g, 'ず').replace(/を/g, 'お');
function kanaPool() {
  const scripts = KS.script === 'hk' ? ['h', 'k'] : [KS.script];
  const out = [];
  K.all().filter(p => KS.groups[p.g]).forEach(p => scripts.forEach(s => out.push({ k: s === 'k' ? K.toKata(p.k) : p.k, r: p.r })));
  return out;
}
function pickKana(pool, last) {
  const w = pool.map(p => { const s = S.kana[p.k] || [0, 0]; const acc = s[0] ? s[1] / s[0] : 0; return p.k === last ? 0 : 1 + (s[0] < 3 ? 2 : 0) + 4 * (1 - acc); });
  let r = Math.random() * w.reduce((a, b) => a + b, 0);
  for (let i = 0; i < pool.length; i++) { r -= w[i]; if (r <= 0) return pool[i]; }
  return pool[0];
}
V.kana = () => {
  if (KS.run) return kanaQ();
  const conv = ch => KS.script === 'k' ? K.toKata(ch) : ch;
  const cell = e => e ? `<button class="kc ${kanaMastery(conv(e[0]))}" data-say="${conv(e[0])}"><span class="k">${conv(e[0])}</span><span class="r">${e[1]}</span></button>` : '<div class="kc empty"></div>';
  const hk = KS.script === 'hk' ? 'h' : KS.script;
  view(`<section class="band"><div class="wrap">
    <h1>Hiragana &amp; katakana</h1>
    <p class="mut">Tap any character to hear it. Borders show mastery: light = seen, blue = solid, filled = mastered.</p>
    <div class="two" style="margin-top:16px">
      <div>
        <div class="seg" id="chart">${[['h', 'Hiragana'], ['k', 'Katakana']].map(([k, l]) => `<button data-k="${k}" class="${hk === k ? 'on' : ''}">${l}</button>`).join('')}</div>
        <h3 style="margin-top:16px">Basic</h3><div class="kgrid">${K.hira.slice(0, 55).map(cell).join('')}</div>
        <h3 style="margin-top:16px">Dakuten ゛ and handakuten ゜</h3><div class="kgrid">${K.hira.slice(55).map(cell).join('')}</div>
        <h3 style="margin-top:16px">Combinations</h3><div class="kgrid c3">${K.yoon.map(cell).join('')}</div>
      </div>
      <div class="card" style="position:sticky;top:80px">
        <h2>Drill</h2>
        <p class="small mut">20 questions. The drill picks the characters you miss most often.</p>
        <div class="field"><span>Script</span><div class="seg" id="scr">${[['h', 'Hiragana'], ['k', 'Katakana'], ['hk', 'Both']].map(([k, l]) => `<button data-k="${k}" class="${KS.script === k ? 'on' : ''}">${l}</button>`).join('')}</div></div>
        <div class="field"><span>Characters</span><div class="row">${[['basic', 'Basic 46'], ['dakuten', 'Dakuten 25'], ['combo', 'Combos 33']].map(([k, l]) => `<label class="ck"><input type="checkbox" data-g="${k}" ${KS.groups[k] ? 'checked' : ''}> ${l}</label>`).join('')}</div></div>
        <div class="field"><span>Mode</span><div class="seg" id="mode">${[['type', 'Type romaji'], ['choose', 'Pick the kana'], ['write', 'Handwriting']].map(([k, l]) => `<button data-k="${k}" class="${KS.mode === k ? 'on' : ''}">${l}</button>`).join('')}</div></div>
        <button class="pri" id="startK" style="width:100%">Start drill</button>
        <h3 style="margin-top:20px">Tips</h3>
        <ul class="small mut" style="padding-left:18px;margin:0">
          <li>Small っ doubles the next consonant: きって = kitte.</li>
          <li>ー in katakana lengthens a vowel: コーヒー = kōhī.</li>
          <li>は and へ are read "wa" and "e" when used as particles.</li>
        </ul>
      </div>
    </div>
  </div></section>`);
  $('#chart').onclick = e => { const b = e.target.closest('button'); if (b) { KS.script = b.dataset.k; V.kana(); } };
  $('#scr').onclick = e => { const b = e.target.closest('button'); if (b) { KS.script = b.dataset.k; V.kana(); } };
  $('#mode').onclick = e => { const b = e.target.closest('button'); if (b) { KS.mode = b.dataset.k; $$('#mode button').forEach(x => x.classList.toggle('on', x === b)); } };
  $$('[data-g]').forEach(c => c.onchange = () => { KS.groups[c.dataset.g] = c.checked; });
  $('#startK').onclick = () => {
    const pool = kanaPool(); if (!pool.length) return toast('Choose at least one character set.');
    KS.run = { pool, n: 0, ok: 0, total: 20, missed: [], last: null }; kanaQ();
  };
};
function kanaRecord(ch, ok) { const s = S.kana[ch] || (S.kana[ch] = [0, 0]); s[0]++; if (ok) s[1]++; }
function kanaQ() {
  const R = KS.run;
  if (R.n >= R.total) return kanaEnd();
  const q = pickKana(R.pool, R.last); R.last = q.k;
  const head = `<div class="progress"><span class="small mut">${R.n + 1} / ${R.total}</span><div class="bar"><i style="width:${pct(R.n, R.total)}%"></i></div><button class="sm ghost" id="quitK">End</button></div>`;
  view(`<section class="band"><div class="wrap stage">${head}<div class="flash" id="flash"></div><div id="act"></div></div></section>`);
  $('#quitK').onclick = () => { KS.run = null; V.kana(); };
  const fl = $('#flash'), act = $('#act');
  let answered = false;
  const next = () => { R.n++; kanaQ(); };
  const finish = (ok, msg) => {
    if (answered) return; answered = true;
    kanaRecord(q.k, ok); if (ok) R.ok++; else R.missed.push(q);
    save();
    act.innerHTML = `<p class="${ok ? 'okt' : 'badt'}" style="text-align:center">${msg}</p><button class="pri" id="nx" style="width:100%">Next (Enter)</button>`;
    $('#nx').onclick = next; $('#nx').focus();
    const myN = R.n;
    if (ok && KS.mode !== 'write') setTimeout(() => { if (KS.run === R && R.n === myN && cur === 'kana') next(); }, 700);
  };
  if (KS.mode === 'type') {
    fl.innerHTML = `<div class="kind">Type the romaji</div><div class="big">${q.k}</div><input class="ans-in" id="ka" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="Romaji">`;
    const inp = $('#ka'); setTimeout(() => inp.focus(), 30);
    const target = K.toHira(q.k);
    const test = final => sameKana(K.romajiToKana(inp.value.trim(), final), target);
    inp.addEventListener('input', () => { if (!answered && inp.value && test(false)) { say(q.k); finish(true, `Correct — ${q.r}`); } });
    inp.addEventListener('keydown', e => {
      if (e.key !== 'Enter') return; e.preventDefault();
      if (answered) return next();
      const ok = test(true); say(q.k); finish(ok, ok ? `Correct — ${q.r}` : `It's "${q.r}"`);
    });
  } else if (KS.mode === 'choose') {
    const opts = shuffle([q, ...shuffle(R.pool.filter(p => K.toHira(p.k) !== K.toHira(q.k) && p.r !== q.r)).slice(0, 3)]);
    fl.innerHTML = `<div class="kind">Which kana is this?</div><div class="big" style="font-family:inherit">${q.r}</div>${spk(q.k)}<div class="choices">${opts.map(o => `<button class="jp" data-k="${o.k}">${o.k}</button>`).join('')}</div>`;
    say(q.k);
    fl.querySelectorAll('[data-k]').forEach(b => b.onclick = () => {
      if (answered) return;
      const ok = b.dataset.k === q.k;
      b.classList.add(ok ? 'right' : 'wrong'); fl.querySelector(`[data-k="${q.k}"]`).classList.add('right');
      finish(ok, ok ? 'Correct!' : `That was ${q.r} → ${q.k}`);
    });
  } else {
    fl.innerHTML = `<div class="kind">Write the kana for</div><div class="big" style="font-family:inherit;font-size:56px">${q.r}</div><div id="padHost"></div>`;
    const pad = makePad($('#padHost'), q.k);
    act.innerHTML = `<button class="pri" id="chk" style="width:100%">Check</button>`;
    $('#chk').onclick = async () => {
      if (!pad.hasInk()) return toast('Draw the character first.');
      const s = await pad.score(); pad.showGuide(true); say(q.k);
      finish(s >= 60, `Shape match ${s}% — ${scoreWord(s)}`);
    };
  }
  refreshCaps();
}
document.addEventListener('keydown', e => { if (cur === 'kana' && e.key === 'Enter' && $('#nx') && document.activeElement !== $('#ka')) { e.preventDefault(); $('#nx').click(); } });
function kanaEnd() {
  const R = KS.run; KS.run = null;
  addXP(R.ok + 5, 'kana');
  const miss = [...new Map(R.missed.map(m => [m.k, m])).values()];
  view(`<section class="band"><div class="wrap stage" style="text-align:center">
    <h1>${R.ok} / ${R.total} correct</h1>
    <p class="mut">+${R.ok + 5} XP</p>
    ${miss.length ? `<h3>Review these</h3><div class="row" style="justify-content:center">${miss.map(m => `<button class="kc" data-say="${m.k}" style="min-width:70px"><span class="k">${m.k}</span><span class="r">${m.r}</span></button>`).join('')}</div>` : '<p>Perfect run!</p>'}
    <div class="row" style="justify-content:center;margin-top:18px"><button class="pri" id="again">Another drill</button><button class="ghost" id="back">Kana chart</button></div>
  </div></section>`);
  $('#again').onclick = () => { KS.run = { pool: R.pool, n: 0, ok: 0, total: 20, missed: [], last: null }; kanaQ(); };
  $('#back').onclick = () => V.kana();
}

// ---------- VOCABULARY ----------
const VF = { q: '', cat: '', lv: '', st: '' };
V.vocab = () => {
  const counts = { new: 0, lrn: 0, yng: 0, mat: 0 }; VIDS.forEach(id => counts[status(id)]++);
  view(`<section class="band"><div class="wrap">
    <h1>Vocabulary</h1>
    <p class="mut">${VIDS.length} essential words for JLPT N5–N4. New words enter your daily review automatically, ${S.set.newPerDay} a day.</p>
    <div class="row" style="margin:12px 0">${Object.entries(counts).map(([k, n]) => `<span class="chip ${k}">${STL[k]} · ${n}</span>`).join('')}</div>
    <div class="row" style="margin-bottom:12px">
      <input id="vq" placeholder="Search Japanese, romaji or English" value="${esc(VF.q)}" style="flex:2 1 220px" aria-label="Search">
      <select id="vc" aria-label="Category"><option value="">All topics</option>${Object.entries(VOCAB_CATS).map(([k, l]) => `<option value="${k}" ${VF.cat === k ? 'selected' : ''}>${l}</option>`).join('')}</select>
      <select id="vl" aria-label="Level"><option value="">N5 + N4</option><option value="5" ${VF.lv === '5' ? 'selected' : ''}>N5</option><option value="4" ${VF.lv === '4' ? 'selected' : ''}>N4</option></select>
      <select id="vs" aria-label="Status"><option value="">Any status</option>${Object.entries(STL).map(([k, l]) => `<option value="${k}" ${VF.st === k ? 'selected' : ''}>${l}</option>`).join('')}</select>
    </div>
    <div class="vlist" id="vlist"></div>
  </div></section>`);
  const draw = () => {
    const q = VF.q.trim().toLowerCase(), qre = new RegExp('\\b' + q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
    const rows = VIDS.map(id => ITEMS[id]).filter(it => (!VF.cat || it.c === VF.cat) && (!VF.lv || it.lv === +VF.lv) && (!VF.st || status(it.id) === VF.st)
      && (!q || it.w.includes(q) || it.r.includes(K.romajiToKana(q)) || (K.kanaToRomaji(it.r).startsWith(q) || rom(it.r).startsWith(q)) || qre.test(it.m.toLowerCase())));
    $('#vlist').innerHTML = rows.length ? rows.map(it => `<div class="vrow"><div>${charsOn(it.id) ? `<div class="w">${esc(it.w)}</div>${it.w !== it.r ? `<div class="rd">${esc(it.r)}</div>` : ''}${romaji(it.r)}` : `<div class="w">${esc(rom(it.r))}</div><div class="rd">${esc(it.w)}</div>`}</div>
      <div class="mn">${esc(it.m)}</div>${chip(status(it.id))}${spk(it.r)}</div>`).join('') : '<p class="mut">No words match.</p>';
    refreshCaps();
  };
  draw();
  $('#vq').oninput = e => { VF.q = e.target.value; draw(); };
  $('#vc').onchange = e => { VF.cat = e.target.value; draw(); };
  $('#vl').onchange = e => { VF.lv = e.target.value; draw(); };
  $('#vs').onchange = e => { VF.st = e.target.value; draw(); };
};
addEventListener('claude:export', e => {
  if (!S) return;
  if ($('#vlist')) e.detail.setRows('#vlist', VIDS.map(id => { const it = ITEMS[id]; return { Word: it.w, Reading: it.r, Meaning: it.m, Topic: VOCAB_CATS[it.c] || it.c, Level: 'N' + it.lv, Status: STL[status(id)] }; }));
});

// ---------- KANJI ----------
let KJF = '';
V.kanji = () => {
  const ids = KIDS.filter(id => !KJF || ITEMS[id].lv === +KJF);
  view(`<section class="band"><div class="wrap">
    <h1>Kanji</h1>
    <p class="mut">${KIDS.length} kanji for N5 and N4. Tap one for readings, example words and handwriting practice. ${learned(KIDS)} learned so far.</p>
    <div class="row" style="margin:12px 0"><div class="seg" id="kf">${[['', 'All'], ['5', 'N5'], ['4', 'N4']].map(([k, l]) => `<button data-k="${k}" class="${KJF === k ? 'on' : ''}">${l}</button>`).join('')}</div>
    ${['lrn', 'yng', 'mat'].map(s => `<span class="chip ${s}">${STL[s]}</span>`).join('')}</div>
    <div class="kjgrid">${ids.map(id => `<button class="kj ${status(id)}" data-id="${id}" aria-label="${esc(ITEMS[id].m)}">${ITEMS[id].w}</button>`).join('')}</div>
  </div></section>`);
  $('#kf').onclick = e => { const b = e.target.closest('button'); if (b) { KJF = b.dataset.k; V.kanji(); } };
  $$('.kj').forEach(b => b.onclick = () => kanjiDlg(b.dataset.id));
};
function kanjiDlg(id) {
  const it = ITEMS[id];
  openDlg(`<div class="in">
    <div class="row" style="justify-content:space-between;align-items:flex-start"><div><div class="jp" style="font-size:84px;font-weight:600;line-height:1">${it.w}</div></div>
      <div style="text-align:right">${chip(status(id))}<p style="font-size:22px;font-weight:700;margin:8px 0 0">${esc(it.m)}</p><p class="small mut">${it.n} strokes · N${it.lv}</p></div></div>
    <p><b>On'yomi</b> <span class="jp">${esc(it.on)}</span><br><b>Kun'yomi</b> <span class="jp">${esc(it.kun)}</span></p>
    ${it.ex.map(e => `<div class="row" style="border-top:1px solid var(--line);padding:6px 0"><span class="jp" style="font-size:20px">${esc(e[0])}</span><span class="jp mut">${esc(e[1])}</span><span style="flex:1">${esc(e[2])}</span>${spk(e[1])}</div>`).join('')}
    <h3 style="margin-top:14px">Practise writing</h3><div id="kpad"></div><p id="kscore" class="small" style="text-align:center"></p>
  </div><div class="foot">${S.srs[id] ? '' : '<button class="sec" id="kadd">Study this kanji next</button>'}<button class="ghost" id="kchk">Check writing</button><button class="pri" id="kclose">Close</button></div>`, root => {
    const pad = makePad($('#kpad', root), it.w, { guide: true, inDlg: true });
    $('#kchk', root).onclick = async () => { const s = await pad.score(); $('#kscore', root).textContent = pad.hasInk() ? `Shape match ${s}% — ${scoreWord(s)}` : 'Draw the kanji first.'; };
    $('#kclose', root).onclick = closeDlg;
    const add = $('#kadd', root);
    if (add) add.onclick = () => { S.srs[id] = { s: 0, i: 0, e: 2.5, d: Date.now(), r: 0, l: 0, st: 0 }; today().n++; save(); toast('Added to your reviews.'); closeDlg(); if (cur === 'kanji') V.kanji(); };
  });
}

// ---------- GRAMMAR ----------
V.grammar = () => {
  const grp = [5, 4, 3].map(lv => ({ lv, ls: GRAMMAR.filter(g => g.lv === lv) }));
  view(`<section class="band"><div class="wrap">
    <h1>Grammar</h1>
    <p class="mut">${GRAMMAR.length} lessons from first sentences to keigo. Each has an explanation, examples you can hear, and graded practice.</p>
    ${grp.map(g => `<h2 style="margin-top:24px">JLPT N${g.lv}</h2><div class="lessons">${g.ls.map(l => {
    const r = S.gram[l.id]; return `<a class="lesson ${r?.done ? 'done' : ''}" href="#lesson-${l.id}"><span class="n">${LESSON[l.id].n}</span><div><b>${esc(l.title)}</b><div class="small mut jp">${ruby(l.pattern)}</div></div><span class="small mut">${r ? `Best ${r.best}%` : 'Start'}</span></a>`;
  }).join('')}</div>`).join('')}
  </div></section>`);
};
V.lesson = id => {
  const L = LESSON[id]; if (!L) { location.hash = '#grammar'; return; }
  const i = GRAMMAR.findIndex(g => g.id === id), nx = GRAMMAR[i + 1];
  view(`<section class="band"><div class="wrap" style="max-width:860px">
    <a href="#grammar" class="small mut">← All lessons</a>
    <p class="small mut" style="margin:14px 0 4px">Lesson ${L.n} · JLPT N${L.lv}</p>
    <h1>${esc(L.title)}</h1>
    <div class="pattern">${ruby(L.pattern)}</div>
    <div style="margin-top:16px">${L.body.map(p => `<p class="jpmix">${ruby(p)}</p>`).join('')}</div>
    <h2 style="margin-top:22px">Examples</h2>
    ${L.ex.map(e => `<div class="exl"><div class="row" style="flex-wrap:nowrap;align-items:flex-start"><span class="j" style="flex:1">${ruby(e[0])}</span>${spk(e[0])}</div><span class="mut">${esc(e[1])}</span></div>`).join('')}
    <div class="card" style="margin-top:18px" data-need="sample">
      <h3>Ask the tutor about this lesson</h3>
      <div class="row"><input id="askq" placeholder="e.g. When do I use に instead of で?" style="flex:1 1 240px" aria-label="Question"><button class="sec" id="ask">Ask</button><button class="ghost" id="more">More examples</button></div>
      <div id="askout"></div>
    </div>
    <h2 style="margin-top:26px">Practice</h2>
    <div id="quiz"></div>
    <div id="qres"></div>
    ${nx ? `<p style="margin-top:20px"><a href="#lesson-${nx.id}">Next lesson: ${esc(nx.title)} →</a></p>` : ''}
  </div></section>`);
  // tutor Q&A
  let ctl = null;
  const askAI = async prompt => {
    if (!sample) return;
    const out = $('#askout'); out.innerHTML = '<div class="ai-out mut">Thinking…</div>';
    ctl && ctl.abort(); ctl = new AbortController();
    try {
      await sample(prompt, { signal: ctl.signal, onText: ({ text }) => { const el = $('#askout .ai-out'); if (el) { el.classList.remove('mut'); el.innerHTML = ruby(text); } } });
    } catch (e) {
      if (e.code === 'cancelled') return;
      if (e.code === 'not_granted' || e.code === 'sampling_disabled') { sample = null; refreshCaps(); return; }
      out.innerHTML = `<div class="ai-out">${e.text ? ruby(e.text) + '\n\n' : ''}${e.code === 'rate_limited' ? 'The tutor is busy — try again in a minute.' : 'Something went wrong. Try again.'}</div>`;
    }
  };
  const ctx = `You are a concise Japanese grammar tutor for an English-speaking learner. Lesson: "${L.title}". Pattern: ${plain(L.pattern)}. Write Japanese with furigana using the notation {漢字|かんじ}. Plain text only, no Markdown headings or tables; keep it under 180 words.`;
  $('#ask').onclick = () => { const q = $('#askq').value.trim(); if (!q) return; askAI(`${ctx}\n\nLearner's question: ${q}`); };
  $('#askq').onkeydown = e => { if (e.key === 'Enter') $('#ask').click(); };
  $('#more').onclick = () => askAI(`${ctx}\n\nGive 5 new, natural example sentences that use this pattern, each on its own line as: Japanese — English. Vary the vocabulary and situations, level N${L.lv}.`);
  // quiz
  const res = new Array(L.qs.length).fill(null);
  $('#quiz').innerHTML = L.qs.map((q, n) => `<div class="q" data-n="${n}"><div class="small mut">Question ${n + 1} of ${L.qs.length}</div><div class="qbody"></div><div class="fb"></div></div>`).join('');
  const mark = (n, ok, extra = '') => {
    if (res[n] !== null) return; res[n] = ok;
    const q = L.qs[n], box = $(`.q[data-n="${n}"] .fb`);
    const full = q.t === 'mc' && q.q.includes('＿＿') ? q.q.replace('＿＿', q.o[q.a]) : q.t === 'order' ? q.tiles.join('') : '';
    box.innerHTML = `<p class="${ok ? 'okt' : 'badt'}">${ok ? 'Correct!' : 'Not quite.'} ${extra}</p>${full ? `<div class="row"><span class="j jp" style="font-size:20px">${ruby(full)}</span>${spk(full)}</div>` : ''}${q.en ? `<div class="mut">${esc(q.en)}</div>` : ''}`;
    refreshCaps();
    if (res.every(r => r !== null)) finishQuiz();
  };
  L.qs.forEach((q, n) => {
    const body = $(`.q[data-n="${n}"] .qbody`);
    if (q.t === 'mc') {
      const order = shuffle(q.o.map((o, i) => i));
      body.innerHTML = `<div class="j">${ruby(q.q)}</div><div class="choices" style="margin:8px 0 0;max-width:none">${order.map(i => `<button class="jp" style="font-size:19px" data-i="${i}">${ruby(q.o[i])}</button>`).join('')}</div>`;
      body.querySelectorAll('[data-i]').forEach(b => b.onclick = () => {
        if (res[n] !== null) return;
        const ok = +b.dataset.i === q.a; b.classList.add(ok ? 'right' : 'wrong'); body.querySelector(`[data-i="${q.a}"]`).classList.add('right'); mark(n, ok);
      });
    } else if (q.t === 'order') {
      const pool = shuffle(q.tiles.map((t, i) => i)); const ans = [];
      body.innerHTML = `<div class="mut">Build: “${esc(q.en)}”</div><div class="tiles" data-a></div><div class="tiles pool" data-p></div><button class="sec sm" data-c>Check</button>`;
      const draw = () => {
        body.querySelector('[data-a]').innerHTML = ans.map((i, k) => `<button data-k="${k}">${ruby(q.tiles[i])}</button>`).join('');
        body.querySelector('[data-p]').innerHTML = pool.filter(i => !ans.includes(i)).map(i => `<button data-i="${i}">${ruby(q.tiles[i])}</button>`).join('');
        body.querySelectorAll('[data-a] button').forEach(b => b.onclick = () => { if (res[n] === null) { ans.splice(+b.dataset.k, 1); draw(); } });
        body.querySelectorAll('[data-p] button').forEach(b => b.onclick = () => { if (res[n] === null) { ans.push(+b.dataset.i); draw(); } });
      };
      draw();
      body.querySelector('[data-c]').onclick = () => {
        if (ans.length < q.tiles.length) return toast('Use all the tiles.');
        mark(n, ans.map(i => plain(q.tiles[i])).join('') === q.tiles.map(plain).join(''));
      };
    } else {
      body.innerHTML = `<div class="j">${ruby(q.q)}</div><div class="row"><input data-in data-ime="on" class="jp" style="flex:1 1 220px;font-size:19px" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="type romaji or kana" aria-label="Answer"><button class="sec" data-c>Check</button></div>`;
      const inp = body.querySelector('[data-in]'); ime(inp);
      const go = () => { if (res[n] !== null) return; const v = K.romajiToKana(inp.value, true); inp.value = v; const ok = q.a.some(a => norm2(a) === norm2(v) || a === v.trim()); mark(n, ok, ok ? '' : `Answer: <span class="jp">${esc(q.a[0])}</span>`); };
      body.querySelector('[data-c]').onclick = go;
      inp.onkeydown = e => { if (e.key === 'Enter' && !e.isComposing) go(); };
    }
  });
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

// ---------- LISTEN & SPEAK ----------
const LSN = { mode: 'meaning', item: null };
function sentencePool() {
  const out = [];
  const doneIds = new Set(Object.keys(S.gram).filter(k => S.gram[k].done));
  GRAMMAR.forEach(g => g.ex.forEach(e => out.push({ jp: e[0], en: e[1], w: doneIds.has(g.id) || g.lv === 5 ? 3 : 1 })));
  READINGS.forEach(r => r.s.forEach(e => out.push({ jp: e[0].replace(/^[^：]{1,12}：/, ''), en: e[1].replace(/^[A-Za-z]+: /, ''), w: r.lv === 5 ? 2 : 1 })));
  return out;
}
function pickSentence(pool) { let r = Math.random() * pool.reduce((a, b) => a + b.w, 0); for (const p of pool) { r -= p.w; if (r <= 0) return p; } return pool[0]; }
V.listen = () => {
  const pool = sentencePool(), it = pickSentence(pool); LSN.item = it;
  view(`<section class="band"><div class="wrap stage">
    <h1>Listen &amp; speak</h1>
    <p class="mut">Train your ear and your mouth with real sentences from the lessons and readings.</p>
    <div class="seg" id="lm" style="margin:12px 0 18px">${[['meaning', 'What does it mean?'], ['dictation', 'Dictation'], ['speak', 'Speak it']].map(([k, l]) => `<button data-k="${k}" class="${LSN.mode === k ? 'on' : ''}">${l}</button>`).join('')}</div>
    <div class="flash" id="lf"></div><div id="la"></div>
  </div></section>`);
  if (!caps().voice) $('#lf').insertAdjacentHTML('beforebegin', '<p class="badt">No Japanese voice is available here, so listening drills can\'t play audio. Add a Japanese voice to your system, or open this page on claude.ai.</p>');
  $('#lm').onclick = e => { const b = e.target.closest('button'); if (b) { LSN.mode = b.dataset.k; V.listen(); } };
  const fl = $('#lf'), act = $('#la');
  const playBtns = `<div class="row" style="justify-content:center"><button class="sec" id="p1">${SPK.replace('aria-hidden', 'width="20" height="20" aria-hidden')} Play</button><button class="ghost" id="p2">Slow</button></div>`;
  const bindPlay = () => { $('#p1').onclick = () => say(it.jp); $('#p2').onclick = () => say(it.jp, .65); };
  const nextBtn = () => `<button class="pri" id="lnext" style="width:100%;margin-top:14px">Next sentence</button>`;
  const bindNext = () => { $('#lnext').onclick = () => V.listen(); };
  const answer = () => `<div class="answer"><div class="jp" style="font-size:24px;line-height:2">${ruby(it.jp)}</div><div class="mut">${esc(it.en)}</div></div>`;
  if (LSN.mode === 'meaning') {
    const opts = shuffle([it, ...shuffle(pool.filter(p => p.en !== it.en)).slice(0, 3)]);
    fl.innerHTML = `<div class="kind">Listen and choose the meaning</div>${playBtns}<div class="choices" style="grid-template-columns:1fr;max-width:none">${opts.map((o, i) => `<button data-i="${i}" style="font-size:17px;text-align:left">${esc(o.en)}</button>`).join('')}</div><div id="lb"></div>`;
    bindPlay(); say(it.jp);
    fl.querySelectorAll('[data-i]').forEach(b => b.onclick = () => {
      if ($('#lb').innerHTML) return;
      const ok = opts[+b.dataset.i] === it; b.classList.add(ok ? 'right' : 'wrong'); fl.querySelector(`[data-i="${opts.indexOf(it)}"]`).classList.add('right');
      $('#lb').innerHTML = answer(); act.innerHTML = nextBtn(); bindNext(); if (ok) addXP(3, 'listen'); refreshCaps();
    });
  } else if (LSN.mode === 'dictation') {
    fl.innerHTML = `<div class="kind">Type what you hear (romaji or kana)</div>${playBtns}<input class="ans-in" id="din" data-ime="on" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="What you heard"><div id="lb"></div>`;
    bindPlay(); say(it.jp); const inp = $('#din'); ime(inp); setTimeout(() => inp.focus(), 30);
    act.innerHTML = `<button class="pri" id="dchk" style="width:100%;margin-top:14px">Check</button>`;
    const go = () => {
      if ($('#lb').innerHTML) return;
      const v = K.romajiToKana(inp.value, true); inp.value = v;
      const s = Math.round(100 * Math.max(sim(norm2(v), norm2(reading(it.jp))), sim(norm2(v), norm2(plain(it.jp)))));
      $('#lb').innerHTML = `<p class="${s >= 85 ? 'okt' : 'badt'}">${s}% match</p>${answer()}`;
      act.innerHTML = nextBtn(); bindNext(); if (s >= 85) addXP(4, 'listen'); refreshCaps();
    };
    $('#dchk').onclick = go; inp.onkeydown = e => { if (e.key === 'Enter' && !e.isComposing) go(); };
  } else {
    fl.innerHTML = `<div class="kind">Listen, then say it yourself</div><div class="jp" style="font-size:26px;line-height:2">${ruby(it.jp)}</div><div class="mut">${esc(it.en)}</div>${playBtns}
      <div data-need="dict" style="margin-top:12px"><button class="pri mic" id="rec">${MIC.replace('aria-hidden', 'width="20" height="20" style="vertical-align:-4px" aria-hidden')} Hold a breath, tap, and speak</button><p id="heard" class="jp" style="font-size:20px;min-height:30px"></p><p id="sres"></p></div>
      <div data-need="nodict" style="margin-top:12px"><p class="small mut">Speech recognition isn't available here. Shadow the audio out loud, then rate yourself.</p><div class="row" style="justify-content:center"><button class="ghost" id="selfok">I said it smoothly</button><button class="ghost" id="selfno">Needs more practice</button></div></div>`;
    bindPlay(); say(it.jp);
    let heard = '';
    const score = () => {
      const t = heard.trim(); if (!t) return;
      const s = Math.round(100 * Math.max(sim(norm2(t), norm2(plain(it.jp))), sim(norm2(t), norm2(reading(it.jp))), sim(K.toHira(t).replace(/[\s。、！？!?]/g, ''), K.toHira(plain(it.jp)).replace(/[\s。、！？!?]/g, ''))));
      $('#sres').innerHTML = `<b class="${s >= 75 ? 'okt' : 'badt'}">${s}% match</b> — ${s >= 90 ? 'Excellent pronunciation!' : s >= 75 ? 'Good! Small differences.' : 'Listen again and try once more.'}`;
      if (s >= 75 && !act.innerHTML) addXP(5, 'speak');
      act.innerHTML = nextBtn(); bindNext();
    };
    $('#rec').onclick = () => {
      if (!dict) return;
      if (mic.live) { dict.stop().catch(() => { }); return; }
      heard = ''; $('#heard').textContent = ''; $('#sres').textContent = '';
      mic.cb = ev => {
        if (cur !== 'listen') return;
        if (ev.partial != null) $('#heard').textContent = heard + ev.partial;
        if (ev.final != null) { heard += ev.final; $('#heard').textContent = heard; }
        if (ev.state) { const b = $('#rec'); if (b) { b.classList.toggle('live', ev.state === 'listening'); b.lastChild.textContent = ev.state === 'listening' ? ' Listening… tap to stop' : ' Tap and speak again'; } if (ev.state === 'idle') score(); }
        if (ev.err === 'not_granted') { dict = null; refreshCaps(); }
      };
      dict.start().catch(e => { if (e && e.code === 'not_granted') { dict = null; refreshCaps(); } });
    };
    $('#selfok').onclick = () => { addXP(3, 'speak'); V.listen(); };
    $('#selfno').onclick = () => V.listen();
  }
  refreshCaps();
};

// ---------- READING ----------
const allStories = () => [...READINGS, ...S.gen];
V.read = () => {
  view(`<section class="band"><div class="wrap">
    <h1>Reading</h1>
    <p class="mut">Graded stories with furigana and audio. Tap a sentence to hear it and see the translation.</p>
    <div class="grid" style="margin-top:16px">${allStories().map(r => `<a class="tile" href="#story-${r.id}"><div class="row" style="justify-content:space-between"><span class="chip">N${r.lv}${r.ai ? ' · AI' : ''}</span>${S.read[r.id] ? '<span class="chip mat">Read</span>' : ''}</div>
      <h3 class="jp" style="font-size:24px;margin-top:10px;line-height:1.9">${ruby(r.title)}</h3><p class="mut small">${esc(r.en)} · ${r.s.length} sentences</p></a>`).join('')}</div>
    <div class="card" style="margin-top:22px" data-need="sample">
      <h2>Generate a new story</h2>
      <p class="small mut">Claude writes a fresh reading at your level, with furigana and translations. It's saved here for you.</p>
      <div class="row"><select id="glv" aria-label="Level">${['N5', 'N4', 'N3'].map(l => `<option ${S.set.tlvl === l ? 'selected' : ''}>${l}</option>`).join('')}</select>
      <input id="gtopic" placeholder="Topic, e.g. a rainy day in Osaka" style="flex:1 1 240px" aria-label="Topic"><button class="pri" id="gen">Write it</button></div>
      <p id="gstat" class="small mut"></p>
    </div>
  </div></section>`);
  const g = $('#gen');
  if (g) g.onclick = async () => {
    if (!sample) return;
    const lv = $('#glv').value, topic = $('#gtopic').value.trim() || 'everyday life in Japan';
    g.disabled = true; $('#gstat').textContent = 'Writing… this can take up to a minute.';
    const guide = { N5: 'Use only N5 grammar (です/ます, basic particles, simple past) and very common words.', N4: 'Use N4 grammar (て-form, plain forms, たい, から, potential) and everyday vocabulary.', N3: 'Use natural N3-level grammar and vocabulary; mix polite and plain styles where natural.' }[lv];
    try {
      const r = await sample.json(`Write a short graded Japanese reading for an English-speaking learner at JLPT ${lv} level. Topic: ${topic}. ${guide} 7 to 10 sentences forming a small story with a clear ending.
Write every word containing kanji with furigana using the notation {漢字|かんじ}, for example {毎朝|まいあさ}コーヒーを{飲|の}みます。 Kana-only words stay as they are.
Reply with only JSON: {"title":"Japanese title with furigana notation","en":"English title","s":[["Japanese sentence","English translation"]]}`, { cache: false });
      const s = Array.isArray(r?.s) ? r.s.filter(x => Array.isArray(x) && x[0]).map(x => [String(x[0]), String(x[1] || '')]) : [];
      if (!s.length) throw { code: 'invalid_json' };
      const st = { id: 'g' + Date.now().toString(36), lv: +lv.slice(1), ai: 1, title: String(r.title || topic), en: String(r.en || topic), s };
      S.gen.unshift(st); S.gen = S.gen.slice(0, 12); save();
      location.hash = '#story-' + st.id;
    } catch (e) {
      if (e.code === 'not_granted' || e.code === 'sampling_disabled') { sample = null; refreshCaps(); }
      $('#gstat').textContent = e.code === 'rate_limited' ? 'Claude is busy — try again shortly.' : 'Couldn\'t write a story that time. Try again.';
      g.disabled = false;
    }
  };
};
V.story = id => {
  const r = allStories().find(x => x.id === id); if (!r) { location.hash = '#read'; return; }
  let showAll = false, playing = false;
  view(`<section class="band"><div class="wrap" style="max-width:860px">
    <a href="#read" class="small mut">← All readings</a>
    <p class="small mut" style="margin:14px 0 0">JLPT N${r.lv}${r.ai ? ' · written by Claude' : ''}</p>
    <h1 class="jp" style="line-height:1.7">${ruby(r.title)}</h1><p class="mut">${esc(r.en)}</p>
    <div class="row" style="margin:12px 0"><button class="sec" id="pall" data-need="voice">Play all</button><button class="ghost" id="tall">Show all translations</button>
      <label class="ck"><input type="checkbox" id="furi" ${S.set.furi ? 'checked' : ''}> Furigana</label></div>
    <div id="sents">${r.s.map((s, i) => `<button class="sent" data-i="${i}">${ruby(s[0])}<span class="en hidden">${esc(s[1])}</span></button>`).join('')}</div>
    <div class="row" style="margin-top:18px"><button class="pri" id="fin">${S.read[r.id] ? 'Read again — mark done' : 'Finished reading'}</button>${r.ai ? '<button class="ghost" id="del">Delete this story</button>' : ''}</div>
  </div></section>`);
  const lines = $$('.sent');
  lines.forEach(b => b.onclick = () => { b.querySelector('.en').classList.toggle('hidden'); say(r.s[+b.dataset.i][0]); });
  $('#tall').onclick = () => { showAll = !showAll; lines.forEach(b => b.querySelector('.en').classList.toggle('hidden', !showAll)); $('#tall').textContent = showAll ? 'Hide translations' : 'Show all translations'; };
  $('#furi').onchange = e => { S.set.furi = e.target.checked; applySettings(); save(); };
  $('#pall').onclick = async () => {
    if (playing) { playing = false; stopSay(); $('#pall').textContent = 'Play all'; return; }
    playing = true; $('#pall').textContent = 'Stop';
    for (let i = 0; i < r.s.length && playing && cur === 'story'; i++) {
      lines.forEach(l => l.classList.remove('playing')); lines[i].classList.add('playing');
      await say(r.s[i][0]); await new Promise(res => setTimeout(res, 350));
    }
    lines.forEach(l => l.classList.remove('playing')); playing = false; const b = $('#pall'); if (b) b.textContent = 'Play all';
  };
  $('#fin').onclick = () => { const first = !S.read[r.id]; S.read[r.id] = 1; addXP(first ? 15 : 5, 'read'); toast(first ? '+15 XP — よくできました！' : '+5 XP'); location.hash = '#read'; };
  const del = $('#del'); if (del) del.onclick = () => { S.gen = S.gen.filter(x => x.id !== r.id); delete S.read[r.id]; save(); location.hash = '#read'; };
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
const TLV = { N5: 'absolute beginner (JLPT N5): very short, simple です/ます sentences, the most common words', N4: 'elementary (JLPT N4): everyday polite Japanese, て-form, plain forms', N3: 'intermediate (JLPT N3): natural conversational Japanese' };
const TUT = { scen: 'free', msgs: [], turns: [], busy: false, ctl: null, en: false, ime: false };
function tutorRules() {
  const sc = SCEN.find(s => s[0] === TUT.scen);
  return `You are a warm, encouraging Japanese conversation partner and tutor inside a language-learning app. Learner level: ${TLV[S.set.tlvl]}. Scenario: ${sc[1]} — ${sc[2]}
Rules:
- Stay in the scenario and reply in natural Japanese suited to the level, 1–3 short sentences, ending with a question or prompt that keeps the conversation going.
- Write every word containing kanji with furigana using the notation {漢字|かんじ}, e.g. {日本|にほん}に{行|い}きました。
- If the learner's latest message has Japanese mistakes (grammar, particles, word choice, politeness), explain the fix briefly in English and give the corrected sentence (with furigana notation) in "correction". If it was correct, "correction" is "". If they wrote in English or romaji, show them how to say it in Japanese in "correction", then continue.
- "suggest" gives two short replies the learner could say next, at their level.
Reply with only JSON: {"reply":"Japanese","en":"English translation of reply","correction":"","suggest":[{"jp":"Japanese","en":"English"},{"jp":"Japanese","en":"English"}]}`;
}
V.tutor = () => {
  view(`<section class="band"><div class="wrap">
    <h1>Conversation tutor</h1>
    <p class="mut">Role-play real situations with Claude. It answers at your level, corrects your mistakes and suggests what to say next.</p>
    <div data-need="sample">
    <div class="chatwrap" style="margin-top:14px">
      <div>
        <div class="field"><span>Level</span><div class="seg" id="tlv">${['N5', 'N4', 'N3'].map(l => `<button data-k="${l}" class="${S.set.tlvl === l ? 'on' : ''}">${l}</button>`).join('')}</div></div>
        <div class="field"><span>Scenario</span><div class="scen" id="scen">${SCEN.map(s => `<button data-k="${s[0]}" class="${TUT.scen === s[0] ? 'on' : ''}">${s[1]}</button>`).join('')}</div></div>
      </div>
      <div class="card">
        <div class="row" style="justify-content:space-between"><b id="scTitle">${SCEN.find(s => s[0] === TUT.scen)[1]}</b>
          <div class="row"><label class="ck small"><input type="checkbox" id="ten" ${TUT.en ? 'checked' : ''}> English</label><button class="sm ghost" id="treset">New chat</button></div></div>
        <div class="log" id="log"></div>
        <div class="composer">
          <textarea id="tin" rows="2" placeholder="Write in Japanese, romaji or English… (Enter to send)" data-ime="${TUT.ime ? 'on' : 'off'}" aria-label="Your message"></textarea>
          <button class="icon ghost mic" id="tmic" data-need="dict" aria-label="Speak">${MIC}</button>
          <button class="pri" id="tsend">Send</button>
        </div>
        <div class="row small" style="margin-top:6px"><label class="ck"><input type="checkbox" id="time" ${TUT.ime ? 'checked' : ''}> Convert romaji to kana as I type</label><span class="mut">Speed:</span>
          <select id="tspd" style="min-height:36px;padding:4px 8px" aria-label="Tutor speed"><option value="quick" ${S.set.tutor === 'quick' ? 'selected' : ''}>Fast</option><option value="thorough" ${S.set.tutor === 'thorough' ? 'selected' : ''}>Thorough</option></select></div>
      </div>
    </div></div>
    <div class="card" data-need="nosample" style="margin-top:14px"><p>The AI tutor runs when this page is opened on claude.ai, using Claude from your own account. Everything else in the dojo works here.</p></div>
  </div></section>`);
  $('[data-need=nosample]').classList.toggle('hidden', !!sample);
  drawLog();
  $('#tlv').onclick = e => { const b = e.target.closest('button'); if (b) { S.set.tlvl = b.dataset.k; save(); $$('#tlv button').forEach(x => x.classList.toggle('on', x === b)); } };
  $('#scen').onclick = e => { const b = e.target.closest('button'); if (!b) return; TUT.scen = b.dataset.k; resetChat(); V.tutor(); };
  $('#treset').onclick = () => { resetChat(); drawLog(); };
  $('#ten').onchange = e => { TUT.en = e.target.checked; drawLog(); };
  $('#tspd').onchange = e => { S.set.tutor = e.target.value; save(); };
  const tin = $('#tin'); ime(tin);
  $('#time').onchange = e => { TUT.ime = e.target.checked; tin.dataset.ime = TUT.ime ? 'on' : 'off'; };
  const send = () => { const v = (TUT.ime ? K.romajiToKana(tin.value, true) : tin.value).trim(); if (!v || TUT.busy) return; tin.value = ''; tutorSend(v); };
  $('#tsend').onclick = send;
  tin.onkeydown = e => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); send(); } };
  $('#tmic').onclick = () => {
    if (!dict) return;
    if (mic.live) { dict.stop().catch(() => { }); return; }
    const base = tin.value;
    mic.cb = ev => {
      if (cur !== 'tutor') return;
      const t = $('#tin'); if (!t) return;
      if (ev.partial != null) t.value = base + ev.partial;
      if (ev.final != null) { t.value = base + ev.final; }
      if (ev.state) $('#tmic')?.classList.toggle('live', ev.state === 'listening');
    };
    dict.start().catch(e => { if (e && e.code === 'not_granted') { dict = null; refreshCaps(); } });
  };
};
function resetChat() { TUT.ctl && TUT.ctl.abort(); TUT.msgs = []; TUT.turns = []; TUT.busy = false; }
function drawLog() {
  const log = $('#log'); if (!log) return;
  if (!TUT.msgs.length && !TUT.busy) {
    log.innerHTML = `<div style="margin:auto;text-align:center"><div class="jp" style="font-size:64px;color:var(--shu)">話</div><p class="mut">Start the role-play and the tutor will open the conversation.</p><button class="pri" id="tstart">Start conversation</button></div>`;
    $('#tstart').onclick = () => tutorSend('');
    return;
  }
  log.innerHTML = TUT.msgs.map((m, i) => m.me != null ? `<div class="msg me">${esc(m.me)}</div>` : m.err ? `<div class="msg ai badt">${esc(m.err)}</div>` :
    `<div class="msg ai"><div class="row" style="flex-wrap:nowrap;align-items:flex-start"><div class="j" style="flex:1">${ruby(m.ai.reply)}</div>${spk(m.ai.reply)}</div>
     <div class="small mut ${TUT.en ? '' : 'hidden'}" data-en>${esc(m.ai.en)}</div>${TUT.en ? '' : `<button class="sm ghost" data-show="${i}" style="margin-top:4px">Show English</button>`}
     ${m.ai.corr ? `<div class="corr"><b>Correction:</b> ${ruby(m.ai.corr)}</div>` : ''}
     ${i === TUT.msgs.length - 1 && m.ai.sug.length ? `<div class="sugs">${m.ai.sug.map(s => `<button data-sug="${esc(plain(s.jp))}">${ruby(s.jp)}<small>${esc(s.en)}</small></button>`).join('')}</div>` : ''}</div>`).join('')
    + (TUT.busy ? `<div class="msg ai mut">考え中… <button class="sm ghost" id="tstop">Stop</button></div>` : '');
  log.querySelectorAll('[data-show]').forEach(b => b.onclick = () => { b.previousElementSibling.classList.remove('hidden'); b.remove(); });
  log.querySelectorAll('[data-sug]').forEach(b => b.onclick = () => { const t = $('#tin'); t.value = b.dataset.sug; t.focus(); });
  const st = $('#tstop'); if (st) st.onclick = () => TUT.ctl && TUT.ctl.abort();
  log.scrollTop = log.scrollHeight;
  refreshCaps();
}
async function tutorSend(text) {
  if (!sample || TUT.busy) return;
  if (text) { TUT.msgs.push({ me: text }); TUT.turns.push({ role: 'user', content: text }); S.tutorN++; addXP(5, 'tutor'); }
  else TUT.turns.push({ role: 'user', content: '(Start the role-play: greet me and open the scenario with a first question.)' });
  TUT.busy = true; drawLog();
  const ctl = new AbortController(); TUT.ctl = ctl;
  try {
    const r = await sample.json([{ role: 'user', content: tutorRules() }, ...TUT.turns.slice(-16)], { cache: false, signal: ctl.signal, modelTier: S.set.tutor === 'thorough' ? 'default' : 'quick' });
    const m = { reply: String(r?.reply || ''), en: String(r?.en || ''), corr: String(r?.correction || ''), sug: Array.isArray(r?.suggest) ? r.suggest.slice(0, 3).filter(s => s && s.jp).map(s => ({ jp: String(s.jp), en: String(s.en || '') })) : [] };
    if (!m.reply) throw { code: 'invalid_json' };
    TUT.msgs.push({ ai: m }); TUT.turns.push({ role: 'assistant', content: JSON.stringify(r) });
    if (S.set.auto) say(m.reply);
  } catch (e) {
    if (e.code === 'not_granted' || e.code === 'sampling_disabled') { sample = null; if (cur === 'tutor') V.tutor(); return; }
    if (e.code !== 'cancelled') TUT.msgs.push({ err: e.code === 'rate_limited' ? 'The tutor is busy right now — wait a minute and send again.' : 'That reply didn\'t come through. Send your message again.' });
  } finally {
    if (TUT.ctl === ctl) { TUT.busy = false; TUT.ctl = null; }
    if (cur === 'tutor') drawLog();
  }
}

// ---------- PROGRESS ----------
V.progress = () => {
  const m = model(), L = level(S.xp), base = lvXP(L), nextX = lvXP(L + 1);
  const start = dayDue(0), fc = new Array(7).fill(0);
  Object.entries(S.srs).forEach(([id, c]) => { if (!ITEMS[id]) return; const i = c.d <= Date.now() ? 0 : Math.floor((c.d - start) / DAY); if (i >= 0 && i < 7) fc[i]++; });
  const mx = Math.max(1, ...fc), dn = ['Today', 'Tmrw'], wd = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const last14 = Array.from({ length: 14 }, (_, i) => { const d = new Date(); d.setDate(d.getDate() - 13 + i); return { d, x: S.days[dkey(d)]?.x || 0 }; });
  const mx14 = Math.max(S.set.goal, ...last14.map(x => x.x));
  const weak = Object.entries(S.kana).filter(([, s]) => s[0] >= 2).map(([k, s]) => ({ k, a: s[1] / s[0], n: s[0] })).sort((a, b) => a.a - b.a).slice(0, 12);
  const cats = Object.entries(VOCAB_CATS).map(([k, l]) => { const ids = VIDS.filter(id => ITEMS[id].c === k); return { l, n: learned(ids), t: ids.length }; });
  let best = 0, run = 0; Object.keys(S.days).sort().forEach((k, i, arr) => { const prev = i && (new Date(k) - new Date(arr[i - 1])) / DAY; run = S.days[k].x > 0 ? (prev === 1 ? run + 1 : 1) : 0; best = Math.max(best, run); });
  view(`<section class="band"><div class="wrap">
    <h1>Progress</h1>
    <div class="grid" style="margin-top:14px">
      <div class="card"><div class="big-n">Lv ${L}</div><div class="mut">${S.xp} XP · ${nextX - S.xp} to level ${L + 1}</div><div class="bar" style="margin-top:8px"><i style="width:${pct(S.xp - base, nextX - base)}%"></i></div></div>
      <div class="card"><div class="big-n">${streak()}</div><div class="mut">day streak · best ${Math.max(best, streak())}</div></div>
      <div class="card"><div class="big-n">${pct(S.rv.ok, S.rv.n)}%</div><div class="mut">recall rate over ${S.rv.n} reviews</div></div>
      <div class="card"><div class="big-n">${m.vL + m.kL}</div><div class="mut">${m.vL} words + ${m.kL} kanji learned</div></div>
    </div>
    <div class="two" style="margin-top:24px">
      <div><h2>Reviews coming up</h2><div class="fbars">${fc.map((n, i) => { const d = new Date(); d.setDate(d.getDate() + i); return `<div><span>${n}</span><i class="${i ? '' : 't'}" style="height:${(n / mx) * 100}%"></i><span class="mut">${dn[i] || wd[d.getDay()]}</span></div>`; }).join('')}</div></div>
      <div><h2>XP, last 14 days</h2><div class="fbars" style="grid-template-columns:repeat(14,minmax(0,1fr))">${last14.map(x => `<div><i class="${x.x >= S.set.goal ? 't' : ''}" style="height:${(x.x / mx14) * 100}%" title="${x.x} XP"></i><span class="mut" style="font-size:11px">${x.d.getDate()}</span></div>`).join('')}</div><p class="small mut">Red bars met your goal of ${S.set.goal} XP.</p></div>
    </div>
    <h2 style="margin-top:24px">Activity</h2>${heat(26)}
    <div class="two" style="margin-top:24px">
      <div><h2>Vocabulary by topic</h2>${cats.map(c => `<div style="margin-bottom:8px"><div class="row small" style="justify-content:space-between"><span>${c.l}</span><span class="mut">${c.n} / ${c.t}</span></div><div class="bar ai"><i style="width:${pct(c.n, c.t)}%"></i></div></div>`).join('')}</div>
      <div><h2>Kana to work on</h2>${weak.length ? `<div class="row">${weak.map(w => `<button class="kc" data-say="${w.k}" style="min-width:64px"><span class="k">${w.k}</span><span class="r">${Math.round(w.a * 100)}%</span></button>`).join('')}</div>` : '<p class="mut">Do a kana drill to see which characters need work.</p>'}
        <h2 style="margin-top:20px">Grammar</h2><p>${m.gDone} of ${GRAMMAR.length} lessons complete.</p><a class="btn pri" href="#lesson-${nextLesson().id}">Next lesson: ${esc(nextLesson().title.split('—')[0].trim())}</a></div>
    </div>
  </div></section>`);
};

// ---------- profiles & settings ----------
function onboard() {
  openDlg(`<div class="in" style="text-align:center">
    <div class="jp" style="font-size:72px;color:var(--shu);line-height:1">ようこそ</div>
    <h2 style="margin-top:12px">Welcome to the dojo</h2>
    <p class="mut">Each learner gets their own profile with separate reviews, streak and progress. You can add more people later from the profile menu.</p>
    <form id="ob"><div class="field" style="text-align:left"><span>Your name</span><input id="obn" required maxlength="30" autocomplete="given-name"></div>
    <button class="pri" style="width:100%">Start learning</button></form></div>`, root => {
    setTimeout(() => $('#obn', root).focus(), 50);
    $('#ob', root).onsubmit = e => { e.preventDefault(); const n = $('#obn', root).value.trim(); if (!n) return; loadProfile(newProfile(n)); save(); closeDlg(); route(); };
  });
}
function profileDlg() {
  const s = S.set;
  const voiceNote = jaVoice ? `Device voice: ${esc(jaVoice.name)}` : 'No Japanese device voice found';
  openDlg(`<div class="in">
    <h2>Learners</h2>
    <div class="profile-list">${profiles.map(p => `<div class="p ${p.id === pid ? 'on' : ''}"><span>${esc(p.name)}${p.id === pid ? ' <span class="small mut">(active)</span>' : ''}</span>
      ${p.id === pid ? '<span></span>' : `<button class="sm" data-sw="${p.id}">Switch</button>`}<button class="sm ghost" data-rn="${p.id}">Rename</button></div>`).join('')}</div>
    <div class="row"><input id="np" placeholder="Add a learner" maxlength="30" style="flex:1" aria-label="New learner name"><button class="sec" id="addp">Add</button></div>
    <h2 style="margin-top:20px">Settings</h2>
    <div class="grid" style="grid-template-columns:repeat(auto-fill,minmax(min(100%,200px),1fr))">
      <label class="field"><span>New cards per day</span><input type="number" id="sNew" min="0" max="50" value="${s.newPerDay}"></label>
      <label class="field"><span>Daily XP goal</span><select id="sGoal">${[30, 60, 100, 150, 250].map(n => `<option ${s.goal === n ? 'selected' : ''}>${n}</option>`).join('')}</select></label>
      <label class="field"><span>Voice</span><select id="sVoice"><option value="auto" ${s.voice === 'auto' ? 'selected' : ''}>Automatic</option><option value="device" ${s.voice === 'device' ? 'selected' : ''}>Device voice</option><option value="claude" ${s.voice === 'claude' ? 'selected' : ''}>Claude voice</option></select><span class="small mut">${voiceNote}${tts ? ' · Claude voice available' : ''}</span></label>
      <label class="field"><span>Speech speed: <b id="rateV">${s.rate}</b></span><input type="range" id="sRate" min="0.6" max="1.3" step="0.05" value="${s.rate}" style="padding:0"></label>
    </div>
    <label class="ck"><input type="checkbox" id="sFuri" ${s.furi ? 'checked' : ''}> Show furigana over kanji</label><br>
    <label class="ck"><input type="checkbox" id="sRf" ${s.rfirst ? 'checked' : ''}> Romaji first: learn words in English letters, Japanese characters come later</label><br>
    <label class="ck"><input type="checkbox" id="sRom" ${s.romaji ? 'checked' : ''}> Show romaji under kana (always on with romaji first)</label><br>
    <label class="ck"><input type="checkbox" id="sAuto" ${s.auto ? 'checked' : ''}> Play audio automatically</label>
    <h2 style="margin-top:20px">Backup</h2>
    <p class="small mut">Copy your progress to keep it safe or move it to another browser.</p>
    <div class="row"><button class="ghost" id="bCopy">Copy my progress</button><button class="ghost" id="bShow">Import progress…</button></div>
    <div id="imp" class="hidden" style="margin-top:8px"><textarea id="impT" rows="3" style="width:100%" placeholder="Paste copied progress here" aria-label="Progress to import"></textarea><button class="sec sm" id="impGo">Import into this profile</button></div>
    <h2 style="margin-top:20px">Danger zone</h2>
    <div class="row"><button class="ghost" id="reset">Reset this profile's progress</button>${profiles.length > 1 ? '<button class="ghost" id="delp">Delete this profile</button>' : ''}</div>
    <div id="confirm"></div>
  </div><div class="foot"><button class="pri" id="done">Done</button></div>`, root => {
    const q = s => $(s, root);
    q('#done').onclick = closeDlg;
    root.querySelectorAll('[data-sw]').forEach(b => b.onclick = () => { save(); loadProfile(b.dataset.sw); SES = null; KS.run = null; resetChat(); closeDlg(); route(); toast('Switched to ' + S.name); });
    root.querySelectorAll('[data-rn]').forEach(b => b.onclick = () => {
      const p = profiles.find(x => x.id === b.dataset.rn), row = b.parentElement;
      row.innerHTML = `<input value="${esc(p.name)}" maxlength="30" aria-label="Name"><button class="sm sec">Save</button><span></span>`;
      const inp = row.querySelector('input'); inp.focus();
      row.querySelector('button').onclick = () => {
        const n = inp.value.trim(); if (!n) return; p.name = n; LS.set('jd.profiles', profiles);
        if (p.id === pid) { S.name = n; save(); hdr(); } else { const o = LS.get('jd.p.' + p.id); if (o) { o.name = n; o.t = Date.now(); LS.set('jd.p.' + p.id, o); pushProfile(p.id); } }
        profileDlg();
      };
    });
    q('#addp').onclick = () => { const n = q('#np').value.trim(); if (!n) return; const id = newProfile(n); pushProfile(id); profileDlg(); toast('Added ' + n); };
    const upd = () => {
      s.newPerDay = Math.max(0, Math.min(50, +q('#sNew').value || 0)); s.goal = +q('#sGoal').value; s.voice = q('#sVoice').value; s.rate = +q('#sRate').value;
      s.furi = q('#sFuri').checked; s.romaji = q('#sRom').checked; s.rfirst = q('#sRf').checked; s.auto = q('#sAuto').checked;
      q('#rateV').textContent = s.rate; applySettings(); save();
    };
    ['#sNew', '#sGoal', '#sVoice', '#sRate', '#sFuri', '#sRf', '#sRom', '#sAuto'].forEach(id => q(id).addEventListener('change', upd));
    q('#sRate').addEventListener('input', () => { q('#rateV').textContent = q('#sRate').value; });
    q('#bCopy').onclick = () => navigator.clipboard.writeText(JSON.stringify(S)).then(() => toast('Progress copied — paste it somewhere safe.'), () => toast('Copy was blocked by the browser.'));
    q('#bShow').onclick = () => q('#imp').classList.toggle('hidden');
    q('#impGo').onclick = () => {
      try { const o = JSON.parse(q('#impT').value); if (!o || typeof o !== 'object' || !o.srs) throw 0; const name = S.name; S = fix(o); S.name = name; save(); applySettings(); hdr(); closeDlg(); route(); toast('Progress imported.'); }
      catch { toast('That doesn\'t look like copied progress.'); }
    };
    const confirmBox = (msg, label, fn) => {
      q('#confirm').innerHTML = `<div class="card" style="margin-top:10px;background:var(--shu-soft)"><p>${msg}</p><div class="row"><button class="pri" id="cy">${label}</button><button class="ghost" id="cn">Cancel</button></div></div>`;
      q('#cy').onclick = fn; q('#cn').onclick = () => { q('#confirm').innerHTML = ''; };
    };
    q('#reset').onclick = () => confirmBox(`Erase all reviews, XP and streak for ${esc(S.name)}? This can't be undone unless you copied a backup.`, 'Erase progress', () => {
      const name = S.name, set = S.set; S = blank(name); S.set = set; save(); SES = null; hdr(); closeDlg(); route(); toast('Progress reset.');
    });
    const dp = q('#delp');
    if (dp) dp.onclick = () => confirmBox(`Delete the profile "${esc(S.name)}" and all its progress? This can't be undone.`, 'Delete profile', () => {
      const gone = pid; profiles = profiles.filter(p => p.id !== gone); LS.set('jd.profiles', profiles); LS.del('jd.p.' + gone);
      if (cloudOK) chain = chain.then(() => db.doc(col() + '/' + gone).delete()).catch(() => { });
      loadProfile(profiles[0].id); SES = null; resetChat(); closeDlg(); route(); toast('Profile deleted.');
    });
  });
}
$('#hProfile').onclick = () => { if (S) profileDlg(); };

// ---------- boot ----------
if (pid && profiles.find(p => p.id === pid)) loadProfile(pid);
else if (profiles.length) loadProfile(profiles[0].id);
if (S) route(); else { view('<div class="wrap band"><h1>Nihongo dojo</h1><p class="mut">Set up your profile to begin.</p></div>'); onboard(); }
setInterval(hdr, 60000);
}
