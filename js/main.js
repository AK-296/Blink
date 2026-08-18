/** Blink — boot. Wires the game up once the DOM is ready. */
(function () {
  function boot() {
    if (window.Blink && window.Blink.game) window.Blink.game.init();
  }
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();
