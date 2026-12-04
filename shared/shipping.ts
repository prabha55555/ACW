// Shared by the storefront (preview) and the server function (authoritative).
// Rules from the client questionnaire:
//   Tamil Nadu  : ₹50 per kg
//   Rest of India: ₹100 per parcel slab of up to 3 T-shirts (under 1 kg)
// ASSUMPTION: the "per T-shirt / up to 3 T-shirts" wording was interpreted as one ₹100 slab
// per 3 T-shirts. Rates are editable in Admin → Settings (site_settings.shipping).
export interface ShippingConfig { tn_per_kg: number; india_per_slab: number; india_slab_qty: number }
export const DEFAULT_SHIPPING: ShippingConfig = { tn_per_kg: 50, india_per_slab: 100, india_slab_qty: 3 };

export const INDIAN_STATES = [
  'Andhra Pradesh','Arunachal Pradesh','Assam','Bihar','Chhattisgarh','Goa','Gujarat','Haryana',
  'Himachal Pradesh','Jharkhand','Karnataka','Kerala','Madhya Pradesh','Maharashtra','Manipur',
  'Meghalaya','Mizoram','Nagaland','Odisha','Punjab','Rajasthan','Sikkim','Tamil Nadu','Telangana',
  'Tripura','Uttar Pradesh','Uttarakhand','West Bengal','Andaman and Nicobar Islands','Chandigarh',
  'Dadra and Nagar Haveli and Daman and Diu','Delhi','Jammu and Kashmir','Ladakh','Lakshadweep','Puducherry',
] as const;

export interface ShipLine { quantity: number; weightGrams: number }

export function computeShipping(state: string, lines: ShipLine[], cfg: ShippingConfig = DEFAULT_SHIPPING): number {
  const qty = lines.reduce((s, l) => s + l.quantity, 0);
  if (qty <= 0) return 0;
  if (state.trim().toLowerCase() === 'tamil nadu') {
    const grams = lines.reduce((s, l) => s + l.quantity * l.weightGrams, 0);
    return Math.max(1, Math.ceil(grams / 1000)) * cfg.tn_per_kg;
  }
  return Math.ceil(qty / Math.max(1, cfg.india_slab_qty)) * cfg.india_per_slab;
}
