/**
 * Blink — sound. Synthesized with the Web Audio API (no audio files).
 * Lazily creates/resumes the context on first user gesture. Mute persists.
 */
(function (root) {
  const Blink = root.Blink || (root.Blink = {});
  let ctx = null;
  let muted = false;
  try { muted = localStorage.getItem("blink_muted") === "1"; } catch (e) {}

  function ensure() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) { try { ctx = new AC(); } catch (e) {} }
    }
    if (ctx && ctx.state === "suspended") ctx.resume();
    return ctx;
  }

  // one note
  function tone(freq, dur, type = "sine", vol = 0.18, at = 0) {
    if (muted) return;
    const c = ensure();
    if (!c) return;
    const t = c.currentTime + at;
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(c.destination);
    o.start(t);
    o.stop(t + dur + 0.03);
  }

  const sfx = {
    tap() { tone(300, 0.06, "triangle", 0.10); },
    select() { tone(460, 0.07, "triangle", 0.13); },
    correct() { tone(523, 0.12, "sine", 0.2); tone(659, 0.12, "sine", 0.2, 0.08); tone(784, 0.2, "sine", 0.2, 0.16); },
    wrong() { tone(170, 0.25, "sawtooth", 0.16); tone(115, 0.32, "sawtooth", 0.14, 0.05); },
    levelup() { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.16, "sine", 0.2, i * 0.09)); },
    gameover() { [440, 349, 262].forEach((f, i) => tone(f, 0.34, "sine", 0.2, i * 0.15)); },
    peek() { tone(680, 0.05, "sine", 0.08); },
  };

  function setMuted(m) {
    muted = !!m;
    try { localStorage.setItem("blink_muted", muted ? "1" : "0"); } catch (e) {}
  }
  function isMuted() { return muted; }

  Blink.sound = { sfx, setMuted, isMuted, ensure };
})(typeof window !== "undefined" ? window : globalThis);
