// PROTOTYPE - NOT FOR PRODUCTION
// Question: 「どこで変になったかを試しながら絞りこむ」楽しさが、開発の言葉なしで伝わるか
// Date: 2026-12-14
// Every tuning value lives here, each with value, min, max and step. The game reads them live
// through tune.<name> (index.html). Stage budgets and pars live in levels.js.
window.CONFIG = {
  seed: 1, // no gameplay randomness; kept for the checks
  volume: { value: 0.5, min: 0, max: 1, step: 0.05 },
};
