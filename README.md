# Aureson Apparels — storefront, admin & payments

React + TypeScript + Vite + Tailwind CSS + Framer Motion + Lenis (smooth scroll), with Supabase (auth, database, storage) and Razorpay payments through Vercel serverless functions. Theme: moonlight silver surfaces, charcoal grey panels and text, and signal red used only for accents. Motion: brand intro, silver curtain page transitions, scroll progress bar, parallax and mouse-parallax hero, 3D tilt with glare on cards, magnetic buttons, count-up stats, category marquee, a scroll-pinned "how it works" section, hide-on-scroll header with a shared-layout nav underline, and inertial smooth scroll on desktop. Touch devices keep native scrolling, and everything switches off for "reduce motion".

> **Read this first — what is and isn't verified** (full list at the bottom)
> **Verified:** `npm run typecheck`, `npm run build` and `npm run test:logic` (50 checks) pass. All SQL migrations (001 to 010) were run, twice, on an in-process PostgreSQL with Supabase stand-ins, and over 100 scenario checks passed: payments, stock holds, expiry, coupon limits, refunds, manual orders, row-level security and storage rules. The server endpoints were exercised with simulated Supabase and Razorpay responses.
> **Not verified:** nothing has run against a **real** Supabase project, Razorpay account, Resend domain or Vercel deployment, and nothing was tested in a browser. Credentials are the only missing input: follow the "Go live" checklist in section 8, and use **Admin → System status** to confirm each connection.

## 1. Run locally
```bash
npm install
cp .env.example .env      # then fill it in (see below)
npm run check:env         # tells you what is missing or wrong, without printing secrets
npm run typecheck && npm run build   # must pass before deploying
npm run dev                          # storefront on http://localhost:5173
```
`npm run dev` serves only the storefront. To run the payment and email functions locally too, use the Vercel CLI: `npx vercel dev` (put the server-only variables in `.env` too; `.env` is git-ignored).

## 2. Supabase setup
1. Create a project at supabase.com. Copy the **Project URL** and the **anon public key** (Settings → API).
2. **Quickest way:** open `supabase/setup_all.sql`, copy everything, paste it into Supabase → SQL Editor and click **Run**. It contains migrations 001 to 010 (without the optional 005) in the right order and is safe to run again. Then run `npm run check:supabase` to confirm. (`npm run bundle:sql` rebuilds that file if a migration changes.)

   Or run the individual files **in order**. Every file can be run again safely, so if one stops with an error, fix the cause and re-run it.

   | File | What it sets up |
   |---|---|
   | `001_schema.sql` | Tables, payment functions, webhook log |
   | `002_rls.sql` | Row-level security: who can read and write each table |
   | `003_storage.sql` | Storage buckets and their rules |
   | `004_seed.sql` | Categories and default settings |
   | `005_sample_products_OPTIONAL.sql` | Placeholder demo products (fake prices and stock: delete before launch). Optional |
   | `006_content_offers.sql` | Upper/lower body categories, product page fields, discounts, coupons, banners, videos, editable site content |
   | `007_growth_orders.sql` | Stock holds at checkout, manual orders, GST invoice numbers, wishlist, newsletter, SEO fields, popularity |
   | `008_product_3d.sql` | 360° photo sets and 3D (GLB) models per product, product-media bucket |
   | `009_order_status_expired.sql` | The `expired` order status (its own file: Postgres needs it committed before use) |
   | `010_ecommerce_hardening.sql` | Admin cannot edit order totals; stock follows order status; late-payment, coupon-limit and refund handling; unpaid-order cleanup and its 10-minute schedule; stricter upload rules |

   After running 010, the **Messages** panel may show `pg_cron job scheduled`. If it says `NOT scheduled`, open Supabase → Integrations → Cron, enable **pg_cron**, then run the last `do $$ ... $$` block of 010 again. Until then the daily Vercel job (section 4) does the same cleanup once a day.
3. Authentication → URL Configuration: set **Site URL** to your Vercel URL (or your own domain) and add Redirect URLs `https://YOUR-SITE/login` and `https://YOUR-SITE/reset-password` (plus `http://localhost:5173/**` for local work).
4. **Create the first admin** (safe, role is never settable from the browser):
   - Register normally on the site, confirm the email, then in the SQL Editor run:
   ```sql
   update public.profiles set role = 'admin' where email = 'YOUR-EMAIL@example.com';
   ```
   - Sign in at `/staff-login`. Later staff can be promoted the same way (or by an existing admin).
