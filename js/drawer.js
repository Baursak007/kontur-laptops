import { current } from './state.js';
import { element, loadProducts, money, productUrl } from './products.js';

export function installDrawer() {
  const trigger = document.querySelector('.shop-nav a[href="./cart.html"]');
  if (!trigger || typeof HTMLDialogElement === 'undefined') return;
  const panel = element('dialog',null,'drawer');
  panel.id = 'quick-cart';
  panel.setAttribute('aria-labelledby','drawer-title');
  panel.innerHTML = `<div class="drawer-head"><h2 id="drawer-title">Корзина</h2><button class="soft" type="button" aria-label="Закрыть корзину" autofocus>Закрыть</button></div>
  <div class="drawer-items" aria-live="polite"></div><a class="primary drawer-checkout" href="./cart.html">Перейти к оформлению</a>`;
  document.body.append(panel);
  trigger.setAttribute('aria-haspopup','dialog');
  trigger.setAttribute('aria-controls',panel.id);
  const items = panel.querySelector('.drawer-items');
  const checkout = panel.querySelector('.drawer-checkout');
  let products;
  let pending;
  let closing;
  function render() {
    if (!panel.open) return;
    const cart = current().cart;
    const entries = products?.filter(p=>cart[p.id]) || [];
    checkout.hidden = !entries.length;
    if (!Object.keys(cart).length || (products && !entries.length)) {
      const catalog = element('a','Выбрать ноутбук','primary');
      catalog.href='./catalog.html';
      items.replaceChildren(element('p','Корзина пока пуста.'),catalog);
    } else if (!products) {
      items.textContent = 'Загружаем товары…';
      items.setAttribute('aria-busy','true');
      if (!pending) pending = loadProducts().then(rows=>{
        products=rows;
        render();
      }).catch(()=>{
        items.textContent='Не удалось загрузить товары.';
        checkout.hidden=false;
        checkout.textContent='Открыть корзину';
      }).finally(()=>{
        items.removeAttribute('aria-busy');
        pending=null;
      });
    } else {
      let sum = 0;
      const list = element('ul');
      for (const p of entries) {
        const row = element('li');
        const name = element('a',p.model);
        name.href = productUrl(p);
        sum += p.price * cart[p.id];
        row.append(name,element('small',cart[p.id]+' × '+money(p.price)),element('strong',money(cart[p.id]*p.price)));
        list.append(row);
      }
      checkout.textContent='Перейти к оформлению';
      items.replaceChildren(list,element('p','Итого за товары: '+money(sum),'drawer-total'));
    }
  }
  function open() {
    clearTimeout(closing);
    panel.classList.remove('closing');
    if (!panel.open) panel.showModal();
    render();
  }
  function close() {
    if (panel.classList.contains('closing')) return;
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) { panel.close(); return; }
    panel.classList.add('closing');
    closing=setTimeout(()=>{ panel.close(); panel.classList.remove('closing'); },180);
  }
  trigger.addEventListener('click',event=>{
    if (event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
    event.preventDefault();
    open();
  });
  panel.querySelector('button').addEventListener('click',close);
  panel.addEventListener('cancel',event=>{ event.preventDefault(); close(); });
  panel.addEventListener('click',event=>{
    if (event.target===panel && event.clientX<panel.getBoundingClientRect().left) close();
  });
  window.addEventListener('shoppingchange',render);
  window.addEventListener('showcart',open);
}
