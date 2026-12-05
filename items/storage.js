/* ==========================================================
 * items/storage.js  ―  きろくの ほぞん（プレイヤーごと）
 * ----------------------------------------------------------
 * localStorage に ぜんぶの プレイヤーの きろくを ほぞんします。
 *
 *   Store    : プレイヤーの ついか・さくじょ・きりかえ、おとなの 番号、
 *              バックアップ（ぜんいん まとめて／1人ずつ の 書きだし、プレイヤーごとの よみこみ）
 *   Wardrobe : いま あそんでいる プレイヤーの アイテム・ふく・色
 *              （ガチャ・きせかえルームは これを つかいます）
 *
 * ほぞんする かたち（version 2）
 *   {
 *     version: 2,
 *     adminPin: '1234' | null,     // おとなの メニューの 4けたの 番号
 *     players: [ プレイヤー, ... ],  // 6人まで
 *     lastPlayerId: 'p...'
 *   }
 *   プレイヤー = {
 *     id, name,
 *     pass: [3, 0, 7] | null,       // 絵の あいことば（絵の 番号を じゅんばんに 3つ）
 *     owned: ['ribbon', ...],       // もっている アイテム
 *     equipped: { slot: itemId },   // いま きている もの
 *     colors: { hair, eye, skin },  // いま えらんでいる 色の id
 *     unlockedColors: ['...'],      // もらった 色の id
 *     shards: 0,                    // キラキラの かけら
 *     stage: 1,                     // さいごに あそんだ ステージ
 *     stages: { '1': ステージの きろく, ... }
 *   }
 *   ステージの きろく = {
 *     unlocked: true,               // カギが あいているか
 *     en: [false x5],               // にじいろテスト1〜5 で 100てんを とったか（⭐）
 *     ja: [false x3],               // 日本語テスト1〜3 で 100てんを とったか（⭐）
 *     key: false,                   // カギの テストに ごうかくしたか
 *     keyBest: 0,                   // カギの テストの いちばん いい きろく
 *     practice: 0                   // 英語の れんしゅうを とけた 数（10もんごとに たからばこ）
 *   }
 * ========================================================== */
