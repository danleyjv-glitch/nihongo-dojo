// Kana data + romaji→kana conversion. Plain script: defines window.KANA.
(function () {
  // [hiragana, romaji, group]
  const H = [
    ['あ','a','basic'],['い','i','basic'],['う','u','basic'],['え','e','basic'],['お','o','basic'],
    ['か','ka','basic'],['き','ki','basic'],['く','ku','basic'],['け','ke','basic'],['こ','ko','basic'],
    ['さ','sa','basic'],['し','shi','basic'],['す','su','basic'],['せ','se','basic'],['そ','so','basic'],
    ['た','ta','basic'],['ち','chi','basic'],['つ','tsu','basic'],['て','te','basic'],['と','to','basic'],
    ['な','na','basic'],['に','ni','basic'],['ぬ','nu','basic'],['ね','ne','basic'],['の','no','basic'],
    ['は','ha','basic'],['ひ','hi','basic'],['ふ','fu','basic'],['へ','he','basic'],['ほ','ho','basic'],
    ['ま','ma','basic'],['み','mi','basic'],['む','mu','basic'],['め','me','basic'],['も','mo','basic'],
    ['や','ya','basic'],null,['ゆ','yu','basic'],null,['よ','yo','basic'],
    ['ら','ra','basic'],['り','ri','basic'],['る','ru','basic'],['れ','re','basic'],['ろ','ro','basic'],
    ['わ','wa','basic'],null,null,null,['を','wo','basic'],
    ['ん','n','basic'],null,null,null,null,
    ['が','ga','dakuten'],['ぎ','gi','dakuten'],['ぐ','gu','dakuten'],['げ','ge','dakuten'],['ご','go','dakuten'],
    ['ざ','za','dakuten'],['じ','ji','dakuten'],['ず','zu','dakuten'],['ぜ','ze','dakuten'],['ぞ','zo','dakuten'],
    ['だ','da','dakuten'],['ぢ','ji','dakuten'],['づ','zu','dakuten'],['で','de','dakuten'],['ど','do','dakuten'],
    ['ば','ba','dakuten'],['び','bi','dakuten'],['ぶ','bu','dakuten'],['べ','be','dakuten'],['ぼ','bo','dakuten'],
    ['ぱ','pa','dakuten'],['ぴ','pi','dakuten'],['ぷ','pu','dakuten'],['ぺ','pe','dakuten'],['ぽ','po','dakuten'],
  ];
  const Y = [
    ['きゃ','kya'],['きゅ','kyu'],['きょ','kyo'],['しゃ','sha'],['しゅ','shu'],['しょ','sho'],
    ['ちゃ','cha'],['ちゅ','chu'],['ちょ','cho'],['にゃ','nya'],['にゅ','nyu'],['にょ','nyo'],
    ['ひゃ','hya'],['ひゅ','hyu'],['ひょ','hyo'],['みゃ','mya'],['みゅ','myu'],['みょ','myo'],
    ['りゃ','rya'],['りゅ','ryu'],['りょ','ryo'],['ぎゃ','gya'],['ぎゅ','gyu'],['ぎょ','gyo'],
    ['じゃ','ja'],['じゅ','ju'],['じょ','jo'],['びゃ','bya'],['びゅ','byu'],['びょ','byo'],
    ['ぴゃ','pya'],['ぴゅ','pyu'],['ぴょ','pyo'],
  ];

  const toKata = s => s.replace(/[ぁ-ゖ]/g, c => String.fromCharCode(c.charCodeAt(0) + 0x60));
  const toHira = s => s.replace(/[ァ-ヶ]/g, c => String.fromCharCode(c.charCodeAt(0) - 0x60));

  // romaji → hiragana table (longest match first)
  const T = {};
  H.forEach(e => { if (e && !T[e[1]]) T[e[1]] = e[0]; });
  Y.forEach(e => { T[e[1]] = e[0]; });
  Object.assign(T, {
    si:'し', ti:'ち', tu:'つ', hu:'ふ', zi:'じ', di:'ぢ', du:'づ', o:'お',
    jya:'じゃ', jyu:'じゅ', jyo:'じょ', zya:'じゃ', zyu:'じゅ', zyo:'じょ',
    sya:'しゃ', syu:'しゅ', syo:'しょ', tya:'ちゃ', tyu:'ちゅ', tyo:'ちょ', cya:'ちゃ', cyu:'ちゅ', cyo:'ちょ',
    she:'しぇ', che:'ちぇ', je:'じぇ', fa:'ふぁ', fi:'ふぃ', fe:'ふぇ', fo:'ふぉ', thi:'てぃ', dhi:'でぃ',
    wi:'うぃ', we:'うぇ', va:'ゔぁ', vi:'ゔぃ', vu:'ゔ', ve:'ゔぇ', vo:'ゔぉ', tsa:'つぁ',
    xa:'ぁ', xi:'ぃ', xu:'ぅ', xe:'ぇ', xo:'ぉ', la:'ぁ', li:'ぃ', lu:'ぅ', le:'ぇ', lo:'ぉ',
    xya:'ゃ', xyu:'ゅ', xyo:'ょ', lya:'ゃ', lyu:'ゅ', lyo:'ょ', xtu:'っ', ltu:'っ', xtsu:'っ', ltsu:'っ',
    '-':'ー', ',':'、', '.':'。', '?':'？', '!':'！', '~':'〜',
  });

  // proper prefixes of table keys ("k", "ky", "sh"…) — kept raw while typing
  const PFX = new Set();
  Object.keys(T).forEach(k => { for (let j = 1; j < k.length; j++) PFX.add(k.slice(0, j)); });

  // final=false leaves a trailing lone "n" as-is (for live typing)
  function romajiToKana(input, final = true) {
    const s = input.toLowerCase();
    let out = '', i = 0;
    while (i < s.length) {
      if (!final && PFX.has(s.slice(i))) { out += input.slice(i); break; } // still typing a syllable
      const c = s[i], n1 = s[i + 1];
      if (c === 'n') {
        if (n1 === undefined) { out += final ? 'ん' : 'n'; i++; continue; }
        if (n1 === 'n') {
          const n2 = s[i + 2];
          if (n2 === undefined && !final) { out += 'nn'; i += 2; continue; } // wait for the next key
          if (n2 !== undefined && 'aiueoy'.includes(n2)) { out += 'ん'; i += 1; continue; } // konnichiha → こんにちは
          out += 'ん'; i += 2; continue;
        }
        if (n1 === "'") { out += 'ん'; i += 2; continue; }
        if (!'aiueoy'.includes(n1)) { out += 'ん'; i++; continue; }
      }
      if (/[bcdfghjklmpqrstvwxyz]/.test(c) && (c === n1 || (c === 't' && n1 === 'c'))) { out += 'っ'; i++; continue; }
      let hit = false;
      for (let len = 4; len > 0; len--) {
        const k = s.substr(i, len);
        if (T[k]) { out += T[k]; i += len; hit = true; break; }
      }
      if (!hit) { out += input[i]; i++; }
    }
    return out;
  }

  // kana → romaji (for hints / vowel lookup)
  const R = {};
  H.forEach(e => { if (e && !R[e[0]]) R[e[0]] = e[1]; });
  Y.forEach(e => { R[e[0]] = e[1]; });
  Object.assign(R, { 'ぁ':'a','ぃ':'i','ぅ':'u','ぇ':'e','ぉ':'o','ゃ':'ya','ゅ':'yu','ょ':'yo','ゔ':'vu' });
  function kanaToRomaji(str) {
    const s = toHira(str);
    let out = '';
    for (let i = 0; i < s.length; i++) {
      const two = s.substr(i, 2);
      if (R[two] && two.length === 2) { out += R[two]; i++; continue; }
      const c = s[i];
      if (c === 'っ') { const nx = R[s.substr(i + 1, 2)] || R[s[i + 1]] || ''; out += nx ? nx[0] : ''; continue; }
      if (c === 'ー') { out += out.slice(-1); continue; }
      out += R[c] || c;
    }
    return out;
  }

  const VOW = { a:'あ', i:'い', u:'う', e:'え', o:'お' };
  // Normalize an answer for comparison: hiragana, no spaces/punctuation, ー → vowel
  function norm(str) {
    let s = toHira(String(str || '')).replace(/[\s、。！？!?,.・「」『』〜~]/g, '');
    let out = '';
    for (const c of s) {
      if (c === 'ー' && out) {
        const r = kanaToRomaji(out.slice(-1));
        out += VOW[r.slice(-1)] || '';
      } else out += c;
    }
    return out;
  }

  window.KANA = {
    hira: H, yoon: Y, toKata, toHira, romajiToKana, kanaToRomaji, norm,
    all() {
      const list = [];
      H.forEach(e => { if (e) list.push({ k: e[0], r: e[1], g: e[2] }); });
      Y.forEach(e => list.push({ k: e[0], r: e[1], g: 'combo' }));
      return list;
    },
  };
})();
