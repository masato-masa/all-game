// PROTOTYPE - NOT FOR PRODUCTION
// Question: 縦持ちのiPhoneで、片手の移動とタップ射撃だけで、草原の ねこタンクの すず合戦が気持ちよく遊べるか
// Date: 2026-12-15 (ねこタンクへ作り直し。前の版は branch backup/tsumiki-before-cat-2026-12-15)
// Every tuning value lives here, each with value, min, max and step. The game reads them live
// through tune.<name> (index.html). Distances are in cells (one grid square), times in seconds.
window.CONFIG = {
  seed: 1, // every gameplay random call reads rng(), seeded from this (or ?seed= in the address)
  volume: { value: 0.5, min: 0, max: 1, step: 0.05 },

  // ---- the player's cat tank ----
  player_speed: { value: 1.3, min: 0.8, max: 4, step: 0.1 },        // cells per second
  player_turn: { value: 7.0, min: 2, max: 16, step: 0.5 },          // body turn, radians per second
  player_shots: { value: 4, min: 1, max: 8, step: 1 },              // own bells in the air at once
  player_fire_cd: { value: 0.2, min: 0.05, max: 1, step: 0.01 },    // seconds between two bells
  lives: { value: 3, min: 1, max: 9, step: 1 },                     // one more for each area cleared


  // ---- bells: one look, one behaviour, for you and the cats alike (2026-12-15 user's ask) ----
  bell_speed: { value: 3.7, min: 1.5, max: 8, step: 0.1 },       // silver and gold, cells per second (×1.12 on 2026-12-16: 「気持ち速く」)
  bell_fast_speed: { value: 5.5, min: 2, max: 10, step: 0.1 },   // the burning ones

  // ---- bodies ----
  tank_radius: { value: 0.36, min: 0.25, max: 0.48, step: 0.01 },  // cells
  bullet_radius: { value: 0.14, min: 0.05, max: 0.25, step: 0.01 },  // cells
  bell_clash: { value: 0.6, min: 0.2, max: 1.4, step: 0.05 },     // bell vs bell hit size, × the two radii (was 1 + 0.05 cell; halved 2026-12-16: 「球を球で消すのが簡単すぎる」)
  self_hit_delay: { value: 0.12, min: 0, max: 0.5, step: 0.01 },   // a fresh bell can't hit its own tank before this
  grass_hp: { value: 3, min: 1, max: 6, step: 1 },                 // bells a tuft of grass takes before it is cut

  // ---- feel ----
  rattle: { value: 1.0, min: 0, max: 3, step: 0.1 },        // how much a moving tank shakes
  stick_radius: { value: 62, min: 30, max: 120, step: 2 },  // screen px for a full push
  stick_dead: { value: 8, min: 0, max: 30, step: 1 },       // screen px that do nothing
  ai_scale: { value: 1.0, min: 0.3, max: 2, step: 0.05 },   // all enemy fire rates: lower is kinder
  clear_wait: { value: 1.4, min: 0.3, max: 4, step: 0.1 },  // seconds between the last one and クリア
};

// Cat kinds. Each has its own way of acting (mode), not just other numbers:
//  sleep  - sits still and dozes; wakes when you come near or a bell lands close, falls asleep again later
//  patrol - walks back and forth along one line and only fires straight ahead of itself
//  keep   - walks to keep a distance from you (want, cells)
//  dash   - waits, then dashes along the ground toward you and fires right after stopping
//  still  - never moves
// bell = which of the four bells it fires (BELLS)
// aim: direct (straight at you), seek (swings toward you), bank (finds a rock bounce to you), ahead (body's facing)
// fan = bells per shot spread in a fan, hp = hits it takes
// coat = how it is painted. speed in cells per second, cd seconds between shots.
// The four bells. silver: normal speed, no bounce. gold: normal speed, bounces once.
// burning silver: fast, no bounce. burning gold: fast, bounces once. (user, 2026-12-15:
// 「同じ見た目の弾は同じ効果にしたい」) Speeds come from bell_speed / bell_fast_speed.
window.BELLS = {
  silver:      { name: 'ぎんの すず',      fast: false, bounces: 0, note: 'ふつう・はね返らない' },
  gold:        { name: 'きんの すず',      fast: false, bounces: 1, note: 'ふつう・1回 はね返る' },
  fire_silver: { name: 'もえる ぎんの すず', fast: true,  bounces: 0, note: 'はやい・はね返らない' },
  fire_gold:   { name: 'もえる きんの すず', fast: true,  bounces: 1, note: 'はやい・1回 はね返る' },
};

