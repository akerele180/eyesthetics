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
- PostgreSQL with Drizzle (suggested, confirm before first migration)
- Custom commerce: our own cart, orders, stock and admin. No Medusa, Shopify or WooCommerce.
- Payments: Paystack (primary), Flutterwave (backup)
- Assets: Cloudflare CDN and R2
- Try-on: MediaPipe Face Landmarker + three.js, on-device only
- Auth: not decided yet

## Hard rules
- Camera video never leaves the device. No upload or server processing of frames.
- Try-on code and `.glb` files load only after the user taps "Try On".
- Catalogue and product pages are statically generated or incrementally regenerated, with `Product` JSON-LD, sitemap and fast LCP (target under 2.5 s on mobile).
- Orders are created from a verified payment webhook, never from the browser redirect. Verify signatures. Handlers must be idempotent.
- Prices are stored as integer kobo (NGN).
- Prescription data is sensitive: encrypt, restrict access, log access. Legal review for Nigerian data protection is pending.
- WCAG 2.2 AA. Fit verdict uses icon + label + colour, never colour alone. Respect `prefers-reduced-motion`.
- Ask before adding any dependency or service with recurring cost.

## Test targets
Chrome on Android, Chrome and Safari on iPhone (both run on WebKit), Chrome on laptop webcams.
In-app browsers (Instagram, WhatsApp) must fall back to "Upload a photo instead".

## Design tokens
Surface `#FAF8F5`, ink `#1C1B1A`, muted stone for secondary text, one accent (deep amber or forest green, undecided).
Editorial serif for headings, grotesque sans for UI. 4 px grid, 8-16 px radii, pill primary buttons, 150-300 ms ease-out motion.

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
- `npm run build` / `npm start`: production build and server
- `npm run lint`, `npm run typecheck`
- No test runner yet

## Try-on code map
- `src/app/tryon/page.tsx`: static page shell
- `src/components/tryon/try-on-launcher.tsx`: client UI; `import()`s the engine on tap
- `src/lib/tryon/engine.ts`: camera, MediaPipe, three.js, iris scaling (never import statically)
- `src/lib/tryon/frame-model.ts`: builds parametric frames from a `FrameSpec` (mm; origin between lens centres; +z towards camera; temples along -z). Future `.glb` models must follow the same conventions
- `src/lib/tryon/frames/catalogue.ts`: sample `FrameSpec` data (no three.js imports, safe for the page bundle)
- `src/components/tryon/frame-picker.tsx`: frame radio group; swaps frames live via `session.setFrame`
- `src/lib/tryon/environment.ts`: in-app browser and camera checks (must stay lightweight)
- `next.config.ts`: CSP `connect-src 'self'` blocks MediaPipe's built-in telemetry; keep it when adding services
