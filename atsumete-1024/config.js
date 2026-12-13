// PROTOTYPE - NOT FOR PRODUCTION
// Question: With no new tiles ever appearing, is steering a fixed set of tiles around walls into one 1024 a satisfying aha puzzle?
// Date: 2026-12-13
// Every tuning value lives here, each with value, min, max and step. The game reads them live
// through tune.<name> (index.html); the tweak panel, an add-on, writes them back here.
window.CONFIG = {
  seed: 1, // every gameplay random call reads rng(), seeded from this (or ?seed= in the address)
  volume: { value: 0.5, min: 0, max: 1, step: 0.05 },
  slideTime: { value: 0.12, min: 0.04, max: 0.4, step: 0.01 }, // seconds a tile takes to slide (any distance)
  popTime: { value: 0.18, min: 0.05, max: 0.5, step: 0.01 }, // seconds of the bump on a merged tile
  popScale: { value: 0.12, min: 0, max: 0.4, step: 0.01 }, // how much a merged tile grows at its peak (0.12 = 12%)
  clearDelay: { value: 0.45, min: 0, max: 2, step: 0.05 }, // seconds between the last merge and the clear card
  swipeMin: { value: 24, min: 8, max: 80, step: 2 }, // pixels a finger must travel to count as a swipe
  deadCap: { value: 30000, min: 2000, max: 200000, step: 1000 }, // board states the dead-end check may look at before giving up (gives up = not dead)
  cellGap: { value: 0.08, min: 0, max: 0.2, step: 0.01 }, // gap between cells, as a share of one cell
  boardPad: { value: 10, min: 0, max: 24, step: 1 }, // pixels between the white card's edge and the cells
  blinkEvery: { value: 3.2, min: 1, max: 8, step: 0.1 }, // seconds between the home cat's blinks
};
