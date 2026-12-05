# 🌈 ひよりの English Typing Game

小学3年生から あそべる、<ruby>英検<rt>えいけん</rt></ruby>3級を めざす タイピングゲームです。
`index.html` を ブラウザで ひらくだけで うごきます（インストール いりません）。

## あそびかた

1. 「だれが あそぶ？」で 自分を えらび、絵の あいことば（3つ）を 入れる
2. 📝 **れんしゅう**：日本語を 見て えいごを うつ。10もん とくごとに 🎁 ふつうの たからばこ
3. 🏆 **テスト・🔑カギ** から ステージと テストを えらぶ
   - 🌈 にじいろテスト1〜5（20もん）… はじめての 100てんで レアアイテム
   - ✏️ 日本語テスト1〜3（33〜34もん）… はじめての 100てんで かみ・め・はだの 色
   - 🔑 カギの テスト（100もん・スペルは 出ない）… 90こ いじょうで ごうかく → スペシャルコーデ＋つぎの ステージ
4. 👗 きせかえ ／ 👀 みんなのコーデ

⚙️ を ながおし すると、おとなの メニュー（4けたの 番号）が ひらきます。
プレイヤーの けす・リセット、バックアップ（`typing-backup-日づけ.json`）と もどすが できます。

## ファイルの ならび

| ばしょ | 中み |
| --- | --- |
| `index.html` | がめんの かたちと 見た目 |
| `words/stages.js` | ステージの しくみ（テストの わけかた） |
| `words/stage1.js`, `words/stage2.js` | ステージごとの ことば（100語ずつ） |
| `items/data.js` | アイテム・キャラの 色・イベント |
| `items/avatar.js` | キャラの 絵（SVG） |
| `items/storage.js` | プレイヤーごとの きろく（localStorage） |
| `items/gacha.js` | たからばこ |
| `items/closet.js` | きせかえルーム |
| `game/play.js` | ゲームの ほんたい（れんしゅう・テスト・カギの テスト） |
| `game/stagesel.js` | ステージを えらぶ がめん |
| `game/kana.js` | 日本語モードの ローマじ チェック |
| `game/screens.js`, `game/ui.js`, `game/admin.js` | プレイヤー・あいことば・おとなの メニュー |
| `game/showcase.js` | みんなのコーデ |
| `docs/PLAN.md` | さぎょうの すすみぐあい メモ |

## ステージを ふやす（ことば 100語 ＋ アイテム 24こ ＋ 色 3つ）

### 1. ことば：`words/stage3.js` を つくる

```js
Stages.add({
  id: 3,
  level: '4級',
  genres: { どうぶつ: '🐶 どうぶつ', うごき: '🏃 うごき（どうし）', ようす: '🌟 ようす（けいようし）' },
  words: [
    // en: えいご / ja: いみ（ひらがな・カタカナ。「・」で くぎると どれでも せいかい）/ g: ジャンル / e: えもじ
    { en: 'horse', ja: 'うま', g: 'どうぶつ', e: '🐴' },
    // …ちょうど 100語
  ]
});
```

- かならず **100語**。ほかの ステージと **かぶらない** ように（かぶると コンソールに おしらせが 出ます）。
- テストの 中みは words の じゅんばんで きまるので、いちど 出した ステージの じゅんばんは かえないでください。
- `index.html` の `<script src="words/stage2.js"></script>` の 下に `<script src="words/stage3.js"></script>` を たします。
- カギは じどうで つきます（ステージ2の カギの テストに ごうかくすると あそべる）。

### 2. アイテム：`items/data.js` の `ITEMS` に 24こ

| kind | 数 | もらいかた |
| --- | --- | --- |
| `normal`（rarity 1・2） | 15こ | えいごの れんしゅう 10もんごとの ふつうの たからばこ |
| `rare`（rarity 3） | 5こ | にじいろテストで はじめての 100てん |
| `special`（rarity 4） | 4こ（outfit・head・hand・shoes） | カギの テストに ごうかく |

```js
{ id: 'kingyo-yukata', name: 'きんぎょの ゆかた', stage: 3, kind: 'normal', rarity: 2, slot: 'outfit', box: [...], front: { outfit: '<path …/>' } }
```

書きかたの くわしい ことは `items/data.js` の 先頭の コメントを 見てください。
たからばこ・きせかえルームには じどうで 出てきます。

### 3. キャラの 色：`items/data.js` の `COLOR_OPTIONS` に 3つ

```js
{ id: 'hair-mint', part: 'hair', stage: 3, name: 'ミント', c: { hair: '#…', hairDark: '#…', hairLight: '#…' } },
{ id: 'eye-gold',  part: 'eye',  stage: 3, name: 'きんいろ', c: { eye: '#…', eyeLight: '#…' } },
{ id: 'skin-…',    part: 'skin', stage: 3, name: '…', c: { skin: '#…', skinLine: '#…' } },
```

日本語テスト1 → かみ、テスト2 → め、テスト3 → はだ の 色が ふえます。

## きかんげんていの イベント

`items/data.js` の `EVENTS` に イベントを たして、アイテムに `event: 'イベントの id'` を つけます。

```js
const EVENTS = [
  { id: 'natsu2027', name: 'なつまつりイベント', start: '2027-07-20', end: '2027-08-31' }
];
// アイテム（stage は いりません）
{ id: 'kingyo-yukata', name: 'きんぎょの ゆかた', event: 'natsu2027', kind: 'normal', rarity: 2, slot: 'outfit', … }
```

- `kind: 'normal'` は ふつうの たからばこ、`kind: 'rare'` は にじいろの たからばこから、**きかんの あいだだけ** 出ます（どの ステージでも）。
- もらった アイテムは きかんが おわっても クローゼットに のこります。

## がめんの 文字の きまり

小学3年生までの 漢字と ひらがなで 書きます。4年生いじょうの 漢字には ふりがな（`<ruby>英検<rt>えいけん</rt></ruby>`）を つけます（くわしくは `CLAUDE.md`）。
