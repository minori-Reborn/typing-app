/* ==========================================================
 * game/admin.js  ―  おとなの メニューと バックアップ
 * ----------------------------------------------------------
 * ⚙️ ボタンを ながおし → 4けたの 番号 → おとなの メニュー
 *   ・プレイヤーを けす
 *   ・プレイヤーの きろくを リセット
 *   ・プレイヤーの あいことばを リセット（わすれたとき）
 *   ・きろくの バックアップ（typing-backup-日づけ.json）
 *   ・ファイルから きろくを もどす
 * 子どもは この メニューを ひらけないので、けしたり リセットしたり できない。
 * ========================================================== */
(function (global) {
  'use strict';

  const { UI, Store } = global;
  const HOLD_MS = 1200; // ながおしの 時間
  let onChange = () => {};

  /* ---------- 番号の かくにん ---------- */
  // はじめて ひらくときは 番号を きめる。正しく 入れたら true
  async function requirePin(message = 'おうちの人が 4けたの 番号を 入れてください') {
    if (!Store.hasAdminPin()) {
      const pin = await UI.pinPad({
        title: '🔢 番号を きめる',
        mode: 'set',
        message: 'おとなの メニューを ひらく<br>4けたの 番号を きめてください<br><small>（子どもには ないしょに してください）</small>'
      });
      if (!pin) return false;
      Store.setAdminPin(pin);
      UI.toast('番号を きめました');
      return true;
    }
    const pin = await UI.pinPad({ title: '🔢 おとなの 番号', message, check: (p) => Store.checkAdminPin(p) });
    return !!pin;
  }

  /* ---------- ⚙️ ボタンの ながおし ---------- */
  function attachLongPress(button) {
    let timer = null;
    let fired = false;
    const start = (e) => {
      if (e.button !== undefined && e.button !== 0) return;
      fired = false;
      button.classList.add('holding');
      timer = setTimeout(() => {
        fired = true;
        button.classList.remove('holding');
        open();
      }, HOLD_MS);
    };
    const cancel = () => {
      clearTimeout(timer);
      button.classList.remove('holding');
    };
    button.addEventListener('pointerdown', start);
    ['pointerup', 'pointerleave', 'pointercancel'].forEach((ev) => button.addEventListener(ev, cancel));
    button.addEventListener('contextmenu', (e) => e.preventDefault());
    button.addEventListener('click', () => {
      if (!fired) UI.toast('⚙️ おうちの人は ボタンを <b>ながおし</b> してね');
    });
  }

  /* ---------- バックアップ ---------- */
  function dateStr(d = new Date()) {
    const z = (n) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}`;
  }

  function backupFileName() { return `typing-backup-${dateStr()}.json`; }

  function downloadBackup() {
    const blob = new Blob([JSON.stringify(Store.exportData(), null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = backupFileName();
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
    UI.toast(`💾 「${backupFileName()}」を ほぞんしました`);
  }

  function pickFile() {
    return new Promise((resolve) => {
      const input = document.createElement('input');
      input.type = 'file';
      input.accept = '.json,application/json';
      input.addEventListener('change', () => resolve(input.files && input.files[0] ? input.files[0] : null));
      input.click();
    });
  }

  async function restoreFromFile(file) {
    let obj = null;
    try { obj = JSON.parse(await file.text()); } catch (e) { obj = null; }
    const data = obj && (obj.app === 'hiyori-typing' ? obj.data : obj);
    if (!data || !Array.isArray(data.players)) {
      await UI.alert('この ファイルは つかえません。<br>バックアップの ファイル（typing-backup-…json）を えらんでください。');
      return false;
    }
    const names = data.players.map((p) => UI.esc(p.name)).join('、') || '（なし）';
    const ok = await UI.confirm(
      `<b>いまの きろくは 上書きされます。</b><br>ほんとうに もどしますか？<br><small>ファイルの プレイヤー：${names}</small>`,
      { okLabel: 'もどす', danger: true });
    if (!ok) return false;
    Store.importData(obj);
    await UI.alert('きろくを もどしました！');
    onChange('restore');
    return true;
  }

  /* ---------- おとなの メニュー ---------- */
  async function open() {
    if (!(await requirePin())) return;
    showMenu();
  }

  function showMenu() {
    const d = UI.dialog({ title: '⚙️ おとなの メニュー', className: 'hy-admin', closable: true, html: '' });
    const render = () => {
      const players = Store.players();
      d.body.innerHTML = `
        <div class="hy-admin-sec">
          <div class="hy-admin-h">👤 プレイヤー（${players.length} / ${Store.MAX_PLAYERS}人）</div>
          ${players.length ? players.map((p) => `
            <div class="hy-admin-row" data-id="${p.id}">
              <div class="hy-admin-name">${UI.esc(p.name)}<small>アイテム ${p.owned.length}こ</small></div>
              <div class="hy-admin-btns">
                <button type="button" class="hy-btn small" data-act="pass">🔐 あいことばを リセット</button>
                <button type="button" class="hy-btn small" data-act="reset">🔄 きろくを リセット</button>
                <button type="button" class="hy-btn small danger" data-act="delete">🗑 けす</button>
              </div>
            </div>`).join('') : '<div class="hy-admin-empty">まだ プレイヤーが いません</div>'}
        </div>
        <div class="hy-admin-sec">
          <div class="hy-admin-h">💾 きろくの バックアップ</div>
          <div class="hy-admin-note">ぜんぶの プレイヤーの きろくを ファイルに ほぞんします。</div>
          <div class="hy-admin-btns">
            <button type="button" class="hy-btn small primary" data-act="backup">💾 ファイルに ほぞん</button>
            <button type="button" class="hy-btn small" data-act="restore">📂 ファイルから もどす</button>
          </div>
        </div>
        <div class="hy-admin-sec">
          <div class="hy-admin-btns">
            <button type="button" class="hy-btn small ghost" data-act="pin">🔢 番号を かえる</button>
          </div>
        </div>`;
    };
    render();

    d.body.addEventListener('click', async (e) => {
      const b = e.target.closest('button[data-act]');
      if (!b) return;
      const row = b.closest('[data-id]');
      const p = row ? Store.get(row.dataset.id) : null;
      const name = p ? `<b>${UI.esc(p.name)}</b>` : '';
      switch (b.dataset.act) {
        case 'delete':
          if (await UI.confirm(`${name}を ほんとうに けしますか？<br><small>きろくも ぜんぶ なくなります</small>`, { okLabel: 'けす', danger: true })) {
            Store.deletePlayer(p.id);
            onChange('delete', p.id);
          }
          break;
        case 'reset':
          if (await UI.confirm(`${name}の きろくを ほんとうに けしますか？<br><small>あつめた アイテム・キャラの 色・キラキラの かけら・テストの ⭐・ステージの すすみぐあいが なくなります</small>`, { okLabel: 'けす', danger: true })) {
            Store.resetRecords(p.id);
            onChange('reset', p.id);
          }
          break;
        case 'pass':
          if (await UI.confirm(`${name}の あいことばを ほんとうに けしますか？<br><small>つぎに あそぶときに、あたらしい あいことばを きめます</small>`, { okLabel: 'けす', danger: true })) {
            Store.resetPassword(p.id);
            onChange('pass', p.id);
            UI.toast('あいことばを けしました');
          }
          break;
        case 'backup':
          downloadBackup();
          break;
        case 'restore': {
          const file = await pickFile();
          if (file && (await restoreFromFile(file))) d.close();
          break;
        }
        case 'pin': {
          const pin = await UI.pinPad({ title: '🔢 あたらしい 番号', mode: 'set', message: 'あたらしい 4けたの 番号を 入れてください' });
          if (pin) { Store.setAdminPin(pin); UI.toast('番号を かえました'); }
          break;
        }
      }
      render();
    });
  }

  /* ---------- カギの テストに ごうかくした あと ---------- */
  function askBackupAfterKey() {
    return new Promise((resolve) => {
      UI.dialog({
        title: '💾 きろくを ほぞんしよう',
        className: 'hy-confirm',
        html: '<div class="hy-confirm-msg">🎉 ごうかく おめでとう！<br><b>おうちの人に きろくを ほぞんしてもらおう！</b></div>',
        buttons: [
          { label: 'あとで', value: false },
          {
            label: '💾 ほぞんする', cls: 'primary',
            onClick: async (close) => {
              if (await requirePin('きろくを ほぞんします。<br>おうちの人が 4けたの 番号を 入れてください')) {
                downloadBackup();
                close(true);
              }
            }
          }
        ],
        onClose: (v) => resolve(!!v)
      });
    });
  }

  global.Admin = {
    open,
    attachLongPress,
    requirePin,
    downloadBackup,
    restoreFromFile,
    backupFileName,
    askBackupAfterKey,
    setOnChange(fn) { onChange = fn; }
  };
})(window);
