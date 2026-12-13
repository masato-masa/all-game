// PROTOTYPE - NOT FOR PRODUCTION
// Question: パーツ選びと短い作戦だけで、毎回ちがうお題をどう達成するか考えるのが楽しいか？
// Date: 2026-12-13
// The simulation: parts, stages, the program (作戦カード) and one fixed step of a match.
// No DOM here, so it runs the same in the page and anywhere else.
(function (root) {
'use strict';

const C = () => (root.CONFIG || {});
const tv = (k, d) => (C()[k] ? C()[k].value : d); // live config value

// ---- Parts ---------------------------------------------------------------------------
const PARTS = {
  body: {
    light:  { name: 'かるい体', hp: 70, weight: 4, armor: 0, size: 21, desc: '軽くて速い。HPは少ない' },
    normal: { name: 'ふつうの体', hp: 100, weight: 7, armor: 1, size: 25, desc: 'くせがない' },
    heavy:  { name: 'おもい体', hp: 150, weight: 12, armor: 3, size: 30, desc: '重くてかたい。おそくなる' },
  },
  legs: {
    tire:  { name: 'タイヤ', speed: 1.0, grip: 1.0, turn: 3.2, traction: 1.0, sand: 0.42, weight: 2, desc: '速い。砂とカーブのすべりに弱い' },
    tread: { name: 'キャタピラ', speed: 0.74, grip: 2.4, turn: 2.6, traction: 1.7, sand: 0.95, weight: 4, desc: 'おそいが力強く、すべらない' },
    hover: { name: 'ホバー', speed: 1.12, grip: 0.42, turn: 3.0, traction: 0.5, sand: 1.0, weight: 1, desc: '砂も平気。ただしとてもすべる' },
  },
  arm: {
    punch:  { name: 'パンチ', dmg: 10, pierce: false, range: 30, cd: 0.8, knock: 70, weight: 2, desc: 'ふつうの攻撃' },
    drill:  { name: 'ドリル', dmg: 5, pierce: true, range: 26, cd: 0.32, knock: 12, weight: 3, desc: 'かたさを無視して連続でけずる' },
    bumper: { name: 'バンパー', dmg: 3, pierce: false, range: 22, cd: 0.6, knock: 290, weight: 3, desc: 'ダメージは小さいが大きく押し飛ばす' },
  },
  engine: {
    small:  { name: '小型エンジン', power: 46, weight: 1, desc: '軽いが力は弱い' },
    normal: { name: 'ふつうのエンジン', power: 62, weight: 3, desc: 'くせがない' },
    turbo:  { name: 'ターボエンジン', power: 92, weight: 6, desc: '力は強いが重い' },
  },
};
const SLOTS = ['body', 'legs', 'arm', 'engine'];
const SLOT_NAME = { body: '体', legs: '足', arm: '腕', engine: 'エンジン' };
const LV_MAX = 3;
const lvMul = lv => 1 + 0.15 * ((lv || 1) - 1);

// ---- The program: conditions and actions ------------------------------------------------
const CONDS = {
  always: { name: 'いつも', for: ['battle', 'sumo', 'race'] },
  near:   { name: '敵が近い', for: ['battle', 'sumo'] },
  far:    { name: '敵が遠い', for: ['battle', 'sumo'] },
  hplow:  { name: 'HPが半分以下', for: ['battle'] },
  edge:   { name: 'はしが近い', for: ['battle', 'sumo'] },
  curve:  { name: 'カーブが近い', for: ['race'] },
  straight: { name: 'まっすぐ', for: ['race'] },
  sand:   { name: '砂の上', for: ['race'] },
};
const ACTS = {
  attack:   { name: '攻撃する', for: ['battle', 'sumo'] },
  approach: { name: '近づく', for: ['battle', 'sumo'] },
  retreat:  { name: '離れる', for: ['battle', 'sumo'] },
  circle:   { name: '回りこむ', for: ['battle', 'sumo'] },
  center:   { name: 'まん中にもどる', for: ['battle', 'sumo'] },
  follow:   { name: 'コースを走る', for: ['race'] },
  brake:    { name: 'ブレーキ', for: ['race'] },
  dash:     { name: 'ダッシュ', for: ['battle', 'sumo', 'race'] },
};
const MAX_RULES = 4;

// ---- Stages ---------------------------------------------------------------------------
// A race track is a centre line (smoothed), a road width and sand stretches (fractions of it).
const STAGES = [
  { type: 'race', name: 'はじめてのコース', goal: '25秒以内にゴール', limit: 25,
    track: { pts: [[0, 0], [420, 0], [760, -120], [1100, -120], [1440, 40], [1800, 40], [2150, -60]], width: 140, sand: [] },
    hint: 'スタートを押すだけで走ります。見守ってみよう。', unlock: ['body.light'] },
  { type: 'race', name: 'くねくね道', goal: '30秒以内にゴール', limit: 30,
    track: { pts: [[0, 0], [380, 0], [520, 90], [420, 220], [120, 230], [40, 360], [160, 480], [560, 480], [700, 370], [640, 240], [860, 160], [1180, 200], [1280, 340], [1160, 470], [1300, 600], [1640, 600]], width: 120, sand: [] },
    hint: 'カーブで道の外にふくらんでいます。作戦に「もし カーブが近い なら ブレーキ」を足してみよう。', unlock: ['legs.tread'] },
  { type: 'battle', name: 'れんしゅうロボ ポコ', goal: '相手のHPを0にする（45秒たったらHPの多いほうの勝ち）', limit: 45,
    foe: 'poko', hint: '「攻撃する」は近づいてから腕を使います。パーツのレベルを上げても強くなります。', unlock: ['body.heavy', 'arm.bumper'] },
  { type: 'sumo', name: 'おしだしずもう ドスン', goal: '相手をリングの外へ押し出す（40秒）', limit: 40,
    foe: 'dosun', hint: 'ドスンは重くて足が強い。押し合いは「重さ×足の力」と「エンジン」で決まります。おもい体とキャタピラを試そう。', unlock: ['legs.hover'] },
  { type: 'race', name: 'すなはまコース', goal: '30秒以内にゴール', limit: 30,
    track: { pts: [[0, 0], [400, 0], [700, 120], [1000, 120], [1300, 0], [1600, -80], [1900, 40], [2200, 160], [2500, 100], [2800, 100]], width: 140, sand: [[0.22, 0.95]] },
    hint: 'タイヤは砂の上でとてもおそくなります。キャタピラかホバーにしてみよう。', unlock: ['engine.turbo', 'engine.small'] },
  { type: 'battle', name: 'すばやいピュン', goal: '相手のHPを0にする（45秒たったらHPの多いほうの勝ち）', limit: 45,
    foe: 'pyun', hint: 'ピュンは近づくとなぐって、すぐ回りこみます。追いかけるより、近くに来たときに打ち返す作戦や、HPの多い体も手です。', unlock: ['arm.drill'] },
  { type: 'sumo', name: 'とっしんピョコ', goal: '相手をリングの外へ押し出す（40秒）', limit: 40,
    foe: 'pyoko', hint: 'ピョコは遠くからダッシュしてバンパーで飛ばしてきます。「もし はしが近い なら まん中にもどる」を上の行に入れてみよう。', unlock: [] },
  { type: 'battle', name: 'かたいガチン', goal: '相手のHPを0にする（60秒たったらHPの多いほうの勝ち）', limit: 60,
    foe: 'gachin', hint: 'ガチンはとてもかたく、パンチはほとんど効きません。かたさを無視するドリルを使おう。', unlock: [] },
  { type: 'race', name: 'ヘアピンとすなの山', goal: '30秒以内にゴール', limit: 30,
    track: { pts: [[0, 0], [420, 0], [560, 110], [440, 240], [120, 260], [60, 400], [220, 520], [700, 520], [1000, 420], [1300, 520], [1600, 420], [1760, 300], [1640, 160], [1900, 60], [2300, 60]], width: 120, sand: [[0.42, 0.74]] },
    hint: 'カーブと砂の両方があります。足を選んでから、カーブでブレーキ、まっすぐでダッシュの作戦を組もう。', unlock: [] },
  { type: 'battle', name: 'ボス ガレオン', goal: '相手のHPを0にする（60秒たったらHPの多いほうの勝ち）', limit: 60,
    foe: 'galeon', hint: 'ガレオンはかたくて力も強い。ドリルとおもい体のレベルを上げ、エンジンも見直そう。', unlock: [] },
];

// CPU robots: their parts, levels and program. Each kind looks and moves differently.
const FOES = {
  poko:   { name: 'ポコ', build: { body: 'normal', legs: 'tire', arm: 'punch', engine: 'small' }, lv: {},
            rules: [], fallback: 'attack', hpMul: 0.6, color: '#e86a4a', antenna: 'ball', about: 'ゆっくり近づいてなぐる練習相手' },
  dosun:  { name: 'ドスン', build: { body: 'heavy', legs: 'tread', arm: 'bumper', engine: 'normal' }, lv: {},
            rules: [{ c: 'edge', a: 'center' }, { c: 'near', a: 'attack' }], fallback: 'approach', color: '#c7562f', antenna: 'horns', about: '重くて力持ち。まっすぐ押してくる' },
  pyun:   { name: 'ピュン', build: { body: 'light', legs: 'tire', arm: 'punch', engine: 'turbo' }, lv: { arm: 3, legs: 2 }, hpMul: 1.6,
            rules: [{ c: 'hplow', a: 'circle' }, { c: 'near', a: 'attack' }], fallback: 'circle', color: '#f08a3c', antenna: 'fin', about: '速い。なぐってはすぐ回りこむ' },
  pyoko:  { name: 'ピョコ', build: { body: 'light', legs: 'tire', arm: 'bumper', engine: 'normal' }, lv: {},
            rules: [{ c: 'edge', a: 'center' }, { c: 'far', a: 'dash' }], fallback: 'attack', color: '#e85a6a', antenna: 'spring', about: '遠くからダッシュしてバンパーで飛ばす' },
  gachin: { name: 'ガチン', build: { body: 'heavy', legs: 'tread', arm: 'punch', engine: 'normal' }, lv: { body: 2 }, armorAdd: 5,
            rules: [], fallback: 'attack', color: '#b35a3a', antenna: 'plates', about: 'とてもかたい（パンチがほとんど効かない）' },
  galeon: { name: 'ガレオン', build: { body: 'heavy', legs: 'tread', arm: 'drill', engine: 'turbo' }, lv: { body: 3, arm: 2 }, armorAdd: 3,
            rules: [{ c: 'edge', a: 'center' }, { c: 'far', a: 'dash' }], fallback: 'attack', color: '#9e2f2f', antenna: 'crown', about: 'ボス。かたくて力が強く、ドリルで削ってくる' },
};

// ---- Stats from a build --------------------------------------------------------------
function statsOf(build, lv, extra) {
  lv = lv || {}; extra = extra || {};
  const b = PARTS.body[build.body], l = PARTS.legs[build.legs], a = PARTS.arm[build.arm], e = PARTS.engine[build.engine];
  const weight = b.weight + l.weight + a.weight + e.weight;
  const power = e.power * lvMul(lv.engine);
  const speed = l.speed * lvMul(lv.legs) * power / weight * tv('speed_k', 38);
  const force = Math.min(power * l.traction, weight * l.traction * tv('grip_force_k', 9));
  return {
    weight, power, speed, force,
    accel: force / weight * tv('accel_k', 26),
    hp: Math.round(b.hp * lvMul(lv.body) * (extra.hpMul || 1)),
    armor: b.armor + (extra.armorAdd || 0),
    size: b.size,
    grip: l.grip, turn: l.turn, sand: l.sand,
    dmg: a.dmg * lvMul(lv.arm), pierce: a.pierce, range: a.range, cd: a.cd, knock: a.knock * lvMul(lv.arm),
  };
}

// ---- Tracks ---------------------------------------------------------------------------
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
  const len = d;
  for (const p of out) p.sand = t.sand.some(([s0, s1]) => p.d >= s0 * len && p.d <= s1 * len);
  return { pts: out, len, width: t.width };
}
function nearestOn(track, x, y, from) { // search a window ahead of the last index
  const P = track.pts; let best = from, bd = Infinity;
  const lo = Math.max(0, from - 10), hi = Math.min(P.length - 1, from + 60);
  for (let i = lo; i <= hi; i++) { const d = (P[i].x - x) ** 2 + (P[i].y - y) ** 2; if (d < bd) { bd = d; best = i; } }
  return { i: best, dist: Math.sqrt(bd) };
}
function indexAt(track, d) { const P = track.pts; let i = 0; while (i < P.length - 1 && P[i].d < d) i++; return i; }
const angDiff = (a, b) => { let d = b - a; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; return d; };

// ---- A match --------------------------------------------------------------------------
function makeBot(build, lv, rules, fallback, extra, side) {
  const s = statsOf(build, lv, extra);
  return { build, lv, rules, fallback, s, side, x: 0, y: 0, vx: 0, vy: 0, h: 0, hp: s.hp,
    cd: 0, dashT: 0, dashCd: 0, rule: -1, act: fallback, hitFx: 0, swing: 0, offT: 0, sandT: 0, wallHits: 0 };
}

function newMatch(stageIndex, player) {
  const st = STAGES[stageIndex];
  const m = { stage: st, index: stageIndex, type: st.type, t: 0, over: false, win: false, reason: '', log: [] };
  const me = makeBot(player.build, player.lv, player.rules, player.fallback, {}, 'me');
  m.me = me;
  if (st.type === 'race') {
    m.track = buildTrack(st.track);
    const p0 = m.track.pts[0];
    me.x = p0.x; me.y = p0.y; me.h = p0.ang; me.ti = 0; me.prog = 0;
  } else {
    const f = FOES[st.foe];
    const foe = makeBot(f.build, f.lv, f.rules, f.fallback, f, 'foe');
    foe.kind = st.foe;
    m.foe = foe;
    m.arena = st.type === 'sumo' ? { ring: tv('ring_radius', 260) } : { w: 860, h: 520 };
    me.x = -170; me.y = 0; me.h = 0;
    foe.x = 170; foe.y = 0; foe.h = Math.PI;
  }
  return m;
}

function edgeNear(m, b) {
  const a = m.arena, margin = 70;
  if (a.ring) return Math.hypot(b.x, b.y) > a.ring - margin;
  return Math.abs(b.x) > a.w / 2 - margin || Math.abs(b.y) > a.h / 2 - margin;
}

function condTrue(m, b, c) {
  const o = b === m.me ? m.foe : m.me;
  switch (c) {
    case 'always': return true;
    case 'near': return o && Math.hypot(o.x - b.x, o.y - b.y) < b.s.size + o.s.size + 70;
    case 'far': return o && Math.hypot(o.x - b.x, o.y - b.y) > 240;
    case 'hplow': return b.hp <= b.s.hp / 2;
    case 'edge': return !!m.arena && edgeNear(m, b);
    case 'curve': return m.track && curveAhead(m, b) > tv('curve_angle', 0.6);
    case 'straight': return m.track && curveAhead(m, b) <= tv('curve_angle', 0.6);
    case 'sand': return m.track && m.track.pts[b.ti].sand;
  }
  return false;
}
function curveAhead(m, b) { // largest heading change of the road in the next stretch
  const P = m.track.pts, base = P[b.ti].ang, end = indexAt(m.track, P[b.ti].d + tv('curve_look', 170));
  let mx = 0;
  for (let i = b.ti; i <= end; i += 2) mx = Math.max(mx, Math.abs(angDiff(base, P[i].ang)));
  return mx;
}

function choose(m, b) {
  for (let i = 0; i < b.rules.length; i++) {
    const r = b.rules[i];
    if (ACTS[r.a].for.includes(m.type) && CONDS[r.c].for.includes(m.type) && condTrue(m, b, r.c)) return { i, a: r.a };
  }
  return { i: -1, a: b.fallback };
}

function stepBot(m, b, dt) {
  const s = b.s, o = b === m.me ? m.foe : m.me;
  b.think = (b.think || 0) - dt;
  if (b.think <= 0) { const ch = choose(m, b); b.rule = ch.i; b.act = ch.a; b.think = 0.1; }
  let tx = Math.cos(b.h), ty = Math.sin(b.h), want = 0; // wanted direction and speed (0..1+)
  const dirTo = (x, y) => { const d = Math.hypot(x - b.x, y - b.y) || 1; return [(x - b.x) / d, (y - b.y) / d, d]; };
  let terrain = 1, gripMul = 1;
  if (m.track) {
    const n = nearestOn(m.track, b.x, b.y, b.ti); b.ti = n.i; b.prog = Math.max(b.prog, m.track.pts[n.i].d);
    const P = m.track.pts[n.i];
    if (P.sand) { terrain *= s.sand; gripMul *= 0.75; b.sandT += dt; }
    if (n.dist > m.track.width / 2) { terrain *= tv('offroad_mul', 0.2); b.offT += dt; }
  }
  const act = b.act;
  if (m.track) {
    const look = indexAt(m.track, m.track.pts[b.ti].d + tv('lookahead', 80));
    const T = m.track.pts[look]; [tx, ty] = dirTo(T.x, T.y); want = 1;
    if (act === 'brake') want = tv('brake_mul', 0.65);
    if (act === 'dash' && b.dashCd <= 0) { b.dashT = 1.2; b.dashCd = 3.5; }
  } else {
    const [ox, oy, d] = dirTo(o.x, o.y);
    const reach = s.size + o.s.size + s.range;
    if (act === 'approach') { tx = ox; ty = oy; want = 1; }
    else if (act === 'attack') { tx = ox; ty = oy; want = d > reach * 0.85 ? 1 : 0.25; }
    else if (act === 'retreat') {
      tx = -ox; ty = -oy; want = 1;
      if (edgeNear(m, b)) { const [cx, cy] = dirTo(0, 0); tx = tx * 0.3 + cx; ty = ty * 0.3 + cy; } // slide away along the wall
    }
    else if (act === 'circle') {
      const side = b.side === 'me' ? 1 : -1, rr = reach * 1.8;
      const k = (d - rr) / rr; tx = -oy * side + ox * k; ty = ox * side + oy * k; want = 1;
      if (edgeNear(m, b)) { const [cx, cy] = dirTo(0, 0); tx += cx; ty += cy; }
    }
    else if (act === 'center') { const [cx, cy, cd] = dirTo(0, 0); tx = cx; ty = cy; want = cd > 30 ? 1 : 0; }
    else if (act === 'dash') { tx = ox; ty = oy; want = 1; if (b.dashCd <= 0) { b.dashT = 1.0; b.dashCd = 3.5; } }
    // the arm: attack, or a dash that ends in contact
    if ((act === 'attack' || (act === 'dash' && b.dashT > 0) || (act === 'approach' && m.type === 'sumo' && b.build.arm === 'bumper')) && b.cd <= 0 && d <= reach) {
      const facing = Math.abs(angDiff(b.h, Math.atan2(oy, ox))) < 1.1;
      if (facing) hit(m, b, o, ox, oy);
    }
  }
  b.cd = Math.max(0, b.cd - dt); b.dashT = Math.max(0, b.dashT - dt); b.dashCd = Math.max(0, b.dashCd - dt);
  b.hitFx = Math.max(0, b.hitFx - dt); b.swing = Math.max(0, b.swing - dt);
  const dashMul = b.dashT > 0 ? tv('dash_mul', 1.45) : 1;
  // turn toward the wanted direction
  const L = Math.hypot(tx, ty);
  if (L > 0.001 && want > 0) {
    // turning is capped by the legs' grip: fast robots on slippery legs swing wide
    const vNow = Math.hypot(b.vx, b.vy), gripTurn = s.grip * gripMul * tv('corner_g', 260) / Math.max(40, vNow);
    const goal = Math.atan2(ty, tx), dh = angDiff(b.h, goal), mx = Math.min(s.turn, gripTurn) * dt;
    b.h += Math.max(-mx, Math.min(mx, dh));
    if (Math.abs(dh) > 1.6 && !m.track) want *= 0.3; // turn in place before driving off
  }
  // drive along the heading, lateral grip keeps the velocity on the heading
  const hx = Math.cos(b.h), hy = Math.sin(b.h);
  const vMax = s.speed * terrain * dashMul;
  let vf = b.vx * hx + b.vy * hy, vl = -b.vx * hy + b.vy * hx;
  const target = vMax * want;
  const acc = s.accel * dashMul * (terrain < 1 ? 0.7 : 1) * dt;
  if (vf < target) vf = Math.min(target, vf + acc); else vf = Math.max(target, vf - acc * 1.6);
  vl *= Math.exp(-s.grip * gripMul * tv('lat_grip_k', 3.2) * dt);
  b.vx = vf * hx - vl * hy; b.vy = vf * hy + vl * hx;
  b.x += b.vx * dt; b.y += b.vy * dt;
  // walls
  if (m.track) {
    const n = nearestOn(m.track, b.x, b.y, b.ti), P = m.track.pts[n.i], lim = m.track.width / 2 + 70;
    if (n.dist > lim) { // the barrier: back inside, lose most speed
      const k = lim / n.dist; b.x = P.x + (b.x - P.x) * k; b.y = P.y + (b.y - P.y) * k;
      b.vx *= 0.3; b.vy *= 0.3; b.wallHits++;
    }
  } else if (m.arena.w) {
    const hw = m.arena.w / 2 - s.size, hh = m.arena.h / 2 - s.size;
    if (b.x < -hw) { b.x = -hw; b.vx = Math.abs(b.vx) * 0.3; } if (b.x > hw) { b.x = hw; b.vx = -Math.abs(b.vx) * 0.3; }
    if (b.y < -hh) { b.y = -hh; b.vy = Math.abs(b.vy) * 0.3; } if (b.y > hh) { b.y = hh; b.vy = -Math.abs(b.vy) * 0.3; }
  }
}

function hit(m, a, o, nx, ny) {
  a.cd = a.s.cd; a.swing = 0.18;
  const dmg = a.s.pierce ? a.s.dmg : Math.max(a.s.dmg * 0.15, a.s.dmg - o.s.armor);
  if (m.type === 'battle') o.hp = Math.max(0, o.hp - dmg);
  const J = a.s.knock * (a.s.power / 62) * (a.dashT > 0 ? 1.4 : 1);
  o.vx += nx * J * 6 / o.s.weight; o.vy += ny * J * 6 / o.s.weight;
  o.hitFx = 0.2;
  m.log.push({ t: m.t, who: a.side, dmg });
}

function collide(m, a, b) {
  const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 0.001, r = a.s.size + b.s.size;
  if (d >= r) return;
  const nx = dx / d, ny = dy / d, ov = r - d, ma = a.s.weight, mb = b.s.weight;
  a.x -= nx * ov * mb / (ma + mb); a.y -= ny * ov * mb / (ma + mb);
  b.x += nx * ov * ma / (ma + mb); b.y += ny * ov * ma / (ma + mb);
  const va = a.vx * nx + a.vy * ny, vb = b.vx * nx + b.vy * ny;
  if (va - vb > 0) { // closing: share the momentum along the normal
    const v = (ma * va + mb * vb) / (ma + mb);
    a.vx += (v - va) * nx; a.vy += (v - va) * ny; b.vx += (v - vb) * nx; b.vy += (v - vb) * ny;
  }
  // the shoving contest: each robot's driving force, net, moves both
  const fa = Math.max(0, a.s.force * ((Math.cos(a.h) * nx + Math.sin(a.h) * ny) > 0.3 ? 1 : 0));
  const fb = Math.max(0, b.s.force * ((-Math.cos(b.h) * nx - Math.sin(b.h) * ny) > 0.3 ? 1 : 0));
  const net = (fa - fb) / (ma + mb) * tv('shove_k', 4) * STEP_DT;
  a.x += nx * net; a.y += ny * net; b.x += nx * net; b.y += ny * net;
}
const STEP_DT = 1 / 60;

function stepMatch(m, dt) {
  if (m.over) return;
  m.t += dt;
  stepBot(m, m.me, dt);
  if (m.foe) { stepBot(m, m.foe, dt); collide(m, m.me, m.foe); }
  const end = (win, reason) => { m.over = true; m.win = win; m.reason = reason; };
  if (m.type === 'race') {
    if (m.me.prog >= m.track.len - 30) end(true, 'ゴール！ ' + m.t.toFixed(1) + '秒');
    else if (m.t >= m.stage.limit) end(false, '時間切れ（ゴールまであと ' + Math.max(1, Math.round((1 - m.me.prog / m.track.len) * 100)) + '%）');
  } else if (m.type === 'battle') {
    if (m.foe.hp <= 0) end(true, m.foe.name || 'あいてをたおした！');
    else if (m.me.hp <= 0) end(false, 'HPが0になった');
    else if (m.t >= m.stage.limit) {
      const a = m.me.hp / m.me.s.hp, b = m.foe.hp / m.foe.s.hp;
      end(a > b, a > b ? '時間切れ。HPが多くて勝ち' : '時間切れ。HPで負け');
    }
  } else {
    const R = m.arena.ring;
    if (Math.hypot(m.foe.x, m.foe.y) > R) end(true, 'リングの外へ押し出した！');
    else if (Math.hypot(m.me.x, m.me.y) > R) end(false, 'リングの外に出てしまった');
    else if (m.t >= m.stage.limit) end(false, '時間切れ。押し出せなかった');
  }
  if (m.over && m.type === 'battle' && m.win && m.foe.hp <= 0) m.reason = 'あいてのHPを0にした！';
}

// Why it failed, in a line, from what happened in the match.
function diagnose(m) {
  if (m.win) return '';
  const me = m.me;
  if (m.type === 'race') {
    if (me.offT > 2) return '道の外を ' + me.offT.toFixed(1) + '秒 走っていました（カーブでふくらんでいます）。';
    if (me.sandT > 3 && me.s.sand < 0.6) return '砂の上で ' + me.sandT.toFixed(1) + '秒 おそくなっていました。';
    if (me.prog / m.track.len < 0.8) return '速さがかなり足りません。重いパーツを外すか、エンジンを見直そう。';
    return 'あと少し速さが足りません。エンジンや足のレベル、まっすぐでのダッシュを試そう。';
  }
  if (m.type === 'battle') {
    const mine = m.log.filter(e => e.who === 'me'), avg = mine.length ? mine.reduce((s, e) => s + e.dmg, 0) / mine.length : 0;
    if (mine.length && avg < 3) return '攻撃が1回 ' + avg.toFixed(1) + ' しか効いていません（相手がかたい）。';
    if (mine.length < 5) return '攻撃が ' + mine.length + '回しか当たっていません。';
    return '相手のHP ' + Math.ceil(m.foe.hp) + ' が残りました。';
  }
  return m.reason.includes('外') ? '押し合いか、飛ばされて負けました。' : '押し出す力が足りません。';
}

const SIM = { PARTS, SLOTS, SLOT_NAME, LV_MAX, CONDS, ACTS, MAX_RULES, STAGES, FOES, statsOf, newMatch, stepMatch, buildTrack, diagnose, curveAhead, lvMul };
if (typeof module !== 'undefined' && module.exports) module.exports = SIM; else root.SIM = SIM;
})(typeof window !== 'undefined' ? window : globalThis);
