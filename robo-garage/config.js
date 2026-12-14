// PROTOTYPE - NOT FOR PRODUCTION
// Question: 1体のロボのパーツと「もし〜なら〜」の作戦だけで、レース・迷路・すもう・悪路・運びのお題をこなせるか？
// Date: 2026-12-14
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
  slow_mul: { value: 0.55, min: 0.2, max: 0.9, step: 0.05 },  // speed for 'ゆっくり'
  dash_mul: { value: 1.45, min: 1, max: 2, step: 0.05 },      // speed while dashing
  lookahead: { value: 80, min: 30, max: 200, step: 5 },       // how far ahead on the road the robot steers (px)
  ttc: { value: 0.9, min: 0.3, max: 2, step: 0.1 },            // '前から急に近づいてくる': seconds until contact
  impact_v: { value: 70, min: 20, max: 200, step: 5 },         // '衝撃を受けた': hit speed that counts (px/s)
  knock_k: { value: 2.5, min: 0, max: 6, step: 0.25 },         // how far a bumper's hit throws the other robot
  slope_g: { value: 70, min: 0, max: 200, step: 5 },           // how hard a side slope pulls downhill (px/s²)
  tip_speed: { value: 150, min: 60, max: 300, step: 5 },       // faster than this × stability on a slope tips you
  tip_time: { value: 0.35, min: 0.1, max: 1, step: 0.05 },     // how long too fast on a slope before tipping (s)
  batt_use: { value: 2, min: 0, max: 6, step: 0.25 },         // battery used per second at full speed (×3 while dashing, × engine power)
  empty_mul: { value: 0.35, min: 0.1, max: 1, step: 0.05 },   // speed when the battery is empty
  low_frac: { value: 0.3, min: 0.1, max: 0.6, step: 0.05 },   // '電池が少ない' below this share of the battery
  ring_radius: { value: 260, min: 180, max: 360, step: 10 },  // sumo ring (px)
  coins_first: { value: 40, min: 0, max: 200, step: 5 },      // coins for a first clear
  coins_again: { value: 10, min: 0, max: 100, step: 5 },      // coins for clearing again
  lv2_cost: { value: 30, min: 0, max: 200, step: 5 },         // coins for a part's level 2
  lv3_cost: { value: 60, min: 0, max: 300, step: 5 },         // coins for level 3
  watch_speed: { value: 1, min: 0.5, max: 3, step: 0.25 },    // playback speed at 1× (2× doubles it)
};
