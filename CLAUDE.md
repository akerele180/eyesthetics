# Eyesthetics

Eyewear web store built around live virtual try-on (VTO). Launching in Nigeria first.
Full background, decisions and open questions: see `CONTEXT.md` (keep it updated).

## Owner
Tosin, a developer with strong senior frontend skills (TypeScript, React, Tailwind, shadcn/ui).
Explain backend and infrastructure choices briefly, with the trade-off.

## Priorities (in order of tie-break)
Scalability, reliability, SEO, low running cost. More build effort is acceptable to get these.

## Stack
- Next.js (App Router) + TypeScript, Tailwind, shadcn/ui
- PostgreSQL with Drizzle ORM (confirmed 11 Dec 2026). Tosin is new to Drizzle: explain schema, query and migration code as it's introduced
- Custom commerce: our own cart, orders, stock and admin. No Medusa, Shopify or WooCommerce.
- Payments: Paystack (primary), Flutterwave (backup)
- Assets: Cloudflare CDN and R2
- Try-on: MediaPipe Face Landmarker + three.js, on-device only
- Auth: two separate Better Auth 1.7 instances (`better-auth`, `@better-auth/passkey`). Admins (Tosin and co-founder, equal access): passkeys only, no public sign-up (`src/lib/auth.ts`, `/api/auth`). Shoppers: optional accounts by emailed 6-digit code, Google (when `GOOGLE_CLIENT_ID/SECRET` are set) or a passkey added later (`src/lib/customer-auth.ts`, `/api/shop-auth`, cookie prefix `eyes-shop`, `customers` + `customer_*` tables). Guest checkout stays. No passwords anywhere

## Hard rules
- Camera video never leaves the device. No upload or server processing of frames.
- Try-on is an extra on product pages, not a page of its own: "Try on virtually" opens an overlay. Try-on code and `.glb` files load only after that tap, and closing the overlay releases the camera.
- Lens copy: argue for each lens honestly; no health claims the evidence doesn't support (e.g. blue-light lenses and eye strain or sleep). Proposed policy in `CONTEXT.md`, awaiting Tosin's agreement.
- Catalogue and product pages are statically generated or incrementally regenerated, with `Product` JSON-LD, sitemap and fast LCP (target under 2.5 s on mobile).
- Orders are created from a verified payment webhook, never from the browser redirect. Verify signatures. Handlers must be idempotent.
- Prices are stored as integer kobo (NGN).
- Prescription data is sensitive: encrypted with AES-256-GCM before storage, readable only by signed-in admins through `/admin/prescriptions/[id]/file`, and every view is audit-logged. Never store or log a prescription in plaintext. Legal review (NDPA 2023) is pending.
- Shopper data is theirs: every account query is scoped by the signed-in shopper's id (never an id from the browser alone). Suggestions use only favourites, bag and orders; don't add browsing tracking without asking. Shoppers never open prescription files, only see metadata.
- Every admin action writes `admin_audit_log` (who, what, when, IP, device), ideally in the same transaction as the change. Each admin page/action checks the session itself; Proxy only does a fast cookie redirect.
- WCAG 2.2 AA. Fit verdict uses icon + label + colour, never colour alone. Respect `prefers-reduced-motion`.
- Ask before adding any dependency or service with recurring cost.

## Test targets
Chrome on Android, Chrome and Safari on iPhone (both run on WebKit), Chrome on laptop webcams.
In-app browsers (Instagram, WhatsApp) must fall back to "Upload a photo instead".

