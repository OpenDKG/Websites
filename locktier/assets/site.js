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
  const themedDashboards = document.querySelectorAll('img[data-theme-dashboard]');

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
    const targetShot = next === 'light'
      ? 'assets/locktier-sovereign-light-dashboard.png'
      : 'assets/locktier-sovereign-platinum-dashboard.png';
    if (heroImg && heroLink) {
      heroImg.setAttribute('src', targetShot);
      heroLink.setAttribute('href', targetShot);
      heroImg.setAttribute('alt', next === 'light'
        ? 'LockTier Desktop Dashboard in the Sovereign Light warm travertine theme, featuring Cormorant Garamond editorial typography, collapsible sidebar groups, and live theme, font, and scale selectors'
        : 'LockTier Desktop Dashboard in the Sovereign Platinum premium dark theme, featuring Cormorant Garamond editorial typography, collapsible sidebar groups, and live theme, font, and scale selectors');
      if (heroCaption) heroCaption.textContent = next === 'light' ? 'Sovereign Light' : 'Sovereign Platinum';
    }
    themedDashboards.forEach(img => {
      if (img === heroImg) return;
      img.setAttribute('src', targetShot);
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

/* Shared Clipboard Copy Helper */
async function copyTextWithFeedback(text, btn) {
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
}

/* One-click Copy buttons for CLI & AI Gateway install commands */
(function initCliCopyButtons() {
  document.querySelectorAll('.cli-copy-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const snippet = btn.closest('.cli-snippet');
      const code = snippet ? snippet.querySelector('code') : null;
      copyTextWithFeedback(code ? code.textContent.trim() : '', btn);
    });
  });
})();

/* Auto-enhance Engineering Guide <pre class="guide-code"> blocks with 1-click Copy bars */
(function initGuideCodeCopy() {
  const blocks = document.querySelectorAll('pre.guide-code');
  if (!blocks.length) return;
  blocks.forEach(pre => {
    if (pre.parentElement && pre.parentElement.classList.contains('guide-code-wrap')) return;
    const code = pre.querySelector('code');
    if (!code) return;
    const text = code.textContent.trim();
    const isJson = text.startsWith('{') && text.endsWith('}');

    const wrap = document.createElement('div');
    wrap.className = 'guide-code-wrap';

    const bar = document.createElement('div');
    bar.className = 'guide-code-bar';

    const lang = document.createElement('span');
    lang.textContent = isJson ? 'JSON Policy' : 'Terminal · CLI';

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'cli-copy-btn';
    btn.setAttribute('aria-label', isJson ? 'Copy JSON policy snippet' : 'Copy CLI command snippet');

    const icon = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    icon.setAttribute('viewBox', '0 0 24 24');
    icon.setAttribute('fill', 'none');
    icon.setAttribute('stroke', 'currentColor');
    icon.setAttribute('stroke-width', '1.7');
    icon.setAttribute('stroke-linecap', 'round');
    icon.setAttribute('stroke-linejoin', 'round');
    icon.setAttribute('aria-hidden', 'true');
    const rect = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
    rect.setAttribute('x', '9'); rect.setAttribute('y', '9');
    rect.setAttribute('width', '13'); rect.setAttribute('height', '13'); rect.setAttribute('rx', '2');
    const p = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    p.setAttribute('d', 'M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1');
    icon.append(rect, p);

    const span = document.createElement('span');
    span.textContent = 'Copy';
    btn.append(icon, span);
    btn.addEventListener('click', () => copyTextWithFeedback(code.textContent.trim(), btn));

    bar.append(lang, btn);
    pre.parentNode.insertBefore(wrap, pre);
    wrap.append(bar, pre);
  });
})();