5. Never put the **service_role** key in any `VITE_*` variable. It belongs only in Vercel's environment settings. (`npm run check:env` and Admin → System status both detect this mistake.)
6. Authentication → Providers → Email: keep **Confirm email** on. Sign-up and password-reset emails are sent by Supabase itself, not Resend. For a branded sender, set up **custom SMTP** (Authentication → SMTP Settings) using your Resend SMTP details.
7. Authentication → Policies (or Rate limits): keep Supabase's default sign-in rate limits. For admin accounts, consider turning on multi-factor sign-in.

## 2b. Resend (email)
1. In Resend, your domain is already verified. Create an API key.
2. In Vercel → Project → Settings → Environment Variables add `RESEND_API_KEY`, `MAIL_FROM` (e.g. `Aureson Apparels <orders@auresonapparels.com>`, must be on the verified domain) and `MAIL_TO_SALES` (default `sales@auresonapparels.com`).
3. What it sends: enquiry and bulk forms (when the customer picks Email or Both) to sales plus an acknowledgement to the customer; "order paid" emails to the customer and to sales; and "Email customer this status" from Admin → Orders. If the keys are missing, mail is skipped and everything else still works.

## 2c. Growth features (new in this version)
- **Vercel variables:** `SITE_URL` (your live address, used in emails, sitemap and robots), `NEWSLETTER_SECRET` (any long random text, signs confirm/unsubscribe links), optional `INSTAGRAM_ACCESS_TOKEN` (automatic Instagram grid).
- **Admin → Site content** now has groups: *SEO & tracking* (Google Analytics ID, Meta Pixel ID, default title/description/share image), *Instagram*, *Newsletter* (welcome coupon), *Delivery* (delivery days), *Invoice* (business name, address, GSTIN, GST rate, HSN).
- **Tracking** loads only after the visitor accepts the cookie bar. Add your privacy wording to the Privacy policy.
- **Sitemap and robots** are served at `/sitemap.xml` and `/robots.txt`. Submit the sitemap in Google Search Console.
- **Page titles and product schema** are set by the browser after the page loads. Google reads this, but social apps (WhatsApp, Facebook) only see the default share tags, not per-product ones. Per-product share previews need server rendering, which is not part of this project.

## 3. Razorpay setup
1. In Razorpay (start in **Test mode**) copy the Key ID and Key Secret.
2. Dashboard → Settings → Webhooks → Add: URL `https://YOUR-SITE/api/razorpay-webhook`, set a secret, and enable `payment.captured`, `payment.failed`, `order.paid` and `refund.processed`. The secret you type there is `RAZORPAY_WEBHOOK_SECRET`.
3. Make sure payment capture is **automatic** (Settings → Payment Capture). The server only marks an order paid when Razorpay reports the payment as `captured`.
4. Enable UPI, cards and net banking. There is no COD in this project. EMI and Pay Later can be turned on in the Razorpay dashboard; checkout already asks for them, they show only when the account and order are eligible.
5. **Refunds:** from Admin → Orders, open a paid online order and use **Refund through Razorpay** (blank amount = everything still refundable). A refund made in the Razorpay dashboard is picked up through the `refund.processed` webhook. Either way, a full refund moves the order to Refunded and puts the stock back; a partial refund is written in the order's internal note.
6. When you have the keys, open **Admin → System status → Also test Razorpay and email keys** to confirm they work.

## 4. Deploy to Vercel
Push to GitHub, then Vercel → Add New → Project → import the repository. Vercel reads the Vite settings and `vercel.json` (build `vite build`, output `dist`, SPA routing, security headers). All 16 endpoints are served by **one** Vercel function, `api/router.ts`: `vercel.json` rewrites `/api/<name>` (and `/sitemap.xml`, `/robots.txt`) to `/api/router?route=<name>`, and the router runs the matching code from `server/` (the list is `server/routes.ts`, the glue is `server/adapter.ts`). The URLs are unchanged, including the Razorpay webhook and the cron path. It is one function because **the free Hobby plan allows only 12 functions per deployment and every file in `api/` counts as one**; `npm run test:logic` fails if `api/` grows past 12. To add an endpoint, write `server/<name>.ts` (exporting `handler`) and add it to `server/routes.ts`. The Vercel build skips the TypeScript check so a deploy is not blocked by it; run `npm run typecheck` on your computer before you push.

