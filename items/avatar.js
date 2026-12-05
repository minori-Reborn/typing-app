/* ==========================================================
 * items/avatar.js  ―  アバター（女の子）を SVG で描く
 * ----------------------------------------------------------
 * AvatarRenderer.render(equipped, view, options) で
 * <svg>…</svg> の文字列を返します。
 *   equipped : { slot: itemId } 今きているもの
 *   view     : 'front'（まえ）/ 'back'（うしろ）
 *   options.colors : { hair, eye, skin } キャラの 色（items/data.js の COLOR_OPTIONS の id）
 *
 * からだのパーツ（BASE）とアイテムのSVGを、下のレイヤー順で
 * 重ねていきます。アイテムは data.js で「どのレイヤーに描くか」を
 * 決めています。
 * ========================================================== */
(function (global) {
  'use strict';

  // 色は {{hair}} のような しるしで 書いておき、描くときに キャラの 色に おきかえる
  // （かみ・め・はだの 色を キャラごとに かえられるように するため）
  const C = {
    skin: '{{skin}}', skinLine: '{{skinLine}}', hair: '{{hair}}', hairDark: '{{hairDark}}',
    hairLight: '{{hairLight}}', eye: '{{eye}}', eyeLight: '{{eyeLight}}', cheek: '{{cheek}}'
  };
  let uidCounter = 0;

  function fill(svg, uid, colors) {
    const pal = global.ItemData.palette(colors);
    return svg.replace(/\{\{(\w+)\}\}/g, (m, key) => (key === 'uid' ? uid : (pal[key] || m)));
  }

  /* ---------- レイヤーの重ねる順番（下 → 上） ---------- */
  const LAYER_ORDER = {
    // まえ：はね・マント・リュックは からだの うしろ
    front: [
      'backItem', 'base:hairBack', 'base:legs', 'shoes', 'base:neck', 'outfit',
      'base:arms', 'sleeve', 'neck', 'base:head', 'headUnder', 'base:bangs',
      'face', 'hair', 'head', 'hand', 'top'
    ],
    // うしろ：はね・マント・リュックが よく見えるように からだの上に描く
    back: [
      'base:legs', 'shoes', 'base:neck', 'outfit', 'base:arms', 'sleeve', 'neck',
      'backItem', 'base:hairBackFull', 'headUnder', 'hair', 'head', 'hand', 'top'
    ]
  };

  /* ---------- からだのパーツ ---------- */
  const legs = [90, 110].map((x) => `
      <line x1="${x}" y1="198" x2="${x}" y2="247" stroke="${C.skinLine}" stroke-width="12" stroke-linecap="round"/>
      <line x1="${x}" y1="198" x2="${x}" y2="247" stroke="${C.skin}" stroke-width="9" stroke-linecap="round"/>`).join('');

  const arms = [[80, 136, 64, 190], [120, 136, 136, 190]].map(([x1, y1, x2, y2]) => `
      <line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${C.skinLine}" stroke-width="11" stroke-linecap="round"/>
      <line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${C.skin}" stroke-width="8" stroke-linecap="round"/>
      <circle cx="${x2}" cy="${y2}" r="6.5" fill="${C.skin}" stroke="${C.skinLine}" stroke-width="1.5"/>`).join('');

  const neck = `<rect x="93.5" y="114" width="13" height="20" rx="4" fill="${C.skin}" stroke="${C.skinLine}" stroke-width="1.2"/>`;

  // まえ：かおの横から見える うしろがみ（肩まで）
  const hairBack = `<path d="M58,78 Q46,118 50,150 Q60,160 76,150 L100,118 L124,150 Q140,160 150,150 Q154,118 142,78 Z"
      fill="${C.hairDark}"/>`;

  const head = `
      <ellipse cx="100" cy="86" rx="42" ry="40" fill="${C.skin}" stroke="${C.skinLine}" stroke-width="1.5"/>
      <ellipse cx="72" cy="110" rx="7.5" ry="4.5" fill="${C.cheek}" opacity="0.55"/>
      <ellipse cx="128" cy="110" rx="7.5" ry="4.5" fill="${C.cheek}" opacity="0.55"/>
      ${[82, 118].map((x) => `
        <ellipse cx="${x}" cy="98" rx="7" ry="9" fill="${C.eye}"/>
        <ellipse cx="${x}" cy="101" rx="5" ry="5.5" fill="${C.eyeLight}" opacity="0.6"/>
        <circle cx="${x + 2.5}" cy="94.5" r="2.8" fill="#ffffff"/>
        <circle cx="${x - 2}" cy="102" r="1.3" fill="#ffffff"/>`).join('')}
      <path d="M73,92 Q77,87.5 83,88 M74,90 L71,88" fill="none" stroke="${C.eye}" stroke-width="2" stroke-linecap="round"/>
      <path d="M127,92 Q123,87.5 117,88 M126,90 L129,88" fill="none" stroke="${C.eye}" stroke-width="2" stroke-linecap="round"/>
      <path d="M95,112 Q100,117 105,112" fill="none" stroke="#db2777" stroke-width="2" stroke-linecap="round"/>`;

  // まえがみ：毛先が まゆの上にかかる、自然なぱっつん気味の前髪
  const bangs = `
      <path d="M57,100 C50,56 76,36 100,36 C124,36 150,56 143,100
               Q139,82 134,70 Q129,80 121,83 Q116,70 110,63 Q105,78 97,81
               Q92,68 86,63 Q81,78 73,81 Q69,71 66,68 Q61,82 57,100 Z"
        fill="${C.hair}" stroke="${C.hairDark}" stroke-width="1.5" stroke-linejoin="round"/>
      <path d="M58,88 Q50,110 54,130 Q61,120 63,98 Z" fill="${C.hair}" stroke="${C.hairDark}" stroke-width="1.2" stroke-linejoin="round"/>
      <path d="M142,88 Q150,110 146,130 Q139,120 137,98 Z" fill="${C.hair}" stroke="${C.hairDark}" stroke-width="1.2" stroke-linejoin="round"/>
      <path d="M70,52 Q100,38 130,52" fill="none" stroke="${C.hairLight}" stroke-width="3.5" stroke-linecap="round" opacity="0.7"/>
      <path d="M100,40 Q98,52 104,64 M84,46 Q82,56 86,62 M118,46 Q120,58 115,64" fill="none" stroke="${C.hairDark}" stroke-width="1.1" opacity="0.5"/>`;

  // うしろ：あたま全体が かみのけ
  const hairBackFull = `
      <path d="M54,92 Q48,130 52,150 Q100,164 148,150 Q152,130 146,92 Z" fill="${C.hair}" stroke="${C.hairDark}" stroke-width="1.5" stroke-linejoin="round"/>
      <ellipse cx="100" cy="84" rx="46" ry="47" fill="${C.hair}" stroke="${C.hairDark}" stroke-width="1.5"/>
      <path d="M100,40 Q96,100 100,154 M80,48 Q70,100 76,152 M120,48 Q130,100 124,152 M62,70 Q54,110 62,148 M138,70 Q146,110 138,148"
        fill="none" stroke="${C.hairDark}" stroke-width="1.2" opacity="0.45"/>
      <path d="M68,58 Q100,40 132,58" fill="none" stroke="${C.hairLight}" stroke-width="4" stroke-linecap="round" opacity="0.6"/>`;

  /* ---------- 何もきていないときの ふく・くつ ---------- */
  const DEFAULT_PARTS = {
    outfit: {
      front: `<path d="M74,164 L126,164 L138,204 Q100,212 62,204 Z" fill="#fbcfe8" stroke="#f472b6" stroke-width="1.6" stroke-linejoin="round"/>
              <path d="M86,166 L80,206 M100,166 L100,210 M114,166 L120,206" stroke="#f9a8d4" stroke-width="1.5"/>
              <path d="M80,130 Q100,124 120,130 L125,168 L75,168 Z" fill="#e9d5ff" stroke="#c084fc" stroke-width="1.6" stroke-linejoin="round"/>
              <path d="M88,129 Q94,137 100,133 Q106,137 112,129" fill="#ffffff" stroke="#c084fc" stroke-width="1.3"/>`,
      back: `<path d="M74,164 L126,164 L138,204 Q100,212 62,204 Z" fill="#fbcfe8" stroke="#f472b6" stroke-width="1.6" stroke-linejoin="round"/>
             <path d="M86,166 L80,206 M100,166 L100,210 M114,166 L120,206" stroke="#f9a8d4" stroke-width="1.5"/>
             <path d="M80,130 Q100,124 120,130 L125,168 L75,168 Z" fill="#e9d5ff" stroke="#c084fc" stroke-width="1.6" stroke-linejoin="round"/>`
    },
    sleeve: `<ellipse cx="78" cy="138" rx="9" ry="8" fill="#e9d5ff" stroke="#c084fc" stroke-width="1.5"/>
             <ellipse cx="122" cy="138" rx="9" ry="8" fill="#e9d5ff" stroke="#c084fc" stroke-width="1.5"/>`,
    shoes: [89, 111].map((x) => `
      <ellipse cx="${x}" cy="250" rx="9.5" ry="5.5" fill="#f9a8d4" stroke="#ec4899" stroke-width="1.5"/>
      <path d="M${x - 6},246 L${x + 6},246" stroke="#ec4899" stroke-width="1.8" stroke-linecap="round"/>`).join('')
  };

  const BASE = { legs, arms, neck, hairBack, head, bangs, hairBackFull };

  /* ---------- アイテムの SVG を レイヤーごとに あつめる ---------- */
  function collectLayers(equipped, view) {
    const layers = {};
    const add = (name, svg) => { if (svg) layers[name] = (layers[name] || '') + svg; };

    Object.values(equipped || {}).forEach((id) => {
      const item = global.ItemData.byId(id);
      if (!item) return;
      const parts = view === 'back' ? (item.back || item.front) : item.front;
      Object.entries(parts).forEach(([layer, svg]) => add(layer, svg));
    });

    // ふく・くつを着ていないときは、さいしょの ふく・くつを着せる
    const outfitItem = global.ItemData.byId(equipped && equipped.outfit);
    if (!outfitItem) {
      add('outfit', DEFAULT_PARTS.outfit[view]);
      add('sleeve', DEFAULT_PARTS.sleeve);
    }
    if (!global.ItemData.byId(equipped && equipped.shoes)) add('shoes', DEFAULT_PARTS.shoes);
    return layers;
  }

  function render(equipped, view = 'front', options = {}) {
    const uid = 'av' + (++uidCounter);
    const layers = collectLayers(equipped, view);
    const body = LAYER_ORDER[view].map((name) => {
      if (name.startsWith('base:')) return BASE[name.slice(5)];
      return layers[name] || '';
    }).join('');
    const cls = options.className ? ` class="${options.className}"` : '';
    return `<svg${cls} viewBox="0 0 200 270" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="アバター">${fill(body, uid, options.colors)}</svg>`;
  }

  // アイテム1つだけを描く（一覧カード・ガチャの結果用）
  function renderItem(item, options = {}) {
    const uid = 'it' + (++uidCounter);
    const view = item.thumbView || 'front';
    const parts = view === 'back' ? (item.back || item.front) : item.front;
    const order = LAYER_ORDER[view].filter((n) => !n.startsWith('base:'));
    const body = order.map((n) => parts[n] || '').join('');
    const [x, y, w, h] = item.box;
    const cls = options.className ? ` class="${options.className}"` : '';
    return `<svg${cls} viewBox="${x} ${y} ${w} ${h}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${item.name}">${fill(body, uid, options.colors)}</svg>`;
  }

  global.AvatarRenderer = { render, renderItem, LAYER_ORDER };
})(window);
