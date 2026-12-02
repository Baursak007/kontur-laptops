const key = 'kontur.shopping.v1';
const validId = id => /^td-\d+$/.test(id);

function decode(raw) {
  let value;
  try { value = JSON.parse(raw); } catch {}
  const ids = list => [...new Set(Array.isArray(list) ? list.filter(validId) : [])];
  const cart = {};
  for (const [id, qty] of Object.entries(value?.cart ?? {})) {
    if (validId(id) && Number.isSafeInteger(qty) && qty > 0) cart[id] = Math.min(99, qty);
  }
  return {cart, favorite: ids(value?.favorite), compare: ids(value?.compare).slice(0,3)};
}

let memory = decode(null);
let persistent = true;
export function current() {
  if (persistent) {
    try { memory = decode(localStorage.getItem(key)); } catch { persistent = false; }
  }
  return memory;
}
export function change(kind, id, delta = 1) {
  if (!validId(id)) return '';
  const state = current();
  let message;
  if (kind === 'cart') {
    const qty = Math.max(0, Math.min(99,(state.cart[id] || 0) + delta));
    if (qty) state.cart[id] = qty;
    else delete state.cart[id];
    message = qty ? 'В корзине: ' + qty + ' шт.' : 'Товар удалён из корзины';
  } else if (kind === 'favorite' || kind === 'compare') {
    const list = state[kind];
    const index = list.indexOf(id);
    if (index >= 0) list.splice(index,1);
    else {
      if (kind === 'compare' && list.length === 3) return 'Можно сравнить до трёх моделей. Уберите одну из сравнения.';
      list.push(id);
    }
    message = kind === 'compare'
      ? (index < 0 ? 'Добавлено в сравнение' : 'Убрано из сравнения')
      : (index < 0 ? 'Добавлено в избранное' : 'Убрано из избранного');
  } else return '';
  try { localStorage.setItem(key, JSON.stringify(state)); } catch { persistent = false; }
  window.dispatchEvent(new CustomEvent('shoppingchange',{detail:kind}));
  return message;
}

window.addEventListener('storage', e => {
  if (e.key === key || e.key === null) window.dispatchEvent(new Event('shoppingchange'));
});
