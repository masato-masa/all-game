// PROTOTYPE - NOT FOR PRODUCTION
// Question: ボタンなしのスワイプとタップだけで格闘の読み合いが気持ちよく成り立つか
// Date: 2026-12-13
// Every tuning value lives here, each with value, min, max and step. The game reads them live
// through tune.<name> (index.html); the tweak panel, an add-on, writes them back here.
window.CONFIG = {
  seed: 1, // every gameplay random call reads rng(), seeded from this (or ?seed= in the address)
  volume: { value: 0.5, min: 0, max: 1, step: 0.05 },

  // ---- Touch gestures: left half moves and defends, right half attacks ----
  tap_max_time: { value: 0.3, min: 0.1, max: 0.6, step: 0.02 },     // s: a press shorter than this with little movement is a tap
  tap_max_move: { value: 22, min: 6, max: 60, step: 2 },            // px (logical): finger travel still counted as a tap
  flick_min_move: { value: 34, min: 16, max: 120, step: 2 },        // px: travel that makes a flick
  stick_dead: { value: 26, min: 8, max: 80, step: 2 },              // px: left finger travel before it walks / crouches
  double_flick: { value: 0.38, min: 0.15, max: 0.8, step: 0.01 },   // s: two flicks this close make a backstep or dash
  input_buffer: { value: 0.2, min: 0, max: 0.5, step: 0.02 },       // s: a move pressed while busy comes out when free

  // ---- Movement ----
  gravity: { value: 2600, min: 800, max: 5000, step: 50 },          // px/s^2
  walk_back_mul: { value: 0.65, min: 0.3, max: 1, step: 0.05 },     // walking away (guarded) is slower
  dodge_speed: { value: 760, min: 200, max: 1400, step: 20 },       // px/s backstep speed
  dodge_time: { value: 0.24, min: 0.1, max: 0.5, step: 0.01 },      // s: backstep length; invulnerable for the first part
  dodge_invuln: { value: 0.14, min: 0, max: 0.4, step: 0.01 },      // s
  dodge_cooldown: { value: 0.6, min: 0.1, max: 1.5, step: 0.05 },   // s (dash too)
  dash_speed: { value: 820, min: 200, max: 1500, step: 20 },        // px/s forward dash
  dash_time: { value: 0.2, min: 0.08, max: 0.5, step: 0.01 },
  push_apart: { value: 120, min: 60, max: 200, step: 5 },           // px: fighters never stand closer than this
  weight_free: { value: 55, min: 30, max: 90, step: 1 },            // weight below this costs no speed
  weight_slow: { value: 120, min: 40, max: 300, step: 5 },          // each this much over weight_free costs 100% speed (clamped)
  weight_cap: { value: 85, min: 60, max: 140, step: 1 },            // the garage refuses a heavier build
  round_time: { value: 99, min: 30, max: 199, step: 1 },            // count; time out: the higher HP share wins

  // ---- Moves: frame data in seconds (1 frame = 0.0167). stun = hit stun, block = block stun, push = pushback px ----
  // level: mid (any guard), low (crouch guard only), over (stand guard only)
  jab_startup: { value: 0.07, min: 0.02, max: 0.3, step: 0.01 },
  jab_active: { value: 0.05, min: 0.02, max: 0.2, step: 0.01 },
  jab_recover: { value: 0.17, min: 0.05, max: 0.5, step: 0.01 },
  jab_reach: { value: 100, min: 60, max: 200, step: 2 },            // px past the body's front
  jab_fatigue: { value: 0.1, min: 0, max: 0.3, step: 0.01 },      // extra recovery for each jab past the 2nd in a row
  jab_chain_gap: { value: 0.55, min: 0.2, max: 1.5, step: 0.05 },  // s between jabs that still count as one string
  jab_stun: { value: 0.24, min: 0.05, max: 0.6, step: 0.01 },
  jab_block: { value: 0.16, min: 0.02, max: 0.5, step: 0.01 },
  jab_push: { value: 70, min: 0, max: 200, step: 5 },               // px the defender slides; mashing walks you out of reach
  heavy_active: { value: 0.1, min: 0.04, max: 0.3, step: 0.01 },
  heavy_recover: { value: 0.34, min: 0.1, max: 0.9, step: 0.02 },
  heavy_lunge: { value: 120, min: 0, max: 400, step: 5 },           // px forward during the strike
  heavy_reach: { value: 120, min: 60, max: 220, step: 2 },
  heavy_stun: { value: 0.46, min: 0.1, max: 1, step: 0.02 },
  heavy_block: { value: 0.18, min: 0.02, max: 0.6, step: 0.01 },
  heavy_push: { value: 150, min: 0, max: 400, step: 5 },
  blocked_heavy_stun: { value: 0.32, min: 0.0, max: 1.2, step: 0.02 }, // s added to a blocked heavy's recovery: punishable
  sweep_startup: { value: 0.15, min: 0.04, max: 0.4, step: 0.01 },  // low, knocks down
  sweep_active: { value: 0.09, min: 0.03, max: 0.3, step: 0.01 },
  sweep_recover: { value: 0.42, min: 0.1, max: 1, step: 0.02 },
  sweep_reach: { value: 118, min: 60, max: 220, step: 2 },
  sweep_dmg: { value: 8, min: 1, max: 30, step: 1 },
  aa_startup: { value: 0.06, min: 0.02, max: 0.3, step: 0.01 },     // anti-air: beats jump-ins, unsafe on a miss
  aa_active: { value: 0.13, min: 0.03, max: 0.4, step: 0.01 },
  aa_recover: { value: 0.46, min: 0.1, max: 1, step: 0.02 },
  aa_reach: { value: 84, min: 30, max: 200, step: 2 },
  aa_dmg: { value: 11, min: 1, max: 30, step: 1 },
  shot_startup: { value: 0.3, min: 0.05, max: 0.8, step: 0.01 },    // projectile
  shot_recover: { value: 0.36, min: 0.1, max: 1, step: 0.02 },
  shot_speed: { value: 600, min: 200, max: 1400, step: 20 },
  shot_dmg: { value: 7, min: 1, max: 30, step: 1 },
  special_windup: { value: 0.22, min: 0.05, max: 0.8, step: 0.01 }, // arm special (down-then-toward stroke)
  special_active: { value: 0.22, min: 0.05, max: 0.6, step: 0.01 },
  special_recover: { value: 0.44, min: 0.1, max: 1, step: 0.02 },
  special_dmg: { value: 15, min: 5, max: 50, step: 1 },
  special_reach: { value: 190, min: 80, max: 400, step: 5 },
  super_mul: { value: 2.2, min: 1, max: 4, step: 0.1 },             // super (circle stroke, full gauge) = special x this
  dive_dmg: { value: 8, min: 1, max: 30, step: 1 },                 // jump attack: overhead
  guard_chip: { value: 0.12, min: 0, max: 1, step: 0.02 },          // share of damage that gets through a guard
  perfect_window: { value: 0.12, min: 0, max: 0.4, step: 0.01 },    // s: a guard this fresh is a perfect guard (counter)
  perfect_stun: { value: 0.55, min: 0.1, max: 1.5, step: 0.05 },    // s: attacker stun after a perfect guard
  counter_mul: { value: 1.3, min: 1, max: 2, step: 0.05 },          // hit during the rival's startup or recovery
  counter_stun: { value: 0.12, min: 0, max: 0.5, step: 0.01 },
  combo_stun_scale: { value: 0.88, min: 0.5, max: 1, step: 0.01 }, // hit stun per extra hit in a combo
  combo_scale: { value: 0.8, min: 0.4, max: 1, step: 0.05 },        // each extra hit in a combo does this much of the last
  down_time: { value: 0.75, min: 0.2, max: 2, step: 0.05 },         // s on the floor after a knockdown
  getup_invuln: { value: 0.25, min: 0, max: 1, step: 0.05 },
  hitstop_heavy: { value: 0.07, min: 0, max: 0.2, step: 0.01 },     // s: the world freezes on a heavy hit
  energy_per_hit: { value: 9, min: 1, max: 40, step: 1 },           // gauge for landing a hit (100 fills it)
  energy_per_taken: { value: 6, min: 0, max: 30, step: 1 },         // gauge for taking one

  // ---- Parts breaking ----
  arm_hp: { value: 40, min: 10, max: 120, step: 1 },                // each arm's durability
  legs_hp: { value: 50, min: 10, max: 150, step: 1 },
  part_dmg_mul: { value: 1.2, min: 0.2, max: 3, step: 0.05 },       // part damage per point of hit damage
  one_arm_power: { value: 0.65, min: 0.2, max: 1, step: 0.05 },     // power left with one arm
  no_arm_power: { value: 0.35, min: 0.1, max: 1, step: 0.05 },      // power left with none (shoulder bash)
  broken_legs_speed: { value: 0.55, min: 0.2, max: 1, step: 0.05 },
  broken_part_spill: { value: 1.25, min: 1, max: 2, step: 0.05 },   // core damage multiplier when the hit part is already gone

  // ---- Computer rivals: how human they react ----
  ai_think_min: { value: 0.18, min: 0.05, max: 1, step: 0.01 },     // s between decisions, at least
  ai_think_max: { value: 0.42, min: 0.1, max: 1.5, step: 0.01 },
};

