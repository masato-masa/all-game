// PROTOTYPE - NOT FOR PRODUCTION
// Question: 「どこで変になったかを試しながら絞りこむ」楽しさが、開発の言葉なしで伝わるか（伝言ゲーム／味見キッチン）
// Date: 2026-12-14
// The rules of both trial games, with no drawing. index.html draws them.
window.Logic = (() => {
  // ---- ねこの伝言ゲーム: a picture card is a kind and a colour ----
  const KINDS = [
    { e: '🐟', n: 'さかな' }, { e: '🐭', n: 'ねずみ' }, { e: '🧶', n: 'けいと' }, { e: '🦋', n: 'ちょうちょ' },
  ];
  const COLORS = [
    { n: 'あか', bg: '#fbd3cf', ink: '#c9443b' },
    { n: 'あお', bg: '#cfe3f7', ink: '#2f74b8' },
    { n: 'きいろ', bg: '#fbeaa8', ink: '#a07800' },
  ];
  const card = (k, c) => ({ k, c });
  const same = (a, b) => a.k === b.k && a.c === b.c;
  const cardName = x => `${COLORS[x.c].n}い ${KINDS[x.k].n}`;

  // A cat's quirk turns the card it hears into another one.
  function apply(r, x) {
    switch (r.t) {
      case 'color': return x.c === r.from ? card(x.k, r.to) : x;
      case 'colorAll': return card(x.k, r.to);
      case 'kindColor': return x.k === r.from ? card(x.k, r.to) : x;
      case 'kind': return x.k === r.from ? card(r.to, x.c) : x;
      case 'kindAll': return card(r.to, x.c);
      case 'colorKind': return x.c === r.from ? card(r.to, x.c) : x;
    }
    return x;
  }
  function ruleText(r) {
    const K = KINDS, C = COLORS;
    switch (r.t) {
      case 'color': return `${C[r.from].n}を ${C[r.to].n}と聞きまちがえる`;
      case 'colorAll': return `色は なんでも ${C[r.to].n}に聞こえる`;
      case 'kindColor': return `${K[r.from].n}のときだけ 色を ${C[r.to].n}と聞く`;
      case 'kind': return `${K[r.from].n}を ${K[r.to].n}と聞きまちがえる`;
      case 'kindAll': return `なんでも ${K[r.to].n}に聞こえる`;
      case 'colorKind': return `${C[r.from].n}い物は ${K[r.to].n}に聞こえる`;
    }
    return '';
  }
  const sameRule = (a, b) => a.t === b.t && a.to === b.to && (a.from === undefined || a.from === b.from);

  // What each cat says when the player sends card x. fixed: cats already put right.
  function says(st, x, fixed) {
    const out = [];
    let cur = x;
    for (let i = 0; i < st.n; i++) {
      const b = st.bugs.find(b => b.at === i);
      if (b && !fixed.has(i)) cur = apply(b.rule, cur);
      out.push(cur);
    }
    return out;
  }
  // The three quirks that all explain what this cat did to the stage's first card.
  function quirkOptions(st, at) {
    const b = st.bugs.find(b => b.at === at), r = b.rule;
    const heard = at === 0 ? st.start : says(st, st.start, new Set())[at - 1];
    const opts = ['color', 'colorAll', 'kindColor'].includes(r.t)
      ? [{ t: 'color', from: heard.c, to: r.to }, { t: 'colorAll', to: r.to }, { t: 'kindColor', from: heard.k, to: r.to }]
      : [{ t: 'kind', from: heard.k, to: r.to }, { t: 'kindAll', to: r.to }, { t: 'colorKind', from: heard.c, to: r.to }];
    return opts;
  }

  // ---- ねこキッチンの味見 ----
  const JOBS = {
    egg: { e: '🥚', n: 'たまご' }, flour: { e: '🌾', n: 'こな' }, sugar: { e: '🍬', n: 'さとう' },
    salt: { e: '🧂', n: 'しお' }, milk: { e: '🥛', n: 'ミルク' }, butter: { e: '🧈', n: 'バター' },
    berry: { e: '🍓', n: 'いちご' }, bake: { e: '🔥', n: 'やく' }, mix: { e: '🥄', n: 'まぜる' },
    herb: { e: '🌿', n: 'ハーブ' }, cheese: { e: '🧀', n: 'チーズ' }, tomato: { e: '🍅', n: 'トマト' },
  };
  const DISHES = {
    cake: { e: '🍰', n: 'ケーキ' }, omelet: { e: '🍳', n: 'オムレツ' }, soup: { e: '🍲', n: 'スープ' },
    cookie: { e: '🍪', n: 'クッキー' }, pizza: { e: '🍕', n: 'ピザ' },
  };
  // Is dish d still good after station `upto` (Infinity: when it is served)?
  function tastesGood(st, d, upto, fixed) {
    for (const s of st.dishes[d].route) {
      if (s > upto) break;
      if (st.bad.includes(s) && !fixed.has(s)) return false;
    }
    return true;
  }

  return { KINDS, COLORS, card, same, cardName, apply, ruleText, sameRule, says, quirkOptions, JOBS, DISHES, tastesGood };
})();
