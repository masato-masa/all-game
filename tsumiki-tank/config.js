// PROTOTYPE - NOT FOR PRODUCTION
// Question: 縦持ちのiPhoneで、片手の移動とタップ射撃と「ぴょん」だけで、草原の ねこタンクの すず合戦が気持ちよく遊べるか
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
  player_bullet_speed: { value: 3.4, min: 1.5, max: 8, step: 0.1 }, // cells per second
  player_bounces: { value: 1, min: 0, max: 3, step: 1 },            // rock bounces before a bell stops
  player_fire_cd: { value: 0.2, min: 0.05, max: 1, step: 0.01 },    // seconds between two bells
  lives: { value: 3, min: 1, max: 9, step: 1 },                     // one more after each area's boss

  // ---- ぴょん: the cat's pounce ----
  jump_dist: { value: 1.9, min: 1, max: 3.5, step: 0.1 },     // cells
  jump_time: { value: 0.42, min: 0.2, max: 0.8, step: 0.02 }, // seconds in the air (bells fly under)
  jump_cd: { value: 2.4, min: 0.5, max: 5, step: 0.1 },       // seconds before the next pounce

  // ---- bodies ----
  tank_radius: { value: 0.36, min: 0.25, max: 0.48, step: 0.01 },  // cells
  bullet_radius: { value: 0.1, min: 0.05, max: 0.2, step: 0.01 },  // cells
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
//  hop    - waits, then pounces close to you and fires right after landing
//  still  - never moves
// aim: direct (straight at you), seek (swings toward you), bank (finds a rock bounce to you), ahead (body's facing)
// fan = bells per shot spread in a fan, ring = every ringCd seconds a ring of bells, hp = hits it takes
// coat = how it is painted. speed and bullet in cells per second, cd seconds between shots.
window.KINDS = {
  a: { name: 'ねぼすけ', mode: 'sleep', coat: 'sleepy', color: '#cfc8bf', speed: 0, turret: 1.6, bullet: 2.8, bounces: 1, shots: 1, cd: 2.3, aim: 'direct', wakeR: 4.5, dozeAfter: 6, hp: 1, note: 'ねている。ちかづくと おきる' },
  b: { name: 'しまねこ', mode: 'patrol', coat: 'tabby', color: '#8e9097', speed: 1.3, turret: 3.0, bullet: 3.8, bounces: 0, shots: 1, cd: 1.3, aim: 'ahead', hp: 1, note: 'いったり きたり。まえだけ うつ' },
  c: { name: 'みけねこ', mode: 'keep', coat: 'calico', color: '#fbf4e6', speed: 0.9, want: 5, turret: 1.8, bullet: 3.0, bounces: 1, shots: 3, cd: 2.8, fan: 3, aim: 'seek', hp: 1, note: '3つの すずを おうぎに うつ' },
  d: { name: 'ふわねこ', mode: 'keep', coat: 'fluffy', color: '#f2e2c4', speed: 0.7, want: 3.5, turret: 1.6, bullet: 3.0, bounces: 1, shots: 1, cd: 2.2, aim: 'seek', hp: 2, rad: 0.42, note: 'けが ふわふわ。2回 あてる' },
  e: { name: 'はちわれ', mode: 'hop', coat: 'tuxedo', color: '#2f2b2a', speed: 0, turret: 3.2, bullet: 3.4, bounces: 1, shots: 2, cd: 0.35, aim: 'direct', hopWait: 1.6, hopDist: 2.4, burst: 2, hp: 1, note: 'ぴょんと とんで きて うつ' },
  f: { name: 'シャムねこ', mode: 'still', coat: 'siamese', color: '#efe3cc', speed: 0, turret: 2.0, bullet: 5.2, bounces: 2, shots: 1, cd: 2.0, aim: 'bank', hp: 1, note: '岩で はね返して ねらう' },
  g: { name: 'こねこ', mode: 'keep', coat: 'kitten', color: '#e2b98a', speed: 2.4, want: 3, turret: 2.2, bullet: 2.8, bounces: 0, shots: 1, cd: 3.2, aim: 'seek', dodge: 0.5, hp: 1, rad: 0.27, note: 'ちいさくて すばしっこい' },
  B: { name: 'おやぶん', mode: 'keep', coat: 'boss', color: '#c9692b', speed: 0.55, want: 5, turret: 1.4, bullet: 3.0, bounces: 1, shots: 12, cd: 1.7, aim: 'direct', ring: 8, ringCd: 4.6, hp: 6, rad: 0.62, note: 'ぐるりと すずを ばらまく' },
};

