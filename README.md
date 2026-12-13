# TemplateLover — 2027 Life Reset Bundle

English sales page for a bundle of three Google Sheets planners. React, Vite, TypeScript, Tailwind CSS and Lucide. `server.js` serves the built `dist/` directory on Node.js 24 without runtime dependencies.

## Local development

Requires Node.js 24. Run `npm ci`, then `npm run dev`. Validate with `npm run build` and `npm run lint`. Run `npm start` to serve the compiled site on `PORT` (default 3000).

## Configuration

Copy `.env.example` to `.env.local`. The sales switch defaults to off. The purchase button stays disabled until `VITE_SALES_ENABLED=true` and `VITE_CHECKOUT_URL` are both configured. The checkout must be a hosted product checkout with confirmed digital delivery. Never put template `/copy` URLs, payment secrets, or private contact data in `VITE_` variables or frontend source. Optional GA4 and Meta Pixel scripts load only after the visitor accepts analytics. The TemplateLover dataset ID is configured in `public/assets/tl-tracking-v1.js`; its purchase event must be configured with verified Hotmart payment data, not with a checkout click.

## Staging deploy on Namecheap

1. Keep the existing WordPress document root untouched. Create a separate subdomain such as `preview.templatelover.com` with its own document root and SSL certificate.
2. The repository includes a compiled `dist/` snapshot for Git deployment. Clone the private GitHub repository with cPanel **Git Version Control** into a new application root such as `/home/aminuxri/templatelover-preview-app`, outside `public_html`. Use a read-only GitHub deploy key for this repository.
3. In cPanel **Setup Node.js App**, choose Node.js 24, Production mode, that application root, the preview subdomain URL, and `server.js` as startup file. The compiled server has no runtime dependencies; if cPanel requests NPM install, it can use the included package file.
4. Verify HTTPS, mobile layout, all images, FAQ, privacy links, console, checkout disabled state, and 404s. The staging build has `noindex,nofollow` and robots `Disallow: /`.
5. On future updates, rebuild locally, commit source and the compiled `dist/` files, pull in cPanel, and restart the Node app. For production only, once payment and delivery are tested, replace the preview legal pages with accurate final policies and support contact; enable the sales flag, insert the approved checkout URL, remove noindex in HTML, server headers and robots, restore sitemap, and update canonical/OG URLs to the actual production URL. Build and deploy again.

## Product & delivery boundaries

The hero, product cards, interactive preview and gallery display real screenshots from the commercial working copies, with sample entries. Visitors can enlarge each screenshot and view it at its native size. The optional Loom walkthrough is displayed only when `VITE_LOOM_VIDEO_URL` contains an approved Loom share/embed URL at build time; its player loads on click. The three Google Sheets and PDF guide live separately from this repository; the landing page does not expose their links. Master files must be shared as view-only or `/copy` and delivered only after verified payment. Do not attach the prelaunch PDF to a live product: its links are currently private and its support/terms wording is incomplete.

`PROJECT_STATUS.md` records completed checks and launch blockers. The existing live WordPress store on `templatelover.com` is independent from this page.

## Commerce foundation (test only)
Checkout /checkout.html, status /order.html, admin /admin.html. Node 24 SQLite stores test orders and admin sessions in a private directory outside dist. Configure COMMERCE_TEST_MODE=true, COMMERCE_ADMIN_PASSWORD (unique secret, minimum 16 chars), COMMERCE_ORIGIN (exact HTTPS origin, no trailing slash), optional COMMERCE_DATA_DIR outside web roots. Cookie Secure defaults on; false only for localhost HTTP. Never commit credentials or database. Use cPanel environment variables and a private application root. Admin login required in server mode. Test orders accept example.com emails only; admin confirms/cancels/refunds test orders. Sample PDF has no actual product links. Preview repo uses explicitly labeled browser-only demo; fictional orders in localStorage, current order in sessionStorage; no real admin data or payment.
Do not enable sales yet: Stripe/Hotmart provider adapter, verified webhook, idempotency, actual payment/refund reconciliation, private commercial PDF, email delivery/recovery, final licensing and policies remain pending. Real revenue remains zero. Payment rate is paid orders/created orders, not visitor conversion. Fresh Node integration tests and browser QA remain pending.

## React back-office
Clean paths: /checkout, /order/:id, /admin, /admin/orders, /admin/orders/:id, /admin/customers, /admin/analytics, /admin/products, /admin/settings, /admin/login. Node handles SPA fallback for these paths; legacy .html paths redirect. React navigation uses the native History API (no extra router dependency). Existing server-side API/session protection remains. Preview uses explicit HTML demo marker; production source has no demo marker. Real payments and delivery remain off. Use Node server instead of static-only deployment for server order data. Verify node:sqlite and writable private disk on cPanel before enabling test mode.

## Stripe Checkout (test only)
Configure COMMERCE_TEST_MODE=true, COMMERCE_PROVIDER=stripe, COMMERCE_ORIGIN=https://your-node-domain (no trailing slash), COMMERCE_ADMIN_PASSWORD (16+ chars), STRIPE_SECRET_KEY (test only) and STRIPE_WEBHOOK_SECRET in the private Node environment. Register POST /api/commerce/stripe/webhook in same sandbox for checkout.session.completed, checkout.session.async_payment_succeeded, checkout.session.async_payment_failed, checkout.session.expired and charge.refunded (snapshot events). Fixed USD 24.99, hosted card checkout, signed raw payload verification, repeat-safe state transitions; full refund revokes download. Only sample PDF. Partial refunds, disputes, recovery email, commercial PDF and live sales remain unsupported. Preview remains browser-only demo. Use fictional @example.com addresses. Never commit keys; no live keys accepted.

## Current cPanel deployment and administrator setup
Follow [DEPLOY_CPANEL.md](DEPLOY_CPANEL.md). It supersedes earlier password and startup instructions: use app.cjs and COMMERCE_ADMIN_EMAIL + COMMERCE_ADMIN_PASSWORD_HASH. Authentication independent of checkout. Run node --test tests/admin.test.mjs on Node 24.
