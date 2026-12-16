#!/usr/bin/env bash
# 棚の自動更新（.github/workflows/sync-games.yml が呼ぶ。手でも動く）
#
#   bash scripts/auto-sync.sh check          # 写したときから main（既定のブランチ）が進んだゲームのフォルダ名を出す
#   bash scripts/auto-sync.sh run 名前...     # そのゲームを作り直して写す。失敗したものは scripts/sync-failed.txt に残す
#
# 比べるのは、各フォルダの .shelf-source に残したコミットと、リポジトリの今の先頭（git ls-remote）。
# 非公開のリポジトリは鍵（環境変数 GAMES_READ_TOKEN）がないと見られないので、黙って飛ばす（ログに理由を出す）。
# 同じコミットで一度失敗したゲームは、そのコミットのままなら作り直さない（5 分ごとに同じ失敗をくり返さないため）。
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
LIST="$ROOT/scripts/games.txt"
FAILED="$ROOT/scripts/sync-failed.txt"
export GIT_TERMINAL_PROMPT=0

# 鍵があれば、masato-masa のリポジトリを読むときだけ使う（all-game への push には使わない）
if [ -n "${GAMES_READ_TOKEN:-}" ]; then
  export GIT_CONFIG_COUNT=1
  export GIT_CONFIG_KEY_0="url.https://x-access-token:${GAMES_READ_TOKEN}@github.com/masato-masa/.insteadOf"
  export GIT_CONFIG_VALUE_0="https://github.com/masato-masa/"
fi

games() { grep -vE '^\s*(#|$)' "$LIST"; }

# リポジトリ・ブランチの今の先頭のコミット（読めなければ空）
remote_sha() {
  local repo="$1" branch="$2" ref="HEAD"
  [ "$branch" != "-" ] && ref="refs/heads/$branch"
  # all-game の中で動かすと、checkout が残した all-game 用の認証が先に効いてしまうので、外のフォルダで聞く
  ( cd / && git ls-remote "https://github.com/masato-masa/$repo.git" "$ref" 2>/dev/null || true ) | awk 'NR==1{print $1}'
}

check() {
  local force_all="${FORCE:-}"
  games | while read -r dir repo how branch _; do
    local now; now="$(remote_sha "$repo" "$branch")"
    if [ -z "$now" ]; then
      if [ -n "${GAMES_READ_TOKEN:-}" ]; then
        echo "::warning::$dir: $repo が読めない（鍵の期限切れか、鍵の対象に入っていない）" >&2
      else
        echo "飛ばす  $dir（$repo は非公開。鍵 GAMES_READ_TOKEN が未登録）" >&2
      fi
      continue
    fi
    local was=""; [ -f "$ROOT/$dir/.shelf-source" ] && was="$(awk '{print $2}' "$ROOT/$dir/.shelf-source")"
    if [ -z "$force_all" ] && [ -n "$was" ] && [[ "$now" == "$was"* ]]; then
      echo "同じ    $dir（$repo ${now:0:7}）" >&2; continue
    fi
    if [ -z "$force_all" ] && [ -f "$FAILED" ] && grep -qE "^$dir ${now:0:7}( |$)" "$FAILED"; then
      echo "前に失敗 $dir（$repo ${now:0:7}。新しいコミットが来たらまた試す）" >&2; continue
    fi
    echo "新しい  $dir（${was:-なし} → ${now:0:7}）" >&2
    echo "$dir"
  done
}

run() {
  [ $# -gt 0 ] || { echo "作り直すものなし"; return 0; }
  local out; out="$(mktemp)"
  set +e
  ( cd /tmp && bash "$ROOT/scripts/sync-games.sh" "$@" ) | tee "$out"
  set -e
  # 失敗の記録: 作れたものは消し、失敗したものは今のコミットで書き直す
  touch "$FAILED"
  for dir in "$@"; do
    sed -i "/^$dir /d" "$FAILED"
    if grep -q "^NG  $dir（" "$out"; then
      local repo branch
      read -r repo branch < <(games | awk -v d="$dir" '$1==d{print $2, $4}')
      local now; now="$(remote_sha "$repo" "$branch")"
      echo "$dir ${now:0:7} $(date +%F)" >> "$FAILED"
      echo "::warning::$dir の作り直しに失敗（棚の版は前のまま）"
    fi
  done
  [ -s "$FAILED" ] || rm -f "$FAILED"
}

case "${1:-}" in
  check) check ;;
  run) shift; run "$@" ;;
  *) sed -n '2,9p' "$0"; exit 2 ;;
esac
