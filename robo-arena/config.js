// PROTOTYPE - NOT FOR PRODUCTION
// Question: ボタンなしのスワイプとタップだけで格闘の読み合いが気持ちよく成り立つか
// Date: 2026-12-13
// Every tuning value lives here, each with value, min, max and step. The game reads them live
// through tune.<name> (index.html); the tweak panel, an add-on, writes them back here.
window.CONFIG = {
  seed: 1, // every gameplay random call reads rng(), seeded from this (or ?seed= in the address)
  volume: { value: 0.5, min: 0, max: 1, step: 0.05 },

  // ---- Touch gestures ----
  tap_max_time: { value: 0.3, min: 0.1, max: 0.6, step: 0.02 },     // s: a press shorter than this with little movement is a tap
  tap_max_move: { value: 22, min: 6, max: 60, step: 2 },            // px (logical): finger travel still counted as a tap
  flick_min_move: { value: 34, min: 16, max: 120, step: 2 },        // px: travel that makes a flick
  hold_time: { value: 0.16, min: 0.08, max: 0.5, step: 0.01 },      // s: a still finger held this long starts the guard
  walk_drag: { value: 34, min: 10, max: 120, step: 2 },             // px: sideways drag during a hold that starts walking
  input_buffer: { value: 0.22, min: 0, max: 0.5, step: 0.02 },      // s: a move pressed while busy comes out when free

  // ---- Movement ----
  gravity: { value: 2600, min: 800, max: 5000, step: 50 },          // px/s^2
  walk_back_mul: { value: 0.7, min: 0.3, max: 1, step: 0.05 },      // walking away (guarded) is slower
  dodge_speed: { value: 760, min: 200, max: 1400, step: 20 },       // px/s backstep speed
  dodge_time: { value: 0.24, min: 0.1, max: 0.5, step: 0.01 },      // s: backstep length, invulnerable
  dodge_cooldown: { value: 0.55, min: 0.1, max: 1.5, step: 0.05 },  // s
  push_apart: { value: 120, min: 60, max: 200, step: 5 },           // px: fighters never stand closer than this
  weight_free: { value: 55, min: 30, max: 90, step: 1 },            // weight below this costs no speed
  weight_slow: { value: 120, min: 40, max: 300, step: 5 },          // each this much over weight_free costs 100% speed (clamped)
  weight_cap: { value: 85, min: 60, max: 140, step: 1 },            // the garage refuses a heavier build

  // ---- Attacks (seconds, damage before part and core multipliers) ----
  jab_startup: { value: 0.08, min: 0.02, max: 0.3, step: 0.01 },
  jab_active: { value: 0.07, min: 0.02, max: 0.2, step: 0.01 },
  jab_recover: { value: 0.16, min: 0.05, max: 0.5, step: 0.01 },
  jab_reach: { value: 112, min: 60, max: 200, step: 2 },            // px past the body's front
  jab_lunge: { value: 70, min: 0, max: 200, step: 5 },              // px: a jab out of reach steps in this far
  heavy_active: { value: 0.11, min: 0.04, max: 0.3, step: 0.01 },
  heavy_recover: { value: 0.36, min: 0.1, max: 0.9, step: 0.02 },
  heavy_lunge: { value: 150, min: 0, max: 400, step: 5 },           // px forward during the strike
  heavy_reach: { value: 128, min: 60, max: 220, step: 2 },
  blocked_heavy_stun: { value: 0.5, min: 0.1, max: 1.2, step: 0.02 }, // s: a blocked heavy leaves its user open
  special_windup: { value: 0.26, min: 0.05, max: 0.8, step: 0.01 },
  special_active: { value: 0.22, min: 0.05, max: 0.6, step: 0.01 },
  special_recover: { value: 0.42, min: 0.1, max: 1, step: 0.02 },
  special_dmg: { value: 22, min: 5, max: 50, step: 1 },
  special_reach: { value: 190, min: 80, max: 400, step: 5 },
  dive_dmg: { value: 8, min: 1, max: 30, step: 1 },
  hit_stun: { value: 0.22, min: 0.05, max: 0.6, step: 0.01 },       // s: taking a jab
  heavy_stun: { value: 0.42, min: 0.1, max: 1, step: 0.02 },        // s: taking a heavy
  guard_chip: { value: 0.18, min: 0, max: 1, step: 0.02 },          // share of damage that gets through a guard
  perfect_window: { value: 0.12, min: 0, max: 0.4, step: 0.01 },    // s: a guard this fresh is a perfect guard (counter)
  perfect_stun: { value: 0.7, min: 0.1, max: 1.5, step: 0.05 },     // s: attacker stun after a perfect guard
  hitstop_heavy: { value: 0.07, min: 0, max: 0.2, step: 0.01 },     // s: the world freezes on a heavy hit
  energy_per_hit: { value: 11, min: 1, max: 40, step: 1 },          // energy for landing a hit (100 fills it)
  energy_per_taken: { value: 6, min: 0, max: 30, step: 1 },         // energy for taking one

  // ---- Parts breaking ----
  arm_hp: { value: 38, min: 10, max: 120, step: 1 },                // each arm's durability
  legs_hp: { value: 50, min: 10, max: 150, step: 1 },
  part_dmg_mul: { value: 1.25, min: 0.2, max: 3, step: 0.05 },      // part damage per point of hit damage
  one_arm_power: { value: 0.65, min: 0.2, max: 1, step: 0.05 },     // power left with one arm
  no_arm_power: { value: 0.35, min: 0.1, max: 1, step: 0.05 },      // power left with none (shoulder bash)
  broken_legs_speed: { value: 0.55, min: 0.2, max: 1, step: 0.05 },
  broken_part_spill: { value: 1.25, min: 1, max: 2, step: 0.05 },   // core damage multiplier when the hit part is already gone

  // ---- Computer rivals: how human they react ----
  ai_think_min: { value: 0.2, min: 0.05, max: 1, step: 0.01 },      // s between decisions, at least
  ai_think_max: { value: 0.45, min: 0.1, max: 1.5, step: 0.01 },
};

