# ゲーム棚

つくったパズルゲームの一覧ページ。表紙を押すと、GitHub Pages で公開中の各ゲームがそのまま開く。

公開先: https://masato-masa.github.io/all-game/

| ゲーム | 遊ぶ | リポジトリ |
| --- | --- | --- |
| 動物パズル | https://masato-masa.github.io/animal-puzzle/ | [animal-puzzle](https://github.com/masato-masa/animal-puzzle) |
| ヘビパズル | https://masato-masa.github.io/snake-puzzle/ | [snake-puzzle](https://github.com/masato-masa/snake-puzzle) |
| 数式パズル | https://masato-masa.github.io/math-puzzle/ | [math-puzzle](https://github.com/masato-masa/math-puzzle) |
| ねこめいろ | https://masato-masa.github.io/cat-maze/ | [cat-maze](https://github.com/masato-masa/cat-maze) |
| にゃんどく | https://masato-masa.github.io/nyandoku/ | [nyandoku](https://github.com/masato-masa/nyandoku) |
| 名もなき神 | https://masato-masa.github.io/all-game/kamimura/ | [kamimura](https://github.com/masato-masa/all-game/tree/main/kamimura)（このリポジトリ内） |
| キングパズル | https://masato-masa.github.io/king-puzzle/ | [king-puzzle](https://github.com/masato-masa/king-puzzle) |
| シティビルダーズ | https://masato-masa.github.io/city-builders/ | [city-builders](https://github.com/masato-masa/city-builders) |
| むじんとうスローライフ | https://masato-masa.github.io/survival-island/ | [survival-island](https://github.com/masato-masa/survival-island) |
| リアルカードバトル | https://masato-masa.github.io/riale-cardbatlle/ | [riale-cardbatlle](https://github.com/masato-masa/riale-cardbatlle) |
| ガゾデュエル | https://masato-masa.github.io/gazo-duel/ | [gazo-duel](https://github.com/masato-masa/gazo-duel) |
| かげループ | https://masato-masa.github.io/kage-loop/ | [kage-loop](https://github.com/masato-masa/kage-loop) |
| しずくバースト | https://masato-masa.github.io/drop-burst/ | [drop-burst](https://github.com/masato-masa/drop-burst) |
| かがみのひかり | https://masato-masa.github.io/mirror-glow/ | [mirror-glow](https://github.com/masato-masa/mirror-glow) |
| とりっこ | https://masato-masa.github.io/torikko/ | [torikko](https://github.com/masato-masa/torikko) |
| ひっくりパンケーキ | https://masato-masa.github.io/pancake-flip/ | [pancake-flip](https://github.com/masato-masa/pancake-flip) |
| ペンギンすべり | https://masato-masa.github.io/penguin-slide/ | [penguin-slide](https://github.com/masato-masa/penguin-slide) |
| テントむら | https://masato-masa.github.io/tent-village/ | [tent-village](https://github.com/masato-masa/tent-village) |
| はしわたし | https://masato-masa.github.io/hashiwatashi/ | [hashiwatashi](https://github.com/masato-masa/hashiwatashi) |
| えがきロジック | https://masato-masa.github.io/egaki-logic/ | [egaki-logic](https://github.com/masato-masa/egaki-logic) |
| ジュースならべ | https://masato-masa.github.io/juice-sort/ | [juice-sort](https://github.com/masato-masa/juice-sort) |
| ねこのひっこし | https://masato-masa.github.io/neko-hikkoshi/ | [neko-hikkoshi](https://github.com/masato-masa/neko-hikkoshi) |
| なぞりんぼ | https://masato-masa.github.io/nazorinbo/ | [nazorinbo](https://github.com/masato-masa/nazorinbo) |
| あわせどうぶつ | https://masato-masa.github.io/awase-doubutsu/ | [awase-doubutsu](https://github.com/masato-masa/awase-doubutsu) |
| どうぶつナンプレ | https://masato-masa.github.io/doubutsu-nanpure/ | [doubutsu-nanpure](https://github.com/masato-masa/doubutsu-nanpure) |
| ピースぴったり | https://masato-masa.github.io/piece-pittari/ | [piece-pittari](https://github.com/masato-masa/piece-pittari) |
| ねこタワー | https://masato-masa.github.io/neko-tower/ | [neko-tower](https://github.com/masato-masa/neko-tower) |
| アルバム（ゲームではない） | https://masato-masa.github.io/7242/ | [7242](https://github.com/masato-masa/7242) |

一覧は `index.html` 1枚だけの静的ページ。`kamimura/` には「名もなき神」本体を同梱している
（単独のリポジトリを持たないため、ここから配信している）。表紙の画像は各サイトを実際に開いて切り出したもので、
data URI として HTML に埋め込んである（外部リクエストはフォントのみ）。
ゲームを増やしたら `.shelf` の中にエントリを1つ足す。
