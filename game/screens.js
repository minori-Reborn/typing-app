/* ==========================================================
 * game/screens.js  ―  「だれが あそぶ？」がめん
 * ----------------------------------------------------------
 * Screens.showPlayers() : プレイヤーを えらぶ がめんを 出す
 * Screens.onLogin(fn)   : あいことばが あって、あそびはじめる ときに よばれる
 * ========================================================== */
(function (global) {
  'use strict';

  const { UI, Store, Admin } = global;
  let root = null;
  let loginHandler = () => {};

  function avatarOf(p) {
    return global.AvatarRenderer.render(p.equipped, 'front', { colors: p.colors });
  }

  function build() {
    root = UI.el(`
      <div class="hy-overlay hy-screen hy-players" role="dialog" aria-modal="true">
        <div class="hy-modal hy-screen-modal">
          <div class="hy-screen-title">🌈 だれが あそぶ？ 🌈</div>
          <div class="hy-player-grid"></div>
          <div class="hy-screen-foot">
            <button type="button" class="hy-btn small" data-act="showcase">👀 みんなのコーデ</button>
            <button type="button" class="hy-gear" aria-label="おとなの メニュー（ながおし）">⚙️</button>
          </div>
        </div>
      </div>`);
    document.body.appendChild(root);
    Admin.attachLongPress(root.querySelector('.hy-gear'));
    root.querySelector('[data-act="showcase"]').addEventListener('click', () => {
      if (global.Showcase) global.Showcase.open();
    });
    root.querySelector('.hy-player-grid').addEventListener('click', (e) => {
      const card = e.target.closest('[data-id], [data-add]');
      if (!card) return;
      if (card.dataset.add !== undefined) addPlayer();
      else login(Store.get(card.dataset.id));
    });
    Store.subscribe(() => { if (isOpen()) render(); });
  }

  function render() {
    const players = Store.players();
    root.querySelector('[data-act="showcase"]').style.display = global.Showcase ? '' : 'none';
    const grid = root.querySelector('.hy-player-grid');
    grid.innerHTML = players.map((p) => `
      <button type="button" class="hy-player-card" data-id="${p.id}">
        <div class="hy-player-avatar">${avatarOf(p)}</div>
        <div class="hy-player-name">${UI.esc(p.name)}</div>
        <div class="hy-player-sub">${p.pass ? '🔐' : '🆕 あいことばを きめよう'}</div>
      </button>`).join('') +
      (players.length < Store.MAX_PLAYERS
        ? `<button type="button" class="hy-player-card add" data-add>
             <div class="hy-player-plus">＋</div>
             <div class="hy-player-name">ついか する</div>
             <div class="hy-player-sub">あと ${Store.MAX_PLAYERS - players.length}人</div>
           </button>`
        : '');
  }

  function isOpen() { return !!root && root.classList.contains('open'); }

  function showPlayers() {
    if (!root) build();
    Store.logout();
    render();
    root.classList.add('open');
  }

  function hide() { if (root) root.classList.remove('open'); }

  /* ---------- あいことばを 入れて はじめる ---------- */
  async function login(p) {
    if (!p) return;
    if (!p.pass) {
      // はじめて（または おとなが リセットした あと）は あいことばを きめる
      const pass = await UI.picturePass({ mode: 'set', name: p.name });
      if (!pass) return;
      Store.setPassword(p.id, pass);
      await UI.alert('あいことばを きめたよ！<br>つぎから この 絵を じゅんばんに おしてね', { title: '🔐 OK！' });
    } else {
      const ok = await UI.picturePass({ mode: 'enter', name: p.name, check: (pass) => Store.checkPassword(p.id, pass) });
      if (!ok) return;
    }
    Store.setCurrent(p.id);
    hide();
    loginHandler(Store.current());
  }

  /* ---------- プレイヤーを ついか ---------- */
  function addPlayer() {
    if (Store.players().length >= Store.MAX_PLAYERS) return;
    const d = UI.dialog({
      title: '＋ プレイヤーを ついか',
      className: 'hy-add',
      html: `
        <div class="hy-confirm-msg">名前を 入れてね（8もじ まで）</div>
        <input type="text" class="hy-name-input" maxlength="8" placeholder="なまえ" autocomplete="off">
        <div class="hy-pass-err"></div>`,
      buttons: [
        { label: 'やめる', value: null },
        {
          label: 'つぎへ ▶', cls: 'primary',
          onClick: async (close) => {
            const input = d.root.querySelector('.hy-name-input');
            const name = input.value.trim();
            if (!name) {
              d.root.querySelector('.hy-pass-err').textContent = '名前を 入れてね';
              UI.shake(input);
              return;
            }
            close();
            const pass = await UI.picturePass({ mode: 'set', name });
            if (!pass) return;
            const p = Store.addPlayer(name, pass);
            if (!p) return;
            await UI.alert(`<b>${UI.esc(name)}</b>さん、ようこそ！<br>あいことばを わすれないでね`, { title: '🎉 できたよ！' });
            Store.setCurrent(p.id);
            hide();
            loginHandler(Store.current());
          }
        }
      ]
    });
    const input = d.root.querySelector('.hy-name-input');
    setTimeout(() => input.focus(), 50);
    input.addEventListener('keydown', (e) => {
      e.stopPropagation();
      if (e.key === 'Enter') d.root.querySelector('.hy-dialog-actions .primary').click();
    });
  }

  global.Screens = {
    showPlayers,
    hidePlayers: hide,
    isPlayersOpen: isOpen,
    onLogin(fn) { loginHandler = fn; }
  };
})(window);