window.KINDS = {
  a: { name: 'ねぼすけ', mode: 'sleep', coat: 'sleepy', color: '#cfc8bf', speed: 0, turret: 1.6, bell: 'gold', shots: 1, cd: 2.3, aim: 'direct', wakeR: 4.5, dozeAfter: 6, hp: 1, note: 'ねている。ちかいと おきる' },
  b: { name: 'しまねこ', mode: 'patrol', coat: 'tabby', color: '#8e9097', speed: 0.9, turret: 3.0, bell: 'silver', shots: 1, cd: 1.3, aim: 'ahead', hp: 1, note: 'いったり きたりして うつ' },
  c: { name: 'みけねこ', mode: 'keep', coat: 'calico', color: '#fbf4e6', speed: 0.6, want: 5, turret: 1.8, bell: 'gold', shots: 3, cd: 2.8, fan: 3, aim: 'seek', hp: 1, note: '3つ おうぎに うつ' },
  d: { name: 'ふわねこ', mode: 'keep', coat: 'fluffy', color: '#f2e2c4', speed: 0.5, want: 3.5, turret: 1.6, bell: 'gold', shots: 1, cd: 2.2, aim: 'seek', hp: 2, rad: 0.42, note: 'けが ふわふわ。2回 あてる' },
  e: { name: 'はちわれ', mode: 'dash', coat: 'tuxedo', color: '#2f2b2a', speed: 0, turret: 3.2, bell: 'fire_silver', shots: 2, cd: 0.35, aim: 'direct', want: 2.6, hopWait: 1.6, hopDist: 3, dashSpeed: 3.1, burst: 2, hp: 1, note: 'さっと かけよって うつ' },
  f: { name: 'シャムねこ', mode: 'still', coat: 'siamese', color: '#efe3cc', speed: 0, turret: 2.0, bell: 'fire_gold', shots: 1, cd: 2.0, aim: 'bank', hp: 1, note: '岩で はね返して ねらう' },
  g: { name: 'こねこ', mode: 'keep', coat: 'kitten', color: '#e2b98a', speed: 1.7, want: 3, turret: 2.2, bell: 'silver', shots: 1, cd: 3.2, aim: 'seek', dodge: 0.5, hp: 1, rad: 0.27, note: 'ちいさくて すばしっこい' },
};

// Areas: three of six stages, then four of eight (stages 19-50 added 2026-12-16, see
// design/levels/stages-19-50.md). Clearing an area gives a life (after stages 6, 12, 18, 26, 34, 42).
window.AREAS = [
  { name: 'はらっぱ', from: 0 },
  { name: 'おがわ', from: 6 },
  { name: 'いわやま', from: 12 },
  { name: 'はなばたけ', from: 18 },
  { name: 'みずべ', from: 26 },
  { name: 'いわの めいろ', from: 34 },
  { name: 'ねこの おか', from: 42 },
];

