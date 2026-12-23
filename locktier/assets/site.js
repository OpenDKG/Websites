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
  const KEY = 'locktier-site-theme';
  const root = document.documentElement;
  const themeMeta = document.querySelector('meta[name="theme-color"]');
  const btn = document.querySelector('#theme-toggle-btn');
  const label = document.querySelector('#theme-toggle-label');
  const lockups = document.querySelectorAll('.logo-link img, .footer-brand img');
  const heroImg = document.querySelector('#hero-shot-img');
  const heroLink = document.querySelector('#hero-shot-link');
  const heroCaption = document.querySelector('.visual-caption strong');

  const applyTheme = (mode) => {
    const next = mode === 'light' ? 'light' : 'dark';
    root.setAttribute('data-theme', next);
    if (themeMeta) themeMeta.setAttribute('content', next === 'light' ? '#f3efe7' : '#0a0b0e');
    if (btn) {
      btn.setAttribute('aria-pressed', String(next === 'light'));
      btn.setAttribute('title', next === 'light' ? 'Switch to Sovereign Dark' : 'Switch to Sovereign Light');
    }
    if (label) label.textContent = next === 'light' ? 'Dark' : 'Light';
    lockups.forEach(img => {
      const src = img.getAttribute('src') || '';
      if (next === 'light') {
        img.setAttribute('src', src.replace('locktier-silver-lockup.webp', 'locktier-light-lockup.webp'));
      } else {
        img.setAttribute('src', src.replace('locktier-light-lockup.webp', 'locktier-silver-lockup.webp'));
      }
    });
    if (heroImg && heroLink) {
      const targetShot = next === 'light'
        ? 'assets/locktier-sovereign-light-dashboard.png'
        : 'assets/locktier-sovereign-platinum-dashboard.png';
      heroImg.setAttribute('src', targetShot);
      heroLink.setAttribute('href', targetShot);
      heroImg.setAttribute('alt', next === 'light'
        ? 'LockTier Desktop Dashboard in the Sovereign Light warm travertine theme, featuring Cormorant Garamond editorial typography, collapsible sidebar groups, and live theme, font, and scale selectors'
        : 'LockTier Desktop Dashboard in the Sovereign Platinum premium dark theme, featuring Cormorant Garamond editorial typography, collapsible sidebar groups, and live theme, font, and scale selectors');
      if (heroCaption) heroCaption.textContent = next === 'light' ? 'Sovereign Light' : 'Sovereign Platinum';
    }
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

/* One-click Copy buttons for CLI & AI Gateway install commands */
(function initCliCopyButtons() {
  document.querySelectorAll('.cli-copy-btn').forEach(btn => {
    btn.addEventListener('click', async () => {
      const snippet = btn.closest('.cli-snippet');
      const code = snippet ? snippet.querySelector('code') : null;
      const text = code ? code.textContent.trim() : '';
      if (!text) return;
      const span = btn.querySelector('span');
      let copied = false;
      try {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          await navigator.clipboard.writeText(text);
          copied = true;
        }
      } catch { /* fallback below */ }
      if (!copied) {
        try {
          const ta = document.createElement('textarea');
          ta.value = text;
          ta.setAttribute('readonly', '');
          ta.style.position = 'fixed';
          ta.style.opacity = '0';
          document.body.appendChild(ta);
          ta.focus();
          ta.select();
          copied = document.execCommand('copy');
          document.body.removeChild(ta);
        } catch { /* ignore clipboard errors */ }
      }
      if (copied) {
        btn.classList.add('is-copied');
        if (span) span.textContent = 'Copied';
        window.setTimeout(() => {
          btn.classList.remove('is-copied');
          if (span) span.textContent = 'Copy';
        }, 1800);
      }
    });
  });
})();

/* Sovereign 12-Layer Compact Tab Switcher */
(function initLayerTabs() {
  const tabs = document.querySelectorAll('.layers-tab[data-layer-group]');
  const cards = document.querySelectorAll('#layers-grid .layer-card[data-group]');
  if (!tabs.length || !cards.length) return;

  const grid = document.getElementById('layers-grid');
  const activate = (group) => {
    tabs.forEach(t => {
      const active = t.getAttribute('data-layer-group') === group;
      t.classList.toggle('is-active', active);
      t.setAttribute('aria-selected', String(active));
    });
    if (grid) {
      grid.classList.toggle('is-single', group !== 'all');
    }
    cards.forEach(card => {
      const match = group === 'all' || card.getAttribute('data-group') === group;
      card.hidden = !match;
    });
  };

  tabs.forEach(tab => {
    tab.addEventListener('click', () => {
      activate(tab.getAttribute('data-layer-group') || 'network');
    });
  });
})();