// Areas: three meadows, six stages each. The last stage of each area has おやぶん; beating it gives a life.
window.AREAS = [
  { name: 'はらっぱ', from: 0 },
  { name: 'おがわ', from: 6 },
  { name: 'いわやま', from: 12 },
];

// Stages: 13 columns x 17 rows, top row first.
// # 岩 (stops tanks and bells, bells bounce)  w 草むら (stops both; bells cut it down)
// ~ 小川 (bells fly over, tanks can't cross; a pounce clears it)  P you  a-g, B cats (KINDS)  . grass
window.STAGES = [
  // はらっぱ
  ['.............', '.............', '......a......', '.....www.....', '.............', '.............', '..#.......#..', '.............', '.............', '.............', '..#.......#..', '.............', '.............', '.............', '......P......', '.............', '.............'],
  ['.............', '.b...........', '.............', '####.....####', '.............', '.....www.....', '.............', '..ww.....ww..', '.............', '...........b.', '.............', '.............', '.....#.#.....', '.............', '......P......', '.............', '.............'],
  ['.............', '..a.......a..', '.www.....www.', '.............', '.............', '....#####....', '.............', '......b......', '.............', '.............', '..#.......#..', '..#.......#..', '.............', '.............', '......P......', '.............', '.............'],
  ['.............', '......c......', '.............', '..ww.....ww..', '..ww.....ww..', '.............', '#....www....#', '.............', '.............', '...#.....#...', '...#.....#...', '.............', '.............', '.............', '......P......', '.............', '.............'],
  ['.............', '.d.........d.', '.............', '...#######...', '.............', '......b......', '.............', '.ww.......ww.', '.ww.......ww.', '.............', '.....###.....', '.............', '.............', '.............', '......P......', '.............', '.............'],
  ['.............', '.............', '......B......', '.............', '.a.........a.', '.............', '..#..www..#..', '..#.......#..', '.............', '.............', '..ww.....ww..', '.............', '.............', '.............', '......P......', '.............', '.............'],
  // おがわ
  ['.............', '..g.......g..', '.............', '.............', '~~~~~...~~~~~', '.............', '.....www.....', '.............', '.............', '~~~~.....~~~~', '.............', '..#.......#..', '.............', '.............', '......P......', '.............', '.............'],
  ['.............', '......e......', '.............', '..#.......#..', '..#..~~~..#..', '.....~~~.....', '.............', 'ww.........ww', '.............', '.....~~~.....', '..#..~~~..#..', '..#.......#..', '.............', '.............', '......P......', '.............', '.............'],
  ['.............', '.b...........', '......c......', '.............', '~~~.......~~~', '.....###.....', '.............', '...ww...ww...', '.............', '.............', '~~~~~...~~~~~', '.............', '.............', '.............', '......P......', '.............', '.............'],
  ['.............', '.g...d...g...', '.............', '.www.....www.', '.............', '...~~~~~~~...', '.............', '.....#.#.....', '.............', '...~~~~~~~...', '.............', '.g.........g.', '.............', '..#.......#..', '......P......', '.............', '.............'],
  ['.............', '..e.......e..', '.............', '.....www.....', '##.........##', '.............', '..~~~...~~~..', '.............', '.............', '..~~~...~~~..', '.............', '##.........##', '.............', '.............', '......P......', '.............', '.............'],
  ['.............', '.g.........g.', '......B......', '.............', '.............', '~~~~.....~~~~', '.............', '...#.....#...', '.............', '.....www.....', '.............', '~~~~.....~~~~', '.............', '.............', '......P......', '.............', '.............'],
  // いわやま
  ['.............', '......f......', '....#...#....', '....#####....', '.............', '.#.........#.', '.#...www...#.', '.#.........#.', '.............', '...~~...~~...', '.............', '.............', '..##.....##..', '.............', '......P......', '.............', '.............'],
  ['.............', '.c.........c.', '.............', '..###...###..', '.............', '.....ewe.....', '.............', '~~.........~~', '.............', '...#.....#...', '...#..w..#...', '.............', '.............', '.............', '......P......', '.............', '.............'],
  ['.............', '.f.........f.', '.............', '.###.....###.', '.............', '......d......', '....wwwww....', '.............', '.~~~.....~~~.', '.............', '......#......', '......#......', '.............', '.............', '......P......', '.............', '.............'],
  ['.............', '..g.....g....', '.............', '#####...#####', '.............', '..e.......e..', '.............', '...~~~~~~~...', '.............', '.ww.......ww.', '.............', '.....#.#.....', '.............', '.............', '......P......', '.............', '.............'],
  ['.............', '.f.........f.', '.............', '...#.....#...', '...#.www.#...', '...#.....#...', '.b...........', '.............', '~~~~.....~~~~', '.............', '.....c.......', '.............', '..##.....##..', '.............', '......P......', '.............', '.............'],
  ['.............', '.f.........f.', '......B......', '.............', '..#.......#..', '..#.......#..', '.............', '...ww...ww...', '.............', '.e.........e.', '.............', '~~~~.....~~~~', '.............', '.............', '......P......', '.............', '.............'],
];

