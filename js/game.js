/**
 * Blink — game engine (state machine + timers + input + validation).
 * Uses the pure modules: Blink.generatePattern, Blink.scoring, Blink.storage.
 * Phases: menu -> ready -> peek -> recall -> result -> (loop | gameover)
 */
(function (root) {
  const Blink = root.Blink || (root.Blink = {});
  const { LEVELS, RULES } = Blink;

  const $ = (id) => document.getElementById(id);
  const el = {};

  const S = {
    levelKey: "easy",
    pattern: null,
    target: null, // Set of "r,c" for the current pattern
    selected: new Set(),
    lives: 0,
    score: 0,
    solves: 0,
    levelSolves: 0, // solves at the current level (drives the ramp)
    streak: 0,
    bestCombo: 1,
    highestLevel: "easy",
    phase: "menu",
    recent: [], // serialized recent patterns (anti-repeat)
    // timer
    raf: null,
    tEnd: 0,
    tDur: 0,
    tOnDone: null,
    tRemainOnHide: 0,
  };

  /* ---------------- screens ---------------- */
  function show(name) {
    S.phase = name === "play" ? S.phase : name;
    el.app.dataset.screen = name;
  }
  function applyTheme(levelKey) {
    el.app.dataset.theme = levelKey;
  }

  /* ---------------- timer (rAF, pausable) ---------------- */
  function startTimer(durMs, onDone) {
    cancelTimer();
    S.tDur = durMs;
    S.tEnd = performance.now() + durMs;
    S.tOnDone = onDone;
    const tick = (now) => {
      const remain = Math.max(0, S.tEnd - now);
      const pct = (remain / S.tDur) * 100;
      el.timerFill.style.width = pct + "%";
      el.timerFill.classList.toggle("low", pct < 28);
      if (remain <= 0) {
        S.raf = null;
        const cb = S.tOnDone;
        S.tOnDone = null;
        cb && cb();
        return;
      }
      S.raf = requestAnimationFrame(tick);
    };
    S.raf = requestAnimationFrame(tick);
  }
  function cancelTimer() {
    if (S.raf) cancelAnimationFrame(S.raf);
    S.raf = null;
  }
  function timeLeft() {
    return Math.max(0, S.tEnd - performance.now());
  }

  // pause when the tab is hidden so switching away never costs a run
  document.addEventListener("visibilitychange", () => {
    if (!S.tOnDone && !S.raf) return;
    if (document.hidden) {
      if (S.raf) {
        S.tRemainOnHide = timeLeft();
        cancelTimer();
      }
    } else if (S.tRemainOnHide > 0 && S.tOnDone) {
      const cb = S.tOnDone;
      startTimer(S.tRemainOnHide, cb);
      S.tRemainOnHide = 0;
    }
  });

  /* ---------------- board helpers ---------------- */
  function cellIdx(cell, n) {
    const [r, c] = cell.split(",").map(Number);
    return r * n + c;
  }
  function idxCell(i, n) {
    return Math.floor(i / n) + "," + (i % n);
  }
  function tileAt(cell) {
    return el.board.children[cellIdx(cell, S.pattern.grid)];
  }
  // size the board to fill the available screen (bigger tiles for smaller grids)
  // size the board to fill the available screen on any device:
  // fewer-tile grids get bigger tiles, capped so desktop never gets huge blocks,
  // and tiles always stay inside the board (no overflow) down to small phones.
  function sizeBoard(n) {
    const vw = window.innerWidth, vh = window.innerHeight;
    const small = vw < 520;
    let gap = small ? 6 : 8;
    let pad = small ? 12 : 14;
    // usable width = viewport minus #app side padding (32) + safety
    const availW = Math.min(vw - 36, 600);
    const availH = vh - (small ? 280 : 300); // reserve room for the HUD
    const target = Math.max(240, Math.min(availW, availH, 600));
    const calc = () => Math.floor((target - pad * 2 - gap * (n - 1)) / n);
    let tile = Math.min(calc(), 74); // ceiling so blocks aren't huge on desktop
    if (tile < 30) { gap = 4; pad = 8; tile = Math.min(calc(), 74); } // tight screens
    tile = Math.max(tile, 22); // absolute floor
    const s = el.board.style;
    s.setProperty("--tile-size", tile + "px");
    s.setProperty("--board-gap", gap + "px");
    s.setProperty("--board-pad", pad + "px");
  }

  function buildBoard(n) {
    el.board.style.setProperty("--grid", n);
    sizeBoard(n);
    el.board.innerHTML = "";
    for (let i = 0; i < n * n; i++) {
      const t = document.createElement("div");
      t.className = "tile";
      t.dataset.i = i;
      el.board.appendChild(t);
    }
  }
  function clearTiles() {
    for (const t of el.board.children) t.className = "tile";
  }

  /* ---------------- HUD ---------------- */
  function renderHearts(broke) {
    let html = "";
    for (let i = 0; i < RULES.lives; i++) {
      if (i < S.lives) html += '<span class="full">♥</span>';
      else html += `<span class="empty${broke && i === S.lives ? " pop" : ""}">♥</span>`;
    }
    el.hearts.innerHTML = html;
  }
  function updateHUD() {
    el.score.textContent = S.score.toLocaleString();
    if (S.streak > 1) {
      const m = Blink.scoring.comboMultiplier(S.streak);
      el.combo.textContent = "combo ×" + m.toFixed(2).replace(/0$/, "");
      el.combo.classList.remove("bump");
      void el.combo.offsetWidth;
      el.combo.classList.add("bump");
    } else {
      el.combo.innerHTML = "&nbsp;";
    }
  }
  function updateCounter() {
    el.counter.textContent = Math.max(S.pattern.count - S.selected.size, 0);
  }

  /* ---------------- flash overlay ---------------- */
  function flash(text, ms, cb) {
    el.flash.textContent = text;
    el.flash.classList.remove("show");
    void el.flash.offsetWidth;
    el.flash.classList.add("show");
    setTimeout(() => {
      el.flash.classList.remove("show");
      cb && cb();
    }, ms);
  }

  /* ---------------- game flow ---------------- */
  function start(levelKey) {
    S.levelKey = levelKey;
    S.lives = RULES.lives;
    S.score = 0;
    S.solves = 0;
    S.levelSolves = 0;
    S.streak = 0;
    S.bestCombo = 1;
    S.highestLevel = levelKey;
    S.recent = [];
    applyTheme(levelKey);
    el.levelBadge.textContent = LEVELS[levelKey].name.toUpperCase();
    renderHearts();
    updateHUD();
    show("play");
    round(true);
  }

  function genUnique() {
    let p, key, tries = 0;
    do {
      p = Blink.generatePattern(S.levelKey);
      key = p.cells.slice().sort().join("|");
      tries++;
    } while (S.recent.includes(key) && tries < 12);
    S.recent.push(key);
    if (S.recent.length > 8) S.recent.shift();
    return p;
  }

  function round(first) {
    S.pattern = genUnique();
    S.target = new Set(S.pattern.cells);
    S.selected.clear();
    buildBoard(S.pattern.grid);
    updateCounter();
    el.phase.textContent = "Get ready";
    el.timerFill.style.width = "100%";
    el.timerFill.classList.remove("low");
    flash(first ? "Ready?" : "Next!", first ? RULES.readyMs : 550, peek);
  }

  function peek() {
    S.phase = "peek";
    el.phase.textContent = "Memorize!";
    S.pattern.cells.forEach((c) => tileAt(c).classList.add("lit"));
    Blink.sound.sfx.peek();
    startTimer(LEVELS[S.levelKey].peekMs, recall);
  }

  function recall() {
    S.phase = "recall";
    el.phase.textContent = "Recreate it";
    clearTiles();
    S.selected.clear();
    updateCounter();
    startTimer(LEVELS[S.levelKey].solveMs, () => fail("Time!"));
  }

  function onTileClick(e) {
    if (S.phase !== "recall") return;
    const t = e.target.closest(".tile");
    if (!t || t.parentNode !== el.board) return;
    const cell = idxCell(+t.dataset.i, S.pattern.grid);
    if (S.selected.has(cell)) {
      S.selected.delete(cell);
      t.classList.remove("sel");
      Blink.sound.sfx.tap();
    } else {
      S.selected.add(cell);
      t.classList.add("sel");
      Blink.sound.sfx.select();
    }
    updateCounter();
    if (S.selected.size === S.pattern.count) check();
  }

  function check() {
    cancelTimer();
    S.phase = "result";
    let correct = S.selected.size === S.target.size;
    if (correct) for (const c of S.selected) if (!S.target.has(c)) { correct = false; break; }
    if (correct) success(timeLeft());
    else fail("Wrong!");
  }

  function success(remainMs) {
    const pts = Blink.scoring.scorePattern({
      level: S.levelKey,
      timeLeftMs: remainMs,
      solveMs: LEVELS[S.levelKey].solveMs,
      streak: S.streak,
    });
    S.score += pts;
    S.solves++;
    S.levelSolves++;
    S.streak++;
    S.bestCombo = Math.max(S.bestCombo, Blink.scoring.comboMultiplier(S.streak));
    updateHUD();
    Blink.sound.sfx.correct();
    el.board.classList.remove("win");
    void el.board.offsetWidth;
    el.board.classList.add("win");
    flash("+" + pts, 850, () => {
      if (Blink.scoring.shouldOfferPromotion(S.levelKey, S.levelSolves)) showLevelUp();
      else round(false);
    });
  }

  function fail(msg) {
    cancelTimer();
    Blink.sound.sfx.wrong();
    S.streak = 0;
    S.lives--;
    renderHearts(true);
    updateHUD();
    revealResult();
    el.board.classList.remove("shake");
    void el.board.offsetWidth;
    el.board.classList.add("shake");
    flash(msg, 1150, () => (S.lives > 0 ? round(false) : gameOver()));
  }

  // green = correct picks, red = wrong picks, dashed = missed
  function revealResult() {
    for (const t of el.board.children) {
      const cell = idxCell(+t.dataset.i, S.pattern.grid);
      const inTarget = S.target.has(cell);
      const picked = S.selected.has(cell);
      t.classList.remove("sel", "lit");
      if (inTarget && picked) t.classList.add("correct");
      else if (inTarget && !picked) t.classList.add("missed");
      else if (!inTarget && picked) t.classList.add("wrong");
    }
  }

  function countUp(node, to, ms) {
    const start = performance.now();
    const step = (now) => {
      const p = Math.min(1, (now - start) / ms);
      const val = Math.round(to * (1 - Math.pow(1 - p, 3)));
      node.textContent = val.toLocaleString();
      if (p < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }

  function gameOver() {
    show("gameover");
    Blink.sound.sfx.gameover();
    countUp(el.goScore, S.score, 850);
    el.goPatterns.textContent = S.solves;
    el.goLevel.textContent = LEVELS[S.highestLevel].name;
    el.goCombo.textContent = "×" + S.bestCombo.toFixed(1);
    el.nameInput.value = "";
    setTimeout(() => el.nameInput.focus(), 100);
  }

  /* ---------------- level-up ramp ---------------- */
  function showLevelUp() {
    const next = Blink.scoring.nextLevel(S.levelKey);
    el.luDesc.textContent = `You cleared ${S.levelSolves} patterns on ${LEVELS[S.levelKey].name}.`;
    el.luUp.textContent = next ? `Move up to ${LEVELS[next].name} ↑` : "Move up ↑";
    el.luStay.textContent = `Keep playing ${LEVELS[S.levelKey].name}`;
    Blink.sound.sfx.levelup();
    show("levelup");
  }
  function promote() {
    const next = Blink.scoring.nextLevel(S.levelKey);
    if (next) {
      S.levelKey = next;
      S.highestLevel = next;
      S.levelSolves = 0;
      S.recent = [];
      S.score += RULES.levelUpBonus;
      applyTheme(next);
      el.levelBadge.textContent = LEVELS[next].name.toUpperCase();
      updateHUD();
    }
    show("play");
    round(false);
  }

  /* ---------------- share ---------------- */
  function shareText() {
    return `I scored ${S.score.toLocaleString()} in Blink 🧠 — ${S.solves} patterns, reached ${LEVELS[S.highestLevel].name}. Beat me?`;
  }
  function showShare() {
    el.shareMsg.textContent = "";
    S._shareCanvas = makeShareCard();
    el.shareImg.src = S._shareCanvas.toDataURL("image/png");
    show("share");
  }

  function roundRect(g, x, y, w, h, r) {
    g.beginPath();
    g.moveTo(x + r, y);
    g.arcTo(x + w, y, x + w, y + h, r);
    g.arcTo(x + w, y + h, x, y + h, r);
    g.arcTo(x, y + h, x, y, r);
    g.arcTo(x, y, x + w, y, r);
    g.closePath();
  }

  // draw the result to a 1080x1080 canvas (self-contained, no libraries)
  function makeShareCard() {
    const cs = getComputedStyle(el.app);
    const v = (n, f) => (cs.getPropertyValue(n).trim() || f);
    const bg = v("--bg", "#0a0a0f"), panel = v("--panel", "#14141c");
    const accent = v("--accent", "#8ab4ff"), fg = v("--fg", "#f2f2f7"), muted = v("--muted", "#8b8b98");
    const W = 1080, H = 1080, SANS = "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
    const c = document.createElement("canvas");
    c.width = W; c.height = H;
    const g = c.getContext("2d");

    g.fillStyle = bg; g.fillRect(0, 0, W, H);

    const cardX = 90, cardY = 175, cardW = W - 180, cardH = H - 350;
    roundRect(g, cardX, cardY, cardW, cardH, 52);
    g.fillStyle = panel; g.fill();
    g.lineWidth = 5; g.strokeStyle = accent;
    g.shadowColor = accent; g.shadowBlur = 45; g.stroke(); g.shadowBlur = 0;

    g.textAlign = "center";

    // decorative mini pattern
    const ts = 44, gap = 13, cols = 4, gw = cols * ts + (cols - 1) * gap;
    const gx = W / 2 - gw / 2, gy = cardY + 70;
    const lit = new Set([1, 2, 4, 7, 8, 11]);
    for (let i = 0; i < cols * cols; i++) {
      const rx = gx + (i % cols) * (ts + gap), ry = gy + Math.floor(i / cols) * (ts + gap);
      roundRect(g, rx, ry, ts, ts, 12);
      if (lit.has(i)) { g.fillStyle = accent; g.shadowColor = accent; g.shadowBlur = 22; }
      else { g.fillStyle = bg; g.shadowBlur = 0; }
      g.fill();
    }
    g.shadowBlur = 0;

    g.fillStyle = accent; g.font = "700 54px " + SANS;
    g.fillText("B L I N K", W / 2, cardY + 400);

    g.fillStyle = fg; g.font = "800 150px " + SANS; g.textBaseline = "middle";
    g.shadowColor = accent; g.shadowBlur = 38;
    g.fillText(S.score.toLocaleString(), W / 2, cardY + 510);
    g.shadowBlur = 0; g.textBaseline = "alphabetic";

    g.fillStyle = muted; g.font = "400 40px " + SANS;
    g.fillText(`${S.solves} patterns · ${LEVELS[S.highestLevel].name}`, W / 2, cardY + cardH - 105);

    g.fillStyle = muted; g.font = "400 38px " + SANS;
    g.fillText("Can you beat me?", W / 2, cardY + cardH - 48);

    return c;
  }

  function withBlob(cb) {
    (S._shareCanvas || makeShareCard()).toBlob((blob) => {
      if (!blob) { el.shareMsg.textContent = "Couldn't build the image."; return; }
      cb(blob);
    }, "image/png");
  }
  function downloadBlob(blob) {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `blink-${S.score}.png`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    el.shareMsg.textContent = "Image saved!";
  }
  function shareNative() {
    withBlob((blob) => {
      const file = new File([blob], `blink-${S.score}.png`, { type: "image/png" });
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        navigator.share({ files: [file], text: shareText() }).catch(() => {});
      } else {
        downloadBlob(blob); // graceful fallback
      }
    });
  }
  function downloadImage() {
    withBlob(downloadBlob);
  }

  /* ---------------- leaderboard ---------------- */
  function saveScore() {
    Blink.storage.saveScore({
      name: el.nameInput.value.trim() || "Anon",
      points: S.score,
      patternsSolved: S.solves,
      highestLevel: S.highestLevel,
    });
    renderLeaderboard();
    show("leaderboard");
  }

  function renderLeaderboard() {
    const list = Blink.storage.topScores(20);
    if (!list.length) {
      el.lbList.innerHTML = '<div class="lb-empty">No scores yet — play a round!</div>';
      return;
    }
    el.lbList.innerHTML = list
      .map((e, i) => {
        const lvl = (LEVELS[e.highestLevel] || {}).name || e.highestLevel;
        return `<li class="${i === 0 ? "top" : ""}">
          <span class="rank">${i + 1}</span>
          <span class="who">${escapeHtml(e.name)}<div class="meta">${e.patternsSolved} patterns · ${lvl}</div></span>
          <span class="pts">${e.points.toLocaleString()}</span>
        </li>`;
      })
      .join("");
  }
  function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  }

  /* ---------------- init / wiring ---------------- */
  function init() {
    [
      "app", "levels", "playBtn", "boardBtn", "levelBadge", "score", "combo",
      "hearts", "timerFill", "phase", "counter", "board", "flash", "quitBtn",
      "goScore", "goPatterns", "goLevel", "goCombo", "nameInput", "saveBtn", "againBtn",
      "goShareBtn", "goBoardBtn", "goMenuBtn", "lbList", "lbMenuBtn", "lbClearBtn",
      "luDesc", "luUp", "luStay", "howtoBtn", "howtoBack",
      "shareImg", "shareNativeBtn", "downloadBtn", "shareBackBtn", "shareMsg", "muteBtn",
    ].forEach((id) => (el[id] = $(id)));

    // menu: select a level card
    let selected = "easy";
    const cards = el.levels.querySelectorAll(".lvl");
    const selectCard = (key) => {
      selected = key;
      el.app.dataset.theme = key; // menu bg + accent follow the chosen level
      cards.forEach((c) => c.classList.toggle("sel", c.dataset.level === key));
    };
    const showMenu = () => { el.app.dataset.theme = selected; show("menu"); };
    cards.forEach((c) => c.addEventListener("click", () => selectCard(c.dataset.level)));
    selectCard("easy");

    el.playBtn.addEventListener("click", () => { Blink.sound.ensure(); start(selected); });
    el.boardBtn.addEventListener("click", () => { renderLeaderboard(); show("leaderboard"); });

    // mute toggle
    const syncMute = () => {
      const m = Blink.sound.isMuted();
      el.muteBtn.textContent = m ? "🔇" : "🔊";
      el.muteBtn.classList.toggle("off", m);
    };
    el.muteBtn.addEventListener("click", () => {
      Blink.sound.setMuted(!Blink.sound.isMuted());
      if (!Blink.sound.isMuted()) Blink.sound.ensure();
      syncMute();
    });
    syncMute();

    // play
    el.board.addEventListener("click", onTileClick);
    el.quitBtn.addEventListener("click", () => {
      if (el.app.dataset.screen !== "play") return;
      cancelTimer();
      gameOver();
    });

    // game over
    el.saveBtn.addEventListener("click", saveScore);
    el.againBtn.addEventListener("click", () => start(S.levelKey));
    el.goShareBtn.addEventListener("click", showShare);
    el.goBoardBtn.addEventListener("click", () => { renderLeaderboard(); show("leaderboard"); });
    el.goMenuBtn.addEventListener("click", showMenu);
    el.nameInput.addEventListener("keydown", (e) => { if (e.key === "Enter") saveScore(); });

    // leaderboard
    el.lbMenuBtn.addEventListener("click", showMenu);
    el.lbClearBtn.addEventListener("click", () => { Blink.storage.clear(); renderLeaderboard(); });

    // level-up ramp
    el.luUp.addEventListener("click", promote);
    el.luStay.addEventListener("click", () => { show("play"); round(false); });

    // how to play
    el.howtoBtn.addEventListener("click", () => show("howto"));
    el.howtoBack.addEventListener("click", showMenu);

    // share
    el.shareNativeBtn.addEventListener("click", shareNative);
    el.downloadBtn.addEventListener("click", downloadImage);
    el.shareBackBtn.addEventListener("click", () => show("gameover"));
    // hide native Share where file-sharing isn't supported (most desktops)
    const canShareImg = (() => {
      try {
        return !!(navigator.canShare && navigator.canShare({ files: [new File([""], "a.png", { type: "image/png" })] }));
      } catch (e) {
        return false;
      }
    })();
    if (!canShareImg) el.shareNativeBtn.style.display = "none";

    // re-fit the board when the screen resizes / rotates
    window.addEventListener("resize", () => { if (S.pattern) sizeBoard(S.pattern.grid); });

    show("menu");
  }

  Blink.game = { init, _s: S };
})(typeof window !== "undefined" ? window : globalThis);
