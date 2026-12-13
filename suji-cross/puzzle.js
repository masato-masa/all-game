// PROTOTYPE - NOT FOR PRODUCTION
// Question: 交わる数式をたどって埋める遊びは、ステージを重ねても楽しいか？
// Date: 2026-12-13
//
// すうじクロスの盤づくり。DOM に触らない純粋なロジックで、ブラウザ（window.SujiPuzzle）と
// Node（tools/audit.mjs）の両方から使う。
//
// 盤のきまり
// - 式は「a ○ b = c」の 5 マス。横（左→右）か縦（上→下）に置く。記号は 1 つだけ。
// - 式の始まりは必ず偶数の座標。だから数字のマスは (偶数, 偶数) にしか来ず、
//   縦と横の式が交わるのはいつも数字のマス。記号のマスが重なることはない。
// - 入る数字は 1〜99（0 は使わない。0 があると「0×□=0」のように答えが決まらなくなる）。
// - 交わりは木の形に育てる（輪にはしない）。そのうえで □ の選び方を
//   「□ がひとつだけの式から順に解ける」ものに限る。各段で答えはひとつに決まるので、
//   盤全体でも答えはひとつだけになる。tools/audit.mjs が総当たりでも確かめる。
(function (root) {
  'use strict';

  const OPS = ['+', '-', '×', '÷'];

  function mulberry32(a) {
    return function () {
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), a | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function val(c, k) {
    const v = c[k];
    return v && typeof v === 'object' ? v.value : v;
  }

  /** ステージ番号 → そのステージの作り方。数字はすべて config.js から。 */
  function settingsFor(level, C) {
    const n = level - 1;
    const ops = ['+'];
    if (level >= val(C, 'minus_from')) ops.push('-');
    if (level >= val(C, 'times_from')) ops.push('×');
    if (level >= val(C, 'divide_from')) ops.push('÷');
    const size = level <= val(C, 'small_board_until') ? 7 : 9;
    const eqs = Math.min(
      size === 7 ? 4 : val(C, 'eqs_max'),
      Math.round(val(C, 'eqs_start') + n * val(C, 'eqs_per_stage')),
    );
    const maxRes = Math.min(99, Math.round(val(C, 'max_result_start') + n * val(C, 'max_result_per_stage')));
    const maxFactor = Math.min(12, Math.round(val(C, 'max_factor_start') + n * val(C, 'max_factor_per_stage')));
    return { level, size, eqs, ops, maxRes, maxFactor };
  }

  function apply(op, a, b) {
    if (op === '+') return a + b;
    if (op === '-') return a - b;
    if (op === '×') return a * b;
    if (b === 0 || a % b !== 0) return NaN;
    return a / b;
  }

  /** a ○ b = c の組を全部。範囲は 1〜99、かけ算・わり算の因数は 2 以上。 */
  function triplesFor(op, s) {
    const out = [];
    if (op === '+') {
      for (let a = 1; a < s.maxRes; a++) for (let b = 1; a + b <= s.maxRes; b++) out.push([a, b, a + b]);
    } else if (op === '-') {
      for (let a = 2; a <= s.maxRes; a++) for (let b = 1; b < a; b++) out.push([a, b, a - b]);
    } else if (op === '×') {
      for (let a = 2; a <= s.maxFactor; a++)
        for (let b = 2; b <= s.maxFactor; b++) if (a * b <= 99) out.push([a, b, a * b]);
    } else {
      for (let b = 2; b <= s.maxFactor; b++)
        for (let c = 2; c <= s.maxFactor; c++) if (b * c <= 99) out.push([b * c, b, c]);
    }
    return out;
  }

  const key = (x, y) => x + ',' + y;

  /** 式の 5 マスの座標。dir 0 = 横、1 = 縦。 */
  function eqCells(x, y, dir) {
    const out = [];
    for (let k = 0; k < 5; k++) out.push(dir === 0 ? [x + k, y] : [x, y + k]);
    return out;
  }

  /** 交わる式の木を育てて、数字を入れる。失敗したら null。 */
  function grow(s, rnd) {
    const N = s.size;
    const cells = new Map(); // key -> { kind: 'num'|'op'|'eq', v, eqs: [index] }
    const eqs = []; // { x, y, dir, op, nums: [key, key, key] }
    const tripleCache = {};
    const triples = (op) => (tripleCache[op] ||= triplesFor(op, s));
    const pick = (arr) => arr[Math.floor(rnd() * arr.length)];
    const opCount = { '+': 0, '-': 0, '×': 0, '÷': 0 };

    function chooseOp() {
      // まだ出ていない記号を少し優先する。新しい記号が入った面で、それが出ないと困る。
      const w = s.ops.map((o) => 1 / (1 + opCount[o] * 1.5));
      let r = rnd() * w.reduce((a, b) => a + b, 0);
      for (let i = 0; i < s.ops.length; i++) if ((r -= w[i]) <= 0) return s.ops[i];
      return s.ops[s.ops.length - 1];
    }

    function tryPlace(x, y, dir, fixed) {
      const cs = eqCells(x, y, dir);
      for (const [cx, cy] of cs) if (cx < 0 || cy < 0 || cx >= N || cy >= N) return false;
      // 同じ線の上で前後に何かがくっついていたら置かない（式がつながって読めてしまう）
      const before = dir === 0 ? [x - 1, y] : [x, y - 1];
      const after = dir === 0 ? [x + 5, y] : [x, y + 5];
      if (cells.has(key(...before)) || cells.has(key(...after))) return false;
      const fix = {};
      for (let k = 0; k < 5; k++) {
        const c = cells.get(key(...cs[k]));
        if (!c) continue;
        if (k % 2 === 1) return false; // 記号・＝のマスは空いていないといけない
        if (c.kind !== 'num') return false;
        // 同じ向きの式と重なるのはだめ
        if (c.eqs.some((e) => eqs[e].dir === dir)) return false;
        fix[k / 2] = c.v;
      }
      // 交わりでない数字のマスの真横（式と直角の向き）に別の式がくっつくと、
      // 数字が並んで見えて読み違える。空いていないと置かない。
      for (let k = 0; k < 5; k += 2) {
        if (cells.has(key(...cs[k]))) continue;
        const [cx, cy] = cs[k];
        const side = dir === 0 ? [[cx, cy - 1], [cx, cy + 1]] : [[cx - 1, cy], [cx + 1, cy]];
        if (side.some((p) => cells.has(key(...p)))) return false;
      }
      for (const [k, v] of Object.entries(fixed || {})) fix[k] = v;
      const fixedIdx = Object.keys(fix);
      if (fixedIdx.length > 1 && eqs.length > 0) return false; // 木のまま育てる（輪は作らない）
      // 数字を選ぶ
      let op = chooseOp();
      let cand = [];
      for (let t = 0; t < s.ops.length && cand.length === 0; t++) {
        cand = triples(op).filter((tr) => fixedIdx.every((i) => tr[i] === fix[i]));
        if (cand.length === 0) op = s.ops[(s.ops.indexOf(op) + 1) % s.ops.length];
      }
      if (cand.length === 0) return false;
      const tr = pick(cand);
      const idx = eqs.length;
      const nums = [];
      for (let k = 0; k < 5; k++) {
        const kk = key(...cs[k]);
        if (k % 2 === 0) {
          const c = cells.get(kk) || { kind: 'num', v: tr[k / 2], eqs: [] };
          c.eqs.push(idx);
          cells.set(kk, c);
          nums.push(kk);
        } else {
          cells.set(kk, { kind: k === 1 ? 'op' : 'eq', v: k === 1 ? op : '=', eqs: [idx] });
        }
      }
      eqs.push({ x, y, dir, op, nums });
      opCount[op]++;
      return true;
    }

    // 1 本目: 横向き。真ん中寄りの偶数の行に置く。
    const rows = [];
    for (let y = 0; y < N; y += 2) rows.push(y);
    const y0 = pick(rows.slice(1, -1).length ? rows.slice(1, -1) : rows);
    const xs = [];
    for (let x = 0; x + 4 < N; x += 2) xs.push(x);
    if (!tryPlace(pick(xs), y0, 0)) return null;

    let tries = 0;
    while (eqs.length < s.eqs && tries++ < 400) {
      // 交わりが 1 本だけの数字のマスから、直角に式を伸ばす
      const free = [...cells.entries()].filter(([, c]) => c.kind === 'num' && c.eqs.length === 1);
      if (free.length === 0) break;
      const [kk, c] = pick(free);
      const [cx, cy] = kk.split(',').map(Number);
      const dir = 1 - eqs[c.eqs[0]].dir;
      const p = pick([0, 2, 4]);
      const sx = dir === 0 ? cx - p : cx;
      const sy = dir === 1 ? cy - p : cy;
      tryPlace(sx, sy, dir);
    }
    if (eqs.length < s.eqs) return null;
    return { cells, eqs };
  }

  /**
   * □ がひとつだけの式から順に埋めていく解き方。known は分かっているマスの集合。
   * 返り値: solved（全部埋まったか）・waves（何段で解けたか）・order（埋めた順）。
   */
  function chainSolve(eqs, known) {
    const k = new Set(known);
    let waves = 0;
    const order = [];
    for (;;) {
      const now = [];
      for (const e of eqs) {
        const unknown = e.nums.filter((n) => !k.has(n));
        if (unknown.length === 1 && !now.includes(unknown[0])) now.push(unknown[0]);
      }
      if (now.length === 0) break;
      waves++;
      for (const n of now) {
        k.add(n);
        order.push(n);
      }
    }
    return { known: k, waves, order };
  }

  /** そのステージで目指す難しさの点。最初はやさしく、だんだん上がって頭打ちになる。 */
  function targetScore(level, C) {
    const lo = val(C, 'target_start'), hi = val(C, 'target_max');
    return lo + (hi - lo) * (1 - Math.exp(-(level - 1) / val(C, 'target_ramp')));
  }

  /** 木と □ の選び方 1 通りから、盤の候補を作る。 */
  function candidate(g, rnd) {
    let minX = 99, minY = 99, maxX = 0, maxY = 0;
    for (const kk of g.cells.keys()) {
      const [x, y] = kk.split(',').map(Number);
      minX = Math.min(minX, x); minY = Math.min(minY, y);
      maxX = Math.max(maxX, x); maxY = Math.max(maxY, y);
    }
    const remap = (kk) => {
      const [x, y] = kk.split(',').map(Number);
      return key(x - minX, y - minY);
    };
    const cells = {};
    for (const [kk, c] of g.cells) cells[remap(kk)] = { kind: c.kind, v: c.v };
    const eqs = g.eqs.map((e) => ({ dir: e.dir, op: e.op, nums: e.nums.map(remap) }));
    const nums = Object.keys(cells).filter((kk) => cells[kk].kind === 'num');

    // □ は式の本数まで（□ がひとつだけの式から順に解ける形では、これが最大）。
    // □ の無い式が残らないように、□ の無い式のマスから先に試す。
    const order = nums.slice();
    for (let i = order.length - 1; i > 0; i--) {
      const j = Math.floor(rnd() * (i + 1));
      [order[i], order[j]] = [order[j], order[i]];
    }
    const hidden = new Set();
    const tryHide = (n) => {
      if (hidden.has(n) || hidden.size >= eqs.length) return;
      hidden.add(n);
      const givens = nums.filter((m) => !hidden.has(m));
      if (chainSolve(eqs, givens).known.size !== nums.length) hidden.delete(n);
    };
    for (const e of eqs) {
      if (e.nums.some((n) => hidden.has(n))) continue;
      for (const n of order) if (e.nums.includes(n)) { tryHide(n); if (hidden.has(n)) break; }
    }
    for (const n of order) tryHide(n);
    if (eqs.some((e) => !e.nums.some((n) => hidden.has(n)))) return null;

    const givens = nums.filter((m) => !hidden.has(m));
    const chain = chainSolve(eqs, givens);
    if (chain.known.size !== nums.length) return null;
    const starts = eqs.filter((e) => e.nums.filter((n) => hidden.has(n)).length === 1).length;
    const hard = eqs.filter((e) => e.op === '×' || e.op === '÷').length;
    // 難しさの点。□ の数・解ける段数（連鎖の長さ）・入口の少なさ・かけ算わり算の数。
    const score = hidden.size * 3 + chain.waves * 9 + hard * 3 + Math.max(0, eqs.length - starts) * 4;
    return {
      w: maxX - minX + 1,
      h: maxY - minY + 1,
      cells,
      eqs,
      blanks: [...hidden].sort(byPos),
      solution: Object.fromEntries(nums.map((n) => [n, cells[n].v])),
      waves: chain.waves,
      starts,
      score,
    };
  }

  /** 盤を 1 つ作る。レベルから決まる（同じレベルなら同じ盤）。 */
  function generate(level, C) {
    const s = settingsFor(level, C);
    const seed = (val(C, 'seed') * 100003 + level * 7919) | 0;
    const rnd = mulberry32(seed);
    const target = targetScore(level, C);
    let best = null, layouts = 0;
    for (let attempt = 0; attempt < 400 && layouts < val(C, 'layouts_tried'); attempt++) {
      const g = grow(attempt < 250 ? s : { ...s, eqs: Math.max(2, s.eqs - 1) }, rnd);
      if (!g) continue;
      layouts++;
      for (let i = 0; i < 6; i++) {
        const c = candidate(g, rnd);
        if (c && (!best || Math.abs(c.score - target) < Math.abs(best.score - target))) best = c;
      }
    }
    if (!best) throw new Error('盤が作れなかった: level ' + level);
    return { level, target, settings: s, ...best };
  }

  function byPos(a, b) {
    const [ax, ay] = a.split(',').map(Number);
    const [bx, by] = b.split(',').map(Number);
    return ay - by || ax - bx;
  }

  /** 式の今の状態。'open'（空きあり）・'ok'（成り立つ）・'bad'（埋まっていて成り立たない）。 */
  function eqStatus(p, e, entries) {
    const v = e.nums.map((n) => (p.blanks.includes(n) ? entries[n] : p.cells[n].v));
    if (v.some((x) => x === undefined || x === null || x === '')) return 'open';
    return apply(e.op, v[0], v[1]) === v[2] ? 'ok' : 'bad';
  }

  /** ヒント: 今の盤で「論理で決められる」□ をひとつ選ぶ。間違って入っている数字は知らないものとして扱う。 */
  function hintCell(p, entries) {
    const known = Object.keys(p.solution).filter(
      (n) => !p.blanks.includes(n) || entries[n] === p.solution[n],
    );
    const k = new Set(known);
    for (const e of p.eqs) {
      const unknown = e.nums.filter((n) => !k.has(n));
      if (unknown.length === 1) return { cell: unknown[0], eq: p.eqs.indexOf(e) };
    }
    const left = p.blanks.find((n) => entries[n] !== p.solution[n]);
    return left ? { cell: left, eq: -1 } : null;
  }

  /** 難易度の肉球（1〜5）。 */
  function band(score, C) {
    const t = [val(C, 'paw2_at'), val(C, 'paw3_at'), val(C, 'paw4_at'), val(C, 'paw5_at')];
    let b = 1;
    for (const x of t) if (score >= x) b++;
    return b;
  }

  const api = { OPS, generate, targetScore, settingsFor, eqStatus, hintCell, chainSolve, apply, band, mulberry32 };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.SujiPuzzle = api;
})(typeof window !== 'undefined' ? window : globalThis);
