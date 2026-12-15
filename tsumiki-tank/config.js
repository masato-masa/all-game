// PROTOTYPE - NOT FOR PRODUCTION
// Question: 縦持ちのiPhoneで、片手の移動とタップ射撃だけで、草原の ねこタンクの すず合戦が気持ちよく遊べるか
// Date: 2026-12-15 (ねこタンクへ作り直し。前の版は branch backup/tsumiki-before-cat-2026-12-15)
// Every tuning value lives here, each with value, min, max and step. The game reads them live
// through tune.<name> (index.html). Distances are in cells (one grid square), times in seconds.
window.CONFIG = {
  seed: 1, // every gameplay random call reads rng(), seeded from this (or ?seed= in the address)
  volume: { value: 0.5, min: 0, max: 1, step: 0.05 },

  // ---- the player's cat tank ----
  player_speed: { value: 1.9, min: 0.8, max: 4, step: 0.1 },        // cells per second
  player_turn: { value: 7.0, min: 2, max: 16, step: 0.5 },          // body turn, radians per second
  player_shots: { value: 4, min: 1, max: 8, step: 1 },              // own bells in the air at once
  player_fire_cd: { value: 0.2, min: 0.05, max: 1, step: 0.01 },    // seconds between two bells
  lives: { value: 3, min: 1, max: 9, step: 1 },                     // one more for each area cleared


  // ---- bells: one look, one behaviour, for you and the cats alike (2026-12-15 user's ask) ----
  bell_speed: { value: 3.6, min: 1.5, max: 8, step: 0.1 },       // silver and gold, cells per second
  bell_fast_speed: { value: 5.4, min: 2, max: 10, step: 0.1 },   // the burning ones

  // ---- bodies ----
  tank_radius: { value: 0.36, min: 0.25, max: 0.48, step: 0.01 },  // cells
  bullet_radius: { value: 0.14, min: 0.05, max: 0.25, step: 0.01 },  // cells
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
  b: { name: 'しまねこ', mode: 'patrol', coat: 'tabby', color: '#8e9097', speed: 1.3, turret: 3.0, bell: 'silver', shots: 1, cd: 1.3, aim: 'ahead', hp: 1, note: 'いったり きたりして うつ' },
  c: { name: 'みけねこ', mode: 'keep', coat: 'calico', color: '#fbf4e6', speed: 0.9, want: 5, turret: 1.8, bell: 'gold', shots: 3, cd: 2.8, fan: 3, aim: 'seek', hp: 1, note: '3つ おうぎに うつ' },
  d: { name: 'ふわねこ', mode: 'keep', coat: 'fluffy', color: '#f2e2c4', speed: 0.7, want: 3.5, turret: 1.6, bell: 'gold', shots: 1, cd: 2.2, aim: 'seek', hp: 2, rad: 0.42, note: 'けが ふわふわ。2回 あてる' },
  e: { name: 'はちわれ', mode: 'dash', coat: 'tuxedo', color: '#2f2b2a', speed: 0, turret: 3.2, bell: 'fire_silver', shots: 2, cd: 0.35, aim: 'direct', want: 2.6, hopWait: 1.6, hopDist: 3, dashSpeed: 4.4, burst: 2, hp: 1, note: 'さっと かけよって うつ' },
  f: { name: 'シャムねこ', mode: 'still', coat: 'siamese', color: '#efe3cc', speed: 0, turret: 2.0, bell: 'fire_gold', shots: 1, cd: 2.0, aim: 'bank', hp: 1, note: '岩で はね返して ねらう' },
  g: { name: 'こねこ', mode: 'keep', coat: 'kitten', color: '#e2b98a', speed: 2.4, want: 3, turret: 2.2, bell: 'silver', shots: 1, cd: 3.2, aim: 'seek', dodge: 0.5, hp: 1, rad: 0.27, note: 'ちいさくて すばしっこい' },
};

// Areas: three meadows, six stages each. Clearing an area (stages 6 and 12) gives a life.
window.AREAS = [
  { name: 'はらっぱ', from: 0 },
  { name: 'おがわ', from: 6 },
  { name: 'いわやま', from: 12 },
];

