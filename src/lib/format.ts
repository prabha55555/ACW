export const inr = (n: number) =>
  new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(n);
export const dateFmt = (iso: string) =>
  new Date(iso).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
export const slugify = (s: string) =>
  s.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
export const STATUS_LABEL: Record<string, string> = {
  pending_payment: 'Payment pending', paid: 'Paid', processing: 'Processing', shipped: 'Shipped',
  delivered: 'Delivered', cancelled: 'Cancelled', refunded: 'Refunded', expired: 'Expired',
};
/** Statuses that mean the customer has paid and the order is real (used for revenue, the success page and analytics). */
export const PAID_STATUSES = ['paid', 'processing', 'shipped', 'delivered'] as const;
