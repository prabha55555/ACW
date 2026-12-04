export interface Category { id: string; slug: string; name: string; sort_order: number; body_part: 'upper' | 'lower' | null; image_url: string | null; is_active: boolean }
export interface Variant { id: string; product_id: string; size: string; color: string; sku: string | null; price_override: number | null; stock: number }
export interface Product {
  id: string; slug: string; name: string; description: string | null; category_id: string | null;
  fabric: string | null; gsm: number | null; sleeve: string | null; price: number; mrp: number | null;
  weight_grams: number; min_order_qty: number; made_to_order: boolean; image_urls: string[];
  is_active: boolean; is_featured: boolean; categories?: { name: string; slug: string; body_part: 'upper' | 'lower' | null } | null;
  long_description: string | null; highlights: string[]; details: Record<string, string>; how_to_use: string | null; care_instructions: string | null;
  meta_title?: string | null; meta_description?: string | null; sold_count?: number; discount_percent: number; bulk_tiers: { min_qty: number; percent: number }[]; offers: string[]; new_arrival: boolean; created_at: string;
  spin_images?: string[]; model_url?: string | null;
  product_variants?: Variant[];
}
export type OrderStatus = 'pending_payment' | 'paid' | 'processing' | 'shipped' | 'delivered' | 'cancelled' | 'refunded' | 'expired';
export interface OrderItem { id: string; product_name: string; size: string; color: string; unit_price: number; quantity: number; image_url: string | null }
export interface Address { name: string; phone: string; line1: string; line2?: string; city: string; state: string; pincode: string }
export interface Order {
  id: string; order_number: string; status: OrderStatus; subtotal: number; shipping: number; total: number; discount_total?: number; coupon_code?: string | null;
  invoice_number?: string | null; source?: 'online' | 'manual'; payment_method?: string | null;
  shipping_address: Address; contact_email: string | null; contact_phone: string | null;
  courier: string | null; tracking_number: string | null; admin_note: string | null; created_at: string;
  order_items?: OrderItem[]; payments?: { status: string; razorpay_payment_id: string | null; amount_paise?: number; refunded_paise?: number }[];
}
export interface Enquiry {
  id: string; type: 'custom' | 'bulk' | 'contact'; status: 'new' | 'contacted' | 'quoted' | 'won' | 'lost';
  name: string; phone: string; email: string | null; company: string | null; quantity: number | null;
  details: Record<string, unknown>; message: string | null; file_paths: string[]; admin_note: string | null; created_at: string;
}
export interface Review { id: string; customer_name: string; text: string | null; title?: string | null; rating: number | null; photo_url: string | null; video_url: string | null; is_approved: boolean; sort_order: number; product_id?: string | null; created_at?: string }
export interface Banner { id: string; desktop_url: string | null; mobile_url: string | null; alt: string | null; sort_order: number; is_active: boolean }
export interface SiteVideo { id: string; video_url: string; poster_url: string | null; title: string | null; sort_order: number; is_active: boolean }
export interface CouponRow { id: string; code: string; kind: 'percent' | 'flat'; value: number; min_order: number; max_uses: number | null; used_count: number; expires_at: string | null; is_active: boolean }
export interface Profile { id: string; email: string | null; full_name: string | null; phone: string | null; role: 'customer' | 'admin' }

export interface Subscriber { id: string; email: string; source: string | null; is_subscribed: boolean; created_at: string; unsubscribed_at: string | null }
