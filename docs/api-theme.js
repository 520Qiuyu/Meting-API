try {
  var savedTheme = localStorage.getItem("meting-docs-theme");
  var initialTheme = savedTheme || (window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
  document.documentElement.dataset.theme = initialTheme;
} catch (_) {}
