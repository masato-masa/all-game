// PROTOTYPE - NOT FOR PRODUCTION
// Date: 2026-12-14
// The stages of ねこの伝言ゲーム.
//   type 'guess': the cats' quirks are hidden. Send pictures to find them out, then answer
//                 「この絵をおくったら 何がとどく？」 by picture (quiz).
//   type 'make':  the quirks are shown (the cats from the stage before). Get the target picture
//                 to arrive. Swapping the cats' order is free.
// cats: { coat (0 トラ, 1 チャチャ, 2 グレ), rule }. order: the starting order (indexes into cats).
// budget: sends for the stage. par: the fewest sends that always work, for ★★★.
(() => {
  const c = (k, col) => ({ k, c: col }); // k: 0 さかな 1 ねずみ 2 けいと 3 ちょうちょ / col: 0 あか 1 あお 2 きいろ

  const g1 = [{ coat: 0, rule: { t: 'color', from: 0, to: 1 } }];
  const g2 = [{ coat: 1, rule: { t: 'next' } }];
  const g3 = [{ coat: 2, rule: { t: 'colorKind', from: 1, to: 2 } }];
  const g4 = [{ coat: 0, rule: { t: 'colorKind', from: 0, to: 0 } }, { coat: 1, rule: { t: 'kindColor', from: 0, to: 1 } }];
  const g5 = [{ coat: 2, rule: { t: 'colorKind', from: 2, to: 3 } }, { coat: 0, rule: { t: 'next' } }];
  const g6 = [{ coat: 0, rule: { t: 'color', from: 0, to: 2 } }, { coat: 1, rule: { t: 'colorKind', from: 2, to: 1 } },
    { coat: 2, rule: { t: 'kindColor', from: 1, to: 0 } }];

  window.LEVELS = [
    { id: 'G1', type: 'guess', cats: g1, order: [0], budget: 5, par: 2,
      quiz: [{ x: c(1, 0) }, { x: c(2, 2) }, { x: c(3, 0) }],
      tip: 'トラは 何かを 聞きまちがえる。下で絵を選んで「おくる」で ためそう' },
    { id: 'G2', type: 'guess', cats: g2, order: [0], budget: 5, par: 2,
      quiz: [{ x: c(2, 1) }, { x: c(3, 2) }, { x: c(0, 0) }],
      tip: 'チャチャの くせは？ わかったら「こたえる」で 当てよう' },
    { id: 'M1', type: 'make', cats: g2, order: [0], target: c(0, 1), budget: 3, par: 1,
      tip: 'こんどは とどけたい絵が きまってる。チャチャに 何を おくる？' },
    { id: 'G3', type: 'guess', cats: g3, order: [0], budget: 6, par: 3,
      quiz: [{ x: c(3, 1) }, { x: c(0, 2) }, { x: c(1, 1) }],
      tip: 'グレの くせは 少し 見つけにくいかも' },
    { id: 'G4', type: 'guess', cats: g4, order: [0, 1], budget: 7, par: 4,
      quiz: [{ x: c(1, 0), order: [0, 1] }, { x: c(1, 0), order: [1, 0] }, { x: c(0, 2), order: [0, 1] }],
      tip: '2匹になった。とちゅうは ひそひそ話で 見えない。猫を2匹タップすると 順番を入れかえられる' },
    { id: 'M2', type: 'make', cats: g4, order: [0, 1], target: c(0, 0), budget: 3, par: 1,
      tip: 'この順番だと とどかない…？ 入れかえも 使ってみよう' },
    { id: 'G5', type: 'guess', cats: g5, order: [0, 1], budget: 7, par: 4,
      quiz: [{ x: c(2, 1), order: [0, 1] }, { x: c(1, 2), order: [1, 0] }, { x: c(1, 2), order: [0, 1] }],
      tip: 'どっちの子が 何を まちがえる？ 順番を かえて ためすのも あり' },
    { id: 'G6', type: 'guess', cats: g6, order: [0, 1, 2], budget: 9, par: 6,
      quiz: [{ x: c(0, 0), order: [0, 1, 2] }, { x: c(2, 2), order: [2, 1, 0] }, { x: c(1, 1), order: [0, 1, 2] }],
      tip: '3匹。ひとりずつ くせを 見ぬこう' },
    { id: 'M3', type: 'make', cats: g6, order: [0, 1, 2], target: c(0, 2), budget: 4, par: 1,
      tip: 'さいごの面。順番と 絵を 考えて とどけよう' },
  ];
})();
