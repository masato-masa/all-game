/*
 * 棚の中で開いたゲームに「ゲーム棚へ戻る」丸ボタンを出す。
 * scripts/sync-games.sh が、写したゲームの index.html に <script src="../shelf-back.js" defer> を差し込む。
 *
 * 盤やボタンに重ならないように、四隅のうち「下に何もない」ところにだけ出す。
 * 下が画面いっぱいの入れ物（背景）なら空き、ボタン・リンク・入力・canvas・小さな要素なら使用中とみなす。
 * 空いている隅が一つもない画面（遊んでいる最中の盤など）では隠れる。
 */
(function () {
  if (window.top !== window || document.getElementById('shelf-back')) return;
  var me = document.currentScript;
  var SHELF = new URL('./', me ? me.src : location.href).href;
  // 決めておいた隅（games.txt の 5 列目。tl/bl/tr/br、+60 のように付けると縁から内側へずらす）。
  // 押せるものに重ならないかぎり、自動で探すより先にそこへ出す
  var hm = /^(tl|bl|tr|br)([+-]\d+)?$/.exec((me && me.getAttribute('data-corner')) || '');
  var HINT = hm ? { tl: 0, bl: 1, tr: 2, br: 3 }[hm[1]] : undefined, SHIFT = hm && hm[2] ? +hm[2] : 0;

  var css = document.createElement('style');
  css.textContent =
    '#shelf-back{position:fixed;z-index:2147483000;width:44px;height:44px;border-radius:50%;' +
    'display:none;align-items:center;justify-content:center;background:rgba(255,255,255,.92);' +
    'border:2px solid #25694a;box-shadow:0 2px 6px rgba(0,0,0,.18);-webkit-tap-highlight-color:transparent;' +
    'text-decoration:none;box-sizing:border-box}' +
    '#shelf-back svg{width:24px;height:24px;display:block}' +
    '#shelf-back:focus-visible{outline:3px solid #25694a;outline-offset:2px}';
  document.head.appendChild(css);

  var b = document.createElement('a');
  b.id = 'shelf-back';
  b.href = SHELF;
  b.title = 'ゲーム棚へ戻る';
  b.setAttribute('aria-label', 'ゲーム棚へ戻る');
  b.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="#25694a" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"><path d="M14.5 6.5 L9 12 l5.5 5.5"/></svg>';

  var M = 10, S = 44;
  // 安全領域（ノッチ）の大きさを測る
  var probe = document.createElement('div');
  probe.style.cssText = 'position:fixed;visibility:hidden;pointer-events:none;' +
    'padding:env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left)';
  function inset() {
    var s = getComputedStyle(probe);
    return { t: parseFloat(s.paddingTop) || 0, r: parseFloat(s.paddingRight) || 0,
             b: parseFloat(s.paddingBottom) || 0, l: parseFloat(s.paddingLeft) || 0 };
  }
  // 出す順: 左上 → 左下 → 右上 → 右下
  function corners() {
    var w = window.innerWidth, h = window.innerHeight, i = inset();
    var L = Math.max(M, i.l), R = w - Math.max(M, i.r) - S, T = Math.max(M, i.t), B = h - Math.max(M, i.b) - S;
    return [{ x: L, y: T }, { x: L, y: B }, { x: R, y: T }, { x: R, y: B }];
  }
  function hintAt(cs) {
    var c = cs[HINT];
    return { x: c.x, y: c.y + (HINT === 0 || HINT === 2 ? SHIFT : -SHIFT) };
  }
  var BUSY = 'a,button,input,select,textarea,label,summary,canvas,video,iframe,svg,img,[role=button],[role=link],[onclick],[tabindex]';
  // 押せるもの。隅に少しでもかかっていたら、その隅は使わない（ダイアログの裏に隠れていても数える）
  var PRESS = 'a,button,input,select,textarea,summary,[role=button],[role=link],[role=checkbox],[role=slider],[role=tab],[onclick]';
  // Flutter 製（canvas 一枚）は、読み上げ用の層を出して、その中のボタンの位置で判断する
  var flutter = false;
  function wakeFlutter() {
    if (!document.querySelector('flutter-view,flt-glass-pane')) return;
    flutter = true;
    var ph = document.querySelector('flt-semantics-placeholder');
    if (ph && !ph.dataset.shelfWoke) { ph.dataset.shelfWoke = '1'; ph.dispatchEvent(new MouseEvent('click', { bubbles: true })); }
  }
  function big(el) {
    if (el === document.documentElement || el === document.body) return true; // ページの地（高さ 0 のこともある）
    var r = el.getBoundingClientRect();
    return r.width * r.height >= window.innerWidth * window.innerHeight * 0.5;
  }
  function freeAt(px, py) {
    var list = document.elementsFromPoint(px, py), top = true;
    for (var k = 0; k < list.length; k++) {
      var el = list[k];
      if (el === b || b.contains(el)) continue;
      if (flutter && /^(FLT-|FLUTTER-|CANVAS$)/.test(el.tagName)) continue;
      var hit = el.closest(BUSY) || getComputedStyle(el).cursor === 'pointer';
      if (top) {
        if (hit || !big(el)) { if (DEBUG) why.push('top ' + desc(el) + ' @' + Math.round(px) + ',' + Math.round(py)); return false; } // 一番上が画面いっぱいの入れ物のときだけ「空き」
        top = false;
      } else if (hit && !big(el)) { if (DEBUG) why.push('under ' + desc(el)); return false; } // 裏にある小さなボタン（開いているダイアログの下など）
    }
    return true;
  }
  // スクロールの外に隠れている分を除いた、見えている範囲
  function visibleRect(el) {
    var r = el.getBoundingClientRect();
    var v = { left: r.left, top: r.top, right: r.right, bottom: r.bottom };
    for (var p = el.parentElement; p && p !== document.body && p !== document.documentElement; p = p.parentElement) {
      var st = getComputedStyle(p);
      if (st.overflowX === 'visible' && st.overflowY === 'visible') continue;
      var q = p.getBoundingClientRect();
      v.left = Math.max(v.left, q.left); v.top = Math.max(v.top, q.top);
      v.right = Math.min(v.right, q.right); v.bottom = Math.min(v.bottom, q.bottom);
    }
    v.left = Math.max(v.left, 0); v.top = Math.max(v.top, 0);
    v.right = Math.min(v.right, window.innerWidth); v.bottom = Math.min(v.bottom, window.innerHeight);
    return v.right > v.left && v.bottom > v.top ? v : null;
  }
  function overlapsPress(c) {
    var nodes = document.querySelectorAll(PRESS);
    for (var k = 0; k < nodes.length; k++) {
      var el = nodes[k];
      if (el === b || b.contains(el) || el.contains(b)) continue;
      var r = visibleRect(el);
      if (!r || big(el)) continue;
      if (r.right <= c.x || r.left >= c.x + S || r.bottom <= c.y || r.top >= c.y + S) continue;
      var st = getComputedStyle(el);
      if (st.visibility === 'hidden' || st.display === 'none' || (!flutter && +st.opacity === 0)) continue;
      if (DEBUG) why.push('press ' + desc(el) + ' ' + [r.left, r.top, r.right, r.bottom].map(Math.round));
      return true;
    }
    return false;
  }
  function free(c) {
    if (overlapsPress(c)) return false;
    var pts = [[0, 0], [S, 0], [0, S], [S, S], [S / 2, S / 2], [S / 2, 0], [0, S / 2], [S, S / 2], [S / 2, S]];
    for (var k = 0; k < pts.length; k++) {
      if (!freeAt(Math.min(c.x + pts[k][0], window.innerWidth - 1), Math.min(c.y + pts[k][1], window.innerHeight - 1))) return false;
    }
    return true;
  }
  // 確かめ用: URL に shelfdebug を付けると、各隅を使わない理由を画面に出す
  var DEBUG = /shelfdebug/.test(location.search), why = [], dbg;
  function desc(el) { return el.tagName.toLowerCase() + (el.className && typeof el.className === 'string' ? '.' + el.className.trim().split(/\s+/).join('.') : ''); }
  var cur = -1;
  function place() {
    wakeFlutter();
    if (!document.body.contains(b)) document.body.appendChild(b);
    if (!document.body.contains(probe)) document.body.appendChild(probe);
    var cs = corners(), pick = -1;
    if (HINT !== undefined) { cs.push(hintAt(cs)); if (!overlapsPress(cs[4])) pick = 4; }
    if (pick < 0) {
      if (cur >= 0 && cur < 4 && free(cs[cur])) pick = cur; // 今の隅が空いていれば動かさない
      else for (var k = 0; k < 4; k++) if (free(cs[k])) { pick = k; break; }
    }
    cur = pick;
    if (DEBUG) {
      why = [];
      for (var d = 0; d < cs.length; d++) { why.push('#' + d + ' ' + Math.round(cs[d].x) + ',' + Math.round(cs[d].y)); free(cs[d]); }
      if (!dbg) { dbg = document.createElement('pre'); dbg.id = 'shelf-debug'; dbg.style.cssText = 'position:fixed;left:0;right:0;bottom:0;z-index:2147483001;margin:0;padding:4px;font:11px monospace;background:#fff;color:#000;white-space:pre-wrap;max-height:50vh;overflow:auto'; document.body.appendChild(dbg); }
      dbg.textContent = 'pick ' + pick + ' flutter ' + flutter + '\n' + why.join('\n');
    }
    if (pick < 0) { b.style.display = 'none'; return; }
    b.style.left = cs[pick].x + 'px';
    b.style.top = cs[pick].y + 'px';
    b.style.display = 'flex';
  }
  function start() {
    place();
    setInterval(place, 500);
    window.addEventListener('resize', place);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();
