# billing-tg — Telegram Mini App for STHM shops

One shared React Mini App for every store that has the paid «Telegram-магазин» service. A store's bot
opens `https://shop.sthm23.uz/<slug>`; the app shows that store's catalog, a cart and a request form.
Payment happens in the store; the request reaches the store's staff in the STHM mobile app.

Backend contract and business rules: `billing/docs/telegram-shop/PLAN.md` (monorepo `sthm23`),
API: `docs/api-map.md` → Telegram Shop Module. The app only calls `/api/public/tg/:slug/*`
with `Authorization: tma <initData>`; the store is taken from the slug, prices and stock from the server.

## Features

- **Buy** (`/:slug`, cart `cart:<slug>`) and **Rent** («Аренда») modes. `ModeTabs` «Купить / Аренда» appear only if the store has both
  (`Shop.salesEnabled` / `rentalEnabled`); a rental-only store is redirected from `/:slug` to `/:slug/rent`.
- Routes: `/:slug` catalog · `/:slug/p/:id` · `/:slug/cart` · `/:slug/rent` (rental catalog) · `/:slug/rent/p/:id` (rental card) ·
  `/:slug/rent/cart` (rental cart, `CartPage mode="rent"`).
- Rental: `PeriodPicker` (two date fields, min today; the server validates the period and returns the priced `days`). The period is kept
  per shop on the device (`rentperiod:<slug>`, dropped when the start has passed). The rental cart is separate (`rentcart:<slug>`) and its
  lines hold the server's per-period price, so **changing the dates empties it**. Items busy on the dates cannot be added. The request is
  sent with `kind: 'RENTAL'`, `startDate`, `endDate`; the salon confirms and takes prepayment/deposit in the store.
  Not in v1: occupancy calendar and «nearest free date» (`/calendar` exists in the API, unused here).

## Stack

Vite · React 19 · TypeScript · react-router-dom · TanStack Query · official `telegram-web-app.js`.

## Develop

```bash
npm install --registry=https://registry.npmjs.org/   # the global npmrc may point to a private registry
npm run dev      # dev server, proxies /api to http://localhost:4000
npm run lint
npm run build
```

Outside Telegram there is no `initData`, so the app shows «Откройте магазин из Telegram». To work in a
plain browser, copy a real `initData` string from a Telegram client into `.env.local`
(`VITE_DEV_INIT_DATA=...`, see `.env.example`; it expires after 24 h) and open `http://localhost:5173/<slug>`.

## Deploy

`https://shop.sthm23.uz` is served by nginx on the same server as the API (static files + a proxy for the
public shop API only). Push to `main` → `.github/workflows/deploy.yml` builds in GitHub Actions, uploads
`dist` to `/var/www/billing-tg/release.tgz` and pipes `deploy.sh` into `ssh … bash -s`
(unpack → `dist-next` → swap, previous build in `dist-prev`), then smoke-checks the site, the SPA fallback
and the proxy to the backend.

### One-time setup

1. **DNS**: `shop.sthm23.uz` → the server (done).
2. **Server folder**: `sudo mkdir -p /var/www/billing-tg && sudo chown <deploy-user>: /var/www/billing-tg`.
3. **nginx + HTTPS** (Telegram requires HTTPS): install `deploy/nginx-shop.sthm23.uz.conf`
   (commands are in the file header; check the backend port against `billing/.env`).
4. **GitHub**: in this repository create the `production` environment and the same secrets as in
   `billing-mobile`: `SSH_PRIVATE_KEY`, `SSH_KNOWN_HOSTS`, `SSH_HOST`, `SSH_USER` (and `SSH_PORT` if not 22).
5. **Backend env** on the server (`billing/.env`), then `pm2 restart billing-app --update-env`:
   `TELEGRAM_TOKEN_KEY`, `TELEGRAM_WEBHOOK_BASE_URL=https://sthm23.uz`,
   `TELEGRAM_MINIAPP_URL=https://shop.sthm23.uz`.
6. **Bots connected before these variables were set** must be re-saved in the app
   (Profile → Telegram-магазин → change token/address), otherwise their webhook and menu button keep the old URLs.

Rollback: `cd /var/www/billing-tg && mv dist dist-next && mv dist-prev dist`.
