# Project status — 30 November 2026

## Products

| Product | Confirmed in working copy | Changes | Launch status |
| --- | --- | --- | --- |
| Budget & Finance | Native Google Sheet converted from the purchased Excel, budget versus actual, income, bills, expenses, savings and debt, overview charts | Date range set to January 2027; sample paycheck entered; overview recalculates to $2,000 left after $500 sample expenses | Minor fixes: final access permissions and delivery |
| Habits & Goals | Year selector, 12 monthly tabs, goal and checkbox tracking | All month selectors set to 2027; personal test labels and January checkboxes sanitized | Minor fixes: final access permissions and delivery |
| Fitness & Wellness | Dashboard, weight, calorie, workout, habit, meal, groceries, measurements and picture tabs | Start and goal dates set to 2027 | Minor fixes: old example log dates remain in some tabs; review what customers first see |

The original files were not edited. Etsy listing language indicates resale/bundle terms, but the individual purchase license documents were not examined at the user's direction. Do not describe exact license terms as verified.

## Site

- Implemented responsive English landing page at the requested $24.99 one-time price. Real product screenshots now appear in the hero, cards, interactive preview and five-image gallery, each enlarging on click. Loom embed is prepared for an actual recording URL. No fabricated testimonials or outcome claims.
- Created original brand SVG, favicon, OG image, lifestyle illustration and quick-start PDF draft.
- Build and lint passed. Node.js 24 staging server added; compiled `dist/` snapshot included in Git for cPanel cloning. Payment URL and analytics IDs are unset; `VITE_SALES_ENABLED=false` keeps checkout disabled. Draft legal pages and staging robots are noindex.
- GitHub source and deploy-only repositories are synced. The Git-connected Vercel preview is live at `https://templatelover-2027-preview.vercel.app/` and has been checked on desktop and mobile, including the enlarged screenshot view.
- The Loom library is accessible, but no product recording has been made yet. A genuine screen recording and its share URL are needed before the prepared video section is built into the page.
- Existing `templatelover.com` is a WordPress store. Do not replace it or assume its existing checkout configuration is usable.

## Remaining before sales

1. Review the fitness sample data and final planner permissions; test the `/copy` links from a logged-out account.
2. Select a payment processor that accepts resale of PLR templates and works with the actual seller entity. Lemon Squeezy and Gumroad state restrictions against PLR resale; neither is configured here. Confirm processor acceptance in writing where unclear.
3. Configure product, checkout, automatic delivery and an end-to-end test transaction. Finish the PDF with support and final purchase terms.
4. Replace draft privacy, terms and refunds pages with accurate entity, processor, contact, data and policy details.
5. After the user's approval of the Vercel preview, deploy the Git build to the isolated Namecheap/cPanel staging subdomain; then plan production placement alongside the existing WordPress store.

## Product-first storefront update — 1 December 2026

- Reorganized hero and feature sections around the actual three planners and five existing screenshot assets. Removed decorative quote and lifestyle sections; added product navigation, detailed feature inventories, repeated offer links and a mobile offer bar. Price remains $24.99 USD. Checkout stays disabled unless explicitly configured.
- Existing screenshots are still the source of truth; new high-resolution marketing visuals and demo recording remain pending. No fabricated charts, testimonials or checkout claims.
- Updated source and the checked-in staging snapshot together (snapshot JS syntax checked; a fresh npm build/lint and browser QA are still required before production).

## Funnel update — 1 December 2026
Expanded three product sections using owner-supplied descriptions and images. Existing screenshot files are unchanged. Price $24.99 and checkout gate retained. No PLR sales language or unverified seller social proof. Additional habit features should be checked against final commercial sheet before sales. JS syntax checked; fresh npm build and visual QA remain pending. Synchronize the separate Vercel preview repository.

## Gallery and trust update
Added shared interactive product gallery (official/default image first, thumbnails, previous/next and keyboard navigation, existing enlarge dialog), alternating desktop layout (text/image, image/text, text/image) and responsive stacked layout. Existing image files and $24.99 price unchanged. Current inventory: 2 Habit images, 2 Fitness images, 1 Budget image (arrows disabled until another image is added). Added accurate format, payment and delivery information near CTA and Excel FAQ. No false social proof or live payment claims. Source and static preview updated; JS syntax validated; browser QA and fresh npm build remain pending.

## Product section visual refinement
Scoped CSS-only update: natural image dimensions without oversized fixed white frames, centered compact thumbnail controls, single-image controls hidden until additional images are added, tighter headings and feature cards, consistent desktop and mobile spacing. All product content, price, image sources and checkout behavior unchanged. Browser visual verification remains pending.

## Commerce foundation
Checkout, order status, protected test download, authenticated Node SQLite test-order admin and analytics added. Preview is browser-only demo; payment and actual guide/email delivery pending. JS syntax checks passed; full runtime tests pending.

## React back-office V2
Created routed React checkout, order page and sidebar admin (overview, orders/detail, customers, analytics, products, settings). Preserved test-only backend and public funnel, replaced legacy .html pages with redirects. Browser-only demo on preview; server mode requires admin auth. JS syntax checked; source npm build, browser and cPanel runtime QA pending.

Stripe test Checkout adapter and signed webhook added; sandbox credentials and runtime verification pending. No live payments enabled.

## cPanel preparation and admin hardening
Scrypt email/password login, persistent rate limit, credential-bound hashed sessions, admin-only mode, startup app.cjs, health endpoint, preflight and auth integration test added. Syntax checked. Runtime/cPanel verification still required. Public demo not for deployment.

## Fitness gallery
Nine supplied WebP images ordered 01–09, byte-identical to uploads. Fitness hero uses dashboard. Source and deployed dist updated. Other galleries unchanged. Browser check pending.

## Habits and Budget media
Three original PNG images per planner and Habits MP4 as fourth item with play thumbnail and native controls. Server MP4 MIME and range support. Hero previews synchronized. No image transformations. Browser verification pending.


## Hotmart checkout preparation
Offer `ixyvdrvx` uses official inline Checkout Elements. All purchase CTAs in the checked-in staging snapshots lead directly to `/checkout`, without a separate customer form. The staging checkout can accept real payments and displays a preview warning. Enable `VITE_HOTMART_ENABLED=true` and `VITE_SALES_ENABLED=true` for a production source build only after verifying the offer price, delivery, licensing, legal terms, and payment. For the static cPanel snapshot change `tl-hotmart-mode` in `dist/index.html` from `preview` to `live` after those checks. Existing admin is test-only; real Hotmart webhook reconciliation is not configured. No real purchase performed or delivery validated.
