/* ==========================================================
 * items/closet.js  ―  きせかえルーム ＆ 小さいアバター
 * ----------------------------------------------------------
 * Closet.open()              : きせかえルームを ひらく
 * Closet.mountMini(element)  : タイピング画面に 小さいアバターを出す
 *
 * スマホの はば（680px いか）では、上の 小さい キャラを タップすると
 * キャラを 画面いっぱいに 大きく 見せる（PC では なにも おきない）
 * ========================================================== */
(function (global) {
  'use strict';

  const { ITEMS, RARITY, SLOTS } = global.ItemData;
  let overlay = null;
  let view = 'front';
  let zoom = null;
  const PHONE = '(max-width: 680px)';
  const isPhone = () => !!(global.matchMedia && global.matchMedia(PHONE).matches);

  function build() {
    overlay = document.createElement('div');
    overlay.className = 'hy-overlay hy-closet';
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-modal', 'true');
    overlay.innerHTML = `
      <div class="hy-modal hy-closet-modal">
        <button type="button" class="hy-close" aria-label="とじる">✕</button>
        <div class="hy-closet-title">👗 きせかえルーム 👗</div>
        <div class="hy-closet-body">
          <div class="hy-closet-left">
            <div class="hy-stage"><div class="hy-stage-avatar"></div></div>
            <div class="hy-view-toggle">
              <button type="button" class="hy-btn small" data-view="front">🙂 まえ</button>
              <button type="button" class="hy-btn small" data-view="back">🔄 うしろ</button>
            </div>
            <button type="button" class="hy-btn small ghost hy-undress">ぜんぶ ぬぐ</button>
            <div class="hy-colors"></div>
          </div>
          <div class="hy-closet-right">
            <div class="hy-count"></div>
            <div class="hy-item-grid-wrap"></div>
          </div>
        </div>
      </div>
      <div class="hy-zoom" aria-hidden="true">
        <div class="hy-zoom-sparkles"></div>
        <button type="button" class="hy-zoom-avatar" aria-label="とじる"></button>
        <div class="hy-zoom-bar">
          <div class="hy-view-toggle">
            <button type="button" class="hy-btn small" data-view="front">🙂 まえ</button>
            <button type="button" class="hy-btn small" data-view="back">🔄 うしろ</button>
          </div>
          <button type="button" class="hy-btn small primary hy-zoom-close">とじる</button>
        </div>
      </div>`;
    document.body.appendChild(overlay);
    zoom = overlay.querySelector('.hy-zoom');

    // スマホ：小さい キャラを タップ → 大きく 見る
    overlay.querySelector('.hy-stage').addEventListener('click', () => { if (isPhone()) openZoom(); });
    zoom.querySelector('.hy-zoom-avatar').addEventListener('click', closeZoom);
    zoom.querySelector('.hy-zoom-close').addEventListener('click', closeZoom);
    // PC の はばに なったら（スマホを よこに した ときなど）大きい 見せかたは やめる
    if (global.matchMedia) {
      const mq = global.matchMedia(PHONE);
      const onChange = () => { if (!mq.matches) closeZoom(); };
      if (mq.addEventListener) mq.addEventListener('change', onChange); else if (mq.addListener) mq.addListener(onChange);
    }

    overlay.querySelector('.hy-close').addEventListener('click', close);
    overlay.addEventListener('click', (e) => { if (e.target === overlay) close(); });
    overlay.querySelectorAll('[data-view]').forEach((b) =>
      b.addEventListener('click', () => { view = b.dataset.view; renderStage(); }));
    overlay.querySelector('.hy-undress').addEventListener('click', () => global.Wardrobe.unequipAll());

    // アイテムを タップ → その場で きがえ
    overlay.querySelector('.hy-item-grid-wrap').addEventListener('click', (e) => {
      const card = e.target.closest('.hy-item-card');
      if (!card) return;
      const id = card.dataset.id;
      const item = global.ItemData.byId(id);
      // もっていない アイテムは、もらいかたを おしえる
      if (card.classList.contains('locked')) {
        if (item && global.UI) global.UI.toast('🔒 ' + global.ItemData.howToGet(item), 3500);
        return;
      }
      global.Wardrobe.toggle(id);
      // せなかのアイテムを着たら、うしろ姿で見せてあげる
      if (item && item.slot === 'back' && global.Wardrobe.isEquipped(id)) view = 'back';
      if (item && item.slot === 'face' && global.Wardrobe.isEquipped(id)) view = 'front';
      renderStage();
    });

    // キャラの 色を えらぶ
    overlay.querySelector('.hy-colors').addEventListener('click', (e) => {
      const b = e.target.closest('[data-part]');
      if (!b) return;
      const opt = global.ItemData.colorOption(b.dataset.part, b.dataset.color);
      if (b.classList.contains('locked')) {
        const t = global.ItemData.COLOR_PARTS[opt.part].test;
        if (global.UI) global.UI.toast(`🔒 ステージ${opt.stage}の 日本語テスト${t}で 100てんを とると つかえるよ`, 3500);
        return;
      }
      global.Wardrobe.setColor(b.dataset.part, b.dataset.color);
    });

    global.Wardrobe.subscribe(() => { if (overlay.classList.contains('open')) refresh(); });
  }

  function renderStage() {
    const svg = global.AvatarRenderer.render(global.Wardrobe.getEquipped(), view, { colors: global.Wardrobe.getColors() });
    overlay.querySelector('.hy-stage-avatar').innerHTML = svg;
    if (isZoomOpen()) zoom.querySelector('.hy-zoom-avatar').innerHTML = svg;
    overlay.querySelectorAll('[data-view]').forEach((b) =>
      b.classList.toggle('active', b.dataset.view === view));
  }

  function cardHtml(item, owned) {
    const has = owned.includes(item.id);
    const on = global.Wardrobe.isEquipped(item.id);
    const r = RARITY[item.rarity];
    const colors = global.Wardrobe.getColors();
    const mark = item.event ? '🎉' : `ステージ${item.stage}`;
    return `
        <button type="button" class="hy-item-card r${item.rarity} ${has ? '' : 'locked'} ${on ? 'equipped' : ''}"
          data-id="${item.id}" title="${has ? item.name : 'まだ もっていないよ（タップで もらいかた）'}">
          ${on ? '<span class="hy-badge">きてる</span>' : ''}
          ${has ? '' : '<span class="hy-lock">🔒</span>'}
          <div class="hy-item-thumb">${global.AvatarRenderer.renderItem(item, { colors })}</div>
          <div class="hy-item-stars">${r.stars}</div>
          <div class="hy-item-name">${has ? item.name : '？？？'}</div>
          <div class="hy-item-slot">${SLOTS[item.slot]}</div>
          <span class="hy-stage-mark">${mark}</span>
        </button>`;
  }

  // ステージごとに まとめて ならべる（イベントの アイテムは さいごに）
  function groups() {
    const stages = [...new Set(ITEMS.filter((it) => !it.event).map((it) => it.stage))].sort((a, b) => a - b);
    const list = stages.map((st) => ({ title: `ステージ${st}`, items: global.ItemData.itemsOf(st) }));
    const ev = ITEMS.filter((it) => it.event);
    if (ev.length) list.push({ title: '🎉 イベント', items: ev });
    return list;
  }

  function renderGrid() {
    const owned = global.Wardrobe.getOwned();
    const total = ITEMS.length;
    const have = ITEMS.filter((it) => owned.includes(it.id)).length;
    overlay.querySelector('.hy-count').innerHTML =
      `🎀 あつめた アイテム： <b>${have}</b> / ${total}　<span class="hy-shards">✨ かけら ${global.Wardrobe.getShards()}こ</span>`;
    overlay.querySelector('.hy-item-grid-wrap').innerHTML = groups().map((g) => {
      const n = g.items.filter((it) => owned.includes(it.id)).length;
      const sorted = g.items.slice().sort((a, b) => a.rarity - b.rarity);
      return `<div class="hy-group-title">${g.title} <small>${n} / ${g.items.length}</small></div>
        <div class="hy-item-grid">${sorted.map((it) => cardHtml(it, owned)).join('')}</div>`;
    }).join('');
  }

  // かみ・め・はだの 色
  function renderColors() {
    const { COLOR_PARTS, COLOR_OPTIONS } = global.ItemData;
    const cur = global.Wardrobe.getColors();
    const unlocked = global.Wardrobe.getUnlockedColors();
    const key = { hair: 'hair', eye: 'eye', skin: 'skin' };
    overlay.querySelector('.hy-colors').innerHTML = '<div class="hy-colors-title">🎨 キャラの 色</div>' +
      Object.entries(COLOR_PARTS).map(([part, info]) => {
        const opts = COLOR_OPTIONS.filter((o) => o.part === part);
        return `<div class="hy-color-row"><span class="hy-color-name">${info.name}</span>${opts.map((o) => {
          const open = o.id === 'default' || unlocked.includes(o.id);
          const on = (cur[part] || 'default') === o.id;
          return `<button type="button" class="hy-swatch ${open ? '' : 'locked'} ${on ? 'on' : ''}" data-part="${part}" data-color="${o.id}"
            title="${open ? o.name : 'まだ つかえないよ'}" style="--c:${o.c[key[part]]}">${open ? '' : '🔒'}</button>`;
        }).join('')}</div>`;
      }).join('');
  }

  /* ---------- 大きく 見る（スマホだけ） ---------- */
  const SPARKS = ['✨', '⭐', '💖', '✨', '🌟', '💗', '✨', '⭐', '💫', '✨', '💖', '🌟'];
  function sparklesHtml() {
    // 画面の ふちに ちらばらせる（まん中の キャラには かぶせない）
    return SPARKS.map((c, i) => {
      const left = i % 2 ? 72 + Math.random() * 22 : 4 + Math.random() * 22;
      const top = 6 + (i / SPARKS.length) * 70 + Math.random() * 6;
      const size = 16 + Math.round(Math.random() * 14);
      const delay = (Math.random() * 1.6).toFixed(2);
      return `<span style="left:${left.toFixed(1)}%;top:${top.toFixed(1)}%;font-size:${size}px;animation-delay:${delay}s">${c}</span>`;
    }).join('');
  }
  function isZoomOpen() { return !!zoom && zoom.classList.contains('open'); }
  function openZoom() {
    zoom.querySelector('.hy-zoom-sparkles').innerHTML = sparklesHtml();
    zoom.classList.add('open');
    zoom.setAttribute('aria-hidden', 'false');
    renderStage();
    zoom.querySelector('.hy-zoom-close').focus({ preventScroll: true });
  }
  function closeZoom() {
    if (!isZoomOpen()) return;
    zoom.classList.remove('open');
    zoom.setAttribute('aria-hidden', 'true');
    zoom.querySelector('.hy-zoom-avatar').innerHTML = '';
    zoom.querySelector('.hy-zoom-sparkles').innerHTML = '';
  }

  function refresh() {
    renderStage();
    renderColors();
    renderGrid();
  }

  function open() {
    if (!overlay) build();
    view = 'front';
    refresh();
    overlay.classList.add('open');
  }

  function close() {
    closeZoom();
    if (overlay) overlay.classList.remove('open');
  }

  function isOpen() { return !!overlay && overlay.classList.contains('open'); }

  // ESC で とじる。きせかえ中は タイピングに キーを わたさない
  document.addEventListener('keydown', (e) => {
    if (!isOpen()) return;
    e.stopPropagation();
    if (e.key === 'Escape') { if (isZoomOpen()) closeZoom(); else close(); }
  }, true);

  /* ---------- タイピング画面の 小さいアバター ---------- */
  function mountMini(container) {
    const draw = () => {
      container.innerHTML = global.AvatarRenderer.render(global.Wardrobe.getEquipped(), 'front', { className: 'hy-mini-svg', colors: global.Wardrobe.getColors() });
    };
    draw();
    global.Wardrobe.subscribe(draw);
    container.addEventListener('click', open);
  }

  global.Closet = { open, close, isOpen, mountMini };
})(window);
