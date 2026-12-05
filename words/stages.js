/* ==========================================================
 * words/stages.js  ―  ステージの しくみ
 * ----------------------------------------------------------
 * 単語は ステージごとの ファイル（words/stage1.js など）に 書いて、
 * Stages.add({ ... }) で とうろくします。
 *
 * ◆ ステージの 書きかた
 *   Stages.add({
 *     id: 3,                       // ステージの 番号
 *     level: '4級',                // 英検の レベルの めやす
 *     genres: {                    // ジャンル（ステージごとに きめられる）
 *       どうぶつ: '🐶 どうぶつ',
 *       うごき: '🏃 うごき（どうし）'
 *     },
 *     words: [
 *       // en: 英語 / ja: いみ（ひらがな・カタカナ。「・」で くぎると どれを うっても せいかい）
 *       // g: ジャンル / e: えもじ（なくてもよい）
 *       { en: 'dog', ja: 'いぬ', g: 'どうぶつ', e: '🐶' },
 *       ...（100語）
 *     ]
 *   });
 *
 * ◆ テストの 中み（ずっと 同じ。出る じゅんばんだけ まいかい シャッフル）
 *   にじいろテスト1〜5 : 100語を 20語ずつ（words の じゅんばんで 1,2,3,4,5,1,2,… と くばる）
 *   日本語テスト1〜3   : 100語を 33・33・34語（同じように 1,2,3,1,2,3,… と くばる）
 *   ※ ジャンルが かたよらないように、じゅんばんに くばっています。
 *     なので、いちど 出した ステージの 単語の じゅんばんは かえないでください。
 * ========================================================== */
(function (global) {
  'use strict';

  const list = [];
  const WORDS_PER_STAGE = 100;
  const EN_TESTS = 5;
  const JA_TESTS = 3;

  function add(def) {
    const words = (def.words || []).map((w) => ({
      en: w.en,
      ja: w.ja,
      g: w.g,
      e: w.e || '',
      answer: w.en.toLowerCase()
    }));
    const stage = {
      id: def.id,
      title: def.title || `ステージ${def.id}`,
      level: def.level || '',
      genres: def.genres || {},
      words
    };
    // まちがいに 気づけるように、コンソールに おしらせ
    if (words.length !== WORDS_PER_STAGE) console.warn(`[${stage.title}] 単語が ${words.length}語 です（${WORDS_PER_STAGE}語に してください）`);
    const seen = new Set();
    words.forEach((w) => {
      if (seen.has(w.answer)) console.warn(`[${stage.title}] 「${w.en}」が 2回 入っています`);
      seen.add(w.answer);
      if (!stage.genres[w.g]) console.warn(`[${stage.title}] 「${w.en}」の ジャンル「${w.g}」が genres に ありません`);
    });
    list.push(stage);
    list.sort((a, b) => a.id - b.id);
  }

  // 0,1,2,… の じゅんばんに くばる（n こに わける）
  function deal(words, n) {
    const groups = Array.from({ length: n }, () => []);
    words.forEach((w, i) => groups[i % n].push(w));
    return groups;
  }

  const Stages = {
    add,
    EN_TESTS,
    JA_TESTS,
    all() { return list.slice(); },
    get(id) { return list.find((s) => s.id === Number(id)) || null; },
    next(id) { return list.find((s) => s.id > Number(id)) || null; },
    // にじいろテスト（英語）1〜5
    enTests(id) {
      const s = this.get(id);
      return s ? deal(s.words, EN_TESTS) : [];
    },
    // 日本語テスト1〜3（33・33・34語）
    jaTests(id) {
      const s = this.get(id);
      if (!s) return [];
      const g = deal(s.words, JA_TESTS); // 34・33・33
      return [g[1], g[2], g[0]];
    },
    genreLabel(stage, g) { return (stage.genres && stage.genres[g]) || g; }
  };

  global.Stages = Stages;
})(window);
