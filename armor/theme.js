// Apply the saved theme before first paint so there is no flash.
(function () {
  var t = "system";
  try { t = localStorage.getItem("armor-theme") || "system"; } catch (e) {}
  var dark = t === "dark" || (t === "system" && window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches);
  var el = document.documentElement;
  el.setAttribute("data-theme", dark ? "dark" : "light");
  el.classList.toggle("dark", dark);
})();
