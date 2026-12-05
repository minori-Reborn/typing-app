/* ==========================================================
 * items/gacha.js  ―  たからばこ
 * ----------------------------------------------------------
 * Gacha.open('normal',  { stage })  : ふつうの たからばこ
 *     そのステージの ふつうの アイテム15こから ランダム（かぶりあり）。
 *     かぶったら かわりに「キラキラの かけら」✨が 1こ。
 *     ぜんぶ そろったら「コンプリート！」。
 * Gacha.open('rainbow', { stage })  : にじいろの たからばこ
 *     まだ もっていない レアアイテムから ランダム（かぶりなし）。
 * Gacha.open('special', { stage })  : スペシャルコーデ（4こ セット）
 * Gacha.exchange(stage)             : かけら3こで、まだ もっていない ふつうの アイテムを えらんで もらう
 * どれも { onClose } で、とじたときに よばれる 関数を わたせます。
 * きかんげんていの イベントの アイテムも、きかん中は いっしょに 出ます。
 * ========================================================== */
(function (global) {
  'use strict';

  const SHARDS_FOR_ITEM = 3;
  // ふつうの たからばこの 出やすさ（★1 の ほうが 出やすい）
  const WEIGHTS = { 1: 2, 2: 1 };

  const D = () => global.ItemData;
  const W = () => global.Wardrobe;

  function normalPool(stage) {
    return D().itemsOf(stage, 'normal').concat(D().activeEventItems('normal'));
  }
  function rarePool(stage) {
    return D().itemsOf(stage, 'rare').concat(D().activeEventItems('rare'));
  }
  // かけらで もらえる アイテム
  function exchangeable(stage) {
    return normalPool(stage).filter((it) => !W().has(it.id));
  }

  function weightedPick(list) {
    const total = list.reduce((sum, it) => sum + (WEIGHTS[it.rarity] || 1), 0);
    let r = Math.random() * total;
    for (const it of list) {
      r -= WEIGHTS[it.rarity] || 1;
      if (r <= 0) return it;
    }
    return list[list.length - 1];
  }

  // { item, duplicate } / { complete: true }
  function draw(type, stage) {
    if (type === 'normal') {
      const pool = normalPool(stage);
      if (pool.length === 0 || pool.every((it) => W().has(it.id))) return { complete: true };
      const item = weightedPick(pool);
      return { item, duplicate: W().has(item.id) };
    }
    const pool = rarePool(stage).filter((it) => !W().has(it.id));
    if (pool.length === 0) return { complete: true };
    return { item: pool[Math.floor(Math.random() * pool.length)], duplicate: false };
  }

  /* ---------- たからばこの SVG ---------- */
  function chestSvg(type) {
    const rainbow = type === 'rainbow';
    const special = type === 'special';
    const body = rainbow ? 'url(#chest-rb)' : special ? 'url(#chest-sp)' : '#f9a8d4';
    const lid = rainbow ? 'url(#chest-rb)' : special ? 'url(#chest-sp)' : '#f472b6';
    const line = rainbow ? '#a855f7' : special ? '#b45309' : '#db2777';
    return `<svg class="hy-chest-svg" viewBox="0 0 200 170" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="chest-rb" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stop-color="#fda4af"/><stop offset="0.2" stop-color="#fdba74"/><stop offset="0.4" stop-color="#fde68a"/>
          <stop offset="0.6" stop-color="#86efac"/><stop offset="0.8" stop-color="#93c5fd"/><stop offset="1" stop-color="#d8b4fe"/>
        </linearGradient>
        <linearGradient id="chest-sp" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#fef3c7"/><stop offset="0.5" stop-color="#fcd34d"/><stop offset="1" stop-color="#f59e0b"/>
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
        ${special ? '<text x="100" y="66" text-anchor="middle" font-size="22">👑</text>' : ''}
      </g>
    </svg>`;
  }

  function el(html) {
    const t = document.createElement('template');
    t.innerHTML = html.trim();
    return t.content.firstElementChild;
  }

  function itemCard(item, big) {
    const r = D().RARITY[item.rarity];
    return `
      <div class="hy-item-card r${item.rarity} ${big ? 'big' : 'mid'}">
        <div class="hy-item-thumb">${global.AvatarRenderer.renderItem(item, { colors: W().getColors() })}</div>
        <div class="hy-item-stars">${r.stars}</div>
        <div class="hy-item-name">${item.name}</div>
        ${big ? `<div class="hy-item-rarity">${r.name}${item.rarity >= 3 ? '!!' : ''}</div>` : ''}
      </div>`;
  }

  const TITLES = {
    normal: ['🎁 たからばこ 🎁', 'れんしゅう 10もん クリア！ たからばこを あけよう！'],
    rainbow: ['🌈 にじいろの たからばこ 🌈', '100てん まんてん おめでとう！ レアアイテムが 出るよ！'],
    special: ['👑 スペシャルコーデ 👑', 'カギの テスト ごうかく！ とくべつな コーデを プレゼント！']
  };

  let isOpen = false;

  function open(type = 'normal', opts = {}) {
    if (isOpen) return;
    isOpen = true;
    const stage = opts.stage || 1;
    const result = type === 'special'
      ? { items: D().itemsOf(stage, 'special') }
      : draw(type, stage);

    const overlay = el(`
      <div class="hy-overlay open hy-gacha ${type === 'rainbow' ? 'is-rainbow' : ''} ${type === 'special' ? 'is-special' : ''}" role="dialog" aria-modal="true">
        <div class="hy-modal hy-gacha-modal">
          <div class="hy-gacha-title">${TITLES[type][0]}</div>
          <div class="hy-gacha-sub">${TITLES[type][1]}</div>
          <div class="hy-gacha-stage">
            <div class="hy-rays"></div>
            <button class="hy-chest" type="button" aria-label="たからばこを あける">${chestSvg(type)}</button>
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

    function close(afterClose) {
      overlay.classList.remove('open');
      setTimeout(() => overlay.remove(), 250);
      document.removeEventListener('keydown', onKey, true);
      isOpen = false;
      const done = () => { if (opts.onClose) opts.onClose(result); };
      // かけらが 3こ たまったら、こうかんを すすめる
      if (!afterClose && type === 'normal' && W().getShards() >= SHARDS_FOR_ITEM && exchangeable(stage).length) {
        setTimeout(() => exchange(stage, { onClose: done }), 300);
      } else if (afterClose) {
        afterClose(done);
      } else {
        done();
      }
    }

    function addButton(label, cls, fn) {
      const b = el(`<button type="button" class="hy-btn ${cls}">${label}</button>`);
      b.addEventListener('click', fn);
      actions.appendChild(b);
    }

    function showResult() {
      hint.textContent = '';
      const tall = () => overlay.querySelector('.hy-gacha-stage').classList.add('tall');
      if (type === 'special') {
        tall();
        result.items.forEach((it) => W().addItem(it.id));
        reveal.innerHTML = `<div class="hy-set-grid">${result.items.map((it) => itemCard(it, false)).join('')}</div>
          <div class="hy-get-msg">4こ ゲット！</div>`;
        addButton('👗 すぐに きてみる', 'primary', () => {
          result.items.forEach((it) => W().equip(it.id));
          close((done) => { if (global.Closet) global.Closet.open(); done(); });
        });
        addButton('とじる', '', () => close());
      } else if (result.complete) {
        const msg = type === 'rainbow'
          ? `🎉 コンプリート！<br>ステージ${stage}の レアアイテムは<br>ぜんぶ あつめたよ！`
          : `🎉 コンプリート！<br>ステージ${stage}の ふつうの アイテムは<br>ぜんぶ あつめたよ！`;
        reveal.innerHTML = `<div class="hy-complete">${msg}</div>`;
        addButton('とじる', 'primary', () => close());
      } else if (result.duplicate) {
        W().addShards(1);
        tall();
        reveal.innerHTML = `${itemCard(result.item, true)}
          <div class="hy-shard-msg">もう もってるよ！<br>かわりに <b>✨キラキラの かけら</b> +1<br><small>（いま ${W().getShards()}こ。${SHARDS_FOR_ITEM}こで アイテムと こうかん）</small></div>`;
        addButton('とじる', 'primary', () => close());
      } else {
        W().addItem(result.item.id);
        reveal.innerHTML = `${itemCard(result.item, true)}<div class="hy-get-msg">ゲット！</div>`;
        addButton('👗 すぐに きてみる', 'primary', () => {
          W().equip(result.item.id);
          close((done) => { if (global.Closet) global.Closet.open(); done(); });
        });
        addButton('とじる', '', () => close());
      }
      global.Effects.celebrate({ rainbow: type !== 'normal' });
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

  /* ---------- かけらで こうかん ---------- */
  function exchange(stage, opts = {}) {
    const list = exchangeable(stage);
    const UI = global.UI;
    const finish = () => { if (opts.onClose) opts.onClose(); };
    if (W().getShards() < SHARDS_FOR_ITEM || !list.length) {
      UI.toast(list.length ? `✨ かけらが ${SHARDS_FOR_ITEM}こ たまったら こうかんできるよ` : 'もう ぜんぶ もっているよ！');
      finish();
      return;
    }
    const d = UI.dialog({
      title: '✨ キラキラの かけらで こうかん',
      className: 'hy-exchange',
      html: `<div class="hy-confirm-msg">かけらが ${W().getShards()}こ あるよ！<br>${SHARDS_FOR_ITEM}こで すきな アイテムを 1つ もらえるよ。えらんでね</div>
        <div class="hy-item-grid">${list.map((it) => `<button type="button" class="hy-item-card r${it.rarity}" data-id="${it.id}">
          <div class="hy-item-thumb">${global.AvatarRenderer.renderItem(it, { colors: W().getColors() })}</div>
          <div class="hy-item-stars">${D().RARITY[it.rarity].stars}</div><div class="hy-item-name">${it.name}</div></button>`).join('')}</div>`,
      buttons: [{ label: 'あとで', value: null }],
      onClose: () => finish()
    });
    d.body.addEventListener('click', async (e) => {
      const card = e.target.closest('[data-id]');
      if (!card) return;
      const item = D().byId(card.dataset.id);
      if (!(await UI.confirm(`「${item.name}」に する？<br><small>かけらを ${SHARDS_FOR_ITEM}こ つかうよ</small>`, { okLabel: 'これに する' }))) return;
      W().addShards(-SHARDS_FOR_ITEM);
      W().addItem(item.id);
      global.Effects.celebrate({});
      UI.toast(`🎉「${item.name}」を もらったよ！`);
      d.close();
    });
  }

  global.Gacha = { open, exchange, draw, exchangeable, SHARDS_FOR_ITEM, isOpen: () => isOpen };
})(window);
