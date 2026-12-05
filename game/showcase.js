/* ==========================================================
 * game/showcase.js  ―  みんなのコーデ
 * ----------------------------------------------------------
 * Showcase.open() : みんなの いまの コーデを ならべて 見せる（見るだけ）
 *   あいことばは いらない。きているものを タップすると、
 *   いまの プレイヤーが もっていない ものなら もらいかたを おしえる。
 * ========================================================== */
(function (global) {
  'use strict';

  const { UI, Store, Stages, ItemData, AvatarRenderer } = global;
  const EIKEN = '<ruby>英<rt>えい</rt></ruby><ruby>検<rt>けん</rt></ruby>';
  let root = null;

  function build() {
    root = UI.el(`
      <div class="hy-overlay hy-screen hy-showcase" role="dialog" aria-modal="true">
        <div class="hy-modal hy-screen-modal">
          <button type="button" class="hy-close" aria-label="とじる">✕</button>
          <div class="hy-screen-title">👀 みんなのコーデ</div>
          <div class="hy-sc-note">きているものを タップすると、もらいかたが わかるよ</div>
          <div class="hy-show-grid"></div>
        </div>
      </div>`);
    document.body.appendChild(root);
    root.querySelector('.hy-close').addEventListener('click', close);
    root.querySelector('.hy-show-grid').addEventListener('click', (e) => {
      const b = e.target.closest('[data-item]');
      if (!b) return;
      const item = ItemData.byId(b.dataset.item);
      if (!item) return;
      const me = Store.current();
      if (me && me.owned.includes(item.id)) UI.toast(`🎀「${item.name}」は もう もっているよ！`);
      else UI.toast(`「${item.name}」… ${ItemData.howToGet(item)}`, 4000);
    });
    document.addEventListener('keydown', (e) => {
      if (!isOpen()) return;
      e.stopPropagation();
      if (e.key === 'Escape') close();
    }, true);
  }

  function card(p) {
    const st = Stages.get(p.stage) || Stages.all()[0];
    const owned = p.owned.filter((id) => ItemData.byId(id)).length;
    const wearing = Object.values(p.equipped).map(ItemData.byId).filter(Boolean);
    return `<div class="hy-show-card">
      <div class="hy-show-avatar">${AvatarRenderer.render(p.equipped, 'front', { colors: p.colors })}</div>
      <div class="hy-player-name">${UI.esc(p.name)}</div>
      <div class="hy-show-sub">📚 ${st ? st.title : ''}（${EIKEN}${st ? st.level : ''}）</div>
      <div class="hy-show-sub">🎀 アイテム ${owned} / ${ItemData.ITEMS.length}</div>
      <div class="hy-show-items">${wearing.map((it) => `<button type="button" class="hy-item-card r${it.rarity} hy-show-item" data-item="${it.id}" title="${it.name}">
        <div class="hy-item-thumb">${AvatarRenderer.renderItem(it, { colors: p.colors })}</div></button>`).join('') || '<span class="hy-show-none">まだ なにも きていないよ</span>'}</div>
    </div>`;
  }

  function open() {
    if (!root) build();
    const players = Store.players();
    root.querySelector('.hy-show-grid').innerHTML = players.length
      ? players.map(card).join('')
      : '<div class="hy-show-none">まだ だれも いないよ</div>';
    root.classList.add('open');
  }
  function close() { if (root) root.classList.remove('open'); }
  function isOpen() { return !!root && root.classList.contains('open'); }

  global.Showcase = { open, close, isOpen };
})(window);
