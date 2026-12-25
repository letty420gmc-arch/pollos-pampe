/* Pure order logic shared by the page, Pampe AI and the tests. */
(function (root) {
  const D = typeof module !== 'undefined' ? require('./data.js') : root.PAMPE_DATA;

  const item = sku => D.items.find(i => i.sku === sku);

  function add(cart, sku, n = 1) {
    if (!item(sku)) return cart;
    const next = { ...cart, [sku]: Math.max(0, Math.min(50, (cart[sku] || 0) + n)) };
    if (!next[sku]) delete next[sku];
    return next;
  }
  const count = cart => Object.values(cart).reduce((a, b) => a + b, 0);
  const total = cart => Object.entries(cart).reduce((a, [s, q]) => a + (item(s) ? item(s).price * q : 0), 0);

  function km(a, b) {
    const R = 6371, r = Math.PI / 180;
    const h = Math.sin((b.lat - a.lat) * r / 2) ** 2 +
      Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin((b.lng - a.lng) * r / 2) ** 2;
    return 2 * R * Math.asin(Math.sqrt(h));
  }
  /* null means over 5 km: the operator quotes it. */
  const fee = d => { const t = D.fees.find(([max]) => d <= max); return t ? t[1] : null; };
  const nearest = pos => D.branches.map(b => ({ ...b, km: km(pos, b) })).sort((a, b) => a.km - b.km)[0];

  /* Open 10:00 to 01:30, La Paz time (UTC-4, no daylight saving). */
  function isOpen(now = new Date()) {
    const m = (now.getUTCHours() * 60 + now.getUTCMinutes() - 240 + 1440) % 1440;
    return m >= 600 || m < 90;
  }

  /* a pickup or delivery time the kitchen is open for, or empty for "now" */
  const validTime = t => { if (!t) return true; const [h, m] = String(t).split(':').map(Number), x = h * 60 + m; return x >= 600 || x <= 90; };

  const validPhone = p => /^(\+?591)?[67]\d{7}$/.test(String(p).replace(/[\s()-]/g, ''));

  function problems(cart, o) {
    const p = [];
    if (!count(cart)) p.push('cart');
    if (!D.branches.some(b => b.id === o.branch)) p.push('branch');
    if (!String(o.name || '').trim()) p.push('name');
    if (!validPhone(o.phone || '')) p.push('phone');
    if (o.mode === 'delivery' && !String(o.address || '').trim() && !o.pos) p.push('address');
    if (!validTime(o.when)) p.push('when');
    return p;
  }

  /* The message goes to the kitchen, so it is always written in Spanish. */
  function orderText(cart, o) {
    const lines = Object.entries(cart).map(([s, q]) => `• ${q} x ${item(s).name} = ${item(s).price * q} Bs`);
    const out = ['¡Hola Pampeño! Quiero hacer un pedido:', '', ...lines, '', `Total productos: ${total(cart)} Bs`, '',
      o.mode === 'delivery' ? 'Entrega: envío a domicilio' : 'Entrega: paso a recoger',
      `Sucursal: ${o.branch}${o.pos && nearest(o.pos).id === o.branch ? ` (la más cercana al cliente, ${km(o.pos, nearest(o.pos)).toFixed(1)} km)` : ''}`,
      `Hora: ${o.when || 'lo antes posible'}`, `Nombre: ${o.name.trim()}`, `Celular: ${o.phone.trim()}`];
    if (o.mode === 'delivery') {
      if (o.address && o.address.trim()) out.push(`Dirección: ${o.address.trim()}`);
      if (o.pos) {
        const b = D.branches.find(x => x.id === o.branch), d = km(o.pos, b), f = fee(d);
        out.push(`Ubicación: https://maps.google.com/?q=${o.pos.lat.toFixed(6)},${o.pos.lng.toFixed(6)}`);
        out.push(f === null ? `Envío: a cotizar (${d.toFixed(1)} km en línea recta)` : `Envío referencial: ${f} Bs (${d.toFixed(1)} km en línea recta)`);
      }
    }
    if (o.notes && o.notes.trim()) out.push(`Notas: ${o.notes.trim()}`);
    return out.join('\n');
  }
  const waLink = text => `https://wa.me/${D.whatsapp}?text=${encodeURIComponent(text)}`;

  const api = { D, item, add, count, total, km, fee, nearest, isOpen, validPhone, validTime, problems, orderText, waLink };
  if (typeof module !== 'undefined') module.exports = api; else root.PampeCore = api;
})(this);
