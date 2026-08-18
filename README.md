# Blink

A fast-paced pattern-memory game. A grid pattern flashes, then you rebuild it from
memory before the clock runs out. Endless runs, 3 lives, a combo multiplier, four
escalating difficulties (Easy → Medium → Hard → Hawkeye), and a local leaderboard.

Pure static HTML/CSS/JS — no build step, no dependencies. Open `index.html` or host
the folder anywhere static.

## Play

- Pick a starting difficulty and hit **Play**.
- A pattern flashes — memorize it, then tap the tiles to recreate it.
- The counter shows how many tiles are in the pattern; it auto-checks when you've placed them.
- Faster + accurate = more points. A wrong pattern or a timeout costs a life.
- Every 10 solves you can move up a difficulty — harder levels score far more.

## Structure

```
index.html        # all screens
css/style.css     # styles + per-level themes
js/levels.js      # tunable config (grids, tiles, timers, weights)
js/generator.js   # pattern generation + difficulty
js/scoring.js     # score, combo, progression
js/storage.js     # local leaderboard
js/sound.js       # synthesized audio
js/game.js        # state machine + input
js/main.js        # boot
```
