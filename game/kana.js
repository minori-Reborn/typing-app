/* ==========================================================
 * game/kana.js  ―  ひらがな → ローマじ の 入力チェック
 * ----------------------------------------------------------
 * 日本語モード（英語を 見て 日本語を うつ）で つかいます。
 *   const m = Kana.matcher('おねえさん・いもうと');
 *   m.check('onee')  → 'prefix'（とちゅうまで あっている）
 *   m.check('imouto')→ 'complete'（ぜんぶ あっている）
 *   m.check('ox')    → 'no'（まちがい）
 *   m.next('onee')   → 's'（つぎに うつ もじ。ヒント用）
 *
 * 「し」は shi / si、「ち」は chi / ti、「ん」は n / nn など、
 * いろいろな うちかたを どれでも せいかいに します。
 * 「・」で くぎった ことばは、どれを うっても せいかいです。
 * ========================================================== */
(function (global) {
  'use strict';

  const BASE = {
    あ: ['a'], い: ['i', 'yi'], う: ['u', 'wu'], え: ['e'], お: ['o'],
    か: ['ka', 'ca'], き: ['ki'], く: ['ku', 'cu'], け: ['ke'], こ: ['ko', 'co'],
    さ: ['sa'], し: ['shi', 'si', 'ci'], す: ['su'], せ: ['se', 'ce'], そ: ['so'],
    た: ['ta'], ち: ['chi', 'ti'], つ: ['tsu', 'tu'], て: ['te'], と: ['to'],
    な: ['na'], に: ['ni'], ぬ: ['nu'], ね: ['ne'], の: ['no'],
    は: ['ha'], ひ: ['hi'], ふ: ['fu', 'hu'], へ: ['he'], ほ: ['ho'],
    ま: ['ma'], み: ['mi'], む: ['mu'], め: ['me'], も: ['mo'],
    や: ['ya'], ゆ: ['yu'], よ: ['yo'],
    ら: ['ra'], り: ['ri'], る: ['ru'], れ: ['re'], ろ: ['ro'],
    わ: ['wa'], を: ['wo'], ん: ['nn', 'n'],
    が: ['ga'], ぎ: ['gi'], ぐ: ['gu'], げ: ['ge'], ご: ['go'],
    ざ: ['za'], じ: ['ji', 'zi'], ず: ['zu'], ぜ: ['ze'], ぞ: ['zo'],
    だ: ['da'], ぢ: ['di'], づ: ['du', 'zu'], で: ['de'], ど: ['do'],
    ば: ['ba'], び: ['bi'], ぶ: ['bu'], べ: ['be'], ぼ: ['bo'],
    ぱ: ['pa'], ぴ: ['pi'], ぷ: ['pu'], ぺ: ['pe'], ぽ: ['po'],
    ゔ: ['vu'],
    ぁ: ['xa', 'la'], ぃ: ['xi', 'li'], ぅ: ['xu', 'lu'], ぇ: ['xe', 'le'], ぉ: ['xo', 'lo'],
    ゃ: ['xya', 'lya'], ゅ: ['xyu', 'lyu'], ょ: ['xyo', 'lyo'], っ: ['xtu', 'ltu', 'xtsu'],
    ー: ['-'], '-': ['-']
  };

  // 2もじで 1つの おと（きゃ・しゅ など）
  const COMBO = {
    きゃ: ['kya'], きゅ: ['kyu'], きょ: ['kyo'], きぇ: ['kye'],
    しゃ: ['sha', 'sya'], しゅ: ['shu', 'syu'], しょ: ['sho', 'syo'], しぇ: ['she', 'sye'],
    ちゃ: ['cha', 'tya', 'cya'], ちゅ: ['chu', 'tyu', 'cyu'], ちょ: ['cho', 'tyo', 'cyo'], ちぇ: ['che', 'tye'],
    にゃ: ['nya'], にゅ: ['nyu'], にょ: ['nyo'],
    ひゃ: ['hya'], ひゅ: ['hyu'], ひょ: ['hyo'],
    みゃ: ['mya'], みゅ: ['myu'], みょ: ['myo'],
    りゃ: ['rya'], りゅ: ['ryu'], りょ: ['ryo'],
    ぎゃ: ['gya'], ぎゅ: ['gyu'], ぎょ: ['gyo'],
    じゃ: ['ja', 'jya', 'zya'], じゅ: ['ju', 'jyu', 'zyu'], じょ: ['jo', 'jyo', 'zyo'], じぇ: ['je', 'jye', 'zye'],
    びゃ: ['bya'], びゅ: ['byu'], びょ: ['byo'],
    ぴゃ: ['pya'], ぴゅ: ['pyu'], ぴょ: ['pyo'],
    ふぁ: ['fa'], ふぃ: ['fi'], ふぇ: ['fe'], ふぉ: ['fo'],
    てぃ: ['thi'], でぃ: ['dhi'], うぃ: ['wi'], うぇ: ['we'], ゔぁ: ['va'], ゔぃ: ['vi'], ゔぇ: ['ve'], ゔぉ: ['vo']
  };
  const SMALL = 'ぁぃぅぇぉゃゅょ';

  // カタカナ → ひらがな
  const toHira = (s) => s.replace(/[ァ-ヶ]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0x60));

  // ことばを おとの かたまりに わけて、それぞれの うちかたの リストを つくる
  function tokenize(word) {
    const s = toHira(word);
    const units = [];
    for (let i = 0; i < s.length; i++) {
      const c = s[i], n = s[i + 1];
      if (n && SMALL.includes(n) && COMBO[c + n]) {
        // 「きゃ」は kya でも ki+xya でも OK
        const alt = (BASE[c] || []).flatMap((a) => BASE[n].map((b) => a + b));
        units.push({ kana: c + n, opts: COMBO[c + n].concat(alt) });
        i++;
      } else if (BASE[c]) {
        units.push({ kana: c, opts: BASE[c].slice() });
      }
    }
    // 「っ」は つぎの おとの はじめの もじを 2回（kitte など）
    for (let i = 0; i < units.length; i++) {
      if (units[i].kana !== 'っ' || !units[i + 1]) continue;
      const nxt = units[i + 1];
      const doubled = [];
      nxt.opts.forEach((o) => {
        if (/^[bcdfghjkmpqrstvwxyz]/.test(o)) doubled.push(o[0] + o);
        if (o.startsWith('ch')) doubled.push('t' + o);
      });
      units[i + 1] = { kana: 'っ' + nxt.kana, opts: doubled.concat(units[i].opts.flatMap((x) => nxt.opts.map((o) => x + o))) };
      units.splice(i, 1);
    }
    // 「ん」は つぎが あ行・や行 なら nn。それいがいは n だけでも OK（konnichiha も OK）
    for (let i = 0; i < units.length; i++) {
      if (units[i].kana !== 'ん') continue;
      const nxt = units[i + 1];
      const needNN = nxt && nxt.opts.some((o) => /^[aiueoy]/.test(o));
      units[i] = { kana: 'ん', opts: needNN ? ['nn', "n'", 'xn'] : ['n', 'nn', "n'", 'xn'] };
    }
    return units;
  }

  function matcher(answer) {
    const words = String(answer).split('・').map((w) => w.trim()).filter(Boolean).map(tokenize);

    // input が この ことばの (どこかの うちかたの) はじめの ぶぶんか しらべる
    // 'complete' / 'prefix' / 'no'
    function walk(units, ui, input, pos) {
      if (pos === input.length) return ui === units.length ? 'complete' : 'prefix';
      if (ui === units.length) return 'no';
      let best = 'no';
      for (const o of units[ui].opts) {
        const rest = input.length - pos;
        if (rest >= o.length) {
          if (input.startsWith(o, pos)) {
            const r = walk(units, ui + 1, input, pos + o.length);
            if (r === 'complete') return r;
            if (r === 'prefix') best = 'prefix';
          }
        } else if (o.startsWith(input.slice(pos))) {
          best = 'prefix';
        }
      }
      return best;
    }

    // つぎに うつ もじ（さいしょに 見つかった うちかたで）
    function nextChar(units, ui, input, pos) {
      if (ui === units.length) return pos === input.length ? '' : null;
      for (const o of units[ui].opts) {
        const rest = input.length - pos;
        if (rest >= o.length) {
          if (input.startsWith(o, pos)) {
            const r = nextChar(units, ui + 1, input, pos + o.length);
            if (r !== null && r !== '') return r;
            if (r === '' && ui + 1 === units.length) return '';
          }
        } else if (o.startsWith(input.slice(pos))) {
          return o[rest];
        }
      }
      return null;
    }

    return {
      check(input) {
        let best = 'no';
        for (const u of words) {
          const r = walk(u, 0, input, 0);
          if (r === 'complete') return r;
          if (r === 'prefix') best = 'prefix';
        }
        return best;
      },
      next(input) {
        for (const u of words) {
          const r = nextChar(u, 0, input, 0);
          if (r) return r;
        }
        return '';
      },
      // ヒント用：さいしょの ことばの ローマじ（いちばん ふつうの うちかた）
      example() { return words[0] ? words[0].map((u) => u.opts[0]).join('') : ''; }
    };
  }

  global.Kana = { matcher, tokenize };
})(window);
