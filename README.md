# NEXDO

**You Click, We Deliver.** A simple, mobile-first ordering website for NEXDO deliveries in Dir, Pakistan.

Customers browse products by category, add them to a cart, and tap **Send order on WhatsApp**. WhatsApp opens with a ready-made message (name, phone, address, items, total) addressed to the shop's number. There is no order database: orders live in WhatsApp.

The admin panel at `/admin` manages categories, products, prices, photos, stock, the promotional banners on the home page, the help contact numbers, social links and the WhatsApp number.

## Stack

- Next.js (App Router) + TypeScript, plain CSS
- Vercel Blob for storage (catalog JSON + product photos)
- No database to run, no paid services beyond Vercel's free tier

## Deploy on Vercel

1. Import this repository in Vercel (framework preset: Next.js, no build settings to change).
2. In the project, go to **Storage → Create → Blob**, create a store with **public** access, and connect it to the project. This adds `BLOB_STORE_ID` (or `BLOB_READ_WRITE_TOKEN` on older stores) automatically. Redeploy afterwards.
3. In **Settings → Environment Variables**, add `ADMIN_PASSWORD` with a strong password.
4. Redeploy. Open `/admin`, sign in, and check the WhatsApp number under **Settings**.

Until the admin saves something, the site shows the starter catalog from `lib/seed.json`.

## Run locally

```bash
npm install
npm run dev
```

Open http://localhost:3000 and http://localhost:3000/admin (local password: `nexdo-admin`, or set `ADMIN_PASSWORD`). Without a Blob token, data is saved to `.data/catalog.json` and photos to `public/uploads/`.

## Brand palette

Sampled from the NEXDO pamphlets. Tokens live at the top of `app/globals.css`.

| Token | Hex | Use |
| --- | --- | --- |
| `--teal` | `#00989D` | Brand teal: logo, header, buttons |
| `--teal-deep` | `#006B70` | Pressed states, headings |
| `--teal-ink` | `#0B3B3E` | Body text, cart bar |
| `--aqua` | `#80DEE6` | Focus rings, highlights |
| `--mist` | `#E0F3F7` | Page background |
| `--leaf` | `#77BC48` | Tagline chevrons, "in stock" |
| `--whatsapp` | `#25D366` | WhatsApp checkout button only |

Fonts: Bricolage Grotesque (headings, prices), Hanken Grotesk (text), Noto Nastaliq Urdu (Urdu banner). Text and buttons use the deeper teals so they meet WCAG AA contrast; the bright brand teal is kept for large brand surfaces.

## How data is stored

Each admin save writes a new uniquely named file under `catalog/` in Vercel Blob and keeps the last 10 versions. The site always reads the newest one, so changes show up straight away with no stale cache. Product photos are resized in the browser (max 900px) before upload so they are quick on mobile data.

## Notes

- Starter prices in `lib/seed.json` are rough placeholders. Update them from the admin panel before launch.
- A price of 0 shows "Price on request" (used for prescription medicines and custom cakes).
