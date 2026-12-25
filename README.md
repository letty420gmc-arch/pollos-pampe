# Pollo Pampeño

Website with online ordering and Pampe AI, the virtual receptionist. Plain HTML, CSS and JavaScript. No build step.

## Run it

```bash
python3 -m http.server 8765 -d public
```

```bash
node --test tests/order.test.js
```

## How ordering works
The customer fills the cart (by hand or through Pampe AI), then WhatsApp opens with the order written to 67721020.
The order arrives only when the customer presses send. No online payment.

## Pampe AI
`public/js/pampe.js` is a scripted assistant: it runs in the browser and handles the whole order.
`functions/api/pampe.js` is an optional language model for free-form questions. It works on Cloudflare Pages
with a Workers AI binding named `AI` (output directory `public`). It has been tested with a stand-in model only.
Before making it public, add a rate limit in Cloudflare so strangers cannot run up usage.

## Editing menu and prices
`public/js/data.js`. A few featured prices are also written in `public/index.html` and in Pampe's replies in `public/js/pampe.js`.

## Sources
Menu, prices, branches, delivery fees, logo, photos and font: pampeno.perzi.app (read 2026-12-25).
Videos: TikTok @pollo_el_pampe. Fonts: Luckiest Guy (Apache 2.0), Barlow (OFL).

## Confirm before launch
- Prices: the live ordering page and the printed burger/lomito menu differ (the site uses the ordering page).
- Cochabamba 15 Bs burger promo: posted 27 November 2026.
- Rights to publish the people shown in the videos.

## Motion and 3D
- `public/js/fx.js`: GSAP + ScrollTrigger animations and Lenis smooth scrolling (libraries in `public/vendor/`). Skipped when the visitor asks for reduced motion.
- `public/js/hero3d.js`: built three.js hero scene. Edit `tools/hero3d.js`, then run `sh tools/build.sh`.

## Footer order funnel
Three steps that share the same cart as the drawer and Pampe AI. It picks the closest branch from the visitor's location (they can change it). All orders go to the one WhatsApp number in `public/js/data.js`, with the branch named in the message.
