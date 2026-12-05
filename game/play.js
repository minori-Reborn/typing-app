/* ==========================================================
 * game/play.js  ―  タイピングの ゲーム ほんたい
 * ----------------------------------------------------------
 *   lang : 'en'（日本語を 見て えいごを うつ）/ 'ja'（えいごを 見て 日本語を うつ）
 *   kind : 'practice'（れんしゅう）/ 'test'（にじいろテスト・日本語テスト）/ 'key'（カギの テスト）
 *
 *   ◆ えいごの れんしゅう   : 10もん とくごとに ふつうの たからばこ
 *   ◆ にじいろテスト1〜5    : 20もん。はじめての 100てんで にじいろの たからばこ
 *   ◆ 日本語テスト1〜3      : 33・33・34もん。はじめての 100てんで かみ・め・はだの 色が ふえる
 *   ◆ カギの テスト         : 100もん。スペルは 出ない。1もん 3かいまで まちがえて OK
 *                            90こ いじょう せいこうで ごうかく → スペシャルコーデ ＋ つぎの ステージ
 *   テストの もんだいは いつも 同じ ことば。出る じゅんばんだけ まいかい シャッフル。
 * ========================================================== */
(function (global) {
  'use strict';

  const { Store, Wardrobe, Stages, ItemData, Gacha, Effects, UI, Kana } = global;
  const $ = (id) => document.getElementById(id);

  const PRACTICE_PER_CHEST = 10;   // れんしゅう 10もんで たからばこ
  const KEY_PASS = 90;             // カギの テストの ごうかくライン
  const KEY_MISS_OK = 3;           // カギの テストで 1もん まちがえて いい 回数
  const SHOW_MS = 2000;            // えいごの スペルを 見せる 時間

  const G = {
    stageId: 1,
    lang: 'en',
    kind: 'practice',
    testNo: 0,          // 1〜5 / 1〜3
    list: [],
    idx: 0,
    typed: '',
    miss: 0,            // つづけて まちがえた 回数（れんしゅう・テスト）
    missTotal: 0,       // この もんだいで まちがえた 回数（カギの テスト）
    clean: true,        // まちがい・ヒントなしで とけているか
    failed: false,      // カギの テストで 4かい まちがえた
    results: [],        // 'perfect' / 'ok' / 'fail'
    finished: false,
    waiting: false,
    score: 0,
    matcher: null
  };
  let hideTimer = null;
  let hintTimer = null;
  let voice = null;

  /* ---------- こまかい 道ぐ ---------- */
  function shuffle(list) {
    const a = [...list];
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  function stage() { return Stages.get(G.stageId) || Stages.all()[0]; }
  function rec() { return Store.stage(G.stageId); }
  function current() { return G.list[G.idx]; }
  const inTest = () => G.kind !== 'practice';
  const EIKEN = '<ruby>英<rt>えい</rt></ruby><ruby>検<rt>けん</rt></ruby>';

  function modeName(kind = G.kind, lang = G.lang, no = G.testNo) {
    if (kind === 'key') return '🔑 カギの テスト';
    if (kind === 'test') return lang === 'en' ? `🌈 にじいろテスト${no}` : `✏️ 日本語テスト${no}`;
    return lang === 'en' ? '📝 えいごの れんしゅう' : '📝 日本語の れんしゅう';
  }

  /* ---------- こえ ---------- */
  function loadVoices() {
    if (!('speechSynthesis' in global)) return;
    const voices = global.speechSynthesis.getVoices();
    voice = voices.find((v) => v.name.includes('Samantha')) ||
      voices.find((v) => v.name.includes('Karen') || v.name.includes('Victoria') || (v.lang.startsWith('en') && v.name.includes('Natural')));
  }
  if ('speechSynthesis' in global) global.speechSynthesis.onvoiceschanged = loadVoices;
  document.addEventListener('click', () => { if (!voice) loadVoices(); }, { once: true });

  function speak(text) {
    if (!('speechSynthesis' in global)) return;
    global.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = 'en-US';
    u.rate = 0.85;
    u.pitch = 1.1;
    if (voice) u.voice = voice;
    global.speechSynthesis.speak(u);
  }

  /* ---------- こたえの チェック ---------- */
  // 'complete' / 'prefix' / 'no'
  function check(input) {
    if (G.lang === 'ja') return G.matcher.check(input);
    const a = current().answer;
    if (input === a) return 'complete';
    return a.startsWith(input) ? 'prefix' : 'no';
  }
  function nextChar(input) {
    if (G.lang === 'ja') return G.matcher.next(input);
    return current().answer[input.length] || '';
  }
  // テスト用（いまの もんだいの こたえの うちかた）
  function answerText() {
    const q = current();
    if (!q) return '';
    return G.lang === 'ja' ? Kana.matcher(q.ja).example() : q.answer;
  }

  /* ---------- はじめる ---------- */
  function start({ stageId = G.stageId, lang = G.lang, kind = 'practice', testNo = 0 } = {}) {
    if (!Store.isUnlocked(stageId)) stageId = 1;
    G.stageId = Number(stageId);
    G.lang = lang;
    G.kind = kind;
    G.testNo = testNo;
    Store.update((p) => { p.stage = G.stageId; });
    buildGenres();
    restart();
  }

  function restart() {
    closeResult();
    G.idx = 0;
    G.results = [];
    G.finished = false;
    G.waiting = false;
    G.score = 0;
    const s = stage();
    let words;
    if (G.kind === 'key') words = s.words;
    else if (G.kind === 'test') words = (G.lang === 'en' ? Stages.enTests(s.id) : Stages.jaTests(s.id))[G.testNo - 1] || [];
    else {
      const g = $('category-filter').value;
      words = g === 'all' ? s.words : s.words.filter((w) => w.g === g);
      if (!words.length) words = s.words;
    }
    G.list = shuffle(words);
    updateModeUI();
    nextQuestion();
  }

  function buildGenres() {
    const s = stage();
    const sel = $('category-filter');
    const old = sel.value;
    const used = new Set(s.words.map((w) => w.g));
    sel.innerHTML = '<option value="all">★ ぜんぶ ★</option>' +
      Object.entries(s.genres).filter(([g]) => used.has(g)).map(([g, label]) => `<option value="${g}">${label}</option>`).join('');
    sel.value = [...sel.options].some((o) => o.value === old) ? old : 'all';
  }

  /* ---------- がめんの 見た目 ---------- */
  function updateModeUI() {
    const s = stage();
    $('stage-name').innerHTML = `${s.title}（${EIKEN}${s.level}）`;
    $('btn-practice').classList.toggle('active', !inTest());
    $('btn-test').classList.toggle('active', inTest());
    $('btn-test').innerHTML = inTest() ? modeName() : '🏆 テスト・🔑カギ';
    $('btn-en').classList.toggle('active', G.lang === 'en');
    $('btn-ja').classList.toggle('active', G.lang === 'ja');
    $('lang-select').style.display = G.kind === 'key' ? 'none' : '';
    $('genre-row').style.display = inTest() ? 'none' : '';
    const hintBtn = $('hint-btn');
    hintBtn.disabled = G.kind === 'key';
    hintBtn.style.display = G.kind === 'key' ? 'none' : '';
    $('quit-btn').style.display = inTest() ? '' : 'none';
    $('reset-btn').style.display = inTest() ? 'none' : '';
    updateStatus();
  }

  function testScore() {
    const total = G.list.length || 1;
    const perfect = G.results.filter((r) => r === 'perfect').length;
    const ok = G.results.filter((r) => r === 'ok').length;
    return Math.round((perfect + ok * 0.5) * 100 / total);
  }

  function updateStatus() {
    const progress = $('progress');
    const dots = $('progress-dots');
    const info = $('next-gacha');
    $('shard-count').innerText = Wardrobe.getShards();
    dots.classList.toggle('many', G.list.length > 20);

    if (G.kind === 'key') {
      const ok = G.results.filter((r) => r !== 'fail').length;
      const no = Math.min(G.results.length + 1, G.list.length);
      $('score-label').innerHTML = `⭕ せいこう: <span id="score">${ok}</span> こ`;
      progress.innerText = G.finished ? 'テスト おわり！' : `🔑 カギの テスト　${no} / ${G.list.length}`;
      dots.innerHTML = '';
      info.innerText = G.finished ? '' : `まちがえて いいのは あと ${Math.max(0, KEY_MISS_OK - G.missTotal)}かい（${KEY_PASS}こ せいこうで ごうかく）`;
      return;
    }
    if (G.kind === 'test') {
      $('score-label').innerHTML = `⭐ すこあ: <span id="score">${testScore()}</span> てん`;
      const no = Math.min(G.results.length + 1, G.list.length);
      progress.innerText = G.finished ? 'テスト おわり！' : `${modeName()}　もんだい ${no} / ${G.list.length}`;
      dots.innerHTML = G.list.map((_, i) => `<span class="${G.results[i] || (i === G.results.length && !G.finished ? 'now' : '')}"></span>`).join('');
      info.innerText = G.lang === 'en'
        ? 'まちがい・ヒントなしで 100てんを とると にじいろの たからばこ🌈'
        : 'まちがい・ヒントなしで 100てんを とると キャラの 色が ふえるよ🎨';
      return;
    }
    $('score-label').innerHTML = `⭐ すこあ: <span id="score">${G.score}</span> てん`;
    progress.innerText = '';
    dots.innerHTML = '';
    if (G.lang === 'en') {
      info.innerText = `🎁 つぎの たからばこまで あと ${PRACTICE_PER_CHEST - (rec().practice % PRACTICE_PER_CHEST)} もん`;
    } else {
      info.innerText = '日本語の れんしゅうは たからばこなし。テストで 色が ふえるよ🎨';
    }
  }

  function updateInput() {
    $('input-text').innerText = G.typed || '＿';
  }

  function shakeInput() {
    const el = $('input-text');
    el.classList.add('shake');
    setTimeout(() => el.classList.remove('shake'), 300);
  }

  /* ---------- もんだい ---------- */
  function nextQuestion() {
    G.typed = '';
    G.miss = 0;
    G.missTotal = 0;
    G.clean = true;
    G.failed = false;
    G.waiting = false;
    clearTimeout(hideTimer);
    $('hint-text').innerText = '';
    updateInput();
    updateStatus();

    const q = current();
    if (!q) return;
    const jaEl = $('ja-text');
    const target = $('target-text');
    target.classList.remove('hidden');

    if (G.lang === 'ja') {
      G.matcher = Kana.matcher(q.ja);
      jaEl.innerText = q.e || '';
      target.innerText = q.en;
      speak(q.en);
      return;
    }
    jaEl.innerHTML = `${q.e ? q.e + ' ' : ''}${q.ja} <small class="genre">[${UI.esc(Stages.genreLabel(stage(), q.g))}]</small>`;
    target.innerText = q.en;
    speak(q.en);
    if (G.kind === 'key') {
      // カギの テストは スペルを 見せない
      target.classList.add('hidden');
    } else {
      hideTimer = setTimeout(() => target.classList.add('hidden'), SHOW_MS);
    }
  }

  function showHint() {
    if (G.kind === 'key' || G.waiting || G.finished || !current()) return;
    const c = nextChar(G.typed);
    if (!c) return;
    G.clean = false;
    $('hint-text').innerText = `つぎは → 「 ${c.toUpperCase()} 」 だよ！`;
    clearTimeout(hintTimer);
    hintTimer = setTimeout(() => { $('hint-text').innerText = ''; }, 2000);
  }

  // 3かい まちがえたら ちらっと こたえを 見せる
  function rescueShow() {
    const target = $('target-text');
    const hint = $('hint-text');
    hint.innerText = 'ちらっと ちぇっく！';
    if (G.lang === 'ja') {
      hint.innerText = `「${current().ja}」 → ${Kana.matcher(current().ja).example()}`;
    } else {
      target.classList.remove('hidden');
    }
    setTimeout(() => {
      if (G.lang === 'en' && !G.waiting) target.classList.add('hidden');
      hint.innerText = '';
    }, 1500);
  }

  // カギの テストで 4かい まちがえた とき：スペルを 見せて、うってから つぎへ
  function showKeyAnswer() {
    G.failed = true;
    $('target-text').classList.remove('hidden');
    $('hint-text').innerText = 'ざんねん… こたえは これだよ。うってみよう！';
    speak(current().en);
  }

  /* ---------- 1もじ 入力 ---------- */
  function isModalOpen() { return !!document.querySelector('.hy-overlay.open'); }

  function handleKey(key) {
    if (isModalOpen() || G.waiting || G.finished || !current()) return;
    if (key === 'Backspace') {
      G.typed = G.typed.slice(0, -1);
      updateInput();
      return;
    }
    if (key.length !== 1 || !/[a-z\-]/i.test(key)) return;

    const test = G.typed + key.toLowerCase();
    const r = check(test);
    if (r === 'no') {
      shakeInput();
      G.miss++;
      G.clean = false;
      if (G.kind === 'key') {
        if (!G.failed) {
          G.missTotal++;
          if (G.missTotal > KEY_MISS_OK) showKeyAnswer();
          updateStatus();
        }
      } else if (G.miss >= 3) {
        rescueShow();
        G.miss = 0;
      }
      return;
    }
    G.typed = test;
    G.miss = 0;
    if (!G.failed) $('hint-text').innerText = '';
    updateInput();
    if (r === 'complete') solved();
  }

  function solved() {
    G.waiting = true;
    clearTimeout(hideTimer);
    $('target-text').classList.remove('hidden');
    Effects.small();
    speak(G.failed ? current().en : 'Great!');

    if (inTest()) {
      G.results.push(G.failed ? 'fail' : (G.kind === 'key' ? (G.missTotal ? 'ok' : 'perfect') : (G.clean ? 'perfect' : 'ok')));
      if (G.results.length >= G.list.length) {
        G.finished = true;
        updateStatus();
        setTimeout(finishTest, 800);
      } else {
        G.idx++;
        updateStatus();
        setTimeout(nextQuestion, G.failed ? 1400 : 700);
      }
      return;
    }

    // れんしゅう
    G.score += 10;
    G.idx = (G.idx + 1) % G.list.length;
    if (G.idx === 0) G.list = shuffle(G.list);
    if (G.lang === 'en') {
      let count = 0;
      Store.update((p) => { count = ++Store.stage(G.stageId, p).practice; });
      updateStatus();
      if (count % PRACTICE_PER_CHEST === 0) {
        setTimeout(() => Gacha.open('normal', { stage: G.stageId, onClose: () => afterModals(nextQuestion) }), 800);
        return;
      }
    }
    updateStatus();
    setTimeout(nextQuestion, 700);
  }

  // ポップアップが ぜんぶ とじたら fn を よぶ
  function afterModals(fn) {
    const check = () => (isModalOpen() ? setTimeout(check, 300) : fn());
    setTimeout(check, 300);
  }

  /* ---------- テストの おわり ---------- */
  function showResult({ title, score, msg, buttons }) {
    $('result-title').innerHTML = title;
    $('result-score').innerHTML = score;
    $('result-msg').innerHTML = msg;
    const box = $('result-actions');
    box.innerHTML = '';
    buttons.forEach((b) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `hy-btn ${b.cls || ''}`;
      btn.innerHTML = b.label;
      btn.addEventListener('click', b.onClick);
      box.appendChild(btn);
    });
    $('result-overlay').classList.add('open');
  }

  function closeResult() { $('result-overlay').classList.remove('open'); }

  const againButtons = () => [
    { label: '🔁 もういちど', onClick: () => restart() },
    { label: '📚 ステージ・テストを えらぶ', onClick: () => { closeResult(); global.StageSelect.open(); } },
    { label: '📝 れんしゅうに もどる', onClick: () => start({ kind: 'practice' }) }
  ];

  function finishTest() {
    if (G.kind === 'key') return finishKey();
    const score = testScore();
    const perfect = score === 100;
    const i = G.testNo - 1;
    let first = false;
    Store.update((p) => {
      const r = Store.stage(G.stageId, p);
      const arr = G.lang === 'en' ? r.en : r.ja;
      if (perfect && !arr[i]) { arr[i] = true; first = true; }
    });

    let msg;
    if (perfect) msg = 'ぜんもん パーフェクト！ すごすぎる〜！✨';
    else if (score >= 80) msg = 'すごい！ あと すこしで まんてん！<br>まちがい・ヒントなしで 100てんを めざそう！';
    else if (score >= 60) msg = 'よく がんばったね！ 💪<br>もういちど ちょうせんしてみよう！';
    else msg = 'さいごまで できて えらい！ 🌱<br>「れんしゅう」で とっくんしてみよう！';

    const buttons = againButtons();
    if (perfect && first && G.lang === 'en') {
      msg += '<br>⭐ を ゲット！ にじいろの たからばこを あけよう！';
      buttons.unshift({
        label: '🌈 にじいろの たからばこを あける！', cls: 'primary',
        onClick: () => {
          closeResult();
          Gacha.open('rainbow', { stage: G.stageId, onClose: () => afterModals(() => showResult(resultAgain(score, '⭐ ゲット ずみ！ またの ちょうせん まってるよ'))) });
        }
      });
    } else if (perfect && first && G.lang === 'ja') {
      const part = Object.keys(ItemData.COLOR_PARTS).find((k) => ItemData.COLOR_PARTS[k].test === G.testNo);
      const color = part && ItemData.colorFor(G.stageId, part);
      if (color) {
        Wardrobe.unlockColor(color.id);
        msg += `<br>⭐ を ゲット！<br>🎨 ${ItemData.COLOR_PARTS[part].name}「<b>${color.name}</b>」が つかえるように なったよ！`;
        buttons.unshift({ label: '👗 きせかえで かえてみる', cls: 'primary', onClick: () => { closeResult(); global.Closet.open(); } });
      } else {
        msg += '<br>⭐ を ゲット！';
      }
    } else if (perfect) {
      msg += '<br>（⭐ は もう もっているよ）';
    }
    showResult({
      title: perfect ? '👑 100てん まんてん！ 👑' : `🏆 ${modeName()} おわり！ 🏆`,
      score: `${score}<small> てん</small>`,
      msg,
      buttons
    });
    speak(perfect ? 'Perfect! Amazing!' : 'Good job!');
    Effects.celebrate({ rainbow: perfect });
  }

  function resultAgain(score, msg) {
    return { title: '👑 100てん まんてん！ 👑', score: `${score}<small> てん</small>`, msg, buttons: againButtons() };
  }

  function finishKey() {
    const ok = G.results.filter((r) => r !== 'fail').length;
    const total = G.list.length;
    const pass = ok >= KEY_PASS;
    let first = false;
    const next = Stages.next(G.stageId);
    Store.update((p) => {
      const r = Store.stage(G.stageId, p);
      r.keyBest = Math.max(r.keyBest || 0, ok);
      if (pass && !r.key) {
        r.key = true;
        first = true;
        if (next) Store.stage(next.id, p).unlocked = true;
      }
    });

    const score = `${ok}<small> / ${total}${pass ? ' せいこう！' : ''}</small>`;
    if (!pass) {
      showResult({
        title: '🔑 カギの テスト おわり！',
        score,
        msg: `<b>あと ${KEY_PASS - ok}こ！</b><br>${KEY_PASS}こ せいこうで ごうかくだよ。なんかいでも ちょうせんできるよ💪`,
        buttons: againButtons()
      });
      speak('Good job!');
      Effects.celebrate({});
      return;
    }
    let msg = '🎉 ごうかく おめでとう！';
    const buttons = againButtons();
    if (first) {
      msg += next
        ? `<br>🔓 ${next.title}で あそべるように なったよ！`
        : '<br>つぎの ステージは じゅんびちゅう。たのしみに まっててね！';
      buttons.unshift({
        label: '👑 スペシャルコーデを もらう！', cls: 'primary',
        onClick: () => {
          closeResult();
          Gacha.open('special', {
            stage: G.stageId,
            onClose: () => afterModals(async () => {
              await global.Admin.askBackupAfterKey();
              showResult({ title: '🔑 ごうかく！ 🔑', score, msg: next ? `${next.title}へ すすもう！` : 'よく がんばったね！', buttons: nextButtons(next) });
            })
          });
        }
      });
    }
    showResult({ title: '🔑 ごうかく！ 🔑', score, msg, buttons });
    speak('Perfect! Amazing!');
    Effects.celebrate({ rainbow: true });
  }

  function nextButtons(next) {
    const b = againButtons();
    if (next) b.unshift({ label: `🚀 ${next.title}で あそぶ`, cls: 'primary', onClick: () => start({ stageId: next.id, kind: 'practice', lang: 'en' }) });
    return b;
  }

  /* ---------- ボタン ---------- */
  async function confirmQuit() {
    if (!inTest() || G.finished || G.results.length === 0) return true;
    return UI.confirm(`${modeName()}を とちゅうで やめる？`, { okLabel: 'やめる', cancelLabel: 'つづける' });
  }

  async function goPractice() {
    if (!inTest()) return;
    if (await confirmQuit()) start({ kind: 'practice' });
  }

  async function setLang(lang) {
    if (lang === G.lang && !inTest()) return;
    if (await confirmQuit()) start({ kind: 'practice', lang });
  }

  async function quit() {
    if (await confirmQuit()) start({ kind: 'practice' });
  }

  function exchange() { Gacha.exchange(G.stageId); }

  /* ---------- キーボード ---------- */
  global.addEventListener('keydown', (e) => {
    // 名前の 入力らんで 文字を うっている ときは ゲームに わたさない
    if (e.target && /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return;
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    handleKey(e.key);
  });

  /* ===== がめんの キーボード（タブレット・スマホ よう） ===== */
  const KB_ROWS = ['qwertyuiop', 'asdfghjkl', 'zxcvbnm-'];
  const KB_SAVE_KEY = 'hiyori-typing-keyboard';
  // ゆびで さわる たんまつ（タブレット・スマホ）だけ true。マウスの パソコンは false
  const touchQuery = global.matchMedia('(pointer: coarse)');

  function buildKeyboard() {
    const kb = $('vkb');
    kb.innerHTML = KB_ROWS.map((row, i) => {
      let keys = [...row].map((ch) => `<button type="button" tabindex="-1" class="vkb-key" data-key="${ch}">${ch}</button>`).join('');
      if (i === KB_ROWS.length - 1) {
        keys += '<button type="button" tabindex="-1" class="vkb-key wide" data-key="Backspace" aria-label="1もじ けす">⌫ けす</button>';
      }
      return `<div class="vkb-row">${keys}</div>`;
    }).join('');

    // pointerdown で すぐ 入力（ダブルタップの ズームや フォーカスを ふせぐ）
    kb.addEventListener('pointerdown', (e) => {
      const btn = e.target.closest('.vkb-key');
      if (!btn) return;
      e.preventDefault();
      btn.classList.add('pressed');
      setTimeout(() => btn.classList.remove('pressed'), 120);
      if (!voice) loadVoices();
      handleKey(btn.dataset.key);
    });
  }

  function setKeyboardOpen(open) {
    document.body.classList.toggle('kb-open', open);
    $('kb-toggle').innerText = open ? '⌨️ キーボードを しまう' : '⌨️ キーボードを 出す';
    try { localStorage.setItem(KB_SAVE_KEY, open ? 'open' : 'closed'); } catch (e) { /* むし */ }
    updateKeyboardSpace();
    if (open) scrollGameIntoView();
  }

  // もんだいと 入力らんが キーボードの 上に 見えるように スクロール
  function scrollGameIntoView() {
    requestAnimationFrame(() => {
      const kb = $('vkb');
      const bottom = $('input-text').getBoundingClientRect().bottom;
      const visibleBottom = global.innerHeight - kb.offsetHeight - 10;
      if (bottom > visibleBottom) global.scrollBy({ top: bottom - visibleBottom, behavior: 'smooth' });
    });
  }

  function toggleKeyboard() { setKeyboardOpen(!document.body.classList.contains('kb-open')); }

  // キーボードの たかさぶん、下に すきまを あける
  function updateKeyboardSpace() {
    document.body.style.setProperty('--kb-h', ($('vkb').offsetHeight + 12) + 'px');
  }

  function applyTouchMode() {
    const isTouch = touchQuery.matches;
    document.body.classList.toggle('is-touch', isTouch);
    if (isTouch) {
      // さいしょは 出す。「しまう」を えらんだ ことが あれば しまったまま
      let saved = null;
      try { saved = localStorage.getItem(KB_SAVE_KEY); } catch (e) { /* むし */ }
      setKeyboardOpen(saved !== 'closed');
    } else {
      document.body.classList.remove('kb-open');
    }
  }

  global.addEventListener('resize', updateKeyboardSpace);
  if (touchQuery.addEventListener) touchQuery.addEventListener('change', applyTouchMode);

  /* ---------- プレイヤー ---------- */
  function updatePlayerBar() {
    const p = Store.current();
    $('player-name').innerText = p ? p.name : '';
  }

  function switchPlayer() {
    if (global.speechSynthesis) global.speechSynthesis.cancel();
    closeResult();
    G.finished = true; // うしろで うごかないように
    global.Screens.showPlayers();
  }

  function onLogin() {
    const p = Store.current();
    updatePlayerBar();
    const sid = p && Store.isUnlocked(p.stage) && Stages.get(p.stage) ? p.stage : 1;
    start({ stageId: sid, lang: 'en', kind: 'practice' });
  }

  Store.subscribe(() => { if (Store.current()) $('shard-count').innerText = Wardrobe.getShards(); });

  function init() {
    buildKeyboard();
    applyTouchMode();
    global.Closet.mountMini($('mini-avatar'));
    global.Admin.attachLongPress($('game-gear'));
    loadVoices();
  }

  global.Play = {
    init, start, restart, goPractice, setLang, quit, exchange, showHint, toggleKeyboard, switchPlayer, onLogin,
    handleKey,
    speakCurrent() { if (current()) speak(current().en); },
    state: () => G,
    answer: answerText,
    KEY_PASS
  };
  // テスト用（いまの もんだいの こたえ）
  Object.defineProperty(global, '__answer', { get: answerText, configurable: true });
})(window);