### First deploy, step by step
1. **GitHub:** put the project in a GitHub repository (`.env` is git-ignored, so your keys are not uploaded).
2. **Vercel → Add New → Project → Import** that repository. Leave the framework as Vite: `vercel.json` already sets the build command, output folder, routing, cron and security headers.
3. **Environment Variables → Import .env**, and choose your local `.env` (or paste it). Then fix two values for the first deploy: set `SITE_URL` and `VITE_SITE_URL` to your Vercel address (for example `https://your-project.vercel.app`) until your own domain is attached. Anything still a placeholder (Razorpay, Resend) can be filled in later.
4. **Deploy.** Then in Supabase → Authentication → URL Configuration, set the **Site URL** to the Vercel address and add Redirect URLs `https://YOUR-SITE/login` and `https://YOUR-SITE/reset-password`.
5. Register on the live site, confirm the email, make yourself admin (section 2), sign in at `/staff-login` and open **Admin → System status**.
6. After changing any `VITE_` variable, redeploy: those are baked in when the site is built.

**Writing server code:** in `api/`, `server/` and `shared/`, write relative imports **with a `.js` extension** (`import { json } from './_lib.js'`). The project is an ES module, and Node refuses extensionless imports, which would stop every endpoint from loading if Vercel does not bundle them. TypeScript and Vite resolve the `.js` to the `.ts` file automatically.

Environment variables (names only, set the values in Vercel → Project → Settings → Environment Variables):

| Name | Used by | Secret? |
|---|---|---|
| `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` | browser | no (public by design) |
| `VITE_RAZORPAY_KEY_ID` | browser (fallback only) | no |
| `VITE_WHATSAPP_NUMBER` (default `918870972097`), `VITE_INDIAMART_URL` (optional), `VITE_SITE_URL` | browser | no |
| `VITE_THEME` (`pastel` default, `bento` or `sport`) | browser | no |
| `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` | functions only | **yes** |
| `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET` | functions only | **yes** |
| `RESEND_API_KEY` (and `MAIL_FROM`, `MAIL_TO_SALES`) | functions only | **yes** (key) |
| `NEWSLETTER_SECRET`, `CRON_SECRET` | functions only | **yes** |
| `SITE_URL`, `INSTAGRAM_ACCESS_TOKEN` | functions only | token: **yes** |

`.env.example` lists every variable with a hint, and `npm run check:env` checks your `.env` against it.

Set `SITE_URL` to your live address. If it is missing, emails and the sitemap use `VERCEL_PROJECT_PRODUCTION_URL`, which Vercel sets itself. `VITE_*` values are baked in when the site is built, so redeploy after changing one.

**Scheduled cleanup:** `vercel.json` runs `/api/cron-cleanup` once a day (03:00 UTC). Vercel sends your `CRON_SECRET` with the call, so set `CRON_SECRET` to a long random string; without it the job refuses to run. It expires unpaid orders, releases stock holds and deletes abandoned enquiry uploads. The 10-minute database schedule from migration 010 is the main cleanup. Vercel's free Hobby plan only allows daily crons, which is why both exist.

**Plan limits:** Vercel's Hobby plan is meant for personal, non-commercial use, and has historically limited the number of functions per deployment (this project has 16). A real shop should be on a paid plan; check Vercel's current limits before deploying.

Routing: every page opens the app, `/sitemap.xml` and `/robots.txt` are served by their functions, and the functions live under `/api/<name>`. Check a preview deployment with `TESTING.md` before you point the live domain at it.

### How payment is secured
1. `create-razorpay-order` checks the user's Supabase token, loads **prices and stock from the database**, calculates shipping on the server, creates the order (status `pending_payment`) and the Razorpay order.
2. After checkout, `verify-payment` checks the HMAC signature **and** re-fetches the payment from Razorpay, then calls the database function `mark_payment_paid`, which is atomic and idempotent.
3. `razorpay-webhook` verifies the signature on the raw body, skips duplicate event IDs through `webhook_events`, and uses the same database function. The browser callback alone is never trusted.
4. The browser cannot insert orders or payments (no RLS policy allows it) and cannot change its own role.
5. Admins edit orders from the browser, but only the **status, courier, tracking number and internal note** (column-level permission, migration 010). Totals, owner and invoice number cannot be changed from the browser by anyone.

