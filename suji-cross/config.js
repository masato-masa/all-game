// PROTOTYPE - NOT FOR PRODUCTION
// Question: 交わる数式を、1〜9 を 1 回ずつのきまりで推理して埋める遊びは、ステージを重ねても楽しいか？
// Date: 2026-12-13
// Every tuning value lives here, each with value, min, max and step. The game reads them live
// through tune.<name> (index.html); the tweak panel, an add-on, writes them back here.
window.CONFIG = {
  seed: 1, // 盤づくりの種。同じ種とステージ番号からは必ず同じ盤が出る（?seed= で上書き）

  // ---- 盤の難しさの上がり方（ステージ番号で決まる。数字はいつも 1〜9 で、1 回ずつ） ----
  deduce_from: { value: 2, min: 1, max: 10, step: 1 }, // このステージから計算だけでは解けない面（それより前は練習面）
  guess_from: { value: 3, min: 2, max: 20, step: 1 }, // このステージから「仮に置いて矛盾を探す」が要る面
  guess_target_start: { value: 1, min: 1, max: 10, step: 1 }, // 仮置きが要る回数の目標（最初）
  guess_target_max: { value: 9, min: 1, max: 20, step: 1 }, // 目標の行き着く先
  guess_ramp: { value: 18, min: 2, max: 80, step: 1 }, // 何ステージくらいで上がりきるか
  guess_jitter: { value: 2, min: 0, max: 6, step: 0.5 }, // 面ごとのゆらぎ（毎回少しずつ難しくなるだけにしない）
  layouts_tried: { value: 40, min: 1, max: 80, step: 1 }, // 1 面あたり試す盤の形の数（多いほど目標に近づく）
  tutorial_cells: { value: 5, min: 3, max: 9, step: 1 }, // 練習面の数字のマスの数（式 2 本）
  eqs_min: { value: 3, min: 2, max: 6, step: 1 }, // ステージ 2 からの式の本数（下限）
  eqs_max: { value: 6, min: 3, max: 6, step: 1 }, // 式の本数（上限）。数字のマスはいつも 9
  minus_from: { value: 2, min: 1, max: 30, step: 1 }, // 引き算が出始めるステージ
  times_from: { value: 4, min: 1, max: 30, step: 1 }, // かけ算が出始めるステージ
  divide_from: { value: 6, min: 1, max: 40, step: 1 }, // わり算が出始めるステージ

  // ---- 難易度の肉球（練習面 1・候補しぼりまで 2・仮置き 1 回から 3。仮置きの回数がこの値以上で 4・5） ----
  paw4_at: { value: 3, min: 1, max: 30, step: 1 },
  paw5_at: { value: 7, min: 1, max: 30, step: 1 },

  // ---- 手ざわり ----
  hint_glow: { value: 1.4, min: 0.3, max: 4, step: 0.1 }, // 秒。ヒントで埋めた式が光る長さ
  hint_note: { value: 3.5, min: 1, max: 10, step: 0.5 }, // 秒。ヒントの理由の一言を出しておく長さ
  clear_delay: { value: 1.1, min: 0, max: 3, step: 0.1 }, // 秒。最後の式が光ってからクリア画面まで

  // ---- 音 ----
  volume: { value: 0.5, min: 0, max: 1, step: 0.05 }, // 効果音
  bgm_volume: { value: 0.28, min: 0, max: 1, step: 0.02 }, // BGM
};
