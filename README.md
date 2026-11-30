# TemplateLover — 2027 Life Reset Bundle

English sales page for a bundle of three Google Sheets planners. React, Vite, TypeScript, Tailwind CSS and Lucide. `server.js` serves the built `dist/` directory on Node.js 24 without runtime dependencies.

## Local development

Requires Node.js 24. Run `npm ci`, then `npm run dev`. Validate with `npm run build` and `npm run lint`. Run `npm start` to serve the compiled site on `PORT` (default 3000).

## Configuration

Copy `.env.example` to `.env.local`. The sales switch defaults to off. The purchase button stays disabled until `VITE_SALES_ENABLED=true` and `VITE_CHECKOUT_URL` are both configured. The checkout must be a hosted product checkout with confirmed digital delivery. Never put template `/copy` URLs, payment secrets, or private contact data in `VITE_` variables or frontend source. Optional `VITE_GA4_ID` and `VITE_META_PIXEL_ID` scripts load only after the visitor accepts analytics.

## Staging deploy on Namecheap

1. Keep the existing WordPress document root untouched. Create a separate subdomain such as `preview.templatelover.com` with its own document root and SSL certificate.
2. The repository includes a compiled `dist/` snapshot for Git deployment. Clone the private GitHub repository with cPanel **Git Version Control** into a new application root such as `/home/aminuxri/templatelover-preview-app`, outside `public_html`. Use a read-only GitHub deploy key for this repository.
3. In cPanel **Setup Node.js App**, choose Node.js 24, Production mode, that application root, the preview subdomain URL, and `server.js` as startup file. The compiled server has no runtime dependencies; if cPanel requests NPM install, it can use the included package file.
4. Verify HTTPS, mobile layout, all images, FAQ, privacy links, console, checkout disabled state, and 404s. The staging build has `noindex,nofollow` and robots `Disallow: /`.
5. On future updates, rebuild locally, commit source and the compiled `dist/` files, pull in cPanel, and restart the Node app. For production only, once payment and delivery are tested, replace the preview legal pages with accurate final policies and support contact; enable the sales flag, insert the approved checkout URL, remove noindex in HTML, server headers and robots, restore sitemap, and update canonical/OG URLs to the actual production URL. Build and deploy again.

## Product & delivery boundaries

The hero, product cards, interactive preview and gallery display real screenshots from the commercial working copies, with sample entries. Visitors can enlarge each screenshot and view it at its native size. The optional Loom walkthrough is displayed only when `VITE_LOOM_VIDEO_URL` contains an approved Loom share/embed URL at build time; its player loads on click. The three Google Sheets and PDF guide live separately from this repository; the landing page does not expose their links. Master files must be shared as view-only or `/copy` and delivered only after verified payment. Do not attach the prelaunch PDF to a live product: its links are currently private and its support/terms wording is incomplete.

`PROJECT_STATUS.md` records completed checks and launch blockers. The existing live WordPress store on `templatelover.com` is independent from this page.
