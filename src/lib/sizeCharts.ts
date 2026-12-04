// Size charts shown in the product "Size chart" pop-up, one per garment type.
// All measurements are in inches.
//
// Sources and status:
// - T-shirts & polos: the Flextra men's polo chart supplied by the owner (reference).
//   Used for every T-shirt type.
// - Shorts: the shorts chart supplied by the owner (reference).
// - Hoodies & jackets: a standard men's hoodie guide (chest range, length, sleeve).
// - Track pants: waist ranges from an online Indian-size guide. The hip and length
//   columns are ESTIMATES, not sourced; confirm them with a sample before going live.
//
// Slugs must match the `slug` values in the database `categories` table.

export type SizeChart = {
  title: string;
  columns: string[];   // measurement headers, after the Size column
  rows: string[][];    // first cell is the size label
  how: string[];       // where to measure
};

const TEE: SizeChart = {
  title: 'T-shirts & polos',
  columns: ['Chest', 'Length'],
  rows: [
    ['S', '38', '27'],
    ['M', '40', '28'],
    ['L', '42', '29'],
    ['XL', '44', '30'],
    ['2XL', '46', '31'],
    ['3XL', '48', '31'],
  ],
  how: [
    'Chest: measure around the fullest part of your chest, under the arms.',
    'Length: measure from the highest point of the shoulder down to the hem.',
  ],
};

const SHORTS: SizeChart = {
  title: 'Shorts',
  columns: ['Waist', 'Length'],
  rows: [
    ['XS', '26', '16'],
    ['S', '28', '16.5'],
    ['M', '30', '17.25'],
    ['L', '32', '18'],
    ['XL', '34', '18.75'],
    ['XXL', '36', '19.5'],
  ],
  how: [
    'Waist: measure around your natural waistline, where the shorts sit.',
    'Length: measure from the waistband down to the hem.',
  ],
};

const OUTER: SizeChart = {
  title: 'Hoodies & jackets',
  columns: ['Chest', 'Length', 'Sleeve'],
  rows: [
    ['XS', '32–34', '26', '25.6'],
    ['S', '36–38', '27', '26.1'],
    ['M', '40–42', '28', '26.6'],
    ['L', '42–44', '29', '27.1'],
    ['XL', '46–48', '30', '27.6'],
    ['2XL', '48–50', '31', '28.1'],
  ],
  how: [
    'Chest: measure around the fullest part of your chest, over a T-shirt.',
    'Length: measure from the highest point of the shoulder down to the hem.',
    'Sleeve: measure from the shoulder seam down to the wrist.',
  ],
};

// Indian sizes S–XXL. Waist = source ranges. Hip and Length = estimates (see header).
const TRACKS: SizeChart = {
  title: 'Track pants',
  columns: ['Waist', 'Hip', 'Length'],
  rows: [
    ['S', '28–30', '36–38', '38'],
    ['M', '31–33', '39–41', '39'],
    ['L', '34–36', '42–44', '40'],
    ['XL', '36–38', '45–47', '41'],
    ['XXL', '40–42', '48–50', '42'],
  ],
  how: [
    'Waist: measure around your natural waistline.',
    'Hip: measure around the widest part of your hips.',
    'Length: measure from the waistband down to the ankle.',
  ],
};

const BY_SLUG: Record<string, SizeChart> = {
  polos: TEE,
  'round-neck': TEE,
  oversize: TEE,
  active: TEE,
  sleeveless: TEE,
  'dryfit-polos': TEE,
  hoodies: OUTER,
  jackets: OUTER,
  shorts: SHORTS,
  tracks: TRACKS,
};

// Picks the chart for a product's category. Unknown categories fall back by body part
// (lower body -> track pants, otherwise the T-shirt chart).
export function sizeChartFor(slug?: string | null, bodyPart?: 'upper' | 'lower' | null): SizeChart {
  if (slug && BY_SLUG[slug]) return BY_SLUG[slug];
  return bodyPart === 'lower' ? TRACKS : TEE;
}

export type Unit = 'in' | 'cm';

const CM_PER_INCH = 2.54;

// Formats one measurement cell. Values are stored in inches; ranges ("32–34") are converted end by end.
export function formatMeasure(value: string, unit: Unit): string {
  if (unit === 'in') return value;
  return value
    .split('–')
    .map((n) => String(Math.round(Number(n) * CM_PER_INCH)))
    .join('–');
}
