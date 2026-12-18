const test = require('node:test'), assert = require('node:assert/strict'), A = require('../js/adapt.js');
const DAY = 864e5;
// Repeatable random numbers, so a simulated learner behaves the same on every run.
const rng = seed => () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 2 ** 32; };

test('a learner who is weak at listening gets more listening, and nothing disappears', () => {
  const r = rng(7), sk = {}, truth = { read: .95, listen: .45, type: .85 }, seen = { read: 0, listen: 0, type: 0 };
  for (let i = 0; i < 600; i++) { const k = A.pickWeighted(A.skillWeights(sk, Object.keys(truth)), r()); if (i >= 100) seen[k]++; A.recordSkill(sk, k, r() < truth[k]); }
  assert.equal(A.weakest(sk, Object.keys(truth)), 'listen');
  assert.ok(seen.listen > 1.5 * seen.read && seen.listen > seen.type, JSON.stringify(seen));
  assert.ok(Math.min(...Object.values(seen)) > 40, JSON.stringify(seen));
});
test('no weakest skill is named without enough answers or a clear gap', () => {
  const sk = {}; assert.equal(A.weakest(sk), null);
  for (let i = 0; i < 3; i++) A.recordSkill(sk, 'listen', false); assert.equal(A.weakest(sk), null);
  const even = { read: { p: .8, n: 50 }, listen: { p: .78, n: 50 } }; assert.equal(A.weakest(even), null);
});
test('weights add up to 1, with or without history', () => {
  for (const sk of [{}, { read: { p: 1, n: 9 }, type: { p: 0, n: 9 } }]) {
    const w = A.skillWeights(sk, ['read', 'listen', 'type']); assert.ok(Math.abs(w.read + w.listen + w.type - 1) < 1e-9);
  }
});
test('new words drop when struggling or behind, and rise when it is going well', () => {
  assert.equal(A.newTarget(10, [], 0).n, 10);
  assert.equal(A.newTarget(10, [{ a: 10, o: 2 }], 0).n, 10, 'too few answers to judge');
  assert.deepEqual(A.newTarget(10, [{ a: 40, o: 20 }], 0), { n: 3, why: 'hard' });
  assert.deepEqual(A.newTarget(10, [{ a: 40, o: 38 }], 5), { n: 15, why: 'easy' });
  assert.deepEqual(A.newTarget(10, [{ a: 40, o: 38 }], 80), { n: 0, why: 'backlog' });
  assert.equal(A.newTarget(0, [{ a: 40, o: 40 }], 0).n, 0, 'zero stays zero');
});
test('a missed question returns next day, then at growing gaps, then retires', () => {
  let now = 0, rec = null; const due = n => now + n * DAY, gaps = [];
  rec = A.questionResult(rec, false, now, due);
  while (rec) { gaps.push((rec.d - now) / DAY); assert.deepEqual(A.questionResult(rec, true, now, due), rec, 'early practice changes nothing'); now = rec.d; rec = A.questionResult(rec, true, now, due); }
  assert.deepEqual(gaps, [1, 3, 7, 16]);
  rec = A.questionResult({ s: 2, d: now, m: 1 }, false, now, due); assert.deepEqual(rec, { s: 0, d: now + DAY, m: 2 });
  assert.equal(A.questionResult(null, true, now, due), null);
});
test('course words are found in sentences, including polite verbs', () => {
  const it = (r, c = 'things') => ({ id: r, r, c });
  const items = [it('mizu'), it('nomu', 'verbs'), it('miru', 'verbs'), it('kuru', 'verbs'), it('suru', 'verbs'), it('ki'), it('hanasu', 'verbs')];
  assert.deepEqual(A.wordsIn('mizu o nomimasu.', items), ['mizu', 'nomu']);
  assert.deepEqual(A.wordsIn('eiga o mimashita.', items), ['miru']);
  assert.deepEqual(A.wordsIn('kanada kara kimashita.', items), ['kuru']);
});
test('listening level settles near the learner and prefers sentences there', () => {
  const r = rng(3);
  for (const [skill, lo, hi] of [[1, .2, 2.2], [4, 3, 5.6]]) {
    let a = 1.5, sum = 0; for (let i = 0; i < 400; i++) { a = A.nextAbility(a, r() < 1 / (1 + Math.exp(2 * (a - skill)))); if (i >= 100) sum += a / 300; }
    assert.ok(sum > lo && sum < hi, `skill ${skill} settled at ${sum}`);
  }
  assert.ok(A.fit(1, 1) > 5 * A.fit(4, 1)); assert.ok(A.difficulty('a b c', 5, 1) < A.difficulty('a b c', 5, 0));
});
test("today's practice fits about ten minutes and copes with any amount of work", () => {
  const n = k => Array.from({ length: k }, (_, i) => i), base = { due: [], fresh: [], questions: [], canListen: true, known: 50, weak: null };
  assert.equal(A.plan({ ...base, canListen: false }).total, 0);
  const busy = A.plan({ ...base, due: n(300), fresh: n(15), questions: n(20) });
  assert.equal(busy.fresh.length, 0); assert.equal(busy.q.length, 5); assert.ok(busy.words.length * 12 + 5 * 25 + 3 * 25 <= 600);
  assert.equal(A.plan({ ...base, known: 0, fresh: n(10) }).s, 0, 'no sentences before any words');
  assert.equal(A.plan({ ...base, weak: 'listen' }).s, 6);
  const mix = A.interleave(n(6), ['a', 'b']); assert.equal(mix.length, 8); assert.ok(mix.indexOf('b') - mix.indexOf('a') >= 3);
});