// Stages: 9 columns x 12 rows, top row first. 50 stages.
// # 岩 (stops tanks and bells, bells bounce)  w 草むら (stops both; bells cut it down)
// ~ 小川 (bells fly over, tanks can't cross)  P you  a-g cats (KINDS)  . grass
window.STAGES = [
  // はらっぱ
  ['.........', '....a....', '....w....', '.........', '.........', '.#.....#.', '.........', '.........', '.#.....#.', '.........', '....P....', '.........'],
  ['b........', '.........', '###...###', '.........', '....w....', '.........', '.ww...ww.', '........b', '.........', '....#....', '....P....', '.........'],
  ['.a.....a.', 'www...www', '.........', '.........', '...###...', '.........', '....b....', '.........', '.#.....#.', '.#.....#.', '....P....', '.........'],
  ['....c....', '.........', '.ww...ww.', '.ww...ww.', '.........', '....w....', '.........', '..#...#..', '..#...#..', '.........', '....P....', '.........'],
  ['d.......d', '.........', '..#####..', '.........', '....b....', '.........', 'ww.....ww', 'ww.....ww', '....#....', '.........', '....P....', '.........'],
  ['.........', '....c....', '.........', 'a.......a', '.........', '.#..w..#.', '.#.....#.', '.........', '.ww...ww.', '.........', '....P....', '.........'],
  // おがわ
  ['.g.....g.', '.........', '.........', '~~~~.~~~~', '.........', '....w....', '.........', '~~~...~~~', '.........', '.#.....#.', '....P....', '.........'],
  ['....e....', '.........', '.#.....#.', '.#..~..#.', '....~....', '.........', 'w.......w', '....~....', '.#..~..#.', '.#.....#.', '....P....', '.........'],
  ['b........', '....c....', '.........', '~~.....~~', '....#....', '.........', '..ww.ww..', '.........', '~~~~.~~~~', '.........', '....P....', '.........'],
  ['g..d..g..', '.........', 'www...www', '..~~~~~..', '.........', '....#....', '..~~~~~..', '.........', 'g.......g', '.#.....#.', '....P....', '.........'],
  ['.e.....e.', '.........', '....w....', '#.......#', '.........', '.~~~.~~~.', '.........', '.~~~.~~~.', '.........', '#.......#', '....P....', '.........'],
  ['g.......g', '....d....', '.........', '.........', '~~~...~~~', '.........', '..#...#..', '....w....', '.........', '~~~...~~~', '....P....', '.........'],
  // いわやま
  ['....f....', '...#.#...', '...###...', '.........', '#.......#', '#...w...#', '#.......#', '..~~.~~..', '.........', '.##...##.', '....P....', '.........'],
  ['c.......c', '.........', '.###.###.', '.........', '...ewe...', '.........', '~.......~', '..#...#..', '..#.w.#..', '.........', '....P....', '.........'],
  ['f.......f', '.........', '###...###', '.........', '....d....', '...www...', '~~~...~~~', '.........', '....#....', '....#....', '....P....', '.........'],
  ['.g...g...', '.........', '####.####', '.........', '.e.....e.', '.........', '..~~~~~..', 'ww.....ww', '.........', '....#....', '....P....', '.........'],
  ['f.......f', '.........', '..#...#..', '..#.w.#..', '..#...#..', 'b........', '~~~...~~~', '...c.....', '.........', '.##...##.', '....P....', '.........'],
  ['f.......f', '....c....', '.........', '.#.....#.', '.#.....#.', '.........', '..ww.ww..', 'e.......e', '.........', '~~~...~~~', '....P....', '.........'],
  // はなばたけ
  // 19: a gentle restart - two sleepers up top, one tabby walking the middle, flower rows to hide behind
  ['.a.....a.', '.........', '.ww.w.ww.', '.........', '....b....', '.........', 'w..w.w..w', '.........', '..w...w..', '.........', '....P....', '.........'],
  // 20: calico behind a flower bed, two kittens darting on the open row below it
  ['....c....', '.w.....w.', '.w.www.w.', '.........', 'g.......g', '.........', '..ww.ww..', '.........', '.w..#..w.', '.........', '....P....', '.........'],
  // 21: fluffy cat in a garden of beds, two sleepers on the flanks; clumps lead you up both sides
  ['....d....', '.ww...ww.', '.ww.w.ww.', '.........', 'a.......a', 'w.......w', '...w.w...', '.w.....w.', '.w..w..w.', '.........', '....P....', '.........'],
  // 22: lopsided - a big flower bed on the left hides a sleeper and a tabby, calico and kitten on the right
  ['a......c.', '.ww......', '.ww..ww..', '.....ww..', 'b........', '..www....', '.......g.', '.w....w..', '.w..#....', '......w..', '....P....', '.........'],
  // 23: first tuxedo - it dashes down the middle lane between hedges; two calicos and a sleeper behind
  ['.c..a..c.', '.........', 'ww.www.ww', '.........', '....e....', '.w.....w.', '.w.w.w.w.', '.........', '..w...w..', '..w...w..', '....P....', '.........'],
  // 24: two fluffies in the corners, two kittens behind gapped flower hedges
  ['d.......d', '.........', 'ww.www.ww', '.........', '..g...g..', '.........', 'w.ww.ww.w', '.........', '.#..w..#.', '.........', '....P....', '.........'],
  // 25: siamese with rocks beside and below it to bank off; calicos on the flanks, a tabby in the beds
  ['#...f...#', '.........', '.ww.#.ww.', 'c.......c', '.........', '..w.b.w..', '.w.....w.', '...w.w...', '.........', '.w.....w.', '....P....', '.........'],
  // 26: area finale - tuxedo in the open middle, calico, fluffy and kitten behind thick beds
  ['.c..d..g.', '.ww...ww.', '.ww.w.ww.', '.........', 'w...e...w', 'ww.....ww', '..w.w.w..', '.........', '.w..#..w.', '.........', '....P....', '.........'],
  // みずべ
  // 27 (4 cats: g g a a) two fords: one long stream with two narrow gaps, sleepers guard the near bank
  ['.g.....g.', '.........', '.#.....#.', '.........', '~~~.~.~~~', '.........', 'a.......a', '.........', '.~~...~~.', '..#...#..', '....P....', '.........'],
  // 28 (4 cats: g g c d) moat island: ふわねこ sits on an island ringed by water, open at top and bottom
  ['..g.c.g..', '.........', '.~~~.~~~.', '.~.....~.', '.~..d..~.', '.~.....~.', '.~~...~~.', '.........', '..w...w..', '.#.....#.', '....P....', '.........'],
  // 29 (4 cats: c g g e) zigzag river: lopsided, the fords switch sides so you weave left then right
  ['.c.....g.', '.........', '~~~~~~.~~', '.........', '..g....e.', '.........', '~~.~~~~~~', '.........', '...#.....', '......w..', '....P....', '.........'],
  // 30 (4 cats: f f g g) corner banks: シャムねこ in the corners bank off rocks across the river
  ['f.......f', '.#.....#.', '.........', '~~.~~~.~~', '.........', '..g...g..', '.........', '.~~...~~.', '.........', '.#..w..#.', '....P....', '.........'],
  // 31 (5 cats: g g e e d) split meadow: a stream runs down the middle, one crossing row; dashers on both sides
  ['.g..~..g.', '....~....', '.#..~..#.', '....~....', 'e...~...e', '....d....', '....~....', '.w..~..w.', '....~....', '..#...#..', '....P....', '.........'],
  // 32 (5 cats: c c g g f) rock nest: シャムねこ between two rocks behind the first ford, みけねこ fans from the far bank
  ['..c...c..', '.........', '~~~...~~~', '...#f#...', 'g.......g', '.........', '~~.~~~.~~', '.........', '..#.w.#..', '.........', '....P....', '.........'],
  // 33 (5 cats: e e d d g) stepping stones: two streams with offset gaps, dashers wait across the far one
  ['.e.....e.', '.........', '.~~~.~~~.', '...#.#...', '.d.....d.', '....g....', '~~~.~.~~~', '.........', '.w.....w.', '...#.#...', '....P....', '.........'],
  // 34 (5 cats: f f c e e) area finale: corner シャムねこ behind rock walls, a pond to work around, dashers on the far bank
  ['f...c...f', '#.......#', '..~~.~~..', '.e.....e.', '..~...~..', '..~.w.~..', '~~~...~~~', '.........', '.#..~..#.', '.........', '....P....', '.........'],
  // いわの めいろ
  // 35 (4: a a c f): first bounce lane. f sits mid-field between two rock walls and banks off them; sleepy a in the corners.
  ['a.......a', '##.....##', '....c....', '.#.....#.', '.#..f..#.', '.#.....#.', '.........', '...#.#...', '.w.....w.', '.........', '....P....', '.........'],
  // 36 (4: c c f b): three lanes split by rock walls; b patrols the middle lane, f banks from its top, c covers the side lanes.
  ['c.......c', '.........', '..#.f.#..', '..#...#..', '..#.b.#..', '..#...#..', '.........', '.w.....w.', '...#.#...', '.........', '....P....', '.........'],
  // 37 (4: f d c f, lopsided): zigzag of rock shelves; each f sits on a shelf and banks down the zigzag.
  ['f.....d..', '####.....', '........f', '.....####', '....c....', '###......', '.........', '.........', '..w...#..', '.#.......', '....P....', '.........'],
  // 38 (4: f g g c): f behind a rock cap banks round it; quick kittens hide in side pockets under rock shelves.
  ['....f....', '...###...', 'g.......g', '###...###', '....c....', '.#.....#.', '.#.....#.', '.........', '..w...w..', '.........', '....P....', '.........'],
  // 39 (5: f b f e c): bounce lanes; two f bank off the shelves at the top while e dashes down the middle and c fans from a rock gate.
  ['f...b...f', '.........', '.##...##.', '....e....', '#.......#', '..#.c.#..', '..#...#..', '.........', 'w...#...w', '.#.....#.', '....P....', '.........'],
  // 40 (5: c c f d g): rock rooms. f in a 1-wide nook at the top banks off both walls; d guards the hall, g darts between the posts.
  ['c..#.#..c', '...#f#...', '...#.#...', '##.....##', '....d....', '.#.#.#.#.', '......g..', '.........', '..w...w..', '.#..#..#.', '....P....', '.........'],
  // 41 (5: b f e f c): narrow rock lanes. Two f bank along a walled corridor, e jumps out of it, b walks the back row.
  ['b........', '#.##.##.#', '.f..e..f.', '#.##.##.#', '.........', '....c....', '.#.....#.', '.#..w..#.', '.........', '..#...#..', '....P....', '.........'],
  // 42 (5: f f d c e, lopsided): heart of the maze. Two f bank off a rock roof, d in the hall, e dashes out of a rock pen, c waits in a side pocket.
  ['..f...f..', '.###.###.', '....d....', '#.#...#.#', 'c.#...#..', '..#.e.#..', '.........', '.w.#.#.w.', '.........', '.#.....#.', '....P....', '.........'],
  // ねこの おか
  // 43: おかの いりぐち. A sleepy cat in the middle is the first target; tabbies patrol up top behind a stream, kittens on the flanks.
  ['b.......b', '.........', '~~.w.w.~~', '.........', '.#..a..#.', '.........', 'g.......g', '..w...w..', '.........', '.#.....#.', '....P....', '.........'],
  // 44: いしがきの はたけ. Two calicos behind a rock wall, sleepy pair and a fluffy cat across a short stream; clump in front of you.
  ['.c.....c.', '.........', '###.w.###', '.........', '.a..d..a.', '...~~~...', '.........', '.w.....w.', '....w....', '..#...#..', '....P....', '.........'],
  // 45: こがわの ふたまた. A tuxedo at the head of a stream channel (plugged by a clump), tabbies walk the row below, kittens at the sides.
  ['....e....', '.w.....w.', '.w.~.~.w.', '...~w~...', 'g..~.~..g', '...~.~...', '.b.....b.', '....#....', '.ww...ww.', '.........', '....P....', '.........'],
  // 46: シャムの いわば. Two siamese in the top corners bank off the rocks; a sleepy cat sits between streams; a clump nest round you.
  ['f.......f', '.#.....#.', '....g....', '..#.c.#..', '.........', 'w..~a~..w', '.........', '.#.....#.', '....w....', '...w.w...', '....P....', '.........'],
  // 47: はちわれの かけっこ. Two tuxedos dash from the sides; calicos fire over a stream; sleepy cats are the easy openers.
  ['.c.....c.', '.........', '~~~.#.~~~', '.........', 'e..www..e', '..a...a..', '.........', '.#.....#.', '.........', '..w...w..', '....P....', '.........'],
  // 48: だんだんばたけ. Terraces of clumps and stream; one siamese on top, tabbies and a kitten on the middle step, sleepy cats lower.
  ['....f....', '.#.....#.', 'www.#.www', '.b..g..b.', '~~~...~~~', '.a.....a.', '.........', '..#.w.#..', '.........', '.w.....w.', '....P....', '.........'],
  // 49: まよいの おか (lopsided). A winding hill: tuxedos and a siamese hide in the rock folds, a fluffy cat and a kitten guard the way up.
  ['e...#...f', '..w.#....', '..w...#.e', '~~~.c.#..', '.......d.', '.##..~~~.', 'g....~...', '.........', '...#..w..', '.w.......', '....P....', '.........'],
  // 50: おかの てっぺん (finale, 7 cats). A fluffy cat in a rock alcove at the summit, siamese at both corners, two tuxedos, a calico, and a sleepy cat to start on.
  ['f..#.#..f', '...#d#...', '.........', '.~~.c.~~.', 'e.......e', '..w.a.w..', '.........', '.#..w..#.', '.........', '..w...w..', '....P....', '.........'],
];