// Garage parts: the player's own cat tank. にぼし dropped by beaten cats and paid on a clear buy them.
// A field left out takes the CONFIG value, so the first part of each slot is the plain one.
// look: how the part changes the drawn tank.
window.PARTS = {
  gun: [
    { id: 'std',    name: 'ふつうの すず',  price: 0,  look: 'std',   note: '4つまで・1回 はね返る' },
    { id: 'rapid',  name: 'れんしゃ すず',  price: 6,  look: 'twin',  shots: 7, fire_cd: 0.09, bullet_speed: 3.1, note: '7つまで・すばやく うてる' },
    { id: 'big',    name: 'おおきな すず',  price: 10, look: 'big',   shots: 3, fire_cd: 0.3, bullet_speed: 4.6, bounces: 0, big: true, note: '草むらを 1発で かる・はねない' },
    { id: 'bounce', name: 'はねる すず',    price: 14, look: 'long',  shots: 4, bullet_speed: 3.6, bounces: 3, note: '3回 はね返る' },
  ],
  body: [
    { id: 'std',   name: 'ふつうの あし',   price: 0,  look: 'std',   note: 'ふつうの はやさ' },
    { id: 'fast',  name: 'はやあし',       price: 6,  look: 'fast',  speed: 2.7, turn: 11, note: 'はやく はしって すぐ まがる' },
    { id: 'armor', name: 'けいとの よろい', price: 12, look: 'armor', speed: 1.6, turn: 6, armor: 1, note: '1ステージに 1回 すずに たえる' },
  ],
  extra: [
    { id: 'std',   name: 'ふつうの ぴょん', price: 0,  look: 'std',   note: 'すこし とぶ' },
    { id: 'far',   name: 'とおくへ ぴょん', price: 8,  look: 'far',   jump_dist: 2.8, note: 'とおくまで とぶ' },
    { id: 'quick', name: 'すぐ ぴょん',    price: 12, look: 'quick', jump_cd: 1.1, note: 'つぎの ぴょんが はやい' },
  ],
};
// にぼし: what a beaten cat drops (picked up by driving over it) and what a clear pays
window.FISH = { drop: 1, clear: 2, pickup_radius: 0.55, life: 9 };