### Orders, stock and refunds: how it works
Stock is **held at checkout and taken when payment is confirmed**. (Older notes saying stock is "not reserved at checkout" are wrong; migration 007 added the hold.)

| Moment | What happens |
|---|---|
| Customer starts paying | Order is created as `pending_payment` and the pieces are **held for 30 minutes**. Other customers cannot buy the held pieces; the same customer retrying does not compete with themselves. Two checkouts for the last piece: the second is refused. |
| Payment confirmed (browser callback or webhook, whichever comes first) | Order becomes `paid`, stock is **taken once**, the hold is released, the coupon use is counted, the invoice number is issued, emails go out once. |
| Payment fails or the window is closed | Order stays unpaid and the customer can retry. The hold simply stops counting after 30 minutes. |
| 60 minutes unpaid | The cleanup job marks the order **Expired** and removes its hold. |
| Customer pays *after* it expired (slow UPI, delayed webhook) | The payment is **accepted** and the order becomes `paid`. If the stock was sold meanwhile, the order is flagged **Needs attention** with an `OVERSOLD` note so you can refund or restock. Stock never goes below zero. |
| Coupon with a limit, two payments at once | The coupon row is locked: only the allowed number of uses is counted. The extra order is still accepted (the customer has paid) and flagged `COUPON LIMIT` for you to see. |
| Admin sets Cancelled or Refunded | Stock goes back, once. Setting it back to Paid takes the stock again (and refuses if there is not enough). |
| Payment arrives for an order you already cancelled | Recorded and flagged `PAID AFTER CANCEL` so you refund it. |
| Manual order marked Paid / Processing / Shipped / Delivered | Stock is taken at once and an invoice number is issued. |
| Manual order **Awaiting payment** | **Takes no stock** and has no invoice. When you later mark it paid, the stock is taken then (refused if not enough). |
| Refund (dashboard or in-app) | Full refund: order Refunded, stock back, payment marked refunded. Partial refund: noted on the order. Repeated refund events change nothing. |

Orders flagged **Needs attention** in Admin → Orders always explain why in the Internal note.

## 5. Where things are
- `src/` is the storefront, with `pages/admin/` for the admin dashboard. `src/index.css` holds the glossy theme (`.glass`, `.gloss-card`, `.btn-*`). `src/components/motion.tsx` holds the reusable animations.
- `shared/shipping.ts` holds the shipping rules, used by both the browser and the server.
- `api/router.ts` is the single serverless function; `server/routes.ts` lists the 16 endpoints it serves. `server/` has the function code (Razorpay, email, newsletter, enquiries, admin orders). `supabase/migrations/` has the SQL.
- `public/` has the logo files made from the logo you sent.

