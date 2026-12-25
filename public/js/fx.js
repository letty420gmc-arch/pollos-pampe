/* Motion layer: Lenis smooth scroll + GSAP. The site works fully without it. */
(function () {
  const g = window.gsap, ST = window.ScrollTrigger;
  if (!g || !ST || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  g.registerPlugin(ST);
  document.documentElement.classList.add('fx');
  const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;

  /* smooth scrolling, paused while a drawer is open */
  if (window.Lenis) {
    const lenis = new window.Lenis({ lerp: .1, anchors: { offset: -80 } });
    lenis.on('scroll', ST.update);
    g.ticker.add(t => lenis.raf(t * 1000));
    g.ticker.lagSmoothing(0);
    new MutationObserver(() => ($('dialog[open]') ? lenis.stop() : lenis.start()))
      .observe(document.body, { subtree: true, attributes: true, attributeFilter: ['open'] });
  }

  g.to('#progress', { scaleX: 1, ease: 'none', scrollTrigger: { start: 0, end: 'max', scrub: .3 } });

  /* split a heading into words, keeping <br> and <em> */
  function words(el) {
    const walk = node => [...node.childNodes].forEach(n => {
      if (n.nodeType === 3) {
        const f = document.createDocumentFragment();
        n.textContent.split(/(\s+)/).forEach(part => {
          if (!part.trim()) return f.append(part);
          const s = document.createElement('span'); s.className = 'w'; s.textContent = part; f.append(s);
        });
        n.replaceWith(f);
      } else if (n.nodeName !== 'BR') walk(n);
    });
    walk(el);
    return [...el.querySelectorAll('.w')];
  }

  /* hero entrance */
  g.timeline({ defaults: { ease: 'back.out(1.6)' } })
    .from(words($('.hero h1')), { yPercent: 110, rotationX: -90, opacity: 0, transformOrigin: '50% 100%', stagger: .1, duration: .9 })
    .from('.status, .lead, .cta > *', { y: 26, opacity: 0, stagger: .08, duration: .6 }, '-=.55')
    .from('.hero-plate', { scale: .4, rotation: -40, opacity: 0, duration: 1.2, ease: 'elastic.out(1, .7)' }, .15)
    .from('.hero-tag', { scale: 0, duration: .6 }, '-=.6')
    .from('.hero-picks button', { y: 40, opacity: 0, stagger: .06, duration: .5, clearProps: 'all' }, '-=.55');

  g.to('.hero-copy', { yPercent: -14, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });
  g.to('.hero-stage', { yPercent: 16, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });

  if (fine) {
    const plate = $('.hero-plate');
    g.set(plate, { transformPerspective: 900 });
    const rx = g.quickTo(plate, 'rotationX', { duration: .7 }), ry = g.quickTo(plate, 'rotationY', { duration: .7 });
    $('.hero').addEventListener('pointermove', e => { ry((e.clientX / innerWidth - .5) * 22); rx((.5 - e.clientY / innerHeight) * 16); });

    /* magnetic buttons */
    $$('.hero .btn, .pampe-fab, .cartbtn').forEach(b => {
      b.addEventListener('pointermove', e => {
        const r = b.getBoundingClientRect();
        b.style.translate = `${(e.clientX - r.left - r.width / 2) * .18}px ${(e.clientY - r.top - r.height / 2) * .28}px`;
      });
      b.addEventListener('pointerleave', () => { b.style.translate = ''; });
    });

    /* menu cards tilt toward the pointer */
    const grid = $('#grid'); let card;
    const flat = () => { if (card) card.style.transform = ''; card = null; };
    grid.addEventListener('pointermove', e => {
      const c = e.target.closest('.dish');
      if (c !== card) flat();
      if (!c) return;
      card = c;
      const r = c.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
      c.style.transform = `perspective(700px) rotateY(${x * 9}deg) rotateX(${-y * 9}deg) translateY(-6px)`;
    });
    grid.addEventListener('pointerleave', flat);
  }

  /* marquee that speeds up with the scroll */
  const track = $('.marquee-track');
  if (track) {
    const loop = g.to(track, { xPercent: -50, ease: 'none', duration: 24, repeat: -1 });
    ST.create({ onUpdate: s => g.fromTo(loop, { timeScale: 1 + Math.min(5, Math.abs(s.getVelocity()) / 300) }, { timeScale: 1, duration: .8, overwrite: true }) });
  }

  /* section headings and blocks */
  $$('.favs h2, .deals h2, .menu h2, .kitchen h2, .places h2, .funnel h2').forEach(h => {
    g.from(words(h), { y: 60, opacity: 0, rotation: 6, stagger: .07, duration: .7, ease: 'back.out(1.7)', scrollTrigger: { trigger: h, start: 'top 88%', once: true } });
  });
  const reveal = (sel, from) => $$(sel).forEach((el, i) => g.from(el, { opacity: 0, duration: .8, ease: 'power3.out', ...from, delay: (i % 4) * .08, scrollTrigger: { trigger: el, start: 'top 90%', once: true }, clearProps: 'transform,opacity' }));
  reveal('.feast', { y: 90, scale: .94 });
  reveal('.fav', { y: 80, rotation: 3 });
  reveal('.ladder li', { x: -90 });
  reveal('.cbba', { y: 70 });
  reveal('.loop', { scale: .8, rotation: -4 });
  reveal('.reels figure', { y: 80 });
  reveal('.places .fees', { y: 60 });
  reveal('.step-card', { y: 70 });

  /* food moves at its own depth */
  $$('.feast img, .fav img, .cbba img').forEach(img => g.fromTo(img, { y: 36, rotation: -4 }, { y: -30, rotation: 3, ease: 'none', scrollTrigger: { trigger: img.closest('article'), start: 'top bottom', end: 'bottom top', scrub: true } }));

  /* prices count up */
  $$('.feast .price, .fav .price, .ladder .price').forEach(el => {
    const node = el.firstChild, end = Number(node.textContent), o = { v: 0 };
    g.to(o, { v: end, duration: 1.1, ease: 'power2.out', scrollTrigger: { trigger: el, start: 'top 92%', once: true }, onUpdate: () => { node.textContent = Math.round(o.v); } });
  });

  /* menu cards deal in whenever the list changes */
  const deal = () => { g.from('#grid > *', { y: 44, opacity: 0, scale: .95, stagger: { amount: .4 }, duration: .5, ease: 'power3.out', clearProps: 'all' }); ST.refresh(); };
  new MutationObserver(deal).observe($('#grid'), { childList: true });
  ST.create({ trigger: '#grid', start: 'top 85%', once: true, onEnter: deal });

  /* the dish flies into the cart */
  let at = null;
  addEventListener('pointerdown', e => { at = { x: e.clientX, y: e.clientY }; }, true);
  addEventListener('pp:add', e => {
    const cart = $('#cartOpen').getBoundingClientRect();
    if (!at || $('dialog[open]')) return;
    const img = document.createElement('img');
    img.src = e.detail.img; img.className = 'fly'; img.alt = '';
    document.body.append(img);
    g.fromTo(img, { x: at.x - 55, y: at.y - 40, scale: 1 }, {
      keyframes: { y: [at.y - 40, at.y - 170, cart.top - 20], easeEach: 'sine.inOut' },
      x: cart.left + cart.width / 2 - 55, scale: .25, rotation: 260, duration: .85, ease: 'none', onComplete: () => img.remove()
    });
  });
  addEventListener('load', () => ST.refresh());
})();
