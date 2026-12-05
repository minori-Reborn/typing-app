/* ==========================================================
 * game/ui.js  ―  ポップアップの 部ひん
 * ----------------------------------------------------------
 * UI.dialog   : ポップアップを 出す
 * UI.confirm  : 「ほんとうに けしますか？」などの かくにん
 * UI.toast    : 下に 小さな メッセージ
 * UI.pinPad   : 4けたの 番号を 入れる（おとなよう）
 * UI.picturePass : 絵の あいことば（きめる／入れる）
 * ========================================================== */
(function (global) {
  'use strict';

  // あいことばに つかう 絵（じゅんばんを かえると、きめた あいことばが かわってしまうので、うしろに たすだけにする）
  const PICS = ['🍎', '🐶', '⭐', '🌸', '🐱', '🍓', '🌈', '🎀', '🐰', '🍩', '🦄', '🎵'];

  function el(html) {
    const t = document.createElement('template');
    t.innerHTML = html.trim();
    return t.content.firstElementChild;
  }

  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  /* ---------- ポップアップ ---------- */
  // buttons: [{ label, cls, onClick(close) }]
  function dialog({ title = '', html = '', buttons = [], className = '', closable = false, onClose } = {}) {
    const root = el(`
      <div class="hy-overlay hy-dialog ${className}" role="dialog" aria-modal="true">
        <div class="hy-modal">
          ${closable ? '<button type="button" class="hy-close" aria-label="とじる">✕</button>' : ''}
          ${title ? `<div class="hy-closet-title">${title}</div>` : ''}
          <div class="hy-dialog-body">${html}</div>
          <div class="hy-dialog-actions"></div>
        </div>
      </div>`);
    let closed = false;
    function close(value) {
      if (closed) return;
      closed = true;
      root.classList.remove('open');
      setTimeout(() => root.remove(), 220);
      if (onClose) onClose(value);
    }
    const actions = root.querySelector('.hy-dialog-actions');
    buttons.forEach((b) => {
      const btn = el(`<button type="button" class="hy-btn ${b.cls || ''}">${b.label}</button>`);
      btn.addEventListener('click', () => (b.onClick ? b.onClick(close) : close(b.value)));
      actions.appendChild(btn);
    });
    if (closable) root.querySelector('.hy-close').addEventListener('click', () => close(null));
    document.body.appendChild(root);
    requestAnimationFrame(() => root.classList.add('open'));
    return { root, close, body: root.querySelector('.hy-dialog-body') };
  }

  function confirm(message, { okLabel = 'はい', cancelLabel = 'やめる', danger = false, title = '' } = {}) {
    return new Promise((resolve) => {
      dialog({
        title,
        className: 'hy-confirm',
        html: `<div class="hy-confirm-msg">${message}</div>`,
        buttons: [
          { label: cancelLabel, value: false },
          { label: okLabel, cls: danger ? 'danger' : 'primary', value: true }
        ],
        onClose: (v) => resolve(!!v)
      });
    });
  }

  function alert(message, { title = '', okLabel = 'OK' } = {}) {
    return new Promise((resolve) => {
      dialog({ title, className: 'hy-confirm', html: `<div class="hy-confirm-msg">${message}</div>`,
        buttons: [{ label: okLabel, cls: 'primary', value: true }], onClose: () => resolve() });
    });
  }

  let toastTimer = null;
  function toast(message, ms = 2200) {
    let t = document.getElementById('hy-toast');
    if (!t) {
      t = el('<div id="hy-toast" class="hy-toast"></div>');
      document.body.appendChild(t);
    }
    t.innerHTML = message;
    t.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove('show'), ms);
  }

  function shake(node) {
    node.classList.remove('hy-shake');
    void node.offsetWidth;
    node.classList.add('hy-shake');
  }

  /* ---------- 4けたの 番号 ---------- */
  // check(pin) が true を かえすまで くりかえす。キャンセルで null
  function pinPad({ title, message = '', check, mode = 'enter' } = {}) {
    return new Promise((resolve) => {
      let pin = '';
      let first = null; // きめるとき：1回目
      const d = dialog({
        title,
        className: 'hy-pin',
        html: `
          <div class="hy-pin-msg">${message}</div>
          <div class="hy-pin-dots">${'<span></span>'.repeat(4)}</div>
          <div class="hy-pin-err"></div>
          <div class="hy-pin-pad">
            ${[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => `<button type="button" data-n="${n}">${n}</button>`).join('')}
            <button type="button" data-n="clear" class="sub">やりなおし</button>
            <button type="button" data-n="0">0</button>
            <button type="button" data-n="back" class="sub">⌫</button>
          </div>`,
        buttons: [{ label: 'やめる', onClick: (close) => close(null) }],
        onClose: (v) => { document.removeEventListener('keydown', onKey, true); resolve(v === undefined ? null : v); }
      });
      const msgEl = d.root.querySelector('.hy-pin-msg');
      const dots = d.root.querySelectorAll('.hy-pin-dots span');
      const err = d.root.querySelector('.hy-pin-err');

      const draw = () => dots.forEach((s, i) => s.classList.toggle('on', i < pin.length));

      function submit() {
        if (mode === 'set') {
          if (first === null) {
            first = pin;
            pin = '';
            msgEl.innerHTML = 'たしかめるので、もういちど 同じ 番号を 入れてください';
            err.textContent = '';
            draw();
            return;
          }
          if (pin === first) { d.close(pin); return; }
          first = null;
          pin = '';
          msgEl.innerHTML = message;
          err.textContent = '番号が ちがいました。はじめから 入れてください';
          shake(d.root.querySelector('.hy-pin-dots'));
          draw();
          return;
        }
        const ok = check ? check(pin) : true;
        if (ok) { d.close(pin); return; }
        pin = '';
        err.textContent = '番号が ちがいます';
        shake(d.root.querySelector('.hy-pin-dots'));
        draw();
      }

      function press(n) {
        if (n === 'back') pin = pin.slice(0, -1);
        else if (n === 'clear') pin = '';
        else if (pin.length < 4) pin += n;
        if (n !== 'back' && n !== 'clear') err.textContent = '';
        draw();
        if (pin.length === 4) setTimeout(submit, 150);
      }

      d.root.querySelector('.hy-pin-pad').addEventListener('click', (e) => {
        const b = e.target.closest('button');
        if (b) press(b.dataset.n);
      });
      function onKey(e) {
        if (!d.root.isConnected) return;
        e.stopPropagation();
        if (/^\d$/.test(e.key)) press(e.key);
        else if (e.key === 'Backspace') press('back');
        else if (e.key === 'Escape') d.close(null);
      }
      document.addEventListener('keydown', onKey, true);
    });
  }

  /* ---------- 絵の あいことば ---------- */
  // mode 'set'  : あたらしく きめる（2回 入れて たしかめる）→ [n,n,n] か null
  // mode 'enter': 入れる。check(pass) が true なら [n,n,n]、やめたら null
  function picturePass({ mode = 'enter', name = '', check } = {}) {
    return new Promise((resolve) => {
      let input = [];
      let first = null;
      const setMsg1 = `<b>${esc(name)}</b>さんの あいことばを きめよう！<br>すきな 絵を <b>3つ</b>、じゅんばんに おしてね`;
      const d = dialog({
        title: mode === 'set' ? '🔐 あいことばを きめよう' : '🔐 あいことば',
        className: 'hy-pass',
        html: `
          <div class="hy-pass-msg">${mode === 'set' ? setMsg1 : `<b>${esc(name)}</b>さんの あいことばを 入れてね`}</div>
          <div class="hy-pass-slots">${'<span></span>'.repeat(3)}</div>
          <div class="hy-pass-err"></div>
          <div class="hy-pass-pad">${PICS.map((p, i) => `<button type="button" data-i="${i}" aria-label="絵${i + 1}">${p}</button>`).join('')}</div>`,
        buttons: [
          { label: '⌫ 1つ けす', onClick: () => { input.pop(); draw(); } },
          { label: 'もどる', onClick: (close) => close(null) }
        ],
        onClose: (v) => resolve(v || null)
      });
      const msg = d.root.querySelector('.hy-pass-msg');
      const err = d.root.querySelector('.hy-pass-err');
      const slotsEl = d.root.querySelector('.hy-pass-slots');
      const slots = slotsEl.querySelectorAll('span');

      function draw() {
        slots.forEach((s, i) => {
          const v = input[i];
          // きめるときは 絵を 見せる。入れるときは ほかの人に 見られないように ハートに する
          s.textContent = v === undefined ? '' : (mode === 'set' ? PICS[v] : '💗');
          s.classList.toggle('on', v !== undefined);
        });
      }

      function wrong(text) {
        err.textContent = text;
        shake(slotsEl);
        input = [];
        setTimeout(draw, 250);
      }

      function finish() {
        if (mode === 'set') {
          if (!first) {
            first = input.slice();
            input = [];
            msg.innerHTML = 'たしかめるよ。<br>もういちど <b>同じ じゅんばん</b>で おしてね';
            err.textContent = '';
            draw();
            return;
          }
          if (first.every((v, i) => v === input[i])) {
            d.close(input.slice());
            return;
          }
          first = null;
          msg.innerHTML = setMsg1;
          wrong('ちがうよ。はじめから きめなおしてね');
          return;
        }
        if (check(input)) {
          d.root.querySelector('.hy-modal').classList.add('hy-pass-ok');
          const pass = input.slice();
          setTimeout(() => d.close(pass), 350);
        } else {
          wrong('ちがうよ。もういちど 入れてね');
        }
      }

      d.root.querySelector('.hy-pass-pad').addEventListener('click', (e) => {
        const b = e.target.closest('button');
        if (!b || input.length >= 3) return;
        err.textContent = '';
        input.push(Number(b.dataset.i));
        draw();
        if (input.length === 3) setTimeout(finish, 200);
      });
    });
  }

  global.UI = { el, esc, dialog, confirm, alert, toast, shake, pinPad, picturePass, PICS };
})(window);
