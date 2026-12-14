// PROTOTYPE - NOT FOR PRODUCTION
// Question: 1体のロボのパーツと「もし〜なら〜」の作戦だけで、レース・迷路・すもう・悪路・運びのお題をこなせるか？
// Date: 2026-12-14
// The simulation: parts, stages, the program (作戦) and one fixed step of a match. No DOM here.
// There is no damage. A robot loses by falling off, tipping over, being pushed out or running
// out of time. The conditions come from what real robots sense (see design/game-brief.md).
(function (root) {
'use strict';

const C = () => (root.CONFIG || {});
const tv = (k, d) => (C()[k] ? C()[k].value : d); // live config value

// ---- Parts: one robot, four slots ------------------------------------------------------
const PARTS = {
  body: {
    light:  { name: 'かるい体', weight: 4, stab: 0.8, size: 21, batt: 70, desc: '軽くて速い。転びやすく、電池が小さい' },
    normal: { name: 'ふつうの体', weight: 7, stab: 1.0, size: 25, batt: 100, desc: 'くせがない' },
    heavy:  { name: 'おもい体', weight: 12, stab: 1.4, size: 30, batt: 140, desc: '重くて転びにくい。電池が大きいが、おそい' },
  },
  legs: {
    tire:  { name: 'タイヤ', speed: 1.0, grip: 1.0, turn: 3.2, traction: 1.0, sand: 0.42, ice: 0.3, climb: 1.0, stab: 1.0, weight: 2, desc: '速い。砂と氷に弱い' },
    tread: { name: 'キャタピラ', speed: 0.74, grip: 2.4, turn: 2.6, traction: 1.7, sand: 0.95, ice: 0.25, climb: 1.6, stab: 1.3, weight: 4, desc: 'おそいが力強い。段差と坂に強い' },
    hover: { name: 'ホバー', speed: 1.12, grip: 0.42, turn: 3.0, traction: 0.5, sand: 1.0, ice: 1.0, climb: 0.55, stab: 0.9, weight: 1, desc: '砂でもおそくならない。いつもすべりやすく、段差に弱い' },
  },
  arm: {
    bumper:  { name: 'バンパー', push: 1.0, knock: 260, grab: false, lift: false, weight: 3, desc: 'ぶつかった相手を大きく押し飛ばす' },
    wedge:   { name: 'くさび', push: 1.1, knock: 60, grab: false, lift: true, weight: 3, desc: '正面の相手をすくい上げて踏ん張れなくする' },
    grabber: { name: 'つかみ手', push: 0.8, knock: 40, grab: true, lift: false, weight: 2, desc: '荷物をしっかりつかむ。ぶつかっても落とさない' },
  },
  engine: {
    small:  { name: '小型エンジン', power: 46, weight: 1, desc: '軽いが力は弱い' },
    normal: { name: 'ふつうのエンジン', power: 62, weight: 3, desc: 'くせがない' },
    turbo:  { name: 'ターボエンジン', power: 92, weight: 6, desc: '力は強いが重い' },
  },
};
const SLOTS = ['body', 'legs', 'arm', 'engine'];
const SLOT_NAME = { body: '体', legs: '足', arm: 'うで', engine: 'エンジン' };
const LV_MAX = 3;
const lvMul = lv => 1 + 0.15 * ((lv || 1) - 1);

// ---- The program: what the robot senses and what it does -------------------------------
// Every condition and action works in every kind of お題. `real` says which real robot it comes from.
const CONDS = {
  front:   { name: '前に何かある', real: '掃除機や倉庫ロボの前のセンサー' },
  closing: { name: '前から急に近づいてくる', real: '自動ブレーキ（ぶつかるまでの時間）' },
  leftOpen:  { name: '左があいている', real: '迷路ロボの左のかべセンサー' },
  rightOpen: { name: '右があいている', real: '迷路ロボの右のかべセンサー' },
  edge:    { name: '足元の端が近い', real: '掃除機の段差センサー・相撲ロボの白線センサー' },
  impact:  { name: '衝撃を受けた', real: '掃除機のバンパー' },
  see:     { name: '相手が見える', real: '相撲ロボの相手センサー' },
  tilt:    { name: '傾いている', real: '探査車の傾きセンサー' },
  spin:    { name: '空回りしている', real: '探査車の滑り検知' },
  pushed:  { name: '押されている', real: 'モーターにかかる力の見張り' },
  visited: { name: '前に通った道', real: 'コースを覚えるライントレースロボ' },
  holding: { name: '荷物を持っている', real: '運ぶロボの荷物センサー' },
  low:     { name: '電池が少ない', real: 'ロボット掃除機の電池残量（減ると充電台へ帰る）' },
};
const ACTS = {
  go:      { name: '進む', desc: '道があれば道に沿って、なければまっすぐ' },
  full:    { name: '全開', desc: '進む。少しのあいだ速く、段差も越えやすい' },
  slow:    { name: 'ゆっくり', desc: '進む。速さをおさえる' },
  stop:    { name: '止まる', desc: 'その場で止まる' },
  back:    { name: '一歩引く', desc: '少し下がる' },
  left:    { name: '左へ曲がる', desc: '左に向きを変える' },
  right:   { name: '右へ曲がる', desc: '右に向きを変える' },
  toFoe:   { name: '相手に向かう', desc: '近くのロボに向かって押す' },
  circle:  { name: '回り込む', desc: '相手の横へ回る' },
  brace:   { name: '踏ん張る', desc: '止まって押されにくくなる' },
  toGoal:  { name: 'ゴールに向かう', desc: 'ゴールへまっすぐ。すもうでは土俵のまん中' },
  toItem:  { name: '荷物に向かう', desc: 'いちばん近い荷物を取りに行く' },
};
const MAX_RULES = 6;

// ---- Places ----------------------------------------------------------------------------
// Courses (race, rough) are a centre line. Zones are fractions of it: sand, ice, slope (side ±1).
// Steps are bumps across the road. A maze is corridors of cells; passages join neighbours in a list.
const LOOP_A = [[0, 0], [520, 0], [760, 120], [760, 380], [520, 500], [120, 500], [-120, 380], [-120, 120], [0, 0]];
const twice = pts => pts.concat(pts.slice(1));
const SPIRAL = [[[0, 0], [0, 1], [0, 2], [0, 3], [0, 4], [1, 4], [2, 4], [3, 4], [4, 4], [4, 3], [4, 2], [4, 1], [4, 0], [3, 0], [2, 0], [1, 0], [1, 1], [1, 2], [1, 3], [2, 3], [3, 3], [3, 2], [3, 1], [2, 1], [2, 2]]];
const TREE7 = [
  [[0, 0], [0, 1], [0, 2], [1, 2], [1, 3], [1, 4], [0, 4], [0, 5], [0, 6], [1, 6], [2, 6], [2, 5], [3, 5], [4, 5], [4, 6], [5, 6], [6, 6]],
  [[0, 0], [1, 0], [2, 0], [2, 1], [1, 1]],
  [[0, 2], [0, 3]], [[1, 4], [1, 5]], [[2, 6], [3, 6]], [[5, 6], [5, 5], [6, 5]],
  [[1, 2], [2, 2], [3, 2], [3, 1], [3, 0], [4, 0], [5, 0], [6, 0], [6, 1], [6, 2], [5, 2], [5, 1], [4, 1]],
  [[3, 2], [3, 3], [2, 3], [2, 4]], [[3, 3], [4, 3], [4, 2]],
  [[4, 3], [5, 3], [6, 3], [6, 4], [5, 4], [4, 4], [3, 4]],
];

const STAGES = [
  { type: 'race', name: 'はじめてのコース', goal: '20秒以内にゴール', limit: 20,
    track: { pts: [[0, 0], [420, 0], [760, -120], [1100, -120], [1440, 40], [1800, 40], [2150, -60]], width: 140 },
    hint: 'スタートを押すと、作戦の「進む」で道に沿って走ります。まずは見守ってみよう。', unlock: ['legs.tread'] },
  { type: 'maze', name: 'ぐるぐる迷路', goal: '30秒以内に旗までたどり着く', limit: 30,
    maze: { w: 5, h: 5, paths: SPIRAL, start: [0, 0], dir: 0, goal: [2, 2] },
    hint: '迷路では、かべの前で止まってしまいます。「もし 前に何かある なら 右へ曲がる」を足してみよう。', unlock: ['body.heavy'] },
  { type: 'sumo', name: 'おしだしずもう ドスン', goal: '相手を土俵の外へ押し出す（40秒）', limit: 40,
    foes: ['dosun'],
    hint: 'ドスンは重くて、ふつうに押し合うと動きません。キャタピラで押す力を上げるか、「相手が見える なら 全開」でぶつかろう。', unlock: ['arm.wedge'] },
  { type: 'rough', name: 'でこぼこ坂道', goal: '35秒以内に、落ちず転ばずゴール', limit: 35,
    track: { pts: [[0, 0], [500, 0], [800, 100], [1200, 100], [1500, -20], [1900, -20]], width: 120,
      zones: [[0.24, 0.6, 'slope', 1]], steps: [[0.7, 1.35], [0.82, 1.35]] },
    hint: '坂で速すぎると転びます。段差で止まるのは空回り。「傾いている なら ゆっくり」「空回りしている なら 全開」を試そう。', unlock: ['engine.turbo', 'engine.small'] },
  { type: 'carry', name: 'にもつはこび', goal: '30秒以内に荷物を3つゴールへ運ぶ', limit: 30, need: 3,
    arena: { w: 900, h: 560 }, goalZone: [300, -120, 140, 240], start: [-360, 0],
    items: [[-120, -160], [-60, 170], [80, 20], [-250, 200]],
    hint: '「もし 荷物を持っている なら ゴールに向かう」と「どれでもないとき 荷物に向かう」を組んでみよう。', unlock: ['arm.grabber'] },
  { type: 'race', name: 'すなはまレース', goal: '30秒以内に、ライバルより先にゴール', limit: 30,
    track: { pts: [[0, 0], [400, 0], [700, 120], [1000, 120], [1300, 0], [1600, -80], [1900, 40], [2200, 160], [2500, 100], [2800, 100]], width: 150,
      zones: [[0.22, 0.95, 'sand']] },
    rivals: ['sana'],
    hint: 'タイヤは砂で空回りしておそくなります。キャタピラにすると砂は平気ですが、そのままではおそいので、エンジンも見直そう。', unlock: ['legs.hover'] },
  { type: 'maze', name: 'えだわかれ迷路', goal: '30秒以内に旗までたどり着く', limit: 30,
    maze: { w: 7, h: 7, paths: TREE7, start: [0, 0], dir: 0, goal: [6, 6] },
    hint: '左手をかべにつけて歩くと、いつか出口に着きます。「左があいている なら 左へ曲がる」を「前に何かある なら 右へ曲がる」より上に置こう。', unlock: ['body.light'] },
  { type: 'sumo', name: 'とっしんピョコ', goal: '相手を土俵の外へ押し出す（40秒）', limit: 40,
    foes: ['pyoko'],
    hint: 'ピョコは全開でぶつかって飛ばしてきます。「前から急に近づいてくる なら 踏ん張る」で受け止めて、くさびですくおう。ターボで押し勝つ手もあります。', unlock: [] },
  { type: 'rough', name: 'こおりの谷', goal: '21秒以内に、落ちず転ばずゴール', limit: 21,
    track: { pts: [[0, 0], [400, 0], [600, 160], [520, 380], [760, 520], [1100, 460], [1300, 280], [1700, 280]], width: 90,
      zones: [[0.18, 0.55, 'ice'], [0.62, 0.8, 'slope', -1], [0.82, 0.96, 'ice']], steps: [[0.58, 1.3]] },
    hint: '時間がきびしいので速さがいります。でも速いと氷ですべって谷へ落ちます。「足元の端が近い なら ゆっくり」を一番上に置こう。', unlock: [] },
  { type: 'carry', name: 'にもつのとりあい', goal: '60秒以内に、ライバルより先に荷物を3つ運ぶ', limit: 60, need: 3,
    arena: { w: 900, h: 560 }, goalZone: [300, -120, 140, 240], start: [-360, -140],
    items: [[-120, -160], [-60, 170], [80, 20], [-250, 200], [120, -200], [-300, 40]],
    rivals: ['hakobi'],
    hint: 'ぶつかると荷物を落とします。つかみ手なら落としません。ライバルを「相手に向かう」でじゃまするのも手です。', unlock: [] },
  { type: 'race', name: 'さいごの2周レース', goal: '2周して、ボスより先にゴール（35秒）', limit: 35,
    track: { pts: twice(LOOP_A), width: 130, laps: 2 },
    rivals: ['boss'],
    hint: 'ガレオンは速いうえに、カーブではちゃんとゆっくりします。速さを上げつつ「足元の端が近い なら ゆっくり」でカーブを曲がり切ろう。2周目は「前に通った道」になります。全開ばかりだと、とちゅうで電池が切れます。', unlock: [] },
];

// CPU robots: parts, levels and a program, written with the same conditions and actions.
const FOES = {
  dosun:  { name: 'ドスン', build: { body: 'heavy', legs: 'tire', arm: 'bumper', engine: 'normal' }, lv: {},
            rules: [{ c: 'edge', a: 'toGoal' }, { c: 'see', a: 'toFoe' }], fallback: 'circle', color: '#c7562f', antenna: 'horns', about: '重くて力持ち。まっすぐ押してくる' },
  pyoko:  { name: 'ピョコ', build: { body: 'light', legs: 'tire', arm: 'bumper', engine: 'turbo' }, lv: { engine: 2 },
            rules: [{ c: 'edge', a: 'toGoal' }, { c: 'see', a: 'full' }], fallback: 'circle', color: '#e85a6a', antenna: 'spring', about: '遠くから全開でぶつかって飛ばす' },
  sana:   { name: 'サーナ', build: { body: 'normal', legs: 'tread', arm: 'bumper', engine: 'normal' }, lv: {},
            rules: [{ c: 'edge', a: 'slow' }], fallback: 'go', color: '#e8a33c', antenna: 'fin', about: 'キャタピラで砂もそこそこ走る' },
  hakobi: { name: 'ハコビ', build: { body: 'normal', legs: 'tire', arm: 'grabber', engine: 'normal' }, lv: {},
            rules: [{ c: 'holding', a: 'toGoal' }], fallback: 'toItem', color: '#d4743a', antenna: 'ball', about: '荷物を休まず運ぶ' },
  boss:   { name: 'ガレオン', build: { body: 'normal', legs: 'tire', arm: 'bumper', engine: 'turbo' }, lv: { engine: 2 },
            rules: [{ c: 'edge', a: 'slow' }, { c: 'closing', a: 'slow' }], fallback: 'go', color: '#9e2f2f', antenna: 'crown', about: 'ボス。ターボで速く、カーブでは速さをおさえる' },
};

// ---- Stats from a build --------------------------------------------------------------
function statsOf(build, lv) {
  lv = lv || {};
  const b = PARTS.body[build.body], l = PARTS.legs[build.legs], a = PARTS.arm[build.arm], e = PARTS.engine[build.engine];
  const weight = b.weight + l.weight + a.weight + e.weight;
  const power = e.power * lvMul(lv.engine);
  const speed = l.speed * lvMul(lv.legs) * power / weight * tv('speed_k', 38);
  const drive = Math.min(power * l.traction, weight * l.traction * tv('grip_force_k', 9));
  return {
    weight, power, speed, force: drive * a.push * lvMul(lv.arm),
    accel: drive / weight * tv('accel_k', 26),
    stab: b.stab * l.stab * lvMul(lv.body), size: b.size,
    grip: l.grip, turn: l.turn, sand: l.sand, ice: l.ice,
    climb: l.climb * lvMul(lv.legs) * Math.sqrt(power / weight / 4.1),
    knock: a.knock * lvMul(lv.arm), grab: a.grab, lift: a.lift,
    batt: b.batt * lvMul(lv.body), // battery: how long it can run; a dash uses it fastest
  };
}

// ---- Courses -----------------------------------------------------------------------------
function buildTrack(t) {
  const P = t.pts, out = [];
  for (let i = 0; i < P.length - 1; i++) { // Catmull-Rom through the points
    const p0 = P[Math.max(0, i - 1)], p1 = P[i], p2 = P[i + 1], p3 = P[Math.min(P.length - 1, i + 2)];
    const seg = Math.hypot(p2[0] - p1[0], p2[1] - p1[1]), n = Math.max(4, Math.ceil(seg / 8));
    for (let k = 0; k < n; k++) {
      const s = k / n, s2 = s * s, s3 = s2 * s;
      const f = (a, b, c, d) => 0.5 * (2 * b + (-a + c) * s + (2 * a - 5 * b + 4 * c - d) * s2 + (-a + 3 * b - 3 * c + d) * s3);
      out.push({ x: f(p0[0], p1[0], p2[0], p3[0]), y: f(p0[1], p1[1], p2[1], p3[1]) });
    }
  }
  out.push({ x: P[P.length - 1][0], y: P[P.length - 1][1] });
  let d = 0;
  for (let i = 0; i < out.length; i++) {
    if (i) d += Math.hypot(out[i].x - out[i - 1].x, out[i].y - out[i - 1].y);
    out[i].d = d;
  }
  for (let i = 0; i < out.length; i++) {
    const a = out[Math.max(0, i - 1)], b = out[Math.min(out.length - 1, i + 1)];
    out[i].ang = Math.atan2(b.y - a.y, b.x - a.x);
  }
  const len = d, zones = t.zones || [];
  for (const p of out) {
    const z = zones.find(([s0, s1]) => p.d >= s0 * len && p.d <= s1 * len);
    p.zone = z ? z[2] : ''; p.side = z ? (z[3] || 0) : 0;
  }
  return { pts: out, len, width: t.width, laps: t.laps || 1, steps: (t.steps || []).map(([f, h]) => ({ d: f * len, h })) };
}
function nearestOn(track, x, y, from) { // search a window around the last index
  const P = track.pts; let best = from, bd = Infinity;
  const lo = Math.max(0, from - 10), hi = Math.min(P.length - 1, from + 60);
  for (let i = lo; i <= hi; i++) { const d = (P[i].x - x) ** 2 + (P[i].y - y) ** 2; if (d < bd) { bd = d; best = i; } }
  return { i: best, dist: Math.sqrt(bd) };
}
function indexAt(track, d) { const P = track.pts; let i = 0; while (i < P.length - 1 && P[i].d < d) i++; return i; }
const angDiff = (a, b) => { let d = b - a; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; return d; };

// ---- Mazes -------------------------------------------------------------------------------
const CELL = 80;
const DIRS = [[0, 1], [1, 0], [0, -1], [-1, 0]]; // as [drow, dcol]: 0 east, 1 south, 2 west, 3 north
function buildMaze(z) {
  const open = new Set(), key = (r, c, d) => r + ',' + c + ',' + d;
  for (const path of z.paths) for (let i = 0; i + 1 < path.length; i++) {
    const [r1, c1] = path[i], [r2, c2] = path[i + 1];
    const d = DIRS.findIndex(([dr, dc]) => r1 + dr === r2 && c1 + dc === c2);
    open.add(key(r1, c1, d)); open.add(key(r2, c2, (d + 2) % 4));
  }
  return { w: z.w, h: z.h, open: (r, c, d) => open.has(key(r, c, d)), start: z.start, dir: z.dir, goal: z.goal,
    x0: -z.w * CELL / 2, y0: -z.h * CELL / 2 };
}
const cellXY = (mz, r, c) => [mz.x0 + (c + 0.5) * CELL, mz.y0 + (r + 0.5) * CELL];

// ---- A match --------------------------------------------------------------------------
function makeBot(def, side) {
  const s = statsOf(def.build, def.lv);
  return { build: def.build, lv: def.lv || {}, rules: def.rules || [], fallback: def.fallback || 'go', s, side,
    x: 0, y: 0, vx: 0, vy: 0, h: 0, rule: -1, act: def.fallback || 'go', think: 0,
    dashT: 0, dashCd: 0, backT: 0, turnTo: null, impactT: 0, liftT: 0, pushedT: 0, spinT: 0, slipAcc: 0, sideCool: 0,
    braced: false, holding: null, ti: 0, prog: 0, visited: new Map(), stepsDone: new Set(),
    batt: s.batt, empty: false, offT: 0, sandT: 0, spinSum: 0, tiltFast: 0, drops: 0, delivered: 0, bumps: 0, moves: 0, out: false, fell: '', done: false, doneT: 0 };
}

function newMatch(stageIndex, player) {
  const st = STAGES[stageIndex];
  const m = { stage: st, index: stageIndex, type: st.type, t: 0, over: false, win: false, reason: '', log: [], items: [] };
  const me = makeBot(player, 'me');
  m.me = me; m.bots = [me];
  const others = (st.foes || st.rivals || []).map((k, j) => { const b = makeBot(FOES[k], 'foe' + j); b.kind = k; return b; });
  m.bots.push(...others); m.foe = others[0] || null;
  if (st.track) {
    m.track = buildTrack(st.track);
    const p0 = m.track.pts[0], nx = -Math.sin(p0.ang), ny = Math.cos(p0.ang);
    m.bots.forEach((b, j) => { const off = m.bots.length > 1 ? (j ? 1 : -1) * 32 : 0; b.x = p0.x + nx * off; b.y = p0.y + ny * off; b.h = p0.ang; });
  } else if (st.maze) {
    m.maze = buildMaze(st.maze);
    const [r, c] = m.maze.start; [me.x, me.y] = cellXY(m.maze, r, c);
    me.cell = [r, c]; me.dir = m.maze.dir; me.h = Math.atan2(DIRS[me.dir][0], DIRS[me.dir][1]); me.mv = null;
    me.visited.set(r + ',' + c, 0);
  } else if (st.type === 'sumo') {
    m.ring = tv('ring_radius', 260);
    me.x = -150; me.h = 0;
    if (m.foe) { m.foe.x = 150; m.foe.h = Math.PI; }
  } else { // carry
    m.arena = st.arena; m.goalZone = st.goalZone;
    m.items = st.items.map(([x, y]) => ({ x, y, by: null, done: false }));
    [me.x, me.y] = st.start; me.h = 0;
    others.forEach(b => { b.x = st.start[0]; b.y = -st.start[1] || 140; b.h = 0; });
  }
  if (!m.maze) for (const b of m.bots) markVisit(m, b);
  return m;
}

const othersOf = (m, b) => m.bots.filter(o => o !== b && !o.out);
function nearestBot(m, b) {
  let best = null, bd = Infinity;
  for (const o of othersOf(m, b)) { const d = Math.hypot(o.x - b.x, o.y - b.y); if (d < bd) { bd = d; best = o; } }
  return best;
}
const vkey = (x, y) => Math.floor(x / 50) + ',' + Math.floor(y / 50);
function markVisit(m, b) { const k = vkey(b.x, b.y); if (!b.visited.has(k)) b.visited.set(k, m.t); }

// Is a point a wall (something solid) for the forward sensor?
function solidAt(m, x, y, b) {
  if (m.track && m.type === 'race') { const n = nearestOn(m.track, x, y, b.ti); return n.dist > m.track.width / 2 + 70; }
  if (m.arena) return Math.abs(x) > m.arena.w / 2 || Math.abs(y) > m.arena.h / 2;
  return false;
}
// Is a point past the edge (road edge, cliff, ring line)?
function pastEdge(m, x, y, b, margin) {
  margin = margin || 0;
  if (m.track) { const n = nearestOn(m.track, x, y, b.ti); return n.dist > m.track.width / 2 - (m.type === 'rough' ? 8 : 0) - margin; }
  if (m.ring) return Math.hypot(x, y) > m.ring - 12 - margin;
  return false;
}
// What is straight ahead: distance and closing speed (walls and robots).
function lookAhead(m, b, maxD) {
  const hx = Math.cos(b.h), hy = Math.sin(b.h), vf = b.vx * hx + b.vy * hy;
  for (let d = b.s.size; d <= maxD; d += 10) {
    const x = b.x + hx * d, y = b.y + hy * d;
    if (solidAt(m, x, y, b)) return { d: d - b.s.size, closing: vf };
    for (const o of othersOf(m, b)) if (Math.hypot(o.x - x, o.y - y) < o.s.size) return { d: Math.max(0, d - b.s.size - o.s.size * 0.5), closing: vf - (o.vx * hx + o.vy * hy) };
  }
  return null;
}
function sideOpen(m, b, sgn) { // sgn -1 = left, +1 = right of the heading
  if (m.maze) return b.atCenter && !b.sidesOff && m.maze.open(b.cell[0], b.cell[1], (b.dir + (sgn < 0 ? 3 : 1)) % 4);
  if (b.sideCool > 0) return false;
  const a = b.h + sgn * Math.PI / 2;
  for (let d = b.s.size; d <= b.s.size + 70; d += 10) {
    const x = b.x + Math.cos(a) * d, y = b.y + Math.sin(a) * d;
    if (solidAt(m, x, y, b) || pastEdge(m, x, y, b)) return false;
  }
  for (const o of othersOf(m, b)) { const dx = o.x - b.x, dy = o.y - b.y; if (Math.hypot(dx, dy) < b.s.size + o.s.size + 70 && Math.abs(angDiff(a, Math.atan2(dy, dx))) < 0.5) return false; }
  return true;
}
function nearStep(m, b) { const d = m.track.pts[b.ti].d; return m.track.steps.some(s => d > s.d - 60 && d < s.d + 10 && !b.stepsDone.has(s.d)); }

// ---- Battery: every move uses it, a dash three times as fast; when it runs out the robot crawls
function useBatt(m, b, f, dt) {
  if (b.empty || f <= 0) return;
  b.batt -= tv('batt_use', 2) * (b.s.power / 62) * f * dt;
  if (b.batt <= 0) { b.batt = 0; b.empty = true; b.dashT = 0; m.log.push({ t: m.t, who: b.side, kind: 'empty' }); }
}
const emptyMul = b => b.empty ? tv('empty_mul', 0.35) : 1;

function condTrue(m, b, c) {
  switch (c) {
    case 'front':
      if (m.maze) return b.atCenter && !m.maze.open(b.cell[0], b.cell[1], b.dir);
      return !!lookAhead(m, b, b.s.size + 70) || (m.track && m.type === 'rough' && nearStep(m, b));
    case 'closing': {
      if (m.maze) return false;
      const a = lookAhead(m, b, 240); return !!a && a.closing > 20 && a.d / a.closing < tv('ttc', 0.9);
    }
    case 'leftOpen': return sideOpen(m, b, -1);
    case 'rightOpen': return sideOpen(m, b, 1);
    case 'edge':
      if (m.maze) return false;
      if (pastEdge(m, b.x, b.y, b)) return false; // already over the line: the sensor sees no edge ahead
      return pastEdge(m, b.x + Math.cos(b.h) * (b.s.size + 34), b.y + Math.sin(b.h) * (b.s.size + 34), b) || pastEdge(m, b.x, b.y, b, b.s.size * 0.8);
    case 'impact': return b.impactT > 0;
    case 'see': {
      if (m.maze) return false;
      for (const o of othersOf(m, b)) { const dx = o.x - b.x, dy = o.y - b.y; if (Math.hypot(dx, dy) < 360 && Math.abs(angDiff(b.h, Math.atan2(dy, dx))) < 0.45) return true; }
      return false;
    }
    case 'tilt': return b.liftT > 0 || (!!m.track && m.type === 'rough' && (m.track.pts[b.ti].zone === 'slope' || nearStep(m, b)));
    case 'spin': return b.spinT > 0;
    case 'pushed': return b.pushedT > 0;
    case 'visited': {
      if (m.maze) { const [dr, dc] = DIRS[b.dir]; return b.atCenter && m.maze.open(b.cell[0], b.cell[1], b.dir) && b.visited.has((b.cell[0] + dr) + ',' + (b.cell[1] + dc)); }
      const k = vkey(b.x + Math.cos(b.h) * 70, b.y + Math.sin(b.h) * 70);
      return b.visited.has(k) && m.t - b.visited.get(k) > 4;
    }
    case 'holding': return !!b.holding;
    case 'low': return b.batt < b.s.batt * tv('low_frac', 0.3);
  }
  return false;
}

function choose(m, b) {
  for (let i = 0; i < b.rules.length; i++) { const r = b.rules[i]; if (CONDS[r.c] && ACTS[r.a] && condTrue(m, b, r.c)) return { i, a: r.a }; }
  return { i: -1, a: b.fallback };
}

// ---- Moving in a maze: cell to cell, decisions at each cell centre (like a micromouse) -----
function stepMazeBot(m, b, dt) {
  const mz = m.maze, s = b.s;
  b.impactT = Math.max(0, b.impactT - dt); b.spinT = Math.max(0, b.spinT - dt);
  b.dashT = Math.max(0, b.dashT - dt); b.dashCd = Math.max(0, b.dashCd - dt);
  if (b.turnTo != null) { // turning in place
    const dh = angDiff(b.h, b.turnTo), mx = s.turn * 1.6 * dt;
    if (Math.abs(dh) <= mx) { b.h = b.turnTo; b.turnTo = null; } else b.h += Math.sign(dh) * mx;
    return;
  }
  if (b.mv) { // driving to the next cell centre
    const [tx, ty] = b.mv.to, dx = tx - b.x, dy = ty - b.y, d = Math.hypot(dx, dy);
    const v = s.speed * (b.mv.mul || 1) * (b.dashT > 0 ? tv('dash_mul', 1.45) : 1) * emptyMul(b);
    useBatt(m, b, b.dashT > 0 ? 3 : (b.mv.mul || 1), dt);
    b.vx = dx / (d || 1) * v; b.vy = dy / (d || 1) * v;
    if (d <= v * dt) {
      b.x = tx; b.y = ty; b.cell = b.mv.cell; b.mv = null; b.vx = b.vy = 0;
      const k = b.cell[0] + ',' + b.cell[1]; if (!b.visited.has(k)) b.visited.set(k, m.t); b.moves++;
    } else { b.x += b.vx * dt; b.y += b.vy * dt; }
    return;
  }
  if (b.wait > 0) { b.wait -= dt; return; }
  // at a cell centre: read the program. After a turn the side sensors rest for one read, so
  // "left is open -> turn left" does not spin the robot round and round.
  b.atCenter = true; b.sidesOff = !!b.justTurned;
  const ch = choose(m, b); b.rule = ch.i; b.act = ch.a;
  b.atCenter = false;
  const a = ch.a, [r, c] = b.cell;
  const resetTurns = () => { b.justTurned = false; b.turns = 0; };
  const startTurn = nd => {
    b.turns = (b.turns || 0) + 1;
    if (b.turns > 3) { resetTurns(); b.wait = 0.3; return; }
    b.dir = nd; b.turnTo = Math.atan2(DIRS[nd][0], DIRS[nd][1]); b.justTurned = true;
  };
  const drive = (dir, mul) => {
    resetTurns();
    if (mz.open(r, c, dir)) { const [dr, dc] = DIRS[dir]; b.mv = { cell: [r + dr, c + dc], to: cellXY(mz, r + dr, c + dc), mul }; }
    else { b.impactT = 0.4; b.spinT = 0.5; b.bumps++; b.wait = 0.35; m.log.push({ t: m.t, who: b.side, kind: 'bump', x: b.x + Math.cos(b.h) * 30, y: b.y + Math.sin(b.h) * 30 }); }
  };
  if (a === 'left') startTurn((b.dir + 3) % 4);
  else if (a === 'right') startTurn((b.dir + 1) % 4);
  else if (a === 'toGoal') {
    const [gr, gc] = mz.goal; let best = -1, bd = Infinity;
    for (const k of [b.dir, (b.dir + 1) % 4, (b.dir + 3) % 4, (b.dir + 2) % 4]) if (mz.open(r, c, k)) { const d = Math.abs(gr - r - DIRS[k][0]) + Math.abs(gc - c - DIRS[k][1]); if (d < bd) { bd = d; best = k; } }
    if (best < 0) { resetTurns(); b.wait = 0.3; } else if (best !== b.dir) startTurn(best); else drive(b.dir, 1);
  }
  else if (a === 'stop' || a === 'brace') { resetTurns(); b.wait = 0.3; }
  else if (a === 'back') {
    resetTurns(); const k = (b.dir + 2) % 4;
    if (mz.open(r, c, k)) { const [dr, dc] = DIRS[k]; b.mv = { cell: [r + dr, c + dc], to: cellXY(mz, r + dr, c + dc), mul: 0.6 }; } else b.wait = 0.3;
  }
  else { // go, full, slow and the actions that need another robot or an item: just go on
    if (a === 'full' && b.dashCd <= 0 && !b.empty) { b.dashT = 1.2; b.dashCd = 3; }
    drive(b.dir, a === 'slow' ? tv('slow_mul', 0.55) : 1);
  }
}

// ---- Moving everywhere else: driving with grip, slopes, steps and shoving -----------------
function stepBot(m, b, dt) {
  if (b.out || b.done) return;
  if (m.maze) return stepMazeBot(m, b, dt);
  const s = b.s;
  b.think -= dt;
  b.impactT = Math.max(0, b.impactT - dt); b.liftT = Math.max(0, b.liftT - dt); b.pushedT = Math.max(0, b.pushedT - dt);
  b.spinT = Math.max(0, b.spinT - dt); b.sideCool = Math.max(0, b.sideCool - dt);
  if (b.think <= 0 && b.backT <= 0 && b.turnTo == null) { const ch = choose(m, b); b.rule = ch.i; b.act = ch.a; b.think = 0.1; }
  const act = b.act;
  let terrain = 1, gripMul = 1, P = null;
  if (m.track) {
    const n = nearestOn(m.track, b.x, b.y, b.ti); b.ti = n.i; P = m.track.pts[n.i];
    b.prog = Math.max(b.prog, P.d);
    if (P.zone === 'sand') { terrain *= s.sand; b.sandT += dt; if (s.sand < 0.6) b.spinT = Math.max(b.spinT, 0.15); }
    if (P.zone === 'ice') gripMul *= s.ice;
    if (m.type === 'race' && n.dist > m.track.width / 2) { terrain *= tv('offroad_mul', 0.2); b.offT += dt; }
  }
  // what the robot wants: a direction (tx, ty) and a share of its top speed
  let tx = Math.cos(b.h), ty = Math.sin(b.h), want = 1, reverse = false;
  const dirTo = (x, y) => { const d = Math.hypot(x - b.x, y - b.y) || 1; return [(x - b.x) / d, (y - b.y) / d, d]; };
  const follow = () => { // the robot's own way forward: along the road, or straight on
    if (m.track) { const T = m.track.pts[indexAt(m.track, P.d + tv('lookahead', 80))]; [tx, ty] = dirTo(T.x, T.y); }
  };
  const goalPoint = () => m.track ? [m.track.pts[m.track.pts.length - 1].x, m.track.pts[m.track.pts.length - 1].y]
    : m.goalZone ? [m.goalZone[0] + m.goalZone[2] / 2, m.goalZone[1] + m.goalZone[3] / 2] : [0, 0];
  b.braced = false;
  if (b.backT > 0) { b.backT -= dt; reverse = true; want = 0.6; }
  else if (b.turnTo != null) {
    const dh = angDiff(b.h, b.turnTo);
    if (Math.abs(dh) < 0.08) { b.turnTo = null; b.sideCool = 0.6; } else { tx = Math.cos(b.turnTo); ty = Math.sin(b.turnTo); want = 0.25; }
  }
  else if (act === 'go' || act === 'full' || act === 'slow') {
    follow();
    if (act === 'slow') want = tv('slow_mul', 0.55);
    if (act === 'full' && b.dashCd <= 0 && !b.empty) { b.dashT = 1.2; b.dashCd = 3.2; }
  }
  else if (act === 'stop') want = 0;
  else if (act === 'brace') { want = 0; b.braced = true; }
  else if (act === 'back') { b.backT = 0.5; reverse = true; want = 0.6; }
  else if (act === 'left' || act === 'right') { b.turnTo = b.h + (act === 'left' ? -1 : 1) * Math.PI / 2; tx = Math.cos(b.turnTo); ty = Math.sin(b.turnTo); want = 0.25; }
  else if (act === 'toFoe' || act === 'circle') {
    const o = nearestBot(m, b);
    if (!o) follow();
    else {
      const [ox, oy, d] = dirTo(o.x, o.y);
      if (act === 'toFoe') { tx = ox; ty = oy; }
      else { const sd = b.side === 'me' ? 1 : -1, rr = (s.size + o.s.size) * 2.4, k = (d - rr) / rr; tx = -oy * sd + ox * k; ty = ox * sd + oy * k; }
    }
  }
  else if (act === 'toGoal') { const [gx, gy] = goalPoint(); const [dx, dy, d] = dirTo(gx, gy); tx = dx; ty = dy; if (m.ring && d < 30) want = 0; }
  else if (act === 'toItem') {
    let best = null, bd = Infinity;
    for (const it of m.items) if (!it.done && !it.by) { const d = Math.hypot(it.x - b.x, it.y - b.y); if (d < bd) { bd = d; best = it; } }
    if (best && !b.holding) { const [dx, dy] = dirTo(best.x, best.y); tx = dx; ty = dy; } else follow();
  }
  b.dashT = Math.max(0, b.dashT - dt); b.dashCd = Math.max(0, b.dashCd - dt);
  const dashMul = b.dashT > 0 ? tv('dash_mul', 1.45) : 1;
  // turn toward the wanted direction; grip caps how hard it can turn at speed
  if (Math.hypot(tx, ty) > 0.001 && !reverse) {
    const vNow = Math.hypot(b.vx, b.vy), gripTurn = s.grip * gripMul * tv('corner_g', 260) / Math.max(40, vNow);
    const goal = Math.atan2(ty, tx), dh = angDiff(b.h, goal), mx = Math.min(s.turn, gripTurn) * dt;
    b.h += Math.max(-mx, Math.min(mx, dh));
    if (Math.abs(dh) > 1.6 && !m.track) want *= 0.3; // turn round before driving off
  }
  const hx = Math.cos(b.h), hy = Math.sin(b.h);
  useBatt(m, b, b.dashT > 0 ? 3 : b.braced ? 0.5 : Math.max(0.1, want), dt);
  const vMax = s.speed * terrain * dashMul * (b.holding && !s.grab ? 0.85 : 1) * emptyMul(b);
  let vf = b.vx * hx + b.vy * hy, vl = -b.vx * hy + b.vy * hx;
  const target = (reverse ? -1 : 1) * vMax * want;
  const lifted = b.liftT > 0 ? 0.35 : 1;
  const acc = s.accel * dashMul * (terrain < 1 ? 0.7 : 1) * lifted * (b.empty ? 0.4 : 1) * dt;
  if (vf < target) vf = Math.min(target, vf + acc); else vf = Math.max(target, vf - acc * 1.6);
  vl *= Math.exp(-s.grip * gripMul * lifted * tv('lat_grip_k', 3.2) * dt);
  b.vx = vf * hx - vl * hy; b.vy = vf * hy + vl * hx;
  // a side slope pulls the robot downhill; slippery legs slide more; going fast on it tips you over
  if (P && P.zone === 'slope') {
    const nx = -Math.sin(P.ang) * P.side, ny = Math.cos(P.ang) * P.side;
    const g = tv('slope_g', 70) / Math.max(0.4, s.grip * gripMul);
    b.vx += nx * g * dt; b.vy += ny * g * dt;
    if (Math.hypot(b.vx, b.vy) > tv('tip_speed', 150) * s.stab) b.tiltFast += dt; else b.tiltFast = Math.max(0, b.tiltFast - dt);
  } else b.tiltFast = Math.max(0, b.tiltFast - dt * 2);
  const ox = b.x, oy = b.y;
  let blocked = false;
  b.x += b.vx * dt; b.y += b.vy * dt;
  // steps across the road: climb if strong enough (a dash helps), else stop and spin
  if (m.track) {
    const n2 = nearestOn(m.track, b.x, b.y, b.ti), d2 = m.track.pts[n2.i].d;
    for (const st of m.track.steps) {
      if (b.stepsDone.has(st.d)) continue;
      if (d2 >= st.d - s.size * 0.5 && P.d < st.d + 5) {
        if (s.climb * (b.dashT > 0 ? 1.4 : 1) >= st.h) { b.stepsDone.add(st.d); b.vx *= 0.6; b.vy *= 0.6; }
        else { b.x = ox; b.y = oy; b.vx *= 0.1; b.vy *= 0.1; blocked = true; if (want > 0.3 && !reverse) { b.spinT = 0.3; b.spinSum += dt; } }
      }
    }
  }
  // wheels turning but the robot not moving: 空回り
  const moved = Math.hypot(b.x - ox, b.y - oy) / dt;
  if (!blocked && want >= 0.5 && !reverse && b.turnTo == null && moved < Math.abs(target) * 0.3 && Math.abs(target) > 30) { b.slipAcc += dt; if (b.slipAcc > 0.25) { b.spinT = 0.3; b.spinSum += dt; } }
  else b.slipAcc = 0;
  // walls
  if (m.track && m.type === 'race') {
    const n3 = nearestOn(m.track, b.x, b.y, b.ti), Q = m.track.pts[n3.i], lim = m.track.width / 2 + 70;
    if (n3.dist > lim) {
      const k = lim / n3.dist; b.x = Q.x + (b.x - Q.x) * k; b.y = Q.y + (b.y - Q.y) * k;
      if (Math.hypot(b.vx, b.vy) > tv('impact_v', 70)) gotImpact(m, b);
      b.vx *= 0.3; b.vy *= 0.3;
    }
  } else if (m.arena) {
    const hw = m.arena.w / 2 - s.size, hh = m.arena.h / 2 - s.size, sp = Math.hypot(b.vx, b.vy);
    let hitW = false;
    if (b.x < -hw) { b.x = -hw; b.vx = Math.abs(b.vx) * 0.3; hitW = true; } if (b.x > hw) { b.x = hw; b.vx = -Math.abs(b.vx) * 0.3; hitW = true; }
    if (b.y < -hh) { b.y = -hh; b.vy = Math.abs(b.vy) * 0.3; hitW = true; } if (b.y > hh) { b.y = hh; b.vy = -Math.abs(b.vy) * 0.3; hitW = true; }
    if (hitW && sp > tv('impact_v', 70)) gotImpact(m, b);
  }
  // items: pick up on touch, carry in front, deliver in the goal zone
  if (m.items.length) {
    if (!b.holding) for (const it of m.items) {
      if (it.done || it.by) continue;
      if (Math.hypot(it.x - (b.x + hx * s.size), it.y - (b.y + hy * s.size)) < s.size * 0.6 + 16) { it.by = b; b.holding = it; break; }
    }
    if (b.holding) {
      const it = b.holding; it.x = b.x + hx * (s.size + 12); it.y = b.y + hy * (s.size + 12);
      const g = m.goalZone;
      if (it.x > g[0] && it.x < g[0] + g[2] && it.y > g[1] && it.y < g[1] + g[3]) { it.done = true; it.by = null; b.holding = null; b.delivered++; m.log.push({ t: m.t, who: b.side, kind: 'deliver' }); }
    }
  }
  markVisit(m, b);
}

function gotImpact(m, b) {
  b.impactT = 0.4; b.bumps++;
  if (b.holding && !b.s.grab) {
    const it = b.holding; it.by = null; b.holding = null; b.drops++;
    it.x -= Math.cos(b.h) * 40; it.y -= Math.sin(b.h) * 40;
    m.log.push({ t: m.t, who: b.side, kind: 'drop' });
  }
}

// Two robots touching: momentum, a bumper's knock, a wedge's lift, and the shoving contest.
const STEP_DT = 1 / 60;
function collide(m, a, b) {
  const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 0.001, r = a.s.size + b.s.size;
  if (d >= r) return;
  const nx = dx / d, ny = dy / d, ov = r - d;
  const ma = a.s.weight * (a.braced ? 1.8 : 1), mb = b.s.weight * (b.braced ? 1.8 : 1);
  a.x -= nx * ov * mb / (ma + mb); a.y -= ny * ov * mb / (ma + mb);
  b.x += nx * ov * ma / (ma + mb); b.y += ny * ov * ma / (ma + mb);
  const va = a.vx * nx + a.vy * ny, vb = b.vx * nx + b.vy * ny, closing = va - vb;
  const aFace = Math.cos(a.h) * nx + Math.sin(a.h) * ny, bFace = -Math.cos(b.h) * nx - Math.sin(b.h) * ny;
  if (closing > 0) {
    const v = (ma * va + mb * vb) / (ma + mb);
    a.vx += (v - va) * nx; a.vy += (v - va) * ny; b.vx += (v - vb) * nx; b.vy += (v - vb) * ny;
    if (closing > tv('impact_v', 70)) {
      gotImpact(m, a); gotImpact(m, b);
      m.log.push({ t: m.t, who: a.side, kind: 'bump', x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
      const kick = (p, q, sx, sy, face) => {
        if (face < 0.6) return;
        const J = p.s.knock * (p.s.power / 62) * (p.dashT > 0 ? 1.5 : 1) * Math.min(1.5, closing / 120) * (q.braced ? 0.25 : 1);
        const k = tv('knock_k', 2.5) / q.s.weight; q.vx += sx * J * k; q.vy += sy * J * k;
      };
      kick(a, b, nx, ny, aFace); kick(b, a, -nx, -ny, bFace);
    }
  }
  if (a.s.lift && aFace > 0.75 && bFace > -0.2) b.liftT = 0.35;
  if (b.s.lift && bFace > 0.75 && aFace > -0.2) a.liftT = 0.35;
  // shoving: each robot's driving force toward the other; the net moves both
  const push = (p, face) => face > 0.3 && !p.braced && p.backT <= 0 ? p.s.force * (p.liftT > 0 ? 0.35 : 1) * (p.dashT > 0 ? 1.3 : 1) * (p.empty ? 0.4 : 1) : 0;
  const hold = p => p.braced ? p.s.force * 0.9 * (p.liftT > 0 ? 0.35 : 1) * (p.empty ? 0.4 : 1) + p.s.weight * 6 : 0; // bracing resists like a planted foot
  let net = push(a, aFace) - push(b, bFace);
  if (net > 0) net = Math.max(0, net - hold(b)); else if (net < 0) net = Math.min(0, net + hold(a));
  const mv = net / (ma + mb) * tv('shove_k', 4) * STEP_DT;
  a.x += nx * mv; a.y += ny * mv; b.x += nx * mv; b.y += ny * mv;
  if (net > 1) b.pushedT = 0.3; else if (net < -1) a.pushedT = 0.3;
}

function stepMatch(m, dt) {
  if (m.over) return;
  m.t += dt;
  for (const b of m.bots) stepBot(m, b, dt);
  for (let i = 0; i < m.bots.length; i++) for (let j = i + 1; j < m.bots.length; j++) if (!m.bots[i].out && !m.bots[j].out) collide(m, m.bots[i], m.bots[j]);
  const me = m.me, end = (win, reason) => { m.over = true; m.win = win; m.reason = reason; };
  const left = () => Math.max(1, Math.round((1 - me.prog / m.track.len) * 100));
  if (m.type === 'race') {
    const goal = m.track.len - 30;
    for (const b of m.bots) if (!b.done && b.prog >= goal) { b.done = true; b.doneT = m.t; }
    const rival = m.bots.find(b => b !== me && b.done);
    if (me.done) end(true, 'ゴール！ ' + m.t.toFixed(1) + '秒');
    else if (rival) end(false, FOES[rival.kind].name + 'に先にゴールされた');
    else if (m.t >= m.stage.limit) end(false, '時間切れ（ゴールまであと ' + left() + '%）');
  } else if (m.type === 'rough') {
    const n = nearestOn(m.track, me.x, me.y, me.ti);
    if (n.dist > m.track.width / 2 + 8) { me.fell = 'fall'; end(false, '谷に落ちてしまった'); }
    else if (me.tiltFast > tv('tip_time', 0.35)) { me.fell = 'tip'; end(false, '坂で転んでしまった'); }
    else if (me.prog >= m.track.len - 30) end(true, 'ゴール！ ' + m.t.toFixed(1) + '秒');
    else if (m.t >= m.stage.limit) end(false, '時間切れ（ゴールまであと ' + left() + '%）');
  } else if (m.type === 'maze') {
    if (me.cell[0] === m.maze.goal[0] && me.cell[1] === m.maze.goal[1] && !me.mv) end(true, '旗に着いた！ ' + m.t.toFixed(1) + '秒');
    else if (m.t >= m.stage.limit) end(false, '時間切れ。旗に着けなかった');
  } else if (m.type === 'sumo') {
    for (const b of m.bots) if (!b.out && Math.hypot(b.x, b.y) > m.ring) b.out = true;
    if (me.out) end(false, '土俵の外に出てしまった');
    else if (m.bots.every(b => b === me || b.out)) end(true, '土俵の外へ押し出した！');
    else if (m.t >= m.stage.limit) end(false, '時間切れ。押し出せなかった');
  } else { // carry
    const need = m.stage.need, rival = m.bots.find(b => b !== me && b.delivered >= need);
    if (me.delivered >= need) end(true, '荷物を' + need + 'つ運んだ！ ' + m.t.toFixed(1) + '秒');
    else if (rival) end(false, FOES[rival.kind].name + 'に先に運ばれた');
    else if (m.t >= m.stage.limit) end(false, '時間切れ（運べたのは ' + me.delivered + 'つ）');
  }
}

// Why it failed, in a line, from what happened in the match.
function diagnose(m) {
  if (m.win) return '';
  const me = m.me;
  if (me.empty) return 'とちゅうで電池が切れて、のろのろ走りになりました。全開を使う場所をしぼるか、「電池が少ない なら ゆっくり」を足そう。';
  if (m.type === 'race') {
    if (me.offT > 2) return '道の外を ' + me.offT.toFixed(1) + '秒 走っていました。カーブで端に寄っています。';
    if (me.sandT > 3 && me.s.sand < 0.6) return '砂の上で ' + me.sandT.toFixed(1) + '秒 空回りしていました。';
    if (me.bumps > 3) return 'かべやライバルに ' + me.bumps + '回 ぶつかっています。';
    return me.prog / m.track.len < 0.8 ? '速さがかなり足りません。軽くするか、エンジンを見直そう。' : 'あと少し速さが足りません。全開を使う場所を考えよう。';
  }
  if (m.type === 'rough') {
    if (me.fell === 'fall') return 'すべって道の端から落ちました。端が近いときにゆっくりするか、すべりにくい足にしよう。';
    if (me.fell === 'tip') return '坂を速く走りすぎて転びました。傾いているときはゆっくり、または転びにくい体と足に。';
    if (me.spinSum > 1.5) return '段差の前で ' + me.spinSum.toFixed(1) + '秒 空回りしていました。全開で勢いをつけるか、段差に強い足に。';
    return 'ゴールまでの速さが足りません。';
  }
  if (m.type === 'maze') {
    if (!me.moves) return 'かべの前で止まったままです。前に何かあるときに曲がる作戦を足そう。';
    if (me.bumps > 4) return 'かべに ' + me.bumps + '回 ぶつかって止まっています。';
    return '同じ道を行ったり来たりしています。左か右のかべに沿って進む作戦を考えよう。';
  }
  if (m.type === 'sumo') {
    if (!me.out) return '押し出す力が足りません。相手に向かう作戦や、押す力を見直そう。';
    return me.bumps > 2 ? '強くぶつかられて飛ばされました。端ではまん中へ戻るか、踏ん張ろう。' : '押し合いで負けました。重い体・キャタピラ・踏ん張るを試そう。';
  }
  if (me.drops) return 'ぶつかって荷物を ' + me.drops + '回 落としました。';
  return me.delivered ? '運ぶのがまだ遅いです（' + me.delivered + 'つ）。' : '荷物を運べていません。荷物を持っているときの作戦を見直そう。';
}

const SIM = { PARTS, SLOTS, SLOT_NAME, LV_MAX, CONDS, ACTS, MAX_RULES, STAGES, FOES, CELL, DIRS,
  statsOf, newMatch, stepMatch, buildTrack, buildMaze, cellXY, diagnose, lvMul, nearestOn, condNow: condTrue };
if (typeof module !== 'undefined' && module.exports) module.exports = SIM; else root.SIM = SIM;
})(typeof window !== 'undefined' ? window : globalThis);
