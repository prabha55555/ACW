// Every piece of editable website content. Admin → Content renders this list as a form.
// Defaults ship with the code; a saved value in `site_content` overrides the default.
export type FieldType = 'text' | 'textarea' | 'image' | 'faq' | 'steps' | 'insta';
export interface Field { key: string; label: string; group: string; type: FieldType; default: string; hint?: string }

export const FAQ_DEFAULT = JSON.stringify([
  { q: 'What is the minimum order quantity?', a: 'Bulk and custom orders start from 30 pcs. Ready-stock items can be bought in smaller quantities directly from the shop.' },
  { q: 'How does a custom order work?', a: 'Send an enquiry with your design. We share a quotation and preview on WhatsApp. After you approve the sample and pay a 50% advance, production begins. Small orders dispatch in about a week.' },
  { q: 'Can I upload my own logo, names or numbers?', a: 'Yes. Upload them in the custom T-shirt form and choose fabric, colour, size, quantity and placement.' },
  { q: 'Which printing and embroidery methods do you offer?', a: 'All kinds of printing and embroidery.' },
  { q: 'What fabrics and GSM are available?', a: 'Cotton, polyester, dry-fit and blended fabrics from 140 to 400 GSM, in 30+ colours.' },
  { q: 'Do you offer bulk discounts?', a: 'Yes. Discounts and offers depend on the quantity. Offers are shown on each product page, or request a quote.' },
  { q: 'Which payment methods are accepted?', a: 'UPI, cards, net banking, wallets, EMI and Pay Later via Razorpay (EMI and Pay Later where eligible). We do not offer cash on delivery.' },
  { q: 'What are the shipping charges?', a: 'Tamil Nadu: ₹50 per kg. Rest of India: ₹100 per parcel of up to 3 T-shirts (under 1 kg). We deliver all over India; worldwide shipping on request.' },
  { q: 'Can I cancel an order?', a: 'Website (ready-stock) orders can be cancelled. Custom orders cannot be cancelled once the advance is paid and production has started.' },
  { q: 'What is your return policy?', a: 'Damaged products and size exchanges are accepted within 3 days of delivery. Customised products are not eligible for return or exchange.' },
  { q: 'How do I track my order?', a: 'Sign in and open Orders & tracking. You will also get updates by email and WhatsApp.' },
  { q: 'How can I reach support?', a: 'Through WhatsApp or phone on +91 88709 72097, or email sales@auresonapparels.com.' },
]);
export const STEPS_DEFAULT = JSON.stringify([
  { t: 'Pick your fit', d: 'Browse upper-body or lower-body wear and choose size and colour.' },
  { t: 'Order online', d: 'Pay securely by UPI, card, net banking, wallet, EMI or Pay Later. No cash on delivery.' },
  { t: 'Custom or bulk?', d: 'Send an enquiry. We quote on WhatsApp or email, then start after 50% advance.' },
  { t: 'Track & receive', d: 'Track your order in your account. Delivery across India.' },
]);

const SHIPPING_POLICY = `## Coverage
We deliver all over India. Worldwide shipping is available on request. Contact us for a quote.

## Charges
Tamil Nadu: ₹50 per kg. Rest of India: ₹100 per parcel of up to 3 T-shirts (under 1 kg). The exact amount is shown at checkout before you pay.

## Dispatch
Ready-stock orders are dispatched after payment confirmation. Custom orders with small quantities are dispatched in about one week after design approval; larger runs depend on quantity and style.

## Tracking
Once shipped, courier and tracking details appear under Orders & tracking and are shared by email and WhatsApp.`;
const RETURNS_POLICY = `## Returns & exchanges
Damaged products and size exchanges are accepted within 3 days of delivery. Contact us on WhatsApp with photos and your order number.

## Customised products
Customised products (printed or embroidered) are not eligible for return or exchange.

## Cancellation
Website orders for ready-stock items can be cancelled before dispatch. Custom orders cannot be cancelled once the 50% advance is paid and production has started.

## Refunds
Approved refunds are returned to the original payment method.`;
const PRIVACY_POLICY = `## What we collect
Name, email, phone, delivery address, order history and any design files you upload, so we can fulfil your orders and enquiries.

## Payments
Payments are processed by Razorpay. We never see or store your card, UPI or bank details.

## How we use it
To process orders, send order updates (email and WhatsApp), respond to enquiries and provide support. We do not sell your data.

## Your rights
To access, correct or delete your data, email sales@auresonapparels.com.`;
const COOKIES = `## What cookies are
Small pieces of data a website stores in your browser. Some are cookies and some use the browser's local storage. We describe both as cookies here.

## Essential (always on)
Keep you signed in, remember your cart and wishlist on this device, and remember your choice on this banner. These do not need your consent, and the shop does not work properly without them, so they cannot be switched off.

## Analytics (only with your consent)
If analytics is turned on for the shop, Google Analytics and the Meta Pixel load only after you accept. They show us which products people look at. If you decline, the shop works the same way.

## Your choice
Use Accept or Decline on the banner. To change your mind later, clear this site's data in your browser settings and the banner will appear again.

## Questions
Message us through the Contact page or on WhatsApp.`;

