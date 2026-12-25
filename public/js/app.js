(function () {
  const C = window.PampeCore, D = C.D;
  const $ = s => document.querySelector(s);
  const $$ = s => [...document.querySelectorAll(s)];
  const el = (tag, attrs = {}, ...kids) => {
    const e = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs)) k in e && k !== 'list' ? (e[k] = v) : e.setAttribute(k, v);
    e.append(...kids);
    return e;
  };
  const store = {
    get(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* private mode */ } }
  };

  /* ---------- language: Spanish is in the HTML, English is here ---------- */
  const EN = {
    skip: 'Skip to menu', see_order: 'View my order', nav_fav: 'Favorites', nav_deals: 'Deals', nav_menu: 'Menu', nav_videos: 'Videos', nav_places: 'Branches', cart: 'My order',
    h1: 'Chicken<br><em>done right!</em>', lead: 'Crispy fried chicken, salchis, burgers and lomitos. Made to order at 9 branches in Santa Cruz.',
    order_now: 'Order now', talk: 'Talk to Pampe AI', add: 'Add', fav_h: 'Flying out of the kitchen',
    feast_p: 'The whole bird in 8 pieces, with rice, fries, plantain and sauces. For a full table.',
    mix_p: 'Sharing tray: chicken, beef, sausage, bacon, egg, fries and sauces.', tragon_p: 'Two pieces with sausage, fried egg, rice and fries. For serious hunger.',
    deals_h: 'For every pocket', d1: 'The económico', d1p: 'One piece with rice, fries and plantain.', d2p: 'Fries, sausage and fried egg.', d3: 'The quarter', d3p: 'Leg and thigh with all the sides.', d4p: 'Chicken piece, sausage, egg, rice and fries.',
    cbba_h: 'Cochabamba: 15 Bs burger', cbba_p: 'Friday and Saturday promo announced on our TikTok for the Cochabamba branches. Ask at the counter if it is still running. Not orderable on this site.', watch: 'Watch the video',
    menu_h: 'The menu', search_l: 'Search the menu', search_ph: 'What are you craving?', menu_note: 'Santa Cruz prices in bolivianos. Delivery is charged separately.',
    vid_h: 'Straight off the grill', vid_p: 'No stock photos: this is our kitchen, filmed for our TikTok.', r1: 'How many pieces in one chicken?', r2: 'Building the burger', r3: 'San Aurelio branch', r5: 'Cochabamba promo',
    pl_h: '9 branches in Santa Cruz', pl_p: 'Every day 10:00 to 01:30. Pickup ready in 12 to 15 minutes, delivery in 20 to 40.', near: 'Find my closest', fees_h: 'Estimated delivery', fees_p: 'Confirmed at dispatch. Over 5 km is quoted by the operator.',
    foot: 'Thanks for stopping by!', empty: 'Nothing here yet. Start with the menu.', how: 'How do you want it?', delivery: 'Delivery', pickup: 'Pickup', branch: 'Branch', name: 'Your name', phone: 'Mobile', address: 'Address and landmark', share_loc: 'Use my location to estimate delivery', notes: 'Notes (optional)', total: 'Items total',
    send_wa: 'Send order on WhatsApp', wa_note: 'WhatsApp opens with your order written. Press send to confirm it. No payment happens on this site.', pampe_sub: 'Virtual receptionist', say_ph: 'Type here...', send: 'Send'
  };
  const JS = {
    es: { open: 'Abierto ahora, hasta la 01:30', closed: 'Cerrado. Abrimos a las 10:00', all: 'Todo', pollos: 'Pollos', salchis: 'Salchis', burgers: 'Burgers y lomitos', compartir: 'Para compartir', porciones: 'Porciones', none: 'No hay nada con ese nombre. Probá "pollo" o "burger".', added: n => `${n} agregado`, how: 'Cómo llegar', locating: 'Buscando tu ubicación...', noloc: 'No pudimos leer tu ubicación. Escribí la dirección.', near: (n, d) => `La más cercana es ${n}, a ${d} km en línea recta.`, fee: (d, f) => f === null ? `Estás a ${d} km: el operador cotiza el envío.` : `Estás a ${d} km. Envío referencial: ${f} Bs.`, p: { cart: 'agregá un producto', branch: 'elegí la sucursal', name: 'poné tu nombre', phone: 'revisá el celular (8 dígitos)', address: 'poné tu dirección' }, fix: 'Falta: ', pick: 'Elegí...' },
    en: { open: 'Open now, until 01:30', closed: 'Closed. We open at 10:00', all: 'All', pollos: 'Chicken', salchis: 'Salchis', burgers: 'Burgers & lomitos', compartir: 'To share', porciones: 'Sides', none: 'Nothing by that name. Try "pollo" or "burger".', added: n => `${n} added`, how: 'Directions', locating: 'Finding you...', noloc: 'We could not read your location. Type the address.', near: (n, d) => `Closest is ${n}, ${d} km in a straight line.`, fee: (d, f) => f === null ? `You are ${d} km away: the operator quotes delivery.` : `You are ${d} km away. Estimated delivery: ${f} Bs.`, p: { cart: 'add an item', branch: 'choose a branch', name: 'add your name', phone: 'check the mobile (8 digits)', address: 'add your address' }, fix: 'Missing: ', pick: 'Choose...' }
  };
  let lang = store.get('pp_lang', 'es');
  const L = () => JS[lang];
  const ES = {};
  $$('[data-t]').forEach(e => { ES[e.dataset.t] = e.textContent; });
  $$('[data-th]').forEach(e => { ES[e.dataset.th] = e.innerHTML; });
  $$('[data-tp]').forEach(e => { ES[e.dataset.tp] = e.placeholder; });

  /* ---------- state ---------- */
  let cart = store.get('pp_cart', {});
  if (typeof cart !== 'object' || !cart) cart = {};
  cart = Object.fromEntries(Object.entries(cart).filter(([s, q]) => C.item(s) && q > 0));
  let pos = null, cat = 'all';
  const form = $('#checkout');

  const toast = (() => { let h; return msg => { const t = $('#toast'); t.textContent = msg; t.classList.add('on'); clearTimeout(h); h = setTimeout(() => t.classList.remove('on'), 1800); }; })();

  function add(sku, n = 1, quiet) {
    cart = C.add(cart, sku, n);
    store.set('pp_cart', cart);
    renderCart();
    if (n > 0 && !quiet) {
      toast(L().added(C.item(sku).name));
      const b = $('#cartOpen'); b.classList.remove('bump'); void b.offsetWidth; b.classList.add('bump');
    }
  }

  function renderCart() {
    $('#cartCount').textContent = C.count(cart);
    $('#total').textContent = C.total(cart) + ' Bs';
    $('#empty').hidden = C.count(cart) > 0;
    form.hidden = !C.count(cart);
    $('#orderBar').hidden = !C.count(cart);
    document.body.classList.toggle('has-order', C.count(cart) > 0);
    $('#barTotal').textContent = `${C.count(cart)} · ${C.total(cart)} Bs`;
    $('#lines').replaceChildren(...Object.entries(cart).map(([sku, q]) => {
      const i = C.item(sku);
      const step = (label, n) => el('button', { type: 'button', textContent: label, 'aria-label': `${label} ${i.name}`, onclick: () => add(sku, n, true) });
      return el('li', {}, el('img', { src: i.img, alt: '' }),
        el('div', {}, el('strong', { textContent: i.name }), el('div', { textContent: i.price * q + ' Bs' })),
        el('div', { className: 'qty' }, step('−', -1), el('b', { textContent: q }), step('+', 1)));
    }));
  }

  function renderMenu() {
    const cats = ['all', 'pollos', 'salchis', 'burgers', 'compartir', 'porciones'];
    $('#tabs').replaceChildren(...cats.map(c => el('button', { type: 'button', role: 'tab', textContent: L()[c], 'aria-selected': String(c === cat), onclick: () => { cat = c; $('#q').value = ''; renderMenu(); } })));
    const norm = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    const q = norm($('#q').value.trim());
    const shown = D.items.filter(i => (q ? norm(i.name + ' ' + i.desc).includes(q) : cat === 'all' || i.cat === cat));
    $('#grid').replaceChildren(...(shown.length ? shown.map(i => el('article', { className: 'dish' },
      el('div', { className: 'pic' + (i.img.endsWith('.jpg') ? ' flat' : '') }, el('img', { src: i.img, alt: i.name, loading: 'lazy' })),
      el('div', { className: 'info' }, el('h3', { textContent: i.name }), el('p', { className: 'd', textContent: i.desc }),
        el('div', { className: 'row' }, el('p', { className: 'price', innerHTML: `${i.price}<small>Bs</small>` }),
          el('button', { type: 'button', className: 'btn btn-k', textContent: lang === 'en' ? 'Add' : 'Agregar', 'aria-label': `${lang === 'en' ? 'Add' : 'Agregar'} ${i.name}`, onclick: () => add(i.sku) })))))
      : [el('p', { className: 'none', textContent: L().none })]));
  }

  function renderBranches(nearId) {
    $('#branches').replaceChildren(...D.branches.map(b => el('li', { className: b.id === nearId ? 'near' : '' },
      el('b', { textContent: b.name }), el('a', { href: b.map, target: '_blank', rel: 'noopener', textContent: L().how }))));
    const sel = form.elements.branch, v = sel.value || store.get('pp_who', {}).branch || '';
    sel.replaceChildren(el('option', { value: '', textContent: L().pick }), ...D.branches.map(b => el('option', { value: b.id, textContent: b.name })));
    sel.value = v;
  }

  function status() {
    const open = C.isOpen(), s = $('#status');
    s.textContent = open ? L().open : L().closed;
    s.classList.toggle('closed', !open);
  }

  /* ---------- hero ---------- */
  const HERO = ['TRIPLE', 'SALCHITRAGON', 'CUARTO_ALA', 'DOBLE_BURGER', 'SALCHIMIX'];
  let hi = 0, timer;
  function hero(i) {
    hi = i;
    const it = C.item(HERO[i]), img = $('#heroImg');
    img.classList.remove('swap'); void img.offsetWidth; img.classList.add('swap');
    img.src = it.img; img.alt = it.name;
    $('#heroPrice').innerHTML = `${it.price}<small>Bs</small>`;
    $('#heroName').textContent = it.name;
    $$('#heroPicks button').forEach((b, n) => b.setAttribute('aria-selected', String(n === i)));
  }
  $('#heroPicks').replaceChildren(...HERO.map((sku, i) => el('button', { type: 'button', role: 'tab', 'aria-label': C.item(sku).name, 'aria-selected': String(i === 0), onclick: () => { clearInterval(timer); hero(i); } }, el('img', { src: C.item(sku).img, alt: '' }))));
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) timer = setInterval(() => hero((hi + 1) % HERO.length), 4200);
  $('#heroAdd').onclick = () => { clearInterval(timer); add(HERO[hi]); };

  /* ---------- checkout ---------- */
  const order = () => ({ ...Object.fromEntries(new FormData(form)), branch: form.elements.branch.value, pos });
  function setOrder(patch) {
    for (const [k, v] of Object.entries(patch)) if (form.elements[k]) form.elements[k].value = v;
    sync();
  }
  function sync() {
    const o = order();
    $('#addrBox').hidden = o.mode !== 'delivery';
    store.set('pp_who', { name: o.name, phone: o.phone, branch: o.branch, address: o.address });
    const b = D.branches.find(x => x.id === o.branch);
    $('#feeMsg').textContent = pos && b ? L().fee(C.km(pos, b).toFixed(1), C.fee(C.km(pos, b))) : '';
  }
  form.addEventListener('input', sync);
  form.addEventListener('submit', e => {
    e.preventDefault();
    const o = order(), bad = C.problems(cart, o);
    $('#err').textContent = bad.length ? L().fix + bad.map(k => L().p[k]).join(', ') + '.' : '';
    if (bad.length) { (form.elements[bad[0]] || form).focus?.(); return; }
    const url = C.waLink(C.orderText(cart, o));
    window.open(url, "_blank", "noopener");
  });

  function locate(cb) {
    if (!navigator.geolocation) return cb(null);
    navigator.geolocation.getCurrentPosition(p => cb({ lat: p.coords.latitude, lng: p.coords.longitude }), () => cb(null), { enableHighAccuracy: true, timeout: 10000 });
  }
  $('#locate').onclick = () => {
    $('#feeMsg').textContent = L().locating;
    locate(p => {
      pos = p;
      if (!p) { $('#feeMsg').textContent = L().noloc; return; }
      if (!form.elements.branch.value) form.elements.branch.value = C.nearest(p).id;
      sync();
    });
  };
  $('#nearest').onclick = () => {
    $('#nearMsg').textContent = L().locating;
    locate(p => {
      if (!p) { $('#nearMsg').textContent = L().noloc; return; }
      const n = C.nearest(p);
      $('#nearMsg').textContent = L().near(n.name, n.km.toFixed(1));
      renderBranches(n.id);
    });
  };

  /* ---------- dialogs ---------- */
  const openDialog = d => { $$('dialog[open]').forEach(x => x !== d && x.close()); if (!d.open) d.showModal(); };
  $('#cartOpen').onclick = () => openDialog($('#cart'));
  $('#orderBar').onclick = () => openDialog($('#cart'));
  new IntersectionObserver(([e]) => document.body.classList.toggle('in-hero', e.intersectionRatio > .35), { threshold: [0, .35, .6] }).observe($('#inicio'));
  $$('[data-close]').forEach(b => { b.onclick = () => b.closest('dialog').close(); });
  $$('dialog').forEach(d => d.addEventListener('click', e => { if (e.target === d) d.close(); }));
  $$('[data-add]').forEach(b => { b.onclick = () => add(b.dataset.add); });

  /* ---------- Pampe AI ---------- */
  const bot = window.PampeAI.create({
    cart: () => cart, add: (s, n) => add(s, n, true), order, set: setOrder, lang: () => lang, now: () => new Date()
  });
  const log = $('#log');
  const bubble = (who, text) => { const m = el('div', { className: 'msg ' + who, textContent: text }); log.append(m); return m; };
  function reply(r) {
    const m = bubble('bot', r.text);
    if (r.link) m.append(el('br'), el('a', { className: 'btn btn-wa', href: r.link.href, target: '_blank', rel: 'noopener', textContent: r.link.label }));
    $('#chips').replaceChildren(...r.chips.map(c => el('button', { type: 'button', textContent: c.label, onclick: () => send(c.value, c.label) })));
    log.scrollTop = log.scrollHeight;
  }
  const history = [];
  async function send(value, label) {
    bubble('me', label || value);
    const r = bot.handle(value);
    /* Free-form questions can go to the optional language model (functions/api/pampe.js). */
    if (r.unknown && location.protocol.startsWith('http')) {
      try {
        const res = await fetch('api/pampe', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ message: value, lang, history: history.slice(-6) }), signal: AbortSignal.timeout(9000) });
        const j = res.ok && (res.headers.get('content-type') || '').includes('json') ? await res.json() : null;
        if (j && j.reply) r.text = String(j.reply);
      } catch { /* not deployed with AI: keep the scripted answer */ }
    }
    history.push({ role: 'user', content: value }, { role: 'assistant', content: r.text });
    reply(r);
  }
  $$('[data-pampe]').forEach(b => { b.onclick = () => { openDialog($('#pampe')); if (!log.children.length) reply(bot.greet()); $('#msg').focus(); }; });
  $('#say').addEventListener('submit', e => { e.preventDefault(); const i = $('#msg'), v = i.value.trim(); if (!v) return; i.value = ''; send(v); });

  /* ---------- videos ---------- */
  const loop = $('#loop');
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) new IntersectionObserver(([e]) => { e.isIntersecting ? loop.play().catch(() => {}) : loop.pause(); }, { threshold: .25 }).observe(loop);
  else loop.controls = true;
  const reels = $$('.reels video');
  reels.forEach(v => v.addEventListener('play', () => reels.forEach(o => o !== v && o.pause())));

  /* ---------- language switch ---------- */
  function applyLang() {
    document.documentElement.lang = lang;
    const d = lang === 'en' ? EN : ES;
    $$('[data-t]').forEach(e => { e.textContent = d[e.dataset.t]; });
    $$('[data-th]').forEach(e => { e.innerHTML = d[e.dataset.th]; });
    $$('[data-tp]').forEach(e => { e.placeholder = d[e.dataset.tp]; });
    $('#lang').textContent = lang === 'en' ? 'ES' : 'EN';
    status(); renderMenu(); renderBranches(); sync();
  }
  $('#lang').onclick = () => { lang = lang === 'en' ? 'es' : 'en'; store.set('pp_lang', lang); log.replaceChildren(); $('#chips').replaceChildren(); applyLang(); };
  $('#q').addEventListener('input', renderMenu);

  const who = store.get('pp_who', {});
  for (const k of ['name', 'phone', 'address']) if (who[k]) form.elements[k].value = who[k];
  renderCart();
  applyLang();
  setInterval(status, 60000);
})();
