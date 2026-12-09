# Billing Telegram Mini App — Vite + React

> **Context**: Customer-facing Telegram Mini App for STHM shops.
> This is a **separate git repository** deployed independently of the main monorepo.
> Read the monorepo root [`../AGENTS.md`](../AGENTS.md) first if you have access to it.

---

## Technology Stack

| Area | Library | Version |
|---|---|---|
| Bundler | Vite | ^8.4.0 |
| Runtime | React 19 | ^19.3.1 |
| Language | TypeScript (strict) | ~6.0.3 |
| Routing | react-router-dom | ^7.18.7 |
| Data | TanStack Query | ^5.108.4 |
| Compiler | React Compiler (babel-plugin-react-compiler) | ^1.0.0 |
| Telegram | `window.Telegram.WebApp` (CDN, `index.html`) | official |

No CSS framework, no component library — plain CSS in `src/index.css`. No test runner.

---

## Responsibility

**What this app does**:
- Show a store's product catalog to Telegram customers
- Let customers add items to a cart and submit a request (sale or rental)
- Identify the customer via Telegram `initData` (not a user account)
- Display prices and stock availability loaded from the server

**What this app does NOT do**:
- Implement business logic (prices, stock, availability — always from backend)
- Authenticate with JWT (uses `Authorization: tma <initData>` only)
- Process payments (customer pays in the store; request is status `NEW`)
- Access any authenticated staff API (only `/api/public/tg/:slug/*`)

---

## File Structure

```
billing-tg/
├── index.html                # Loads telegram-web-app.js from CDN
├── vite.config.ts            # dev proxy /api → localhost:4000; React Compiler plugin
├── deploy/                   # nginx config (nginx-shop.sthm23.uz.conf)
├── deploy.sh                 # Server-side swap script (called by CI)
├── .github/workflows/
│   └── deploy.yml            # Build → upload dist.tgz → SSH swap → smoke test
└── src/
    ├── App.tsx               # QueryClient, BrowserRouter, route tree
    ├── index.css             # All styles (no utility classes)
    ├── lib/
    │   ├── api.ts            # shopApi — all fetch calls to /api/public/tg/:slug/*
    │   ├── types.ts          # API contract types (Shop, ProductDetails, CreateRequestBody, …)
    │   ├── cart.ts           # Cart state (localStorage, useSyncExternalStore, useCart hook)
    │   ├── rent-period.ts    # Rental period state (localStorage per shop)
    │   ├── shop-context.ts   # useShop() (Outlet context), useSlug()
    │   ├── i18n.ts           # Inline ru/uz dicts, LangContext, useT(), localName()
    │   ├── telegram.ts       # webApp, initData, detectLang(), initTelegram(), haptic()
    │   ├── errors.ts         # errorMessage() — ApiError → user-visible string
    │   └── format.ts         # Price / number formatting helpers
    ├── pages/
    │   ├── ShopLayout.tsx    # Loads Shop for the slug; redirects rental-only stores
    │   ├── CatalogPage.tsx   # Sale product list (search, category filter, pagination)
    │   ├── ProductPage.tsx   # Sale product detail + variant picker + add to cart
    │   ├── CartPage.tsx      # Cart + checkout form (sale and rental, mode prop)
    │   ├── RentCatalogPage.tsx # Rental catalog (PeriodPicker + product list)
    │   └── RentProductPage.tsx # Rental product detail + variant picker
    └── components/
        ├── ActionBar.tsx     # Telegram MainButton wrapper (submits the form)
        ├── BackButton.tsx    # Telegram BackButton wrapper (navigates back)
        ├── ModeTabs.tsx      # «Купить / Аренда» tab switch (shown if both modes enabled)
        ├── PeriodPicker.tsx  # Rental date range input (start/end, min today)
        ├── Status.tsx        # Loading, ErrorState, Empty shared states
        └── Stepper.tsx       # Quantity input (+ / qty / −), capped by CartLine.max
```

---

## Architecture

### Route Tree

```
/                       → NoShop (no slug)
/:slug                  → ShopLayout (loads Shop, hands it to Outlet)
  /                     → CatalogPage (sale catalog; redirects if salesEnabled=false)
  /p/:id                → ProductPage
  /cart                 → CartPage mode="sale"
  /rent                 → RentCatalogPage
  /rent/p/:id           → RentProductPage
  /rent/cart            → CartPage mode="rent"
*                       → NoShop
```

