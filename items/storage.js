/* ==========================================================
 * items/storage.js  ―  もっているアイテムと、今のふくを保存する
 * ----------------------------------------------------------
 * localStorage に保存するので、ブラウザを閉じても残ります。
 * Wardrobe.subscribe(fn) で、変わったときにお知らせを受け取れます
 * （タイピング画面の小さいアバターの更新などに使っています）。
 * ========================================================== */
(function (global) {
  'use strict';

  const KEY = 'hiyori-typing-wardrobe-v1';
  const listeners = [];

  function load() {
    try {
      const raw = JSON.parse(localStorage.getItem(KEY) || '{}');
      const valid = (id) => !!global.ItemData.byId(id);
      const owned = Array.isArray(raw.owned) ? raw.owned.filter(valid) : [];
      const equipped = {};
      Object.entries(raw.equipped || {}).forEach(([slot, id]) => {
        const item = global.ItemData.byId(id);
        if (item && item.slot === slot && owned.includes(id)) equipped[slot] = id;
      });
      return { owned, equipped };
    } catch (e) {
      return { owned: [], equipped: {} };
    }
  }

  let state = load();

  function save() {
    try {
      localStorage.setItem(KEY, JSON.stringify(state));
    } catch (e) { /* 保存できない環境でも ゲームは つづける */ }
    listeners.forEach((fn) => fn(state));
  }

  const Wardrobe = {
    getOwned() { return state.owned.slice(); },
    getEquipped() { return Object.assign({}, state.equipped); },
    has(id) { return state.owned.includes(id); },
    isEquipped(id) {
      const item = global.ItemData.byId(id);
      return !!item && state.equipped[item.slot] === id;
    },
    addItem(id) {
      if (!global.ItemData.byId(id) || this.has(id)) return;
      state.owned.push(id);
      save();
    },
    // 着る（同じ場所のものは はずれる）
    equip(id) {
      const item = global.ItemData.byId(id);
      if (!item || !this.has(id)) return;
      state.equipped[item.slot] = id;
      save();
    },
    unequip(id) {
      const item = global.ItemData.byId(id);
      if (item && state.equipped[item.slot] === id) {
        delete state.equipped[item.slot];
        save();
      }
    },
    toggle(id) {
      if (this.isEquipped(id)) this.unequip(id);
      else this.equip(id);
    },
    unequipAll() {
      state.equipped = {};
      save();
    },
    subscribe(fn) { listeners.push(fn); }
  };

  global.Wardrobe = Wardrobe;
})(window);