## Design tokens
Source of truth: Eyesthetics 2.0 brand kit (Google Drive "EYESTHETICS 2.0"; `docs/brand/brand.json`). It supersedes `BRAND_GUIDE.md` and the trial palettes on `brand/warm-editorial`, `brand/velvet-gold` and `brand/modern-botanical`. Built on branch `brand/eyesthetics-2`. Tokens live in `src/app/globals.css`; use them (also in SVGs: `fill-ink`, `stroke-accent`), not hex codes.
- Paper `surface` #FAF5FF, `ink` #2D1B4E, `brand` purple #6F5584 (main buttons, hero gradient `hero-from`/`hero-to`), `accent` pink #EC4899.
- Pink is decorative only (3.3:1): dots, badges, underlines, icons. Small accent text uses `accent-strong` #BE185D. Errors use `error`, always with an icon or words.
- One typeface: Plus Jakarta Sans. Headings use `font-display` (800, tight tracking).
- Logo: `src/components/brand/logo.tsx` (`Logo`, `LogoMark`), outlines from the kit, `currentColor`, no background square. The header uses `<Logo lively />`: pupils follow the mouse, glance now and then on touch screens, stay still under reduced motion (`lively-pupils.tsx`, measurements in `eye-geometry.ts`). Favicon and Apple icon from the kit's icon. Icons: `src/components/ui/icons.tsx`, line style, 24 px, 1.75 stroke, `currentColor` (brand.json rules).
- Patterns (inspired by mauijim.com, in our own brand): floating glass-pill header over the home hero, mega menus with shape drawings, hero carousel with progress bars and pause, snap rails (`src/components/ui/rail.tsx`), product spotlight hotspots, "See through our lenses" draggable lens window, "Find your shape" list, dark help panel, promise strip.
- Motion: 150-300 ms ease-out for UI, gentle loops only where they explain something; carousels never auto-play and loops stop under `prefers-reduced-motion`.

## Build order
1. Try-on prototype with a code-built placeholder frame (no 3D model exists yet)
2. Storefront shell, design system, product pages
3. Database schema and catalogue
4. Lens configurator, cart, Paystack checkout
5. Prescription upload and admin review queue
6. Deploy to a VPS, then device, accessibility and privacy testing

## Working agreement
- After each milestone, update `CONTEXT.md` (status, decisions, open questions, log).
- Mark unconfirmed suggestions as such. Do not record them as decisions.
- Next.js 16 has breaking changes from older versions: check `node_modules/next/dist/docs/` before using an API (see `AGENTS.md`).

## Commands
- `npm install`: installs deps and runs `scripts/setup-mediapipe.mjs` (copies the MediaPipe WASM and downloads the model into `public/mediapipe/`, which is git-ignored)
- `npm run dev`: dev server on http://localhost:3000
- Phone testing: run `npm run dev`, then `ngrok http 3000` and open the https ngrok URL on the phone (camera needs HTTPS). Restart the dev server after changing `allowedDevOrigins`.
- MediaPipe logs "INFO: Created TensorFlow Lite XNNPACK delegate" as a console error. It's harmless.
- Database (local): Homebrew `postgresql@17` running as a service (`brew services start|stop postgresql@17`), database `eyesthetics`. Copy `.env.example` to `.env.local`
- `npm run db:generate`: write a SQL migration into `drizzle/` from changes in `src/db/schema.ts` (read it before applying)
- `npm run db:migrate`: apply pending migrations. `npm run db:seed`: load the starting catalogue (safe to re-run; never overwrites stock). `npm run db:studio`: browse data
- Shopper sign-in (local): with no `RESEND_API_KEY`, the dev server prints sign-in codes to its terminal (`[dev] Sign-in code for ...`); production refuses to send without email set up. `RESEND_API_BASE` exists only to point tests at a local mock; never set it in production
- Payments (local): put `PAYSTACK_SECRET_KEY=sk_test_...` in `.env.local`. Webhooks need a public URL: run `ngrok http 3000` and set `https://<ngrok-host>/api/webhooks/paystack` as the test webhook URL in the Paystack dashboard. `PAYSTACK_API_BASE` exists only to point tests at a local mock; never set it in production
- `npm run admin:invite -- email@example.com "Full Name"`: create an admin (if new) and print a one-time, 24-hour invite link that registers their first passkey. Also the recovery path if someone loses every device
- `npm run build` / `npm start`: production build and server. The build reads the catalogue from the database, so Postgres must be running
- `npm run lint`, `npm run typecheck`
- No test runner yet

