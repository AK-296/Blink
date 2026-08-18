# Blink — game plan & spec

A pattern-memory game: a grid pattern flashes, then you rebuild it from memory.
Endless run, 3 lives, chase the unified leaderboard.

Stack: vanilla HTML / CSS / JS, no build step. Pure logic modules (generator,
scoring) kept DOM-free so they port to Next.js / React Native later.

---

## Core loop

`MENU → READY → PEEK → RECALL → CHECK → RESULT → (next | GAME OVER) → SAVE`

- Pick a starting difficulty on the menu.
- Each round: quick "Ready?"/"Next!" flash → pattern flashes (peek) → grid blanks →
  rebuild it (recall).
- A **tiles-left counter** (big, centered above the board) counts down as you place tiles.
- The instant the counter hits 0, it **auto-checks** — no submit button.
  - Correct → win animation → next pattern (faster = more points).
  - Wrong / timeout → lose a ♥ → fresh pattern.
- 3 lives (hearts). Zero = Game Over → enter name → save to leaderboard.

---

## Levels (all adjustable in `js/levels.js`)

| Level | Grid | Tiles | Peek | Solve | Weight | Theme |
|-------|------|-------|------|-------|--------|-------|
| Easy | 5×5 | 5–7 | 1.5s | 10s | ×1 | Calm teal |
| Medium | 6×6 | 8–10 | 2.0s | 16s | ×3 | Neon green |
| Hard | 7×7 | 11–12 | 2.5s | 22s | ×5 | Predator red |
| Hawkeye | 9×9 | 13–15 | 3.0s | 30s | ×10 | Gojo purple |

Peek time rises with difficulty (harder patterns need a longer look); solve time
rises too (bigger patterns + recovery time). Both curves intentionally go up.

---

## Logic systems

### Pattern generator (`generator.js` ✅)
- Random `count` in the level's range; placed via a **scatter knob**: clustered growth
  (easy, chunk-able) vs uniform-random (hard, scattered).
- Returns `{ grid, count, cells, metrics }`; metrics (clustering/isolation/difficulty)
  are for tuning fairness.
- TODO: anti-repeat within a run (matters on Easy 5×5).

### Scoring (`scoring.js` ✅)
```
patternScore = base * levelWeight * (1 + speedFactor) * comboMultiplier
  base            = 10
  levelWeight     = easy 1 / medium 3 / hard 5 / hawkeye 10
  speedFactor     = timeLeft / solveMs        (0..1)
  comboMultiplier = 1 + min(streak, 10) * 0.05   (up to ×1.5)
```
- Wrong = 0 points and breaks the streak.
- Track **points** (leaderboard rank) + **patterns solved** + **highest level** (context).

### Progression / ramp
- Pick any starting difficulty (experts can risk a higher start for more points).
- Every 10 solves at the current level → **Level-up screen**: keep playing, or move up.
- Moving up is one-way; lives carry over (the risk). No screen at Hawkeye (top).

### Leaderboard (`storage.js` ⬜)
- **Unified, points-ranked** (level weighting makes cross-level fair).
- Entry: `{ name, points, patternsSolved, highestLevel, date }`.
- **v1 = local hot-seat / pass-and-play board:** friends play one at a time on the same
  device; each enters a name at Game Over; the Leaderboard shows all of them ranked by
  points. Saved in `localStorage`, so it persists across refresh/close. A "Clear
  leaderboard" button resets for a fresh session.
- **How data is saved:** `storage.js` exposes a small interface (`saveScore`,
  `topScores`, `clear`) so the backend is swappable. v1 uses `localStorage`; later a
  backend (e.g. Firebase Firestore) drops in for a global/online board with no
  game-logic changes.
  - Note: client-only boards are cheatable; add write rules / server validation with the backend.
- Per-level personal bests kept locally for practice feedback.

---

## Screens

Core (7): Menu · Playing · Level-up · Game Over · Leaderboard · How to play · Share score
In-play overlays (2): Ready/Next flash · Result feedback
- Menu carries the sound toggle — no separate Settings screen.
- Tab-blur still freezes timers (behavior, not a screen).
Deferred to v2: Player profile / personal stats · Settings screen · Pause screen

### Play-screen HUD
- Top bar: level badge (left) · score ★ (center, with combo ×N under it) · hearts ♥♥♥ (right)
- One timer bar (fills on peek, drains on solve, reddens near zero) + phase label
- Tiles-left counter: big, centered, above the board
- Board: center stage

---

## Design

- **Themes escalate**: teal → neon green → predator red → gojo purple. Dark grounds so
  the light pops; HUD recolors per level.
- **No color names in the UI** — a level's identity is shown by its border/background
  color only. Each level card shows a **ragebait taunt line** instead:
  Easy "Warm-up. Don't embarrass yourself." · Medium "Cute. Now keep up." ·
  Hard "This is where they quit." · Hawkeye "Blink and you're finished."
- **Tiles**: heavily rounded (26%), layered drop shadow + inner highlight (modern depth),
  top-lit surface gradient; glowing radial fill + pop animation when lit.
- **Interaction**: click/tap toggles; press = springy scale-down; hover lifts.
- **Lives = hearts**, deplete with a break animation.
- **State colors**: accent = lit/selected · green = correct · red = wrong (shake) ·
  dashed = missed.

---

## File map

```
js/levels.js     ✅ config (grids, tiles, timers, weights, themes, rules, scoring)
js/generator.js  ✅ pattern + difficulty metrics
js/scoring.js    ✅ score formula, combo, ramp helpers
js/game.js       ⬜ state machine, timers, input, validation, lives
js/storage.js    ⬜ leaderboard + settings (localStorage)
js/main.js       ⬜ wire DOM ↔ game
index.html       ⬜ all screens
css/style.css    ⬜ (lifted from design-preview.html)
design-preview.html   ✅ tile/theme playground
screens-preview.html  ✅ screen mockups
```

---

## Build phases

- **P0 Scaffold** ✅ folder + config + logic modules
- **P1 Generator** ✅ pattern engine + difficulty metrics
- **P2 Core loop** ✅ Playing screen: ready → peek → recall → check → result
- **P3 Lives/timer/score** ✅ hearts, scaling timers, scoring, combo, game over, level-up ramp
- **P4 Screens** ✅ Menu · Leaderboard · Level-up · How-to-play · Share
- **P5 Juice** ✅ synth sound + mute toggle, timer pulse, board win-glow, score count-up, combo/heart pops
- **P6 Leaderboard** ✅ localStorage hot-seat save + display + clear
- **P7 Responsive** ✅ mobile/touch pass @375px (menu/play/gameover/leaderboard/share fit;
  Hawkeye 9×9 no overflow; tap works; double-tap zoom disabled). Asset links versioned (?v=1).
- **Deploy** ⬜ host on the domain (bump ?v= on each release for cache-busting)
```
