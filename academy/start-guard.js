// The page is empty until every module has arrived. If one of them cannot be
// loaded, or the start fails, say so and offer to try again. The first page
// drawn by academy.mjs replaces #start, which ends this script's job.
(function () {
  // Safari before 15.4 (iPhone) and Chrome before 98 have not got these two.
  var old = typeof Object.hasOwn !== "function" || typeof structuredClone !== "function";
  function failed(event) {
    if (event && event.error instanceof SyntaxError) old = true;
    var box = document.getElementById("start");
    if (!box || box.dataset.failed) return;
    box.dataset.failed = "true";
    var title = document.createElement("h1");
    title.textContent = "The Academy could not start";
    var text = document.createElement("p");
    text.textContent = old
      ? "This browser seems too old for the Academy. Your saved work is not affected. Update your phone or your browser, or open this address on another device."
      : "A part of the page did not load. Your saved work is not affected. Check your connection, then try again.";
    var again = document.createElement("button");
    again.type = "button";
    again.className = "btn primary";
    again.textContent = "Try again";
    again.addEventListener("click", function () {
      location.reload();
    });
    box.replaceChildren(title, text, again);
    box.setAttribute("role", "alert");
    var chip = document.getElementById("saveIndicator");
    if (chip) chip.hidden = true;
  }
  addEventListener(
    "error",
    function (event) {
      var from = event.target;
      // A missing picture or a preload that is retried is not a failed start.
      if (from && from !== window && from.type !== "module") return;
      failed(event);
    },
    true,
  );
  addEventListener("unhandledrejection", function () {
    failed();
  });
})();