const TERMS = `## Orders
An order is confirmed after successful online payment. Prices are in INR. We accept UPI, cards, net banking, wallets, EMI and Pay Later (where eligible); there is no cash on delivery.

## Custom orders
Minimum 30 pcs, 50% advance, design/sample approval required before production. Final design and quotation are confirmed on WhatsApp.

## Product information
Colours may vary slightly between screens and fabric. Size charts are indicative.

## Governing law
These terms are governed by the laws of India. Disputes are subject to the courts of Tiruppur, Tamil Nadu.`;

export const FIELDS: Field[] = [
  // Brand & contact
  { key: 'logo_url', group: 'Brand & contact', type: 'image', label: 'Logo (header, footer, favicon fallback)', default: '/logo-mark.png', hint: 'Transparent PNG, square-ish.' },
  { key: 'brand_tagline', group: 'Brand & contact', type: 'text', label: 'Brand tagline', default: 'Be sportive' },
  { key: 'contact_email', group: 'Brand & contact', type: 'text', label: 'Business email', default: 'sales@auresonapparels.com' },
  { key: 'contact_phone', group: 'Brand & contact', type: 'text', label: 'Phone (display)', default: '+91 88709 72097' },
  { key: 'contact_whatsapp', group: 'Brand & contact', type: 'text', label: 'WhatsApp number (digits with country code)', default: '918870972097' },
  { key: 'contact_instagram', group: 'Brand & contact', type: 'text', label: 'Instagram handle (no @)', default: 'aureson_apparels' },
  { key: 'contact_indiamart', group: 'Brand & contact', type: 'text', label: 'IndiaMART link (optional)', default: '' },
  { key: 'contact_address', group: 'Brand & contact', type: 'text', label: 'Address', default: 'Tiruppur, Tamil Nadu, India' },
  { key: 'footer_blurb', group: 'Brand & contact', type: 'textarea', label: 'Footer description', default: "Quality knitted garments from Tiruppur, India's knitwear capital. Custom, bulk and ready-stock apparel since 2022." },
  // Home
  { key: 'hero_title', group: 'Home', type: 'text', label: 'Hero headline (keep under 36 characters)', default: 'Made in Tiruppur. Printed your way.' },
  { key: 'hero_sub', group: 'Home', type: 'textarea', label: 'Hero sentence', default: 'Custom and bulk T-shirts, gym wear and hoodies, cut and stitched in the knitwear capital of India.' },
  { key: 'hero_image', group: 'Home', type: 'image', label: 'Hero picture (a single product on a plain background works best)', default: '', hint: 'Leave empty to show your first featured product, or a drawn T-shirt.' },
  { key: 'home_steps', group: 'Home', type: 'steps', label: 'Instructions strip (top of home page)', default: STEPS_DEFAULT },
  { key: 'comfort_title', group: 'Home', type: 'text', label: 'Video section headline', default: 'Wear the Comfort' },
  { key: 'comfort_sub', group: 'Home', type: 'text', label: 'Video section sub-line', default: 'Soft fabrics. Easy fits. Made for every move.' },
  { key: 'reviews_title', group: 'Home', type: 'text', label: 'Reviews headline', default: 'Loved by our customers' },
  { key: 'upper_title', group: 'Home', type: 'text', label: 'Upper body box: title', default: 'Upper Body' },
  { key: 'upper_sub', group: 'Home', type: 'text', label: 'Upper body box: sub-line', default: 'Tees, tank tops, stringers, vests, hoodies' },
  { key: 'upper_image', group: 'Home', type: 'image', label: 'Upper body box: image', default: '' },
  { key: 'lower_title', group: 'Home', type: 'text', label: 'Lower body box: title', default: 'Lower Body' },
  { key: 'lower_sub', group: 'Home', type: 'text', label: 'Lower body box: sub-line', default: 'Shorts, gym shorts, hybrid shorts, track pants' },
  { key: 'lower_image', group: 'Home', type: 'image', label: 'Lower body box: image', default: '' },
  { key: 'home_faq_title', group: 'Home', type: 'text', label: 'Home FAQ headline', default: 'Questions, answered' },
  // Shop
  { key: 'shop_title', group: 'Shop', type: 'text', label: 'Shop page title', default: 'Shop the Wears' },
  { key: 'shop_sub', group: 'Shop', type: 'text', label: 'Shop page sub-line', default: 'Ready-stock apparel with clear availability. For custom branding or bulk volumes, request a quotation.' },
  // Product page defaults
  { key: 'default_how_to_use', group: 'Product page defaults', type: 'textarea', label: 'Default "How to use" (when a product has none)', default: 'Pick your usual size. Layer it over or under other pieces, and use it for training, travel or everyday wear.' },
  { key: 'default_care', group: 'Product page defaults', type: 'textarea', label: 'Default "How to wash & care"', default: 'Machine wash cold with similar colours.\nTurn inside out for printed or embroidered pieces.\nDo not bleach. Tumble dry low or line dry in shade.\nIron on low heat, never directly on prints.' },
  { key: 'size_chart', group: 'Product page defaults', type: 'image', label: 'Size chart picture (shown in the Size chart pop-up on every product)', default: '', hint: 'Shown above the size table. Landscape, at least 1200 px wide (JPG, PNG or WebP). Leave empty to show only the table.' },
  // About
  { key: 'about_title', group: 'About', type: 'text', label: 'About headline', default: 'Be sportive.' },
  { key: 'about_intro', group: 'About', type: 'textarea', label: 'About intro', default: "Aureson Apparels is based in Tiruppur, Tamil Nadu, one of India's leading textile and garment manufacturing hubs." },
  { key: 'about_p1', group: 'About', type: 'textarea', label: 'About paragraph 1', default: 'We focus on creating quality knitted garments that meet the evolving needs of modern customers and businesses, from a single custom tee to large team and corporate orders.' },
  { key: 'about_p2', group: 'About', type: 'textarea', label: 'About paragraph 2', default: 'Our strengths are quality, a wide product range, customisation, bulk-order capability, competitive pricing and customer-focused service. We serve individuals, companies, schools, sports teams and resellers across India and worldwide.' },
  { key: 'about_p3', group: 'About', type: 'textarea', label: 'About paragraph 3', default: 'Our range covers tees, comfort tees, tank tops, stringers, vests, hoodies, jackets, shorts, hybrid and gym shorts, and track pants in cotton, polyester, dry-fit and blended fabrics.' },
  { key: 'about_image', group: 'About', type: 'image', label: 'About image (defaults to the logo)', default: '/logo.png' },
  // Founder section (on the About page, centred under the intro; shows a placeholder circle until a photo is saved)
  { key: 'founder_title', group: 'About', type: 'text', label: 'Founder section headline', default: 'The Founder' },
  { key: 'founder_name', group: 'About', type: 'text', label: 'Founder name', default: '' },
  { key: 'founder_role', group: 'About', type: 'text', label: 'Founder role', default: 'CEO, Aureson Apparels' },
  { key: 'founder_image', group: 'About', type: 'image', label: 'Founder photo (shown in a circle)', default: '', hint: 'Any photo works. The circle crops to a square and keeps the upper part, where faces usually are (1:1, at least 800 × 800 px). Leave empty to show initials, or a placeholder if no name is set.' },
  { key: 'founder_points', group: 'About', type: 'textarea', label: 'Founder points (one per line)', default: '', hint: 'Each line becomes one bullet point, for example background, experience or what they focus on.' },
  // FAQ
  { key: 'faq_items', group: 'FAQ', type: 'faq', label: 'FAQ questions and answers', default: FAQ_DEFAULT },
  // Policies ("## Heading" starts each section)
  { key: 'policy_shipping', group: 'Policies', type: 'textarea', label: 'Shipping policy', default: SHIPPING_POLICY, hint: 'Start each section with a line like "## Heading".' },
  { key: 'policy_returns', group: 'Policies', type: 'textarea', label: 'Returns, exchange & cancellation', default: RETURNS_POLICY },
  { key: 'policy_privacy', group: 'Policies', type: 'textarea', label: 'Privacy policy', default: PRIVACY_POLICY },
  { key: 'policy_terms', group: 'Policies', type: 'textarea', label: 'Terms & conditions', default: TERMS },
  { key: 'policy_cookies', group: 'Policies', type: 'textarea', label: 'Cookies policy', default: COOKIES },
  // SEO & tracking
  { key: 'site_meta_title', group: 'SEO & tracking', type: 'text', label: 'Default page title (Google)', default: 'Aureson Apparels | Gym wear, tees, shorts & custom T-shirts from Tiruppur' },
  { key: 'site_meta_description', group: 'SEO & tracking', type: 'textarea', label: 'Default description (Google)', default: 'Comfort tees, tank tops, stringers, hybrid and gym shorts, track pants and hoodies. Ready stock, custom printing and bulk orders from Tiruppur, delivered across India.' },
  { key: 'og_image', group: 'SEO & tracking', type: 'image', label: 'Share image (WhatsApp / social previews)', default: '/og.png', hint: '1200 × 630 px works best.' },
  { key: 'ga_measurement_id', group: 'SEO & tracking', type: 'text', label: 'Google Analytics 4 ID (G-XXXXXXXXXX)', default: '', hint: 'Leave empty to disable. Visitors are asked for consent first.' },
  { key: 'meta_pixel_id', group: 'SEO & tracking', type: 'text', label: 'Meta (Facebook) Pixel ID', default: '', hint: 'Digits only. Leave empty to disable.' },
  // Instagram
  { key: 'instagram_title', group: 'Instagram', type: 'text', label: 'Instagram section headline', default: 'Follow us on Instagram' },
  { key: 'instagram_posts', group: 'Instagram', type: 'insta', label: 'Instagram posts (image + link)', default: '[]', hint: 'Add up to 8 posts by hand. For an automatic feed, set INSTAGRAM_ACCESS_TOKEN in Vercel.' },
  // Newsletter
  { key: 'newsletter_title', group: 'Newsletter', type: 'text', label: 'Signup headline (footer)', default: 'Offers & new arrivals' },
  { key: 'newsletter_sub', group: 'Newsletter', type: 'text', label: 'Signup sub-line', default: 'Join the list. No spam, unsubscribe any time.' },
  { key: 'newsletter_coupon', group: 'Newsletter', type: 'text', label: 'Welcome coupon code (optional)', default: '', hint: 'Create the coupon in Offers & coupons first. It is emailed after the subscriber confirms.' },
  // Delivery
  { key: 'eta_tn', group: 'Delivery', type: 'text', label: 'Delivery time: Tamil Nadu (days)', default: '2-4', hint: 'Format: 2-4' },
  { key: 'eta_india', group: 'Delivery', type: 'text', label: 'Delivery time: rest of India (days)', default: '4-8', hint: 'Format: 4-8' },
  // Invoice
  { key: 'seller_name', group: 'Invoice', type: 'text', label: 'Business name on invoice', default: 'Aureson Apparels' },
  { key: 'seller_address', group: 'Invoice', type: 'textarea', label: 'Business address on invoice', default: 'Tiruppur, Tamil Nadu, India' },
  { key: 'seller_state', group: 'Invoice', type: 'text', label: 'Business state (decides CGST+SGST or IGST)', default: 'Tamil Nadu' },
  { key: 'seller_gstin', group: 'Invoice', type: 'text', label: 'GSTIN', default: '', hint: 'Leave empty if not GST-registered: the invoice then shows no GST split.' },
  { key: 'gst_rate', group: 'Invoice', type: 'text', label: 'GST rate % (included in prices)', default: '5', hint: 'Confirm the right rate and HSN code with your accountant.' },
  { key: 'hsn_code', group: 'Invoice', type: 'text', label: 'HSN code', default: '6109' },
  { key: 'invoice_note', group: 'Invoice', type: 'textarea', label: 'Invoice footer note', default: 'Thank you for shopping with Aureson Apparels. This is a computer-generated invoice.' },
];
export const FIELD_MAP: Record<string, Field> = Object.fromEntries(FIELDS.map((f) => [f.key, f]));
export const GROUPS = [...new Set(FIELDS.map((f) => f.group))];

export function parseJsonList<T>(raw: string, fallback: string): T[] {
  for (const s of [raw, fallback]) { try { const v = JSON.parse(s); if (Array.isArray(v)) return v as T[]; } catch { /* try fallback */ } }
  return [];
}
export function parseSections(text: string): { h: string; t: string }[] {
  return text.split(/^## /m).map((b) => b.trim()).filter(Boolean).map((b) => { const i = b.indexOf('\n'); return i === -1 ? { h: b, t: '' } : { h: b.slice(0, i).trim(), t: b.slice(i + 1).trim() }; });
}