## Storefront code map
- Layout and patterns follow Warby Parker (announcement bar, category listings with filters and colour swatches, product page with gallery + sticky buy box + "Try on virtually"), in our own brand. Don't copy their text, images or branding
- `src/db/schema.ts`: tables (products, colourways with stock, lens_options); `src/db/index.ts`: server-only client; `src/db/seed-data.ts` + `scripts/seed.mts`: starting catalogue
- `src/lib/catalogue/queries.ts`: cached reads (`"use cache"`, tag `catalogue`, refresh hourly). After an admin edit, call `revalidateTag(CATALOGUE_TAG, "max")`
- `src/lib/catalogue/products.ts`: catalogue types and helpers (product = one shape in several colourways; `frameFor` builds the FrameSpec)
- `src/lib/catalogue/lenses.ts`: lens types, page links and "included with every pair" (placeholder); lens prices live in the database
- `src/app/(store)/eyeglasses/`, `src/app/(store)/sunglasses/`: thin route files (one folder per category, so unknown top-level URLs are real 404s) over shared modules in `src/app/(store)/_catalogue/` (listing, product page, share image). Filters run client-side over a static page (`product-browser.tsx`); product UI in `src/components/product/product-view.tsx`
- `src/proxy.ts`: real 404 for unknown product slugs (a cached DB check before streaming starts; lets requests through if the DB is down)
- `src/app/lenses/*`: lens hub and the photochromic, blue-light and computer-glasses pages (shared blocks in `src/components/lenses/`)
- `src/app/(store)/_catalogue/product-image.tsx`: build-time PNG (next/og) for link previews and structured data; `use cache` keeps it static under Cache Components
- `src/lib/frames/drawing.ts`: front-view SVG of a `FrameSpec`, used until product photos exist. With `lensVars`, lens tint follows `--lens-tint` / `--lens-o` (lens previews, photochromic animation); the parent must set them (`lensStyle`)
- `src/lib/site.ts`: `NEXT_PUBLIC_SITE_URL` (canonical, sitemap, JSON-LD) and `ALLOW_INDEXING=true` (off by default: noindex + robots disallow)
- `src/lib/money.ts`: `formatNaira`, `koboToDecimal`
- `src/components/ui/button.ts`: shared button classes (primary red-orange, secondary, inverse)
- Cache Components is on: no `new Date()` or other runtime data in prerendered server components
- Loading states: every `<Suspense>` around request-time data uses a skeleton from `src/components/ui/skeleton.tsx` (shaped like the content, announced once, pulse off under reduced motion), never bare text. Anything reading the browser bag waits for `useCartReady()` so it never flashes "Your bag is empty"
- Links: import `Link` from `@/components/ui/link` (same props as `next/link`), never `next/link` directly. It feeds the top progress bar (`src/components/ui/navigation-progress.tsx`, mounted in the root layout), which shows only when a page change is actually waiting on the network. Navigations started in code: `startTransition(() => router.push(...))` + `useNavigationPending(isPending)`
- After a mutation, confirm in the UI immediately and run `router.refresh()` inside `startTransition`; don't make people wait for the refresh to see that it worked

## Checkout code map
- Flow: lens configurator (`src/components/product/lens-configurator.tsx`) adds to a localStorage bag (`src/components/cart/cart-store.ts`) → `/bag` → `/checkout` → server action `src/app/checkout/actions.ts` (validates, re-prices from the DB via `src/lib/commerce/pricing.ts`, saves a pending `checkouts` row, redirects to Paystack) → Paystack → `/checkout/complete` (read-only status page)
- Orders are created ONLY in `src/app/api/webhooks/paystack/route.ts` → `src/lib/commerce/fulfil.ts`: signature check, re-verify with Paystack's API, amount match, row lock + unique checkout_id for idempotency, conditional stock decrement (sold out → order flagged `needs_attention`, never lost)
- `src/lib/paystack.ts`: API client (shapes checked against PaystackOSS/openapi); `src/lib/email.ts` + `src/lib/commerce/order-email.ts`: Resend over HTTP, off until `RESEND_API_KEY` and `EMAIL_FROM` are set
- The checkout form submits via `onSubmit` + `startTransition`, not the `action` prop, so React doesn't reset fields after a server error

