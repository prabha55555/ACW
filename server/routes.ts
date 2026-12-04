// Every API endpoint, by name. Served by the single Vercel function in api/router.ts.
//
// Why one function: Vercel's free (Hobby) plan allows at most 12 functions per deployment and each file in api/ is one function, so
// the 16 endpoints share one. The public URLs do not change: vercel.json rewrites /api/<name> to /api/router?route=<name>.
// To add an endpoint, write server/<name>.ts (exporting `handler`) and add it here.
import type { Handler } from './types.js';
import { handler as adminCreateOrder } from './admin-create-order.js';
import { handler as createRazorpayOrder } from './create-razorpay-order.js';
import { handler as cronCleanup } from './cron-cleanup.js';
import { handler as health } from './health.js';
import { handler as instagramFeed } from './instagram-feed.js';
import { handler as newsletterLink } from './newsletter-link.js';
import { handler as notifyOrderStatus } from './notify-order-status.js';
import { handler as razorpayWebhook } from './razorpay-webhook.js';
import { handler as refundOrder } from './refund-order.js';
import { handler as robots } from './robots.js';
import { handler as sendNewsletter } from './send-newsletter.js';
import { handler as sitemap } from './sitemap.js';
import { handler as submitEnquiry } from './submit-enquiry.js';
import { handler as subscribe } from './subscribe.js';
import { handler as validateCoupon } from './validate-coupon.js';
import { handler as verifyPayment } from './verify-payment.js';

export const ROUTES: Record<string, Handler> = {
  'admin-create-order': adminCreateOrder,
  'create-razorpay-order': createRazorpayOrder,
  'cron-cleanup': cronCleanup,
  'health': health,
  'instagram-feed': instagramFeed,
  'newsletter-link': newsletterLink,
  'notify-order-status': notifyOrderStatus,
  'razorpay-webhook': razorpayWebhook,
  'refund-order': refundOrder,
  'robots': robots,
  'send-newsletter': sendNewsletter,
  'sitemap': sitemap,
  'submit-enquiry': submitEnquiry,
  'subscribe': subscribe,
  'validate-coupon': validateCoupon,
  'verify-payment': verifyPayment,
};
