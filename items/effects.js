/* ==========================================================
 * items/effects.js  ―  canvas-confetti の ごうかな紙ふぶき
 * ========================================================== */
(function (global) {
  'use strict';

  const PASTEL = ['#ffb3ba', '#ffdfba', '#ffffba', '#baffc9', '#bae1ff', '#e8baff', '#ffffff'];
  const RAINBOW = ['#ff6b8b', '#ffa94d', '#ffe066', '#69db7c', '#4dabf7', '#b197fc', '#f783ac'];
  const Z = 3000; // ポップアップより 前に出す

  function canUse() { return typeof global.confetti === 'function'; }

  // ふつうの ごうか紙ふぶき（宝箱・てすと終了）
  function celebrate(options = {}) {
    if (!canUse()) return;
    const colors = options.rainbow ? RAINBOW : PASTEL;
    const duration = options.duration || 1800;
    const end = Date.now() + duration;

    // まんなかで ドーン！
    global.confetti({ particleCount: 140, spread: 100, startVelocity: 45, origin: { y: 0.55 }, colors, zIndex: Z });
    global.confetti({ particleCount: 40, spread: 360, startVelocity: 30, shapes: ['star'], scalar: 1.4, origin: { y: 0.45 }, colors, zIndex: Z });

    // 左右から しばらく ふらせる
    (function frame() {
      global.confetti({ particleCount: 4, angle: 60, spread: 60, origin: { x: 0, y: 0.7 }, colors, zIndex: Z });
      global.confetti({ particleCount: 4, angle: 120, spread: 60, origin: { x: 1, y: 0.7 }, colors, zIndex: Z });
      if (Date.now() < end) requestAnimationFrame(frame);
    })();

    // にじいろのときは 上から ほしのシャワーも
    if (options.rainbow) {
      setTimeout(() => {
        global.confetti({ particleCount: 80, spread: 160, startVelocity: 25, gravity: 0.6, ticks: 300,
          shapes: ['star'], scalar: 1.2, origin: { y: -0.1 }, angle: 270, colors, zIndex: Z });
      }, 400);
    }
  }

  // 1もん せいかいしたときの 小さい紙ふぶき
  function small() {
    if (!canUse()) return;
    // 紙ふぶきの canvas は さいしょの1回で作られるので、いつも同じ zIndex をわたす
    global.confetti({ particleCount: 50, spread: 70, origin: { y: 0.7 }, colors: PASTEL.slice(0, 6), zIndex: Z });
  }

  global.Effects = { celebrate, small };
})(window);
