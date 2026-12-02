import { shop } from '../config.js';
import { element, money } from '../products.js';

export function orderText(lines, customer) {
  const total = lines.reduce((sum,{product,qty}) => sum + product.price * qty,0);
  return [
    'Заказ в магазин «' + shop.name + '», ' + shop.city,
    ...lines.map(({product:p,qty}) => p.model + ' (арт. ' + p.sku + ') — ' + qty + ' × ' + money(p.price) + ' = ' + money(p.price * qty)),
    'Итого за товары: ' + money(total), '',
    'Имя: ' + customer.name, 'Телефон: ' + customer.phone,
    customer.method === 'pickup' ? 'Самовывоз в Астане' : 'Доставка в Астане: ' + customer.address
  ].join('\n');
}
export function checkout(getLines) {
  const form = element('form',null,'checkout');
  form.innerHTML = `<h2>Оформление заказа</h2>
  <label>Имя<input name="name" autocomplete="given-name" maxlength="80" required></label>
  <label>Телефон<input name="phone" autocomplete="tel" type="tel" placeholder="+7 700 123 45 67" maxlength="25" required></label>
  <fieldset><legend>Как получить заказ</legend>
    <label><input type="radio" name="method" value="pickup" checked> Самовывоз</label>
    <label><input type="radio" name="method" value="delivery"> Доставка</label>
  </fieldset>
  <label hidden>Адрес доставки в Астане<input name="address" autocomplete="street-address" maxlength="240" disabled></label>
  <button type="submit" class="primary">Подготовить заказ</button>
  <div class="order-preview" role="status"></div>`;
  const controls = form.elements;
  const address = controls.namedItem('address');
  const preview = form.querySelector('.order-preview');
  form.addEventListener('input', () => {
    const delivery = controls.namedItem('method').value === 'delivery';
    address.parentElement.hidden = !delivery;
    address.disabled = !delivery;
    address.required = delivery;
    for (const field of [controls.namedItem('name'),controls.namedItem('phone'),address]) field.setCustomValidity('');
    preview.replaceChildren();
  });
  form.addEventListener('submit', e => {
    e.preventDefault();
    const lines = getLines();
    if (!lines.length) return;
    const customer = Object.fromEntries(new FormData(form));
    customer.name = customer.name.trim();
    customer.address = customer.address?.trim();
    const phone = customer.phone.replace(/[\s()-]/g,'');
    const validPhone = /^(?:\+7|7|8)\d{10}$/.test(phone);
    controls.namedItem('phone').setCustomValidity(validPhone ? '' : 'Введите номер из 11 цифр, начиная с +7, 7 или 8.');
    controls.namedItem('name').setCustomValidity(customer.name ? '' : 'Введите имя.');
    address.setCustomValidity(address.required && !customer.address ? 'Введите адрес доставки.' : '');
    if (!form.reportValidity()) return;
    customer.phone = '+7' + phone.slice(-10);
    const text = orderText(lines,customer);
    const message = element('pre',text);
    preview.replaceChildren(element('h3','Сообщение для WhatsApp'),message);
    if (/^\+?[1-9]\d{7,14}$/.test(shop.whatsappOrderNumber || '')) {
      const link = element('a','Открыть WhatsApp','primary');
      link.href = 'https://wa.me/' + shop.whatsappOrderNumber.replace(/^\+/,'') + '?text=' + encodeURIComponent(text);
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      preview.append(link);
    } else {
      preview.append(element('p','Демонстрационный заказ. Номер магазина для отправки пока не подключён.'));
    }
  });
  return form;
}
