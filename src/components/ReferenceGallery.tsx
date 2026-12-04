import { useState } from 'react';
import { swatch } from '../lib/colors';
import { ProductArt, type Garment, type View } from '../lib/placeholder';

/*
 * The product page tile for a product that has no photos yet: reference illustrations of the garment, with a thumbnail row to switch
 * between the front, the back, a close-up of the collar and stitching, and the garment in every colour it comes in.
 * The thumbnails run down the left edge of the tile, next to the garment (the tile is as tall as the details column, so a bottom row would be
 * out of sight). It sits inside the existing tile (overlays only), so the page layout is the same as with photos. Real photos replace all of it.
 */
type GalleryView = View | 'colours';
const VIEWS: { key: GalleryView; label: string }[] = [
  { key: 'front', label: 'Front' }, { key: 'back', label: 'Back' }, { key: 'detail', label: 'Detail' }, { key: 'colours', label: 'Colours' },
];

function Colours({ kind, colors }: { kind: Garment; colors: string[] }) {
  const shown = colors.slice(0, 4);
  return (
    <div className={`grid h-full ${shown.length === 1 ? 'grid-cols-1' : 'grid-cols-2'} content-center gap-x-2 gap-y-5 py-8 pl-[4.5rem] pr-8`}>
      {shown.map((c) => (
        <figure key={c} className="flex min-h-0 flex-col items-center">
          <div className="aspect-[200/220] w-full max-w-[13rem]"><ProductArt kind={kind} color={c} label={`${c} ${kind}`} /></div>
          <figcaption className="mt-1 text-sm font-medium text-ink-500">{c}</figcaption>
        </figure>
      ))}
    </div>
  );
}

export default function ReferenceGallery({ kind, color, colors, name }: { kind: Garment; color: string; colors: string[]; name: string }) {
  const [view, setView] = useState<GalleryView>('front');
  const list = colors.length ? colors : [color];
  return (
    <div className="relative h-full w-full">
      <div className="absolute inset-0">
        {(view === 'front' || view === 'back') && <div className="grid h-full place-items-center p-16"><ProductArt kind={kind} color={color} label={name} view={view} top /></div>}
        {view === 'detail' && <ProductArt kind={kind} color={color} label={`${name}, close-up`} view="detail" />}
        {view === 'colours' && <Colours kind={kind} colors={list} />}
      </div>
      <span className="chip pointer-events-none absolute inset-x-0 top-4 z-10 mx-auto w-fit bg-white/90 !text-[11px] text-ink-500">Reference image</span>
      <div className="absolute left-3 top-16 z-10 flex flex-col gap-2" onMouseMove={(e) => e.stopPropagation()}>
        {VIEWS.map((v) => (
          <button key={v.key} type="button" onClick={() => setView(v.key)} aria-label={`${v.label} view`} aria-pressed={view === v.key}
            className={`h-14 w-12 overflow-hidden rounded-lg bg-white/85 transition ${view === v.key ? 'ring-2 ring-brand-500 shadow-red' : 'opacity-80 ring-1 ring-ink/10 hover:opacity-100'}`}>
            {v.key === 'colours'
              ? <span className="grid h-full w-full grid-cols-2 place-content-center gap-1 p-2.5">{list.slice(0, 4).map((c) => <span key={c} className="aspect-square rounded-full ring-1 ring-ink/15" style={{ background: swatch(c) }} />)}</span>
              : <span className="block h-full w-full p-1"><ProductArt kind={kind} color={color} view={v.key} /></span>}
          </button>
        ))}
      </div>
    </div>
  );
}
