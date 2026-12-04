/* ==========================================================
 * items/data.js  ―  アイテムのデータ（ぜんぶ SVG で描いています）
 * ----------------------------------------------------------
 * 【アイテムの足しかた】
 *   ITEMS の配列に { id, name, rarity, slot, box, front, back } を
 *   1つ足すだけで、ガチャ・きせかえルームに自動で出てきます。
 *
 *   id      : ほかと かぶらない英語の名前（保存に使います）
 *   name    : 画面に出る なまえ
 *   rarity  : 1 / 2 / 3（★の数）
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

  const RARITY = {
    1: { stars: '★', name: 'ノーマル' },
    2: { stars: '★★', name: 'レア' },
    3: { stars: '★★★', name: 'ウルトラレア' }
  };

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
  const grip = (x, y) => `<circle cx="${x}" cy="${y}" r="6.5" fill="${COLORS.skin}" stroke="${COLORS.skinLine}" stroke-width="1.5"/>`;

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

  /* ==========================================================
   * アイテム いちらん（全20種類）
   * ========================================================== */
  const ITEMS = [
    /* ===================== ★1 ノーマル ===================== */
    {
      id: 'ribbon', name: 'ピンクのリボン', rarity: 1, slot: 'hair', box: [104, 28, 56, 50],
      front: { hair: bow(132, 50, 1, '#f9a8d4', '#ec4899') },
      back: { hair: bow(68, 50, 1, '#f9a8d4', '#ec4899') }
    },
    {
      id: 'hairpin', name: 'ほしのヘアピン', rarity: 1, slot: 'hair', box: [56, 38, 44, 40],
      front: {
        hair: `<line x1="64" y1="66" x2="82" y2="52" stroke="#f472b6" stroke-width="2.5" stroke-linecap="round"/>
               ${star(68, 62, 7, '#fde047', '#eab308')}${star(81, 52, 5.5, '#bae6fd', '#38bdf8')}`
      },
      back: {}
    },
    {
      id: 'sneakers', name: 'ミントのスニーカー', rarity: 1, slot: 'shoes', box: [72, 232, 56, 30],
      front: {
        shoes: pair((x) => `
          <path d="M${x - 10},250 Q${x - 10},240 ${x},240 Q${x + 10},240 ${x + 10},250 L${x + 10},253 Q${x},257 ${x - 10},253 Z" fill="#ffffff" stroke="#64748b" stroke-width="1.6"/>
          <path d="M${x - 10},252 Q${x},257 ${x + 10},252 L${x + 10},254 Q${x},259 ${x - 10},254 Z" fill="#6ee7b7" stroke="#059669" stroke-width="1"/>
          <path d="M${x - 5},244 L${x + 5},244 M${x - 5},247.5 L${x + 5},247.5" stroke="#34d399" stroke-width="1.6" stroke-linecap="round"/>`)
      }
    },
    {
      id: 'glasses', name: 'まるメガネ', rarity: 1, slot: 'face', box: [60, 78, 80, 40],
      front: {
        face: `<g fill="#ffffff" fill-opacity="0.25" stroke="#a855f7" stroke-width="3">
                 <circle cx="82" cy="98" r="12.5"/><circle cx="118" cy="98" r="12.5"/></g>
               <path d="M94.5,96 Q100,92 105.5,96" fill="none" stroke="#a855f7" stroke-width="3" stroke-linecap="round"/>
               <path d="M69.5,96 L60,93 M130.5,96 L140,93" stroke="#a855f7" stroke-width="2.5" stroke-linecap="round"/>`
      },
      back: {}
    },
    {
      id: 'necklace', name: 'パールのネックレス', rarity: 1, slot: 'neck', box: [80, 120, 40, 34],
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
      id: 'backpack', name: 'いちごのリュック', rarity: 1, slot: 'back', box: [68, 124, 64, 72], thumbView: 'back',
      front: {
        neck: `<path d="M86,131 Q82,150 84,166" fill="none" stroke="#fb7185" stroke-width="5" stroke-linecap="round"/>
               <path d="M114,131 Q118,150 116,166" fill="none" stroke="#fb7185" stroke-width="5" stroke-linecap="round"/>`
      },
      back: { backItem: backpackBack }
    },
    {
      id: 'border-dress', name: 'ボーダーワンピース', rarity: 1, slot: 'outfit', box: [56, 120, 88, 96],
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
      id: 'balloon', name: 'ハートのふうせん', rarity: 1, slot: 'hand', box: [128, 70, 52, 128],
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
      id: 'magic-wand', name: 'まほうのステッキ', rarity: 2, slot: 'hand', box: [124, 124, 48, 78],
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
      id: 'angel-wings', name: 'てんしのはね', rarity: 2, slot: 'back', box: [14, 92, 172, 88], thumbView: 'back',
      front: { backItem: angelWings },
      back: { backItem: angelWings }
    },
    {
      id: 'pastel-dress', name: 'パステルドレス', rarity: 2, slot: 'outfit', box: [52, 120, 96, 104],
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
      id: 'cat-ears', name: 'ねこみみ', rarity: 2, slot: 'head', box: [54, 18, 92, 40],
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
      id: 'star-cape', name: 'ほしのマント', rarity: 2, slot: 'back', box: [44, 116, 112, 120], thumbView: 'back',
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
      id: 'heart-sunglasses', name: 'ハートのサングラス', rarity: 2, slot: 'face', box: [60, 80, 80, 36],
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
      id: 'ribbon-boots', name: 'リボンブーツ', rarity: 2, slot: 'shoes', box: [72, 214, 56, 48],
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
      id: 'princess-dress', name: 'プリンセスドレス', rarity: 3, slot: 'outfit', box: [36, 120, 128, 128],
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
      id: 'fairy-dress', name: 'フェアリードレス', rarity: 3, slot: 'outfit', box: [50, 118, 100, 102],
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
      id: 'crown', name: 'おうかん', rarity: 3, slot: 'head', box: [64, 10, 72, 44],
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
      id: 'magical-girl', name: 'まほうしょうじょのいしょう', rarity: 3, slot: 'outfit', box: [50, 118, 100, 104],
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
      id: 'rainbow-wings', name: 'にじいろのはね', rarity: 3, slot: 'back', box: [14, 82, 172, 128], thumbView: 'back',
      front: { backItem: rainbowWings },
      back: { backItem: rainbowWings }
    }
  ];

  global.ItemData = {
    COLORS,
    RARITY,
    SLOTS,
    ITEMS,
    helpers: { mirror, star, heart, bow, sparkle, pair, grip, puffs, scallops },
    byId(id) { return ITEMS.find((it) => it.id === id) || null; }
  };
})(window);