## 6. Assumptions and gaps (please review)
- **Shipping rule:** "Tamil Nadu ₹50 per kg; India ₹100 per T-shirt or below 1 kg up to 3 T-shirts" was read as: TN = ₹50 × kg (default 250 g per piece), rest of India = ₹100 per slab of 3 T-shirts. Rates are editable in Admin → Settings. Tell me if you meant something else.
- **Example products:** `npm run seed:samples` adds 14 example products (every garment type, with colours, sizes and uneven stock) to your Supabase project so the storefront looks populated; `npm run seed:samples -- --dry` previews it and `npm run seed:samples -- --remove` deletes them all. Every slug starts with `sample-`. **Prices, GSM, descriptions and stock are placeholders: delete or replace them before going live** (Admin → Products, or the remove command). No sample reviews are added, on purpose.
- **Reference images:** products without photos show drawn reference illustrations (front, back, a close-up and every colour on the product page, marked "Reference image"; the matching garment on cards; a lineup on the home banner; "Shop by garment" tiles on the home page). They are replaced as soon as you upload real photos in Admin.
- **Product photos are placeholders** (brand-coloured T-shirt illustrations). Upload your real photos in Admin → Products. Stock photos from Pinterest and similar sites were not used because they are copyrighted.
- **Dependency note (`npm audit`):** `react-router-dom` 6.30.6 is the last 6.x release, and the advisories it lists (open redirect via a backslash in links, a slow-matching ReDoS on very long paths, server-rendering hydration) are fixed only in version 7, which has breaking changes. Practical exposure here is low: the site is browser-only (no server rendering) and the only post-login redirect comes from router state the app sets itself, never from a URL parameter. Plan the version 7 upgrade as maintenance after launch.
- **Catalogue, prices, size chart, review videos and policy text** were not provided. The size chart on product pages is indicative. Policy pages are drafts built from your answers, so have them reviewed. No fake testimonials are included.
- Emails go through Resend (see 2b). WhatsApp is not automated: the enquiry form opens a prefilled WhatsApp chat from the customer's own phone, and Admin → Orders has a "WhatsApp customer" button. Automatic WhatsApp needs the WhatsApp Business API.
- **Reference site thedaemon.in could not be opened** from the build environment, so the layout follows your written description, not that site.
- **Home order** (top to bottom): instruction steps, banner (image only, links to /shop, 21:9 desktop / 9:16 mobile), "Wear the Comfort" with the landscape video carousel, auto-scrolling reviews, Upper body / Lower body boxes, FAQ. Change wording and images in Admin → Site content; banners and videos have their own admin pages.
- **Discount rule:** a product's discount % and its bulk tiers do not stack; the better one applies. Coupons apply after that. Admin → Offers & coupons, and per product in Admin → Products.
- **Reviews:** signed-in customers can review a product; reviews wait for approval in Admin → Reviews.
- **Logic tests:** `npm run test:logic` checks pricing, coupons, shop filters, GST maths, pincode rules and the environment validation (50 checks).
- **Stock reservation:** see "Orders, stock and refunds: how it works" in section 4. The pieces are held for 30 minutes while the customer pays and taken when payment is confirmed.
- **Invoices (shop orders only):** every paid shop order gets an invoice number (AUR/2627/00001, financial-year based) and a printable invoice at `/invoice/:id` (button “Download invoice (PDF)”, choose Save as PDF in the print window; customers also get it from Orders → Download invoice). Custom and bulk jobs do not get one from the website. **GST assumption:** prices are GST-inclusive with one rate for the whole invoice (default 5%); set the rate, GSTIN and HSN in Admin and confirm with your accountant. No GSTIN = plain invoice without a GST split.
- **Manual orders:** Admin → New manual order, for phone/WhatsApp/counter sales of shop products. When created as Paid / Processing / Shipped / Delivered, stock is reduced and an invoice number is issued. When created as **Awaiting payment**, it takes no stock and has no invoice until you mark it paid. You can email the summary.
- **Interactive product viewing:** product pages show Photos by default. If you add a 360° photo set (12 to 36 photos, Admin → Products) a "360°" tab appears: drag, swipe or use arrow keys to turn the product. If you upload a `.glb` model a "3D" tab appears (Three.js, loaded only when opened; falls back to photos if WebGL or the file fails). Nothing is shown for products without these assets. Run migration `008_product_3d.sql` first. Draco-compressed GLBs are not supported yet. The old in-code "cut-out" garment (a flat outline extruded into a slab, shown for products with no model) looked like a toy, so it is switched off: the hero, cards and product page show the photo, or the studio artwork until photos exist. It can be brought back with `FEATURES.proceduralGarment3D` in `src/lib/config.ts`.
- **Bulk orders:** no live estimate. The page only collects the requirement and emails it to sales@auresonapparels.com (and/or WhatsApp, whichever channel the customer picks).
- **Instagram:** every tile, image or video, opens the post (or your Instagram page if no link). Add an optional video per tile in Admin → Site content; the auto feed also returns videos.
- **Theme:** cement grey surfaces (`cement` scale in tailwind.config.js, `src/index.css`).
- **Newsletter:** double opt-in (people confirm by email), unsubscribe link in every mail, send from Admin → Newsletter (max 1000 per send).
- **Pincode check:** uses India Post's free public lookup from the visitor's browser. If it is unreachable, only Tamil Nadu is detected and the estimate is marked approximate. Delivery days are set in Site content.
- **Wishlist and recently viewed:** guests keep them in the browser; signed-in customers' wishlists sync to their account.
- IndiaMART and Instagram are links only (set `VITE_INDIAMART_URL`). Public order tracking needs sign-in.
- The design is my own interpretation, because the live site could not be inspected. Colours: moonlight silver (`#e8ebef` and lighter), charcoal `#1d2126`, signal red `#e5232d` (tokens in `tailwind.config.js` and `src/index.css`). Change them there.

