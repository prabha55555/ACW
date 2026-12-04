# Manual testing checklist

What is already covered by automatic checks (run them any time): `npm run typecheck`, `npm run build`, `npm run test:logic` (50 checks). The SQL (stock, payments, expiry, coupons, refunds, manual orders, RLS, storage rules) was also tested on an emulated database. **Everything below needs real Supabase / Razorpay / Resend / Vercel accounts and a browser, and none of it has been run yet.**

## Setup
- [ ] `npm run check:env` reports nothing to fix
- [ ] Admin → System status → "Also test Razorpay and email keys": every row says OK (database, all five storage buckets, pg_cron job, Razorpay keys, Resend sender domain)
- [ ] After migration 010 the Supabase SQL Editor showed `pg_cron job scheduled` (otherwise enable pg_cron and re-run the last block of 010)

## Build
- [ ] `npm install`, `npm run typecheck`, `npm run build` all succeed

## Authentication & authorization
- [ ] Register → confirmation email → sign in → sign out
- [ ] Forgot password → email link → `/reset-password` sets a new password
- [ ] Signed-out user visiting `/checkout`, `/orders` or `/account` is sent to `/login`
- [ ] A normal customer visiting `/admin` sees "Access denied"
- [ ] In the browser console as a customer, run `supabase.from('profiles').update({role:'admin'}).eq('id', <own id>)` → error/no change
- [ ] Promote your account with the SQL; `/staff-login` → `/admin` works

## RLS (use two customer accounts, A and B)
- [ ] A cannot read B's orders, order_items or payments
- [ ] A cannot insert into `orders`, `payments` or `order_items` directly
- [ ] Anonymous users can read active products and approved reviews only
- [ ] Anonymous users can insert an enquiry but cannot read enquiries
- [ ] `webhook_events` is unreadable with the anon and customer keys
- [ ] A customer cannot call `mark_payment_paid` via RPC

## Storefront
- [ ] Shop filters, search and sort. Product page colour/size selection, out-of-stock sizes disabled, size chart modal
- [ ] Cart quantity changes persist after a refresh
- [ ] Custom and bulk forms: submit with a PNG and a PDF; admin can open the files; a file over 5 MB or an SVG is rejected
- [ ] Reviews carousel (3 cards on desktop, swipe on mobile, video plays on click)
- [ ] Mobile (360px), tablet (768px), desktop (1280px+): no horizontal scroll, menus work

## Payments (Razorpay TEST mode)
- [ ] Successful UPI/card payment → order becomes `paid`, stock reduces, success page shows
- [ ] Failed payment → order stays `pending_payment`, no stock change, clear error shown
- [ ] Close the payment window → cart is kept, the message shows
- [ ] Tamper with the cart price in localStorage → the charged amount is still the server price
- [ ] Order more than the stock → "Only N left" error
- [ ] Webhook: resend the same event from the Razorpay dashboard → the second call returns `duplicate`, and stock is not deducted twice
- [ ] Razorpay dashboard → Webhooks shows recent deliveries as 200 for payment.captured, order.paid and refund.processed
- [ ] Webhook with a wrong secret → 400
- [ ] Shipping: Tamil Nadu 1 tee = ₹50; Maharashtra 3 tees = ₹100; 4 tees = ₹200

## Admin
- [ ] Add, edit and delete a product with images and variants; it appears in the shop
- [ ] Change an order's status, courier and tracking; the customer sees it under Orders
- [ ] Update enquiry status and notes; add, publish and delete a review; change shipping rates and the announcement

