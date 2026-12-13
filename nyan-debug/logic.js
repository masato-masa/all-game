// PROTOTYPE - NOT FOR PRODUCTION
// にゃんデバッグ: the machine, its bugs, and the reasoning the stars are measured against.
// No DOM here: index.html draws, this file decides. Loads in the page and in node.
(function (root) {
  'use strict';

  const COLORS = ['きじトラ', 'ちゃトラ', 'はいいろ'];
  const ROOMS = ['まどべ', 'こたつ', 'ひだまり', 'ダンボール'];
  const W_MIN = 1, W_MAX = 6;

  // A gate: { a: 'w', v: 4 } asks "おもさ 4kg 以上？"; { a: 'c', v: 1 } asks "ちゃトラ？".
  // yes / no: a gate index (number) or a room ('R0'..'R3').
  function ask(g, cat) { return g.a === 'w' ? cat.w >= g.v : cat.c === g.v; }
  function gateText(g) { return g.a === 'w' ? `おもさ ${g.v}kg 以上？` : `${COLORS[g.v]}？`; }

  // Apply one bug to a copy of the spec. A bug: { g, k, x }.
  //   k 'flip'  はい と いいえ が逆
  //   k 'shift' くらべる数がずれている (x = the number it really uses)
  //   k 'look'  見る色がちがう (x = the colour it really looks for)
  //   k 'wire'  はい(x.side='yes') / いいえ の先が別の部屋 (x.room)
  function withBug(gates, bug) {
    const out = gates.map(g => Object.assign({}, g));
    if (!bug) return out;
    const g = out[bug.g];
    if (bug.k === 'flip') { const t = g.yes; g.yes = g.no; g.no = t; }
    else if (bug.k === 'shift' || bug.k === 'look') g.v = bug.x;
    else if (bug.k === 'wire') g[bug.x.side] = bug.x.room;
    return out;
  }

  // Run one cat. Returns { room, trace: [{ g, yes }] }.
  function run(gates, cat) {
    let at = 0; const trace = [];
    for (let guard = 0; guard < 16; guard++) {
      const g = gates[at], yes = ask(g, cat);
      trace.push({ g: at, yes });
      const next = yes ? g.yes : g.no;
      if (typeof next === 'string') return { room: next, trace };
      at = next;
    }
    return { room: 'R0', trace };
  }

  function allCats() {
    const cats = [];
    for (let c = 0; c < COLORS.length; c++) for (let w = W_MIN; w <= W_MAX; w++) cats.push({ c, w });
    return cats;
  }

  function roomsOf(gates) {
    const set = new Set();
    gates.forEach(g => [g.yes, g.no].forEach(n => { if (typeof n === 'string') set.add(n); }));
    return [...set].sort();
  }

  // Every single bug a player can name on this stage's machine, for the kinds the stage allows.
  function bugsFor(stage) {
    const gates = stage.gates, rooms = roomsOf(gates), out = [];
    gates.forEach((g, i) => {
      if (stage.kinds.includes('flip')) out.push({ g: i, k: 'flip' });
      if (g.a === 'w' && stage.kinds.includes('shift')) {
        for (const d of [-1, 1]) { const x = g.v + d; if (x > W_MIN && x <= W_MAX) out.push({ g: i, k: 'shift', x }); }
      }
      if (g.a === 'c' && stage.kinds.includes('look')) {
        for (let x = 0; x < COLORS.length; x++) if (x !== g.v) out.push({ g: i, k: 'look', x });
      }
      if (stage.kinds.includes('wire')) {
        for (const side of ['yes', 'no']) {
          if (typeof g[side] !== 'string') continue;
          for (const room of rooms) if (room !== g[side]) out.push({ g: i, k: 'wire', x: { side, room } });
        }
      }
    });
    return out;
  }

  function bugKey(b) {
    return b.k === 'wire' ? `${b.g}:wire:${b.x.side}:${b.x.room}` : `${b.g}:${b.k}:${b.x === undefined ? '' : b.x}`;
  }

  // What a bug does to every cat: the fingerprint two bugs share when no test can tell them apart.
  function fingerprint(stage, bug) {
    const m = withBug(stage.gates, bug);
    return allCats().map(c => run(m, c).room).join('');
  }

  // One test's outcome under a bug: the room, and the probe's reading ('-' when the cat did not
  // pass that gate).
  function outcome(stage, bug, cat, probe) {
    const r = run(withBug(stage.gates, bug), cat);
    let p = '';
    if (probe !== null && probe !== undefined) {
      const hit = r.trace.find(t => t.g === probe);
      p = hit ? (hit.yes ? 'Y' : 'N') : '-';
    }
    return r.room + p;
  }

  // The bugs still possible after the evidence: reports plus the player's own tests.
  // A piece of evidence: { cat, probe, seen } (the room, and the probe's reading), or a report
  // that only says where the cat did not arrive: { cat, notRoom }.
  function fits(stage, b, e) {
    if (e.notRoom) return run(withBug(stage.gates, b), e.cat).room !== e.notRoom;
    return outcome(stage, b, e.cat, e.probe) === e.seen;
  }
  function consistent(stage, bugs, evidence) {
    return bugs.filter(b => evidence.every(e => fits(stage, b, e)));
  }

  // Fewest tests that always pin the bug down (to its fingerprint), from these candidates.
  // Iterative deepening; the stage's machine is small enough to search.
  function par(stage, cands, maxDepth = 5) {
    const probes = [null];
    if (stage.probe) stage.gates.forEach((_, i) => probes.push(i));
    const tests = [];
    allCats().forEach(cat => probes.forEach(p => tests.push({ cat, probe: p })));
    const fp = new Map(cands.map(b => [bugKey(b), fingerprint(stage, b)]));
    const outs = new Map();
    function out(b, t) {
      const k = bugKey(b) + '|' + t.cat.c + t.cat.w + '|' + t.probe;
      if (!outs.has(k)) outs.set(k, outcome(stage, b, t.cat, t.probe));
      return outs.get(k);
    }
    function solved(set) { return new Set(set.map(b => fp.get(bugKey(b)))).size <= 1; }
    const memo = new Map();
    function can(set, d) {
      if (solved(set)) return true;
      if (d === 0) return false;
      const key = set.map(bugKey).sort().join(',') + '#' + d;
      if (memo.has(key)) return memo.get(key);
      let ok = false;
      for (const t of tests) {
        const parts = new Map();
        for (const b of set) { const o = out(b, t); if (!parts.has(o)) parts.set(o, []); parts.get(o).push(b); }
        if (parts.size < 2) continue;
        if ([...parts.values()].every(p => can(p, d - 1))) { ok = true; break; }
      }
      memo.set(key, ok);
      return ok;
    }
    for (let d = 0; d <= maxDepth; d++) if (can(cands, d)) return d;
    return maxDepth + 1;
  }

  // The stage's reports as evidence, with what each guest saw under the real (broken) machine.
  function reportEvidence(stage) {
    const real = withBug(stage.gates, stage.bug);
    return stage.reports.map(r => {
      const seen = run(real, r.cat).room, want = run(stage.gates, r.cat).room;
      if (r.kind === 'not') return { kind: r.kind, cat: r.cat, want, notRoom: want };
      return { kind: r.kind, cat: r.cat, want, room: seen, probe: null, seen };
    });
  }

  // The words the fix sheet and the retelling use for a bug.
  function bugText(stage, b) {
    const g = stage.gates[b.g];
    if (b.k === 'flip') return 'はい と いいえ が逆になっている';
    if (b.k === 'shift') return `${g.v}kg じゃなくて ${b.x}kg でくらべている`;
    if (b.k === 'look') return `${COLORS[g.v]} じゃなくて ${COLORS[b.x]} を見ている`;
    if (b.k === 'wire') return `「${b.x.side === 'yes' ? 'はい' : 'いいえ'}」の先が ${ROOMS[+b.x.room.slice(1)]} につながっている`;
    return '';
  }

  const api = { COLORS, ROOMS, W_MIN, W_MAX, ask, gateText, withBug, run, allCats, roomsOf, bugsFor,
    bugKey, fingerprint, outcome, fits, consistent, par, bugText, reportEvidence };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Logic = api;
})(typeof window !== 'undefined' ? window : globalThis);
