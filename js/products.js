import { actions } from './shopping.js';
import { categories } from './config.js';

export const categoryNames = new Map(categories.map(([id, label]) => [id, label]));
const tenge = new Intl.NumberFormat('ru-RU');
export const money = value => tenge.format(value) + ' ₸';
export const discount = p => p.oldPrice > p.price ? 1 - p.price / p.oldPrice : 0;
export async function loadProducts() {
  const response = await fetch(new URL('../data/laptops.json', import.meta.url));
  if (!response.ok) throw new Error('Ошибка загрузки каталога');
  return response.json();
}

export function element(tag, text, className) {
  const node = document.createElement(tag);
  if (text != null) node.textContent = text;
  if (className) node.className = className;
  return node;
}

export function productCard(p) {
  const card = element('article', null, 'product');
  const visual = element('a', null, 'product-art');
  visual.href = productUrl(p);
  visual.setAttribute('aria-label', p.model);
  const img = element('img');
  img.src = './assets/svg/showroom.svg';
  img.alt = '';
  img.loading = 'lazy';
  img.width = 640;
  img.height = 490;
  visual.append(img);
  if (discount(p)) visual.append(element('span', '−' + Math.round(discount(p) * 100) + '%', 'sale'));
  const body = element('div', null, 'product-body');
  const title = element('h2');
  const link = element('a', p.model);
  link.href = productUrl(p);
  title.append(link);
  body.append(element('small', categoryNames.get(p.category)), title);
  const specs = [p.screenSize && String(p.screenSize).replace('.', ',') + '″', p.ram && p.ram + ' ГБ ОЗУ', p.storage && 'SSD ' + p.storage + ' ГБ'];
  body.append(element('p', specs.filter(Boolean).join(' · '), 'spec-line'));
  const prices = element('div', null, 'prices');
  prices.append(element('strong', money(p.price)));
  if (discount(p)) prices.append(element('del', money(p.oldPrice)));
  body.append(prices, actions(p.id));
  card.append(visual, body);
  return card;
}

export const productUrl = p => './product.html?id=' + encodeURIComponent(p.id);