## 7. Status
**Implemented:** storefront (home layout, shop with working filters, search with suggestions, popularity sort, New arrivals, Amazon-style product pages with delivery check, wishlist, recently viewed, related rail), cart/checkout with discounts, coupons and pincode autofill, enquiry/bulk/contact forms (WhatsApp and/or email), bulk quote builder, GST invoices, newsletter, Instagram grid, SEO (titles, descriptions, product schema, sitemap, robots), optional Analytics/Pixel with consent; admin (dashboard charts, products with SEO fields, categories, offers & coupons, site content, banners, videos, reviews, orders incl. manual orders and customer emails, enquiries, newsletter, quote builder, staff, settings).
**Also implemented in the backend pass:** unpaid-order expiry and cleanup (pg_cron every 10 minutes plus a daily Vercel job), late payments on expired orders, coupon-limit enforcement, in-app Razorpay refunds and refund webhook sync, admin edits limited to status/courier/tracking/note, stock that follows order status, manual orders that hold no stock until paid, stricter enquiry uploads (no SVG, 5 MB, abandoned files deleted), request timeouts on Razorpay and Resend calls, re-runnable migrations, a `check:env` command and an Admin → System status page.
**Executed here:** `npm install`, `npm run typecheck`, `npm run build`, `npm run test:logic` (50 checks); migrations 001 to 010 run twice on an in-process PostgreSQL with Supabase stand-ins, with over 100 scenario checks passing (stock, payments, expiry, coupons, refunds, manual orders, RLS, storage); the new endpoints (cleanup job, refund, health, webhook) run through the real function entry points with simulated Supabase and Razorpay replies.
**Not executed (needs your accounts):** real Supabase, Razorpay (test mode), Resend and Vercel; the pg_cron scheduling call (the emulator has no pg_cron, so only the "not available" path ran); browser testing.

## 8. Go live checklist
1. Create the Supabase project, paste `supabase/setup_all.sql` into the SQL Editor (section 2), set Auth URLs, and confirm with `npm run check:supabase`.
2. Register, confirm your email, promote yourself to admin with the SQL in section 2, sign in at `/staff-login`.
3. Create the Vercel project from the GitHub repository and add every variable (section 4). Deploy.
4. Razorpay **Test mode**: add the webhook (section 3). Open **Admin → System status → Also test Razorpay and email keys**: everything should say OK.
5. Work through `TESTING.md`: authentication, RLS with two customer accounts, payments, admin, then the new flows.
6. Replace the placeholder catalogue (run `npm run seed:samples -- --remove` to delete the 14 example products, then add your real ones with photos), fill in the founder section (Admin → Content → About: name, photo, points), and have the legal pages reviewed (owner items).
7. Switch to Razorpay **live** keys and the live webhook secret, set `SITE_URL` and `VITE_SITE_URL` to the real domain, redeploy, submit `/sitemap.xml` to Google Search Console.

### Decisions made for you (change them if the owner disagrees)
- **Coupon over its limit when two people pay at once:** the order is accepted and flagged `COUPON LIMIT` (the customer has already paid, so refusing is not possible). The limit is still checked when a coupon is applied.
- **Manual orders awaiting payment hold no stock.** Stock is taken when you mark them paid. (The old behaviour kept stock until someone cancelled the order.)
- **Unpaid online orders expire after 60 minutes** (the stock hold itself ends after 30). Change the number in `cleanup_stale_orders(p_expire_minutes)`.
- **Refunds:** both in-app (Admin → Orders) and in the Razorpay dashboard are supported and stay in sync.
- **Admins cannot edit order totals from the browser.** Use a refund or a new manual order instead.

### Still open (owner decisions, no code needed)
Deleting a customer's account on request (add a line to the privacy policy about how to ask), what happens to files when a product is deleted (they stay in storage), Supabase backup plan, whether to keep the Admin cash-on-delivery option, alerts (nobody is notified of errors: someone should check Vercel's function logs daily, or add an alert), and per-product share previews (needs server rendering).
