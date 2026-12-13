// PROTOTYPE - NOT FOR PRODUCTION
// Question: パーツ選びと短い作戦だけで、毎回ちがうお題をどう達成するか考えるのが楽しいか？
// Date: 2026-12-13
// Every tuning value lives here, each with value, min, max and step. The game reads them live
// through tune.<name> (index.html); the tweak panel, an add-on, writes them back here.
window.CONFIG = {
  seed: 1, // every gameplay random call reads rng(), seeded from this (or ?seed= in the address)
  volume: { value: 0.5, min: 0, max: 1, step: 0.05 },
  speed_k: { value: 38, min: 20, max: 60, step: 1 },          // top speed = legs × power ÷ weight × this (px/s)
  accel_k: { value: 26, min: 10, max: 50, step: 1 },          // acceleration = driving force ÷ weight × this
  grip_force_k: { value: 9, min: 4, max: 16, step: 0.5 },     // traction cap: weight × legs × this
  lat_grip_k: { value: 3.2, min: 1, max: 8, step: 0.1 },      // how fast sideways sliding dies out (per s)
  corner_g: { value: 260, min: 80, max: 600, step: 10 },     // grip in corners: max turn = legs grip × this ÷ speed
  shove_k: { value: 4, min: 0, max: 10, step: 0.25 },         // how strongly the bigger driving force wins a shove
  offroad_mul: { value: 0.2, min: 0.1, max: 1, step: 0.05 }, // speed off the road
  brake_mul: { value: 0.65, min: 0.2, max: 0.9, step: 0.05 }, // speed while braking
  dash_mul: { value: 1.45, min: 1, max: 2, step: 0.05 },      // speed while dashing
  lookahead: { value: 80, min: 30, max: 200, step: 5 },       // how far ahead on the road the robot steers (px)
  curve_look: { value: 170, min: 60, max: 400, step: 10 },    // how far ahead 'カーブが近い' looks (px)
  curve_angle: { value: 0.6, min: 0.2, max: 1.5, step: 0.05 },// road bend that counts as a curve (rad)
  ring_radius: { value: 260, min: 180, max: 360, step: 10 },  // sumo ring (px)
  coins_first: { value: 40, min: 0, max: 200, step: 5 },      // coins for a first clear
  coins_again: { value: 10, min: 0, max: 100, step: 5 },      // coins for clearing again
  lv2_cost: { value: 30, min: 0, max: 200, step: 5 },         // coins for a part's level 2
  lv3_cost: { value: 60, min: 0, max: 300, step: 5 },         // coins for level 3
  watch_speed: { value: 1, min: 0.5, max: 3, step: 0.25 },    // playback speed at 1× (2× doubles it)
};
