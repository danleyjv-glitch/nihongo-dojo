// Verb conjugation in romaji, for the verb drill. Pure functions; tested in tests/verbs.test.js.
(function (root) {
  // Verbs ending in -iru/-eru that are u-verbs (godan), not ru-verbs.
  const GODAN_RU = new Set(['kaeru', 'shiru', 'hairu', 'hashiru', 'kiru_cut', 'iru_need', 'shaberu', 'heru', 'keru', 'suberu', 'teru', 'nigiru', 'kagiru', 'majiru']);
  const I = { u: 'i', ku: 'ki', gu: 'gi', su: 'shi', tsu: 'chi', nu: 'ni', bu: 'bi', mu: 'mi', ru: 'ri' };
  const A = { u: 'wa', ku: 'ka', gu: 'ga', su: 'sa', tsu: 'ta', nu: 'na', bu: 'ba', mu: 'ma', ru: 'ra' };
  const TE = { u: 'tte', tsu: 'tte', ru: 'tte', mu: 'nde', bu: 'nde', nu: 'nde', ku: 'ite', gu: 'ide', su: 'shite' };
  const ending = v => (v.match(/(tsu|ku|gu|su|nu|bu|mu|ru|u)$/) || [''])[0];

  // "kekkon suru" -> ["kekkon ", "suru"]
  function split(verb) { const m = verb.match(/^(.*\s)?(\S+)$/); return [m[1] || '', m[2]]; }
  function group(v) {
    if (v === 'suru' || v === 'kuru') return 'irregular';
    if (/(iru|eru)$/.test(v) && !GODAN_RU.has(v)) return 'ru';
    return 'u';
  }
  function stems(v) {
    if (v === 'suru') return { i: 'shi', a: 'shi', te: 'shite' };
    if (v === 'kuru') return { i: 'ki', a: 'ko', te: 'kite' };
    if (group(v) === 'ru') { const b = v.slice(0, -2); return { i: b, a: b, te: b + 'te' }; }
    const e = ending(v), b = v.slice(0, v.length - e.length);
    return { i: b + I[e], a: b + A[e], te: v === 'iku' ? 'itte' : b + TE[e] };
  }
  const FORMS = {
    masu: { label: 'Polite present', en: 'polite form', make: s => s.i + 'masu' },
    masen: { label: 'Polite negative', en: 'polite negative', make: s => s.i + 'masen' },
    mashita: { label: 'Polite past', en: 'polite past', make: s => s.i + 'mashita' },
    masendeshita: { label: 'Polite past negative', en: 'polite past negative', make: s => s.i + 'masen deshita' },
    te: { label: 'Te-form', en: 'te-form', make: s => s.te },
    nai: { label: 'Plain negative', en: 'plain negative (nai-form)', make: (s, v) => v === 'aru' ? 'nai' : s.a + 'nai' },
    ta: { label: 'Plain past', en: 'plain past (ta-form)', make: s => s.te.replace(/e$/, 'a') },
    tai: { label: 'Want to', en: '"want to" form (tai)', make: s => s.i + 'tai' },
    mashou: { label: "Let's", en: '"let\'s" form (mashou)', make: s => s.i + 'mashou' },
  };
  function conjugate(verb, form) {
    const [pre, v] = split(verb);
    return pre + FORMS[form].make(stems(v), v);
  }
  const api = { FORMS, group, conjugate };
  if (typeof module !== 'undefined') module.exports = api; else root.VERBS = api;
})(typeof window !== 'undefined' ? window : globalThis);