`ShopLayout` loads the `Shop` object once per slug and passes it via React Router `Outlet context`. Every child page reads it with `useShop()` from `src/lib/shop-context.ts`.

---

### Authentication

There are **no JWTs and no user accounts**. Every request to the backend sends:

```
Authorization: tma <initData>
```

`initData` comes from `window.Telegram.WebApp.initData` (set by Telegram before the Mini App opens). The backend verifies its HMAC signature against the store's bot token.

**Outside Telegram** `initData` is `''`; `ShopLayout` shows the «Open from Telegram» message and makes no API calls. For local development, copy a real `initData` string into `.env.local`:

```bash
VITE_DEV_INIT_DATA=query_id=...&user=...&auth_date=...&hash=...
```

`initData` expires after 24 h — regenerate from a Telegram client when it does.

---

### API Layer (`src/lib/api.ts`)

Single `shopApi` object using `fetch`. All calls go to `/api/public/tg/:slug/*`.

**The store is always identified by the URL slug — never by a client-sent field.**

```typescript
shopApi.shop(slug)                          // GET /shop
shopApi.products(slug, query)               // GET /products
shopApi.product(slug, id)                   // GET /products/:id
shopApi.rentalProducts(slug, query)         // GET /rental/products
shopApi.rentalProduct(slug, id, period)     // GET /rental/products/:id
shopApi.createRequest(slug, body)           // POST /orders
```

