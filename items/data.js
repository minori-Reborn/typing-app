/* ==========================================================
 * items/data.js  ―  アイテムのデータ（ぜんぶ SVG で描いています）
 * ----------------------------------------------------------
 * 【アイテムの足しかた】
 *   ITEMS の配列に { id, name, stage, kind, rarity, slot, box, front, back } を
 *   1つ足すだけで、たからばこ・きせかえルーム・みんなのコーデに自動で出てきます。
 *
 *   id      : ほかと かぶらない英語の名前（保存に使います）
 *   name    : 画面に出る なまえ
 *   stage   : どの ステージの アイテムか（1, 2, …）
 *   kind    : 'normal'（ふつうの たからばこ・15こ）/ 'rare'（にじいろ・5こ）/ 'special'（カギの テスト・4こ）
 *   rarity  : 1 / 2（ふつう）・3（レア）・4（スペシャル）
 *   event   : （なくてよい）きかんげんていの イベントの id。下の EVENTS を 見てください
 *   slot    : どこに着るか（SLOTS のキー）。同じ slot は1つだけ着られます
 *   box     : 一覧カードに表示するときの切り抜き [x, y, はば, たかさ]
 *   thumbView : 一覧カードで「まえ」「うしろ」どちらを見せるか（省略で まえ）
 *   front / back : { レイヤー名: 'SVG文字列' }
 *       レイヤー名は avatar.js の LAYER_ORDER を見てください。
 *       back を省略すると front と同じ絵を使います。
 *       SVG の中の {{uid}} は、描くたびに別のIDに置きかわります
 *       （グラデーションや模様の id がぶつからないようにするため）。
 *
 *   アバターの座標の目安（viewBox 0 0 200 270）
 *     あたま: 中心(100,86) / め: (82,98)(118,98) / くび: y=116〜132
 *     からだ: y=128〜166 / スカート: 〜y=206 / 手: (64,190)(136,190)
 *     あし: x=90, 110 / くつ: y=244〜256
 * ========================================================== */
