# James Diner & Café — website

A standalone redesign of [jamesdinerandcafe.com](https://jamesdinerandcafe.com): a 1950s retro diner site with the full live menu, an order builder and real checkout.

## What's here

| File | Purpose |
| --- | --- |
| `index.html` | The page: hero, signatures, menu, group meals, story, ordering, location, FAQ, plus SEO meta and `Restaurant` JSON-LD |
| `assets/styles.css` | All styling (colors taken from the logo) |
| `assets/app.js` | Menu filtering and search, order drawer, live open/closed status (Manila time) |
| `assets/menu.js` | Menu data generated from the Shopify catalog (`/products.json`), including variant IDs |
| `assets/img/` | Hero photos and logos (optimized WebP/PNG) |

No build step. It's plain HTML, CSS and JS, so it can be deployed to any static host (Vercel, Netlify, GitHub Pages, Shopify page).

## How ordering works

The **Checkout securely** button sends the order to the existing Shopify store through a cart permalink:

```
https://jamesdinerandcafe.com/cart/<variantId>:<qty>,<variantId>:<qty>
```

This opens Shopify checkout with the items already in the cart, so payments (card, bank, GCash), pickup and Lalamove delivery keep working as they do now.

## Updating the menu

Product photos load from the store's CDN. When prices or items change in Shopify, regenerate `assets/menu.js` from `https://jamesdinerandcafe.com/products.json?limit=250`. Each item uses `h` (handle), `t` (title), `c` (category), `d` (description), `img`, `v` (variants: `id`, `name`, `price`, `ok`) and `best` (best-seller flag).

## Preview locally

```bash
python3 -m http.server 8000
```

Then open http://localhost:8000.
