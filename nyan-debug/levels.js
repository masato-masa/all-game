// PROTOTYPE - NOT FOR PRODUCTION
// Date: 2026-12-14
// Stages for both trial games. budget: questions (伝言) or spoons (味見) for the stage; par: the
// fewest that always finds every cat, for ★★★.
(() => {
  const c = (k, col) => ({ k, c: col }); // k: 0 さかな 1 ねずみ 2 けいと 3 ちょうちょ; col: 0 あか 1 あお 2 きいろ
  window.LEVELS = [
    // ---- ねこの伝言ゲーム ----
    { id: 'A1', mode: 'A', n: 4, start: c(0, 0), bugs: [{ at: 1, rule: { t: 'color', from: 0, to: 1 } }], budget: 4, par: 2, quirk: false,
      tip: 'とどいた絵が ちがう！ 猫をタップすると「なに聞いた？」と聞けるよ' },
    { id: 'A2', mode: 'A', n: 5, start: c(1, 2), bugs: [{ at: 3, rule: { t: 'kind', from: 1, to: 3 } }], budget: 4, par: 3, quirk: false,
      tip: '聞ける回数には かぎりがある。まんなかの子から聞くと早いよ' },
    { id: 'A3', mode: 'A', n: 5, start: c(2, 1), bugs: [{ at: 1, rule: { t: 'kindAll', to: 0 } }], budget: 5, par: 3, quirk: true,
      tip: 'こんどは その子の「くせ」も当てよう。おくる絵をかえて ためせるよ' },
    { id: 'A4', mode: 'A', n: 6, start: c(2, 0), bugs: [{ at: 4, rule: { t: 'kindColor', from: 2, to: 2 } }], budget: 5, par: 3, quirk: true,
      tip: 'おくる絵をかえても、聞いた回数は へらないよ' },
    { id: 'A5', mode: 'A', n: 6, start: c(0, 1), bugs: [{ at: 1, rule: { t: 'color', from: 1, to: 0 } }, { at: 4, rule: { t: 'kind', from: 0, to: 1 } }], budget: 7, par: 5, quirk: false,
      tip: 'まちがえる子が 2匹いる。1匹 見つけても まだ終わらないかも' },
    { id: 'A6', mode: 'A', n: 6, start: c(1, 2), bugs: [{ at: 2, rule: { t: 'colorKind', from: 2, to: 3 } }, { at: 3, rule: { t: 'colorAll', to: 1 } }], budget: 7, par: 5, quirk: true,
      tip: '2匹とも くせまで当てよう' },
    // ---- ねこキッチンの味見 ----
    { id: 'B1', mode: 'B', stations: ['flour', 'egg', 'sugar', 'bake'], bad: [2], budget: 3, par: 2,
      dishes: [{ d: 'cake', route: [0, 1, 2, 3] }],
      tip: 'ケーキが まずい！ 係の猫をタップすると、そこまでの味を 味見できるよ' },
    { id: 'B2', mode: 'B', stations: ['flour', 'egg', 'milk', 'sugar', 'berry', 'bake'], bad: [4], budget: 4, par: 3,
      dishes: [{ d: 'cake', route: [0, 1, 2, 3, 4, 5] }],
      tip: 'スプーンの数に かぎりがある。どこで味見するのが いいかな' },
    { id: 'B3', mode: 'B', stations: ['egg', 'salt', 'milk', 'herb', 'bake'], bad: [3], budget: 2, par: 1,
      dishes: [{ d: 'omelet', route: [0, 1, 2, 3, 4] }, { d: 'soup', route: [1, 2, 4] }],
      tip: 'スープは おいしい。スープを作った係は だいじょうぶ、ということは…' },
    { id: 'B4', mode: 'B', stations: ['flour', 'cheese', 'egg', 'tomato', 'herb', 'bake'], bad: [1], budget: 2, par: 0,
      dishes: [{ d: 'pizza', route: [0, 1, 3, 5] }, { d: 'omelet', route: [2, 3, 4] }, { d: 'soup', route: [1, 2, 4] }],
      tip: '下の料理を切りかえると、その料理を作る係だけが光るよ' },
    { id: 'B5', mode: 'B', stations: ['flour', 'butter', 'egg', 'sugar', 'mix', 'bake'], bad: [1, 4], budget: 6, par: 5,
      dishes: [{ d: 'cookie', route: [0, 1, 2, 3, 4, 5] }],
      tip: 'まちがえている係が 2匹いる。1匹 直しても まだまずいかも' },
    { id: 'B6', mode: 'B', stations: ['egg', 'flour', 'salt', 'milk', 'tomato', 'cheese'], bad: [2, 5], budget: 3, par: 1,
      dishes: [{ d: 'omelet', route: [0, 1, 2, 3] }, { d: 'soup', route: [0, 3, 4] }, { d: 'pizza', route: [3, 4, 5] }],
      tip: 'おいしい料理と まずい料理を くらべてみよう' },
  ];
})();
