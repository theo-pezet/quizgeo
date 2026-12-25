// The page is empty until every module has arrived. If one of them cannot be
// loaded, or the start fails, say so and offer to try again. The first page
// drawn by academy.mjs replaces #start, which ends this script's job.
(function () {
  function failed() {
    var box = document.getElementById("start");
    if (!box || box.dataset.failed) return;
    box.dataset.failed = "true";
    var title = document.createElement("h1");
    title.textContent = "The Academy could not start";
    var text = document.createElement("p");
    text.textContent = "A part of the page did not load. Your saved work is not affected. Check your connection, then try again.";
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
      failed();
    },
    true,
  );
  addEventListener("unhandledrejection", failed);
})();
