// Adaptive learning rules. Pure functions: no page access and no storage, so tests can run them in Node.
(function (root) {
  const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
  const SKILLS = ['read', 'listen', 'type', 'speak'];
  const MIN_N = 5; // answers needed before a skill is judged

  // ---- skills: a moving average of how often each kind of practice goes right ----
  function recordSkill(sk, name, ok) {
    const s = sk[name] || (sk[name] = { p: .75, n: 0 });
    s.n++; s.p += (ok ? 1 - s.p : -s.p) * Math.max(.08, 1 / (s.n + 3));
  }
  const judged = (sk, name) => !!sk[name] && sk[name].n >= MIN_N;
  function weakest(sk, names = SKILLS) {
    const known = names.filter(n => judged(sk, n)).sort((a, b) => sk[a].p - sk[b].p);
    if (known.length < 2) return null;
    return sk[known[known.length - 1]].p - sk[known[0]].p >= .08 ? known[0] : null; // only when it clearly stands out
  }
  const BASE = { read: .25, listen: .25, speak: .22, type: .28 };
  // Share of cards for each available skill; weaker ones get more, and none disappears.
  function skillWeights(sk, names) {
    const miss = n => judged(sk, n) ? 1 - sk[n].p + .05 : null;
    const ms = names.map(miss).filter(x => x !== null), avg = ms.reduce((a, b) => a + b, 0) / (ms.length || 1);
    const w = {}; let sum = 0;
    for (const n of names) { const m = miss(n); sum += w[n] = BASE[n] * (m === null ? 1 : clamp(m / avg, .5, 2.5)); }
    for (const n of names) w[n] /= sum;
    return w;
  }
  function pickWeighted(w, r = Math.random()) {
    const ks = Object.keys(w); let t = r * ks.reduce((a, k) => a + w[k], 0);
    for (const k of ks) { t -= w[k]; if (t <= 0) return k; }
    return ks[ks.length - 1];
  }

  // ---- new words per day ----
  // days: [{ a: answers, o: remembered }] for recent days, newest first.
  function newTarget(base, days, due) {
    let a = 0, o = 0;
    for (const d of days) { if (a >= 60) break; a += d.a || 0; o += d.o || 0; }
    const acc = a >= 20 ? o / a : null;
    if (!base) return { n: 0, why: '' };
    if (due > 60) return { n: 0, why: 'backlog' };
    if (due > 35) return { n: Math.ceil(base * .5), why: 'backlog' };
    if (acc !== null && acc < .6) return { n: Math.ceil(base * .3), why: 'hard' };
    if (acc !== null && acc < .75) return { n: Math.ceil(base * .6), why: 'hard' };
    if (acc !== null && acc > .9 && due <= 25) return { n: Math.min(50, Math.round(base * 1.5)), why: 'easy' };
    return { n: base, why: '' };
  }

  // ---- lesson questions that were missed ----
  const GAPS = [1, 3, 7, 16];
  // dueIn(days) gives a timestamp. Returns the new record, or null once the question is learned.
  function questionResult(rec, ok, now, dueIn) {
    if (!ok) return { s: 0, d: dueIn(GAPS[0]), m: (rec ? rec.m : 0) + 1 };
    if (!rec || rec.d > now) return rec || null; // practising early doesn't count as remembering
    const s = rec.s + 1;
    return s >= GAPS.length ? null : { ...rec, s, d: dueIn(GAPS[s]) };
  }

  // ---- listening level ----
  const stems = r => /suru$/.test(r) ? [r.slice(0, -4) + 'shi'] : r === 'kuru' ? ['ki']
    : /tsu$/.test(r) ? [r.slice(0, -3) + 'chi'] : /su$/.test(r) ? [r.slice(0, -2) + 'shi']
    : /ru$/.test(r) ? [r.slice(0, -2), r.slice(0, -2) + 'ri'] : [r.slice(0, -1) + 'i'];
  const tokens = r => r.toLowerCase().replace(/[^a-z' ]/g, ' ').split(/\s+/).filter(Boolean);
  // Which course words appear in a romaji sentence, including polite verb forms (nomu -> nomimasu).
  function wordsIn(sentence, items) {
    const ts = tokens(sentence), line = ' ' + ts.join(' ') + ' ';
    return items.filter(it => line.includes(' ' + it.r.toLowerCase() + ' ') || (it.c === 'verbs' && !it.r.includes(' ') && stems(it.r).some(s => ts.some(t => t.startsWith(s + 'mas'))))).map(it => it.id);
  }
  // 0 is easiest. level: JLPT number, known: share of its course words already learned (null if it has none).
  const difficulty = (text, level, known) => (5 - level) * 1.5 + Math.min(2, tokens(text).length / 6) + (known === null ? .75 : (1 - known) * 1.5);
  const nextAbility = (a, ok) => clamp(a + (ok ? .15 : -.3), 0, 6); // settles where about two in three are right
  const fit = (diff, ability) => Math.exp(-((diff - ability) ** 2) / .8) + .01;

  // ---- today's practice: about ten minutes ----
  const COST = { word: 12, fresh: 25, q: 25, s: 25 }, BUDGET = 600;
  function plan({ due, fresh, questions, canListen, known, weak }) {
    const q = questions.slice(0, 5), s = canListen && known >= 5 ? (weak === 'listen' ? 6 : 3) : 0;
    let left = BUDGET - q.length * COST.q - s * COST.s;
    const words = due.slice(0, Math.max(5, Math.floor(left / COST.word))); left -= words.length * COST.word;
    const nw = fresh.slice(0, Math.max(0, Math.floor(left / COST.fresh)));
    return { words, fresh: nw, q, s, total: words.length + nw.length + q.length + s };
  }
  // Spread the smaller lists evenly through the longest one.
  function interleave(...lists) {
    return lists.flatMap((l, k) => l.map((x, i) => [(i + .5) / l.length, k, x])).sort((a, b) => a[0] - b[0] || a[1] - b[1]).map(e => e[2]);
  }

  const api = { SKILLS, MIN_N, GAPS, recordSkill, judged, weakest, skillWeights, pickWeighted, newTarget, questionResult, wordsIn, difficulty, nextAbility, fit, plan, interleave };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.ADAPT = api;
})(typeof window !== 'undefined' ? window : globalThis);
