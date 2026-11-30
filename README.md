# TemplateLover — 2027 Life Reset Bundle

English sales page for a bundle of three Google Sheets planners. React, Vite, TypeScript, Tailwind CSS and Lucide. The static `dist/` build can be served by Namecheap cPanel/Apache; Node.js is only needed to build it.

## Local development

Requires Node.js 24. Run `npm ci`, then `npm run dev`. Validate with `npm run build` and `npm run lint`.

## Configuration

Copy `.env.example` to `.env.local`. The sales switch defaults to off. The purchase button stays disabled until `VITE_SALES_ENABLED=true` and `VITE_CHECKOUT_URL` are both configured. The checkout must be a hosted product checkout with confirmed digital delivery. Never put template `/copy` URLs, payment secrets, or private contact data in `VITE_` variables or frontend source. Optional `VITE_GA4_ID` and `VITE_META_PIXEL_ID` scripts load only after the visitor accepts analytics.

## Staging deploy on Namecheap

1. Keep the existing WordPress document root untouched. Create a separate subdomain such as `preview.templatelover.com` with its own document root and SSL certificate.
2. Run `npm ci && npm run build` and upload **the contents of** `dist/` to that document root. `.htaccess` is copied from `public/` into `dist/`.
3. Verify HTTPS, mobile layout, all images, FAQ, privacy links, console, checkout disabled state, and 404s. The staging build has `noindex,nofollow` and robots `Disallow: /`.
4. For production only, once payment and delivery are tested, replace the preview legal pages with accurate final policies and support contact; enable the sales flag, insert the approved checkout URL, remove noindex, restore robots allow plus sitemap, and update canonical/OG URLs to the actual production URL. Build and deploy again.

## Product & delivery boundaries

The page displays original illustrative layouts labeled as such, plus real screenshots of the commercial working copies. The three Google Sheets and PDF guide live separately from this repository; the landing page does not expose their links. Master files must be shared as view-only or `/copy` and delivered only after verified payment. Do not attach the prelaunch PDF to a live product: its links are currently private and its support/terms wording is incomplete.

`PROJECT_STATUS.md` records completed checks and launch blockers. The existing live WordPress store on `templatelover.com` is independent from this page.