(function (global) {
  'use strict';

  // アバターの基本カラー（avatar.js でも使います）
  const COLORS = {
    skin: '#ffe7d6',
    skinLine: '#e7b9a3',
    hair: '#9a6048',
    hairDark: '#7a4532',
    hairLight: '#c8906f',
    eye: '#5b3a6b',
    cheek: '#fda4af'
  };

  // ほしの 数（見た目）と なまえ
  const RARITY = {
    1: { stars: '★', name: 'ふつう' },
    2: { stars: '★★', name: 'ふつう' },
    3: { stars: '★★★', name: 'レア' },
    4: { stars: '👑', name: 'スペシャル' }
  };

  // アイテムの しゅるい（どこで もらえるか）
  //   normal  : ふつうの たからばこ（英語の れんしゅう10もん）… 1ステージ 15こ
  //   rare    : にじいろの たからばこ（にじいろテストで 100てん）… 1ステージ 5こ
  //   special : スペシャルコーデ（カギの テストに ごうかく）… 1ステージ 4こ（ふく・あたま・て・くつ）
  const KINDS = { normal: 'ふつう', rare: 'レア', special: 'スペシャル' };

  const SLOTS = {
    hair: 'かみかざり',
    head: 'あたま',
    face: 'かお',
    neck: 'くび',
    outfit: 'ふく',
    shoes: 'くつ',
    back: 'せなか',
    hand: 'て'
  };

  /* ---------- 絵を描くための小さな道具 ---------- */

  // 左右反転（右手のアイテムを、うしろ姿で左に持たせるときなど）
  const mirror = (svg) => `<g transform="translate(200 0) scale(-1 1)">${svg}</g>`;

  // ほし（5つのとがり）
  function star(cx, cy, r, fill, stroke, sw = 1.5) {
    const pts = [];
    for (let i = 0; i < 10; i++) {
      const rr = i % 2 === 0 ? r : r * 0.45;
      const a = -Math.PI / 2 + (i * Math.PI) / 5;
      pts.push((cx + rr * Math.cos(a)).toFixed(1) + ',' + (cy + rr * Math.sin(a)).toFixed(1));
    }
    return `<polygon points="${pts.join(' ')}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}" stroke-linejoin="round"/>`;
  }

  // ハート（s=1 で はば約20）
  function heart(cx, cy, s, fill, stroke, sw = 1.5) {
    return `<path transform="translate(${cx} ${cy}) scale(${s})" d="M0,-3 C-2,-9 -10,-9 -10,-2 C-10,4 -3,8 0,11 C3,8 10,4 10,-2 C10,-9 2,-9 0,-3 Z" fill="${fill}" stroke="${stroke}" stroke-width="${sw / s}" stroke-linejoin="round"/>`;
  }

  // リボン（ちょうちょ結び）
  function bow(cx, cy, s, fill, dark) {
    return `<g transform="translate(${cx} ${cy}) scale(${s})" stroke="${dark}" stroke-width="${1.6 / s}" stroke-linejoin="round">
      <path d="M-2,2 L-10,18 L-4,15 L-1,19 Z" fill="${fill}"/>
      <path d="M2,2 L10,18 L4,15 L1,19 Z" fill="${fill}"/>
      <path d="M0,0 C-6,-13 -24,-15 -23,-2 C-22,10 -6,8 0,0 Z" fill="${fill}"/>
      <path d="M0,0 C6,-13 24,-15 23,-2 C22,10 6,8 0,0 Z" fill="${fill}"/>
      <ellipse cx="0" cy="0" rx="4.5" ry="5" fill="${dark}"/>
    </g>`;
  }

  // きらきら（4つのとがり）
  function sparkle(cx, cy, r, fill) {
    return `<path d="M${cx},${cy - r} Q${cx + r * 0.18},${cy - r * 0.18} ${cx + r},${cy} Q${cx + r * 0.18},${cy + r * 0.18} ${cx},${cy + r} Q${cx - r * 0.18},${cy + r * 0.18} ${cx - r},${cy} Q${cx - r * 0.18},${cy - r * 0.18} ${cx},${cy - r} Z" fill="${fill}" stroke="#ffffff" stroke-width="0.8"/>`;
  }

  // くつを左右2つ描く（fn(x) が片足ぶんのSVGを返す）
  const pair = (fn) => fn(89) + fn(111);

  // 手でにぎっているように、手を上からもう一度描く
  // （はだの 色は キャラごとに かわるので {{skin}} と 書いておき、描くときに 色が 入ります）
  const grip = (x, y) => `<circle cx="${x}" cy="${y}" r="6.5" fill="{{skin}}" stroke="{{skinLine}}" stroke-width="1.5"/>`;

  // ふく：パフスリーブ（ふわっとした袖）
  const puffs = (fill, stroke, r = 10) =>
    `<ellipse cx="78" cy="138" rx="${r}" ry="${r * 0.9}" fill="${fill}" stroke="${stroke}" stroke-width="1.5"/>
     <ellipse cx="122" cy="138" rx="${r}" ry="${r * 0.9}" fill="${fill}" stroke="${stroke}" stroke-width="1.5"/>`;

  // スカートのすそのフリル（まるいレース）
  function scallops(x1, x2, y, r, fill, stroke) {
    let s = '';
    for (let x = x1; x <= x2; x += r * 1.6) {
      s += `<circle cx="${x.toFixed(1)}" cy="${y}" r="${r}" fill="${fill}" stroke="${stroke}" stroke-width="1"/>`;
    }
    return s;
  }

  /* ---------- はね（左がわの形。右は反転） ---------- */
  const angelWingL = `
    <path d="M96,146 C74,110 34,98 20,116 C28,122 24,132 34,138 C26,146 32,156 42,157 C38,166 50,174 60,168 C72,166 88,160 96,154 Z"
      fill="#ffffff" stroke="#c4b5fd" stroke-width="2" stroke-linejoin="round"/>
    <path d="M90,148 C74,128 50,118 34,120 M88,152 C70,142 52,140 40,144 M86,156 C72,154 60,156 52,160"
      fill="none" stroke="#ddd6fe" stroke-width="1.6" stroke-linecap="round"/>`;
  const angelWings = angelWingL + mirror(angelWingL);

  const rainbowWingL = `
    <path d="M98,146 C70,96 18,86 22,126 C24,148 60,152 98,152 Z" fill="url(#rbw-{{uid}})" stroke="#c084fc" stroke-width="2" stroke-linejoin="round" opacity="0.95"/>
    <path d="M98,154 C70,158 38,174 50,198 C62,212 90,182 98,160 Z" fill="url(#rbw-{{uid}})" stroke="#c084fc" stroke-width="2" stroke-linejoin="round" opacity="0.95"/>
    <circle cx="48" cy="120" r="7" fill="#ffffff" opacity="0.75"/>
    <circle cx="64" cy="136" r="4" fill="#ffffff" opacity="0.75"/>
    <circle cx="66" cy="182" r="4.5" fill="#ffffff" opacity="0.75"/>`;
  const rainbowDefs = `<defs><linearGradient id="rbw-{{uid}}" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#fda4af"/><stop offset="0.2" stop-color="#fdba74"/>
      <stop offset="0.4" stop-color="#fde68a"/><stop offset="0.6" stop-color="#86efac"/>
      <stop offset="0.8" stop-color="#93c5fd"/><stop offset="1" stop-color="#d8b4fe"/></linearGradient></defs>`;
  const rainbowWings = rainbowDefs + rainbowWingL + mirror(rainbowWingL) +
    sparkle(30, 100, 6, '#fef08a') + sparkle(172, 110, 5, '#fbcfe8') + sparkle(160, 196, 5, '#bae6fd');

  /* ---------- マント ---------- */
  const capeShape = (fill, stroke) =>
    `<path d="M74,128 Q100,120 126,128 L150,220 Q100,232 50,220 Z" fill="${fill}" stroke="${stroke}" stroke-width="2" stroke-linejoin="round"/>`;

  /* ---------- リュック（うしろ姿） ---------- */
  const backpackBack = `
    <path d="M84,140 Q84,130 92,130" fill="none" stroke="#fb7185" stroke-width="5" stroke-linecap="round"/>
    <path d="M116,140 Q116,130 108,130" fill="none" stroke="#fb7185" stroke-width="5" stroke-linecap="round"/>
    <path d="M92,140 Q100,128 108,140" fill="none" stroke="#f43f5e" stroke-width="3.5" stroke-linecap="round"/>
    <rect x="76" y="140" width="48" height="50" rx="13" fill="#fecdd3" stroke="#f43f5e" stroke-width="2"/>
    <path d="M76,156 Q76,140 90,140 L110,140 Q124,140 124,156 Q100,166 76,156 Z" fill="#fb7185" stroke="#f43f5e" stroke-width="2" stroke-linejoin="round"/>
    <rect x="86" y="168" width="28" height="16" rx="6" fill="#fff1f2" stroke="#f43f5e" stroke-width="1.5"/>
    ${heart(100, 174, 0.55, '#f43f5e', '#e11d48', 1)}
    <circle cx="100" cy="160" r="2.5" fill="#fde047" stroke="#eab308"/>`;

  /* ---------- ステージ2 いこうの アイテムで つかう 絵 ---------- */
  // ふくの 上半分（どの ドレスにも つかえる かたち）
  const BODICE = 'M80,130 Q100,124 120,130 L123,162 L77,162 Z';

  // ちいさな おはな（5まいの はなびら）
  function flower(cx, cy, r, fill, center = '#fde047') {
    let s = '';
    for (let i = 0; i < 5; i++) {
      const a = -Math.PI / 2 + (i * 2 * Math.PI) / 5;
      s += `<circle cx="${(cx + r * Math.cos(a)).toFixed(1)}" cy="${(cy + r * Math.sin(a)).toFixed(1)}" r="${(r * 0.72).toFixed(1)}" fill="${fill}" stroke="#f472b6" stroke-width="0.8"/>`;
    }
    return s + `<circle cx="${cx}" cy="${cy}" r="${(r * 0.55).toFixed(1)}" fill="${center}" stroke="#eab308" stroke-width="0.6"/>`;
  }

  // ゆきの けっしょう
  function snowflake(cx, cy, r) {
    let s = '';
    for (let i = 0; i < 3; i++) {
      const a = (i * Math.PI) / 3;
      const dx = (r * Math.cos(a)).toFixed(1), dy = (r * Math.sin(a)).toFixed(1);
      s += `<line x1="${cx - dx}" y1="${cy - dy}" x2="${cx + Number(dx)}" y2="${cy + Number(dy)}" stroke="#ffffff" stroke-width="1.6" stroke-linecap="round"/>`;
    }
    return s + `<circle cx="${cx}" cy="${cy}" r="1.4" fill="#93c5fd"/>`;
  }

  // いちご
  const berry = (x, y) => `
    <rect x="${x - 9}" y="${y - 2}" width="18" height="4" rx="2" fill="#fbcfe8" stroke="#ec4899" stroke-width="1"/>
    <path d="M${x},${y + 12} C${x - 12},${y + 4} ${x - 11},${y - 8} ${x},${y - 6} C${x + 11},${y - 8} ${x + 12},${y + 4} ${x},${y + 12} Z" fill="#f87171" stroke="#dc2626" stroke-width="1.5"/>
    <path d="M${x - 7},${y - 6} L${x - 2},${y - 3} L${x},${y - 9} L${x + 2},${y - 3} L${x + 7},${y - 6} L${x + 3},${y - 2} L${x - 3},${y - 2} Z" fill="#4ade80" stroke="#16a34a" stroke-width="1" stroke-linejoin="round"/>
    <circle cx="${x - 4}" cy="${y + 1}" r="1" fill="#fef08a"/><circle cx="${x + 4}" cy="${y + 1}" r="1" fill="#fef08a"/>
    <circle cx="${x}" cy="${y + 6}" r="1" fill="#fef08a"/><circle cx="${x - 3}" cy="${y + 4}" r="0.9" fill="#fef08a"/><circle cx="${x + 3}" cy="${y + 4}" r="0.9" fill="#fef08a"/>`;

  // はなかんむり（あたまの 上に おはなを ならべる）
  const flowerCrown = (() => {
    const cols = ['#fbcfe8', '#ffffff', '#e9d5ff', '#fef08a', '#bae6fd'];
    let leaves = '', flowers = '';
    for (let i = 0; i <= 6; i++) {
      const t = i / 6;
      const x = (1 - t) * (1 - t) * 62 + 2 * (1 - t) * t * 100 + t * t * 138;
      const y = (1 - t) * (1 - t) * 70 + 2 * (1 - t) * t * 10 + t * t * 70;
      leaves += `<ellipse cx="${(x + 5).toFixed(1)}" cy="${(y + 3).toFixed(1)}" rx="5" ry="2.4" fill="#86efac" stroke="#16a34a" stroke-width="0.8" transform="rotate(${(t * 140 - 70).toFixed(0)} ${(x + 5).toFixed(1)} ${(y + 3).toFixed(1)})"/>`;
      flowers += flower(Number(x.toFixed(1)), Number(y.toFixed(1)), 4.6, cols[i % cols.length]);
    }
    return leaves + flowers;
  })();

  // ソフトクリーム
  const softCream = `
    <path d="M136,204 L127,176 L145,176 Z" fill="#fcd34d" stroke="#b45309" stroke-width="1.5" stroke-linejoin="round"/>
    <path d="M130,182 L141,196 M134,178 L143,188 M142,182 L131,196" stroke="#d97706" stroke-width="1"/>
    <ellipse cx="136" cy="172" rx="11" ry="6" fill="#fbcfe8" stroke="#ec4899" stroke-width="1.5"/>
    <ellipse cx="136" cy="164" rx="8.5" ry="5" fill="#fbcfe8" stroke="#ec4899" stroke-width="1.5"/>
    <ellipse cx="136" cy="157" rx="6" ry="4" fill="#fbcfe8" stroke="#ec4899" stroke-width="1.5"/>
    <path d="M134,153 Q136,146 139,150" fill="#fbcfe8" stroke="#ec4899" stroke-width="1.5"/>
    <circle cx="131" cy="168" r="1.2" fill="#a78bfa"/><circle cx="140" cy="170" r="1.2" fill="#60a5fa"/><circle cx="137" cy="160" r="1.2" fill="#fde047"/>`;

  // かさ
  const umbrella = `
    <path d="M136,196 L167,62" stroke="#a78bfa" stroke-width="3" stroke-linecap="round"/>
    <path d="M136,196 Q133,205 127,201" fill="none" stroke="#a78bfa" stroke-width="3" stroke-linecap="round"/>
    <path d="M138,92 Q168,38 198,92 Q190,86 183,92 Q175,86 168,92 Q160,86 153,92 Q145,86 138,92 Z" fill="#fbcfe8" stroke="#ec4899" stroke-width="1.8" stroke-linejoin="round"/>
    <path d="M168,56 L153,90 M168,56 L168,90 M168,56 L183,90" stroke="#ffffff" stroke-width="2"/>
    <line x1="168" y1="56" x2="169" y2="48" stroke="#a78bfa" stroke-width="2.5" stroke-linecap="round"/>
    ${heart(168, 74, 0.35, '#f472b6', '#db2777', 1)}`;

  // ティアラ
  const tiara = `
    <path d="M70,54 Q100,40 130,54 L127,47 L118,45 L112,35 L106,41 L100,26 L94,41 L88,35 L82,45 L73,47 Z" fill="#e5e7eb" stroke="#6b7280" stroke-width="1.6" stroke-linejoin="round"/>
    <path d="M72,51 Q100,39 128,51" fill="none" stroke="#ffffff" stroke-width="1.4"/>
    <path d="M100,30 L104,36 L100,43 L96,36 Z" fill="#60a5fa" stroke="#1d4ed8" stroke-width="1"/>
    <circle cx="88" cy="41" r="2.4" fill="#f472b6" stroke="#be185d" stroke-width="0.8"/>
    <circle cx="112" cy="41" r="2.4" fill="#f472b6" stroke="#be185d" stroke-width="0.8"/>
    ${sparkle(122, 30, 4, '#ffffff')}${sparkle(78, 34, 3, '#e0f2fe')}`;

  // クリスタルの つえ
  const crystalStaff = `
    <line x1="132" y1="214" x2="152" y2="112" stroke="#c4b5fd" stroke-width="4.5" stroke-linecap="round"/>
    <path d="M134,206 Q146,200 136,192 Q148,186 139,178 Q150,172 142,164" fill="none" stroke="#f9a8d4" stroke-width="2"/>
    <circle cx="154" cy="100" r="19" fill="none" stroke="#ffffff" stroke-width="1.5" stroke-dasharray="3 4" opacity="0.8"/>
    <path d="M154,82 L165,100 L154,118 L143,100 Z" fill="#a5f3fc" stroke="#0891b2" stroke-width="1.8" stroke-linejoin="round"/>
    <path d="M154,82 L154,118 M143,100 L165,100" stroke="#e0f2fe" stroke-width="1"/>
    ${sparkle(170, 84, 5, '#fde047')}${sparkle(138, 86, 3.5, '#ffffff')}${sparkle(168, 118, 3.5, '#e0f2fe')}`;

  // ちょうちょの はね（左を 描いて 反転）
  const butterflyWingL = `
    <path d="M98,146 C88,108 50,86 32,100 C18,112 30,140 60,146 C78,150 90,150 98,150 Z" fill="url(#bfly-{{uid}})" stroke="#a78bfa" stroke-width="2" stroke-linejoin="round" opacity="0.92"/>
    <path d="M98,153 C84,156 58,162 56,182 C56,198 76,198 88,184 C94,176 98,166 98,157 Z" fill="url(#bfly-{{uid}})" stroke="#a78bfa" stroke-width="2" stroke-linejoin="round" opacity="0.92"/>
    <path d="M94,146 C78,128 58,112 40,108 M94,156 C80,166 70,176 64,186" fill="none" stroke="#c4b5fd" stroke-width="1.2"/>
    <circle cx="46" cy="118" r="5" fill="#ffffff" opacity="0.8"/><circle cx="60" cy="132" r="3" fill="#ffffff" opacity="0.8"/>
    <circle cx="70" cy="184" r="3.5" fill="#fbcfe8" opacity="0.9"/>`;
  const butterflyWings = `<defs><linearGradient id="bfly-{{uid}}" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#bae6fd"/><stop offset="0.5" stop-color="#e9d5ff"/><stop offset="1" stop-color="#fbcfe8"/></linearGradient></defs>` +
    butterflyWingL + mirror(butterflyWingL) + sparkle(26, 92, 5, '#e0f2fe') + sparkle(176, 100, 5, '#fbcfe8');

  // マーメイドの スカート（うろこもよう）
  const mermaidSkirt = (() => {
    let scales = '';
    for (let y = 170; y <= 214; y += 9) {
      for (let x = 82 + ((y / 9) % 2) * 4; x <= 118; x += 8) {
        scales += `<path d="M${x - 4},${y} Q${x},${y + 4} ${x + 4},${y}" fill="none" stroke="#ffffff" stroke-width="1.1" opacity="0.65"/>`;
      }
    }
    return `<defs><linearGradient id="mer-{{uid}}" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#99f6e4"/><stop offset="0.6" stop-color="#67e8f9"/><stop offset="1" stop-color="#a5b4fc"/></linearGradient></defs>
      <path d="M78,160 L122,160 Q127,190 118,212 Q140,226 152,242 Q127,236 116,232 Q100,246 84,232 Q73,236 48,242 Q60,226 82,212 Q73,190 78,160 Z"
        fill="url(#mer-{{uid}})" stroke="#0d9488" stroke-width="1.8" stroke-linejoin="round"/>${scales}
      <path d="M84,232 Q100,222 116,232" fill="none" stroke="#ffffff" stroke-width="1.5" opacity="0.8"/>`;
  })();

  // しんじゅを ならべる（よこ一列）
  function pearlsLine(x1, x2, y) {
    let s = '';
    for (let x = x1; x <= x2; x += 5.5) s += `<circle cx="${x.toFixed(1)}" cy="${y}" r="2.4" fill="#fffaf0" stroke="#d6b4a0" stroke-width="0.8"/>`;
    return s;
  }

  // かいがらの かみかざり
  const shellHead = (() => {
    let pearls = '';
    for (let i = 0; i <= 8; i++) {
      const t = i / 8;
      const x = (1 - t) * (1 - t) * 64 + 2 * (1 - t) * t * 100 + t * t * 136;
      const y = (1 - t) * (1 - t) * 62 + 2 * (1 - t) * t * 30 + t * t * 62;
      pearls += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="2.6" fill="#fffaf0" stroke="#d6b4a0" stroke-width="0.8"/>`;
    }
    return pearls + `
      <path d="M118,62 Q112,46 130,38 Q148,46 142,62 Q130,67 118,62 Z" fill="#fbcfe8" stroke="#db2777" stroke-width="1.6" stroke-linejoin="round"/>
      <path d="M130,64 L122,46 M130,64 L130,40 M130,64 L138,46" stroke="#f9a8d4" stroke-width="1.4"/>
      <ellipse cx="130" cy="64" rx="5" ry="3" fill="#f9a8d4" stroke="#db2777" stroke-width="1.2"/>
      <circle cx="115" cy="66" r="3.2" fill="#fffaf0" stroke="#d6b4a0"/><circle cx="145" cy="66" r="3.2" fill="#fffaf0" stroke="#d6b4a0"/>
      ${star(146, 48, 5, '#fda4af', '#e11d48', 1)}`;
  })();

  // しんじゅの ステッキ
  const pearlWand = `
    <line x1="134" y1="198" x2="150" y2="150" stroke="#99f6e4" stroke-width="4.5" stroke-linecap="round"/>
    <line x1="134" y1="198" x2="150" y2="150" stroke="#ffffff" stroke-width="1.5" stroke-dasharray="2 4" stroke-linecap="round"/>
    <path d="M140,150 Q136,134 152,126 Q168,134 164,150 Q152,156 140,150 Z" fill="#fbcfe8" stroke="#db2777" stroke-width="1.6" stroke-linejoin="round"/>
    <path d="M152,152 L145,136 M152,152 L152,128 M152,152 L159,136" stroke="#f9a8d4" stroke-width="1.2"/>
    <circle cx="152" cy="140" r="6" fill="#fffaf0" stroke="#d6b4a0" stroke-width="1.2"/>
    <circle cx="150" cy="138" r="1.8" fill="#ffffff"/>
    <circle cx="166" cy="122" r="3" fill="#ffffff" fill-opacity="0.4" stroke="#67e8f9"/><circle cx="160" cy="116" r="2" fill="#ffffff" fill-opacity="0.4" stroke="#67e8f9"/>`;

  /* ==========================================================
   * アイテム いちらん（ステージ1・2 で 48こ）
   * ========================================================== */
  const ITEMS = [
    /* ===================== ★1 ノーマル ===================== */
    {
      id: 'ribbon', name: 'ピンクのリボン', stage: 1, kind: 'normal', rarity: 1, slot: 'hair', box: [104, 28, 56, 50],
      front: { hair: bow(132, 50, 1, '#f9a8d4', '#ec4899') },
      back: { hair: bow(68, 50, 1, '#f9a8d4', '#ec4899') }
    },
    {
      id: 'hairpin', name: 'ほしのヘアピン', stage: 1, kind: 'normal', rarity: 1, slot: 'hair', box: [56, 38, 44, 40],
      front: {
        hair: `<line x1="64" y1="66" x2="82" y2="52" stroke="#f472b6" stroke-width="2.5" stroke-linecap="round"/>
               ${star(68, 62, 7, '#fde047', '#eab308')}${star(81, 52, 5.5, '#bae6fd', '#38bdf8')}`
      },
      back: {}
    },
    {
      id: 'sneakers', name: 'ミントのスニーカー', stage: 1, kind: 'normal', rarity: 1, slot: 'shoes', box: [72, 232, 56, 30],
      front: {
        shoes: pair((x) => `
          <path d="M${x - 10},250 Q${x - 10},240 ${x},240 Q${x + 10},240 ${x + 10},250 L${x + 10},253 Q${x},257 ${x - 10},253 Z" fill="#ffffff" stroke="#64748b" stroke-width="1.6"/>
          <path d="M${x - 10},252 Q${x},257 ${x + 10},252 L${x + 10},254 Q${x},259 ${x - 10},254 Z" fill="#6ee7b7" stroke="#059669" stroke-width="1"/>
          <path d="M${x - 5},244 L${x + 5},244 M${x - 5},247.5 L${x + 5},247.5" stroke="#34d399" stroke-width="1.6" stroke-linecap="round"/>`)
      }
    },
    {
      id: 'glasses', name: 'まるメガネ', stage: 1, kind: 'normal', rarity: 1, slot: 'face', box: [60, 78, 80, 40],
      front: {
        face: `<g fill="#ffffff" fill-opacity="0.25" stroke="#a855f7" stroke-width="3">
                 <circle cx="82" cy="98" r="12.5"/><circle cx="118" cy="98" r="12.5"/></g>
               <path d="M94.5,96 Q100,92 105.5,96" fill="none" stroke="#a855f7" stroke-width="3" stroke-linecap="round"/>
               <path d="M69.5,96 L60,93 M130.5,96 L140,93" stroke="#a855f7" stroke-width="2.5" stroke-linecap="round"/>`
      },
      back: {}
    },
    {
      id: 'necklace', name: 'パールのネックレス', stage: 1, kind: 'normal', rarity: 1, slot: 'neck', box: [80, 120, 40, 34],
      front: {
        neck: (() => {
          let s = '';
          for (let i = 0; i <= 8; i++) {
            const t = i / 8;
            const x = (1 - t) * (1 - t) * 87 + 2 * (1 - t) * t * 100 + t * t * 113;
            const y = (1 - t) * (1 - t) * 128 + 2 * (1 - t) * t * 146 + t * t * 128;
            s += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="2.6" fill="#fffaf0" stroke="#d6b4a0" stroke-width="0.9"/>`;
          }
          return s + heart(100, 142, 0.5, '#f9a8d4', '#ec4899', 1);
        })()
      },
      back: {}
    },
    {
      id: 'backpack', name: 'いちごのリュック', stage: 1, kind: 'normal', rarity: 1, slot: 'back', box: [68, 124, 64, 72], thumbView: 'back',
      front: {
        neck: `<path d="M86,131 Q82,150 84,166" fill="none" stroke="#fb7185" stroke-width="5" stroke-linecap="round"/>
               <path d="M114,131 Q118,150 116,166" fill="none" stroke="#fb7185" stroke-width="5" stroke-linecap="round"/>`
      },
      back: { backItem: backpackBack }
    },
    {
      id: 'border-dress', name: 'ボーダーワンピース', stage: 1, kind: 'normal', rarity: 1, slot: 'outfit', box: [56, 120, 88, 96],
      front: {
        outfit: `<defs><pattern id="stripe-{{uid}}" width="10" height="9" patternUnits="userSpaceOnUse">
                   <rect width="10" height="9" fill="#ffffff"/><rect width="10" height="4.5" fill="#93c5fd"/></pattern></defs>
                 <path d="M80,130 Q100,124 120,130 L124,162 L138,206 Q100,214 62,206 L76,162 Z" fill="url(#stripe-{{uid}})" stroke="#3b82f6" stroke-width="1.8" stroke-linejoin="round"/>
                 <path d="M86,129 L100,145 L114,129 Q100,126 86,129 Z" fill="#ffffff" stroke="#3b82f6" stroke-width="1.5"/>
                 ${bow(100, 145, 0.35, '#f87171', '#dc2626')}`,
        sleeve: puffs('#bfdbfe', '#3b82f6', 9)
      },
      back: {
        outfit: `<defs><pattern id="stripe-{{uid}}" width="10" height="9" patternUnits="userSpaceOnUse">
                   <rect width="10" height="9" fill="#ffffff"/><rect width="10" height="4.5" fill="#93c5fd"/></pattern></defs>
                 <path d="M80,130 Q100,124 120,130 L124,162 L138,206 Q100,214 62,206 L76,162 Z" fill="url(#stripe-{{uid}})" stroke="#3b82f6" stroke-width="1.8" stroke-linejoin="round"/>
                 <path d="M80,130 Q100,124 120,130 L116,146 Q100,152 84,146 Z" fill="#ffffff" stroke="#3b82f6" stroke-width="1.5"/>`,
        sleeve: puffs('#bfdbfe', '#3b82f6', 9)
      }
    },
    {
      id: 'balloon', name: 'ハートのふうせん', stage: 1, kind: 'normal', rarity: 1, slot: 'hand', box: [128, 70, 52, 128],
      front: {
        hand: `<path d="M136,188 Q150,150 160,112" fill="none" stroke="#a1a1aa" stroke-width="1.2"/>
               ${heart(160, 96, 1.7, '#fda4af', '#f43f5e', 2)}
               <ellipse cx="152" cy="90" rx="3" ry="5" fill="#ffffff" opacity="0.7" transform="rotate(-30 152 90)"/>
               ${grip(136, 190)}`
      },
      back: {
        hand: mirror(`<path d="M136,188 Q150,150 160,112" fill="none" stroke="#a1a1aa" stroke-width="1.2"/>
               ${heart(160, 96, 1.7, '#fda4af', '#f43f5e', 2)}${grip(136, 190)}`)
      }
    },

    /* ===================== ★2 レア ===================== */
    {
      id: 'magic-wand', name: 'まほうのステッキ', stage: 1, kind: 'normal', rarity: 2, slot: 'hand', box: [124, 124, 48, 78],
      front: {
        hand: `<line x1="133" y1="198" x2="153" y2="148" stroke="#f9a8d4" stroke-width="5" stroke-linecap="round"/>
               <line x1="133" y1="198" x2="153" y2="148" stroke="#ffffff" stroke-width="2" stroke-dasharray="3 4" stroke-linecap="round"/>
               ${bow(150, 156, 0.4, '#c4b5fd', '#8b5cf6')}
               ${star(155, 141, 12, '#fde047', '#f59e0b', 2)}
               ${sparkle(168, 128, 5, '#fbcfe8')}${sparkle(142, 128, 3.5, '#bae6fd')}
               ${grip(136, 190)}`
      },
      back: {
        hand: mirror(`<line x1="133" y1="198" x2="153" y2="148" stroke="#f9a8d4" stroke-width="5" stroke-linecap="round"/>
               ${star(155, 141, 12, '#fde047', '#f59e0b', 2)}${grip(136, 190)}`)
      }
    },
    {
      id: 'angel-wings', name: 'てんしのはね', stage: 1, kind: 'normal', rarity: 2, slot: 'back', box: [14, 92, 172, 88], thumbView: 'back',
      front: { backItem: angelWings },
      back: { backItem: angelWings }
    },
    {
      id: 'pastel-dress', name: 'パステルドレス', stage: 1, kind: 'normal', rarity: 2, slot: 'outfit', box: [52, 120, 96, 104],
      front: {
        outfit: `<path d="M80,130 Q100,124 120,130 L123,160 L142,210 Q100,220 58,210 L77,160 Z" fill="#bae6fd" stroke="#38bdf8" stroke-width="1.8" stroke-linejoin="round"/>
                 ${scallops(60, 141, 211, 4.2, '#ffffff', '#7dd3fc')}
                 <path d="M70,190 Q100,198 130,190" fill="none" stroke="#ffffff" stroke-width="2" stroke-dasharray="2 4"/>
                 <rect x="76" y="156" width="48" height="8" rx="3" fill="#f9a8d4" stroke="#ec4899" stroke-width="1.2"/>
                 ${bow(100, 160, 0.45, '#f9a8d4', '#ec4899')}
                 <path d="M90,130 Q100,138 110,130" fill="none" stroke="#ffffff" stroke-width="2.5"/>`,
        sleeve: puffs('#e0f2fe', '#38bdf8', 10)
      }
    },
    {
      id: 'cat-ears', name: 'ねこみみ', stage: 1, kind: 'normal', rarity: 2, slot: 'head', box: [54, 18, 92, 40],
      front: {
        headUnder: `<path d="M60,64 L64,24 L94,48 Z" fill="#ffffff" stroke="#e879f9" stroke-width="2" stroke-linejoin="round"/>
                    <path d="M67,54 L68,34 L86,48 Z" fill="#fbcfe8"/>
                    <path d="M140,64 L136,24 L106,48 Z" fill="#ffffff" stroke="#e879f9" stroke-width="2" stroke-linejoin="round"/>
                    <path d="M133,54 L132,34 L114,48 Z" fill="#fbcfe8"/>`
      },
      back: {
        head: `<path d="M60,58 L64,24 L92,46 Z" fill="#ffffff" stroke="#e879f9" stroke-width="2" stroke-linejoin="round"/>
               <path d="M140,58 L136,24 L108,46 Z" fill="#ffffff" stroke="#e879f9" stroke-width="2" stroke-linejoin="round"/>`
      }
    },
    {
      id: 'star-cape', name: 'ほしのマント', stage: 1, kind: 'normal', rarity: 2, slot: 'back', box: [44, 116, 112, 120], thumbView: 'back',
      front: {
        backItem: capeShape('#818cf8', '#4f46e5') + star(55, 212, 5, '#fde047', '#eab308', 1) + star(146, 212, 5, '#fde047', '#eab308', 1) +
          star(58, 186, 4, '#fde047', '#eab308', 1) + star(143, 184, 4, '#fde047', '#eab308', 1),
        neck: bow(100, 131, 0.55, '#fde047', '#eab308')
      },
      back: {
        backItem: capeShape('#818cf8', '#4f46e5') +
          `<path d="M74,128 Q100,120 126,128 L124,140 Q100,148 76,140 Z" fill="#a5b4fc" stroke="#4f46e5" stroke-width="1.5"/>` +
          star(84, 172, 6, '#fde047', '#eab308', 1) + star(114, 160, 5, '#fde047', '#eab308', 1) +
          star(104, 200, 7, '#fde047', '#eab308', 1) + star(70, 206, 4, '#fde047', '#eab308', 1) +
          star(134, 196, 4.5, '#fde047', '#eab308', 1) + sparkle(120, 182, 3.5, '#ffffff')
      }
    },
    {
      id: 'heart-sunglasses', name: 'ハートのサングラス', stage: 1, kind: 'normal', rarity: 2, slot: 'face', box: [60, 80, 80, 36],
      front: {
        face: `${heart(82, 97, 1.35, '#f472b6', '#be185d', 2)}${heart(118, 97, 1.35, '#f472b6', '#be185d', 2)}
               <path d="M92,95 Q100,90 108,95" fill="none" stroke="#be185d" stroke-width="2.5" stroke-linecap="round"/>
               <path d="M69,93 L60,91 M131,93 L140,91" stroke="#be185d" stroke-width="2.5" stroke-linecap="round"/>
               <ellipse cx="77" cy="93" rx="2.5" ry="1.5" fill="#ffffff" opacity="0.8"/>
               <ellipse cx="113" cy="93" rx="2.5" ry="1.5" fill="#ffffff" opacity="0.8"/>`
      },
      back: {}
    },
    {
      id: 'ribbon-boots', name: 'リボンブーツ', stage: 1, kind: 'normal', rarity: 2, slot: 'shoes', box: [72, 214, 56, 48],
      front: {
        shoes: pair((x) => `
          <rect x="${x - 7}" y="222" width="14" height="28" rx="4" fill="#ddd6fe" stroke="#8b5cf6" stroke-width="1.6"/>
          <ellipse cx="${x}" cy="250" rx="10" ry="6" fill="#ddd6fe" stroke="#8b5cf6" stroke-width="1.6"/>
          <rect x="${x - 7.5}" y="221" width="15" height="5" rx="2.5" fill="#ffffff" stroke="#8b5cf6" stroke-width="1.2"/>
          ${bow(x, 228, 0.32, '#f9a8d4', '#ec4899')}`)
      }
    },

    /* ===================== ★3 ウルトラレア ===================== */
    {
      id: 'princess-dress', name: 'プリンセスドレス', stage: 1, kind: 'rare', rarity: 3, slot: 'outfit', box: [36, 120, 128, 128],
      front: {
        outfit: `<path d="M78,158 L122,158 Q150,190 162,234 Q100,248 38,234 Q50,190 78,158 Z" fill="#fbcfe8" stroke="#ec4899" stroke-width="1.8" stroke-linejoin="round"/>
                 ${scallops(42, 160, 234, 4, '#fde047', '#eab308')}
                 <path d="M78,160 L122,160 Q140,186 142,212 Q100,224 58,212 Q60,186 78,160 Z" fill="#f9a8d4" stroke="#ec4899" stroke-width="1.5" stroke-linejoin="round"/>
                 <circle cx="62" cy="212" r="4.5" fill="#fda4af" stroke="#e11d48"/><circle cx="100" cy="219" r="4.5" fill="#fda4af" stroke="#e11d48"/><circle cx="138" cy="212" r="4.5" fill="#fda4af" stroke="#e11d48"/>
                 <path d="M80,130 Q100,124 120,130 L123,162 L77,162 Z" fill="#f9a8d4" stroke="#ec4899" stroke-width="1.8" stroke-linejoin="round"/>
                 <path d="M82,132 Q100,142 118,132" fill="none" stroke="#fde047" stroke-width="3" stroke-linecap="round"/>
                 <path d="M77,160 L123,160" stroke="#fde047" stroke-width="3"/>
                 <path d="M100,140 L105,146 L100,153 L95,146 Z" fill="#f0abfc" stroke="#a21caf" stroke-width="1.2"/>`,
        sleeve: puffs('#fbcfe8', '#ec4899', 13) +
          `<path d="M67,144 Q78,150 89,144 M111,144 Q122,150 133,144" fill="none" stroke="#fde047" stroke-width="2.5" stroke-linecap="round"/>`
      },
      back: {
        outfit: `<path d="M78,158 L122,158 Q150,190 162,234 Q100,248 38,234 Q50,190 78,158 Z" fill="#fbcfe8" stroke="#ec4899" stroke-width="1.8" stroke-linejoin="round"/>
                 ${scallops(42, 160, 234, 4, '#fde047', '#eab308')}
                 <path d="M78,160 L122,160 Q140,186 142,212 Q100,224 58,212 Q60,186 78,160 Z" fill="#f9a8d4" stroke="#ec4899" stroke-width="1.5" stroke-linejoin="round"/>
                 <path d="M80,130 Q100,124 120,130 L123,162 L77,162 Z" fill="#f9a8d4" stroke="#ec4899" stroke-width="1.8" stroke-linejoin="round"/>
                 <path d="M100,132 L100,160" stroke="#fde047" stroke-width="2" stroke-dasharray="1 5" stroke-linecap="round"/>
                 ${bow(100, 162, 0.75, '#fbcfe8', '#ec4899')}`,
        sleeve: puffs('#fbcfe8', '#ec4899', 13)
      }
    },
    {
      id: 'fairy-dress', name: 'フェアリードレス', stage: 1, kind: 'rare', rarity: 3, slot: 'outfit', box: [50, 118, 100, 102],
      front: {
        outfit: (() => {
          const cols = [['#c4b5fd', '#8b5cf6'], ['#a7f3d0', '#10b981'], ['#fbcfe8', '#ec4899']];
          let petals = '';
          [-3, 3, -2, 2, -1, 1, 0].forEach((i) => {
            const tipX = 100 + i * 14, tipY = 214 - Math.abs(i) * 3;
            const c = cols[(i + 3) % 3];
            petals += `<path d="M${100 + i * 4},158 Q${tipX - 12},186 ${tipX},${tipY} Q${tipX + 12},186 ${100 + i * 4},158 Z" fill="${c[0]}" stroke="${c[1]}" stroke-width="1.5" stroke-linejoin="round"/>`;
          });
          return petals +
            `<path d="M80,130 Q100,124 120,130 L122,162 L78,162 Z" fill="#a7f3d0" stroke="#10b981" stroke-width="1.8" stroke-linejoin="round"/>
             <path d="M84,140 Q100,148 116,140 M86,150 Q100,156 114,150" fill="none" stroke="#ffffff" stroke-width="1.6" stroke-linecap="round"/>
             <circle cx="100" cy="161" r="5" fill="#fde047" stroke="#eab308"/>
             <circle cx="94" cy="161" r="3.5" fill="#fbcfe8" stroke="#ec4899" stroke-width="1"/><circle cx="106" cy="161" r="3.5" fill="#fbcfe8" stroke="#ec4899" stroke-width="1"/>`;
        })(),
        sleeve: `<path d="M70,134 Q78,126 88,134 Q82,148 70,134 Z" fill="#a7f3d0" stroke="#10b981" stroke-width="1.5"/>
                 <path d="M130,134 Q122,126 112,134 Q118,148 130,134 Z" fill="#a7f3d0" stroke="#10b981" stroke-width="1.5"/>`,
        top: sparkle(40, 120, 7, '#fef08a') + sparkle(162, 82, 6, '#bbf7d0') + sparkle(156, 206, 5, '#fbcfe8') + sparkle(46, 196, 4, '#ddd6fe')
      }
    },
    {
      id: 'crown', name: 'おうかん', stage: 1, kind: 'rare', rarity: 3, slot: 'head', box: [64, 10, 72, 44],
      front: {
        head: `<path d="M74,48 L70,22 L86,36 L100,14 L114,36 L130,22 L126,48 Q100,42 74,48 Z" fill="#fde047" stroke="#ca8a04" stroke-width="2" stroke-linejoin="round"/>
               <path d="M75,44 Q100,38 125,44" fill="none" stroke="#ffffff" stroke-width="1.5" opacity="0.8"/>
               <circle cx="70" cy="21" r="3.5" fill="#fef9c3" stroke="#ca8a04" stroke-width="1.2"/>
               <circle cx="100" cy="13" r="4" fill="#fef9c3" stroke="#ca8a04" stroke-width="1.2"/>
               <circle cx="130" cy="21" r="3.5" fill="#fef9c3" stroke="#ca8a04" stroke-width="1.2"/>
               <path d="M100,30 L105,37 L100,44 L95,37 Z" fill="#f472b6" stroke="#be185d" stroke-width="1.2"/>
               <circle cx="84" cy="41" r="3" fill="#60a5fa" stroke="#1d4ed8" stroke-width="1"/>
               <circle cx="116" cy="41" r="3" fill="#4ade80" stroke="#15803d" stroke-width="1"/>
               ${sparkle(122, 16, 4, '#ffffff')}`
      }
    },
    {
      id: 'magical-girl', name: 'まほうしょうじょのいしょう', stage: 1, kind: 'rare', rarity: 3, slot: 'outfit', box: [50, 118, 100, 104],
      front: {
        outfit: `<path d="M76,160 L124,160 L144,212 Q100,222 56,212 Z" fill="#ffffff" stroke="#f472b6" stroke-width="1.8" stroke-linejoin="round"/>
                 ${scallops(58, 142, 212, 3.6, '#fbcfe8', '#f472b6')}
                 <path d="M77,158 L123,158 L138,198 Q130,206 122,198 Q114,206 106,198 Q100,204 94,198 Q86,206 78,198 Q70,206 62,198 Z" fill="#f472b6" stroke="#db2777" stroke-width="1.6" stroke-linejoin="round"/>
                 <path d="M80,130 Q100,124 120,130 L123,162 L77,162 Z" fill="#fbcfe8" stroke="#db2777" stroke-width="1.8" stroke-linejoin="round"/>
                 <path d="M86,129 L100,142 L114,129" fill="#ffffff" stroke="#db2777" stroke-width="1.5" stroke-linejoin="round"/>
                 ${bow(100, 146, 0.8, '#f43f5e', '#be123c')}
                 ${heart(100, 145, 0.42, '#fde047', '#ca8a04', 1)}
                 <rect x="77" y="158" width="46" height="5" rx="2" fill="#fde047" stroke="#ca8a04" stroke-width="1"/>
                 ${star(100, 182, 6, '#fde047', '#ca8a04', 1.2)}`,
        sleeve: puffs('#ffffff', '#f472b6', 11) +
          `<path d="M68,145 Q78,150 88,145 M112,145 Q122,150 132,145" fill="none" stroke="#f472b6" stroke-width="3" stroke-linecap="round"/>
           <rect x="58" y="182" width="12" height="6" rx="3" fill="#ffffff" stroke="#f472b6" stroke-width="1.2"/>
           <rect x="130" y="182" width="12" height="6" rx="3" fill="#ffffff" stroke="#f472b6" stroke-width="1.2"/>`
      },
      back: {
        outfit: `<path d="M76,160 L124,160 L144,212 Q100,222 56,212 Z" fill="#ffffff" stroke="#f472b6" stroke-width="1.8" stroke-linejoin="round"/>
                 ${scallops(58, 142, 212, 3.6, '#fbcfe8', '#f472b6')}
                 <path d="M77,158 L123,158 L138,198 Q130,206 122,198 Q114,206 106,198 Q100,204 94,198 Q86,206 78,198 Q70,206 62,198 Z" fill="#f472b6" stroke="#db2777" stroke-width="1.6" stroke-linejoin="round"/>
                 <path d="M80,130 Q100,124 120,130 L123,162 L77,162 Z" fill="#fbcfe8" stroke="#db2777" stroke-width="1.8" stroke-linejoin="round"/>
                 ${bow(100, 162, 1.05, '#f43f5e', '#be123c')}`,
        sleeve: puffs('#ffffff', '#f472b6', 11)
      }
    },
    {
      id: 'rainbow-wings', name: 'にじいろのはね', stage: 1, kind: 'rare', rarity: 3, slot: 'back', box: [14, 82, 172, 128], thumbView: 'back',
      front: { backItem: rainbowWings },
      back: { backItem: rainbowWings }
    },
    /* ===================== ステージ1 👑 スペシャルコーデ「ゆめかわアイドル」 ===================== */
    {
      id: 'idol-dress', name: 'アイドルドレス', stage: 1, kind: 'special', rarity: 4, slot: 'outfit', box: [46, 118, 108, 104],
      front: {
        outfit: `<path d="M74,160 L126,160 Q146,186 150,210 Q100,222 50,210 Q54,186 74,160 Z" fill="#c4b5fd" stroke="#7c3aed" stroke-width="1.6" stroke-linejoin="round"/>
                 ${scallops(52, 148, 210, 4, '#ffffff', '#a78bfa')}
                 <path d="M76,160 L124,160 Q138,178 140,194 Q100,204 60,194 Q62,178 76,160 Z" fill="#fbcfe8" stroke="#ec4899" stroke-width="1.6" stroke-linejoin="round"/>
                 ${star(70, 203, 4, '#fde047', '#eab308', 1)}${star(100, 213, 4.5, '#fde047', '#eab308', 1)}${star(130, 203, 4, '#fde047', '#eab308', 1)}
                 ${sparkle(84, 182, 3.5, '#ffffff')}${sparkle(118, 184, 3.5, '#ffffff')}
                 <path d="${BODICE}" fill="#f9a8d4" stroke="#db2777" stroke-width="1.8" stroke-linejoin="round"/>
                 <path d="M88,130 L100,140 L112,130" fill="none" stroke="#ffffff" stroke-width="2.5" stroke-linejoin="round"/>
                 ${heart(100, 149, 0.7, '#fde047', '#ca8a04', 1.2)}
                 <rect x="77" y="158" width="46" height="5" rx="2" fill="#ffffff" stroke="#db2777" stroke-width="1"/>`,
        sleeve: puffs('#ffffff', '#ec4899', 11) + star(78, 138, 4, '#f9a8d4', '#db2777', 1) + star(122, 138, 4, '#f9a8d4', '#db2777', 1)
      },
      back: {
        outfit: `<path d="M74,160 L126,160 Q146,186 150,210 Q100,222 50,210 Q54,186 74,160 Z" fill="#c4b5fd" stroke="#7c3aed" stroke-width="1.6" stroke-linejoin="round"/>
                 ${scallops(52, 148, 210, 4, '#ffffff', '#a78bfa')}
                 <path d="M76,160 L124,160 Q138,178 140,194 Q100,204 60,194 Q62,178 76,160 Z" fill="#fbcfe8" stroke="#ec4899" stroke-width="1.6" stroke-linejoin="round"/>
                 <path d="${BODICE}" fill="#f9a8d4" stroke="#db2777" stroke-width="1.8" stroke-linejoin="round"/>
                 ${bow(100, 162, 0.9, '#c4b5fd', '#7c3aed')}`,
        sleeve: puffs('#ffffff', '#ec4899', 11)
      }
    },
    {
      id: 'star-headset', name: 'ほしのヘッドセット', stage: 1, kind: 'special', rarity: 4, slot: 'head', box: [48, 20, 104, 104],
      front: {
        head: `<path d="M60,82 Q58,34 100,31 Q142,34 140,82" fill="none" stroke="#f472b6" stroke-width="5" stroke-linecap="round"/>
               <path d="M60,92 Q60,114 80,115" fill="none" stroke="#a78bfa" stroke-width="3" stroke-linecap="round"/>
               <circle cx="82" cy="115" r="4" fill="#f472b6" stroke="#db2777" stroke-width="1.2"/>
               <ellipse cx="59" cy="88" rx="6" ry="8" fill="#f9a8d4" stroke="#db2777" stroke-width="1.5"/>
               <ellipse cx="141" cy="88" rx="6" ry="8" fill="#f9a8d4" stroke="#db2777" stroke-width="1.5"/>
               ${star(126, 36, 11, '#fde047', '#ca8a04', 1.8)}${sparkle(142, 22, 4, '#ffffff')}`
      },
      back: {
        head: `<path d="M60,82 Q58,34 100,31 Q142,34 140,82" fill="none" stroke="#f472b6" stroke-width="5" stroke-linecap="round"/>
               <ellipse cx="59" cy="88" rx="6" ry="8" fill="#f9a8d4" stroke="#db2777" stroke-width="1.5"/>
               <ellipse cx="141" cy="88" rx="6" ry="8" fill="#f9a8d4" stroke="#db2777" stroke-width="1.5"/>
               ${mirror(star(126, 36, 11, '#fde047', '#ca8a04', 1.8))}`
      }
    },
    {
      id: 'idol-mic', name: 'ハートのマイク', stage: 1, kind: 'special', rarity: 4, slot: 'hand', box: [122, 138, 40, 66],
      front: {
        hand: `<line x1="135" y1="199" x2="146" y2="166" stroke="#c4b5fd" stroke-width="6" stroke-linecap="round"/>
               <line x1="135" y1="199" x2="146" y2="166" stroke="#ffffff" stroke-width="1.6" stroke-dasharray="2 4"/>
               ${heart(146, 167, 0.45, '#f472b6', '#db2777', 1)}
               <circle cx="148" cy="155" r="9" fill="#f3f4f6" stroke="#9ca3af" stroke-width="1.6"/>
               <path d="M142,152 L154,152 M141,156 L155,156 M143,160 L153,160" stroke="#cbd5e1" stroke-width="1.2"/>
               ${sparkle(160, 144, 4, '#fde047')}${grip(136, 190)}`
      },
      back: {
        hand: mirror(`<line x1="135" y1="199" x2="146" y2="166" stroke="#c4b5fd" stroke-width="6" stroke-linecap="round"/>
               <circle cx="148" cy="155" r="9" fill="#f3f4f6" stroke="#9ca3af" stroke-width="1.6"/>${grip(136, 190)}`)
      }
    },
    {
      id: 'star-pumps', name: 'ほしのパンプス', stage: 1, kind: 'special', rarity: 4, slot: 'shoes', box: [72, 234, 56, 28],
      front: {
        shoes: pair((x) => `
          <ellipse cx="${x}" cy="250" rx="10" ry="6" fill="#f9a8d4" stroke="#db2777" stroke-width="1.6"/>
          <path d="M${x - 7},245.5 Q${x},241 ${x + 7},245.5" fill="none" stroke="#ffffff" stroke-width="2"/>
          <ellipse cx="${x - 4}" cy="248" rx="3" ry="1.4" fill="#ffffff" opacity="0.7"/>
          ${star(x, 251, 4.5, '#fde047', '#ca8a04', 1)}`)
      }
    },

    /* ===================== ステージ2 ふつう（15こ） ===================== */
    {
      id: 'strawberry-clip', name: 'いちごのヘアクリップ', stage: 2, kind: 'normal', rarity: 1, slot: 'hair', box: [112, 38, 38, 38],
      front: { hair: berry(131, 56) },
      back: { hair: berry(69, 56) }
    },
    {
      id: 'flower-crown', name: 'はなかんむり', stage: 2, kind: 'normal', rarity: 2, slot: 'head', box: [52, 24, 96, 58],
      front: { head: flowerCrown },
      back: { head: flowerCrown }
    },
    {
      id: 'bunny-ears', name: 'うさみみ', stage: 2, kind: 'normal', rarity: 2, slot: 'head', box: [62, 0, 76, 52],
      front: {
        headUnder: `<ellipse cx="82" cy="26" rx="9" ry="22" transform="rotate(-12 82 26)" fill="#ffffff" stroke="#f0abfc" stroke-width="2"/>
                    <ellipse cx="82" cy="28" rx="4" ry="15" transform="rotate(-12 82 28)" fill="#fbcfe8"/>
                    <ellipse cx="118" cy="26" rx="9" ry="22" transform="rotate(12 118 26)" fill="#ffffff" stroke="#f0abfc" stroke-width="2"/>
                    <ellipse cx="118" cy="28" rx="4" ry="15" transform="rotate(12 118 28)" fill="#fbcfe8"/>`
      },
      back: {
        head: `<ellipse cx="82" cy="24" rx="9" ry="20" transform="rotate(-12 82 24)" fill="#ffffff" stroke="#f0abfc" stroke-width="2"/>
               <ellipse cx="118" cy="24" rx="9" ry="20" transform="rotate(12 118 24)" fill="#ffffff" stroke="#f0abfc" stroke-width="2"/>`
      }
    },
    {
      id: 'cheek-sticker', name: 'ほっぺシール', stage: 2, kind: 'normal', rarity: 1, slot: 'face', box: [60, 96, 80, 28],
      front: { face: heart(72, 110, 0.55, '#f472b6', '#db2777', 1) + star(128, 111, 5.5, '#fde047', '#eab308', 1) + sparkle(64, 102, 3, '#ffffff') },
      back: {}
    },
    {
      id: 'star-sunglasses', name: 'ほしのサングラス', stage: 2, kind: 'normal', rarity: 2, slot: 'face', box: [58, 80, 84, 36],
      front: {
        face: `${star(82, 98, 14, '#fbbf24', '#b45309', 2)}${star(118, 98, 14, '#fbbf24', '#b45309', 2)}
               <path d="M92,95 Q100,90 108,95" fill="none" stroke="#b45309" stroke-width="2.5" stroke-linecap="round"/>
               <path d="M69,93 L60,91 M131,93 L140,91" stroke="#b45309" stroke-width="2.5" stroke-linecap="round"/>
               <circle cx="78" cy="94" r="2" fill="#ffffff" opacity="0.8"/><circle cx="114" cy="94" r="2" fill="#ffffff" opacity="0.8"/>`
      },
      back: {}
    },
    {
      id: 'ribbon-choker', name: 'リボンのチョーカー', stage: 2, kind: 'normal', rarity: 1, slot: 'neck', box: [84, 116, 32, 26],
      front: {
        neck: `<rect x="92.5" y="124" width="15" height="5" rx="2.5" fill="#c4b5fd" stroke="#7c3aed" stroke-width="1"/>
               ${bow(100, 128, 0.32, '#c4b5fd', '#7c3aed')}${heart(100, 135, 0.3, '#f472b6', '#db2777', 0.8)}`
      },
      back: {}
    },
    {
      id: 'scarf', name: 'ふわふわマフラー', stage: 2, kind: 'normal', rarity: 1, slot: 'neck', box: [78, 116, 44, 56],
      front: {
        neck: `<path d="M106,126 L117,164 L107,167 L99,130 Z" fill="#fca5a5" stroke="#e11d48" stroke-width="1.5" stroke-linejoin="round"/>
               <path d="M108,166 L108,171 M111,165 L111,170 M114,164 L114,169" stroke="#e11d48" stroke-width="1.5" stroke-linecap="round"/>
               <rect x="82" y="122" width="36" height="13" rx="6.5" fill="#fca5a5" stroke="#e11d48" stroke-width="1.5"/>
               <path d="M86,126 L114,126 M86,131 L114,131" stroke="#ffffff" stroke-width="1.6"/>`
      },
      back: {
        neck: `<rect x="82" y="122" width="36" height="13" rx="6.5" fill="#fca5a5" stroke="#e11d48" stroke-width="1.5"/>`
      }
    },
    {
      id: 'sailor', name: 'セーラーふく', stage: 2, kind: 'normal', rarity: 1, slot: 'outfit', box: [56, 118, 88, 96],
      front: {
        outfit: `<path d="M74,160 L126,160 L138,204 Q100,212 62,204 Z" fill="#7c9be0" stroke="#3b5ba5" stroke-width="1.6" stroke-linejoin="round"/>
                 <path d="M86,162 L80,206 M100,162 L100,210 M114,162 L120,206" stroke="#3b5ba5" stroke-width="1.2" opacity="0.6"/>
                 <path d="M80,130 Q100,124 120,130 L124,164 L76,164 Z" fill="#ffffff" stroke="#94a3b8" stroke-width="1.6" stroke-linejoin="round"/>
                 <path d="M84,128 L100,148 L116,128 L121,134 L100,157 L79,134 Z" fill="#7c9be0" stroke="#3b5ba5" stroke-width="1.5" stroke-linejoin="round"/>
                 <path d="M83,133 L100,152 L117,133" fill="none" stroke="#ffffff" stroke-width="1.5"/>
                 ${bow(100, 152, 0.5, '#f87171', '#dc2626')}`,
        sleeve: puffs('#ffffff', '#94a3b8', 9)
      },
      back: {
        outfit: `<path d="M74,160 L126,160 L138,204 Q100,212 62,204 Z" fill="#7c9be0" stroke="#3b5ba5" stroke-width="1.6" stroke-linejoin="round"/>
                 <path d="M80,130 Q100,124 120,130 L124,164 L76,164 Z" fill="#ffffff" stroke="#94a3b8" stroke-width="1.6" stroke-linejoin="round"/>
                 <path d="M80,128 L120,128 L121,152 L79,152 Z" fill="#7c9be0" stroke="#3b5ba5" stroke-width="1.5"/>
                 <path d="M83,131 L117,131 L118,149 L82,149 Z" fill="none" stroke="#ffffff" stroke-width="1.5"/>`,
        sleeve: puffs('#ffffff', '#94a3b8', 9)
      }
    },
    {
      id: 'overalls', name: 'オーバーオール', stage: 2, kind: 'normal', rarity: 1, slot: 'outfit', box: [58, 118, 84, 92],
      front: {
        outfit: `<path d="${BODICE}" fill="#fbcfe8" stroke="#ec4899" stroke-width="1.6" stroke-linejoin="round"/>
                 <path d="M76,158 L124,158 L132,198 Q100,204 68,198 Z" fill="#93c5fd" stroke="#2563eb" stroke-width="1.6" stroke-linejoin="round"/>
                 <rect x="86" y="140" width="28" height="22" rx="3" fill="#93c5fd" stroke="#2563eb" stroke-width="1.5"/>
                 <path d="M88,141 L84,130 M112,141 L116,130" stroke="#93c5fd" stroke-width="4.5" stroke-linecap="round"/>
                 <circle cx="88" cy="142" r="2.2" fill="#fde047" stroke="#ca8a04"/><circle cx="112" cy="142" r="2.2" fill="#fde047" stroke="#ca8a04"/>
                 ${heart(100, 150, 0.5, '#fbcfe8', '#ec4899', 1)}
                 <path d="M72,192 Q100,198 128,192" fill="none" stroke="#ffffff" stroke-width="1.2" stroke-dasharray="3 3"/>`,
        sleeve: puffs('#fbcfe8', '#ec4899', 9)
      },
      back: {
        outfit: `<path d="${BODICE}" fill="#fbcfe8" stroke="#ec4899" stroke-width="1.6" stroke-linejoin="round"/>
                 <path d="M76,158 L124,158 L132,198 Q100,204 68,198 Z" fill="#93c5fd" stroke="#2563eb" stroke-width="1.6" stroke-linejoin="round"/>
                 <path d="M84,130 L114,158 M116,130 L86,158" stroke="#93c5fd" stroke-width="4.5" stroke-linecap="round"/>`,
        sleeve: puffs('#fbcfe8', '#ec4899', 9)
      }
    },
    {
      id: 'yukata', name: 'ゆかた', stage: 2, kind: 'normal', rarity: 2, slot: 'outfit', box: [52, 118, 96, 118],
      front: {
        outfit: `<path d="M80,130 Q100,124 120,130 L128,228 Q100,234 72,228 Z" fill="#c7d2fe" stroke="#6366f1" stroke-width="1.6" stroke-linejoin="round"/>
                 ${flower(84, 196, 4, '#ffffff')}${flower(114, 210, 4, '#fbcfe8')}${flower(110, 180, 3.5, '#ffffff')}${flower(90, 220, 3.5, '#fbcfe8')}
                 <path d="M88,129 L107,160" stroke="#ffffff" stroke-width="3"/><path d="M112,129 L100,150" stroke="#ffffff" stroke-width="3"/>
                 <rect x="76" y="152" width="48" height="14" rx="2" fill="#f9a8d4" stroke="#db2777" stroke-width="1.5"/>
                 <path d="M76,159 L124,159" stroke="#fde047" stroke-width="2"/>`,
        sleeve: `<path d="M80,134 L62,140 L60,176 L74,178 L82,150 Z" fill="#c7d2fe" stroke="#6366f1" stroke-width="1.5" stroke-linejoin="round"/>
                 <path d="M120,134 L138,140 L140,176 L126,178 L118,150 Z" fill="#c7d2fe" stroke="#6366f1" stroke-width="1.5" stroke-linejoin="round"/>
                 ${flower(67, 160, 3.5, '#ffffff')}${flower(133, 164, 3.5, '#fbcfe8')}`
      },
      back: {
        outfit: `<path d="M80,130 Q100,124 120,130 L128,228 Q100,234 72,228 Z" fill="#c7d2fe" stroke="#6366f1" stroke-width="1.6" stroke-linejoin="round"/>
                 ${flower(84, 200, 4, '#ffffff')}${flower(116, 212, 4, '#fbcfe8')}
                 <rect x="76" y="152" width="48" height="14" rx="2" fill="#f9a8d4" stroke="#db2777" stroke-width="1.5"/>
                 ${bow(100, 159, 1.05, '#fde047', '#ca8a04')}`,
        sleeve: `<path d="M80,134 L62,140 L60,176 L74,178 L82,150 Z" fill="#c7d2fe" stroke="#6366f1" stroke-width="1.5" stroke-linejoin="round"/>
                 <path d="M120,134 L138,140 L140,176 L126,178 L118,150 Z" fill="#c7d2fe" stroke="#6366f1" stroke-width="1.5" stroke-linejoin="round"/>`
      }
    },
    {
      id: 'rain-boots', name: 'レインブーツ', stage: 2, kind: 'normal', rarity: 1, slot: 'shoes', box: [72, 214, 56, 48],
      front: {
        shoes: pair((x) => `
          <rect x="${x - 7.5}" y="223" width="15" height="27" rx="4" fill="#fde047" stroke="#ca8a04" stroke-width="1.6"/>
          <ellipse cx="${x}" cy="250" rx="10.5" ry="6" fill="#fde047" stroke="#ca8a04" stroke-width="1.6"/>
          <path d="M${x - 10},253 Q${x},257 ${x + 10},253" fill="none" stroke="#ca8a04" stroke-width="1.2"/>
          <path d="M${x - 2},230 Q${x},226 ${x + 2},230 Q${x + 2},234 ${x},234 Q${x - 2},234 ${x - 2},230 Z" fill="#93c5fd"/>`)
      }
    },
    {
      id: 'bunny-slippers', name: 'うさぎスリッパ', stage: 2, kind: 'normal', rarity: 2, slot: 'shoes', box: [70, 228, 60, 32],
      front: {
        shoes: pair((x) => `
          <ellipse cx="${x - 4}" cy="241" rx="2.6" ry="6.5" fill="#ffffff" stroke="#f472b6" stroke-width="1.2"/>
          <ellipse cx="${x + 4}" cy="241" rx="2.6" ry="6.5" fill="#ffffff" stroke="#f472b6" stroke-width="1.2"/>
          <ellipse cx="${x}" cy="250" rx="11" ry="6.5" fill="#ffffff" stroke="#f472b6" stroke-width="1.6"/>
          <circle cx="${x - 3.5}" cy="249" r="1.1" fill="#6b21a8"/><circle cx="${x + 3.5}" cy="249" r="1.1" fill="#6b21a8"/>
          <ellipse cx="${x}" cy="251.5" rx="1.6" ry="1.1" fill="#f472b6"/>`)
      }
    },
    {
      id: 'bear-backpack', name: 'くまのリュック', stage: 2, kind: 'normal', rarity: 2, slot: 'back', box: [70, 128, 60, 74], thumbView: 'back',
      front: {
        neck: `<path d="M86,131 Q82,150 84,166" fill="none" stroke="#c08457" stroke-width="5" stroke-linecap="round"/>
               <path d="M114,131 Q118,150 116,166" fill="none" stroke="#c08457" stroke-width="5" stroke-linecap="round"/>`
      },
      back: {
        backItem: `<path d="M84,142 Q84,130 92,130 M116,142 Q116,130 108,130" fill="none" stroke="#c08457" stroke-width="5" stroke-linecap="round"/>
                   <circle cx="82" cy="155" r="8" fill="#d6a77a" stroke="#92603a" stroke-width="1.6"/><circle cx="82" cy="155" r="4" fill="#f5e1c8"/>
                   <circle cx="118" cy="155" r="8" fill="#d6a77a" stroke="#92603a" stroke-width="1.6"/><circle cx="118" cy="155" r="4" fill="#f5e1c8"/>
                   <circle cx="100" cy="173" r="22" fill="#d6a77a" stroke="#92603a" stroke-width="2"/>
                   <ellipse cx="100" cy="180" rx="10" ry="7" fill="#f5e1c8"/>
                   <ellipse cx="100" cy="176.5" rx="3.2" ry="2.2" fill="#5b3a29"/>
                   <circle cx="92" cy="168" r="2.2" fill="#5b3a29"/><circle cx="108" cy="168" r="2.2" fill="#5b3a29"/>
                   <ellipse cx="88" cy="176" rx="3.5" ry="2" fill="#fda4af" opacity="0.7"/><ellipse cx="112" cy="176" rx="3.5" ry="2" fill="#fda4af" opacity="0.7"/>
                   ${bow(118, 153, 0.35, '#f9a8d4', '#ec4899')}`
      }
    },
    {
      id: 'soft-cream', name: 'ソフトクリーム', stage: 2, kind: 'normal', rarity: 1, slot: 'hand', box: [120, 138, 34, 68],
      front: { hand: softCream + grip(136, 190) },
      back: { hand: mirror(softCream + grip(136, 190)) }
    },
    {
      id: 'umbrella', name: 'パステルのかさ', stage: 2, kind: 'normal', rarity: 2, slot: 'hand', box: [118, 46, 84, 160],
      front: { hand: umbrella + grip(136, 190) },
      back: { hand: mirror(umbrella + grip(136, 190)) }
    },

    /* ===================== ステージ2 レア（5こ） ===================== */
    {
      id: 'snow-dress', name: 'スノープリンセスドレス', stage: 2, kind: 'rare', rarity: 3, slot: 'outfit', box: [34, 116, 132, 132],
      front: {
        outfit: `<path d="M78,158 L122,158 Q152,192 162,234 Q100,248 38,234 Q48,192 78,158 Z" fill="#dbeafe" stroke="#60a5fa" stroke-width="1.8" stroke-linejoin="round"/>
                 ${scallops(42, 160, 234, 4.5, '#ffffff', '#93c5fd')}
                 <path d="M78,160 L122,160 Q136,188 138,214 Q100,226 62,214 Q64,188 78,160 Z" fill="#bfdbfe" stroke="#60a5fa" stroke-width="1.5" stroke-linejoin="round"/>
                 ${snowflake(70, 224, 6)}${snowflake(130, 224, 6)}${snowflake(100, 202, 7)}${snowflake(84, 184, 4.5)}${snowflake(117, 186, 4.5)}
                 <path d="${BODICE}" fill="#bfdbfe" stroke="#3b82f6" stroke-width="1.8" stroke-linejoin="round"/>
                 ${scallops(84, 117, 131, 3, '#ffffff', '#93c5fd')}
                 <path d="M100,140 L106,147 L100,155 L94,147 Z" fill="#a5f3fc" stroke="#0891b2" stroke-width="1.2"/>
                 <path d="M77,160 L123,160" stroke="#ffffff" stroke-width="3"/>`,
        sleeve: puffs('#eff6ff', '#60a5fa', 12) + snowflake(78, 138, 3.5) + snowflake(122, 138, 3.5),
        top: sparkle(40, 140, 6, '#e0f2fe') + sparkle(162, 118, 5, '#ffffff') + sparkle(158, 196, 4.5, '#dbeafe')
      },
      back: {
        outfit: `<path d="M78,158 L122,158 Q152,192 162,234 Q100,248 38,234 Q48,192 78,158 Z" fill="#dbeafe" stroke="#60a5fa" stroke-width="1.8" stroke-linejoin="round"/>
                 ${scallops(42, 160, 234, 4.5, '#ffffff', '#93c5fd')}
                 <path d="M78,160 L122,160 Q136,188 138,214 Q100,226 62,214 Q64,188 78,160 Z" fill="#bfdbfe" stroke="#60a5fa" stroke-width="1.5" stroke-linejoin="round"/>
                 ${snowflake(80, 200, 6)}${snowflake(120, 204, 6)}
                 <path d="${BODICE}" fill="#bfdbfe" stroke="#3b82f6" stroke-width="1.8" stroke-linejoin="round"/>
                 ${bow(100, 162, 0.85, '#ffffff', '#60a5fa')}`,
        sleeve: puffs('#eff6ff', '#60a5fa', 12)
      }
    },
    {
      id: 'tiara', name: 'ほうせきのティアラ', stage: 2, kind: 'rare', rarity: 3, slot: 'head', box: [66, 16, 68, 42],
      front: { head: tiara },
      back: { head: tiara }
    },
    {
      id: 'crystal-staff', name: 'クリスタルのつえ', stage: 2, kind: 'rare', rarity: 3, slot: 'hand', box: [120, 72, 58, 148],
      front: { hand: crystalStaff + grip(136, 190) },
      back: { hand: mirror(crystalStaff + grip(136, 190)) }
    },
    {
      id: 'butterfly-wings', name: 'ちょうちょのはね', stage: 2, kind: 'rare', rarity: 3, slot: 'back', box: [14, 80, 172, 128], thumbView: 'back',
      front: { backItem: butterflyWings },
      back: { backItem: butterflyWings }
    },
    {
      id: 'glass-shoes', name: 'ガラスのくつ', stage: 2, kind: 'rare', rarity: 3, slot: 'shoes', box: [72, 232, 56, 30],
      front: {
        shoes: pair((x) => `
          <ellipse cx="${x}" cy="250" rx="10" ry="6" fill="#cffafe" fill-opacity="0.85" stroke="#06b6d4" stroke-width="1.6"/>
          <ellipse cx="${x - 4}" cy="247.5" rx="3.5" ry="1.5" fill="#ffffff" opacity="0.9"/>
          <path d="M${x},246 L${x + 3},249 L${x},252 L${x - 3},249 Z" fill="#a5f3fc" stroke="#0891b2" stroke-width="0.8"/>
          ${sparkle(x + 8, 243, 3, '#ffffff')}`)
      }
    },

    /* ===================== ステージ2 👑 スペシャルコーデ「マーメイド」 ===================== */
    {
      id: 'mermaid-dress', name: 'マーメイドドレス', stage: 2, kind: 'special', rarity: 4, slot: 'outfit', box: [44, 118, 112, 128],
      front: {
        outfit: mermaidSkirt +
          `<path d="${BODICE}" fill="#5eead4" stroke="#0d9488" stroke-width="1.8" stroke-linejoin="round"/>
           <path d="M82,134 Q91,128 100,134 Q109,128 118,134" fill="none" stroke="#ffffff" stroke-width="2"/>
           ${star(100, 148, 6, '#fda4af', '#e11d48', 1.2)}
           ${pearlsLine(78, 122, 161)}`,
        sleeve: `<path d="M70,136 Q78,127 88,134 Q80,147 70,136 Z" fill="#99f6e4" stroke="#0d9488" stroke-width="1.5"/>
                 <path d="M130,136 Q122,127 112,134 Q120,147 130,136 Z" fill="#99f6e4" stroke="#0d9488" stroke-width="1.5"/>`,
        top: `<circle cx="44" cy="150" r="4" fill="#ffffff" fill-opacity="0.4" stroke="#67e8f9"/><circle cx="38" cy="136" r="2.6" fill="#ffffff" fill-opacity="0.4" stroke="#67e8f9"/>
              <circle cx="160" cy="176" r="3.5" fill="#ffffff" fill-opacity="0.4" stroke="#67e8f9"/>`
      },
      back: {
        outfit: mermaidSkirt +
          `<path d="${BODICE}" fill="#5eead4" stroke="#0d9488" stroke-width="1.8" stroke-linejoin="round"/>
           ${pearlsLine(78, 122, 161)}`,
        sleeve: `<path d="M70,136 Q78,127 88,134 Q80,147 70,136 Z" fill="#99f6e4" stroke="#0d9488" stroke-width="1.5"/>
                 <path d="M130,136 Q122,127 112,134 Q120,147 130,136 Z" fill="#99f6e4" stroke="#0d9488" stroke-width="1.5"/>`
      }
    },
    {
      id: 'shell-headdress', name: 'かいがらの かみかざり', stage: 2, kind: 'special', rarity: 4, slot: 'head', box: [58, 30, 96, 44],
      front: { head: shellHead },
      back: { head: mirror(shellHead) }
    },
    {
      id: 'pearl-wand', name: 'しんじゅの ステッキ', stage: 2, kind: 'special', rarity: 4, slot: 'hand', box: [122, 116, 46, 88],
      front: { hand: pearlWand + grip(136, 190) },
      back: { hand: mirror(pearlWand + grip(136, 190)) }
    },
    {
      id: 'wave-sandals', name: 'なみの サンダル', stage: 2, kind: 'special', rarity: 4, slot: 'shoes', box: [72, 236, 56, 26],
      front: {
        shoes: pair((x) => `
          <ellipse cx="${x}" cy="252" rx="10" ry="5" fill="#5eead4" stroke="#0d9488" stroke-width="1.6"/>
          <path d="M${x - 8},247 Q${x - 4},243 ${x},247 Q${x + 4},251 ${x + 8},247" fill="none" stroke="#0d9488" stroke-width="2.5" stroke-linecap="round"/>
          <circle cx="${x}" cy="246.5" r="2.4" fill="#fffaf0" stroke="#d6b4a0" stroke-width="0.8"/>`)
      }
    }
  ];

  /* ==========================================================
   * キャラの 色（かみ・め・はだ）
   * ----------------------------------------------------------
   * 日本語テストで はじめて 100てんを とると ふえます。
   *   テスト1 → かみの 色 / テスト2 → めの 色 / テスト3 → はだの 色
   * 1ステージに 3つ（hair・eye・skin を 1つずつ）。stage: 0 は さいしょから つかえる 色。
   * ========================================================== */
  const COLOR_PARTS = {
    hair: { name: 'かみの 色', test: 1 },
    eye: { name: 'めの 色', test: 2 },
    skin: { name: 'はだの 色', test: 3 }
  };
  const COLOR_OPTIONS = [
    // さいしょの 色
    { id: 'default', part: 'hair', stage: 0, name: 'くりいろ', c: { hair: '#9a6048', hairDark: '#7a4532', hairLight: '#c8906f' } },
    { id: 'default', part: 'eye', stage: 0, name: 'ぶどういろ', c: { eye: '#5b3a6b', eyeLight: '#8b5fa6' } },
    { id: 'default', part: 'skin', stage: 0, name: 'ももいろ', c: { skin: '#ffe7d6', skinLine: '#e7b9a3' } },
    // ステージ1
    { id: 'hair-sakura', part: 'hair', stage: 1, name: 'さくらいろ', c: { hair: '#e58fb4', hairDark: '#c0618d', hairLight: '#f8c6dc' } },
    { id: 'eye-sora', part: 'eye', stage: 1, name: 'そらいろ', c: { eye: '#2f5d9e', eyeLight: '#6fa3e0' } },
    { id: 'skin-komugi', part: 'skin', stage: 1, name: 'こむぎいろ', c: { skin: '#f3c9a2', skinLine: '#cf9c74' } },
    // ステージ2
    { id: 'hair-lavender', part: 'hair', stage: 2, name: 'ラベンダー', c: { hair: '#a58ad8', hairDark: '#7c62b5', hairLight: '#d4c4f3' } },
    { id: 'eye-emerald', part: 'eye', stage: 2, name: 'エメラルド', c: { eye: '#1e6f5c', eyeLight: '#4fb99a' } },
    { id: 'skin-cocoa', part: 'skin', stage: 2, name: 'ココア', c: { skin: '#c98d63', skinLine: '#9c6640' } }
  ];

  /* ==========================================================
   * きかんげんていの イベント
   * ----------------------------------------------------------
   * イベントを 1つ たして、アイテムに event: 'イベントの id' を つけると、
   * きかんの あいだだけ たからばこから 出るように なります。
   * （kind: 'normal' は ふつうの たからばこ、kind: 'rare' は にじいろの たからばこ）
   * もらった アイテムは、きかんが おわっても クローゼットに のこります。
   *
   *   { id: 'natsu2027', name: '夏まつりイベント', start: '2027-07-20', end: '2027-08-31' }
   *   アイテム：{ id: 'kingyo-yukata', name: 'きんぎょの ゆかた', event: 'natsu2027', kind: 'normal', rarity: 2, slot: 'outfit', ... }
   * ========================================================== */
  const EVENTS = [];

  function todayStr(d = new Date()) {
    const z = (n) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}`;
  }

  function eventById(id) { return EVENTS.find((e) => e.id === id) || null; }

  function isEventActive(ev, date) {
    const t = todayStr(date);
    return !!ev && ev.start <= t && t <= ev.end;
  }

  // ステージの アイテム（イベントの ものは ふくまない）
  function itemsOf(stage, kind) {
    return ITEMS.filter((it) => !it.event && it.stage === Number(stage) && (!kind || it.kind === kind));
  }

  // いま たからばこから 出る イベントアイテム
  function activeEventItems(kind, date) {
    return ITEMS.filter((it) => it.event && it.kind === kind && isEventActive(eventById(it.event), date));
  }

  // どうやったら もらえるか
  function howToGet(item) {
    if (item.event) {
      const ev = eventById(item.event);
      const name = ev ? ev.name : 'イベント';
      return `${name}の きかん（${ev ? ev.start + '〜' + ev.end : ''}）に たからばこから 出るよ`;
    }
    const s = `ステージ${item.stage}`;
    if (item.kind === 'rare') return `${s}の にじいろテストで 100てんを とると もらえるよ`;
    if (item.kind === 'special') return `${s}の 🔑カギの テストに ごうかくすると もらえるよ`;
    return `${s}の えいごの れんしゅうを 10もん とくと 出る たからばこから 出るよ`;
  }

  // キャラの 色の 名前 → 色の 中み
  function colorOption(part, id) {
    return COLOR_OPTIONS.find((o) => o.part === part && o.id === id) || COLOR_OPTIONS.find((o) => o.part === part && o.id === 'default');
  }
  function colorFor(stage, part) {
    return COLOR_OPTIONS.find((o) => o.part === part && o.stage === Number(stage)) || null;
  }
  // colors = { hair: 'hair-sakura', eye: 'default', skin: 'default' } → 絵に つかう 色ぜんぶ
  function palette(colors) {
    const c = colors || {};
    return Object.assign({ cheek: '#fda4af' },
      colorOption('hair', c.hair).c, colorOption('eye', c.eye).c, colorOption('skin', c.skin).c);
  }

  global.ItemData = {
    COLORS,
    RARITY,
    KINDS,
    SLOTS,
    ITEMS,
    EVENTS,
    COLOR_PARTS,
    COLOR_OPTIONS,
    helpers: { mirror, star, heart, bow, sparkle, pair, grip, puffs, scallops, flower, snowflake },
    byId(id) { return ITEMS.find((it) => it.id === id) || null; },
    itemsOf,
    activeEventItems,
    eventById,
    isEventActive,
    howToGet,
    colorOption,
    colorFor,
    palette
  };
})(window);