// The parts, as data. Each number is a tuning value too; the garage shows them as bars.
window.PARTS = {
  core: [
    { id: 'box',   name: 'ボックス胴', hp: 110, armor: 1.0, wt: 30, energy: 1.0, note: 'ふつう' },
    { id: 'tank',  name: 'タンク胴',   hp: 150, armor: 1.1, wt: 45, energy: 0.9, note: 'かたい・おもい' },
    { id: 'frame', name: 'フレーム胴', hp: 85,  armor: 0.9, wt: 18, energy: 1.3, note: 'かるい・必殺がたまりやすい' },
  ],
  arm: [
    { id: 'hammer', name: 'ハンマー拳', jab: 5,   heavy: 19, windup: 0.38, jabStart: 1.15, wt: 20, chip: 0,   partMul: 1.0, special: 'じしんハンマー', note: '重い一撃が強い' },
    { id: 'drill',  name: 'ドリル',     jab: 4,   heavy: 13, windup: 0.25, jabStart: 0.75, wt: 16, chip: 0,   partMul: 1.1, special: 'ドリルとっしん', note: '出が速い' },
    { id: 'claw',   name: 'クロー',     jab: 4.5, heavy: 15, windup: 0.3,  jabStart: 1.0,  wt: 14, chip: 0.4, partMul: 1.0, special: 'つかみなげ',     note: 'ガードの上から削る' },
    { id: 'saw',    name: 'ノコギリ',   jab: 4,   heavy: 13, windup: 0.3,  jabStart: 0.95, wt: 18, chip: 0.5, partMul: 1.6, special: 'かいてんノコ',   note: '部品をもぎやすい', locked: true },
  ],
  legs: [
    { id: 'biped',  name: '二本脚',     speed: 260, jump: 930,  wt: 14, stable: 0.5,  dodge: 1.0, note: 'バランス' },
    { id: 'wheels', name: 'タイヤ',     speed: 340, jump: 650,  wt: 12, stable: 0.3,  dodge: 1.3, note: '速い' },
    { id: 'treads', name: 'キャタピラ', speed: 190, jump: 520,  wt: 22, stable: 0.85, dodge: 0.8, note: 'ふんばる' },
    { id: 'spring', name: 'バネ脚',     speed: 270, jump: 1180, wt: 12, stable: 0.3,  dodge: 1.1, note: '高く跳ぶ', locked: true },
  ],
  head: [
    { id: 'antenna', name: 'アンテナ頭', hp: 25, wt: 6,  energy: 1.3, perfect: 1.0, note: '必殺がたまりやすい' },
    { id: 'helmet',  name: 'かぶと頭',   hp: 45, wt: 10, energy: 1.0, perfect: 1.0, note: 'こわれにくい' },
    { id: 'mono',    name: 'モノアイ',   hp: 25, wt: 6,  energy: 1.0, perfect: 1.8, note: '見切りガードしやすい' },
  ],
};

// The underground league: three rivals in order. ai.react = seconds before it answers what it saw.
window.RIVALS = [
  { name: 'ガラクタ号', title: '1戦目', build: { core: 'tank', arm: 'hammer', legs: 'treads', head: 'antenna' },
    color: { body: '#9a6a44', accent: '#e8b23a', dark: '#5a3b24' },
    ai: { react: 0.5, guard: 0.18, dodge: 0.0, aggro: 0.45, heavy: 0.3, special: 0.5 }, unlock: ['arm', 'saw'] },
  { name: 'スパーク', title: '2戦目', build: { core: 'frame', arm: 'drill', legs: 'wheels', head: 'mono' },
    color: { body: '#d0452e', accent: '#2a2a30', dark: '#7d2418' },
    ai: { react: 0.3, guard: 0.35, dodge: 0.35, aggro: 0.8, heavy: 0.35, special: 0.7 }, unlock: ['legs', 'spring'] },
  { name: 'ドン・アイアン', title: '決勝', build: { core: 'tank', arm: 'claw', legs: 'treads', head: 'helmet' },
    color: { body: '#5d636b', accent: '#ee7a26', dark: '#33373d' },
    ai: { react: 0.24, guard: 0.55, dodge: 0.15, aggro: 0.6, heavy: 0.45, special: 0.8 }, unlock: null },
];
