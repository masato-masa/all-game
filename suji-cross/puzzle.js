// PROTOTYPE - NOT FOR PRODUCTION
// Question: 交わる数式を、1〜9 を 1 回ずつのきまりで推理して埋める遊びは、ステージを重ねても楽しいか？
// Date: 2026-12-13（iteration 1: 1〜9 を 1 回ずつ。design/quick-specs/suji-cross-logic-rule-2026-12-13.md）
//
// すうじクロスの盤づくり。DOM に触らない純粋なロジックで、ブラウザ（window.SujiPuzzle）と
// Node（tools/audit.mjs）の両方から使う。
//
// 盤のきまり
// - 式は「a ○ b = c」の 5 マス。横（左→右）か縦（上→下）に置く。記号は 1 つだけ。
// - 式の始まりは必ず偶数の座標。だから数字のマスは (偶数, 偶数) にしか来ず、
//   縦と横の式が交わるのはいつも数字のマス。記号のマスが重なることはない。
// - 数字はすべて 1〜9 の 1 けた。盤全体で同じ数字は 1 回だけ。ステージ 2 からは数字のマスが
//   ちょうど 9 つなので、1〜9 を 1 つずつ全部使う。
// - 答えはひとつだけ（count で総当たりして確かめる）。
//
// 難しさは「人が解くときに要る考え方」で測る（solve）。
//   1 計算       式の数字が 2 つ分かっていれば、残りが決まる
//   2 候補しぼり 式ごとに成り立つ数だけ残す・使った数を消す・その数が入れるのはここだけ
//   3 仮置き     ある □ に候補を 1 つ置いて 1・2 を進め、矛盾したらその候補を消す
// 3 までで解けない盤は作らない（当てずっぽうは要らない）。
(function (root) {
  'use strict';

  const OPS = ['+', '-', '×', '÷'];
  const DIGITS = [1, 2, 3, 4, 5, 6, 7, 8, 9];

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

  function shuffle(arr, rnd) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(rnd() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  function apply(op, a, b) {
    if (op === '+') return a + b;
    if (op === '-') return a - b;
    if (op === '×') return a * b;
    if (!b || a % b !== 0) return NaN;
    return a / b;
  }

  /** a ○ b = c で、1 つだけ分からないときの値。 */
  function solveFor(op, u, f) {
    const [a, b, c] = f;
    if (u === 2) return apply(op, a, b);
    if (u === 0) return op === '+' ? c - b : op === '-' ? c + b : op === '×' ? c / b : c * b;
    return op === '+' ? c - a : op === '-' ? a - c : op === '×' ? c / a : a / c;
  }

  /** ステージ番号 → そのステージの作り方。数字はすべて config.js から。 */
  function settingsFor(level, C) {
    const ops = ['+'];
    if (level >= val(C, 'minus_from')) ops.push('-');
    if (level >= val(C, 'times_from')) ops.push('×');
    if (level >= val(C, 'divide_from')) ops.push('÷');
    const tutorial = level < val(C, 'deduce_from');
    const need = tutorial ? 1 : level < val(C, 'guess_from') ? 2 : 3; // 要る考え方の段
    return {
      level,
      ops,
      tutorial,
      need,
      size: tutorial ? 7 : 9,
      cellsWanted: tutorial ? val(C, 'tutorial_cells') : 9,
      eqsMin: tutorial ? 2 : val(C, 'eqs_min'),
      eqsMax: tutorial ? 2 : val(C, 'eqs_max'),
      target: targetGuesses(level, C),
    };
  }

  /** そのステージで目指す仮置きの回数。最初は 1 回、だんだん増えて頭打ちになる。 */
  function targetGuesses(level, C) {
    const from = val(C, 'guess_from');
    if (level < from) return 0;
    const lo = val(C, 'guess_target_start'), hi = val(C, 'guess_target_max');
    return lo + (hi - lo) * (1 - Math.exp(-(level - from) / val(C, 'guess_ramp')));
  }

  const key = (x, y) => x + ',' + y;

  /** 式の並べ方（数字はまだ入れない）。交わりは輪になってもよい。数字のマスは maxCells まで。 */
  function layout(N, nEq, maxCells, rnd) {
    const cells = new Map(); // key -> { kind: 'num'|'op'|'eq', dirs: [] }
    const eqs = []; // { dir, nums: [key x3], at: [key x5] }
    const numCount = () => [...cells.values()].filter((c) => c.kind === 'num').length;

    function fit(x, y, dir) {
      const cs = [];
      for (let k = 0; k < 5; k++) cs.push(dir ? [x, y + k] : [x + k, y]);
      for (const [cx, cy] of cs) if (cx < 0 || cy < 0 || cx >= N || cy >= N) return null;
      // 同じ線の上で前後に何かがくっついていたら置かない（式がつながって読めてしまう）
      const before = dir ? [x, y - 1] : [x - 1, y];
      const after = dir ? [x, y + 5] : [x + 5, y];
      if (cells.has(key(...before)) || cells.has(key(...after))) return null;
      let shared = 0, fresh = 0;
      for (let k = 0; k < 5; k++) {
        const c = cells.get(key(...cs[k]));
        if (!c) {
          if (k % 2 === 0) fresh++;
          // 新しいマスの真横（式と直角の向き）に何かがあると、数字が並んで見えて読み違える
          const [cx, cy] = cs[k];
          const side = dir ? [[cx - 1, cy], [cx + 1, cy]] : [[cx, cy - 1], [cx, cy + 1]];
          if (side.some((q) => cells.has(key(...q)))) return null;
          continue;
        }
        if (k % 2 === 1 || c.kind !== 'num' || c.dirs.includes(dir)) return null;
        shared++;
      }
      if (eqs.length && shared === 0) return null; // 盤はひとつながり
      if (numCount() + fresh > maxCells) return null;
      return cs;
    }

    function place(cs, dir) {
      const nums = [];
      for (let k = 0; k < 5; k++) {
        const kk = key(...cs[k]);
        if (k % 2 === 0) {
          const c = cells.get(kk) || { kind: 'num', dirs: [] };
          c.dirs.push(dir);
          cells.set(kk, c);
          nums.push(kk);
        } else cells.set(kk, { kind: k === 1 ? 'op' : 'eq', dirs: [dir] });
      }
      eqs.push({ dir, nums, at: cs.map((q) => key(...q)) });
    }

    const evens = [];
    for (let v = 0; v < N; v += 2) evens.push(v);
    for (let tries = 0; eqs.length < nEq && tries < 600; tries++) {
      const dir = rnd() < 0.5 ? 0 : 1;
      const x = evens[Math.floor(rnd() * evens.length)];
      const y = evens[Math.floor(rnd() * evens.length)];
      const cs = fit(x, y, dir);
      if (cs) place(cs, dir);
    }
    if (eqs.length < nEq) return null;
    const nums = [...cells.keys()].filter((k) => cells.get(k).kind === 'num');
    return { cells, eqs, nums };
  }

  /** 数字の入れ方を 1 つ。どの式もちょうど 1 つの記号で成り立ち、1〜9 は 1 回ずつ。 */
  function assign(L, ops, rnd) {
    const nums = L.nums, n = nums.length;
    const idx = Object.fromEntries(nums.map((k, i) => [k, i]));
    const eqI = L.eqs.map((e) => e.nums.map((k) => idx[k]));
    const v = new Array(n).fill(0), used = new Array(10).fill(false);
    const order = shuffle([...Array(n).keys()], rnd);
    let steps = 0;
    const ok = () => {
      for (const e of eqI) {
        const [a, b, c] = e.map((i) => v[i]);
        if (a && b && c && !ops.some((o) => apply(o, a, b) === c)) return false;
      }
      return true;
    };
    const rec = (q) => {
      if (++steps > 20000) return false;
      if (q === n) return true;
      const i = order[q];
      for (const d of shuffle(DIGITS, rnd)) {
        if (used[d]) continue;
        v[i] = d; used[d] = true;
        if (ok() && rec(q + 1)) return true;
        used[d] = false; v[i] = 0;
      }
      return false;
    };
    if (!rec(0)) return null;
    const eqOps = eqI.map((e) => {
      const [a, b, c] = e.map((i) => v[i]);
      return ops.filter((o) => apply(o, a, b) === c);
    });
    if (eqOps.some((x) => x.length !== 1)) return null;
    return { sol: Object.fromEntries(nums.map((k, i) => [k, v[i]])), ops: eqOps.map((x) => x[0]) };
  }

  /** 答えの数（limit で打ち切り）。p は { nums, eqs:[{op, nums}] }、givens は { key: 数字 }。 */
  function count(p, givens, limit = 2) {
    const nums = p.nums, n = nums.length;
    const idx = Object.fromEntries(nums.map((k, i) => [k, i]));
    const eqI = p.eqs.map((e) => e.nums.map((k) => idx[k]));
    const v = nums.map((k) => givens[k] || 0), used = new Array(10).fill(false);
    for (const d of v) if (d) { if (used[d]) return 0; used[d] = true; }
    const free = [...Array(n).keys()].filter((i) => !v[i]);
    let cnt = 0;
    const ok = () => {
      for (let j = 0; j < eqI.length; j++) {
        const [a, b, c] = eqI[j].map((i) => v[i]);
        if (a && b && c && apply(p.eqs[j].op, a, b) !== c) return false;
      }
      return true;
    };
    const rec = (q) => {
      if (cnt >= limit) return;
      if (q === free.length) { cnt++; return; }
      const i = free[q];
      for (let d = 1; d <= 9; d++) {
        if (used[d]) continue;
        v[i] = d; used[d] = true;
        if (ok()) rec(q + 1);
        used[d] = false; v[i] = 0;
      }
    };
    if (!ok()) return 0;
    rec(0);
    return cnt;
  }

  /**
   * 人の手順をまねて解く。known は { key: 数字 }（分かっているマス）。
   * maxLevel までの考え方だけを使う。返り値:
   *   solved, lv（[, 計算, 候補しぼり, 仮置き] の回数）, maxLv, steps（[{ cell, v, level }] 決まった順）
   */
  function solve(p, known, maxLevel = 3) {
    const nums = p.nums;
    const all = nums.length === 9; // 1〜9 を全部使う盤だけ「その数が入れるのはここだけ」が使える
    const X0 = {};
    for (const k of nums) X0[k] = known[k] ? [known[k]] : DIGITS.slice();
    const fixedV = (X, k) => (X[k].length === 1 ? X[k][0] : 0);
    const clone = (X) => Object.fromEntries(nums.map((k) => [k, X[k].slice()]));

    function dropUsed(X) {
      for (const k of nums) {
        if (X[k].length !== 1) continue;
        const d = X[k][0];
        for (const m of nums) if (m !== k && X[m].includes(d)) X[m] = X[m].filter((x) => x !== d);
      }
    }
    function broken(X) {
      if (nums.some((k) => X[k].length === 0)) return true;
      const f = nums.map((k) => fixedV(X, k)).filter((x) => x);
      if (new Set(f).size !== f.length) return true;
      for (const e of p.eqs) {
        const v = e.nums.map((k) => fixedV(X, k));
        if (v.every((x) => x) && apply(e.op, v[0], v[1]) !== v[2]) return true;
      }
      return false;
    }
    /** 計算で 1 マス決める。決めたマス・'bad'・null。 */
    function arith(X) {
      for (const e of p.eqs) {
        const f = e.nums.map((k) => fixedV(X, k));
        const unk = [0, 1, 2].filter((i) => !f[i]);
        if (unk.length !== 1) continue;
        const u = unk[0], x = solveFor(e.op, u, f), k = e.nums[u];
        if (!X[k].includes(x)) { X[k] = []; return 'bad'; }
        X[k] = [x];
        return k;
      }
      return null;
    }
    /** 式ごとに、成り立つ組がある候補だけ残す。何か消えたら true。 */
    function narrow(X) {
      let changed = false;
      for (const e of p.eqs) {
        const [ka, kb, kc] = e.nums;
        const sup = [new Set(), new Set(), new Set()];
        for (const a of X[ka]) for (const b of X[kb]) {
          if (a === b) continue;
          const c = apply(e.op, a, b);
          if (c === a || c === b || !X[kc].includes(c)) continue;
          sup[0].add(a); sup[1].add(b); sup[2].add(c);
        }
        e.nums.forEach((k, i) => {
          const nc = X[k].filter((x) => sup[i].has(x));
          if (nc.length < X[k].length) { X[k] = nc; changed = true; }
        });
      }
      return changed;
    }
    /** 1〜9 を全部使う盤で、入れる場所が 1 つしかない数を決める。 */
    function onlyPlace(X) {
      if (!all) return null;
      for (const d of DIGITS) {
        const ks = nums.filter((k) => X[k].includes(d));
        if (ks.length === 1 && X[ks[0]].length > 1) { X[ks[0]] = [d]; return ks[0]; }
      }
      return null;
    }
    /** 1・2 だけで行けるところまで。矛盾したら false。 */
    function propagate(X) {
      for (let g = 0; g < 200; g++) {
        dropUsed(X);
        if (broken(X)) return false;
        const a = arith(X);
        if (a === 'bad') return false;
        if (a) continue;
        if (narrow(X) || onlyPlace(X)) continue;
        return !broken(X);
      }
      return !broken(X);
    }

    const lv = [0, 0, 0, 0];
    const steps = [];
    let maxLv = 0;
    const note = (before, level) => {
      for (const k of nums) {
        if (X0[k].length === 1 && before[k].length > 1) steps.push({ cell: k, v: X0[k][0], level });
      }
    };
    for (let guard = 0; guard < 300; guard++) {
      dropUsed(X0);
      if (broken(X0)) return { solved: false, lv, maxLv, steps, contradiction: true };
      if (nums.every((k) => X0[k].length === 1)) return { solved: true, lv, maxLv: Math.max(1, maxLv), steps };
      const before = clone(X0);
      const a = arith(X0);
      if (a === 'bad') return { solved: false, lv, maxLv, steps, contradiction: true };
      if (a) { lv[1]++; maxLv = Math.max(maxLv, 1); note(before, 1); continue; }
      if (maxLevel < 2) break;
      while (narrow(X0) || onlyPlace(X0)) dropUsed(X0);
      if (nums.some((k) => X0[k].length === 1 && before[k].length > 1)) {
        lv[2]++; maxLv = Math.max(maxLv, 2); note(before, 2); continue;
      }
      if (maxLevel < 3) break;
      // 仮置き: 候補の少ないマスから試す
      let cut = false;
      const order = nums.filter((k) => X0[k].length > 1).sort((x, y) => X0[x].length - X0[y].length);
      for (const k of order) {
        for (const d of X0[k]) {
          const T = clone(X0);
          T[k] = [d];
          if (!propagate(T)) { X0[k] = X0[k].filter((x) => x !== d); cut = true; break; }
        }
        if (cut) break;
      }
      if (!cut) break;
      lv[3]++; maxLv = 3;
      note(before, 3);
    }
    return { solved: false, lv, maxLv, steps, stuck: true };
  }

  /** 解き方の記録から肉球（1〜5）。 */
  function pawsFor(r, C) {
    if (r.maxLv <= 1) return 1;
    if (r.maxLv === 2) return 2;
    const g = r.lv[3];
    return g >= val(C, 'paw5_at') ? 5 : g >= val(C, 'paw4_at') ? 4 : 3;
  }

  function byPos(a, b) {
    const [ax, ay] = a.split(',').map(Number);
    const [bx, by] = b.split(',').map(Number);
    return ay - by || ax - bx;
  }

  /** 盤を絵にする形へ（左上を 0,0 に詰める）。 */
  function finish(L, A, givens, r, C) {
    let minX = 99, minY = 99, maxX = 0, maxY = 0;
    for (const kk of L.cells.keys()) {
      const [x, y] = kk.split(',').map(Number);
      minX = Math.min(minX, x); minY = Math.min(minY, y);
      maxX = Math.max(maxX, x); maxY = Math.max(maxY, y);
    }
    const remap = (kk) => {
      const [x, y] = kk.split(',').map(Number);
      return key(x - minX, y - minY);
    };
    const cells = {};
    L.eqs.forEach((e, i) => {
      e.at.forEach((kk, j) => {
        const v = j % 2 === 0 ? A.sol[kk] : j === 1 ? A.ops[i] : '=';
        cells[remap(kk)] = { kind: j % 2 === 0 ? 'num' : j === 1 ? 'op' : 'eq', v };
      });
    });
    const eqs = L.eqs.map((e, i) => ({ dir: e.dir, op: A.ops[i], nums: e.nums.map(remap) }));
    return {
      w: maxX - minX + 1,
      h: maxY - minY + 1,
      cells,
      eqs,
      nums: L.nums.map(remap).sort(byPos),
      blanks: L.nums.filter((k) => !givens[k]).map(remap).sort(byPos),
      solution: Object.fromEntries(L.nums.map((k) => [remap(k), A.sol[k]])),
      lv: r.lv,
      maxLv: r.maxLv,
      guesses: r.lv[3],
      paws: pawsFor(r, C),
      score: r.lv[3] * 10 + r.lv[2] * 3 + r.lv[1],
    };
  }

  /** 1 つの並べ方と数字から、条件に合う □ の選び方を何通りか作る。 */
  function candidates(L, A, s, rnd) {
    const p = { nums: L.nums, eqs: L.eqs.map((e, i) => ({ op: A.ops[i], nums: e.nums })) };
    const out = [];
    const order = shuffle(L.nums, rnd);
    if (s.tutorial) {
      // 練習面: 計算だけで解ける範囲で □ を増やす（式の本数まで）
      const g = { ...A.sol };
      let hidden = 0;
      for (const k of order) {
        if (hidden >= L.eqs.length) break;
        const v = g[k];
        delete g[k];
        if (solve(p, g, 1).solved && count(p, g) === 1) hidden++;
        else g[k] = v;
      }
      const r = solve(p, g, 1);
      if (r.solved && hidden >= 2) out.push({ givens: g, r });
      return out;
    }
    // 答えがひとつのまま、ヒントの数字を減らせるだけ減らす
    const g = { ...A.sol };
    for (const k of order) {
      const v = g[k];
      delete g[k];
      if (count(p, g) !== 1) g[k] = v;
    }
    // そこから 1 つずつ戻して、やさしめの面も作る
    const back = shuffle(L.nums.filter((k) => !g[k]), rnd);
    const cur = { ...g };
    for (let i = 0; i <= Math.min(3, back.length - 3); i++) {
      if (i > 0) cur[back[i - 1]] = A.sol[back[i - 1]];
      const r = solve(p, cur, 3);
      if (!r.solved) continue;
      if (r.maxLv < s.need) continue; // 要る考え方に届かない（計算だけで解ける など）
      if (s.need === 2 && r.maxLv > 2) continue; // ステージ 2 は仮置きなしで
      out.push({ givens: { ...cur }, r });
    }
    return out;
  }

  /** 盤を 1 つ作る。レベルから決まる（同じレベルなら同じ盤）。 */
  function generate(level, C) {
    const s = settingsFor(level, C);
    const seed = (val(C, 'seed') * 100003 + level * 7919) | 0;
    const rnd = mulberry32(seed);
    const target = s.need === 3
      ? Math.max(val(C, 'guess_target_start'), s.target + (rnd() - 0.5) * val(C, 'guess_jitter'))
      : 0;
    let best = null, bestErr = Infinity, tried = 0;
    for (let attempt = 0; attempt < 800 && tried < val(C, 'layouts_tried'); attempt++) {
      const nEq = s.eqsMin + Math.floor(rnd() * (s.eqsMax - s.eqsMin + 1));
      const L = layout(s.size, nEq, s.cellsWanted, rnd);
      if (!L || L.nums.length !== s.cellsWanted) continue;
      const A = assign(L, s.ops, rnd);
      if (!A) continue;
      tried++;
      for (const c of candidates(L, A, s, rnd)) {
        // 仮置きの面は目標の回数に近いもの。それ以外はヒントの数字が少ないもの。
        let err = s.need === 3 ? Math.abs(c.r.lv[3] - target) : Object.keys(c.givens).length;
        // かけ算・わり算が使えるステージでは、どちらかが入った盤を少し優先する（いつも＋−だけにしない）
        if (s.ops.length > 2 && !A.ops.some((o) => o === '×' || o === '÷')) err += 0.6;
        if (err < bestErr) { bestErr = err; best = finish(L, A, c.givens, c.r, C); }
      }
      if (best && s.need === 3 && bestErr < 0.5) break;
      if (best && s.need < 3 && tried >= 4) break;
    }
    if (!best) throw new Error('盤が作れなかった: level ' + level);
    return { level, target, settings: s, ...best };
  }

  /** マスの今の数字（決まっている数字か、入れた数字）。 */
  function cellValue(p, n, entries) {
    return p.blanks.includes(n) ? entries[n] : p.cells[n].v;
  }

  /** 式の今の状態。'open'（空きあり）・'ok'（成り立つ）・'bad'（埋まっていて成り立たない）。 */
  function eqStatus(p, e, entries) {
    const v = e.nums.map((n) => cellValue(p, n, entries));
    if (v.some((x) => x === undefined || x === null || x === '')) return 'open';
    return apply(e.op, v[0], v[1]) === v[2] ? 'ok' : 'bad';
  }

  /** 同じ数字が 2 か所以上にあるマス。 */
  function duplicates(p, entries) {
    const seen = {};
    for (const n of p.nums) {
      const v = cellValue(p, n, entries);
      if (!v) continue;
      (seen[v] ||= []).push(n);
    }
    return Object.values(seen).filter((a) => a.length > 1).flat();
  }

  /** 盤で使っている数字。 */
  function usedDigits(p, entries) {
    const out = new Set();
    for (const n of p.nums) { const v = cellValue(p, n, entries); if (v) out.add(v); }
    return out;
  }

  /**
   * ヒント: 今の盤で次に決められる □ をひとつ。間違って入っている数字は知らないものとして扱う。
   * level は決め手になった考え方（1 計算・2 候補しぼり・3 仮置き）。
   */
  function hintCell(p, entries) {
    const known = {};
    for (const n of p.nums) {
      if (!p.blanks.includes(n) || entries[n] === p.solution[n]) known[n] = p.solution[n];
    }
    const r = solve({ nums: p.nums, eqs: p.eqs }, known, 3);
    const st = r.steps.find((x) => p.blanks.includes(x.cell) && entries[x.cell] !== p.solution[x.cell]);
    if (st) return { cell: st.cell, level: st.level };
    const left = p.blanks.find((n) => entries[n] !== p.solution[n]);
    return left ? { cell: left, level: 0 } : null;
  }

  /** 難易度の肉球（1〜5）。盤を作ったときに決めてある。 */
  function band(p) {
    return p.paws;
  }

  const api = {
    OPS, generate, settingsFor, targetGuesses, eqStatus, duplicates, usedDigits, hintCell,
    solve, count, apply, band, mulberry32,
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.SujiPuzzle = api;
})(typeof window !== 'undefined' ? window : globalThis);
