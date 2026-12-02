import { categoryNames, discount, element, loadProducts, money, productCard } from '../products.js';

const form = document.querySelector('#controls');
const $ = selector => document.querySelector(selector);
const input = name => form.elements.namedItem(name);
const facets = [
  ['category', 'Категория'], ['brand', 'Бренд'], ['cpu', 'Процессор'],
  ['ram', 'Оперативная память'], ['storage', 'Накопитель SSD'],
  ['gpu', 'Видеокарта'], ['screenSize', 'Диагональ экрана'], ['os', 'Операционная система']
];
const pageSize = 20;
const collator = new Intl.Collator('ru', {numeric: true, sensitivity: 'base'});
const normalize = text => String(text).toLowerCase().replaceAll('ё','е').trim();
const index = new Map();
let products = [];
let active = -1;
let options = [];
let typingField = null;
const controls = ['q','min','max','sort', ...facets.map(([key]) => key)];

function facetLabel(key, value) {
  if (value === 'unknown') return 'Не указано';
  if (key === 'category') return categoryNames.get(value);
  if (key === 'screenSize') return String(value).replace('.', ',') + '″';
  if (key === 'ram' || key === 'storage') return value + ' ГБ';
  return value;
}

function buildFilters() {
  for (const [key, title] of facets) {
    const label = element('label', title);
    const select = element('select');
    select.name = key;
    select.add(new Option('Все', ''));
    const values = [...new Set(products.map(p => p[key]))];
    values.sort((a,b) => a == null ? 1 : b == null ? -1 : collator.compare(facetLabel(key,a), facetLabel(key,b)));
    for (const value of values) select.add(new Option(facetLabel(key, value ?? 'unknown'), value ?? 'unknown'));
    label.append(select);
    $('#facets').append(label);
  }
}

function queryMatches(p) {
  const terms = normalize(input('q').value).split(/\s+/);
  return terms.every(term => index.get(p.id).includes(term));
}
function matches(p) {
  return input('min').validity.valid && input('max').validity.valid
    && (!input('min').value || p.price >= Number(input('min').value))
    && (!input('max').value || p.price <= Number(input('max').value))
    && facets.every(([key]) => !input(key).value || input(key).value === String(p[key] ?? 'unknown'))
    && queryMatches(p);
}

function catalogUrl(page) {
  const url = new URL(location.href);
  url.search = '';
  for (const name of controls) {
    const value = input(name).value.trim();
    if (value) url.searchParams.set(name, value);
  }
  if (page > 1) url.searchParams.set('page', page);
  return url;
}

function closeSuggestions() {
  active = -1;
  options = [];
  $('#suggestions').hidden = true;
  input('q').setAttribute('aria-expanded','false');
  input('q').removeAttribute('aria-activedescendant');
}

function suggest(rows) {
  closeSuggestions();
  if (!input('q').value.trim()) return;
  options = rows.slice(0,5);
  $('#suggestions').replaceChildren(...options.map((p,i) => {
    const opt = element('li', null);
    opt.id = 'suggest-' + i;
    opt.dataset.index = i;
    opt.setAttribute('role','option');
    opt.setAttribute('aria-selected','false');
    opt.append(element('span',p.model),element('small',money(p.price)));
    return opt;
  }));
  $('#suggestions').hidden = !options.length;
  input('q').setAttribute('aria-expanded',String(!!options.length));
}

function render(requestedPage = 1, mode = 'pushState', showSuggestions = false) {
  const rows = products.filter(matches);
  const sorts = {
    'price-asc': (a,b) => a.price - b.price,
    'price-desc': (a,b) => b.price - a.price,
    name: (a,b) => collator.compare(a.model,b.model),
    discount: (a,b) => discount(b) - discount(a)
  };
  if (sorts[input('sort').value]) rows.sort(sorts[input('sort').value]);
  const pages = Math.ceil(rows.length / pageSize);
  const page = Math.max(1,Math.min(Number.isSafeInteger(requestedPage) ? requestedPage : 1,pages));
  const start = (page - 1) * pageSize;
  const end = Math.min(start + pageSize,rows.length);
  $('#total').textContent = rows.length ? 'Показано ' + (start + 1) + '–' + end + ' из ' + rows.length : 'Найдено моделей: 0';
  $('#cards').replaceChildren(...rows.slice(start,end).map(productCard));
  $('#cards').setAttribute('aria-busy','false');
  $('#message').hidden = !!rows.length;
  if (!rows.length) {
    const invalidPrice = !input('min').validity.valid || !input('max').validity.valid;
    const priceError = input('min').value && input('max').value && Number(input('min').value) > Number(input('max').value);
    const reset = element('button','Сбросить фильтры','clear');
    reset.type = 'button';
    $('#message').replaceChildren(element('h2',invalidPrice || priceError ? 'Проверьте диапазон цен' : 'Моделей не найдено'),element('p',invalidPrice ? 'Введите цену в целых тенге, от нуля.' : priceError ? 'Минимальная цена выше максимальной.' : 'Попробуйте изменить запрос или снять фильтр.'),reset);
  }
  $('#pages').replaceChildren();
  for (let n=1; pages>1 && n<=pages; n++) {
    const link = element('a',String(n));
    link.href = catalogUrl(n);
    link.dataset.page = n;
    link.setAttribute('aria-label','Страница ' + n);
    if (n === page) link.setAttribute('aria-current','page');
    $('#pages').append(link);
  }
  const url = catalogUrl(page);
  if (url.href !== location.href) history[mode](null,'',url);
  if (showSuggestions) suggest(rows);
  else closeSuggestions();
}