// Garage parts: the player's own cat tank. にぼし dropped by beaten cats and paid on a clear buy them.
// A field left out takes the CONFIG value, so the first part of each slot is the plain one.
// look: how the part changes the drawn tank.
window.PARTS = {
  gun: [
    { id: 'std',   name: 'きんの すず',      price: 0,  look: 'std',  bell: 'gold',        note: 'ふつうの はやさ・1回 はね返る' },
    { id: 'rapid', name: 'れんしゃ すず',    price: 6,  look: 'twin', bell: 'gold',        shots: 7, fire_cd: 0.09, note: 'きんの すずを 7つまで すばやく' },
    { id: 'fast',  name: 'もえる ぎんの すず', price: 10, look: 'big',  bell: 'fire_silver', note: 'とても はやい・はね返らない' },
    { id: 'fire',  name: 'もえる きんの すず', price: 14, look: 'long', bell: 'fire_gold',   note: 'とても はやい・1回 はね返る' },
  ],
  body: [
    { id: 'std',   name: 'ふつうの あし',   price: 0,  look: 'std',   note: 'ふつうの はやさ' },
    { id: 'fast',  name: 'はやあし',       price: 6,  look: 'fast',  speed: 1.9, turn: 11, note: 'はやく はしって すぐ まがる' },
    { id: 'armor', name: 'けいとの よろい', price: 12, look: 'armor', speed: 1.1, turn: 6, armor: 1, note: '1ステージに 1回 すずに たえる' },
  ],
};
// にぼし: what a beaten cat drops (picked up by driving over it) and what a clear pays
window.FISH = { drop: 1, clear: 2, pickup_radius: 0.55, life: 9 };