/* Sovereign 13-Layer Compact Tab Switcher + WAI-ARIA Keyboard + Prev/Next Stepper */
(function initLayerTabs() {
  const tabs = Array.from(document.querySelectorAll('.layers-tab[data-layer-group]'));
  const cards = Array.from(document.querySelectorAll('#layers-grid .layer-card[data-group]'));
  if (!tabs.length || !cards.length) return;

  const grid = document.getElementById('layers-grid');
  const stepper = document.getElementById('layers-stepper');
  const stepCounter = document.getElementById('layers-step-counter');
  const prevBtn = document.getElementById('layers-prev-btn');
  const nextBtn = document.getElementById('layers-next-btn');
  const singleGroups = tabs
    .map(t => t.getAttribute('data-layer-group'))
    .filter(g => g && g !== 'all');

  let currentGroup = tabs.find(t => t.classList.contains('is-active'))?.getAttribute('data-layer-group') || singleGroups[0];

  const activate = (group, focusTab) => {
    currentGroup = group;
    tabs.forEach(t => {
      const active = t.getAttribute('data-layer-group') === group;
      t.classList.toggle('is-active', active);
      t.setAttribute('aria-selected', String(active));
      t.setAttribute('tabindex', active ? '0' : '-1');
      if (active && focusTab) t.focus();
    });
    const isAll = group === 'all';
    if (grid) grid.classList.toggle('is-single', !isAll);
    cards.forEach(card => {
      const match = isAll || card.getAttribute('data-group') === group;
      card.hidden = !match;
    });
    if (stepper) {
      stepper.hidden = isAll;
      const idx = singleGroups.indexOf(group);
      if (stepCounter && idx >= 0) {
        const num = String(idx + 1).padStart(2, '0');
        const total = String(singleGroups.length).padStart(2, '0');
        stepCounter.innerHTML = '';
        const strong = document.createElement('strong');
        strong.textContent = `Layer ${num}`;
        stepCounter.append(strong, document.createTextNode(` of ${total}`));
      }
    }
  };

  tabs.forEach((tab, idx) => {
    tab.addEventListener('click', () => activate(tab.getAttribute('data-layer-group') || singleGroups[0], false));
    tab.addEventListener('keydown', (event) => {
      let nextIdx = -1;
      if (event.key === 'ArrowRight' || event.key === 'ArrowDown') nextIdx = (idx + 1) % tabs.length;
      else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') nextIdx = (idx - 1 + tabs.length) % tabs.length;
      else if (event.key === 'Home') nextIdx = 0;
      else if (event.key === 'End') nextIdx = tabs.length - 1;
      if (nextIdx >= 0) {
        event.preventDefault();
        activate(tabs[nextIdx].getAttribute('data-layer-group') || singleGroups[0], true);
      }
    });
  });

  if (prevBtn) {
    prevBtn.addEventListener('click', () => {
      const idx = singleGroups.indexOf(currentGroup);
      const prev = singleGroups[(idx - 1 + singleGroups.length) % singleGroups.length];
      activate(prev, false);
    });
  }
  if (nextBtn) {
    nextBtn.addEventListener('click', () => {
      const idx = singleGroups.indexOf(currentGroup);
      const next = singleGroups[(idx + 1) % singleGroups.length];
      activate(next, false);
    });
  }

  activate(currentGroup, false);
})();

/* OS-Aware Interactive Install Command Tabs */
(function initInstallTabs() {
  document.querySelectorAll('[data-install-tabs]').forEach(container => {
    const tabs = Array.from(container.querySelectorAll('[data-os-tab]'));
    const panels = Array.from(container.querySelectorAll('[data-os-panel]'));
    if (!tabs.length || !panels.length) return;

    const activate = (id, focusTab) => {
      tabs.forEach(t => {
        const active = t.getAttribute('data-os-tab') === id;
        t.classList.toggle('is-active', active);
        t.setAttribute('aria-selected', String(active));
        t.setAttribute('tabindex', active ? '0' : '-1');
        if (active && focusTab) t.focus();
      });
      panels.forEach(p => {
        p.hidden = p.getAttribute('data-os-panel') !== id;
      });
    };

    tabs.forEach((tab, idx) => {
      tab.addEventListener('click', () => activate(tab.getAttribute('data-os-tab'), false));
      tab.addEventListener('keydown', (event) => {
        let nextIdx = -1;
        if (event.key === 'ArrowRight') nextIdx = (idx + 1) % tabs.length;
        else if (event.key === 'ArrowLeft') nextIdx = (idx - 1 + tabs.length) % tabs.length;
        if (nextIdx >= 0) {
          event.preventDefault();
          activate(tabs[nextIdx].getAttribute('data-os-tab'), true);
        }
      });
    });

    const ua = (navigator.userAgent || '').toLowerCase();
    const detected = ua.includes('windows') ? 'windows' : 'unix';
    const hasDetected = tabs.some(t => t.getAttribute('data-os-tab') === detected);
    activate(hasDetected ? detected : tabs[0].getAttribute('data-os-tab'), false);
  });
})();

/* Audit Page Phase Filter Tabs */
(function initAuditPhaseTabs() {
  const bar = document.querySelector('[data-phase-tabs]');
  if (!bar) return;
  const buttons = Array.from(bar.querySelectorAll('[data-phase-filter]'));
  const rows = Array.from(document.querySelectorAll('#phases-table tbody tr[data-phase-group]'));
  const countEl = document.getElementById('phases-visible-count');
  if (!buttons.length || !rows.length) return;

  const apply = (filter) => {
    let shown = 0;
    buttons.forEach(btn => {
      const active = btn.getAttribute('data-phase-filter') === filter;
      btn.setAttribute('aria-pressed', String(active));
    });
    rows.forEach(row => {
      const groups = (row.getAttribute('data-phase-group') || '').split(/\s+/);
      const match = filter === 'all' || groups.includes(filter);
      row.hidden = !match;
      if (match) shown += 1;
    });
    if (countEl) {
      countEl.textContent = `Showing ${shown} of ${rows.length} hardening phases`;
    }
  };

  buttons.forEach(btn => {
    btn.addEventListener('click', () => apply(btn.getAttribute('data-phase-filter') || 'all'));
  });

  const initial = bar.querySelector('[aria-pressed="true"]')?.getAttribute('data-phase-filter') || 'recent';
  apply(initial);
})();
