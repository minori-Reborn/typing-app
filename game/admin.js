/* ==========================================================
 * game/admin.js  ―  おとなの メニューと バックアップ
 * ----------------------------------------------------------
 * ⚙️ ボタンを ながおし → 4けたの 番号 → おとなの メニュー
 *   ・プレイヤーを けす
 *   ・プレイヤーの きろくを リセット
 *   ・プレイヤーの あいことばを リセット（わすれたとき）
 *   ・きろくの バックアップ
 *       ぜんいん まとめて … typing-backup-日づけ.json（おとなの 番号も 入る）
 *       1人ずつ         … typing-backup-名前-日づけ.json（おとなの 番号は 入らない）
 *   ・ファイルから きろくを もどす
 *       ファイルに 入っている プレイヤーだけ もどす（ほかの 子の きろくは そのまま）。
 *       同じ プレイヤーが いれば「上書きしますか？」、いなければ ついか（6人まで）。
 *       おとなの 番号は もどさない（いまの 番号の まま）。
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

  // ファイル名に つかえない もじは「_」に する
  const safeName = (name) => String(name).replace(/[\\/:*?"<>|\s]+/g, '_').replace(/^\.+/, '') || 'player';

  // playerId を わたすと、その人の ぶん だけ
  function backupFileName(playerId) {
    const p = playerId ? Store.get(playerId) : null;
    return p ? `typing-backup-${safeName(p.name)}-${dateStr()}.json` : `typing-backup-${dateStr()}.json`;
  }

  // playerId なし：ぜんいん まとめて／あり：その人だけ
  function downloadBackup(playerId) {
    const data = playerId ? Store.exportPlayer(playerId) : Store.exportData();
    if (!data) return;
    const name = backupFileName(playerId);
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
    UI.toast(`💾 「${UI.esc(name)}」を ほぞんしました`);
  }

  // 「ぜんいん まとめて」か「1人ずつ」かを えらんで ほぞん
  function chooseBackup() {
    const players = Store.players();
    if (!players.length) { UI.toast('まだ プレイヤーが いません'); return Promise.resolve(false); }
    return new Promise((resolve) => {
      const d = UI.dialog({
        title: '💾 ファイルに ほぞん',
        className: 'hy-confirm hy-backup-choose',
        closable: true,
        html: `<div class="hy-confirm-msg">どの きろくを ほぞんしますか？</div>
          <div class="hy-backup-list">
            <button type="button" class="hy-btn primary" data-all>👪 ぜんいん まとめて</button>
            <div class="hy-admin-note">1人ずつ：</div>
            ${players.map((p) => `<button type="button" class="hy-btn small" data-id="${p.id}">👤 ${UI.esc(p.name)} だけ</button>`).join('')}
          </div>`,
        onClose: (v) => resolve(!!v)
      });
      d.body.addEventListener('click', (e) => {
        const b = e.target.closest('button');
        if (!b) return;
        if (b.dataset.all !== undefined) downloadBackup();
        else if (b.dataset.id) downloadBackup(b.dataset.id);
        else return;
        d.close(true);
      });
    });
  }

  // iPhone・iPad（WebKit）か。iPad は Mac の ふりを するので、タッチの 数でも 見る
  const isIOS = () => /iPad|iPhone|iPod/.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

  // ファイルを えらぶ。えらんだら File、やめたら null
  //  - input を ページに 見えない かたちで 入れてから click()（入れないと iPhone で ひらかない ことが ある）
  //  - iPhone では accept を つけない（.json が 灰色に なって えらべない ことが ある）。
  //    えらんだ あとに 中みで バックアップか しらべる（restoreFromFile）
  //  - えらんだ あと・やめた あとは input を とりのぞく
  let cancelPick = null;
  function pickFile() {
    if (cancelPick) cancelPick(); // まえの ぶんが のこっていたら おわらせる（また おせるように）
    return new Promise((resolve) => {
      const input = document.createElement('input');
      input.type = 'file';
      if (!isIOS()) input.accept = '.json,application/json';
      input.setAttribute('aria-hidden', 'true');
      input.tabIndex = -1;
      input.style.cssText = 'position:fixed;left:0;top:0;width:1px;height:1px;opacity:0;pointer-events:none;';

      let done = false;
      let focusTimer = null;
      const finish = (file) => {
        if (done) return;
        done = true;
        clearTimeout(focusTimer);
        global.removeEventListener('focus', onFocus);
        if (cancelPick === cancel) cancelPick = null;
        input.remove();
        resolve(file || null);
      };
      const cancel = () => finish(null);
      // ファイルを えらばずに とじた とき：cancel が くる ブラウザと、ページに フォーカスが もどるだけの ブラウザが ある
      const onFocus = () => {
        clearTimeout(focusTimer);
        focusTimer = setTimeout(() => { if (!input.files || !input.files.length) finish(null); }, 1500);
      };
      input.addEventListener('change', () => finish(input.files && input.files[0]));
      input.addEventListener('cancel', cancel);
      global.addEventListener('focus', onFocus);
      cancelPick = cancel;

      document.body.appendChild(input);
      input.click();
    });
  }

  // ファイルに 入っている プレイヤーだけ もどす（ほかの 子の きろくは そのまま）
  async function restoreFromFile(file) {
    let obj = null;
    // 写真など 大きな ファイルは よまない（バックアップは ずっと 小さい）
    if (file.size <= 5 * 1024 * 1024) {
      try { obj = JSON.parse(await file.text()); } catch (e) { obj = null; }
    }
    const backup = Store.readBackup(obj);
    if (!backup || !backup.players.length) {
      await UI.alert('この ファイルは つかえません。<br>バックアップの ファイル（typing-backup-…json）を えらんでください。');
      return false;
    }
    const names = backup.players.map((p) => UI.esc(p.name)).join('、');
    const ok = await UI.confirm(
      `この ファイルの プレイヤーを もどします。<br><b>${names}</b><br><small>ファイルに いない 子の きろくは そのままです</small>`,
      { okLabel: 'もどす' });
    if (!ok) return false;

    const done = { replaced: [], added: [], skipped: [], full: [] };
    for (const p of backup.players) {
      const same = Store.matchPlayer(p);
      const name = UI.esc(p.name);
      if (same) {
        const yes = await UI.confirm(
          `<b>${UI.esc(same.name)}</b> は もう います。<br>ファイルの きろくで <b>上書き</b>しますか？<br><small>いまの ${UI.esc(same.name)} の きろくは なくなります</small>`,
          { okLabel: '上書きする', cancelLabel: 'しない', danger: true });
        if (!yes) { done.skipped.push(name); continue; }
        Store.restorePlayer(p, same.id);
        done.replaced.push(name);
      } else if (Store.restorePlayer(p) === 'full') {
        done.full.push(name);
      } else {
        done.added.push(name);
      }
    }

    const lines = [];
    if (done.replaced.length) lines.push(`✅ 上書き：${done.replaced.join('、')}`);
    if (done.added.length) lines.push(`🆕 ついか：${done.added.join('、')}`);
    if (done.skipped.length) lines.push(`⏭ そのまま：${done.skipped.join('、')}`);
    if (done.full.length) lines.push(`⚠️ ${Store.MAX_PLAYERS}人を こえるので ついか できません：${done.full.join('、')}<br><small>だれかを けしてから、もういちど もどしてください</small>`);
    const changed = done.replaced.length + done.added.length;
    await UI.alert(lines.join('<br>'), { title: changed ? 'きろくを もどしました！' : 'もどしませんでした' });
    if (changed) onChange('restore');
    return changed > 0;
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
          <div class="hy-admin-note">「ぜんいん まとめて」か「1人ずつ」を えらんで ほぞんします。<br>もどすときは、ファイルに 入っている プレイヤーだけ もどります。</div>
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
          await chooseBackup();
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
    chooseBackup,
    restoreFromFile,
    backupFileName,
    askBackupAfterKey,
    setOnChange(fn) { onChange = fn; }
  };
})(window);
