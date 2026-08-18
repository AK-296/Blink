/**
 * Blink — configuration.
 * Everything here is meant to be tuned freely. Change a number, reload, play.
 * The `theme` strings are placeholders — finalized during the design pass.
 */
(function (root) {
  const LEVELS = {
    easy: {
      name: "Easy",
      grid: 5, // 5x5
      tiles: [5, 7], // [min, max] lit tiles
      peekMs: 1500, // how long the pattern is shown
      solveMs: 10000, // recall time limit
      scatter: "low", // low = clustered/easy, high = scattered/hard
      weight: 1, // points multiplier for this level
      theme: "teal", // calm teal
    },
    medium: {
      name: "Medium",
      grid: 6,
      tiles: [8, 10],
      peekMs: 2000,
      solveMs: 16000,
      scatter: "medium",
      weight: 3,
      theme: "neon", // neon green
    },
    hard: {
      name: "Hard",
      grid: 7,
      tiles: [11, 12],
      peekMs: 2500,
      solveMs: 22000,
      scatter: "high",
      weight: 5,
      theme: "predator", // predator red
    },
    hawkeye: {
      name: "Hawkeye",
      grid: 9,
      tiles: [13, 15],
      peekMs: 3000,
      solveMs: 30000,
      scatter: "high",
      weight: 10,
      theme: "gojo", // gojo purple / lavender
    },
  };

  // order used for the "spice it up" ramp (low -> high)
  const LEVEL_ORDER = ["easy", "medium", "hard", "hawkeye"];

  const RULES = {
    lives: 3,
    readyMs: 1200, // quick "Ready?" screen before peek
    promoteEvery: 10, // solves at current level before offering a level-up
    levelUpBonus: 0, // optional bonus points when moving up (tune later)
  };

  const SCORING = {
    base: 10, // base points per correct pattern
    useSpeedBonus: true, // faster recall = more points
    comboStep: 0.05, // each streak level adds 5% ...
    comboMax: 10, // ... capped at +50% (1.5x)
  };

  const api = { LEVELS, LEVEL_ORDER, RULES, SCORING };
  root.Blink = Object.assign(root.Blink || {}, api);
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(typeof window !== "undefined" ? window : globalThis);