## Shopper accounts code map
- `src/lib/customer-auth.ts` (server) + `src/lib/customer-auth-client.ts` (browser); route `src/app/api/shop-auth/[...all]/route.ts`. Each sign-in runs `linkGuestOrders` (guest orders with the same verified email join the account)
- `src/lib/account/`: `session.ts` (`requireCustomer` for pages, `assertCustomer` for actions), `addresses.ts`, `favourites.ts`, `bag.ts` + `cart-items.ts` (bag lines rebuilt from the catalogue), `prescriptions.ts` (saved = separate consent `saved_at`; reuse makes a new encrypted copy), `suggestions.ts`, `orders.ts`, `next-path.ts` (no open redirects)
- Pages: `src/app/(store)/account/sign-in`, `(signed-in)/` overview, orders, favourites, addresses, prescriptions, settings; mutations in `account/actions.ts`, browser sync in `account/sync-actions.ts`
- Browser: `src/components/account/account-store.ts` (favourites in localStorage for guests, synced when signed in; bag sync; sign-out clears the device), `account-sync.tsx` mounted in the shop layout (no request for guests)
- Checkout pre-fills from saved addresses and uses the account's email; `checkouts.customer_id` → `orders.customer_id` in fulfil. `/checkout/complete` shows owners "save to my account" and "use a saved prescription"
- After sign-in and sign-out, navigate with a full page load (`window.location.assign`): prefetched pages cached the signed-out redirect

## Newsletter code map
- Band at the top of the footer (`src/components/site/newsletter-signup.tsx`) → `src/app/(store)/newsletter/actions.ts` → `src/lib/newsletter.ts`. Double opt-in: stored `pending`, confirm email, `confirmed` only after tapping the button on `/newsletter/confirm` (a button, so email link scanners can't confirm). Links carry an HMAC (`NEWSLETTER_SECRET` or `BETTER_AUTH_SECRET`); nothing secret stored. Same reply for every sign-up (no enumeration); honeypot + per-IP rate limit
- Admin: `/admin/newsletter` (counts) and `/admin/newsletter/export` (CSV of confirmed subscribers with unsubscribe links; audit-logged). Sending newsletters isn't built: use the CSV with a sending tool (ask before adding a paid one)

## Admin and prescriptions code map
- `src/lib/auth.ts`: Better Auth config (passkeys only; invite token passed as the passkey `context`, checked in `resolveUser`, consumed in `afterVerification`; sign-ins audit-logged via `databaseHooks`). Tables `admin_users/sessions/accounts/verifications/passkeys` in `src/db/schema.ts`
- `src/lib/admin/`: `session.ts` (`requireAdmin` for pages, `assertAdmin` for actions), `audit.ts`, `invites.ts` (hashed one-time tokens), `order-status.ts` (allowed status moves)
- Admin passkeys only work on the BETTER_AUTH_URL origin; `/admin/sign-in` on any other address says so and links there
- `src/app/admin/`: overview, orders, order detail (prescription review, status), team (invite, add passkey), audit log; `actions.ts` holds all admin mutations
- Prescriptions: customer uploads on `/checkout/complete` (XHR for real progress and cancel; photos over 1.5 MB are shrunk in the browser to 2,400 px JPEG, which also strips EXIF/GPS: `src/lib/prescriptions/shrink-image.ts`) → `src/app/api/prescriptions/upload/route.ts` (same-origin check, 10 MB, file type by magic bytes, encrypt, store) → `src/lib/prescriptions/{crypto,storage,files}.ts`. Keys `PRESCRIPTION_KEY_<ID>`, current one in `PRESCRIPTION_KEY_CURRENT` (rotation-ready)
- Shop pages live in the `src/app/(store)/` route group (with header/footer); `/admin` has its own layout. Home sections: `src/components/home/`

## Try-on code map
- `src/components/tryon/try-on-dialog.tsx`: "Try on virtually" button and modal on product pages; mounts the launcher only while open
- `src/components/tryon/try-on-launcher.tsx`: client UI; `import()`s the engine on tap (`autoStart` when opened from the dialog). Takes the product's colourways as `frames`
- `src/lib/tryon/engine.ts`: camera, MediaPipe, three.js, iris scaling (never import statically)
- `src/lib/tryon/frame-model.ts`: builds parametric frames from a `FrameSpec` (mm; origin between lens centres; +z towards camera; temples along -z). Future `.glb` models must follow the same conventions
- `src/lib/tryon/frames/catalogue.ts`: `FrameSpec` types and labels (no three.js imports, safe for the page bundle)
- `src/components/tryon/frame-picker.tsx`: colour radio group in the try-on; swaps frames live via `session.setFrame`
- `src/lib/tryon/environment.ts`: in-app browser and camera checks (must stay lightweight)
- `src/lib/frames/geometry.ts`: lens outlines and offsets shared by the 3D builder and the 2D drawings (pure maths)
- `next.config.ts`: CSP `connect-src 'self'` blocks MediaPipe's built-in telemetry; keep it when adding services
