<p align="center">
  <img src="logo.png" alt="Blink" width="160" />
</p>

<h1 align="center">Blink</h1>

<p align="center"><i>Memorize · rebuild · beat the board.</i></p>

---

**Blink** is a fast-paced pattern-memory game. A grid of tiles flashes for a
moment, then vanishes — and you have to recreate it from memory before the clock
runs out. Miss it and you lose a life; nail it fast and your combo (and score)
climbs. Four escalating difficulties take you from a gentle 5×5 warm-up all the
way to the merciless 9×9 **Hawkeye**.

## How to play

1. Pick a starting difficulty and hit **Play**.
2. A pattern flashes — **memorize it**.
3. It disappears. **Tap the tiles** to recreate the pattern.
4. The counter shows how many tiles are in the pattern; it auto-checks the moment
   you've placed them all.
5. **Faster + accurate = more points.** A wrong pattern or a timeout costs a life.
6. You get **3 lives**. Every 10 solves you can move up a difficulty — harder
   levels are worth far more.

Chase the top spot on the local **hot-seat leaderboard** and share your run as an image.

## Features

- Four difficulties (Easy → Medium → Hard → **Hawkeye**), each with its own theme
- Speed-based scoring with a combo multiplier
- Opt-in "spice it up" difficulty ramp
- Local pass-and-play leaderboard (saved on your device)
- Share your score as a generated image
- Synthesized sound effects with a mute toggle
- Fully responsive — plays on phones, tablets, and desktop

## Built with

- **Vanilla HTML, CSS, and JavaScript** — no framework, no build step, no dependencies
- **Canvas API** for the generated share-card image
- **Web Audio API** for the synthesized sound (no audio files)
- **localStorage** for the leaderboard and settings

## Project structure

```
index.html        # all screens
css/style.css     # styles + per-level themes
js/levels.js      # tunable config (grids, tiles, timers, weights)
js/generator.js   # pattern generation + difficulty
js/scoring.js     # score, combo, progression
js/storage.js     # local leaderboard
js/sound.js       # synthesized audio
js/game.js        # state machine, input, responsive board sizing
js/main.js        # boot
```

## Run locally

It's pure static files — just open `index.html` in a browser, or serve the folder:

```bash
python3 -m http.server 8000
```

Then visit `http://localhost:8000`.
