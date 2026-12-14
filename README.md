# NEXDO — You Click, We Deliver

Static React storefront for Nexdo (Balambat & Timergara, Dir Lower). It is a
React + Vite rebuild of the customer `index.html` design: same text, colours,
fonts (Poppins, Pacifico), logo, catalogue, social links, videos, cart and
WhatsApp ordering flow.

There is no admin panel, database or storage service. The whole catalogue is
embedded in the build.

## Where things live

- `src/data.js` — categories and items (copied from the customer HTML). Edit
  here to add, rename or remove products.
- `src/catalog.js` — derived item list, hero slides and homepage promo sections.
- `src/App.jsx` — all pages (home, category, search), cart drawer and checkout.
- `src/styles.css` — the original stylesheet, unchanged.
- `public/images`, `public/videos` — every image and video from the customer zip.
  A product photo is picked up automatically when `public/images/products/<slug>.jpg`
  exists and its slug is listed in `PHOTOS` in `src/data.js`.

## Develop

```
npm install
npm run dev      # local dev server
npm run build    # static build into dist/
```

Vercel deploys it as a Vite static site (`vercel.json`). No environment
variables are needed.
