// Classic script, loaded before the styles: applies the saved or system theme so the page never flashes the wrong one.
// It mirrors `resolveTheme` in presentation/theme.js (the storage envelope is `{ version, data }`).
(function applyInitialTheme() {
  var theme = 'light';
  try {
    var saved = JSON.parse(window.localStorage.getItem('theme'));
    if (saved && (saved.data === 'dark' || saved.data === 'light')) theme = saved.data;
    else if (window.matchMedia('(prefers-color-scheme: dark)').matches) theme = 'dark';
  } catch (error) {
    // Storage blocked or corrupt: fall back to the light theme.
  }
  document.documentElement.setAttribute('data-theme', theme);
})();
