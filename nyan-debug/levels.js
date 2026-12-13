// PROTOTYPE - NOT FOR PRODUCTION
// にゃんデバッグ: the twelve stages. Each is one machine with exactly one broken gate.
// gates: { a: 'w'|'c', v, yes, no } — yes/no is a gate index or a room 'R0'..'R3'
//   R0 まどべ · R1 こたつ · R2 ひだまり · R3 ダンボール
// bug: the broken gate and how it is broken (see logic.js withBug)
// reports: what the guests said. kind 'saw' (it arrived in the wrong room, which they name),
//   'not' (it never arrived where it should, no more than that), 'ok' (this one was fine).
// guide: the short lines the first stages show, one per step of the loop.
(function (root) {
  'use strict';
  const C = { kiji: 0, cha: 1, hai: 2 };
  const LEVELS = [
    // ---- World 1: おもさの分かれ道（逆・境目のずれ） ----
    {
      id: '1-1', world: 1, kinds: ['flip', 'shift'], probe: false,
      gates: [{ a: 'w', v: 4, yes: 'R0', no: 'R1' }],
      bug: { g: 0, k: 'shift', x: 5 },
      reports: [{ kind: 'saw', cat: { c: C.cha, w: 4 } }],
      guide: [
        'まずは苦情と同じ猫を流して、本当にそうなるか見てみよう',
        'ほかのおもさでも流して、どこからおかしいか確かめよう',
        'わかったら、分かれ道をタップして直そう',
      ],
    },
    {
      id: '1-2', world: 1, kinds: ['flip', 'shift'], probe: false,
      gates: [{ a: 'w', v: 3, yes: 'R0', no: 'R1' }],
      bug: { g: 0, k: 'flip' },
      reports: [{ kind: 'saw', cat: { c: C.kiji, w: 2 } }],
      guide: ['逆なのか、境目がずれているのか。見分けられる猫はどれだろう'],
    },
    {
      id: '1-3', world: 1, kinds: ['flip', 'shift'], probe: false,
      gates: [
        { a: 'w', v: 3, yes: 1, no: 'R1' },
        { a: 'w', v: 5, yes: 'R2', no: 'R0' },
      ],
      bug: { g: 1, k: 'shift', x: 6 },
      reports: [{ kind: 'saw', cat: { c: C.hai, w: 5 } }, { kind: 'ok', cat: { c: C.kiji, w: 3 } }],
      guide: ['分かれ道が2つ。うまくいった例も手がかりになる。テストしなくても分かるかも？'],
    },
    {
      id: '1-4', world: 1, kinds: ['flip', 'shift'], probe: false,
      gates: [
        { a: 'w', v: 3, yes: 1, no: 'R0' },
        { a: 'w', v: 5, yes: 'R2', no: 'R1' },
      ],
      bug: { g: 1, k: 'flip' },
      reports: [{ kind: 'not', cat: { c: C.hai, w: 5 } }],
      guide: ['どこに行ったかわからない苦情。1回で全部を見分けられる猫がいるよ'],
    },
    // ---- World 2: 毛色の分かれ道と、のぞき窓 ----
    {
      id: '2-1', world: 2, kinds: ['flip', 'shift', 'look'], probe: false,
      gates: [{ a: 'c', v: C.cha, yes: 'R3', no: 'R0' }],
      bug: { g: 0, k: 'look', x: C.hai },
      reports: [{ kind: 'saw', cat: { c: C.hai, w: 3 } }],
      guide: ['毛色の分かれ道は「見まちがい」もある。ちがう色の猫で確かめよう'],
    },
    {
      id: '2-2', world: 2, kinds: ['flip', 'shift', 'look'], probe: false,
      gates: [
        { a: 'w', v: 4, yes: 1, no: 'R2' },
        { a: 'c', v: C.kiji, yes: 'R0', no: 'R1' },
      ],
      bug: { g: 1, k: 'look', x: C.cha },
      reports: [{ kind: 'saw', cat: { c: C.kiji, w: 5 } }],
    },
    {
      id: '2-3', world: 2, kinds: ['flip', 'shift', 'look'], probe: true,
      gates: [
        { a: 'w', v: 3, yes: 1, no: 2 },
        { a: 'c', v: C.cha, yes: 'R0', no: 'R1' },
        { a: 'c', v: C.hai, yes: 'R1', no: 'R0' },
      ],
      bug: { g: 0, k: 'shift', x: 4 },
      reports: [{ kind: 'saw', cat: { c: C.kiji, w: 3 } }],
      guide: [
        '同じ部屋に行く道が2本ある。部屋だけでは、どっちを通ったかわからない',
        '分かれ道をタップして「のぞき窓」をつけると、そこで猫がどっちへ行ったか見える',
      ],
    },
    {
      id: '2-4', world: 2, kinds: ['flip', 'shift', 'look'], probe: true,
      gates: [
        { a: 'c', v: C.kiji, yes: 1, no: 2 },
        { a: 'w', v: 4, yes: 'R2', no: 'R0' },
        { a: 'w', v: 3, yes: 'R0', no: 'R2' },
      ],
      bug: { g: 2, k: 'shift', x: 2 },
      reports: [{ kind: 'saw', cat: { c: C.cha, w: 2 } }, { kind: 'ok', cat: { c: C.kiji, w: 5 } }],
    },
    // ---- World 3: つなぎまちがい ----
    {
      id: '3-1', world: 3, kinds: ['flip', 'shift', 'look', 'wire'], probe: true,
      gates: [
        { a: 'w', v: 4, yes: 'R2', no: 1 },
        { a: 'c', v: C.hai, yes: 'R3', no: 'R1' },
      ],
      bug: { g: 1, k: 'wire', x: { side: 'yes', room: 'R2' } },
      reports: [{ kind: 'saw', cat: { c: C.hai, w: 2 } }],
      guide: ['線のつなぎまちがいもある。正しい分かれ方をして、ちがう部屋に出ていないか'],
    },
    {
      id: '3-2', world: 3, kinds: ['flip', 'shift', 'look', 'wire'], probe: true,
      gates: [
        { a: 'c', v: C.cha, yes: 1, no: 2 },
        { a: 'w', v: 3, yes: 'R0', no: 'R1' },
        { a: 'w', v: 5, yes: 'R2', no: 'R3' },
      ],
      bug: { g: 0, k: 'look', x: C.kiji },
      reports: [{ kind: 'not', cat: { c: C.kiji, w: 4 } }, { kind: 'ok', cat: { c: C.hai, w: 6 } }],
    },
    {
      id: '3-3', world: 3, kinds: ['flip', 'shift', 'look', 'wire'], probe: true,
      gates: [
        { a: 'w', v: 3, yes: 1, no: 2 },
        { a: 'c', v: C.hai, yes: 'R1', no: 'R0' },
        { a: 'c', v: C.kiji, yes: 'R1', no: 'R2' },
      ],
      bug: { g: 2, k: 'wire', x: { side: 'no', room: 'R0' } },
      reports: [{ kind: 'saw', cat: { c: C.cha, w: 1 } }],
    },
    {
      id: '3-4', world: 3, kinds: ['flip', 'shift', 'look', 'wire'], probe: true,
      gates: [
        { a: 'c', v: C.hai, yes: 1, no: 2 },
        { a: 'w', v: 4, yes: 'R3', no: 'R1' },
        { a: 'w', v: 2, yes: 'R0', no: 'R1' },
      ],
      bug: { g: 1, k: 'shift', x: 3 },
      reports: [{ kind: 'not', cat: { c: C.hai, w: 3 } }],
    },
  ];
  if (typeof module !== 'undefined' && module.exports) module.exports = LEVELS;
  else root.LEVELS = LEVELS;
})(typeof window !== 'undefined' ? window : globalThis);
