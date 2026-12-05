/* ==========================================================
 * game/stagesel.js  ―  ステージ・テストを えらぶ がめん
 * ----------------------------------------------------------
 * StageSelect.open() : がめんを 出す
 *   ステージごとに、れんしゅう／にじいろテスト1〜5／日本語テスト1〜3／🔑カギの テスト
 *   ⭐ は 100てんを とった テスト。🔒 は まだ あそべない ステージ。
 * ========================================================== */
(function (global) {
  'use strict';

  const { UI, Store, Stages, ItemData, Wardrobe } = global;
  const EIKEN = '<ruby>英<rt>えい</rt></ruby><ruby>検<rt>けん</rt></ruby>';
  let root = null;

  function build() {
    root = UI.el(`
      <div class="hy-overlay hy-screen hy-stagesel" role="dialog" aria-modal="true">
        <div class="hy-modal hy-screen-modal">
          <button type="button" class="hy-close" aria-label="とじる">✕</button>
          <div class="hy-screen-title">📚 ステージを えらぼう</div>
          <div class="hy-stage-list"></div>
        </div>
      </div>`);
    document.body.appendChild(root);
    root.querySelector('.hy-close').addEventListener('click', close);
    root.querySelector('.hy-stage-list').addEventListener('click', (e) => {
      const b = e.target.closest('[data-act]');
      if (!b || b.disabled) return;
      const sid = Number(b.closest('[data-stage]').dataset.stage);
      const act = b.dataset.act;
      close();
      if (act === 'practice') global.Play.start({ stageId: sid, kind: 'practice', lang: b.dataset.lang || 'en' });
      else if (act === 'en') global.Play.start({ stageId: sid, kind: 'test', lang: 'en', testNo: Number(b.dataset.no) });
      else if (act === 'ja') global.Play.start({ stageId: sid, kind: 'test', lang: 'ja', testNo: Number(b.dataset.no) });
      else if (act === 'key') global.Play.start({ stageId: sid, kind: 'key', lang: 'en' });
    });
    document.addEventListener('keydown', (e) => {
      if (!isOpen()) return;
      e.stopPropagation();
      if (e.key === 'Escape') close();
    }, true);
  }

  function itemCount(sid) {
    const items = ItemData.itemsOf(sid);
    return [items.filter((it) => Wardrobe.has(it.id)).length, items.length];
  }

  function card(s, prev) {
    const r = Store.stage(s.id);
    const open = Store.isUnlocked(s.id);
    const cur = global.Play && global.Play.state().stageId === s.id;
    const [have, all] = itemCount(s.id);
    const head = `
      <div class="hy-sc-head">
        <span class="hy-sc-title">${open ? '' : '🔒 '}${s.title}</span>
        <span class="hy-sc-level">${EIKEN}${s.level}</span>
        <span class="hy-sc-items">🎀 ${have} / ${all}</span>
      </div>`;
    if (!open) {
      return `<div class="hy-stage-card locked" data-stage="${s.id}">${head}
        <div class="hy-sc-lock">🔑 ${prev ? prev.title : 'まえの ステージ'}の「カギの テスト」に ごうかくすると あそべるよ！</div></div>`;
    }
    const enBtns = r.en.map((done, i) =>
      `<button type="button" class="hy-sc-test ${done ? 'done' : ''}" data-act="en" data-no="${i + 1}">${done ? '⭐' : '🌈'} ${i + 1}</button>`).join('');
    const jaBtns = r.ja.map((done, i) => {
      const part = Object.keys(ItemData.COLOR_PARTS).find((k) => ItemData.COLOR_PARTS[k].test === i + 1);
      const icon = { hair: '💇', eye: '👀', skin: '🖐️' }[part] || '🎨';
      return `<button type="button" class="hy-sc-test ja ${done ? 'done' : ''}" data-act="ja" data-no="${i + 1}" title="${ItemData.COLOR_PARTS[part] ? ItemData.COLOR_PARTS[part].name : ''}">${done ? '⭐' : icon} ${i + 1}</button>`;
    }).join('');
    const keyLabel = r.key ? '✅ ごうかく' : (r.keyBest ? `さいこう ${r.keyBest}こ` : `${global.Play ? global.Play.KEY_PASS : 90}こで ごうかく`);
    return `<div class="hy-stage-card ${cur ? 'current' : ''}" data-stage="${s.id}">${head}
      <div class="hy-sc-row">
        <button type="button" class="hy-btn small" data-act="practice" data-lang="en">📝 えいごの れんしゅう</button>
        <button type="button" class="hy-btn small ghost" data-act="practice" data-lang="ja">📝 日本語の れんしゅう</button>
      </div>
      <div class="hy-sc-label">🌈 にじいろテスト <small>（えいごを うつ・20もん。100てんで レアアイテム）</small></div>
      <div class="hy-sc-row">${enBtns}</div>
      <div class="hy-sc-label">✏️ 日本語テスト <small>（日本語を うつ・33〜34もん。100てんで キャラの 色）</small></div>
      <div class="hy-sc-row">${jaBtns}</div>
      <button type="button" class="hy-btn hy-sc-key ${r.key ? 'done' : ''}" data-act="key">🔑 カギの テスト <small>（100もん・${keyLabel}）</small></button>
    </div>`;
  }

  function render() {
    const list = Stages.all();
    root.querySelector('.hy-stage-list').innerHTML = list.map((s, i) => card(s, list[i - 1])).join('');
  }

  function open() {
    if (!root) build();
    render();
    root.classList.add('open');
    const cur = root.querySelector('.hy-stage-card.current');
    if (cur) cur.scrollIntoView({ block: 'nearest' });
  }

  function close() { if (root) root.classList.remove('open'); }
  function isOpen() { return !!root && root.classList.contains('open'); }

  global.StageSelect = { open, close, isOpen };
})(window);
