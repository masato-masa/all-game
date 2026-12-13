// PROTOTYPE - NOT FOR PRODUCTION
// Question: 症状→仮説→確かめる→特定の流れが、プログラマーでない人にも『わかった！』と感じられるか
// Date: 2026-12-13
// Every tuning value lives here, each with value, min, max and step. The game reads them live
// through tune.<name> (index.html); the tweak panel, an add-on, writes them back here.
window.CONFIG = {
  seed: 1, // no gameplay randomness yet; kept for the checks
  volume: { value: 0.5, min: 0, max: 1, step: 0.05 },
  // Tests allowed per stage = the fewest tests that always pin the bug (par) + this many.
  spare_w1: { value: 2, min: 0, max: 5, step: 1 }, // world 1 (tests)
  spare_w2: { value: 2, min: 0, max: 5, step: 1 }, // world 2 (tests)
  spare_w3: { value: 1, min: 0, max: 5, step: 1 }, // world 3 (tests)
  wrong_fix_cost: { value: 1, min: 0, max: 3, step: 1 }, // tests a wrong fix uses up
  star2_over_par: { value: 1, min: 0, max: 3, step: 1 }, // ★★ when tests used <= par + this
  drop_time: { value: 0.45, min: 0.1, max: 1.5, step: 0.05 }, // s: the cat goes into the machine
  rattle_time: { value: 0.7, min: 0.1, max: 2, step: 0.05 }, // s: the machine works, insides hidden
  pop_time: { value: 0.45, min: 0.1, max: 1.5, step: 0.05 }, // s: the cat comes out in a room
  suite_step: { value: 0.07, min: 0.02, max: 0.3, step: 0.01 }, // s per cat in the check after a fix
};
