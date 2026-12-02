import { loadProducts, discount, productCard } from '../products.js';

const form = document.querySelector('#finder-form');
const screen = form.elements.screenSize;
function display(id, models, emptyText) {
  const section = document.getElementById(id);
  section.replaceChildren(...models.map(productCard));
  if (!models.length) section.textContent = emptyText;
  section.setAttribute('aria-busy', 'false');
}

const submit = form.querySelector('button[type="submit"]');
submit.disabled = true;
submit.textContent = 'Загружаем модели…';
submit.setAttribute('aria-busy','true');
try {
  const rows = await loadProducts();
  const highlights = ['300939','301027','306538'].map(sku=>rows.find(p=>p.sku===sku)).filter(Boolean);
  display('highlights',highlights,'Подборка обновляется.');
  display('offers',rows.filter(p=>discount(p)>0).sort((a,b)=>discount(b)-discount(a)).slice(0,3),'Проверенных скидок пока нет.');
  const count = document.querySelector('#finder-count');
  function refresh() {
    const category = form.elements.category.value;
    const max = Number(form.elements.max.value);
    const pool = rows.filter(p=>(!category || p.category===category) && (!max || p.price<=max));
    const previous = screen.value;
    const sizes = [...new Set(pool.map(p=>p.screenSize).filter(Boolean))].sort((a,b)=>a-b);
    screen.replaceChildren(new Option('Любая диагональ',''),...sizes.map(size=>new Option(size.toLocaleString('ru-RU')+'″',size)));
    if (sizes.includes(Number(previous))) screen.value = previous;
    const matches = pool.filter(p=>!screen.value || p.screenSize===Number(screen.value));
    count.textContent = matches.length ? 'Подходящих моделей: '+matches.length : 'По этим условиям моделей нет. Измените задачу или бюджет.';
  }
  form.addEventListener('change',refresh);
  window.addEventListener('pageshow',refresh);
  refresh();
} catch {
  for (const id of ['highlights','offers']) display(id,[],'Не удалось загрузить модели. Обновите страницу.');
  document.querySelector('#finder-count').textContent='Диагонали не загрузились. Можно продолжить подбор в каталоге.';
} finally {
  submit.disabled=false;
  submit.removeAttribute('aria-busy');
  submit.textContent='Показать ноутбуки';
}