// Stages: 11 columns x 15 rows, top row first.
// # 岩 (stops tanks and bells, bells bounce)  w 草むら (stops both; bells cut it down)
// ~ 小川 (bells fly over, tanks can't cross)  P you  a-g cats (KINDS)  . grass
window.STAGES = [
  // はらっぱ
  ['...........', '.....a.....', '....www....', '...........', '...........', '.#.......#.', '...........', '...........', '...........', '.#.......#.', '...........', '...........', '...........', '.....P.....', '...........'],
  ['b..........', '...........', '###.....###', '...........', '....www....', '...........', '.ww.....ww.', '...........', '..........b', '...........', '...........', '....#.#....', '...........', '.....P.....', '...........'],
  ['.a.......a.', 'www.....www', '...........', '...........', '...#####...', '...........', '.....b.....', '...........', '...........', '.#.......#.', '.#.......#.', '...........', '...........', '.....P.....', '...........'],
  ['.....c.....', '...........', '.ww.....ww.', '.ww.....ww.', '...........', '....www....', '...........', '...........', '..#.....#..', '..#.....#..', '...........', '...........', '...........', '.....P.....', '...........'],
  ['d.........d', '...........', '..#######..', '...........', '.....b.....', '...........', 'ww.......ww', 'ww.......ww', '...........', '....###....', '...........', '...........', '...........', '.....P.....', '...........'],
  ['...........', '.....c.....', '...........', 'a.........a', '...........', '.#..www..#.', '.#.......#.', '...........', '...........', '.ww.....ww.', '...........', '...........', '...........', '.....P.....', '...........'],
  // おがわ
  ['.g.......g.', '...........', '...........', '~~~~...~~~~', '...........', '....www....', '...........', '...........', '~~~.....~~~', '...........', '.#.......#.', '...........', '...........', '.....P.....', '...........'],
  ['.....e.....', '...........', '.#.......#.', '.#..~~~..#.', '....~~~....', '...........', 'w.........w', '...........', '....~~~....', '.#..~~~..#.', '.#.......#.', '...........', '...........', '.....P.....', '...........'],
  ['b..........', '.....c.....', '...........', '~~.......~~', '....###....', '...........', '..ww...ww..', '...........', '...........', '~~~~...~~~~', '...........', '...........', '...........', '.....P.....', '...........'],
  ['g...d...g..', '...........', 'www.....www', '...........', '..~~~~~~~..', '...........', '....#.#....', '...........', '..~~~~~~~..', '...........', 'g.........g', '...........', '.#.......#.', '.....P.....', '...........'],
  ['.e.......e.', '...........', '....www....', '#.........#', '...........', '.~~~...~~~.', '...........', '...........', '.~~~...~~~.', '...........', '#.........#', '...........', '...........', '.....P.....', '...........'],
  ['g.........g', '.....d.....', '...........', '...........', '~~~.....~~~', '...........', '..#.....#..', '...........', '....www....', '...........', '~~~.....~~~', '...........', '...........', '.....P.....', '...........'],
  // いわやま
  ['.....f.....', '...#...#...', '...#####...', '...........', '#.........#', '#...www...#', '#.........#', '...........', '..~~...~~..', '...........', '...........', '.##.....##.', '...........', '.....P.....', '...........'],
  ['c.........c', '...........', '.###...###.', '...........', '....ewe....', '...........', '~.........~', '...........', '..#.....#..', '..#..w..#..', '...........', '...........', '...........', '.....P.....', '...........'],
  ['f.........f', '...........', '###.....###', '...........', '.....d.....', '...wwwww...', '...........', '~~~.....~~~', '...........', '.....#.....', '.....#.....', '...........', '...........', '.....P.....', '...........'],
  ['.g.....g...', '...........', '####...####', '...........', '.e.......e.', '...........', '..~~~~~~~..', '...........', 'ww.......ww', '...........', '....#.#....', '...........', '...........', '.....P.....', '...........'],
  ['f.........f', '...........', '..#.....#..', '..#.www.#..', '..#.....#..', 'b..........', '...........', '~~~.....~~~', '...........', '....c......', '...........', '.##.....##.', '...........', '.....P.....', '...........'],
  ['f.........f', '.....c.....', '...........', '.#.......#.', '.#.......#.', '...........', '..ww...ww..', '...........', 'e.........e', '...........', '~~~.....~~~', '...........', '...........', '.....P.....', '...........'],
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
    { id: 'fast',  name: 'はやあし',       price: 6,  look: 'fast',  speed: 2.7, turn: 11, note: 'はやく はしって すぐ まがる' },
    { id: 'armor', name: 'けいとの よろい', price: 12, look: 'armor', speed: 1.6, turn: 6, armor: 1, note: '1ステージに 1回 すずに たえる' },
  ],
};
// にぼし: what a beaten cat drops (picked up by driving over it) and what a clear pays
window.FISH = { drop: 1, clear: 2, pickup_radius: 0.55, life: 9 };
