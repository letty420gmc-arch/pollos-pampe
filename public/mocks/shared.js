/* Menu data comes from the live site, so prices match. */
const D = window.PAMPE_DATA, cart = {};
const item = sku => D.items.find(i => i.sku === sku);
const src = i => '../' + i.img;
function add(sku){
  cart[sku] = (cart[sku] || 0) + 1;
  document.dispatchEvent(new Event('cart'));
}
const lines = () => Object.entries(cart).map(([s, n]) => ({ ...item(s), n }));
const total = () => lines().reduce((t, l) => t + l.n * l.price, 0);
const wa = () => `https://wa.me/${D.whatsapp}?text=` + encodeURIComponent(
  'Hola, quiero pedir:\n' + lines().map(l => `${l.n} x ${l.name}`).join('\n') + `\nTotal: ${total()} Bs`);
document.addEventListener('click', e => { const b = e.target.closest('[data-add]'); if (b) add(b.dataset.add); });
document.addEventListener('cart', () => {
  let a = document.querySelector('.send');
  if (!a) { a = document.body.appendChild(document.createElement('a')); a.className = 'send'; a.target = '_blank'; a.rel = 'noopener'; }
  a.href = wa();
  a.innerHTML = `<span>Enviar por WhatsApp (${lines().reduce((t, l) => t + l.n, 0)})</span><span>${total()} Bs</span>`;
});
function take(sku){
  if (!cart[sku]) return;
  if (!--cart[sku]) delete cart[sku];
  document.dispatchEvent(new Event('cart'));
}
document.addEventListener('cart', () => { const a = document.querySelector('.send'); if (a) a.hidden = !total(); });

/* a way back to the list (not shown when the page is framed) */
if (window.top === window) {
  const back = document.body.appendChild(document.createElement('a'));
  back.href = 'index.html'; back.textContent = '← Mockups';
  back.style.cssText = 'position:fixed;left:10px;bottom:78px;z-index:60;background:#fff;color:#0e0b0a;border:3px solid #ffd200;border-radius:99px;padding:7px 14px;font-weight:700;box-shadow:0 6px 16px #0008';
}
