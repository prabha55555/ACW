// Example catalogue used by `npm run seed:samples`. Every slug starts with "sample-" so the whole set can be removed in one go
// (`npm run seed:samples -- --remove`, or in Admin → Products). Names, prices, GSM and stock are PLACEHOLDERS: replace them with your
// real catalogue and photos before going live. There are no sample reviews on purpose (no invented customer opinions).

export interface SampleProduct {
  slug: string; name: string; category: string; fabric: string; gsm: number; sleeve: string;
  price: number; mrp: number; discount?: number; featured?: boolean; isNew?: boolean;
  short: string; long: string; highlights: string[]; details: Record<string, string>; colours: string[]; fit?: string;
  offers?: string[];
}

const CARE = 'Machine wash cold with similar colours. Do not bleach. Dry in shade. Iron on the reverse side at low heat.';
export const SAMPLE_CARE = CARE;
export const SIZES = ['S', 'M', 'L', 'XL', 'XXL'];
export const BULK_TIERS = [{ min_qty: 30, percent: 10 }, { min_qty: 100, percent: 18 }];

export const SAMPLE_PRODUCTS: SampleProduct[] = [
  { slug: 'sample-aureson-comfort-tee', name: 'Aureson Comfort Tee', category: 'comfort-tees', fabric: 'Combed cotton', gsm: 180, sleeve: 'Half sleeve', price: 499, mrp: 699, discount: 10, featured: true, isNew: true,
    short: 'Our everyday tee: soft combed cotton, a clean neck rib and a relaxed fit.', long: 'Knitted and stitched in Tiruppur from combed cotton, pre-shrunk and bio-washed so it stays soft wash after wash.\n\nA relaxed everyday fit with a reinforced neck rib that keeps its shape.',
    highlights: ['180 GSM combed cotton', 'Pre-shrunk and bio-washed', 'Reinforced neck rib', 'Relaxed everyday fit'], details: { Fabric: 'Combed cotton', Fit: 'Relaxed', Neck: 'Round neck', Origin: 'Tiruppur, India' }, colours: ['Red', 'Black', 'White', 'Navy', 'Grey'], offers: ['Free shipping above 999'] },
  { slug: 'sample-classic-round-neck', name: 'Classic Round Neck', category: 'round-neck', fabric: 'Cotton', gsm: 160, sleeve: 'Half sleeve', price: 399, mrp: 549, featured: true, isNew: true,
    short: 'The classic round neck, light and breathable for daily wear.', long: 'A lightweight cotton round neck for everyday wear and for printing. A plain, clean canvas that takes screen print and embroidery well.',
    highlights: ['160 GSM cotton', 'Breathable and light', 'Great for custom printing', 'True-to-size fit'], details: { Fabric: 'Cotton', Fit: 'Regular', Neck: 'Round neck', Origin: 'Tiruppur, India' }, colours: ['Black', 'White', 'Red', 'Navy', 'Royal Blue'] },
  { slug: 'sample-oversize-drop-shoulder-tee', name: 'Oversize Drop Shoulder Tee', category: 'oversize', fabric: 'Heavy cotton', gsm: 240, sleeve: 'Half sleeve', price: 649, mrp: 899, discount: 15, featured: true, isNew: true,
    short: 'Heavier cotton with a boxy, dropped-shoulder cut.', long: 'A 240 GSM heavy cotton tee cut boxy with dropped shoulders and longer sleeves for the oversized street look. Holds its shape and takes large back prints cleanly.',
    highlights: ['240 GSM heavy cotton', 'Dropped shoulders, boxy cut', 'Holds a large back print', 'Double-stitched hem'], details: { Fabric: 'Heavy cotton', Fit: 'Oversized', Neck: 'Round neck', Origin: 'Tiruppur, India' }, colours: ['Black', 'White', 'Grey', 'Beige'] },
  { slug: 'sample-signature-polo', name: 'Signature Polo T-Shirt', category: 'polos', fabric: 'Cotton pique', gsm: 220, sleeve: 'Half sleeve', price: 599, mrp: 799, featured: true,
    short: 'Cotton pique polo with a structured collar and three-button placket.', long: 'A smart cotton pique polo with a structured collar that stands up well, a three-button placket and a clean finish. Popular for team and corporate wear.',
    highlights: ['220 GSM cotton pique', 'Structured collar', 'Three-button placket', 'Ideal for team uniforms'], details: { Fabric: 'Cotton pique', Fit: 'Regular', Collar: 'Polo collar', Origin: 'Tiruppur, India' }, colours: ['Navy', 'Black', 'White', 'Royal Blue', 'Maroon'] },
  { slug: 'sample-dryfit-sport-polo', name: 'Dry-fit Sport Polo', category: 'dryfit-polos', fabric: 'Polyester dry-fit', gsm: 160, sleeve: 'Half sleeve', price: 549, mrp: 699,
    short: 'Moisture-wicking polo for sport and the office.', long: 'A lightweight polyester dry-fit polo that pulls sweat away and dries fast. Smooth against the skin and wrinkle resistant.',
    highlights: ['160 GSM dry-fit polyester', 'Moisture wicking, quick dry', 'Wrinkle resistant', 'Lightweight'], details: { Fabric: 'Polyester dry-fit', Fit: 'Athletic', Collar: 'Polo collar', Origin: 'Tiruppur, India' }, colours: ['Royal Blue', 'Black', 'White', 'Red'] },
  { slug: 'sample-active-performance-tee', name: 'Active Performance Tee', category: 'active', fabric: 'Polyester', gsm: 150, sleeve: 'Half sleeve', price: 449, mrp: 599, isNew: true,
    short: 'Raglan-sleeve training tee with a contrast collar.', long: 'A breathable polyester training tee with raglan sleeves for free arm movement and a contrast collar and sleeves. Built for the gym, the run and the ground.',
    highlights: ['150 GSM polyester', 'Raglan sleeves for movement', 'Breathable and quick dry', 'Contrast collar and sleeves'], details: { Fabric: 'Polyester', Fit: 'Athletic', Neck: 'Round neck', Origin: 'Tiruppur, India' }, colours: ['White', 'Grey', 'Black', 'Yellow'] },
  { slug: 'sample-gym-tank-top', name: 'Gym Tank Top', category: 'tank-tops', fabric: 'Cotton blend', gsm: 170, sleeve: 'Sleeveless', price: 399, mrp: 499,
    short: 'Sleeveless gym tank with deep armholes.', long: 'A soft cotton-blend tank with deep armholes for full shoulder movement. Light enough for summer, strong enough for the gym.',
    highlights: ['170 GSM cotton blend', 'Deep armholes', 'Bound neck and armholes', 'Soft against the skin'], details: { Fabric: 'Cotton blend', Fit: 'Regular', Neck: 'Scoop neck', Origin: 'Tiruppur, India' }, colours: ['Black', 'White', 'Red', 'Navy'] },
  { slug: 'sample-stringer-vest', name: 'Stringer Vest', category: 'stringers', fabric: 'Cotton', gsm: 160, sleeve: 'Sleeveless', price: 349, mrp: 449,
    short: 'Low-cut stringer vest for training days.', long: 'A low-cut cotton stringer with narrow straps and a wide opening, made for lifting days.',
    highlights: ['160 GSM cotton', 'Narrow straps, low cut', 'Light and breathable', 'Bound edges'], details: { Fabric: 'Cotton', Fit: 'Slim', Neck: 'Scoop neck', Origin: 'Tiruppur, India' }, colours: ['Black', 'Grey', 'Red', 'White'] },
  { slug: 'sample-heavyweight-hoodie', name: 'Heavyweight Hoodie', category: 'hoodies', fabric: 'Cotton fleece', gsm: 380, sleeve: 'Full sleeve', price: 1299, mrp: 1699, discount: 10, featured: true, isNew: true,
    short: 'Brushed fleece hoodie with a kangaroo pocket and drawstring hood.', long: 'A 380 GSM brushed cotton fleece hoodie with a double-layer hood, drawstrings, a roomy kangaroo pocket and ribbed cuffs and hem that keep the warmth in.',
    highlights: ['380 GSM brushed fleece', 'Double-layer hood with drawstrings', 'Kangaroo pocket', 'Ribbed cuffs and hem'], details: { Fabric: 'Cotton fleece', Fit: 'Regular', Hood: 'Double layer', Origin: 'Tiruppur, India' }, colours: ['Grey', 'Black', 'Navy', 'Maroon', 'Red'] },
  { slug: 'sample-track-jacket', name: 'Track Jacket', category: 'jackets', fabric: 'Poly-cotton', gsm: 280, sleeve: 'Full sleeve', price: 1499, mrp: 1899, featured: true,
    short: 'Full-zip track jacket with side pockets and sleeve stripes.', long: 'A poly-cotton track jacket with a stand collar, a full-length zip, two zipped side pockets, ribbed cuffs and hem and contrast stripes down the sleeves.',
    highlights: ['280 GSM poly-cotton', 'Full-length zip, stand collar', 'Two side pockets', 'Contrast sleeve stripes'], details: { Fabric: 'Poly-cotton', Fit: 'Regular', Closure: 'Full zip', Origin: 'Tiruppur, India' }, colours: ['Black', 'Navy', 'Grey', 'Maroon'] },
  { slug: 'sample-gym-shorts', name: 'Gym Shorts', category: 'gym-shorts', fabric: 'Polyester', gsm: 170, sleeve: 'NA', price: 449, mrp: 599, isNew: true,
    short: 'Light training shorts with an elastic drawstring waist.', long: 'Lightweight polyester gym shorts with an elastic drawstring waist, side stripes and a relaxed knee-length cut.',
    highlights: ['170 GSM polyester', 'Elastic drawstring waist', 'Quick-dry', 'Side stripe detail'], details: { Fabric: 'Polyester', Fit: 'Regular', Length: 'Above knee', Origin: 'Tiruppur, India' }, colours: ['Black', 'Navy', 'Grey', 'Red'] },
  { slug: 'sample-hybrid-shorts', name: 'Hybrid Shorts', category: 'hybrid-shorts', fabric: 'Poly-spandex', gsm: 190, sleeve: 'NA', price: 549, mrp: 699,
    short: 'Stretch shorts for the gym, the run and the street.', long: 'Stretchy poly-spandex hybrid shorts that move with you: an elastic waist with drawstring and a clean, athletic cut.',
    highlights: ['190 GSM poly-spandex', 'Four-way stretch', 'Elastic drawstring waist', 'Clean athletic cut'], details: { Fabric: 'Poly-spandex', Fit: 'Athletic', Length: 'Above knee', Origin: 'Tiruppur, India' }, colours: ['Black', 'Navy', 'Grey'] },
  { slug: 'sample-track-pants', name: 'Track Pants', category: 'tracks', fabric: 'Cotton fleece', gsm: 260, sleeve: 'NA', price: 799, mrp: 999, discount: 10, featured: true,
    short: 'Straight-fit track pants with ankle cuffs and side stripes.', long: 'Soft cotton-fleece track pants with an elastic drawstring waist, a back welt pocket, ribbed ankle cuffs and contrast side stripes.',
    highlights: ['260 GSM cotton fleece', 'Drawstring waist', 'Ribbed ankle cuffs', 'Side stripe detail'], details: { Fabric: 'Cotton fleece', Fit: 'Straight', Waist: 'Elastic drawstring', Origin: 'Tiruppur, India' }, colours: ['Black', 'Navy', 'Grey'] },
  { slug: 'sample-sleeveless-vest', name: 'Sleeveless Vest', category: 'sleeveless', fabric: 'Cotton', gsm: 150, sleeve: 'Sleeveless', price: 299, mrp: 399,
    short: 'Light cotton vest for summer and layering.', long: 'A light cotton sleeveless vest that works on its own in summer or as a layer under shirts and jackets.',
    highlights: ['150 GSM cotton', 'Light and breathable', 'Bound neck and armholes', 'Easy layering'], details: { Fabric: 'Cotton', Fit: 'Regular', Neck: 'Round neck', Origin: 'Tiruppur, India' }, colours: ['White', 'Black', 'Grey'] },
];
