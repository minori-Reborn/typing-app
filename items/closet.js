/* ==========================================================
 * items/closet.js  ―  きせかえルーム ＆ 小さいアバター
 * ----------------------------------------------------------
 * Closet.open()              : きせかえルームを ひらく
 * Closet.mountMini(element)  : タイピング画面に 小さいアバターを出す
 * ========================================================== */
(function (global) {
  'use strict';

  const { ITEMS, RARITY, SLOTS } = global.ItemData;
  let overlay = null;
  let view = 'front';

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
          </div>
          <div class="hy-closet-right">
            <div class="hy-count"></div>
            <div class="hy-item-grid-wrap"></div>
          </div>
        </div>
      </div>`;
    document.body.appendChild(overlay);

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

    global.Wardrobe.subscribe(() => { if (overlay.classList.contains('open')) refresh(); });
  }

  function renderStage() {
    overlay.querySelector('.hy-stage-avatar').innerHTML =
      global.AvatarRenderer.render(global.Wardrobe.getEquipped(), view, { colors: global.Wardrobe.getColors() });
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

  function refresh() {
    renderStage();
    renderGrid();
  }

  function open() {
    if (!overlay) build();
    view = 'front';
    refresh();
    overlay.classList.add('open');
  }

  function close() {
    if (overlay) overlay.classList.remove('open');
  }

  function isOpen() { return !!overlay && overlay.classList.contains('open'); }

  // ESC で とじる。きせかえ中は タイピングに キーを わたさない
  document.addEventListener('keydown', (e) => {
    if (!isOpen()) return;
    e.stopPropagation();
    if (e.key === 'Escape') close();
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
