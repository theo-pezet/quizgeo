// Sentier V2 theme bootstrap: applies the existing saved theme preference
// ("skilltrail.academy.prefs.theme", values light/dark) or the additive
// device-local explicit system mode to <html data-theme> before first paint,
// so the frozen Sentier palette never flashes. Also restores the additive
// device preferences (code size, reduced motion, line wrap) without writing,
// migrating, or changing any backup format or historical theme key.
(function () {
  try {
    var themeMode = localStorage.getItem("skilltrail.academy.device.themeMode");
    var saved = localStorage.getItem("skilltrail.academy.prefs.theme");
    var prefersDark = Boolean(window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches);
    var dark =
      themeMode === "system"
        ? prefersDark
        : saved === "dark"
          ? true
          : saved === "light"
            ? false
            : prefersDark;
    document.documentElement.setAttribute("data-theme", dark ? "dark" : "light");
    var size = Number(localStorage.getItem("skilltrail.academy.device.codeSize"));
    if (Number.isInteger(size) && size >= 12 && size <= 20) document.documentElement.style.setProperty("--code-size", size + "px");
    if (localStorage.getItem("skilltrail.academy.device.reduceMotion") === "reduced") document.documentElement.dataset.motion = "reduced";
    if (localStorage.getItem("skilltrail.academy.device.codeWrap") === "on") document.documentElement.dataset.codeWrap = "on";
  } catch (e) {
    // Storage unavailable: the :root light tokens and defaults are used.
  }
})();
