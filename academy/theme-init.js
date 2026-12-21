// Sentier V2 theme bootstrap: applies the existing saved theme preference
// ("skilltrail.academy.prefs.theme", values light/dark) to <html data-theme>
// before first paint, so the frozen Sentier palette never flashes.
// No new preference format, no storage migration, no external request.
(function () {
  try {
    var saved = localStorage.getItem("skilltrail.academy.prefs.theme");
    var dark =
      saved === "dark"
        ? true
        : saved === "light"
          ? false
          : Boolean(window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches);
    document.documentElement.setAttribute("data-theme", dark ? "dark" : "light");
  } catch (e) {
    // Storage unavailable: the :root light tokens are the default palette.
  }
})();
