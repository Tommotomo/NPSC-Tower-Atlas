// Apply saved theme, layout proposal (console/reader), width, and font size before first paint.
(() => {
  const themeKey = 'npsc.tower.display-theme';
  const modeKey = 'npsc.atlas.layout-mode:v1';
  const widthKey = 'npsc.atlas.layout-width:v1';
  const fontKey = 'npsc.atlas.font-size:v1';
  const widthMap = {full: 'none', wide: '1600px', normal: '1400px', narrow: '1200px'};
  const fontSizes = new Set([12, 13, 14, 15, 16, 17, 18, 20]);
  const root = document.documentElement;
  const params = new URLSearchParams(location.search);

  let themePref = null;
  const validTheme = value => value === 'day' || value === 'night';
  const validMode = value => value === 'console' || value === 'reader';

  try {
    const storedTheme = localStorage.getItem(themeKey);
    if (validTheme(storedTheme)) themePref = storedTheme;

    const queryMode = params.get('mode') || params.get('proposal');
    const mappedQuery = queryMode === 'a' ? 'console' : queryMode === 'b' ? 'reader' : queryMode;
    const storedMode = localStorage.getItem(modeKey);
    const mode = validMode(mappedQuery) ? mappedQuery : validMode(storedMode) ? storedMode : 'console';
    root.dataset.atlasMode = mode;

    const storedWidth = localStorage.getItem(widthKey);
    const widthId = Object.hasOwn(widthMap, storedWidth) ? storedWidth : (mode === 'reader' ? 'normal' : 'full');
    root.dataset.layoutWidth = widthId;
    root.style.setProperty('--layout-max-width', widthMap[widthId]);

    const storedFont = Number(localStorage.getItem(fontKey));
    const fontSize = fontSizes.has(storedFont) ? storedFont : 14.5;
    root.style.setProperty('--atlas-body-size', fontSize + 'px');
  } catch {
    root.dataset.atlasMode = 'console';
    root.dataset.layoutWidth = 'full';
    root.style.setProperty('--layout-max-width', 'none');
    root.style.setProperty('--atlas-body-size', '14.5px');
  }

  function updateTheme() {
    const mode = themePref || 'night';
    root.dataset.theme = mode;
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.content = mode === 'day' ? '#eef1f4' : '#0f1114';
  }

  updateTheme();
  window.addEventListener('storage', event => {
    if (event.key === themeKey || event.key === null) {
      themePref = validTheme(event.newValue) ? event.newValue : null;
      updateTheme();
    }
  });
  document.addEventListener('click', event => {
    if (!event.target.closest?.('[data-act="theme-toggle"]')) return;
    themePref = root.dataset.theme === 'night' ? 'day' : 'night';
    updateTheme();
    try { localStorage.setItem(themeKey, themePref); } catch { /* Ignore storage failures. */ }
  });
})();