function restore() {
  const params = new URLSearchParams(location.search);
  for (const name of controls) input(name).value = params.get(name) ?? '';
  typingField = null;
  render(Number(params.get('page')), 'replaceState');
}

function choose(i) {
  if (!options[i]) return;
  input('q').value = options[i].sku;
  typingField = null;
  render();
  input('q').focus();
  closeSuggestions();
}

function bind() {
  form.addEventListener('submit', e => { e.preventDefault(); render(); });
  form.addEventListener('change', e => {
    if (e.target.tagName === 'SELECT') { typingField = null; render(); }
  });
  form.addEventListener('input', e => {
    if (!['q','min','max'].includes(e.target.name)) return;
    render(1,typingField === e.target ? 'replaceState' : 'pushState',e.target.name==='q');
    typingField = e.target;
  });
  form.addEventListener('click', e => {
    if (e.target.closest('.clear')) {
      form.reset(); typingField = null; render(); input('q').focus();
    }
    const link = e.target.closest('[data-page]');
    if (link && !e.ctrlKey && !e.metaKey && !e.shiftKey && !e.altKey) {
      e.preventDefault(); typingField = null; render(Number(link.dataset.page));
      $('#total').tabIndex = -1;
      $('#total').focus();
      $('#total').scrollIntoView({block:'start'});
    }
  });
  input('q').addEventListener('focus', () => suggest(products.filter(matches)));
  input('q').addEventListener('blur', closeSuggestions);
  form.addEventListener('focusout', () => { typingField = null; });
  $('#suggestions').addEventListener('mousedown', e => e.preventDefault());
  $('#suggestions').addEventListener('click', e => {
    const item = e.target.closest('[data-index]');
    if (item) choose(Number(item.dataset.index));
  });
  input('q').addEventListener('keydown', e => {
    if (e.key==='Escape' && options.length) { e.preventDefault(); closeSuggestions(); return; }
    if (e.key === 'Enter') {
      e.preventDefault();
      if (active >= 0) choose(active);
      else render();
      return;
    }
    if (!['ArrowDown','ArrowUp'].includes(e.key)) return;
    if (!options.length) suggest(products.filter(matches));
    if (!options.length) return;
    e.preventDefault();
    active = active<0 ? (e.key==='ArrowDown' ? 0 : options.length-1) : (active+(e.key==='ArrowDown'?1:-1)+options.length)%options.length;
    [...$('#suggestions').children].forEach((li,i)=>li.setAttribute('aria-selected',String(i===active)));
    input('q').setAttribute('aria-activedescendant','suggest-'+active);
  });
  window.addEventListener('popstate',restore);
}

const wide = matchMedia('(min-width: 62rem)');
function layout() { $('#filters').open = wide.matches; }
wide.addEventListener('change',layout);
layout();
try {
  products = await loadProducts();
  for (const p of products) index.set(p.id,normalize([p.model,p.brand,p.sku,p.cpu,p.gpu,p.os,categoryNames.get(p.category),p.ram+' ГБ',p.storage+' ГБ',p.screenSize+'″'].join(' ')));
  buildFilters();
  restore();
  bind();
} catch {
  $('#total').textContent = 'Не удалось загрузить каталог.';
  $('#cards').replaceChildren();
  $('#cards').setAttribute('aria-busy','false');
  const retry = element('a','Повторить загрузку','primary');
  retry.href = location.href;
  $('#message').hidden = false;
  $('#message').replaceChildren(retry);
}