// The parts, as data. type: the concept a part counts toward (3 of one type = a concept bonus).
// Each number is a tuning value too; the garage shows them as bars.
window.TYPES = {
  power: { name: 'パワー', color: '#e0583a', bonus: '重い一撃と必殺 +15%・部品をもぎやすい' },
  speed: { name: 'スピード', color: '#e8c23a', bonus: '移動 +12%・ジャブが速い・バック/ダッシュが早く戻る' },
  guard: { name: 'ガード', color: '#4a9be0', bonus: '削られにくい・見切りガードしやすい・本体 +10%' },
  shooter: { name: 'シューター', color: '#4cc77a', bonus: 'ショットが速く強い・2発まで出せる' },
  tech: { name: 'テクニック', color: '#b07ae8', bonus: 'ゲージがたまりやすい・必殺の出が速い・カウンター強化' },
};
window.PARTS = {
  head: [
    { id: 'antenna', name: 'アンテナ頭', type: 'tech',    hp: 25, wt: 6,  energy: 1.3, perfect: 1.0, note: '必殺ゲージがたまりやすい' },
    { id: 'helmet',  name: 'かぶと頭',   type: 'guard',   hp: 45, wt: 10, energy: 1.0, perfect: 1.0, note: 'こわれにくい' },
    { id: 'mono',    name: 'モノアイ',   type: 'tech',    hp: 25, wt: 6,  energy: 1.0, perfect: 1.8, note: '見切りガードしやすい' },
    { id: 'goggle',  name: 'ゴーグル頭', type: 'shooter', hp: 30, wt: 7,  energy: 1.0, perfect: 1.0, shot: 0.8, note: 'ショットの出が速い' },
    { id: 'horn',    name: 'ツノ頭',     type: 'power',   hp: 35, wt: 9,  energy: 1.0, perfect: 1.0, counter: 1.2, note: 'カウンターが重い', locked: true },
    { id: 'sensor',  name: 'センサー頭', type: 'speed',   hp: 25, wt: 5,  energy: 1.1, perfect: 1.2, note: '軽い・見切りも少しやりやすい', locked: true },
  ],
  core: [
    { id: 'box',     name: 'ボックス胴',   type: null,      hp: 140, armor: 1.0,  wt: 30, energy: 1.0, note: 'ふつう' },
    { id: 'tank',    name: 'タンク胴',     type: 'guard',   hp: 185, armor: 1.1,  wt: 45, energy: 0.9, note: 'かたい・おもい' },
    { id: 'frame',   name: 'フレーム胴',   type: 'speed',   hp: 110, armor: 0.9,  wt: 18, energy: 1.2, note: 'かるい' },
    { id: 'bull',    name: 'ブル胴',       type: 'power',   hp: 150, armor: 1.0,  wt: 38, energy: 0.9, power: 1.1, note: '一撃が重くなる' },
    { id: 'reactor', name: 'リアクター胴', type: 'tech',    hp: 125, armor: 0.95, wt: 26, energy: 1.5, note: 'ゲージがどんどんたまる', locked: true },
    { id: 'missile', name: 'ミサイル胴',   type: 'shooter', hp: 130, armor: 0.95, wt: 32, energy: 1.0, shotDmg: 1.25, note: 'ショットが強い', locked: true },
  ],
  arm: [
    { id: 'claw',   name: 'クロー',     type: 'tech',    jab: 4.5, heavy: 14, windup: 0.28, jabStart: 1.0,  reach: 0,  wt: 14, chip: 0.3, partMul: 1.0, special: 'つかみなげ',     note: 'つかみ技（ガード不可）' },
    { id: 'hammer', name: 'ハンマー拳', type: 'power',   jab: 5,   heavy: 19, windup: 0.36, jabStart: 1.15, reach: 6,  wt: 20, chip: 0,   partMul: 1.0, special: 'じしんハンマー', note: '重い一撃が強い・必殺は下段' },
    { id: 'drill',  name: 'ドリル',     type: 'speed',   jab: 4,   heavy: 13, windup: 0.22, jabStart: 0.8,  reach: 10, wt: 16, chip: 0,   partMul: 1.1, special: 'ドリルとっしん', note: '出が速い・突進必殺' },
    { id: 'saw',    name: 'ノコギリ',   type: 'power',   jab: 4,   heavy: 14, windup: 0.3,  jabStart: 0.95, reach: 0,  wt: 18, chip: 0.4, partMul: 1.6, special: 'かいてんノコ',   note: '部品をもぎやすい', locked: true },
    { id: 'cannon', name: 'キャノン腕', type: 'shooter', jab: 3.5, heavy: 12, windup: 0.3,  jabStart: 1.05, reach: -6, wt: 19, chip: 0,   partMul: 0.9, special: 'ビッグショット', shotDmg: 1.4, shotSpeed: 1.4, note: 'ショットが速く強い', locked: true },
    { id: 'shield', name: 'シールド腕', type: 'guard',   jab: 4,   heavy: 12, windup: 0.3,  jabStart: 1.0,  reach: -4, wt: 18, chip: 0,   partMul: 0.9, special: 'シールドタックル', guardChip: 0.4, note: 'ガードで削られない・耐える突進', locked: true },
  ],
  legs: [
    { id: 'biped',  name: '二本脚',     type: null,      speed: 260, jump: 930,  wt: 14, stable: 0.5,  dodge: 1.0, note: 'バランス' },
    { id: 'wheels', name: 'タイヤ',     type: 'speed',   speed: 340, jump: 650,  wt: 12, stable: 0.3,  dodge: 1.3, note: '速い・ダッシュが伸びる' },
    { id: 'treads', name: 'キャタピラ', type: 'guard',   speed: 190, jump: 520,  wt: 22, stable: 0.85, dodge: 0.8, note: 'ふんばる（押されにくい）' },
    { id: 'gyaku',  name: '逆関節脚',   type: 'power',   speed: 245, jump: 860,  wt: 16, stable: 0.6,  dodge: 0.9, lunge: 1.35, note: '重い一撃の踏み込みが深い', locked: true },
    { id: 'spring', name: 'バネ脚',     type: 'speed',   speed: 270, jump: 1180, wt: 12, stable: 0.3,  dodge: 1.1, note: '高く跳ぶ', locked: true },
    { id: 'hover',  name: 'ホバー',     type: 'shooter', speed: 280, jump: 760,  wt: 13, stable: 0.4,  dodge: 1.2, airShot: true, note: '空中でもショットが撃てる', locked: true },
  ],
};