Errors throw `ApiError` (status, message, code, variantIds). The QueryClient retries server errors (5xx) up to 2 times; 4xx are not retried (bad `initData`, unknown product, suspended shop won't change on retry).

---

### Cart State (`src/lib/cart.ts`)

Cart lives in `localStorage`, per shop, separate for sale and rental:

- Sale: `cart:<slug>`
- Rental: `rentcart:<slug>`

State is shared across components via `useSyncExternalStore`. Key rules:

- **`CartLine.price` is a display snapshot** — the backend re-prices every line when it handles the request.
- **`CartLine.max` only caps the stepper** — the server decides final availability at submit time.
- **Changing rental dates empties the rental cart** (prices are stale for a new period). `clearCart()` is called from `rent-period.ts` when the period changes.

```typescript
const { lines, count, add, setQuantity, remove, clear } = useCart(slug, 'sale')
// or mode='rent' for the rental cart
```

---

### Rental Period (`src/lib/rent-period.ts`)

Rental start/end dates are stored per shop: `rentperiod:<slug>`. On load, if the saved start date is in the past, the period is dropped. The rental catalog and product pages include the period in the API query to get per-period prices and availability.

---

### i18n (`src/lib/i18n.ts`)

Inline dictionaries for `ru` and `uz`. Language is detected from `webApp.initDataUnsafe.user.language_code` (ru is the fallback).

```typescript
const t = useT()           // Returns TFn
t('addToCart')             // → 'В корзину' or 'Savatga'
t('inStock', { n: 5 })    // → 'В наличии: 5'
```

**All new UI strings must be added to both `ru` and `uz` dicts** in `src/lib/i18n.ts`. The type `TKey` is derived from the `ru` dict — TypeScript enforces completeness.

For category/brand names from the API, use `localName(lang, ru, uz)` (`src/lib/i18n.ts`) — it falls back to `ru` when `uz` is null.

---

### Telegram Integration (`src/lib/telegram.ts`)

```typescript
webApp      // window.Telegram?.WebApp (may be undefined outside Telegram)
initData    // string — empty outside Telegram / VITE_DEV_INIT_DATA in dev
detectLang()    // → 'ru' | 'uz'
initTelegram()  // webApp.ready() + webApp.expand() — call once on mount
haptic(type)    // HapticFeedback.notificationOccurred (success/error/warning)
```

**`ActionBar`** (`components/ActionBar.tsx`) wraps `webApp.MainButton` for form submission. **`BackButton`** wraps `webApp.BackButton` for in-app navigation. Use these components instead of calling the Telegram API directly.

---

## Store Modes

A store can have `salesEnabled`, `rentalEnabled`, or both (`Shop` interface).

| salesEnabled | rentalEnabled | Behavior |
|---|---|---|
| ✅ | ❌ | Only sale routes; no ModeTabs |
| ❌ | ✅ | `/:slug` redirects to `/:slug/rent`; no ModeTabs |
| ✅ | ✅ | ModeTabs visible on both catalogs |

`ShopLayout` handles the redirect. `ModeTabs` is rendered by `CatalogPage` and `RentCatalogPage`.

---

## Common Patterns

### Loading / error / empty states

```tsx
import { Empty, ErrorState, Loading } from '../components/Status'

if (query.isPending) return <Loading />
if (query.isError) return <ErrorState text={errorMessage(t, query.error)} onRetry={() => void query.refetch()} />
if (!query.data.data.length) return <Empty text={t('empty')} />
```

### Reading shop context in a page

```tsx
import { useShop, useSlug } from '../lib/shop-context'

export function MyPage() {
  const shop = useShop()   // Shop object from ShopLayout
  const slug = useSlug()   // string from useParams
}
```

### React Query key convention

```typescript
queryKey: ['shop', slug]
queryKey: ['products', slug, query]
queryKey: ['product', slug, id]
queryKey: ['rental-products', slug, query]
queryKey: ['rental-product', slug, id, period]
```

---

## Critical Rules

1. **Never calculate prices on the client.** All monetary values come from the server as `Decimal` strings. Display them as-is using `format.ts` helpers.
2. **Never send `storeId` to the API.** The backend derives the store from the slug in the URL path.
3. **Never call staff/authenticated API endpoints.** Only `/api/public/tg/:slug/*` is reachable without JWT.
4. **Always handle `initData === ''`** — the app must gracefully show the «Open from Telegram» message, not crash.
5. **Rental cart depends on the period.** When dates change, clear the rental cart before updating the period (already done in `rent-period.ts` — don't bypass it).
6. **Cart `max` is a UX hint only.** On submit, removed variant IDs come back in `ApiError.variantIds` — remove those lines and ask the customer to resubmit.
7. **Both i18n dicts must stay in sync.** TypeScript enforces it via `type Dict = typeof ru` — do not break this constraint.

---

## Development

```bash
npm install --registry=https://registry.npmjs.org/   # global npmrc may point to a private registry

npm run dev      # Vite dev server (port 5173), proxies /api → localhost:4000
npm run build    # tsc -b && vite build → dist/
npm run preview  # Serve dist/ locally
npm run lint     # ESLint
```

### Local development without Telegram

1. Run the backend: `cd ../billing && npm run start:dev`
2. Copy a real `initData` from a Telegram client
3. Create `.env.local`:
   ```bash
   VITE_DEV_INIT_DATA=query_id=...&user=...&auth_date=...&hash=...
   ```
4. Open `http://localhost:5173/<slug>` (use a real store slug)

`initData` expires after 24 h — recopy from Telegram when the backend starts returning 401.

---

## Deploy

Push to `main` triggers `.github/workflows/deploy.yml`:

1. Build `dist/` in GitHub Actions
2. Upload `release.tgz` to the server via SCP
3. SSH: unpack → `dist-next` → swap atomically → `dist-prev` kept for rollback
4. Smoke-check the site, the SPA fallback (`/unknown-route`), and the `/api` proxy

**Rollback**: `cd /var/www/billing-tg && mv dist dist-next && mv dist-prev dist`

Required GitHub secrets (same as `billing-mobile`): `SSH_PRIVATE_KEY`, `SSH_KNOWN_HOSTS`, `SSH_HOST`, `SSH_USER`, `SSH_PORT` (if not 22). Environment: `production`.

---

## Related Documentation

- **Business rules & API contract**: `billing/docs/telegram-shop/PLAN.md` (monorepo)
- **API endpoints**: `docs/api-map.md` → Telegram Shop Module → Public shop API
- **Backend implementation**: `billing/src/telegram/public-shop.*`
- **Backend Telegram module**: `billing/AGENTS.md` → `telegram/`
- **Store setup (owner side)**: `billing-mobile/AGENTS.md` → Telegram shop screens
