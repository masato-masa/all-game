#!/usr/bin/env bash
# 棚の中のゲームを、各リポジトリの最新から作り直して写す。
#
#   bash scripts/sync-games.sh            # scripts/games.txt の全部
#   bash scripts/sync-games.sh nyandoku   # 名前を並べると、そのフォルダだけ
#   bash scripts/sync-games.sh --stamp    # shelf-back.js だけ直したとき。読み込みの版を付け直すだけ
#
# 写したあと git diff を見てから commit・push する（push すると Pages に出る）。
# 各ゲームの単独の Pages（masato-masa.github.io/<repo>/）や、リポジトリそのものは変えない。
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
WORK="${WORK:-/tmp/shelf-sync}"
JOBS="${JOBS:-4}"
LIST="$ROOT/scripts/games.txt"
mkdir -p "$WORK/logs"

stamp() {
  local v
  v=$(sha1sum "$ROOT/shelf-back.js" | cut -c1-8)
  grep -l 'shelf-back\.js' "$ROOT"/*/index.html | xargs -r perl -pi -e "s#\.\./shelf-back\.js(\?v=[0-9a-f]*)?\"#../shelf-back.js?v=$v\"#g"
  echo "shelf-back.js の版: $v"
}
if [ "${1:-}" = "--stamp" ]; then stamp; exit 0; fi

one() {
  local dir="$1" repo="$2" how="$3" branch="$4" corner="${5:--}"
  local src="$WORK/src/$dir" out="$WORK/out/$dir" log="$WORK/logs/$dir.log"
  rm -rf "$src" "$out"
  local args=(--depth 1 -q)
  [ "$branch" != "-" ] && args+=(--branch "$branch")
  if ! git clone "${args[@]}" "https://github.com/masato-masa/$repo.git" "$src" >"$log" 2>&1; then
    echo "NG  $dir（clone できない。$log）"; return 1
  fi
  local sha; sha="$(git -C "$src" rev-parse --short HEAD)"
  case "$how" in
    vite)
      if ! ( cd "$src" && npm ci --no-audit --no-fund --loglevel=error \
             && npx vite build --base="/all-game/$dir/" --outDir "$out" --emptyOutDir ) >>"$log" 2>&1; then
        echo "NG  $dir（ビルド失敗。$log）"; return 1
      fi ;;
    ghpages|static)
      mkdir -p "$out"
      ( cd "$src" && tar --exclude=.git --exclude=README.md --exclude=CLAUDE.md -cf - . ) | tar -xf - -C "$out" ;;
    proto)
      # 非公開で開発している 1 枚もののゲーム。prototypes/<フォルダ>/ の遊ぶのに要るものだけ写す（各リポジトリの deploy-pages.sh と同じ）
      local p="$src/prototypes/$dir"
      if [ ! -f "$p/index.html" ]; then echo "NG  $dir（prototypes/$dir/index.html が無い）"; return 1; fi
      mkdir -p "$out"
      cp "$p/index.html" "$out/"
      [ -f "$p/config.js" ] && cp "$p/config.js" "$out/"
      [ -d "$p/assets" ] && cp -R "$p/assets" "$out/"
      # config.js に版を付けて読んでいるゲームは、版をコミットに付け直す（古い設定のキャッシュを避ける）
      perl -pi -e "s#config\.js\?v=[^\"']*#config.js?v=$sha#g" "$out/index.html" ;;
    *) echo "NG  $dir（作り方 $how が分からない）"; return 1 ;;
  esac
  # /<repo>/ で始まる絶対パスを /all-game/<dir>/ に直す（vite で作ったものにもコードに直書きがあれば効く）
  find "$out" -type f \( -name '*.html' -o -name '*.js' -o -name '*.mjs' -o -name '*.css' -o -name '*.json' -o -name '*.webmanifest' \) -print0 |
    xargs -0 -r perl -pi -e "s#(?<=[\"'(=\\s\`])/\Q$repo\E/#/all-game/$dir/#g"
  # 棚へ戻るボタン（../shelf-back.js）を差し込む。ゲーム自身が棚へのリンクを持っていれば、それに任せる
  if ! grep -rqs "github.io/all-game" "$out"; then
    local attr=""; [ "$corner" != "-" ] && attr=" data-corner=\"$corner\""
    perl -0pi -e "s#</head>#<script src=\"../shelf-back.js\"$attr defer></script>\n</head>#i" "$out/index.html"
  fi
  printf '%s %s %s\n' "$repo" "$sha" "$(date +%F)" > "$out/.shelf-source"
  rm -rf "${ROOT:?}/$dir"
  cp -R "$out" "$ROOT/$dir"
  echo "OK  $dir（$repo $sha）"
}
export -f one
export WORK ROOT

fail=0
if ! grep -vE '^\s*(#|$)' "$LIST" | while read -r dir repo how branch corner; do
  if [ $# -gt 0 ]; then
    for want in "$@"; do [ "$want" = "$dir" ] && echo "$dir $repo $how $branch ${corner:--}"; done
  else
    echo "$dir $repo $how $branch ${corner:--}"
  fi
done | xargs -P "$JOBS" -L 1 bash -c 'one "$@"' _; then fail=1; fi

# shelf-back.js の読み込みに版（中身の短いハッシュ）を付ける。古いボタンがキャッシュに残らないように。
stamp

du -sh "$ROOT" --exclude=.git | awk '{print "棚の大きさ（.git を除く）: " $1}'
# 失敗したゲームがあっても、ほかのゲームは写してある。終わりのコードだけ失敗にする
exit "$fail"
