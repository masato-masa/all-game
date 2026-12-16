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
  var BUSY = 'a,button,input,select,textarea,label,summary,canvas,video,iframe,svg,img,[role=button],[role=link],[onclick],[tabindex]';
  function freeAt(px, py) {
    var area = window.innerWidth * window.innerHeight;
    var list = document.elementsFromPoint(px, py);
    for (var k = 0; k < list.length; k++) {
      var el = list[k];
      if (el === b || b.contains(el)) continue;
      if (el.closest(BUSY)) return false;
      if (getComputedStyle(el).cursor === 'pointer') return false;
      var r = el.getBoundingClientRect();
      return r.width * r.height >= area * 0.5; // 画面いっぱいの入れ物だけが「空き」
    }
    return true;
  }
  function free(c) {
    var pts = [[0, 0], [S, 0], [0, S], [S, S], [S / 2, S / 2], [S / 2, 0], [0, S / 2], [S, S / 2], [S / 2, S]];
    for (var k = 0; k < pts.length; k++) {
      if (!freeAt(Math.min(c.x + pts[k][0], window.innerWidth - 1), Math.min(c.y + pts[k][1], window.innerHeight - 1))) return false;
    }
    return true;
  }
  var cur = -1;
  function place() {
    if (!document.body.contains(b)) document.body.appendChild(b);
    if (!document.body.contains(probe)) document.body.appendChild(probe);
    var cs = corners(), pick = -1;
    if (cur >= 0 && free(cs[cur])) pick = cur; // 今の隅が空いていれば動かさない
    else for (var k = 0; k < cs.length; k++) if (free(cs[k])) { pick = k; break; }
    cur = pick;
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
