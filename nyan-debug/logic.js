// PROTOTYPE - NOT FOR PRODUCTION
// Question: 絵を送って猫たちの「くせ」を見ぬき、それを使って思いどおりの絵をとどける遊びが、
//           開発の言葉なしで楽しいか（ねこの伝言ゲーム 作り直し）
// Date: 2026-12-14
// The rules, with no drawing. index.html draws them.
window.Logic = (() => {
  // A picture card is a kind and a colour. The kinds go round in this order (for 「ひとつ先」).
  const KINDS = [
    { e: '🐟', n: 'さかな' }, { e: '🐭', n: 'ねずみ' }, { e: '🧶', n: 'けいと' }, { e: '🦋', n: 'ちょうちょ' },
  ];
  const COLORS = [
    { n: 'あか', bg: '#fbd3cf', ink: '#d9453c' },
    { n: 'あお', bg: '#cfe3f7', ink: '#2f74b8' },
    { n: 'きいろ', bg: '#fbeaa8', ink: '#d9a400' },
  ];
  // The three cats. Each stage gives them their own quirk.
  const CATS = [{ n: 'トラ' }, { n: 'チャチャ' }, { n: 'グレ' }];

  const card = (k, c) => ({ k, c });
  const same = (a, b) => a.k === b.k && a.c === b.c;
  const cardName = x => `${COLORS[x.c].n}い ${KINDS[x.k].n}`;
  const allCards = () => { const out = []; COLORS.forEach((_, c) => KINDS.forEach((_, k) => out.push(card(k, c)))); return out; };

  // A cat's quirk turns the card it hears into another one.
  function apply(r, x) {
    switch (r.t) {
      case 'color': return x.c === r.from ? card(x.k, r.to) : x;
      case 'colorAll': return card(x.k, r.to);
      case 'kind': return x.k === r.from ? card(r.to, x.c) : x;
      case 'kindAll': return card(r.to, x.c);
      case 'kindColor': return x.k === r.from ? card(x.k, r.to) : x; // this kind turns this colour
      case 'colorKind': return x.c === r.from ? card(r.to, x.c) : x; // this colour turns into this kind
      case 'next': return card((x.k + 1) % KINDS.length, x.c);
      case 'swapColor': return x.c === r.a ? card(x.k, r.b) : x.c === r.b ? card(x.k, r.a) : x;
    }
    return x;
  }
  function ruleText(r) {
    const K = KINDS, C = COLORS;
    switch (r.t) {
      case 'color': return `${C[r.from].n}を ${C[r.to].n}と聞きまちがえる`;
      case 'colorAll': return `色は なんでも ${C[r.to].n}に聞こえる`;
      case 'kind': return `${K[r.from].n}を ${K[r.to].n}と聞きまちがえる`;
      case 'kindAll': return `なんでも ${K[r.to].n}に聞こえる`;
      case 'kindColor': return `${K[r.from].n}は ${C[r.to].n}く聞こえる`;
      case 'colorKind': return `${C[r.from].n}い物は ${K[r.to].n}に聞こえる`;
      case 'next': return 'ひとつ先の物に聞きまちがえる';
      case 'swapColor': return `${C[r.a].n}と ${C[r.b].n}を 入れかえて聞く`;
    }
    return '';
  }

  // Send card x down the line of cats in this order. Returns what each cat passes on.
  function run(cats, order, x) {
    const out = [];
    let cur = x;
    for (const i of order) { cur = apply(cats[i].rule, cur); out.push(cur); }
    return out;
  }
  const arrive = (cats, order, x) => { const s = run(cats, order, x); return s[s.length - 1]; };

  // Every order of the cats (at most 3, so at most 6 orders).
  function orders(n) {
    const out = [];
    const go = (pre, rest) => { if (!rest.length) out.push(pre); rest.forEach((r, j) => go([...pre, r], rest.filter((_, q) => q !== j))); };
    go([], [...Array(n).keys()]);
    return out;
  }
  // The (order, card) pairs that make the target arrive.
  function ways(cats, target) {
    const out = [];
    for (const o of orders(cats.length)) for (const x of allCards()) if (same(arrive(cats, o, x), target)) out.push({ order: o, x });
    return out;
  }

  return { KINDS, COLORS, CATS, card, same, cardName, allCards, apply, ruleText, run, arrive, orders, ways };
})();
