import { ProductArt, type Garment } from '../lib/placeholder';

/*
 * The home banner until the first banner is uploaded in Admin: a lineup of the range (tees, polo, hoodie) fanned out on a dark stage.
 * Pure artwork. Real banners replace it automatically, and the banner's size and link are unchanged.
 * Desktop shows five garments; phones show the centre three, restacked.
 */
const ITEMS: { kind: Garment; color: string; label: string; cls: string }[] = [
  { kind: 'polo', color: 'Royal Blue', label: 'Polo', cls: 'hidden sm:block sm:bottom-[5%] sm:left-[13.5%] sm:h-[58%] sm:-rotate-[8deg] z-10' },
  { kind: 'oversize', color: 'Beige', label: 'Oversize tee', cls: 'hidden sm:block sm:bottom-[5%] sm:left-[86.5%] sm:h-[58%] sm:rotate-[8deg] z-10' },
  { kind: 'tee', color: 'White', label: 'T-shirt', cls: 'bottom-[5%] left-[30%] h-[33%] -rotate-[5deg] sm:bottom-[4%] sm:left-[29%] sm:h-[74%] z-20' },
  { kind: 'hoodie', color: 'Grey', label: 'Hoodie', cls: 'bottom-[5%] left-[70%] h-[33%] rotate-[5deg] sm:bottom-[4%] sm:left-[71%] sm:h-[74%] z-20' },
  { kind: 'tee', color: 'Red', label: 'T-shirt', cls: 'bottom-[34%] left-1/2 h-[50%] sm:bottom-[3%] sm:h-[94%] z-30' },
];

export default function BannerArt() {
  return (
    <div aria-hidden className="absolute inset-0 overflow-hidden">
      <img src="/logo-mark.png" alt="" className="absolute left-1/2 top-1/2 h-[70%] -translate-x-1/2 -translate-y-1/2 opacity-[.07]" />
      {ITEMS.map((it) => (
        <div key={it.label + it.color} className={`absolute origin-bottom -translate-x-1/2 ${it.cls}`} style={{ aspectRatio: '200 / 220' }}>
          <ProductArt kind={it.kind} color={it.color} label={it.label} />
        </div>
      ))}
      <span className="absolute inset-x-0 bottom-0 h-[16%] bg-gradient-to-t from-black/45 to-transparent" />
    </div>
  );
}
