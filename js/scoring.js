/**
 * Blink — scoring + progression.
 * Pure logic, no DOM. Reads config from levels.js (Blink.LEVELS / SCORING).
 *
 * patternScore = base * levelWeight * (1 + speedFactor) * comboMultiplier
 *   speedFactor     = timeLeft / solveMs        (0..1, faster = more)
 *   comboMultiplier = 1 + min(streak, comboMax) * comboStep
 * Wrong pattern = 0 points and the streak resets (handled by the caller).
 */
(function (root) {
  const Blink = root.Blink || (root.Blink = {});
  const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x));

  function comboMultiplier(streak) {
    const s = Blink.SCORING;
    return 1 + Math.min(Math.max(streak, 0), s.comboMax) * s.comboStep;
  }

  // { level, timeLeftMs, solveMs, streak } -> integer points
  function scorePattern({ level, timeLeftMs, solveMs, streak = 0 }) {
    const cfg = Blink.LEVELS[level];
    const s = Blink.SCORING;
    if (!cfg) throw new Error("Unknown level: " + level);

    const speedFactor = s.useSpeedBonus ? clamp(timeLeftMs / solveMs, 0, 1) : 0;
    const raw = s.base * cfg.weight * (1 + speedFactor) * comboMultiplier(streak);
    return Math.round(raw);
  }

  // next level up for the ramp, or null if already at the top
  function nextLevel(levelKey) {
    const order = Blink.LEVEL_ORDER;
    const i = order.indexOf(levelKey);
    return i >= 0 && i < order.length - 1 ? order[i + 1] : null;
  }

  // should we offer the "spice it up" screen now?
  function shouldOfferPromotion(levelKey, solvesAtLevel) {
    const { promoteEvery } = Blink.RULES;
    return nextLevel(levelKey) !== null && solvesAtLevel > 0 && solvesAtLevel % promoteEvery === 0;
  }

  const api = { scorePattern, comboMultiplier, nextLevel, shouldOfferPromotion };
  Blink.scoring = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(typeof window !== "undefined" ? window : globalThis);
