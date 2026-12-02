import { categoryNames, element, loadProducts, money, productCard, productUrl } from '../products.js';
import { actions } from '../shopping.js';
import { change, current } from '../state.js';
import { checkout } from './checkout.js';

const page = document.body.dataset.page;
const content = document.querySelector('#content');
const title = document.querySelector('#page-title');
const specs = [
  ['brand','Бренд'],['category','Категория'],['cpu','Процессор'],['ram','ОЗУ',' ГБ'],
  ['storage','SSD',' ГБ'],['gpu','Видеокарта'],['screenSize','Диагональ','″'],
  ['resolution','Разрешение'],['os','Система'],['weight','Вес',' кг']
];
let rows;
let byId;
function link(text,href,style) {
  const a = element('a',text,style);
  a.href = href;
  return a;
}
function button(text,run,label = text) {
  const b = element('button',text,'soft');
  b.type = 'button';
  b.setAttribute('aria-label',label);
  b.addEventListener('click',run);
  return b;
}
function empty(head,note) {
  const box = element('section',null,'empty-shop');
  box.append(element('h2',head),element('p',note),link('Открыть каталог','./catalog.html','primary'));
  content.replaceChildren(box);
}
function formatted(p,[key,,unit = '']) {
  if (p[key] == null) return 'Не указано';
  if (key === 'category') return categoryNames.get(p[key]);
  if (key === 'price') return money(p.price);
  return (typeof p[key] === 'number' ? p[key].toLocaleString('ru-RU') : p[key]) + unit;
}
function specRow(table,label,values) {
  const row = table.insertRow();
  const heading = element('th',label);
  heading.scope = 'row';
  row.append(heading);
  if (new Set(values).size > 1) row.className = 'different';
  values.forEach(v => row.append(element('td',v)));
}
function product() {
  const p = byId.get(new URLSearchParams(location.search).get('id'));
  if (!p) { empty('Модель не найдена','Выберите ноутбук в каталоге.'); return; }
  title.textContent = p.model;
  document.title = p.model + ' — Контур';
  document.querySelector('meta[property="og:title"]').content = document.title;
  const lead = element('section',null,'product-lead');
  const img = element('img');
  img.src = './assets/svg/showroom.svg';
  img.alt = 'Иллюстрация ноутбука';
  img.width = 640;
  img.height = 490;
  const offer = element('div',null,'offer');
  offer.append(link(categoryNames.get(p.category),'./catalog.html?category='+p.category),element('p','Артикул '+p.sku),element('strong',money(p.price)));
  if (p.oldPrice > p.price) offer.append(element('del',money(p.oldPrice)));
  const summary = [p.cpu && 'Процессор '+p.cpu, p.ram && p.ram+' ГБ оперативной памяти',p.storage && 'SSD на '+p.storage+' ГБ'].filter(Boolean).join(', ');
  if (summary) offer.append(element('p',summary+'.'));
  offer.append(actions(p.id), element('small','Цена проверена '+new Intl.DateTimeFormat('ru-RU',{timeZone:'Asia/Almaty'}).format(new Date(p.checkedAt))),link('Карточка источника',p.sourceUrl));
  lead.append(img,offer);
  const table = element('table',null,'spec-table');
  table.setAttribute('aria-label','Характеристики ноутбука');
  for (const field of specs) specRow(table,field[1],[formatted(p,field)]);
  const similar = rows.filter(x=>x.id !== p.id && x.category === p.category)
    .sort((a,b)=> Math.abs(a.price-p.price) - Math.abs(b.price-p.price)).slice(0,3);
  content.replaceChildren(lead,element('h2','Характеристики'),table);
  if (similar.length) {
    const cards = element('div',null,'cards');
    cards.append(...similar.map(productCard));
    content.append(element('h2','Похожие ноутбуки'),cards);
  }
}
function compare() {
  const models = current().compare.map(id=>byId.get(id)).filter(Boolean);
  if (!models.length) { empty('Пока нечего сравнивать','Нажмите «Сравнить» у двух или трёх моделей.'); return; }
  const container = element('div',null,'table-scroll');
  container.tabIndex = 0;
  container.setAttribute('role','region');
  container.setAttribute('aria-label','Сравнение моделей, таблица с горизонтальной прокруткой');
  const table = element('table',null,'spec-table comparison');
  const header = table.createTHead().insertRow();
  header.append(element('th','Ноутбук'));
  for (const p of models) {
    const th = element('th');
    th.scope = 'col';
    const remove = button('Убрать',()=>change('compare',p.id),'Убрать из сравнения '+p.model);
    remove.dataset.focusKey = p.id;
    th.append(link(p.model,productUrl(p)),remove);
    header.append(th);
  }
  const body = table.createTBody();
  for (const field of [['price','Цена'],...specs]) specRow(body,field[1],models.map(p=>formatted(p,field)));
  container.append(table);
  content.replaceChildren(element('p',models.length === 1 ? 'Добавьте ещё одну модель для сравнения.' : 'Строки с различиями выделены цветом.'),container,link('Выбрать в каталоге','./catalog.html','soft'));
}
function favorites() {
  const models = current().favorite.map(id=>byId.get(id)).filter(Boolean);
  if (!models.length) { empty('В избранном пока пусто','Сохраняйте интересные модели кнопкой «В избранное».'); return; }
  const cards = element('div',null,'cards');
  cards.append(...models.map(productCard));
  content.replaceChildren(cards);
}
function cartLines() {
  return Object.entries(current().cart).filter(([id])=>byId.has(id)).map(([id,qty])=>({product:byId.get(id),qty}));
}
function cart() {
  const lines = cartLines();
  if (!lines.length) { empty('Корзина пока пуста','Добавьте ноутбук из каталога, чтобы оформить заказ.'); return; }
  const order = content.querySelector('.checkout') || checkout(cartLines);
  order.querySelector('.order-preview').replaceChildren();
  const list = element('div',null,'cart-list');
  for (const {product:p,qty} of lines) {
    const row = element('article',null,'cart-row');
    const text = element('div');
    text.append(link(p.model,productUrl(p)),element('small','Арт. '+p.sku+' · '+money(p.price)+' за шт.'));
    const controls = element('div',null,'qty');
    for (const [symbol,delta,label] of [['−',-1,'Уменьшить'],['+',1,'Увеличить']]) {
      const b = button(symbol,()=>change('cart',p.id,delta),label+' количество '+p.model);
      b.dataset.focusKey = p.id+symbol;
      if (delta===1) { controls.append(element('span',qty+' шт.')); b.disabled = qty===99; }
      controls.append(b);
    }
    const remove = button('Удалить',()=>change('cart',p.id,-qty),'Удалить из корзины '+p.model);
    remove.dataset.focusKey = p.id+'remove';
    row.append(text,controls,element('strong',money(qty*p.price)),remove);
    list.append(row);
  }
  list.append(element('h2','Итого за товары: '+money(lines.reduce((sum,line)=>sum+line.qty*line.product.price,0))));
  const grid = element('div',null,'order-grid');
  grid.append(list,order);
  content.replaceChildren(grid);
}

try {
  rows = await loadProducts();
  byId = new Map(rows.map(p=>[p.id,p]));
  const render = {cart,compare,favorites,product}[page];
  render();
  function refresh(kind) {
    if (page === 'product' || (kind && kind !== ({favorites:'favorite',compare:'compare',cart:'cart'})[page])) return;
    const focused = document.activeElement;
    const key = focused?.dataset.focusKey;
    const wasInside = content.contains(focused);
    render();
    if (wasInside && !focused.isConnected) {
      const target = key && [...content.querySelectorAll('[data-focus-key]')].find(node=>node.dataset.focusKey===key);
      (target || content.querySelector('button,a'))?.focus({preventScroll:true});
    }
  }
  window.addEventListener('shoppingchange',e=>refresh(e.detail));
  window.addEventListener('pageshow',e=>{ if (e.persisted) refresh(); });
} catch {
  content.replaceChildren(element('p','Не удалось открыть страницу магазина.'),link('Повторить загрузку',location.href,'primary'));
} finally {
  content.setAttribute('aria-busy','false');
}
