const toggle = document.querySelector('.menu-toggle');
const menu = document.querySelector('#mobile-menu');
if (toggle && menu) {
  const closeMenu = () => {
    toggle.setAttribute('aria-expanded', 'false');
    toggle.setAttribute('aria-label', 'Open menu');
    menu.hidden = true;
  };
  toggle.addEventListener('click', () => {
    const open = toggle.getAttribute('aria-expanded') !== 'true';
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    menu.hidden = !open;
  });
  menu.querySelectorAll('a').forEach(link => link.addEventListener('click', closeMenu));
  document.addEventListener('keydown', event => { if (event.key === 'Escape') closeMenu(); });
  window.addEventListener('resize', () => { if (window.innerWidth > 860) closeMenu(); });
}
const year = document.querySelector('#year');
if (year) year.textContent = new Date().getFullYear();

/* Sovereign Platinum (Dark) / Sovereign Light theme switcher (local browser storage only, zero cookies) */
(function initSovereignTheme() {
  const KEY = 'ironshroud-site-theme';
  const root = document.documentElement;
  const themeMeta = document.querySelector('meta[name="theme-color"]');
  const btn = document.querySelector('#theme-toggle-btn');
  const label = document.querySelector('#theme-toggle-label');
  const lockups = document.querySelectorAll('.logo-link img, .footer-brand img');

  const applyTheme = (mode) => {
    const next = mode === 'light' ? 'light' : 'dark';
    root.setAttribute('data-theme', next);
    if (themeMeta) themeMeta.setAttribute('content', next === 'light' ? '#f3efe7' : '#0a0b0e');
    if (btn) btn.setAttribute('aria-pressed', String(next === 'light'));
    if (label) label.textContent = next === 'light' ? 'Dark' : 'Light';
    lockups.forEach(img => {
      const src = img.getAttribute('src') || '';
      if (next === 'light') {
        img.setAttribute('src', src.replace('ironshroud-silver-lockup.webp', 'ironshroud-light-lockup.webp'));
      } else {
        img.setAttribute('src', src.replace('ironshroud-light-lockup.webp', 'ironshroud-silver-lockup.webp'));
      }
    });
  };

  let saved = 'dark';
  try {
    const stored = window.localStorage.getItem(KEY);
    if (stored === 'light' || stored === 'dark') saved = stored;
  } catch { /* ignore storage errors */ }

  applyTheme(saved);

  if (btn) {
    btn.addEventListener('click', () => {
      const next = root.getAttribute('data-theme') === 'light' ? 'dark' : 'light';
      applyTheme(next);
      try { window.localStorage.setItem(KEY, next); } catch { /* ignore */ }
    });
  }
})();
