const test = require('node:test');
const assert = require('node:assert');
const { conjugate, group } = require('../js/verbs.js');

test('verb groups', () => {
  assert.equal(group('taberu'), 'ru');
  assert.equal(group('kaeru'), 'u');
  assert.equal(group('hashiru'), 'u');
  assert.equal(group('kiru'), 'ru'); // to wear
  assert.equal(group('nomu'), 'u');
  assert.equal(group('suru'), 'irregular');
});

test('polite forms', () => {
  assert.equal(conjugate('kaku', 'mashita'), 'kakimashita');
  assert.equal(conjugate('taberu', 'masen'), 'tabemasen');
  assert.equal(conjugate('hanasu', 'masu'), 'hanashimasu');
  assert.equal(conjugate('matsu', 'masendeshita'), 'machimasen deshita');
  assert.equal(conjugate('kaeru', 'masu'), 'kaerimasu');
  assert.equal(conjugate('kekkon suru', 'mashita'), 'kekkon shimashita');
  assert.equal(conjugate('kuru', 'mashou'), 'kimashou');
});

test('te and ta forms', () => {
  const te = { kau: 'katte', matsu: 'matte', toru: 'totte', nomu: 'nonde', asobu: 'asonde', shinu: 'shinde', kaku: 'kaite', oyogu: 'oyoide', hanasu: 'hanashite', iku: 'itte', taberu: 'tabete', suru: 'shite', kuru: 'kite', hairu: 'haitte' };
  for (const [v, f] of Object.entries(te)) assert.equal(conjugate(v, 'te'), f, v);
  assert.equal(conjugate('iku', 'ta'), 'itta');
  assert.equal(conjugate('yomu', 'ta'), 'yonda');
  assert.equal(conjugate('oyogu', 'ta'), 'oyoida');
});

test('plain negative', () => {
  const nai = { kau: 'kawanai', iu: 'iwanai', matsu: 'matanai', nomu: 'nomanai', taberu: 'tabenai', suru: 'shinai', kuru: 'konai', aru: 'nai', shiru: 'shiranai', hanasu: 'hanasanai' };
  for (const [v, f] of Object.entries(nai)) assert.equal(conjugate(v, 'nai'), f, v);
});
