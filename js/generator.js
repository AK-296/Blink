/**
 * Blink — pattern generator + difficulty metrics.
 * Pure logic, no DOM. Portable to Next.js / React Native later.
 *
 * generatePattern(levelKey) -> { level, grid, count, cells:["r,c"...], metrics }
 * The `scatter` knob controls clustered (easy) vs scattered (hard) layouts.
 */
(function (root) {
  const Blink = root.Blink || (root.Blink = {});

  // scatter label -> chance a new tile hugs an existing one.
  // high adjacency = blobby/clustered = easy to chunk & remember.
  const ADJ_PROB = { low: 0.85, medium: 0.5, high: 0.2 };

  const key = (r, c) => r + "," + c;
  const parse = (k) => k.split(",").map(Number);
  const randInt = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;
  const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x));
  const round2 = (x) => Math.round(x * 100) / 100;

  function generatePattern(levelKey) {
    const cfg = Blink.LEVELS[levelKey];
    if (!cfg) throw new Error("Unknown level: " + levelKey);

    const n = cfg.grid;
    const total = n * n;
    const count = Math.min(randInt(cfg.tiles[0], cfg.tiles[1]), total);
    const adjProb = ADJ_PROB[cfg.scatter] ?? 0.5;

    const cells = new Set();
    cells.add(key(randInt(0, n - 1), randInt(0, n - 1))); // seed tile

    while (cells.size < count) {
      let placed = false;
      if (Math.random() < adjProb) {
        const candidates = emptyNeighbors(cells, n);
        if (candidates.length) {
          cells.add(candidates[randInt(0, candidates.length - 1)]);
          placed = true;
        }
      }
      if (!placed) {
        let k;
        do {
          k = key(randInt(0, n - 1), randInt(0, n - 1));
        } while (cells.has(k));
        cells.add(k);
      }
    }

    const cellList = [...cells];
    return {
      level: levelKey,
      grid: n,
      count: cellList.length,
      cells: cellList,
      metrics: analyze(cellList, n),
    };
  }

  // empty orthogonal neighbors of the currently-lit set
  function emptyNeighbors(cells, n) {
    const out = new Set();
    for (const c of cells) {
      const [r, col] = parse(c);
      for (const [nr, nc] of [[r - 1, col], [r + 1, col], [r, col - 1], [r, col + 1]]) {
        if (nr >= 0 && nr < n && nc >= 0 && nc < n) {
          const k = key(nr, nc);
          if (!cells.has(k)) out.add(k);
        }
      }
    }
    return [...out];
  }

  // metrics for eyeballing fairness (display/tuning only)
  function analyze(cellList, n) {
    const set = new Set(cellList);
    const count = cellList.length;

    let withNeighbor = 0;
    for (const c of cellList) {
      const [r, col] = parse(c);
      const touches = [[r - 1, col], [r + 1, col], [r, col - 1], [r, col + 1]].some(
        ([nr, nc]) => set.has(key(nr, nc))
      );
      if (touches) withNeighbor++;
    }

    const clustering = count ? withNeighbor / count : 0; // 1 = connected/easy
    const isolation = 1 - clustering; // 1 = scattered/hard
    const density = count / (n * n);

    // composite difficulty 0..100 (heuristic for tuning)
    const gridNorm = (n - 5) / (9 - 5);
    const countNorm = clamp((count - 5) / (15 - 5), 0, 1);
    const difficulty = Math.round(100 * (0.35 * gridNorm + 0.3 * countNorm + 0.35 * isolation));

    return {
      count,
      density: round2(density),
      clustering: round2(clustering),
      isolation: round2(isolation),
      difficulty,
    };
  }

  Blink.generatePattern = generatePattern;
  Blink.analyzePattern = analyze;
  if (typeof module !== "undefined" && module.exports) {
    module.exports = { generatePattern, analyzePattern: analyze };
  }
})(typeof window !== "undefined" ? window : globalThis);