## Order lifecycle, refunds and cleanup (migration 010)
- [ ] **Hold:** with 1 piece left, start checkout in two browsers: the second is refused. Close the first payment window and wait 30 minutes: the second can now buy it.
- [ ] **Expiry:** leave an order unpaid. After about 60 minutes (or after running `select public.cleanup_stale_orders();` in the SQL Editor) it shows **Expired** in Admin → Orders and its hold is gone.
- [ ] **Late payment:** with an expired order, finish paying it with Razorpay test mode (or replay `payment.captured` from the dashboard). It becomes **Paid**, stock goes down once. If you had sold the last piece meanwhile, the order shows **Needs attention** with an `OVERSOLD` note.
- [ ] **Coupon limit:** make a coupon with max uses 1. Start two checkouts with it, pay both. Used count stays 1; the second order shows **Needs attention** (`COUPON LIMIT`).
- [ ] **Refund in-app:** Admin → Orders → a paid online order → Refund (blank = full). The order becomes **Refunded**, stock returns, the Razorpay dashboard shows the refund. A refund of part of the amount leaves it Paid and adds a "Partial refund" note.
- [ ] **Refund in the dashboard:** refund a payment in Razorpay; with the `refund.processed` webhook enabled the order becomes Refunded within a minute. Resending the same webhook changes nothing.
- [ ] **Admin edit limits:** in the browser console as admin, `supabase.from('orders').update({ total: 1 }).eq('id', <id>)` is refused. Changing status, courier, tracking and note still works.
- [ ] **Manual order awaiting payment:** stock unchanged, no invoice. Mark it Paid: stock drops, invoice number appears. With less stock than ordered, marking Paid is refused with a clear message.
- [ ] **Cancel then reinstate:** cancelling a paid order puts stock back once; setting it back to Paid takes it again.
- [ ] **Enquiry upload rules:** an `.svg` is refused in the form and (if you bypass the form) by the bucket; a 6 MB PDF is refused; a 4 MB PDF works.
- [ ] **Cleanup job:** `curl -H "Authorization: Bearer $CRON_SECRET" https://YOUR-SITE/api/cron-cleanup` returns `{ "ok": true, ... }`; without the header it returns 401.

## Motion & accessibility
- [ ] Page transitions, hero parallax, staggered reveals and shine sweeps feel smooth on a mid-range phone
- [ ] With OS "Reduce motion" on: no parallax, floating or sweeping effects
- [ ] Keyboard: Tab reaches all menus, dialogs and forms, and focus rings are visible
- [ ] No layout jumps while images load (fixed aspect ratios)

## Advanced motion (new)
- [ ] First visit shows the silver intro once; reload in the same tab does not repeat it
- [ ] Every route change shows the silver/red curtain wipe, then content rises; links stay clickable during it
- [ ] Desktop: smooth inertial scroll works; opening the mobile drawer or a modal stops background scroll; admin pages scroll natively
- [ ] Phone: native scrolling, no custom cursor, no tilt, no lag while scrolling the home page
- [ ] Home: "How it works" pins and steps 1 to 4 change with scroll, then releases; on mobile it shows a plain list
- [ ] Header hides when scrolling down and returns when scrolling up; the nav underline glides between links
- [ ] Product cards tilt and show a glare only with a mouse; stats count up once
- [ ] OS "Reduce motion" on: no intro, no curtain, no tilt/parallax/marquee, and the page is still fully usable

## New flows (added with the product-page / admin update)
- **Enquiry form:** submit with each of WhatsApp / Email / Both. Check the row appears in Admin → Enquiries, sales@ receives the mail (Email/Both), and WhatsApp opens prefilled (WhatsApp/Both). Submit 6 times with one phone number: the 6th should be refused.
- **Shop filters:** body part, category, price, size + colour together, availability, offers; URL should change and survive refresh; clear all.
- **Product page:** gallery, size chart, offers and bulk tiers update the price, tabs highlight while scrolling, reviews (post one while signed in, approve it in admin), related rail scrolls sideways.
- **Discounts:** set a product % and a bulk tier; cart and checkout totals must match the amount Razorpay asks for. Create a coupon, apply it, pay in test mode, confirm used_count goes up.
- **Home:** banner click goes to /shop; phone shows the 9:16 image; videos swipe and auto-advance; reviews marquee moves; Upper/Lower boxes open the filtered shop.
- **Admin:** edit text and an image in Site content and reload the storefront; add/hide a banner and video; promote and demote a staff user.
- **Favicon:** the logo shows in the browser tab (hard-refresh once).

