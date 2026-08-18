/**
 * Blink — leaderboard + settings persistence.
 * v1: local hot-seat board in localStorage (friends play one by one on one device).
 * The interface (saveScore / topScores / clear) is what a backend would later replace.
 */
(function (root) {
  const Blink = root.Blink || (root.Blink = {});
  const KEY = "blink_leaderboard_v1";

  function read() {
    try {
      return JSON.parse(localStorage.getItem(KEY)) || [];
    } catch (e) {
      return [];
    }
  }
  function write(list) {
    try {
      localStorage.setItem(KEY, JSON.stringify(list));
    } catch (e) {
      /* storage full / disabled — ignore for v1 */
    }
  }

  // entry: { name, points, patternsSolved, highestLevel }
  function saveScore(entry) {
    const list = read();
    list.push({
      name: (entry.name || "Anon").slice(0, 14),
      points: entry.points | 0,
      patternsSolved: entry.patternsSolved | 0,
      highestLevel: entry.highestLevel || "easy",
      date: Date.now(),
    });
    write(list);
    return list;
  }

  function topScores(n = 20) {
    return read()
      .sort((a, b) => b.points - a.points)
      .slice(0, n);
  }

  function clear() {
    write([]);
  }

  Blink.storage = { saveScore, topScores, clear };
  if (typeof module !== "undefined" && module.exports) module.exports = Blink.storage;
})(typeof window !== "undefined" ? window : globalThis);
