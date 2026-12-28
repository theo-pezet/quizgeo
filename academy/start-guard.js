// The page is empty until every module has arrived. If one of them cannot be
// loaded, or the start fails, say so and offer to try again. The first page
// drawn by academy.mjs replaces #start, which ends this script's job.
(function () {
  // Safari before 15.4 (iPhone) and Chrome before 98 have not got these two.
  var old = typeof Object.hasOwn !== "function" || typeof structuredClone !== "function";
  var missing = [];
  // Safari remembers for one more reload that a file did not arrive, and does not
  // ask for it again. Asking for it here, past its memory, makes one press enough.
  function askAgain(text, again) {
    if (!missing.length || typeof fetch !== "function") return location.reload();
    again.disabled = true;
    Promise.all(
      missing.map(function (href) {
        return fetch(href, { cache: "reload" }).then(function (answer) {
          if (!answer.ok) throw Error(String(answer.status));
        });
      }),
    ).then(
      function () {
        location.reload();
      },
      function () {
        again.disabled = false;
        text.textContent = "The part that is missing still does not arrive. Your saved work is not affected. Check your connection, wait a moment, then try again.";
      },
    );
  }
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
      askAgain(text, again);
    });
    box.replaceChildren(title, text, again);
    box.setAttribute("role", "alert");
    var chip = document.getElementById("saveIndicator");
    if (chip) chip.hidden = true;
  }
  // A clock and not an animation: WebKit may hold an animation until it draws again.
  setTimeout(function () {
    var more = document.querySelector("#start .wait-more");
    if (more) more.classList.add("late");
  }, 2500);
  addEventListener(
    "error",
    function (event) {
      var from = event.target;
      if (from && from !== window && from.rel === "modulepreload" && missing.indexOf(from.href) < 0) missing.push(from.href);
      // A missing picture or a preload that is retried is not a failed start.
      if (from && from !== window && from.type !== "module") return;
      failed(event);
    },
    true,
  );
  addEventListener("unhandledrejection", function () {
    failed();
  });
  // Old browsers used to fail only when the first static module called a
  // missing built-in. The shell now loads most modules later, so say it as
  // soon as the loading box exists instead of waiting for a module to trip.
  if (old) {
    if (document.readyState === "loading") addEventListener("DOMContentLoaded", function () { failed(); });
    else failed();
  }
})();