## Growth update checklist
- **Stock reservation:** with 1 piece left, start checkout in two browsers: the second should be refused until the first pays or 30 minutes pass. Pay in test mode: stock drops by one. Cancel the order in Admin: stock returns.
- **Manual order:** create one as Paid (stock down, invoice number appears, invoice page opens), one as Awaiting payment (no invoice, stock unchanged), one with more than the stock (refused).
- **Invoice:** open from Orders and Admin; check the GST split (same state = CGST+SGST, other state = IGST), amount in words, Print preview hides the site header and footer.
- **Search:** header magnifier or press `/`; suggestions, arrow keys, Enter goes to Shop with `?q=`. Sort "Most popular" after a few paid orders.
- **Wishlist:** heart on cards and product page; works signed-out; sign in and check it merges; /wishlist page.
- **Pincode:** product page box with 600001 (Tamil Nadu), 110001 (Delhi) and 999999 (invalid). Checkout: typing a pincode fills state and city.
- **Newsletter:** subscribe in the footer, receive the confirmation mail, click it, check Admin → Newsletter, send a test then a real send, click Unsubscribe.
- **Instagram:** add 3 posts in Site content, check the home page grid.
- **SEO and tracking:** page titles change per page; product page has JSON-LD (Google Rich Results Test); `/sitemap.xml` and `/robots.txt` load; with a GA ID set, the cookie bar appears and GA Realtime shows a visit after Accept.
- **Bulk page:** submit an enquiry, confirm it arrives by email and shows no estimate. **Instagram:** click an image tile and a video tile, both must open Instagram. **Invoice:** download from Orders for a shop order and save as PDF.
- **Dashboard:** charts match the orders you created.

- **3D / 360° viewer:** after `npm install` (adds `three`), upload 12+ turntable photos and a small .glb to a product in Admin. Check the 360° and 3D tabs on desktop and a phone (drag, swipe, page still scrolls vertically), then try a broken model URL and confirm it falls back to photos.

## Theme switch (Fresh Pastel and Bento)

- [ ] Build with `VITE_THEME` unset: every page looks as it did before the theme change (Fresh Pastel).
- [ ] Build with `VITE_THEME=bento`: home, shop, product, cart, checkout, login, account, orders, custom T-shirts, bulk enquiry, contact, FAQ, policies and admin all show the Bento look with the same content.
- [ ] `?theme=bento` and `?theme=pastel` switch the look on any page.
- [ ] Widths 360, 390, 768, 1024, 1440 and 1920: no horizontal scroll on any page, in either theme.
- [ ] Bento: body text and buttons meet WCAG AA contrast; field borders are visible on focus.
- [ ] Bento: Geist loads from Google Fonts (check the network tab); the admin sidebar is black.
- [ ] Reduced motion (OS setting on): tiles appear without moving, in both themes.
- [ ] Nothing in the cart, checkout, auth, Razorpay or form flows changed between the two themes.

## Features and security pass

- [ ] Intro: "AURESON APPARELS" opens tight and widens once per browser session; skipped with reduced motion.
- [ ] Loader: three red dots bounce while data loads.
- [ ] Headings (page titles and the FAQ heading) reveal one line at a time; breaks match the real width at 360 and 1440.
- [ ] Product and cart quantity: the number slides up or down on + and -.
- [ ] Header: a floating pill; it compacts after scrolling; the menu opens and closes by keyboard.
- [ ] Sign-in: after 5 wrong passwords in one tab the form waits 60 seconds; wrong details show "Email or password is incorrect."
- [ ] Staff login: a customer account is signed out with "This account does not have staff access."
- [ ] /admin: signed-out visitors go to staff login; customers see "Access denied".
- [ ] RLS: as customer A, an order, its items and payment of customer B cannot be read (use two accounts).
- [ ] Cookies policy (/cookies) is linked from the footer and the cookie banner; the banner appears only when analytics IDs are set.
- [ ] HTTPS: the site and every asset load over https; the response carries Strict-Transport-Security.
- [ ] Errors: a forced crash shows "Something went wrong" with a refresh button, not a stack trace.

