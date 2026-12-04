/* ==========================================================
 * items/gacha.js  ―  宝箱ガチャ
 * ----------------------------------------------------------
 * Gacha.open('normal')  : ★1・★2 から、まだもっていないものが出る
 * Gacha.open('rainbow') : ★3 ウルトラレア かくてい（にじいろの宝箱）
 * Gacha.open(type, { onClose }) で、とじたときに よばれる関数も渡せます。
 * ========================================================== */
(function (global) {
  'use strict';

  // レアリティごとの出やすさ（数が大きいほど出やすい）
  const WEIGHTS = { normal: { 1: 7, 2: 3 }, rainbow: { 3: 1 } };

  function pool(type) {
    const w = WEIGHTS[type];
    return global.ItemData.ITEMS.filter((it) => w[it.rarity] && !global.Wardrobe.has(it.id));
  }

  // まだもっていない中から、重みをつけて1つ えらぶ（ダブりなし）
  function pick(type) {
    const list = pool(type);
    if (list.length === 0) return null;
    const w = WEIGHTS[type];
    const total = list.reduce((sum, it) => sum + w[it.rarity], 0);
    let r = Math.random() * total;
    for (const it of list) {
      r -= w[it.rarity];
      if (r <= 0) return it;
    }
    return list[list.length - 1];
  }

  /* ---------- 宝箱の SVG ---------- */
  function chestSvg(rainbow) {
    const body = rainbow ? 'url(#chest-rb)' : '#f9a8d4';
    const lid = rainbow ? 'url(#chest-rb)' : '#f472b6';
    const line = rainbow ? '#a855f7' : '#db2777';
    return `<svg class="hy-chest-svg" viewBox="0 0 200 170" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="chest-rb" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stop-color="#fda4af"/><stop offset="0.2" stop-color="#fdba74"/><stop offset="0.4" stop-color="#fde68a"/>
          <stop offset="0.6" stop-color="#86efac"/><stop offset="0.8" stop-color="#93c5fd"/><stop offset="1" stop-color="#d8b4fe"/>
        </linearGradient>
      </defs>
      <ellipse cx="100" cy="158" rx="78" ry="8" fill="#000" opacity="0.08"/>
      <g class="hy-chest-body">
        <rect x="28" y="80" width="144" height="74" rx="12" fill="${body}" stroke="${line}" stroke-width="3"/>
        <rect x="28" y="96" width="144" height="10" fill="#fde047" stroke="#ca8a04" stroke-width="2"/>
        <rect x="46" y="80" width="14" height="74" fill="#fde047" stroke="#ca8a04" stroke-width="2"/>
        <rect x="140" y="80" width="14" height="74" fill="#fde047" stroke="#ca8a04" stroke-width="2"/>
        <path transform="translate(100 112) scale(1.3)" d="M0,-3 C-2,-9 -10,-9 -10,-2 C-10,4 -3,8 0,11 C3,8 10,4 10,-2 C10,-9 2,-9 0,-3 Z" fill="#fef9c3" stroke="#ca8a04" stroke-width="1.6"/>
        <circle cx="100" cy="112" r="3" fill="#ca8a04"/>
      </g>
      <g class="hy-chest-lid">
        <path d="M28,84 L28,64 Q100,18 172,64 L172,84 Z" fill="${lid}" stroke="${line}" stroke-width="3" stroke-linejoin="round"/>
        <path d="M46,82 L46,52 M154,82 L154,52" stroke="#ca8a04" stroke-width="14"/>
        <path d="M46,82 L46,52 M154,82 L154,52" stroke="#fde047" stroke-width="10"/>
        <rect x="26" y="78" width="148" height="9" rx="4" fill="#fde047" stroke="#ca8a04" stroke-width="2"/>
        <path d="M70,46 Q100,32 130,46" fill="none" stroke="#ffffff" stroke-width="4" stroke-linecap="round" opacity="0.6"/>
      </g>
    </svg>`;
  }

  function el(html) {
    const t = document.createElement('template');
    t.innerHTML = html.trim();
    return t.content.firstElementChild;
  }

  let isOpen = false;

  function open(type = 'normal', opts = {}) {
    if (isOpen) return;
    isOpen = true;
    const rainbow = type === 'rainbow';
    const item = pick(type);

    const overlay = el(`
      <div class="hy-overlay open hy-gacha ${rainbow ? 'is-rainbow' : ''}" role="dialog" aria-modal="true">
        <div class="hy-modal hy-gacha-modal">
          <div class="hy-gacha-title">${rainbow ? '🌈 にじいろガチャ 🌈' : '🎁 たからばこガチャ 🎁'}</div>
          <div class="hy-gacha-sub">${rainbow ? '100てん まんてん おめでとう！ ★3 ウルトラレア かくてい！' : '100てん たっせい！ たからばこを あけよう！'}</div>
          <div class="hy-gacha-stage">
            <div class="hy-rays"></div>
            <button class="hy-chest" type="button" aria-label="たからばこを あける">${chestSvg(rainbow)}</button>
            <div class="hy-reveal"></div>
          </div>
          <div class="hy-gacha-hint">👆 たからばこを タップ！</div>
          <div class="hy-gacha-actions"></div>
        </div>
      </div>`);
    document.body.appendChild(overlay);

    const chest = overlay.querySelector('.hy-chest');
    const reveal = overlay.querySelector('.hy-reveal');
    const hint = overlay.querySelector('.hy-gacha-hint');
    const actions = overlay.querySelector('.hy-gacha-actions');

    function close() {
      overlay.classList.remove('open');
      setTimeout(() => overlay.remove(), 250);
      document.removeEventListener('keydown', onKey, true);
      isOpen = false;
      if (opts.onClose) opts.onClose(item);
    }

    function addButton(label, cls, fn) {
      const b = el(`<button type="button" class="hy-btn ${cls}">${label}</button>`);
      b.addEventListener('click', fn);
      actions.appendChild(b);
      return b;
    }

    function showResult() {
      if (item) {
        global.Wardrobe.addItem(item.id);
        const r = global.ItemData.RARITY[item.rarity];
        reveal.innerHTML = `
          <div class="hy-item-card r${item.rarity} big">
            <div class="hy-item-thumb">${global.AvatarRenderer.renderItem(item)}</div>
            <div class="hy-item-stars">${r.stars}</div>
            <div class="hy-item-name">${item.name}</div>
            <div class="hy-item-rarity">${r.name}${item.rarity === 3 ? '!!' : ''}</div>
          </div>
          <div class="hy-get-msg">ゲット！</div>`;
        hint.textContent = '';
        addButton('👗 すぐに きてみる', 'primary', () => {
          global.Wardrobe.equip(item.id);
          close();
          if (global.Closet) global.Closet.open();
        });
        addButton('とじる', '', close);
      } else {
        const msg = rainbow
          ? 'ウルトラレアは ぜんぶ あつめたよ！<br>コンプリート おめでとう！👑'
          : '★1・★2 は ぜんぶ あつめたよ！<br>「てすと」で 100てんを とって<br>にじいろガチャに ちょうせんしよう！';
        reveal.innerHTML = `<div class="hy-complete">${msg}</div>`;
        hint.textContent = '';
        addButton('とじる', 'primary', close);
      }
      global.Effects.celebrate({ rainbow });
    }

    let opened = false;
    function openChest() {
      if (opened) return;
      opened = true;
      hint.textContent = 'ドキドキ…';
      chest.classList.add('shaking');
      setTimeout(() => {
        chest.classList.remove('shaking');
        chest.classList.add('opened');
        overlay.querySelector('.hy-rays').classList.add('show');
        setTimeout(showResult, 450);
      }, 1100);
    }
    chest.addEventListener('click', openChest);

    // キーボードでも あけられるように（Enter / スペース）。タイピングには もらさない
    function onKey(e) {
      e.stopPropagation();
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        if (!opened) openChest();
      } else if (e.key === 'Escape' && actions.children.length) {
        close();
      }
    }
    document.addEventListener('keydown', onKey, true);
  }

  global.Gacha = { open, pick, isOpen: () => isOpen };
})(window);
