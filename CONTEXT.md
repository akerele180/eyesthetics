# Eyesthetics — Context README

Owner: Tosin Akerele · Last updated: 10 December 2026

## How to use this

Any model picking up this project should read this first. After each milestone or meaningful discussion, update Current status, Decisions, Open questions and the Log.

## Product

Eyesthetics is Tosin's own product: a web-based eyewear store built around live virtual try-on (VTO). The feel is a premium optical boutique crossed with modern tech. The source spec is `deepseek_text_20261208_a2bde5.txt`; the available copy starts at the realism requirements, so earlier sections are not captured here.

## Current status

**Build step 3 (database schema and catalogue) is done (11 December 2026), not yet reviewed.** PostgreSQL 17 runs locally (Homebrew service) with Drizzle 0.45.4. Tables: `products`, `colourways` (with stock) and `lens_options`, with database-enforced rules (stock never negative, prices whole kobo and non-negative, unique slugs and SKUs). The site reads the catalogue through cached queries, so pages are still prerendered and refresh hourly or on an admin edit. Checked: the seed is safe to re-run and keeps real stock counts; bad data is rejected; pages keep serving with the database stopped; unknown URLs return real 404s. Orders, payments and prescriptions come with steps 4 and 5. Next: step 4 (lens configurator, cart, Paystack checkout).

**Build step 2 is rebuilt to Tosin's new direction (11 December 2026), not yet reviewed.** Tosin asked for: try-on as an extra on product pages rather than its own page; a site that looks and works like Warby Parker; a more interesting landing page; and lens advocacy (photochromic, blue-light, computer glasses). Done: Warby Parker-style structure (announcement bar; nav Eyeglasses, Sunglasses, Computer glasses, Lenses; listings with filters and colour swatches; product page with gallery, lens previews, sticky buy box, "Try on virtually" overlay, lens upgrades, cross-sells); new landing page (animated photochromic hero, category tiles, lens section, try-on promo, featured frames, lens finder quiz); lens pages `/lenses`, `/lenses/photochromic`, `/lenses/blue-light`, `/lenses/computer-glasses` with FAQs. `/tryon` and `/shop` are removed and redirect. 8 products (5 eyeglasses, 3 sunglasses) in 2-3 colourways each; all pages prerendered. Try-on overlay tested end to end in headless Chrome with a fake camera (desktop and phone sizes): starts from one tap, colour sync both ways, only our own origin contacted, camera released on close, focus returns. Not yet tested on a real face or device. Warby Parker's site blocks automated reading, so the structure comes from Claude's knowledge of it; Tosin's screenshots would let it be matched more closely.

**Build step 1 (try-on prototype) is done and verified by Tosin (11 December 2026): turning, centring and size are correct on the PC and on an iPhone 14 Pro in Chrome (WebKit), via an ngrok tunnel. Android is not yet tested on a real device. Six parametric sample frames added the same day (route A); next is step 2, the store.** `/tryon` is a static page. Tapping Try On loads three.js and MediaPipe (183 KB gzipped of JS, plus about 18 MB of model and WASM files served from our own origin), opens the front camera, tracks the face, and draws a code-built 50-18-140 frame scaled by iris diameter. A headless Chrome run with a fake camera confirmed: the try-on code isn't loaded before the tap; the model loads on GPU and runs at about 60 fps; after the tap, the only requests are to our own origin; Stop releases the camera and WebGL. Still to verify on real devices: the frame's position, rotation direction and size on a real face. Next: device testing of step 1, then step 2 (storefront shell and design system).

Earlier: planning complete. Tosin chose custom commerce (no Medusa) with a Next.js storefront and Postgres, developing locally first and moving to a VPS later. The build is moving to Claude Code, which starts from this file and CLAUDE.md. First build step: the try-on prototype with a code-built placeholder frame. No build progress has been reported, and there are no 3D frame models yet. Tosin expects most users on laptops or iPhones. StatCounter's October 2026 figures put Android near 87% of Nigerian mobile use, so check this with real analytics. Tosin says many users on both Android and iOS use Chrome; on iPhone, Chrome runs on Apple's WebKit engine, so test it as Safari-class and verify camera permission and PWA install there.