// The underground league: five rivals in order, one concept each. ai.react = seconds before it answers what it saw.
// ai: guard / low (crouch-guard reading) / dodge / aggro / heavy / sweep / shot / aa (anti-air) / special / keep (distance it likes)
window.RIVALS = [
  { name: 'ガラクタ号', title: '1戦目', concept: 'power', build: { head: 'horn', core: 'bull', arm: 'hammer', legs: 'treads' },
    color: { body: '#9a6a44', accent: '#e8b23a', dark: '#5a3b24' },
    ai: { react: 0.42, guard: 0.32, low: 0.25, dodge: 0.0, aggro: 0.5, heavy: 0.35, sweep: 0.1, shot: 0.0, aa: 0.2, special: 0.25, keep: 40 },
    unlock: [['head', 'horn'], ['legs', 'gyaku']] },
  { name: 'スパーク', title: '2戦目', concept: 'speed', build: { head: 'sensor', core: 'frame', arm: 'drill', legs: 'wheels' },
    color: { body: '#d0452e', accent: '#2a2a30', dark: '#7d2418' },
    ai: { react: 0.36, guard: 0.35, low: 0.35, dodge: 0.3, aggro: 0.85, heavy: 0.3, sweep: 0.2, shot: 0.0, aa: 0.35, special: 0.35, keep: 30 },
    unlock: [['head', 'sensor'], ['legs', 'spring']] },
  { name: 'ガンボルト', title: '3戦目', concept: 'shooter', build: { head: 'goggle', core: 'missile', arm: 'cannon', legs: 'hover' },
    color: { body: '#3f7a52', accent: '#d8e04a', dark: '#24452f' },
    ai: { react: 0.32, guard: 0.45, low: 0.45, dodge: 0.2, aggro: 0.35, heavy: 0.25, sweep: 0.15, shot: 0.55, aa: 0.6, special: 0.3, keep: 300 },
    unlock: [['arm', 'cannon'], ['legs', 'hover']] },
  { name: 'ミラージュ', title: '4戦目', concept: 'tech', build: { head: 'mono', core: 'reactor', arm: 'claw', legs: 'spring' },
    color: { body: '#6a4a9a', accent: '#f0d0ff', dark: '#3a2458' },
    ai: { react: 0.28, guard: 0.55, low: 0.55, dodge: 0.25, aggro: 0.6, heavy: 0.3, sweep: 0.25, shot: 0.1, aa: 0.65, special: 0.55, keep: 60 },
    unlock: [['core', 'reactor'], ['arm', 'saw']] },
  { name: 'ドン・アイアン', title: '決勝', concept: 'guard', build: { head: 'helmet', core: 'tank', arm: 'shield', legs: 'treads' },
    color: { body: '#5d636b', accent: '#ee7a26', dark: '#33373d' },
    ai: { react: 0.24, guard: 0.7, low: 0.65, dodge: 0.1, aggro: 0.55, heavy: 0.45, sweep: 0.3, shot: 0.15, aa: 0.75, special: 0.5, keep: 50 },
    unlock: [['arm', 'shield'], ['core', 'missile']] },
];
