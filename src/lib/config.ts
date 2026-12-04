export const SITE = {
  name: 'Aureson Apparels',
  tagline: 'Be sportive',
  since: 2022,
  location: 'Tiruppur, Tamil Nadu, India',
  email: 'sales@auresonapparels.com',
  phoneDisplay: '+91 88709 72097',
  whatsapp: (import.meta.env.VITE_WHATSAPP_NUMBER as string | undefined) || '918870972097',
  instagram: 'aureson_apparels',
  indiamart: (import.meta.env.VITE_INDIAMART_URL as string | undefined) || '',
  razorpayKey: (import.meta.env.VITE_RAZORPAY_KEY_ID as string | undefined) || '',
  moq: 30,
};

/**
 * Feature switches.
 * proceduralGarment3D: draws a 3D garment in code (a flat outline extruded into a slab) for products that have NO uploaded
 * 3D model. It reads as a cardboard cut-out, so it is off: the hero, the product cards and the product page show the photo
 * (or the studio artwork until photos exist). A product's own uploaded .glb model always gets the real 3D viewer.
 * Set to true to bring the cut-out back.
 */
export const FEATURES = { proceduralGarment3D: false };

export const waLink = (text: string) =>
  `https://wa.me/${SITE.whatsapp}?text=${encodeURIComponent(text)}`;
