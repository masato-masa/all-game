// PROTOTYPE - NOT FOR PRODUCTION
// あつめて1024 の規則と解答器。画面からもステージ作り（tools/）からも同じものを使う。
//
// 盤面: rows の文字 '.' 床 / '#' 壁 / 'p' 肉球マット（すべってきた数字がそこで止まる）。
// 数字: tiles = [[x, y, value], ...]。合計はいつも 1024。新しい数字は出ない。
// 1 手: 全部の数字が同じ向きにすべる。壁・端・ほかの数字で止まり、肉球マットに入ったら止まる。
// 同じ数字がぶつかると 1 つになる（1 手で 1 回まで、2048 と同じ）。数字が 1 つになればクリア。
(function (root) {
  'use strict';

  const DIRS = {
    left: [-1, 0],
    right: [1, 0],
    up: [0, -1],
    down: [0, 1],
  };
  const DIR_NAMES = ['left', 'right', 'up', 'down'];

  /** 盤面を読みやすい形に。 */
  function parseLevel(lv) {
    const h = lv.rows.length;
    const w = lv.rows[0].length;
    const wall = new Uint8Array(w * h);
    const paw = new Uint8Array(w * h);
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const c = lv.rows[y][x];
        if (c === '#') wall[y * w + x] = 1;
        else if (c === 'p') paw[y * w + x] = 1;
      }
    }
    return { w, h, wall, paw };
  }

  /** 数字の並び（マスごとの値、0 は空）。 */
  function gridFromTiles(board, tiles) {
    const g = new Int32Array(board.w * board.h);
    for (const [x, y, v] of tiles) g[y * board.w + x] = v;
    return g;
  }

  /**
   * 1 手すべらせる。
   * 返り値: { grid, moved, steps: [{from, to, value, merged, into}] }
   *  steps は画面の動き用。from/to はマスの番号、merged は相手に重なって消えた数字。
   */
  function slide(board, grid, dir) {
    const [dx, dy] = DIRS[dir];
    const { w, h, wall, paw } = board;
    const g = Int32Array.from(grid);
    const fused = new Uint8Array(w * h); // この手で合体してできたマス（もう合体しない）
    const steps = [];
    let moved = false;
    // 進む向きの先頭から順に動かす
    const xs = [];
    const ys = [];
    for (let i = 0; i < w; i++) xs.push(dx > 0 ? w - 1 - i : i);
    for (let i = 0; i < h; i++) ys.push(dy > 0 ? h - 1 - i : i);
    for (const y of ys) {
      for (const x of xs) {
        const from = y * w + x;
        const v = g[from];
        if (!v) continue;
        let cx = x;
        let cy = y;
        let result = 'stop';
        for (;;) {
          const nx = cx + dx;
          const ny = cy + dy;
          if (nx < 0 || ny < 0 || nx >= w || ny >= h) break;
          const n = ny * w + nx;
          if (wall[n]) break;
          if (g[n]) {
            if (g[n] === v && !fused[n]) result = 'merge';
            break;
          }
          cx = nx;
          cy = ny;
          if (paw[n]) break;
        }
        const stop = cy * w + cx;
        if (result === 'merge') {
          const into = (cy + dy) * w + (cx + dx);
          g[from] = 0;
          g[into] = v * 2;
          fused[into] = 1;
          steps.push({ from, to: into, value: v, merged: true, into });
          moved = true;
        } else if (stop !== from) {
          g[from] = 0;
          g[stop] = v;
          steps.push({ from, to: stop, value: v, merged: false });
          moved = true;
        }
      }
    }
    return { grid: g, moved, steps };
  }

  function countTiles(grid) {
    let n = 0;
    for (let i = 0; i < grid.length; i++) if (grid[i]) n++;
    return n;
  }

  const keyOf = (grid) => grid.join(',');

  /**
   * 幅優先で最短手数を探す。
   * 返り値: { solvable, moves, path, states, complete }
   *  complete=false は上限 cap で打ち切った（解けるかどうか分からない）。
   */
  function solve(board, grid, cap = 400000) {
    if (countTiles(grid) === 1) return { solvable: true, moves: 0, path: [], states: 1, complete: true };
    const start = keyOf(grid);
    const seen = new Map([[start, null]]);
    let frontier = [grid];
    let depth = 0;
    while (frontier.length) {
      depth++;
      const next = [];
      for (const g of frontier) {
        const gk = keyOf(g);
        for (const d of DIR_NAMES) {
          const r = slide(board, g, d);
          if (!r.moved) continue;
          const k = keyOf(r.grid);
          if (seen.has(k)) continue;
          seen.set(k, [gk, d]);
          if (countTiles(r.grid) === 1) {
            const path = [];
            let cur = k;
            while (seen.get(cur)) {
              const [prev, dir] = seen.get(cur);
              path.push(dir);
              cur = prev;
            }
            path.reverse();
            return { solvable: true, moves: depth, path, states: seen.size, complete: true };
          }
          if (seen.size > cap) return { solvable: false, moves: -1, path: [], states: seen.size, complete: false };
          next.push(r.grid);
        }
      }
      frontier = next;
    }
    return { solvable: false, moves: -1, path: [], states: seen.size, complete: true };
  }

  /**
   * 盤面全体の性質（ステージ作り用）: たどり着ける局面のうち、もう 1024 にできない局面の割合など。
   */
  function analyze(board, grid, cap = 200000) {
    const order = [];
    const edges = new Map();
    const seen = new Map();
    const startKey = keyOf(grid);
    seen.set(startKey, grid);
    const queue = [startKey];
    while (queue.length) {
      const k = queue.shift();
      order.push(k);
      const g = seen.get(k);
      const outs = [];
      for (const d of DIR_NAMES) {
        const r = slide(board, g, d);
        if (!r.moved) continue;
        const nk = keyOf(r.grid);
        outs.push(nk);
        if (!seen.has(nk)) {
          seen.set(nk, r.grid);
          queue.push(nk);
          if (seen.size > cap) return null;
        }
      }
      edges.set(k, outs);
    }
    // 後ろから「勝てるか」を伝える
    const good = new Set();
    for (const k of order) if (countTiles(seen.get(k)) === 1) good.add(k);
    let changed = true;
    while (changed) {
      changed = false;
      for (const k of order) {
        if (good.has(k)) continue;
        if (edges.get(k).some((n) => good.has(n))) {
          good.add(k);
          changed = true;
        }
      }
    }
    let firstDead = 0;
    let firstAll = 0;
    for (const n of edges.get(startKey)) {
      firstAll++;
      if (!good.has(n)) firstDead++;
    }
    return {
      states: order.length,
      goodStates: good.size,
      deadRatio: 1 - good.size / order.length,
      firstMoves: firstAll,
      firstDead,
      solvable: good.has(startKey),
    };
  }

  const api = { DIRS, DIR_NAMES, parseLevel, gridFromTiles, slide, solve, analyze, countTiles, keyOf };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Engine = api;
})(typeof window !== 'undefined' ? window : globalThis);