## Decisions

- Launch in Nigeria first. Web-first PWA; no native apps in v1.
- Camera video never leaves the device.
- True-to-size try-on using the iris (about 11.7 mm) as a ruler, with optional card calibration.
- Face-mesh occlusion, lighting adaptation, and a narrow / good / wide fit verdict.
- Try-on by camera or photo upload; lens configurator, prescription upload and guest checkout.
- Design: off-white `#FAF8F5`, 4 px grid, pill primary buttons.
- Brand direction A, chosen by Tosin on 11 December 2026 as a trial (if Tosin doesn't like it, the fallback is a brand refresh): keep the 2021 Eyesthetics logo (red-orange script wordmark over a navy glasses icon) and use its two colours on the calm off-white base. Navy `#05057A` replaces `#1C1B1A` as ink. Red-orange `#F23E0C` is the single accent, which settles amber versus green; `#C8320A` is the text-safe shade for buttons and small text. The guide's yellows and greys are dropped, and its script font (Globie) is used only inside the logo. Source: Google Drive folder "EYESTHETICS" (BRAND GUIDE, logo files, mockups), from February 2021.
- Targets: WCAG 2.2 AA, mobile LCP under 2.5 s, VTO assets loaded only on demand.
- Try-on frames: route B (real `.glb` model per product) is the end goal. Until then, route A: parametric frames built in code from a `FrameSpec`, kept as the fallback for products without a model. Agreed 11 December 2026.
- Stack confirmed in CLAUDE.md: Next.js App Router, custom commerce, Postgres, Paystack (Flutterwave backup), Cloudflare CDN and R2.
- MediaPipe model and WASM are self-hosted (copied in at `npm install`), not loaded from Google's CDN. Agreed 10 December 2026.
- Site-wide CSP `connect-src 'self'`, because MediaPipe sends usage telemetry to Google with no opt-out. New third-party services (Paystack, analytics) must be added to the allow-list.
- Try-on is an add-on on product pages ("Try on virtually" overlay), not a dedicated page. Tosin, 11 December 2026.
- Site structure and patterns modelled on Warby Parker, in Eyesthetics' own brand. Tosin, 11 December 2026.

- Database layer: Drizzle ORM on PostgreSQL. Confirmed by Tosin on 11 December 2026 (new to Drizzle; wants explanations as it's introduced).

## Build phases

1. Commerce foundation
2. VTO proof of concept (2–3 frames)
3. Realism and calibration
4. Integration
5. Hardening

## Suggestions not yet agreed

- Lens claims policy (Claude's proposal, applied in the lens copy; needs Tosin's agreement): argue for each lens on what it really does. Blue-light lenses are sold on comfort and preference, not on eye strain, sleep or eye protection (Cochrane review, Singh et al., 2023: may not reduce eye strain from computer work; sleep evidence mixed; no evidence on eye damage). Photochromic copy states the limits (weaker in cars, less dark in heat). Nigerian advertising rules (ARCON, FCCPC) need claims to be substantiated, which is another reason to keep to this.
- Build the VTO proof of concept before the commerce foundation.
- Treat iris-based sizing as an estimate unless card-calibrated.
- Leave progressive lenses out of v1, or verify them manually (they need fitting height).
- Add photo-upload try-on to a build phase. Proposed stack (not agreed): Next.js storefront for SEO, Convex for backend and custom commerce and prescription workflow, Clerk with guest checkout, Paystack for payments, MediaPipe Face Landmarker plus three.js loaded only on Try On, compressed .glb assets, CDN-hosted images. Alternatives considered: Medusa or Vendure for commerce, WooCommerce for a fast launch, Shopify or Bumpa as hosted platforms (Shopify Payments is not available in Nigeria, so Paystack or Flutterwave would be needed). Decision pending from Tosin. Tosin's stated stack priorities: scalability, reliability, high SEO and low cost, even if more work is needed. Claude's updated lean (not agreed): Next.js with static and incremental rendering, custom commerce on managed Postgres (Medusa dropped by Tosin's choice), Cloudflare CDN and R2 for assets, Paystack with Flutterwave as backup. Convex is now the less preferred option because of usage-based cost and lock-in at scale. Medusa core is MIT-licensed and free to self-host; Medusa Cloud hosting and the Enterprise features (RBAC, SSO) are paid. Self-hosting costs roughly $29 to $59 a month on a VPS plus Tosin's time (as of October 2026).
- For the Nigeria launch: Paystack or Flutterwave, WhatsApp or email for prescriptions, testing on iPhone Safari, laptops and mid-range Android, darker skin tones, low light and in-app browsers.

## Open questions

- Product photography is now the biggest gap: Warby Parker's look depends on it (front, angle and on-face shots, lifestyle images). The drawings are a stand-in.
- Lens prices (placeholders: photochromic ₦25,000, blue-light ₦15,000, computer ₦20,000) and what's "included with every pair" (anti-reflective, scratch-resistant, UV, single-vision prescription) are business decisions, and must match the lens supplier's specs.
- Claims to check against a source before launch (the source pages wouldn't load for Claude): AAO's 20-20-20 guidance; "no good evidence screen light damages eyes"; UV and cataract link; photochromic timings and the heat effect; "most windscreens block UV". The home page also promises encrypted prescriptions (build step 5 must deliver it) and sunglasses list a "hard case".
- Is "Computer glasses" right as a top-level nav item (it links to the lens page), or should it become its own product category?
- Domain name (needed for `NEXT_PUBLIC_SITE_URL`: canonical URLs, sitemap, structured data).
- Product photography: the drawings are a stand-in. Real photos (front, angle, on-face) are needed before launch and for Google merchant listings.
- Fonts: Fraunces (serif) and Hanken Grotesk (sans) are placeholders that Claude chose for the prototype. The 2021 guide names Globie (script, headers) and Nexa Light (sans, sub-headers). Suggestion, not agreed: Globie only in the logo, Nexa or a similar geometric sans for the interface. The web licence and cost of Nexa are not yet checked.
- The 2021 guide's title reads "BEX SALON AND SPA STYLE GUIDE", probably left over from a template. Its red swatch (`#EF4437`) also differs from the logo file (`#F23E0C`); we use the logo's colour.
- Prototype limits to address in phase 3 (realism): no occlusion (temples can draw over the face when the head turns); an orthographic camera (no perspective); iris sizing is an estimate; the head-pose direction still needs checking on a real face.
- Photo-upload try-on: the fallback button exists but only shows "coming in a later build".

- Paystack or Flutterwave?
- Custom stack or existing commerce platform?
- How to source the `.glb` frame models (route B)? Options: supplier CAD files, a 3D artist, or a 3D scan.
- How are inventory, orders and prescription review managed?

## Log

- 11 December 2026: Built step 3. Installed PostgreSQL 17 with Homebrew (runs as a login service), `drizzle-orm` 0.45.4, `drizzle-kit` 0.31.11, `postgres` 3.4.11 and `tsx`, all free and pinned. Wrote the schema, first migration (`drizzle/0000_catalogue.sql`) and an idempotent seed. Moved the placeholder catalogue and lens prices into the database; pages read them through `"use cache"` queries tagged `catalogue`. Found that unknown product URLs returned 200 (Cache Components streams the shell before `notFound()` runs), so split the routes into `/eyeglasses` and `/sunglasses` folders and added `src/proxy.ts` to return real 404s. Added a branded 404 page.
- 11 December 2026: Rebuilt step 2 to Tosin's direction (see Current status). Removed `/tryon` and `/shop` (redirects in `next.config.ts`). Products now have colourways, fit (narrow, medium, wide from total width), material and colour family for filters. Added `src/lib/catalogue/lenses.ts`, the try-on dialog, the lens pages and the lens finder. Frame drawings can now take their lens tint from CSS variables, which drives the lens previews and the animated photochromic demo. Fixed a bug where an SVG id with a space made lenses render black. Research: Warby Parker blocked automated fetches; the Cochrane blue-light review was read, and the AAO and AOA pages were not reachable.
- 11 December 2026: Built step 2. Header (logo, Shop, Try on) and navy footer; home page (hero, how it works, three frames); `/shop` grouped by eyeglasses and sunglasses; product pages with price, colour, size, measurements, description, `Product` and `BreadcrumbList` JSON-LD, canonical URL and the embedded try-on. Moved the lens-outline maths into `src/lib/frames/geometry.ts` so the 3D builder and the new SVG drawings share it (the 3D output is unchanged in intent; not re-tested on a face). Added placeholder catalogue (`src/lib/catalogue/products.ts`, prices ₦45,000 to ₦65,000), sitemap, robots and an indexing switch. No new dependencies; shadcn/ui is deferred until a step needs dialogs or selects. Checked with screenshots at desktop and phone widths, and verified the build is fully static.
- 11 December 2026: Tosin shared the 2021 brand guide (Google Drive). Claude compared it with the planned premium direction and offered three options; Tosin chose A, the hybrid, on trial. Changes: colour tokens (navy ink, red-orange accent, text-safe `accent-strong`), red-orange main buttons on `/` and `/tryon`, and the cleaned logo SVGs in `public/brand/` (converted from CorelDRAW's UTF-16 export to plain shapes; no scripts in the originals). The home page now shows the wordmark. Tosin has not yet seen the result.

- 11 December 2026: Added route A: parametric frame builder (rectangle, round, oval, cat-eye, aviator, browline; acetate, tortoiseshell, crystal and metal materials; nose pads, double bridge, browline bar, wrap) and six sample frames with placeholder names (Adaeze, Tunde, Amara, Kola, Zainab, Emeka). A frame picker on `/tryon` swaps frames live. Frames were checked by rendering them to screenshots; Tosin has not yet seen them on a face.
- 11 December 2026: Phone test first failed: Next's dev server blocked the ngrok hostname, so the page never hydrated. Fixed with `allowedDevOrigins`. Removed `dev:https` (mkcert falls back to HTTP). Tosin confirmed the try-on works fully (turning, centring, size) on an iPhone 14 Pro in Chrome and on the PC. Tosin wants a more custom frame than the placeholder.
- 10 December 2026: Built step 1. Scaffolded Next.js 16.5 (App Router, TypeScript, Tailwind v4, npm). Added `three`, `@mediapipe/tasks-vision` and `@types/three`, all free. Built `/tryon` with on-tap loading, iris-based scaling (larger of the horizontal and vertical ring diameters, averaged over both eyes, smoothed with a One Euro filter), head pose from MediaPipe's transformation matrix, in-app browser fallback, error states, a measurements panel, and a Stop button that releases the camera. Found and blocked MediaPipe's telemetry POST to `odml.pa.googleapis.com` with a CSP. Not yet tested on a real face or device.
- 8 December 2026: Reviewed the spec, confirmed this is Tosin's product, and created this README. Confirmed Nigeria as the first launch market. Noted there are no 3D models yet; a code-built placeholder frame is suggested for the proof of concept. Tosin confirmed going ahead with the build. Tosin worried about future Medusa or service payments and said he does not mind building the commerce layer from scratch, and then chose the from-scratch route: custom commerce on Next.js and Postgres, with no Medusa. Claude's suggested details (not yet confirmed): Drizzle as the database layer, integer kobo for prices, Cloudflare R2 for assets, and auth still to be chosen. He also wants to move the build into Claude Code, using this README as the starting context.
