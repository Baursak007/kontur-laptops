import { current, change } from './state.js';

const labels = {
  cart: ['В корзину','✓ В корзине'],
  favorite: ['В избранное','✓ В избранном'],
  compare: ['Сравнить','✓ В сравнении']
};

function update(button, state) {
  const { action, id } = button.dataset;
  const on = action === 'cart' ? !!state.cart[id] : state[action].includes(id);
  button.textContent = labels[action][Number(on)];
  if (action !== 'cart') button.setAttribute('aria-pressed',String(on));
  button.title = action === 'cart' && on ? 'Открыть корзину' : button.textContent;
}

export function actions(id) {
  const group = document.createElement('div');
  group.className = 'shop-actions';
  const state = current();
  for (const action of Object.keys(labels)) {
    const button = document.createElement('button');
    button.type = 'button';
    button.dataset.action = action;
    button.dataset.id = id;
    update(button,state);
    group.append(button);
  }
  return group;
}

export function installShopping() {
  const toast = document.createElement('div');
  toast.className = 'shop-toast';
  toast.setAttribute('role','status');
  document.body.append(toast);
  let timer;
  function refresh(event) {
    const state = current();
    document.querySelectorAll('button[data-action]').forEach(btn => update(btn,state));
    document.querySelectorAll('[data-count]').forEach(badge => {
      const kind = badge.dataset.count;
      const count = kind === 'cart' ? Object.values(state.cart).reduce((a,b)=>a+b,0) : state[kind].length;
      if (event?.type === 'shoppingchange' && Number(badge.textContent) !== count && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
        badge.animate?.([{transform:'scale(1)'},{transform:'scale(1.22)'},{transform:'scale(1)'}],{duration:210});
      }
      badge.textContent = count;
    });
  }
  document.addEventListener('click', event => {
    const button = event.target.closest('button[data-action]');
    if (!button) return;
    const {action,id} = button.dataset;
    if (action === 'cart' && current().cart[id]) {
      if (document.querySelector('#quick-cart')) window.dispatchEvent(new Event('showcart'));
      else location.assign('./cart.html');
      return;
    }
    toast.textContent = change(action,id);
    clearTimeout(timer);
    timer = setTimeout(()=> { toast.textContent=''; },2900);
  });
  window.addEventListener('shoppingchange',refresh);
  window.addEventListener('pageshow',refresh);
  refresh();
}