(function (global) {
  'use strict';

  const KEY = 'hiyori-typing-v2';
  const OLD_KEY = 'hiyori-typing-wardrobe-v1'; // むかしの「ひより」だけの きろく
  const MAX_PLAYERS = 6;
  const listeners = [];

  let state = null;
  let currentId = null; // いま あそんでいる プレイヤー（あいことばを 入れた人）

  /* ---------- かたちを ととのえる ---------- */
  const itemExists = (id) => !!(global.ItemData && global.ItemData.byId(id));

  function blankStage(stageId) {
    return { unlocked: Number(stageId) === 1, en: [false, false, false, false, false], ja: [false, false, false], key: false, keyBest: 0, practice: 0 };
  }

  function normalizePlayer(p) {
    const player = {
      id: String(p.id || ('p' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6))),
      name: String(p.name || 'プレイヤー').slice(0, 10),
      pass: Array.isArray(p.pass) && p.pass.length === 3 ? p.pass.map(Number) : null,
      owned: Array.isArray(p.owned) ? p.owned.filter(itemExists) : [],
      equipped: {},
      colors: Object.assign({ hair: 'default', eye: 'default', skin: 'default' }, p.colors || {}),
      unlockedColors: Array.isArray(p.unlockedColors) ? p.unlockedColors.slice() : [],
      shards: Math.max(0, Number(p.shards) || 0),
      stage: Number(p.stage) || 1,
      stages: {}
    };
    Object.entries(p.equipped || {}).forEach(([slot, id]) => {
      const item = global.ItemData && global.ItemData.byId(id);
      if (item && item.slot === slot && player.owned.includes(id)) player.equipped[slot] = id;
    });
    Object.entries(p.stages || {}).forEach(([sid, s]) => {
      const b = blankStage(sid);
      player.stages[sid] = {
        unlocked: !!s.unlocked || b.unlocked,
        en: b.en.map((_, i) => !!(s.en && s.en[i])),
        ja: b.ja.map((_, i) => !!(s.ja && s.ja[i])),
        key: !!s.key,
        keyBest: Number(s.keyBest) || 0,
        practice: Number(s.practice) || 0
      };
    });
    return player;
  }

  function normalizeState(raw) {
    const s = { version: 2, adminPin: null, players: [], lastPlayerId: null };
    if (raw && typeof raw === 'object') {
      if (/^\d{4}$/.test(String(raw.adminPin || ''))) s.adminPin = String(raw.adminPin);
      if (Array.isArray(raw.players)) s.players = raw.players.slice(0, MAX_PLAYERS).map(normalizePlayer);
      s.lastPlayerId = raw.lastPlayerId || null;
    }
    return s;
  }

  /* ---------- よみこみ・ほぞん ---------- */
  function load() {
    let raw = null;
    try { raw = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { raw = null; }
    if (raw) {
      state = normalizeState(raw);
      return;
    }
    // はじめて：むかしの「ひより」の きろくが あれば、プレイヤー「ひより」として ひきつぐ
    state = normalizeState(null);
    let old = null;
    try { old = JSON.parse(localStorage.getItem(OLD_KEY) || 'null'); } catch (e) { old = null; }
    if (old && (Array.isArray(old.owned) || old.equipped)) {
      state.players.push(normalizePlayer({ name: 'ひより', pass: null, owned: old.owned, equipped: old.equipped }));
      save(true);
    }
  }

  function save(silent) {
    try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { /* ほぞんできなくても ゲームは つづける */ }
    if (!silent) listeners.forEach((fn) => fn(state));
  }

  function current() {
    return state.players.find((p) => p.id === currentId) || null;
  }

  /* ---------- Store：プレイヤーの かんり ---------- */
  const Store = {
    MAX_PLAYERS,
    players() { return state.players.slice(); },
    get(id) { return state.players.find((p) => p.id === id) || null; },
    current,
    currentId() { return currentId; },
    lastPlayerId() { return state.lastPlayerId; },
    setCurrent(id) {
      currentId = this.get(id) ? id : null;
      if (currentId) state.lastPlayerId = currentId;
      save();
    },
    logout() { currentId = null; listeners.forEach((fn) => fn(state)); },

    addPlayer(name, pass) {
      if (state.players.length >= MAX_PLAYERS) return null;
      const p = normalizePlayer({ name: String(name).trim() || 'プレイヤー', pass });
      state.players.push(p);
      save();
      return p;
    },
    deletePlayer(id) {
      state.players = state.players.filter((p) => p.id !== id);
      if (currentId === id) currentId = null;
      if (state.lastPlayerId === id) state.lastPlayerId = null;
      save();
    },
    // きろくを リセット（名前と あいことばは のこす）
    resetRecords(id) {
      const p = this.get(id);
      if (!p) return;
      Object.assign(p, normalizePlayer({ id: p.id, name: p.name, pass: p.pass }));
      save();
    },
    setPassword(id, pass) {
      const p = this.get(id);
      if (p) { p.pass = pass ? pass.slice() : null; save(); }
    },
    resetPassword(id) { this.setPassword(id, null); },
    checkPassword(id, pass) {
      const p = this.get(id);
      return !!p && !!p.pass && p.pass.length === pass.length && p.pass.every((v, i) => v === pass[i]);
    },

    /* --- おとなの 番号 --- */
    hasAdminPin() { return !!state.adminPin; },
    setAdminPin(pin) { state.adminPin = String(pin); save(); },
    checkAdminPin(pin) { return !!state.adminPin && state.adminPin === String(pin); },

    /* --- ステージの きろく（いまの プレイヤー） --- */
    stage(stageId, player) {
      const p = player || current();
      if (!p) return blankStage(stageId);
      const sid = String(stageId);
      if (!p.stages[sid]) p.stages[sid] = blankStage(sid);
      return p.stages[sid];
    },
    isUnlocked(stageId, player) { return Number(stageId) === 1 || this.stage(stageId, player).unlocked; },
    update(fn) { const p = current(); if (p) { fn(p); save(); } },

    /* --- バックアップ --- */
    // ぜんいん まとめて（おとなの 番号も 入る）
    exportData() {
      return { app: 'hiyori-typing', version: 2, savedAt: new Date().toISOString(), data: JSON.parse(JSON.stringify(state)) };
    },
    // 1人ずつ（おとなの 番号は 入れない）
    exportPlayer(id) {
      const p = this.get(id);
      if (!p) return null;
      return { app: 'hiyori-typing', version: 2, kind: 'player', savedAt: new Date().toISOString(), data: { players: [JSON.parse(JSON.stringify(p))] } };
    },
    // バックアップの ファイルを よむ。{ kind: 'all' | 'player', players: [...] }／だめなら null
    // （むかしの「ぜんいん まとめて」の ファイルも よめる）
    readBackup(obj) {
      const raw = obj && obj.app === 'hiyori-typing' ? obj.data : obj;
      if (!raw || typeof raw !== 'object' || !Array.isArray(raw.players)) return null;
      const players = raw.players.filter((p) => p && typeof p === 'object').map(normalizePlayer);
      const ids = new Set();
      return {
        kind: obj && obj.kind === 'player' ? 'player' : 'all',
        players: players.filter((p) => (ids.has(p.id) ? false : ids.add(p.id)))
      };
    },
    // ファイルの プレイヤーと 同じ人（id が 同じ。なければ 名前が 同じ）
    matchPlayer(p) {
      return state.players.find((x) => x.id === p.id) || state.players.find((x) => x.name === p.name) || null;
    },
    // 1人ぶん もどす。同じ人が いれば 上書き、いなければ ついか。
    // 'replaced' / 'added' / 'full'（6人を こえるので ついか できない）
    restorePlayer(p, overwriteId) {
      const data = normalizePlayer(JSON.parse(JSON.stringify(p)));
      if (overwriteId) {
        const i = state.players.findIndex((x) => x.id === overwriteId);
        if (i >= 0) {
          data.id = overwriteId;
          state.players[i] = data;
          save();
          return 'replaced';
        }
      }
      if (state.players.length >= MAX_PLAYERS) return 'full';
      if (state.players.some((x) => x.id === data.id)) data.id = normalizePlayer({}).id;
      state.players.push(data);
      save();
      return 'added';
    },
    // ファイルの 中みを しらべて もどす。だめなら false
    importData(obj) {
      const raw = obj && obj.app === 'hiyori-typing' ? obj.data : obj;
      if (!raw || typeof raw !== 'object' || !Array.isArray(raw.players)) return false;
      state = normalizeState(raw);
      currentId = null;
      save();
      return true;
    },

    subscribe(fn) { listeners.push(fn); }
  };

  /* ---------- Wardrobe：いまの プレイヤーの きせかえ ---------- */
  const Wardrobe = {
    getOwned() { const p = current(); return p ? p.owned.slice() : []; },
    getEquipped() { const p = current(); return p ? Object.assign({}, p.equipped) : {}; },
    getColors() { const p = current(); return p ? Object.assign({}, p.colors) : { hair: 'default', eye: 'default', skin: 'default' }; },
    getUnlockedColors() { const p = current(); return p ? p.unlockedColors.slice() : []; },
    has(id) { const p = current(); return !!p && p.owned.includes(id); },
    isEquipped(id) {
      const p = current();
      const item = global.ItemData.byId(id);
      return !!p && !!item && p.equipped[item.slot] === id;
    },
    addItem(id) {
      const p = current();
      if (!p || !itemExists(id) || p.owned.includes(id)) return;
      p.owned.push(id);
      save();
    },
    // 着る（同じ場所のものは はずれる）
    equip(id) {
      const p = current();
      const item = global.ItemData.byId(id);
      if (!p || !item || !p.owned.includes(id)) return;
      p.equipped[item.slot] = id;
      save();
    },
    unequip(id) {
      const p = current();
      const item = global.ItemData.byId(id);
      if (p && item && p.equipped[item.slot] === id) {
        delete p.equipped[item.slot];
        save();
      }
    },
    toggle(id) {
      if (this.isEquipped(id)) this.unequip(id);
      else this.equip(id);
    },
    unequipAll() {
      const p = current();
      if (p) { p.equipped = {}; save(); }
    },
    // 色（かみ・め・はだ）
    unlockColor(colorId) {
      const p = current();
      if (p && !p.unlockedColors.includes(colorId)) { p.unlockedColors.push(colorId); save(); }
    },
    setColor(part, colorId) {
      const p = current();
      if (p) { p.colors[part] = colorId; save(); }
    },
    // キラキラの かけら
    getShards() { const p = current(); return p ? p.shards : 0; },
    addShards(n) { const p = current(); if (p) { p.shards = Math.max(0, p.shards + n); save(); } },
    subscribe(fn) { listeners.push(fn); }
  };

  load();
  global.Store = Store;
  global.Wardrobe = Wardrobe;
})(window);
