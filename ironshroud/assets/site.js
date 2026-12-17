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

const shotImg = document.querySelector('#hero-shot-img');
const shotLink = document.querySelector('#hero-shot-link');
const shotLabel = document.querySelector('#hero-shot-label');
const themePills = document.querySelectorAll('.theme-pill[data-shot]');
if (shotImg && shotLink && themePills.length) {
  themePills.forEach(pill => {
    pill.addEventListener('click', () => {
      const shot = pill.getAttribute('data-shot');
      const label = pill.getAttribute('data-label');
      const alt = pill.getAttribute('data-alt');
      if (!shot) return;
      shotImg.src = shot;
      if (alt) shotImg.alt = alt;
      shotLink.href = shot;
      if (shotLabel && label) shotLabel.textContent = label;
      themePills.forEach(other => {
        const active = other === pill;
        other.classList.toggle('is-active', active);
        other.setAttribute('aria-pressed', String(active));
      });
    });
  });
}