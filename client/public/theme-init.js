// Sets the theme before first paint. External because the CSP forbids inline scripts.
(function () {
  var theme = null;
  try {
    theme = localStorage.getItem("hs-theme");
  } catch {
    // Storage can be blocked; follow the device.
  }
  var dark = theme === "dark" || (theme !== "light" && window.matchMedia("(prefers-color-scheme: dark)").matches);
  document.documentElement.classList.toggle("dark", dark);
  var meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute("content", dark ? "#151012" : "#f8f5f4");
})();
