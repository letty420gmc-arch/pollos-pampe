/* Pampe AI: the receptionist's brain. Rule based, runs in the browser, no key needed.
   The page passes a `shop` (cart, order fields, send) and gets back {text, chips, link, unknown}. */
(function (root) {
  const C = typeof module !== 'undefined' ? require('./core.js') : root.PampeCore;
  const D = C.D;
  const norm = s => String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9½+ ]/g, ' ').replace(/\s+/g, ' ').trim();

  /* Longer, more specific names first so "doble burger" wins over "burger". */
  const ALIASES = [
    ['TRIPLE_BURGER', ['triple burger', 'triple hamburguesa', 'hamburguesa triple', 'burger triple']],
    ['DOBLE_BURGER', ['doble burger', 'doble hamburguesa', 'hamburguesa doble', 'burger doble', 'double burger']],
    ['CARNE_PICADA', ['carne picada']],
    ['BURGER', ['burger', 'burgers', 'hamburguesa', 'hamburguesas']],
    ['SALCHITRAGON', ['salchitragon', 'salchi tragon']],
    ['SALCHIPOLLO', ['salchipollo', 'salchi pollo', 'salchipollos']],
    ['SALCHIPAPA', ['salchipapa', 'salchipapas', 'salchi papa']],
    ['SALCHIMIX', ['salchimix', 'salchi mix']],
    ['TRIPLE', ['triple presa', 'tres presas', '3 presas', 'three pieces']],
    ['CUARTO_ALA', ['cuarto ala', 'cuarto pecho', 'cuarto de pecho', 'cuarto de ala']],
    ['CUARTO_PIERNA', ['cuarto pierna', 'cuarto contra', 'cuarto de pierna', 'quarter']],
    ['ECO_ALA', ['economico ala', 'economico pecho', 'economico de pecho', 'economico de ala']],
    ['ECO_PIERNA', ['economico pierna', 'economico contra', 'economico de pierna']],
    ['ENTERO', ['pollo entero', 'entero', 'whole chicken', 'pollo completo']],
    ['LOMITO_SAND', ['sandwich de lomito', 'sandwich']],
    ['LOMITO_PLATO', ['lomito al plato', 'lomito']],
    ['P_PAPA', ['porcion de papas', 'porcion de papa', 'porcion papa', 'papas fritas', 'papas', 'fries']],
    ['P_ARROZ', ['porcion de arroz', 'arroz', 'rice']],
    ['P_PLATANO', ['porcion de platano', 'platano', 'plantain']]
  ];
  /* Plurals to singular, so "3 doble burgers" and "hamburguesas dobles" match the menu names. */
  const SINGULAR = { burgers: 'burger', hamburguesas: 'hamburguesa', dobles: 'doble', triples: 'triple', cuartos: 'cuarto', economicos: 'economico', salchipapas: 'salchipapa', salchipollos: 'salchipollo', enteros: 'entero', pollos: 'pollo', lomitos: 'lomito', sandwiches: 'sandwich', porciones: 'porcion', quarters: 'quarter', chickens: 'chicken' };
  const singular = s => norm(s).split(' ').map(w => SINGULAR[w] || w).join(' ');
  const badQuantity = s => /(^|\s)-\s?\d/.test(s) || (String(s).match(/\d+/g) || []).some(d => Number(d) > 20 && Number(d) < 1000000) && findItems(s).length > 0;
  const DRINKS = /coca|gaseosa|refresco|bebida|soda|fanta|sprite|jugo|agua|cerveza|drink|coke/;
  const NUM = { un: 1, una: 1, uno: 1, one: 1, a: 1, dos: 2, two: 2, tres: 3, three: 3, cuatro: 4, four: 4, cinco: 5, five: 5, seis: 6, six: 6, siete: 7, seven: 7, ocho: 8, eight: 8, nueve: 9, nine: 9, diez: 10, ten: 10 };

  function findItems(text) {
    let t = ' ' + singular(text) + ' ';
    const found = [];
    for (const [sku, names] of ALIASES) {
      for (const name of names) {
        const re = new RegExp(`(?: (\\d+|${Object.keys(NUM).join('|')}))? ${name}(?= )`);
        const m = t.match(re);
        if (!m) continue;
        const n = m[1] ? (NUM[m[1]] || Number(m[1])) : 1;
        if (n > 0) found.push({ sku, n });
        t = t.replace(m[0], ' ');
        break;
      }
    }
    return found;
  }

  const S = {
    es: {
      hi: '¡Hola, broder! Soy Pampe AI, tu recepcionista. Puedo recomendarte, armar tu pedido y dejarlo listo para WhatsApp. ¿Qué se te antoja?',
      c_rec: 'Recomendame algo', c_order: 'Quiero pedir', c_deals: 'Lo más barato', c_places: 'Sucursales', c_hours: 'Horario', c_cart: 'Ver mi pedido', c_done: 'Finalizar pedido', c_more: 'Agregar más', c_cancel: 'Cancelar', c_human: 'Hablar con una persona', c_near: '📍 La más cercana',
      who: '¿Para cuántas personas?', one: 'Para 1', two: 'Para 2', family: 'Familia (4+)', chicken: 'Elegí un plato o escribilo, por ejemplo "2 salchipollos y 1 pollo entero".',
      rec1: 'Para vos solo, el Cuarto ala-pecho (30 Bs) o el Salchitragón (40 Bs) si venís con hambre.', rec2: 'Para dos, el Salchimix (92 Bs) es la bandeja para compartir.', rec4: 'Para la familia, el Pollo entero (105 Bs): 8 presas con arroz, papas, plátano y salsas.',
      added: l => `Listo, agregué ${l}.`, total: t => `Vas en ${t} Bs.`, empty: 'Tu pedido está vacío todavía.', cart: (l, t) => `Tu pedido:\n${l}\nTotal productos: ${t} Bs`,
      deals: 'Lo más económico:\n• Económico pierna-contra 16 Bs\n• Económico ala-pecho 18 Bs\n• Salchipapa 18 Bs',
      hours: o => `Atendemos todos los días de 10:00 a 01:30. Ahora estamos ${o ? 'abiertos' : 'cerrados'}.`,
      places: () => 'Estamos en:\n' + D.branches.map(b => '• ' + b.name).join('\n'),
      fees: 'Envío referencial: 10 Bs hasta 1 km, 12 Bs hasta 2, 15 Bs hasta 3, 18 Bs hasta 4 y 20 Bs hasta 5 km. Más lejos lo cotiza el operador. Llega en 20 a 40 minutos.',
      pay: 'Si recogés, pagás en caja. Si es envío, el delivery te contacta para el costo de la carrera y coordinan el pago. En esta web no se cobra nada.',
      allergy: 'Sobre ingredientes y alergias no tengo información confiable. Por favor preguntá directo al equipo antes de pedir.',
      human: 'Te paso con el equipo por WhatsApp:', open_wa: 'Abrir WhatsApp',
      mode: '¿Envío a domicilio o pasás a recoger?', delivery: 'Envío a domicilio', pickup: 'Paso a recoger',
      branch: '¿En qué sucursal?', name: '¿A nombre de quién?', phone: '¿Tu número de celular?', badphone: 'Ese número no parece un celular boliviano. Son 8 dígitos y empieza con 6 o 7.',
      address: '¿Cuál es la dirección? Incluí una referencia.', closed: 'Ojo: ahora estamos cerrados (10:00 a 01:30). Podés dejar el pedido escrito igual.',
      confirm: s => `Revisá tu pedido:\n\n${s}\n\n¿Lo dejamos listo?`, yes: 'Sí, enviar', change: 'Cambiar datos',
      sent: 'Tocá el botón, y en WhatsApp apretá enviar. El pedido recién llega cuando lo mandás.', send_wa: 'Enviar por WhatsApp',
      cancelled: 'Dale, paré el pedido. Tus productos siguen guardados.', thanks: '¡A vos, broder! Buen provecho.',
      qty: 'Decime una cantidad entre 1 y 20. Para pedidos más grandes hablá con el equipo.', drinks: 'Las bebidas no están en la carta online: pedilas en caja o ponelas en las notas.', which: '¿Cuál preferís?',
      unknown: 'No te entendí bien. Probá con un plato ("2 burgers"), o tocá una opción.'
    },
    en: {
      hi: "Hi! I'm Pampe AI, your receptionist. I can recommend dishes, build your order and get it ready for WhatsApp. What are you craving?",
      c_rec: 'Recommend something', c_order: 'I want to order', c_deals: 'Best value', c_places: 'Branches', c_hours: 'Hours', c_cart: 'View my order', c_done: 'Check out', c_more: 'Add more', c_cancel: 'Cancel', c_human: 'Talk to a person', c_near: '📍 Closest to me',
      who: 'How many people?', one: 'Just me', two: 'For 2', family: 'Family (4+)', chicken: 'Pick a dish or type it, for example "2 salchipollos and 1 whole chicken".',
      rec1: 'Just you: the Cuarto ala-pecho (30 Bs), or the Salchitragón (40 Bs) if you are very hungry.', rec2: 'For two, the Salchimix (92 Bs) is the sharing tray.', rec4: 'For the family: Pollo entero (105 Bs), 8 pieces with rice, fries, plantain and sauces.',
      added: l => `Done, I added ${l}.`, total: t => `You are at ${t} Bs.`, empty: 'Your order is still empty.', cart: (l, t) => `Your order:\n${l}\nItems total: ${t} Bs`,
      deals: 'Best value:\n• Económico leg 16 Bs\n• Económico breast 18 Bs\n• Salchipapa 18 Bs',
      hours: o => `Open every day 10:00 to 01:30 (Bolivia time). Right now we are ${o ? 'open' : 'closed'}.`,
      places: () => 'You can find us at:\n' + D.branches.map(b => '• ' + b.name).join('\n'),
      fees: 'Estimated delivery: 10 Bs up to 1 km, 12 up to 2, 15 up to 3, 18 up to 4 and 20 up to 5 km. Further is quoted by the operator. It arrives in 20 to 40 minutes.',
      pay: 'For pickup you pay at the counter. For delivery, the courier contacts you about the ride cost and payment. Nothing is charged on this site.',
      allergy: "I don't have reliable ingredient or allergy information. Please ask the team directly before ordering.",
      human: 'Reach the team on WhatsApp:', open_wa: 'Open WhatsApp',
      mode: 'Delivery or pickup?', delivery: 'Delivery', pickup: 'Pickup',
      branch: 'Which branch?', name: 'Name for the order?', phone: 'Your mobile number?', badphone: 'That does not look like a Bolivian mobile: 8 digits starting with 6 or 7.',
      address: 'What is the address? Add a landmark.', closed: 'Heads up: we are closed right now (10:00 to 01:30). You can still write up the order.',
      confirm: s => `Check your order:\n\n${s}\n\nShall I get it ready?`, yes: 'Yes, send it', change: 'Change details',
      sent: 'Tap the button, then press send in WhatsApp. The order only arrives once you send it.', send_wa: 'Send on WhatsApp',
      cancelled: 'Okay, I stopped the checkout. Your items are still saved.', thanks: 'You are welcome. Enjoy!',
      qty: 'Give me a quantity from 1 to 20. For bigger orders, talk to the team.', drinks: 'Drinks are not on the online menu: ask at the counter or add them in the notes.', which: 'Which one would you like?',
      unknown: 'I did not get that. Try a dish ("2 burgers") or tap an option.'
    }
  };

  function create(shop) {
    let step = null;
    const t = () => S[shop.lang() === 'en' ? 'en' : 'es'];
    const chip = (label, value) => ({ label, value: value || label });
    const menuChips = () => {
      const x = t();
      return C.count(shop.cart()) ? [chip(x.c_done, '/done'), chip(x.c_more, '/order'), chip(x.c_cart, '/cart'), chip(x.c_human, '/human')]
        : [chip(x.c_rec, '/rec'), chip(x.c_order, '/order'), chip(x.c_deals, '/deals'), chip(x.c_places, '/places'), chip(x.c_hours, '/hours')];
    };
    const say = (text, chips, extra) => ({ text, chips: chips || menuChips(), ...extra });
    const list = () => Object.entries(shop.cart()).map(([s, q]) => `• ${q} x ${C.item(s).name} (${C.item(s).price * q} Bs)`).join('\n');

    function ask(next, prefix) {
      const x = t(), o = shop.order(), cancel = chip(x.c_cancel, '/cancel');
      step = next;
      const p = prefix ? prefix + '\n\n' : '';
      if (next === 'mode') return say(p + x.mode, [chip(x.delivery, '/m delivery'), chip(x.pickup, '/m pickup'), cancel]);
      if (next === 'branch') return say(p + x.branch, [chip(x.c_near, '/near'), ...D.branches.map((b, i) => chip(b.name, '/b ' + i)), cancel]);
      if (next === 'name') return say(p + x.name, [...(o.name ? [chip(o.name)] : []), cancel]);
      if (next === 'phone') return say(p + x.phone, [...(o.phone ? [chip(o.phone)] : []), cancel]);
      if (next === 'address') return say(p + x.address, [...(o.address ? [chip(o.address)] : []), cancel]);
      const where = o.mode === 'delivery' ? `${x.delivery}: ${o.address || 'GPS'}` : x.pickup;
      const sum = `${list()}\n${C.total(shop.cart())} Bs\n\n${where}\n${C.D.branches.find(b => b.id === o.branch).name}\n${o.name}, ${o.phone}`;
      return say(p + x.confirm(sum), [chip(x.yes, '/yes'), chip(x.change, '/change'), cancel]);
    }

    function checkout() {
      if (!C.count(shop.cart())) return say(t().empty + ' ' + t().chicken, orderChips());
      return ask('mode', C.isOpen(shop.now()) ? '' : t().closed);
    }
    const orderChips = () => ['CUARTO_ALA', 'SALCHIPOLLO', 'ENTERO', 'SALCHIMIX', 'BURGER', 'ECO_PIERNA'].map(s => chip(`${C.item(s).name} ${C.item(s).price} Bs`, '/add ' + s));

    function addAll(found) {
      for (const f of found) shop.add(f.sku, f.n);
      const l = found.map(f => `${f.n} x ${C.item(f.sku).name}`).join(', ');
      return say(`${t().added(l)} ${t().total(C.total(shop.cart()))}`);
    }

    /* Questions that can interrupt a checkout at any step. */
    function faq(n) {
      const x = t();
      if (/alerg|allerg|gluten|lactos|vegan|vegetar|ingredient/.test(n)) return x.allergy;
      if (/horario|abiert|cierran|abren|que hora|\bopen\b|hours|close/.test(n)) return x.hours(C.isOpen(shop.now()));
      if (/cuanto (sale|cuesta|es) el envio|envio cuesta|costo de envio|delivery (cost|fee)|cuanto (sale|cobran) .*envio/.test(n)) return x.fees;
      if (/\bpagar?\b|\bpago\b|tarjeta|\bqr\b|efectivo|\bpay\b|card|cash/.test(n)) return x.pay;
      if (/sucursal|direccion de|donde (estan|queda)|ubicacion|branch|where/.test(n)) return x.places();
      return null;
    }

    function handle(input) {
      const x = t(), raw = String(input).trim().slice(0, 300), n = norm(raw), o = shop.order();
      const [cmd, arg] = raw.startsWith('/') ? raw.slice(1).split(' ') : [null, null];

      if (cmd === 'cancel' || /^(cancelar|cancel|salir)$/.test(n)) { step = null; return say(x.cancelled); }
      if (cmd === 'human' || /hablar con|\bhumano\b|\bhuman\b|real person|operador|reclamo|queja|complaint/.test(n)) { step = null; return say(x.human, menuChips(), { link: { href: C.waLink('¡Hola Pampeño! Necesito ayuda.'), label: x.open_wa } }); }
      if (cmd === 'add') return addAll([{ sku: arg, n: 1 }]);

      if (step !== 'address' && (cmd === 'cart' || /mi pedido|ver pedido|carrito|my order|\bcart\b/.test(n))) return C.count(shop.cart()) ? say(x.cart(list(), C.total(shop.cart()))) : say(x.empty);
      if (step !== 'address' && /\b(quita|quitar|borra|borrar|vaciar|saca|sacar|remove|clear)/.test(n)) {
        const gone = findItems(raw);
        (gone.length ? gone.map(f => f.sku) : /todo|all|vaciar/.test(n) ? Object.keys(shop.cart()) : []).forEach(s => shop.add(s, -99));
        step = null;
        return say(C.count(shop.cart()) ? x.cart(list(), C.total(shop.cart())) : x.empty);
      }
      if (step) {
        if (!C.count(shop.cart())) { step = null; return say(x.empty); }
        const branchNamed = step === 'branch' && D.branches.some(b => n.includes(norm(b.name)));
        const q = !cmd && !branchNamed && faq(n);
        if (q && !(step === 'address' && !/\?/.test(raw))) return ask(step, q);
        if (step === 'mode') {
          const m = cmd === 'm' ? arg : /envio|domicilio|delivery|llev/.test(n) ? 'delivery' : /recog|retiro|paso|pick/.test(n) ? 'pickup' : null;
          if (!m) return ask('mode');
          shop.set({ mode: m }); return ask('branch');
        }
        if (step === 'branch') {
          const b = cmd === 'b' ? D.branches[Number(arg)] : n.length > 3 && D.branches.find(b => n.includes(norm(b.name)) || norm(b.name + ' ' + b.full).includes(n));
          if (!b) return ask('branch');
          shop.set({ branch: b.id }); return ask('name');
        }
        if (step === 'name') { if (!n || cmd) return ask('name'); shop.set({ name: raw.slice(0, 60) }); return ask('phone'); }
        if (step === 'phone') {
          if (!C.validPhone(raw)) return ask('phone', x.badphone);
          shop.set({ phone: raw }); return ask(o.mode === 'delivery' ? 'address' : 'confirm');
        }
        if (step === 'address') { if (n.length < 5 || cmd) return ask('address'); shop.set({ address: raw }); return ask('confirm'); }
        if (step === 'confirm') {
          if (cmd === 'change' || /cambiar|change|^no\b/.test(n)) return ask('mode');
          if (cmd === 'yes' || /^(si|yes|dale|ok|listo|confirmo)\b/.test(n)) {
            const current = shop.order();
            if (C.problems(shop.cart(), current).length) return ask('mode');
            step = null;
            return say(x.sent, menuChips(), { link: { href: C.waLink(C.orderText(shop.cart(), current)), label: x.send_wa } });
          }
          const extra = findItems(raw);
          if (extra.length) { extra.forEach(f => shop.add(f.sku, f.n)); return ask('confirm'); }
          return ask('confirm');
        }
      }

      if (!cmd && step !== 'address' && badQuantity(raw)) return say(x.qty);
      if (cmd === 'done' || (C.count(shop.cart()) && /^(quiero )?(pedir|ordenar|order)$/.test(n)) || /finalizar|confirmar|check ?out|terminar|eso es todo|enviar pedido/.test(n)) return checkout();
      const found = findItems(raw);
      const asksPrice = /cuanto|precio|cuesta|vale|how much|price/.test(n);
      if (found.length && asksPrice) return say(found.map(f => { const i = C.item(f.sku); return `${i.name}: ${i.price} Bs`; }).join('\n'), [...found.map(f => chip('+ ' + C.item(f.sku).name, '/add ' + f.sku)), ...menuChips()]);
      const q = faq(n);
      if (q) return say(q);
      if (found.length) { const r = addAll(found); return DRINKS.test(n) ? { ...r, text: r.text + '\n' + x.drinks } : r; }
      if (DRINKS.test(n)) return say(x.drinks);
      for (const [word, skus] of [['economico', ['ECO_PIERNA', 'ECO_ALA']], ['cuarto', ['CUARTO_PIERNA', 'CUARTO_ALA']], ['quarter', ['CUARTO_PIERNA', 'CUARTO_ALA']]]) {
        if (singular(raw).split(' ').includes(word)) return say(x.which, skus.map(s => chip(`${C.item(s).name} ${C.item(s).price} Bs`, '/add ' + s)));
      }
      if (cmd === 'order' || /quiero pedir|\bpedir\b|ordenar|order|hungry|hambre|pollo|chicken|carta|menu/.test(n)) return say(x.chicken, orderChips());
      if (cmd === 'rec' || /recomend|sugier|recommend|suggest|que hay|personas|people|familia|family/.test(n)) return say(x.who, [chip(x.one, '/p 1'), chip(x.two, '/p 2'), chip(x.family, '/p 4')]);
      if (cmd === 'p') {
        const [text, sku] = arg === '1' ? [x.rec1, 'CUARTO_ALA'] : arg === '2' ? [x.rec2, 'SALCHIMIX'] : [x.rec4, 'ENTERO'];
        return say(text, [chip('+ ' + C.item(sku).name, '/add ' + sku), ...(arg === '1' ? [chip('+ Salchitragón', '/add SALCHITRAGON')] : []), chip(x.c_order, '/order')]);
      }
      if (cmd === 'deals' || /barat|oferta|promo|econom|cheap|deal|value/.test(n)) return say(x.deals, ['ECO_PIERNA', 'ECO_ALA', 'SALCHIPAPA'].map(s => chip('+ ' + C.item(s).name, '/add ' + s)));
      if (cmd === 'places') return say(x.places());
      if (cmd === 'hours') return say(x.hours(C.isOpen(shop.now())));
      if (/envio|delivery/.test(n)) return say(x.fees);
      if (/gracias|thank/.test(n)) return say(x.thanks);
      if (/^(hola|buenas|buenos|hi|hello|hey)\b/.test(n)) return say(x.hi);
      return say(x.unknown, menuChips(), { unknown: true });
    }

    return { greet: () => say(t().hi), handle, get step() { return step; } };
  }

  const api = { create, findItems };
  if (typeof module !== 'undefined') module.exports = api; else root.PampeAI = api;
})(this);
