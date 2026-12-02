import { installDrawer } from './drawer.js';
import { installMotion } from './motion.js';
import { installShopping } from './shopping.js';
import { categories, shop } from './config.js';

const paths = {
  briefcase:'<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M8 7V4h8v3M3 12q9 5 18 0M11 14h2"/>',
  gamepad:'<path d="M8 7h8q4-1 5 8t-5 2l-1-1H9l-1 1q-6 6-5-2T8 7Z"/><path d="M6 12h5m-2.5-2.5v5M16 11h.1m2 2h.1"/>',
  feather:'<path d="M4 21 16 9M6 17Q4 9 12 5t8-1q1 11-7 13Z"/>',
  pen:'<path d="m4 20 3-9 9-8 5 5-9 9-8 3Zm3-9 5 6m2-12 5 5"/>',
  wallet:'<path d="M4 8V6l13-3v5"/><rect x="3" y="8" width="18" height="12" rx="2"/><path d="M21 12h-6v4h6"/>',
  laptop:'<rect x="4" y="4" width="16" height="13" rx="2"/><path d="m4 17-2 3h20l-2-3"/>',
  moon:'<path d="M20 15A8 8 0 0 1 9 4a8.5 8.5 0 1 0 11 11Z"/>',
  sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l2 2m10 10 2 2M5 19l2-2M17 7l2-2"/>'
};
const icon = key => '<svg viewBox="0 0 24 24" aria-hidden="true">' + paths[key] + '</svg>';
const byId = id => document.getElementById(id);
const menu = byId('menu');
const trigger = byId('menuButton');
const theme = byId('theme');
const systemTheme = matchMedia('(prefers-color-scheme: dark)');
document.querySelectorAll('[data-brand]').forEach(node => node.textContent = shop.name);
function renderTheme() {
  const dark = (document.documentElement.dataset.theme || (systemTheme.matches ? 'dark' : 'light')) === 'dark';
  theme.setAttribute('aria-pressed', String(dark));
  theme.innerHTML = icon(dark ? 'sun' : 'moon');
}
renderTheme();
systemTheme.addEventListener('change', renderTheme);
theme.addEventListener('click', () => {
  const next = theme.getAttribute('aria-pressed') === 'true' ? 'light' : 'dark';
  document.documentElement.dataset.theme = next;
  try { localStorage.setItem('kontur.theme', next); } catch {}
  renderTheme();
});
function setMenu(open) {
  trigger.setAttribute('aria-expanded', String(open));
  menu.hidden = !open;
}
trigger.addEventListener('click', () => setMenu(menu.hidden));
document.addEventListener('click', event => {
  if (!event.target.closest('.dropdown')) setMenu(false);
});
document.addEventListener('focusin', event => {
  if (!event.target.closest('.dropdown')) setMenu(false);
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && !menu.hidden) { setMenu(false); trigger.focus(); }
});
function menuLink(label, href, symbol, index) {
  const link = document.createElement('a');
  link.href = href;
  link.innerHTML = icon(symbol) + label;
  link.style.setProperty('--i', index);
  menu.append(link);
}
menuLink('Весь каталог', './catalog.html', 'laptop', 0);
categories.forEach(([id, label, , symbol], index) => {
  const href = './catalog.html?category=' + encodeURIComponent(id);
  menuLink(label, href, symbol, index + 1);
  if (!byId('tiles')) return;
  const tile = document.createElement('a');
  tile.className = 'tile';
  tile.href = href;
  tile.innerHTML = '<span class="symbol">' + icon(symbol) + '</span><strong>' + label + '</strong>';
  byId('tiles').append(tile);
});
function syncHeader() {
  if (scrollY > 48) byId('top').classList.add('compact');
  if (scrollY < 8) byId('top').classList.remove('compact');
}
syncHeader();
window.addEventListener('scroll', syncHeader, { passive: true });

document.querySelectorAll('.shop-nav a').forEach(link => {
  if (new URL(link.href).pathname === location.pathname) link.setAttribute('aria-current', 'page');
});
installShopping();

installDrawer();
installMotion();
const contact = byId('contact-channel');
if (contact && /^\+?[1-9]\d{7,14}$/.test(shop.whatsappOrderNumber || '')) {
  const link = document.createElement('a');
  link.href = 'https://wa.me/' + shop.whatsappOrderNumber.replace(/^\+/,'');
  link.textContent = 'Написать в WhatsApp · ' + shop.whatsappOrderNumber;
  contact.replaceChildren(link);
}
