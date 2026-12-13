// PROTOTYPE - NOT FOR PRODUCTION
// Question: 交わる数式をたどって埋める遊びは、ステージを重ねても楽しいか？
// Date: 2026-12-13
// Every tuning value lives here, each with value, min, max and step. The game reads them live
// through tune.<name> (index.html); the tweak panel, an add-on, writes them back here.
window.CONFIG = {
  seed: 1, // 盤づくりの種。同じ種とステージ番号からは必ず同じ盤が出る（?seed= で上書き）

  // ---- 盤の難しさの上がり方（ステージ番号で決まる） ----
  target_start: { value: 40, min: 10, max: 150, step: 1 }, // ステージ 1 で目指す難しさの点
  target_max: { value: 110, min: 20, max: 200, step: 1 }, // 目指す点の行き着く先
  target_ramp: { value: 18, min: 2, max: 80, step: 1 }, // 何ステージくらいで上がりきるか
  layouts_tried: { value: 8, min: 1, max: 40, step: 1 }, // 1 面あたり試す盤の形の数（多いほど目標に近づく）
  eqs_start: { value: 3, min: 2, max: 8, step: 1 }, // ステージ 1 の式の本数
  eqs_per_stage: { value: 0.5, min: 0, max: 2, step: 0.1 }, // 1 ステージごとに増える本数
  eqs_max: { value: 8, min: 3, max: 10, step: 1 }, // 9×9 の盤での上限
  small_board_until: { value: 3, min: 0, max: 20, step: 1 }, // このステージまでは 7×7 の盤
  minus_from: { value: 2, min: 1, max: 30, step: 1 }, // 引き算が出始めるステージ
  times_from: { value: 5, min: 1, max: 30, step: 1 }, // かけ算が出始めるステージ
  divide_from: { value: 9, min: 1, max: 40, step: 1 }, // わり算が出始めるステージ
  max_result_start: { value: 12, min: 5, max: 99, step: 1 }, // 足し算・引き算の数の上限（ステージ 1）
  max_result_per_stage: { value: 6, min: 0, max: 20, step: 1 }, // 1 ステージごとに増える上限（99 まで）
  max_factor_start: { value: 5, min: 2, max: 12, step: 1 }, // かけ算・わり算の因数の上限（最初）
  max_factor_per_stage: { value: 0.4, min: 0, max: 2, step: 0.1 }, // 1 ステージごとに増える（12 まで）

  // ---- 難易度の肉球（盤の点数がこの値以上で 2〜5 個） ----
  paw2_at: { value: 45, min: 0, max: 200, step: 1 },
  paw3_at: { value: 56, min: 0, max: 200, step: 1 },
  paw4_at: { value: 75, min: 0, max: 200, step: 1 },
  paw5_at: { value: 100, min: 0, max: 200, step: 1 },

  // ---- 手ざわり ----
  two_digit_window: { value: 1.6, min: 0.3, max: 5, step: 0.1 }, // 秒。この間に続けて押すと 2 けたになる
  hint_glow: { value: 1.4, min: 0.3, max: 4, step: 0.1 }, // 秒。ヒントで埋めた式が光る長さ
  clear_delay: { value: 1.1, min: 0, max: 3, step: 0.1 }, // 秒。最後の式が光ってからクリア画面まで

  // ---- 音 ----
  volume: { value: 0.5, min: 0, max: 1, step: 0.05 }, // 効果音
  bgm_volume: { value: 0.28, min: 0, max: 1, step: 0.02 }, // BGM
};
