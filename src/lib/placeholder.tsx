import { useId, type CSSProperties, type ReactNode } from 'react';
import { swatch } from './colors';

/*
 * Product artwork shown until real photos are uploaded (Admin → Products). Every garment is drawn like a ghost-mannequin product
 * shot with the same kit: fabric lit from the upper left, highlights in soft-light (so a red shirt stays a rich red instead of washing
 * out pink; very dark cloth gets a gentle rim light instead), tubes shaded for sleeves, a knit grain with faint vertical wale streaks over
 * everything (the chest print too), stitched hems and a two-part floor shadow. Same props and drawing boxes as before, so nothing
 * around it moves.
 *
 * Garments: tee, oversize (drop-shoulder) tee, polo, hoodie, tank/vest, shorts, track pants. `garmentFor` picks one from a product's
 * category and name; `ProductArt` draws it.
 *
 * Gotchas: a blur filter on a thin or vertical path needs filterUnits="userSpaceOnUse" (the default region follows the path's own
 * bounding box and clips the blur into a hard stripe), and a blend mode only works against the fabric when the filter sits on the
 * element itself, not on a wrapping <g>.
 */

const lum = (hex: string) => {
  const n = parseInt(hex.replace('#', ''), 16);
  return (0.2126 * ((n >> 16) & 255) + 0.7152 * ((n >> 8) & 255) + 0.0722 * (n & 255)) / 255;
};

/** Colours, ids and helpers shared by every garment drawing. */
function useKit(color: string) {
  const fill = swatch(color);
  const L = lum(fill);
  const dark = L < 0.32;
  const isRed = fill.toLowerCase() === '#e5232d';
  const id = 'g' + useId().replace(/:/g, ''); // one id set per drawing, so repeated cards never share a duplicate id
  const u = (n: string) => `url(#${id}${n})`;
  return {
    fill, L, dark, isRed, id, u,
    stitch: L > 0.6 ? 'rgba(0,0,0,.24)' : 'rgba(255,255,255,.42)',
    logo: isRed ? '#ffffff' : u('LOGO_RED'), // a red mark on every colour except red, where it turns white
    grain: L > 0.6 ? 0.1 : L > 0.35 ? 0.17 : 0.26, // fine grain shows on light cloth as dirt, so it is weaker there
    /** light on the fabric */
    hi: (a: number): { opacity: number; style?: CSSProperties } => (dark ? { opacity: a * 0.3 } : { opacity: a, style: { mixBlendMode: 'soft-light' } }),
  };
}
type Kit = ReturnType<typeof useKit>;

export type View = 'front' | 'back' | 'detail';
/** Close-up crops (a macro of the collar, print and stitching) used for the detail view; drawn with "slice" so they fill the tile like a photo crop. */
const DETAIL: Record<string, string> = { tee: '44 6 112 140', oversize: '40 6 120 150', hoodie: '40 0 120 150', jacket: '40 0 120 150', tank: '46 2 108 135', shorts: '50 26 100 125', pants: '50 6 100 125' };
const viewBox = (view: View, kind: string): { vb?: string; slice?: boolean } => (view === 'detail' ? { vb: DETAIL[kind], slice: true } : {});

const Svg = ({ k: _k, label, top, vb = '0 0 200 220', slice, children }: { k: Kit; label: string; top?: boolean; vb?: string; slice?: boolean; children: ReactNode }) => (
  <svg viewBox={vb} className="h-full w-full" preserveAspectRatio={slice ? 'xMidYMid slice' : top ? 'xMidYMin meet' : undefined} role="img" aria-label={label}>{children}</svg>
);

/** Gradients and filters every garment uses. `clip` is the garment outline. */
function Defs({ k, clip, seed = 4, children }: { k: Kit; clip: string; seed?: number; children?: ReactNode }) {
  const { id } = k;
  return (
    <defs>
      <clipPath id={`${id}c`}><path d={clip} /></clipPath>
      <linearGradient id={`${id}v`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#000" stopOpacity="0" /><stop offset=".55" stopColor="#000" stopOpacity=".03" /><stop offset="1" stopColor="#000" stopOpacity=".26" /></linearGradient>
      <linearGradient id={`${id}h`} x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#000" stopOpacity=".3" /><stop offset=".12" stopColor="#000" stopOpacity=".09" /><stop offset=".3" stopColor="#000" stopOpacity="0" /><stop offset=".66" stopColor="#000" stopOpacity=".02" /><stop offset=".88" stopColor="#000" stopOpacity=".14" /><stop offset="1" stopColor="#000" stopOpacity=".36" /></linearGradient>
      <radialGradient id={`${id}r`} cx=".4" cy=".3" r=".6"><stop offset="0" stopColor="#fff" /><stop offset="1" stopColor="#fff" stopOpacity="0" /></radialGradient>
      <linearGradient id={`${id}back`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#000" stopOpacity=".62" /><stop offset="1" stopColor="#000" stopOpacity=".4" /></linearGradient>
      <linearGradient id={`${id}LOGO_RED`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#f2444d" /><stop offset="1" stopColor="#c8161f" /></linearGradient>
      <pattern id={`${id}rib`} width="2.4" height="4" patternUnits="userSpaceOnUse"><rect width="1.1" height="4" fill="#000" opacity=".22" /></pattern>
      <filter id={`${id}b`} filterUnits="userSpaceOnUse" x="-20" y="-20" width="240" height="260"><feGaussianBlur stdDeviation="2" /></filter>
      <filter id={`${id}b1`} filterUnits="userSpaceOnUse" x="-20" y="-20" width="240" height="260"><feGaussianBlur stdDeviation="1" /></filter>
      <filter id={`${id}b3`} filterUnits="userSpaceOnUse" x="-20" y="-20" width="240" height="260"><feGaussianBlur stdDeviation="3.4" /></filter>
      <filter id={`${id}s`} x="-30%" y="-150%" width="160%" height="400%"><feGaussianBlur stdDeviation="4.5" /></filter>
      {/* one filter for the knit: a fine grain plus faint vertical wale streaks */}
      <filter id={`${id}t`} x="0" y="0" width="100%" height="100%">
        <feTurbulence type="fractalNoise" baseFrequency="1.15" numOctaves="2" seed={seed} result="g" />
        <feColorMatrix in="g" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 .7 -.22" result="ga" />
        <feTurbulence type="fractalNoise" baseFrequency="0.5 0.05" numOctaves="2" seed={seed + 5} result="s" />
        <feColorMatrix in="s" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 .9 -.3" result="sa" />
        <feComposite in="ga" in2="sa" operator="arithmetic" k1="0" k2=".7" k3=".55" k4="0" />
      </filter>
      {children}
    </defs>
  );
}

/** Shadow on the floor: a wide soft one and a tight dark one under the hem. */
const Floor = ({ k, y = 210.5, rx = 72 }: { k: Kit; y?: number; rx?: number }) => (
  <>
    <ellipse cx="100" cy={y} rx={rx} ry="6.5" fill="#000" opacity=".2" filter={k.u('s')} />
    <ellipse cx="100" cy={y - 2.7} rx={rx * 0.7} ry="2.6" fill="#000" opacity=".34" filter={k.u('b1')} />
  </>
);
const Grain = ({ k }: { k: Kit }) => <rect x="0" y="0" width="200" height="220" filter={k.u('t')} opacity={k.grain} />;
/** The Aureson arrow, printed on the chest. Drawn inside the clipped garment so folds and grain cross it. */
const Print = ({ k, x = 100, y = 96, s = 1 }: { k: Kit; x?: number; y?: number; s?: number }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <path d="M0 -15 L-14 13 L0 8.5 L14 13 Z" fill={k.logo} opacity=".97" />
    <path d="M0 -15 L-14 13 L0 8.5 Z" fill="#fff" opacity=".16" />
  </g>
);
/** The mirror image of an x coordinate list in a path made only of absolute commands with plain numbers. */
const mirror = (d: string) => d.replace(/(-?\d+(?:\.\d+)?) (-?\d+(?:\.\d+)?)/g, (_m, x, y) => `${(200 - Number(x)).toString()} ${y}`);

/* ---------------------------------------------------------------- T-shirts (regular, oversize) and polo */

type TeeSpec = {
  body: string; sl: string; hem: string; stitchSleeve: string; hemStitch: string; sleeveHi: string;
  grad: [number, number, number, number]; shadowL: string; shadowR: string; hiL: string; vHi: string; drape: string;
  logo: [number, number, number]; seam?: string;
};
const NECK_BODY = 'C116 35 84 35 76 19 Z';
const SPECS: Record<'regular' | 'oversize', TeeSpec> = {
  regular: {
    body: 'M76 19 C66 22 52 28 40 36 C31 52 22 64 14 75 L13 77.5 Q12 80 15 82 L41 97 Q46 99.5 49 95 L53.5 86 C53 120 55 162 56 198 Q56 205 63 205 Q100 208.5 137 205 Q144 205 144 198 C145 162 147 120 146.5 86 L151 95 Q154 99.5 159 97 L185 82 Q188 80 187 77.5 L186 75 C178 64 169 52 160 36 C148 28 134 22 124 19 ' + NECK_BODY,
    sl: 'M40 36 L10 74 L8 84 L41 102 L53.5 86 Z', hem: 'M10 65.5 L8 86 L41 102 L43.8 92.8 L16.8 70.8 Z', stitchSleeve: 'M16.2 72.3 L43.2 94.3',
    hemStitch: 'M58 198 Q100 201.8 142 198', sleeveHi: 'M30 40 C26 52 20 62 14 72', grad: [20, 56, 50, 69],
    shadowL: 'M56 94 C59 107 67 119 80 127', shadowR: 'M144 94 C141 107 133 119 120 127', hiL: 'M62 93 C65 106 73 117 85 124', vHi: 'M69 118 C71 144 69 172 71 194', drape: 'M72 177 C90 182 110 182 128 177',
    logo: [100, 96, 1],
  },
  oversize: {
    body: 'M76 19 C64 22 46 27 30 36 C22 54 12 76 6 92 Q4 96 8 98 L34 112 Q39 114 42 110 L47 100 C46 130 47 168 48 198 Q48 205 55 205 Q100 209 145 205 Q152 205 152 198 C153 168 154 130 153 100 L158 110 Q161 114 166 112 L192 98 Q196 96 194 92 C188 76 178 54 170 36 C154 27 136 22 124 19 ' + NECK_BODY,
    sl: 'M30 36 L2 90 L2 100 L36 118 L47 100 Z', hem: 'M2 82 L2 100 L36 118 L38.3 107.5 L8.3 86.5 Z', stitchSleeve: 'M7.6 88.3 L37.6 109.3',
    hemStitch: 'M52 198 Q100 202.4 148 198', sleeveHi: 'M24 42 C20 58 13 76 8 88', grad: [12, 62, 44, 75],
    seam: 'M34 38 C40 62 44 84 46.6 99',
    shadowL: 'M50 104 C54 118 64 130 78 138', shadowR: 'M150 104 C146 118 136 130 122 138', hiL: 'M56 103 C60 116 70 127 84 134', vHi: 'M64 122 C66 148 64 174 66 195', drape: 'M66 178 C88 184 112 184 134 178',
    logo: [100, 104, 1.08],
  },
};

type TeeKind = 'regular' | 'oversize' | 'polo' | 'active';
const BACK_NECK = 'C112 24 88 24 76 19 Z'; // the back neckline is shallower than the front

function TeeFamily({ kind, color, label, top, view = 'front' }: { kind: TeeKind; color: string; label: string; top?: boolean; view?: View }) {
  const k = useKit(color);
  const { fill, dark, u, stitch, hi } = k;
  const sp = SPECS[kind === 'oversize' ? 'oversize' : 'regular'];
  const polo = kind === 'polo';
  const active = kind === 'active';
  const back = view === 'back';
  const detail = view === 'detail';
  const bodyPath = back ? sp.body.replace(NECK_BODY, BACK_NECK) : sp.body;
  const NECK = back ? 'M76 19 C88 25 112 25 124 19' : 'M76 19 C84 35 116 35 124 19';
  const accent = k.isRed ? '#161a20' : '#e5232d'; // the sporty tee has coloured raglan sleeves and collar
  const RAGLAN = 'M76 19 C66 22 52 28 40 36 L10 74 L8 84 L41 104 L54 100 L53.5 86 Z';
  const bandColor = active ? accent : fill;
  const [gx1, gy1, gx2, gy2] = sp.grad;
  return (
    <Svg k={k} label={label} top={top} {...viewBox(view, kind === 'oversize' ? 'oversize' : 'tee')}>
      <Defs k={k} clip={bodyPath} seed={4}>
        {/* sleeves are tubes: darker at the outer edge and under the arm, lit between */}
        <linearGradient id={`${k.id}sl`} gradientUnits="userSpaceOnUse" x1={gx1} y1={gy1} x2={gx2} y2={gy2}><stop offset="0" stopColor="#000" stopOpacity=".28" /><stop offset=".4" stopColor="#000" stopOpacity="0" /><stop offset=".72" stopColor="#000" stopOpacity=".04" /><stop offset="1" stopColor="#000" stopOpacity=".34" /></linearGradient>
        <linearGradient id={`${k.id}sr`} gradientUnits="userSpaceOnUse" x1={200 - gx1} y1={gy1} x2={200 - gx2} y2={gy2}><stop offset="0" stopColor="#000" stopOpacity=".34" /><stop offset=".4" stopColor="#000" stopOpacity=".06" /><stop offset=".72" stopColor="#000" stopOpacity=".08" /><stop offset="1" stopColor="#000" stopOpacity=".4" /></linearGradient>
      </Defs>

      {!detail && <Floor k={k} />}

      {/* front only: inside of the back neck (a standing collar band on the polo), seen through the opening */}
      {!back && polo && <><path d="M72 21 C80 6 120 6 128 21" fill="none" stroke={fill} strokeWidth="7" strokeLinecap="round" /><path d="M72 21 C80 6 120 6 128 21" fill="none" stroke="#000" strokeOpacity=".3" strokeWidth="7" strokeLinecap="round" /></>}
      {!back && <>
        <path d="M76 19 C84 11 116 11 124 19 C116 35 84 35 76 19 Z" fill={fill} />
        <path d="M76 19 C84 11 116 11 124 19 C116 35 84 35 76 19 Z" fill={u('back')} />
      </>}
      {!back && !polo && <>
        <path d="M77 19.6 C85 12.6 115 12.6 123 19.6" fill="none" stroke="#fff" strokeOpacity=".2" strokeWidth="1.6" />
        <rect x="94.5" y="15" width="11" height="7.5" rx=".9" fill="#fff" opacity=".7" />
        <path d="M96.6 18 H103.4 M96.6 20.2 H101.6" stroke="#9aa0a6" strokeWidth=".8" strokeLinecap="round" />
      </>}

      {/* the garment */}
      <g clipPath={u('c')}>
        <path d={bodyPath} fill={fill} />
        {active && <><path d={RAGLAN} fill={accent} /><path d={mirror(RAGLAN)} fill={accent} /></>}
        <rect x="0" y="0" width="200" height="220" fill={u('v')} />
        <rect x="0" y="0" width="200" height="220" fill={u('h')} />
        {/* key light, upper left */}
        <ellipse cx="86" cy="70" rx="64" ry="52" fill={u('r')} {...hi(0.62)} />
        {/* sleeves */}
        <path d={sp.sl} fill={u('sl')} />
        <path d={mirror(sp.sl)} fill={u('sr')} />
        <path d={sp.sleeveHi} fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" filter={u('b')} {...hi(0.5)} />
        {/* sleeve hem bands */}
        <path d={sp.hem} fill="#000" opacity=".1" />
        <path d={mirror(sp.hem)} fill="#000" opacity=".14" />

        {/* chest print, under the folds and grain so it sits in the fabric (polos carry none; the oversize tee wears a big one on the back) */}
        {!polo && !back && <Print k={k} x={sp.logo[0]} y={sp.logo[1]} s={sp.logo[2]} />}
        {back && kind === 'oversize' && <Print k={k} x={100} y={92} s={2.5} />}

        {/* folds: shadow and light side by side, falling from the armpits */}
        <g fill="none" strokeLinecap="round" filter={u('b')}>
          <path d={sp.shadowL} stroke="#000" strokeOpacity=".15" strokeWidth="5" />
          <path d={sp.shadowR} stroke="#000" strokeOpacity=".2" strokeWidth="5" />
          <path d={sp.drape} stroke="#000" strokeOpacity=".06" strokeWidth="8" />
        </g>
        {/* (blend modes only work against the fabric when the filter sits on the element itself, not on a wrapping group) */}
        <g fill="none" strokeLinecap="round" stroke="#fff">
          <path d={sp.hiL} strokeWidth="4" filter={u('b')} {...hi(0.4)} />
          <path d={sp.vHi} strokeWidth="12" filter={u('b3')} {...hi(0.34)} />
        </g>
        {/* the fabric turns under at the hem */}
        <rect x="44" y="196" width="112" height="12" fill="#000" opacity=".1" />
        <Grain k={k} />
      </g>

      {/* collar */}
      {polo ? (back ? <PoloBackCollar k={k} /> : <PoloCollar k={k} />) : (
        <g transform={`translate(0 ${back ? 1.6 : 2.6})`} fill="none" strokeLinecap="round">
          <path d={NECK} stroke="#000" strokeOpacity=".22" strokeWidth="7.4" filter={u('b1')} transform="translate(0 1.4)" />
          <path d={NECK} stroke={bandColor} strokeWidth="5.6" />
          <path d={NECK} stroke="#000" strokeOpacity=".12" strokeWidth="5.6" />
          <path d={NECK} stroke="#000" strokeOpacity=".16" strokeWidth="5.6" strokeDasharray=".7 1.1" strokeLinecap="butt" />
          <path d={NECK} stroke="#fff" strokeOpacity={dark ? 0.1 : 0.22} strokeWidth="1" transform="translate(0 -2.2)" />
          <path d={NECK} stroke={stitch} strokeWidth=".8" strokeDasharray="1.9 1.6" transform="translate(0 4.4)" />
        </g>
      )}
      {/* back only: the woven neck label sewn under the collar */}
      {back && (
        <g>
          <rect x="93" y="28.6" width="14" height="9.5" rx="1" fill="#000" opacity=".18" transform="translate(.5 .8)" />
          <rect x="93" y="28.6" width="14" height="9.5" rx="1" fill="#f4f1ea" />
          <path d="M95.6 32 H104.4 M95.6 34.6 H101.6" stroke="#8d939a" strokeWidth=".9" strokeLinecap="round" />
          <path d="M93 28.6 H107 M93 38.1 H107" stroke="#000" strokeOpacity=".15" strokeWidth=".5" />
        </g>
      )}

      {/* stitched hems and seams (the dropped shoulder seam on the oversize tee, the raglan seams on the sporty tee) */}
      <g fill="none" stroke={stitch} strokeWidth=".8" strokeDasharray="2.2 1.8">
        <path d={sp.hemStitch} />
        <path d={sp.stitchSleeve} /><path d={mirror(sp.stitchSleeve)} />
        {sp.seam && <><path d={sp.seam} /><path d={mirror(sp.seam)} /></>}
        {active && <><path d="M75 23.5 L55 84" /><path d={mirror('M75 23.5 L55 84')} /></>}
      </g>
    </Svg>
  );
}

/** Polo collar seen from behind: a flat folded band around the neck. */
function PoloBackCollar({ k }: { k: Kit }) {
  const { fill, dark, u, stitch } = k;
  const band = 'M72 21 C84 13 116 13 128 21';
  return (
    <g fill="none" strokeLinecap="round">
      <path d={band} stroke="#000" strokeOpacity=".24" strokeWidth="11" filter={u('b1')} transform="translate(0 1.6)" />
      <path d={band} stroke={fill} strokeWidth="9.4" />
      <path d={band} stroke="#000" strokeOpacity=".14" strokeWidth="9.4" />
      <path d={band} stroke="#fff" strokeOpacity={dark ? 0.12 : 0.3} strokeWidth="1.2" transform="translate(0 -3.4)" />
      <path d={band} stroke={stitch} strokeWidth=".8" strokeDasharray="1.9 1.6" transform="translate(0 3.4)" />
    </g>
  );
}

/** Folded polo collar with a three-button placket. */
function PoloCollar({ k }: { k: Kit }) {
  const { fill, dark, L, u, stitch, hi } = k;
  const btn = dark ? '#dfe3e7' : L > 0.6 ? '#7d848b' : '#f6f1e8';
  const flaps = ['M71 17 L99 23.5 L99.5 29 L95 41 L73 30 Q69 23 71 17 Z', 'M129 17 L101 23.5 L100.5 29 L105 41 L127 30 Q131 23 129 17 Z'];
  return (
    <>
      {/* shadow the flaps throw on the chest */}
      <g filter={u('b1')} fill="none" stroke="#000" strokeOpacity=".3" strokeWidth="3" strokeLinecap="round" transform="translate(0 1.8)"><path d="M73 30 L95 41 L99.5 29" /><path d="M127 30 L105 41 L100.5 29" /></g>
      {/* placket */}
      <rect x="95.5" y="24" width="9" height="37" rx="1.4" fill={fill} />
      <rect x="95.5" y="24" width="9" height="37" rx="1.4" fill="#000" opacity=".1" />
      <path d="M95.5 26 V60 M104.5 26 V60" stroke="#000" strokeOpacity=".24" strokeWidth=".7" />
      <path d="M97.2 27 V60 M102.8 27 V60" stroke={stitch} strokeWidth=".6" strokeDasharray="1.8 1.5" fill="none" />
      {[34, 45, 56].map((y) => (
        <g key={y}>
          <circle cx="100.4" cy={y + 0.6} r="2" fill="#000" opacity=".26" />
          <circle cx="100" cy={y} r="1.9" fill={btn} />
          <circle cx="99.4" cy={y - 0.5} r=".7" fill="#fff" opacity=".55" />
          <circle cx="100" cy={y} r=".55" fill="#000" opacity=".35" />
        </g>
      ))}
      {/* flaps */}
      {flaps.map((d, i) => (
        <g key={i}>
          <path d={d} fill={fill} />
          <path d={d} fill="#000" opacity={i ? 0.1 : 0.06} />
          <path d={i ? 'M128 18.5 L102 24.5' : 'M72 18.5 L98 24.5'} stroke="#fff" strokeWidth="1.4" strokeLinecap="round" fill="none" {...hi(0.7)} />
          <path d={d} fill="none" stroke="#000" strokeOpacity=".32" strokeWidth=".7" strokeLinejoin="round" />
          <path d={i ? 'M125 28.4 L105 38.4' : 'M75 28.4 L95 38.4'} stroke={stitch} strokeWidth=".7" strokeDasharray="1.8 1.5" fill="none" />
        </g>
      ))}
    </>
  );
}

/* ---------------------------------------------------------------- Hoodie and zip jacket */

const HOOD_TOP = 'C122 52 78 52 70 34 Z'; // the hoodie's V neckline, where the hood meets the body

/**
 * Hoodie (hood down around the neck with its lining showing, drawstrings, kangaroo pocket) or zip jacket (stand collar, centre zip,
 * slanted side pockets, a stripe down each sleeve), both with ribbed cuffs and hem. From the back, the hoodie's hood lies flat.
 */
function OuterArt({ kind, color, label, top, view = 'front' }: { kind: 'hoodie' | 'jacket'; color: string; label: string; top?: boolean; view?: View }) {
  const k = useKit(color);
  const { fill, u, stitch, hi } = k;
  const jacket = kind === 'jacket';
  const back = view === 'back';
  const detail = view === 'detail';
  const accent = k.isRed ? '#ffffff' : '#e5232d';
  const BODY0 = 'M70 34 C60 36 48 38 40 44 C32 60 26 100 22 156 Q21 165 28 167 L40 169 Q47 170 48 162 L53 104 C52 132 53 170 53 192 Q53 203 64 203 Q100 207 136 203 Q147 203 147 192 C147 170 148 132 147 104 L152 162 Q153 170 160 169 L172 167 Q179 165 178 156 C174 100 168 60 160 44 C152 38 140 36 130 34 ' + HOOD_TOP;
  const BODY = BODY0.replace(HOOD_TOP, jacket ? 'C124 38 76 38 70 34 Z' : back ? 'C112 40 88 40 70 34 Z' : HOOD_TOP);
  const HOOD = back ? 'M64 34 C54 4 146 4 136 34 C130 64 70 64 64 34 Z' : 'M60 40 C50 12 72 2 100 2 C128 2 150 12 140 40 C132 30 120 26 100 26 C80 26 68 30 60 40 Z';
  const SLEEVE = 'M40 44 C32 60 26 100 22 156 Q21 165 28 167 L40 169 Q47 170 48 162 L53 104 Z';
  const CUFF = 'M23 148 L49 150 L48 162 Q47 170 40 169 L28 167 Q21 165 22 156 Z';
  const HEMBAND = 'M53 191 Q100 195 147 191 L147 193 Q147 203 136 203 Q100 207 64 203 Q53 203 53 193 Z';
  const POCKET = 'M72 134 Q100 130 128 134 L139 178 Q140 183 135 184 L65 184 Q60 183 61 178 Z';
  const COLLAR = 'M64 38 C70 16 130 16 136 38 L130 46 C120 34 80 34 70 46 Z';
  const rib = u('rib');
  return (
    <Svg k={k} label={label} top={top} {...viewBox(view, jacket ? 'jacket' : 'hoodie')}>
      <Defs k={k} clip={BODY} seed={6}>
        <linearGradient id={`${k.id}hl`} gradientUnits="userSpaceOnUse" x1="20" y1="100" x2="52" y2="100"><stop offset="0" stopColor="#000" stopOpacity=".3" /><stop offset=".35" stopColor="#000" stopOpacity="0" /><stop offset=".7" stopColor="#000" stopOpacity=".05" /><stop offset="1" stopColor="#000" stopOpacity=".36" /></linearGradient>
        <linearGradient id={`${k.id}hr`} gradientUnits="userSpaceOnUse" x1="20" y1="100" x2="52" y2="100"><stop offset="0" stopColor="#000" stopOpacity=".36" /><stop offset=".35" stopColor="#000" stopOpacity=".06" /><stop offset=".7" stopColor="#000" stopOpacity=".1" /><stop offset="1" stopColor="#000" stopOpacity=".42" /></linearGradient>
        <clipPath id={`${k.id}hood`}><path d={HOOD} /></clipPath>
      </Defs>
      {!detail && <Floor k={k} y={209} rx={70} />}

      {/* hoodie, from the front: the hood down behind the neck (outer roll, then the lining seen through the neckline) */}
      {!jacket && !back && <>
        <path d={HOOD} fill={fill} />
        <g clipPath={`url(#${k.id}hood)`}>
          <rect x="40" y="0" width="120" height="44" fill="#000" opacity=".12" />
          <path d="M66 22 C84 4 116 4 134 22" fill="none" stroke="#fff" strokeWidth="9" strokeLinecap="round" filter={u('b3')} {...hi(0.7)} />
          <rect x="40" y="0" width="120" height="44" filter={u('t')} opacity={k.grain} />
        </g>
        <path d="M60 40 C68 30 132 30 140 40" fill="none" stroke="#000" strokeOpacity=".22" strokeWidth="2" filter={u('b1')} />
        <path d="M64 38 C72 21 128 21 136 38 C124 54 76 54 64 38 Z" fill={fill} />
        <path d="M64 38 C72 21 128 21 136 38 C124 54 76 54 64 38 Z" fill={u('back')} />
      </>}

      {/* the garment */}
      <g clipPath={u('c')}>
        <path d={BODY} fill={fill} />
        <rect x="0" y="0" width="200" height="220" fill={u('v')} />
        <rect x="0" y="0" width="200" height="220" fill={u('h')} />
        <ellipse cx="86" cy="80" rx="64" ry="56" fill={u('r')} {...hi(0.6)} />
        <path d={SLEEVE} fill={u('hl')} />
        <g transform="translate(200 0) scale(-1 1)"><path d={SLEEVE} fill={u('hr')} /></g>

        {!back && !jacket && <Print k={k} x={100} y={98} s={0.9} />}
        {!back && jacket && <Print k={k} x={129} y={76} s={0.55} />}
        {back && jacket && <Print k={k} x={100} y={92} s={1.4} />}

        {/* the stripe down each jacket sleeve */}
        {jacket && <>
          <path d="M37 50 C31 74 27 108 24 150" fill="none" stroke={accent} strokeWidth="3.2" />
          <path d="M163 50 C169 74 173 108 176 150" fill="none" stroke={accent} strokeWidth="3.2" />
        </>}

        {/* ribbed cuffs and hem band */}
        <path d={CUFF} fill={fill} /><path d={CUFF} fill="#000" opacity=".14" /><path d={CUFF} fill={rib} />
        <g transform="translate(200 0) scale(-1 1)"><path d={CUFF} fill={fill} /><path d={CUFF} fill="#000" opacity=".2" /><path d={CUFF} fill={rib} /></g>
        <path d={HEMBAND} fill={fill} /><path d={HEMBAND} fill="#000" opacity=".16" /><path d={HEMBAND} fill={rib} />

        {/* hoodie: kangaroo pocket, a raised panel with a shadow along its slanted openings */}
        {!jacket && !back && <>
          <path d={POCKET} fill="#000" opacity=".1" />
          <path d="M72 134 Q100 130 128 134" fill="none" stroke="#fff" strokeWidth="1.6" {...hi(0.7)} />
          <g fill="none" strokeLinecap="round" filter={u('b1')}>
            <path d="M72 135 L61 178" stroke="#000" strokeOpacity=".4" strokeWidth="2.2" />
            <path d="M128 135 L139 178" stroke="#000" strokeOpacity=".5" strokeWidth="2.2" />
            <path d="M62 185 Q100 188 138 185" stroke="#000" strokeOpacity=".2" strokeWidth="3" />
          </g>
        </>}

        {/* jacket: the zip tape and slanted side pockets (front); a centre back seam (back) */}
        {jacket && !back && <>
          <rect x="97" y="40" width="6" height="152" fill="#000" opacity=".16" />
          <path d="M100 40 V192" stroke="#d6d9dd" strokeWidth="1.6" strokeDasharray="1 1.2" opacity=".85" />
          <path d="M97 40 V192 M103 40 V192" stroke="#000" strokeOpacity=".3" strokeWidth=".6" />
          <g fill="none" strokeLinecap="round" filter={u('b1')}>
            <path d="M63 132 L69 172" stroke="#000" strokeOpacity=".5" strokeWidth="2.4" />
            <path d="M137 132 L131 172" stroke="#000" strokeOpacity=".55" strokeWidth="2.4" />
          </g>
          <path d="M64.6 132 L70.6 172 M135.4 132 L129.4 172" stroke="#fff" strokeWidth="1" strokeLinecap="round" fill="none" {...hi(0.6)} />
        </>}
        {jacket && back && <path d="M100 44 V192" stroke="#000" strokeOpacity=".22" strokeWidth=".8" />}

        {/* folds */}
        <g fill="none" strokeLinecap="round" filter={u('b')}>
          <path d="M50 108 C50 130 50 150 48 162" stroke="#000" strokeOpacity=".24" strokeWidth="4" />
          <path d="M150 108 C150 130 150 150 152 162" stroke="#000" strokeOpacity=".3" strokeWidth="4" />
          <path d="M27 118 C34 123 42 122 49 117" stroke="#000" strokeOpacity=".14" strokeWidth="4" />
          <path d="M173 118 C166 123 158 122 151 117" stroke="#000" strokeOpacity=".2" strokeWidth="4" />
          <path d="M24 142 C32 146 42 146 49 141" stroke="#000" strokeOpacity=".22" strokeWidth="4" />
          <path d="M176 142 C168 146 158 146 151 141" stroke="#000" strokeOpacity=".28" strokeWidth="4" />
          <path d="M60 100 C64 114 72 124 84 129" stroke="#000" strokeOpacity=".1" strokeWidth="5" />
        </g>
        <g fill="none" strokeLinecap="round" stroke="#fff">
          <path d="M33 64 C30 84 27 108 25 140" strokeWidth="5" filter={u('b')} {...hi(0.5)} />
          <path d="M62 100 C65 112 72 120 82 125" strokeWidth="4" filter={u('b')} {...hi(0.38)} />
          <path d="M68 150 C68 160 68 172 69 183" strokeWidth="9" filter={u('b3')} {...hi(0.3)} />
        </g>
        <rect x="46" y="196" width="108" height="12" fill="#000" opacity=".08" />
        <Grain k={k} />
      </g>

      {/* hoodie from the back: the hood lies flat across the shoulders, with its centre seam */}
      {!jacket && back && <>
        <path d="M66 40 C72 64 128 64 134 40" fill="none" stroke="#000" strokeOpacity=".3" strokeWidth="5" filter={u('b1')} transform="translate(0 1.5)" />
        <path d={HOOD} fill={fill} />
        <g clipPath={`url(#${k.id}hood)`}>
          <rect x="40" y="0" width="120" height="70" fill="#000" opacity=".1" />
          <path d="M70 22 C86 8 114 8 130 22" fill="none" stroke="#fff" strokeWidth="9" strokeLinecap="round" filter={u('b3')} {...hi(0.7)} />
          <path d="M100 6 V66" stroke="#000" strokeOpacity=".28" strokeWidth="1" />
          <rect x="40" y="0" width="120" height="70" filter={u('t')} opacity={k.grain} />
        </g>
        <path d={HOOD} fill="none" stroke="#000" strokeOpacity=".28" strokeWidth=".8" />
        <path d="M70 36 C74 58 126 58 130 36" fill="none" stroke={stitch} strokeWidth=".7" strokeDasharray="1.8 1.5" />
      </>}

      {/* hoodie, front: the hood's front edge, eyelets and drawstrings */}
      {!jacket && !back && <>
        <path d="M70 34 C78 52 122 52 130 34" fill="none" stroke="#000" strokeOpacity=".3" strokeWidth="4.4" strokeLinecap="round" transform="translate(0 1)" filter={u('b1')} />
        <path d="M70 34 C78 52 122 52 130 34" fill="none" stroke={fill} strokeWidth="3.6" strokeLinecap="round" />
        <path d="M70 34 C78 52 122 52 130 34" fill="none" stroke="#000" strokeOpacity=".1" strokeWidth="3.6" strokeLinecap="round" />
        <path d="M71 36.6 C79 54 121 54 129 36.6" fill="none" stroke={stitch} strokeWidth=".7" strokeDasharray="1.8 1.5" />
        <circle cx="91.5" cy="47.5" r="1.9" fill="#000" opacity=".45" /><circle cx="108.5" cy="47.5" r="1.9" fill="#000" opacity=".45" />
        <g fill="none" strokeLinecap="round">
          <path d="M91.5 48 C91 60 89.5 74 89 90" stroke="#000" strokeOpacity=".3" strokeWidth="3.4" transform="translate(.7 .8)" />
          <path d="M108.5 48 C109 60 110.5 76 111 92" stroke="#000" strokeOpacity=".3" strokeWidth="3.4" transform="translate(.7 .8)" />
          <path d="M91.5 48 C91 60 89.5 74 89 90" stroke="#f1ede4" strokeWidth="2.4" />
          <path d="M108.5 48 C109 60 110.5 76 111 92" stroke="#f1ede4" strokeWidth="2.4" />
        </g>
        <rect x="87.4" y="88.5" width="3.2" height="6" rx="1.2" fill="#2b2f36" /><rect x="109.4" y="90.5" width="3.2" height="6" rx="1.2" fill="#2b2f36" />
      </>}

      {/* jacket: the stand collar and the zip pull */}
      {jacket && <>
        <path d={COLLAR} fill="#000" opacity=".22" filter={u('b1')} transform="translate(0 1.6)" />
        <path d={COLLAR} fill={fill} />
        <path d={COLLAR} fill="#000" opacity=".1" />
        <path d={COLLAR} fill={rib} opacity=".7" />
        <path d="M68 33 C76 21 124 21 132 33" fill="none" stroke="#fff" strokeWidth="1.2" strokeLinecap="round" {...hi(0.8)} />
        <path d="M67 40 C75 26 125 26 133 40" fill="none" stroke={stitch} strokeWidth=".7" strokeDasharray="1.8 1.5" />
        {!back && <>
          <path d="M100 22 V46" stroke="#000" strokeOpacity=".4" strokeWidth="1.2" />
          <rect x="98" y="38" width="4" height="10" rx="1.6" fill="#000" opacity=".3" transform="translate(.5 .7)" />
          <rect x="98" y="38" width="4" height="10" rx="1.6" fill="#cfd3d8" />
          <circle cx="100" cy="44.4" r=".9" fill="#7c828a" />
        </>}
      </>}

      {/* stitching */}
      <g fill="none" stroke={stitch} strokeWidth=".8" strokeDasharray="2.2 1.8">
        <path d="M54 191 Q100 195 146 191" />
        <path d="M24 148.6 L48.6 150.6" /><path d="M176 148.6 L151.4 150.6" />
        {!jacket && !back && <path d="M73 136 Q100 132.4 127 136 L137 177 L63 177 Z" strokeOpacity=".7" />}
      </g>
    </Svg>
  );
}

/* ---------------------------------------------------------------- Tank / vest */

function TankArt({ color, label, top, view = 'front' }: { color: string; label: string; top?: boolean; view?: View }) {
  const k = useKit(color);
  const { fill, dark, u, stitch, hi } = k;
  const back = view === 'back';
  const detail = view === 'detail';
  const BODY0 = 'M72 12 C71 38 60 56 52 70 C50 78 54 88 58 98 C57 132 57 170 58 198 Q58 205 65 205 Q100 208.5 135 205 Q142 205 142 198 C143 170 143 132 142 98 C146 88 150 78 148 70 C140 56 129 38 128 12 L118 12 C116 46 84 46 82 12 Z';
  const BODY = back ? BODY0.replace('C116 46 84 46 82 12 Z', 'C116 22 84 22 82 12 Z') : BODY0;
  const ARM = 'M72 12 C71 38 60 56 52 70 C50 78 54 88 58 98';
  const NECK = back ? 'M82 12 C84 22 116 22 118 12' : 'M82 12 C84 46 116 46 118 12';
  return (
    <Svg k={k} label={label} top={top} {...viewBox(view, 'tank')}>
      <Defs k={k} clip={BODY} seed={8} />
      {!detail && <Floor k={k} y={210.5} rx={66} />}
      {/* the back of the garment, seen through the scoop neck */}
      {!back && <>
        <path d="M82 12 C86 24 114 24 118 12 C116 46 84 46 82 12 Z" fill={fill} />
        <path d="M82 12 C86 24 114 24 118 12 C116 46 84 46 82 12 Z" fill={u('back')} />
      </>}
      <g clipPath={u('c')}>
        <path d={BODY} fill={fill} />
        <rect x="0" y="0" width="200" height="220" fill={u('v')} />
        <rect x="0" y="0" width="200" height="220" fill={u('h')} />
        <ellipse cx="88" cy="74" rx="56" ry="56" fill={u('r')} {...hi(0.62)} />
        {!back && <Print k={k} x={100} y={92} s={1} />}
        <g fill="none" strokeLinecap="round" filter={u('b')}>
          <path d="M60 104 C62 116 70 126 82 132" stroke="#000" strokeOpacity=".14" strokeWidth="5" />
          <path d="M140 104 C138 116 130 126 118 132" stroke="#000" strokeOpacity=".2" strokeWidth="5" />
          <path d="M70 178 C88 183 112 183 130 178" stroke="#000" strokeOpacity=".06" strokeWidth="8" />
        </g>
        <g fill="none" strokeLinecap="round" stroke="#fff">
          <path d="M65 108 C67 118 74 126 86 130" strokeWidth="4" filter={u('b')} {...hi(0.4)} />
          <path d="M70 120 C72 146 70 174 72 195" strokeWidth="12" filter={u('b3')} {...hi(0.34)} />
        </g>
        <rect x="50" y="196" width="100" height="12" fill="#000" opacity=".1" />
        <Grain k={k} />
      </g>
      {/* armhole and neck binding, hem stitching */}
      <g fill="none" strokeLinecap="round">
        {[ARM, mirror(ARM)].map((d, i) => <path key={i} d={d} stroke="#000" strokeOpacity=".2" strokeWidth="3.2" transform={`translate(${i ? -1.6 : 1.6} 0)`} />)}
        <path d={NECK} stroke="#000" strokeOpacity=".22" strokeWidth="4.6" filter={u('b1')} transform="translate(0 1.2)" />
        <path d={NECK} stroke={fill} strokeWidth="3.6" />
        <path d={NECK} stroke="#000" strokeOpacity=".14" strokeWidth="3.6" />
        <path d={NECK} stroke="#fff" strokeOpacity={dark ? 0.1 : 0.22} strokeWidth=".9" transform="translate(0 -1.8)" />
      </g>
      <g fill="none" stroke={stitch} strokeWidth=".8" strokeDasharray="2.2 1.8">
        <path d="M74.4 14 C73.4 38 62.4 56 54.4 70.6 C52.6 78 56 87 59.6 96" />
        <path d={mirror('M74.4 14 C73.4 38 62.4 56 54.4 70.6 C52.6 78 56 87 59.6 96')} />
        <path d={back ? 'M84.4 14 C86 21 114 21 115.6 14' : 'M84.4 14 C86.4 43 113.6 43 115.6 14'} />
        <path d="M63 198 Q100 201.8 137 198" />
      </g>
    </Svg>
  );
}

/* ---------------------------------------------------------------- Track pants */

function PantsArt({ color, label, top, view = 'front' }: { color: string; label: string; top?: boolean; view?: View }) {
  const k = useKit(color);
  const { fill, u, stitch, hi } = k;
  const BODY = 'M58 14 L142 14 C146 50 148 110 144 198 Q143 207 135 207 L110 207 Q104 207 103 200 L100 100 L97 200 Q96 207 90 207 L65 207 Q57 207 56 198 C52 110 54 50 58 14 Z';
  const CUFF = 'M56.3 193 L96.7 193 L97 200 Q96 207 90 207 L65 207 Q57 207 56 198 Z';
  const back = view === 'back';
  const detail = view === 'detail';
  const stripe = k.isRed ? '#ffffff' : '#e5232d';
  return (
    <Svg k={k} label={label} top={top} {...viewBox(view, 'pants')}>
      <Defs k={k} clip={BODY} seed={9}>
        <linearGradient id={`${k.id}ph`} x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#000" stopOpacity=".32" /><stop offset=".12" stopColor="#000" stopOpacity="0" /><stop offset=".34" stopColor="#000" stopOpacity=".1" /><stop offset=".5" stopColor="#000" stopOpacity=".34" /><stop offset=".66" stopColor="#000" stopOpacity=".1" /><stop offset=".88" stopColor="#000" stopOpacity="0" /><stop offset="1" stopColor="#000" stopOpacity=".36" /></linearGradient>
      </Defs>
      {!detail && <Floor k={k} y={210.5} rx={66} />}
      <g clipPath={u('c')}>
        <path d={BODY} fill={fill} />
        <rect x="0" y="0" width="200" height="220" fill={u('v')} />
        <rect x="0" y="0" width="200" height="220" fill={u('ph')} />
        <ellipse cx="80" cy="66" rx="60" ry="56" fill={u('r')} {...hi(0.5)} />
        {/* waistband */}
        <rect x="40" y="14" width="120" height="17" fill="#000" opacity=".1" />
        <rect x="40" y="14" width="120" height="3" fill="#fff" {...hi(0.9)} />
        <rect x="40" y="30" width="120" height="2" fill="#000" opacity=".2" />
        {/* side stripes */}
        <path d="M64 34 C61 80 60 140 62 195" stroke={stripe} strokeWidth="3.4" fill="none" opacity=".95" />
        <path d="M136 34 C139 80 140 140 138 195" stroke={stripe} strokeWidth="3.4" fill="none" opacity=".95" />
        {/* knee and thigh folds */}
        <g fill="none" strokeLinecap="round" filter={u('b')}>
          <path d="M64 96 C72 104 86 106 95 101" stroke="#000" strokeOpacity=".13" strokeWidth="5" />
          <path d="M136 96 C128 104 114 106 105 101" stroke="#000" strokeOpacity=".16" strokeWidth="5" />
          <path d="M62 138 C70 145 84 146 94 142" stroke="#000" strokeOpacity=".1" strokeWidth="5" />
          <path d="M138 138 C130 145 116 146 106 142" stroke="#000" strokeOpacity=".13" strokeWidth="5" />
          <path d="M64 182 C72 186 84 186 94 183" stroke="#000" strokeOpacity=".16" strokeWidth="4" />
          <path d="M136 182 C128 186 116 186 106 183" stroke="#000" strokeOpacity=".2" strokeWidth="4" />
        </g>
        <g fill="none" strokeLinecap="round" stroke="#fff">
          <path d="M72 50 C70 90 68 140 70 186" strokeWidth="9" filter={u('b3')} {...hi(0.34)} />
          <path d="M68 100 C75 107 86 109 94 105" strokeWidth="3" filter={u('b')} {...hi(0.35)} />
        </g>
        {/* ankle cuffs */}
        <path d={CUFF} fill={fill} /><path d={CUFF} fill="#000" opacity=".16" /><path d={CUFF} fill={u('rib')} />
        <g transform="translate(200 0) scale(-1 1)"><path d={CUFF} fill={fill} /><path d={CUFF} fill="#000" opacity=".22" /><path d={CUFF} fill={u('rib')} /></g>
        {/* back: the centre seam and one welt pocket with a button */}
        {back && <>
          <path d="M100 32 V100" stroke="#000" strokeOpacity=".22" strokeWidth=".8" />
          <rect x="109" y="44" width="24" height="3.4" rx="1" fill="#000" opacity=".32" />
          <path d="M109 44 H133" stroke="#fff" strokeWidth="1" {...hi(0.7)} />
          <circle cx="121" cy="52" r="1.8" fill="#000" opacity=".3" /><circle cx="121" cy="51.6" r="1.5" fill="#d6d9dd" opacity=".8" />
        </>}
        <Grain k={k} />
      </g>
      {/* waistband stitching, drawstring and eyelets */}
      <g fill="none" stroke={stitch} strokeWidth=".8" strokeDasharray="2.2 1.8">
        <path d="M58 31 L142 31" />
        <path d="M57.6 192.4 L96.8 192.4" /><path d="M142.4 192.4 L103.2 192.4" />
      </g>
      {!back && <>
      <circle cx="90.5" cy="23" r="1.7" fill="#000" opacity=".4" /><circle cx="109.5" cy="23" r="1.7" fill="#000" opacity=".4" />
      <g strokeLinecap="round" fill="none">
        <path d="M90.5 23 C92 33 95 41 95 50" stroke="#000" strokeOpacity=".28" strokeWidth="3.4" transform="translate(.6 .8)" />
        <path d="M109.5 23 C108 33 105 41 105 52" stroke="#000" strokeOpacity=".28" strokeWidth="3.4" transform="translate(.6 .8)" />
        <path d="M90.5 23 C92 33 95 41 95 50" stroke="#f3f1ec" strokeWidth="2.4" />
        <path d="M109.5 23 C108 33 105 41 105 52" stroke="#f3f1ec" strokeWidth="2.4" />
      </g>
      <rect x="93.4" y="49" width="3.2" height="6" rx="1.2" fill="#2b2f36" /><rect x="103.4" y="51" width="3.2" height="6" rx="1.2" fill="#2b2f36" />
      </>}
    </Svg>
  );
}

/* ---------------------------------------------------------------- Public API */

type ArtProps = { color?: string; label?: string; top?: boolean; view?: View };

/** Short-sleeve T-shirt. `top` pins the drawing to the top of a tall box (the product page tile is as tall as the details column); `view` is front, back, or a close-up detail. */
export function PlaceholderTee({ color = 'Red', label, top, view }: ArtProps) {
  return <TeeFamily kind="regular" color={color} label={label || 'T-shirt'} top={top} view={view} />;
}
export function PlaceholderOversize({ color = 'Black', label, top, view }: ArtProps) {
  return <TeeFamily kind="oversize" color={color} label={label || 'Oversize T-shirt'} top={top} view={view} />;
}
export function PlaceholderPolo({ color = 'Navy', label, top, view }: ArtProps) {
  return <TeeFamily kind="polo" color={color} label={label || 'Polo T-shirt'} top={top} view={view} />;
}
/** The sporty tee: raglan sleeves and collar in a contrasting colour. */
export function PlaceholderActive({ color = 'Black', label, top, view }: ArtProps) {
  return <TeeFamily kind="active" color={color} label={label || 'Active T-shirt'} top={top} view={view} />;
}
export function PlaceholderHoodie({ color = 'Grey', label, top, view }: ArtProps) {
  return <OuterArt kind="hoodie" color={color} label={label || 'Hoodie'} top={top} view={view} />;
}
export function PlaceholderJacket({ color = 'Black', label, top, view }: ArtProps) {
  return <OuterArt kind="jacket" color={color} label={label || 'Jacket'} top={top} view={view} />;
}
export function PlaceholderTank({ color = 'White', label, top, view }: ArtProps) {
  return <TankArt color={color} label={label || 'Tank top'} top={top} view={view} />;
}
export function PlaceholderPants({ color = 'Black', label, top, view }: ArtProps) {
  return <PantsArt color={color} label={label || 'Track pants'} top={top} view={view} />;
}

export type Garment = 'tee' | 'oversize' | 'polo' | 'active' | 'hoodie' | 'jacket' | 'tank' | 'shorts' | 'pants';

/** Which drawing represents a product, from its category and name. Anything unrecognised is a plain tee (upper body) or shorts (lower body). */
export function garmentFor(p: { name?: string | null; categoryName?: string | null; categorySlug?: string | null; bodyPart?: string | null }): Garment {
  const t = [p.name, p.categoryName, p.categorySlug].filter(Boolean).join(' ').toLowerCase();
  if (p.bodyPart !== 'lower' && /jacket|zip/.test(t)) return 'jacket'; // a "Track Jacket" is not pants
  if (p.bodyPart === 'lower' || p.categorySlug === 'tracks' || /\b(shorts?|track ?pants?|joggers?|pants?|trousers?|pyjamas?)\b/.test(t)) {
    return /short/.test(t) ? 'shorts' : /track|jogger|pant|trouser|pyjama/.test(t) ? 'pants' : 'shorts';
  }
  if (/hood|sweat/.test(t)) return 'hoodie';
  if (/polo/.test(t)) return 'polo';
  if (/tank|vest|sleeveless|stringer|singlet/.test(t)) return 'tank';
  if (/oversize|over-size|drop|boxy/.test(t)) return 'oversize';
  if (/active|sport|raglan|gym|dry-?fit/.test(t)) return 'active';
  return 'tee';
}

/** Draws the garment for a product (or any `kind`). */
export function ProductArt({ kind, ...rest }: ArtProps & { kind: Garment }) {
  switch (kind) {
    case 'oversize': return <PlaceholderOversize {...rest} />;
    case 'polo': return <PlaceholderPolo {...rest} />;
    case 'active': return <PlaceholderActive {...rest} />;
    case 'hoodie': return <PlaceholderHoodie {...rest} />;
    case 'jacket': return <PlaceholderJacket {...rest} />;
    case 'tank': return <PlaceholderTank {...rest} />;
    case 'pants': return <PlaceholderPants {...rest} />;
    case 'shorts': return <PlaceholderShorts {...rest} />;
    default: return <PlaceholderTee {...rest} />;
  }
}

/** Shorts, front view, for lower-body placeholders. `top` pins the drawing to the top of a tall box (the product page tile is as tall as the details column). */
export function PlaceholderShorts({ color = 'Black', label, top, view = 'front' }: ArtProps) {
  const fill = swatch(color);
  const L = lum(fill);
  const stitch = L > 0.6 ? 'rgba(0,0,0,.22)' : 'rgba(255,255,255,.34)';
  const stripe = fill.toLowerCase() === '#e5232d' ? '#ffffff' : '#e5232d';
  const id = 's' + useId().replace(/:/g, '');
  const u = (n: string) => `url(#${id}${n})`;
  const back = view === 'back';
  const detail = view === 'detail';
  const BODY = 'M45 34 L155 34 L167 146 Q168 155 159 155 L113 155 Q107 155 106 148 L100 104 L94 148 Q93 155 87 155 L41 155 Q32 155 33 146 Z';
  return (
    <svg viewBox={detail ? DETAIL.shorts : '0 0 200 200'} className="h-full w-full" preserveAspectRatio={detail ? 'xMidYMid slice' : top ? 'xMidYMin meet' : undefined} role="img" aria-label={label || 'Shorts'}>
      <defs>
        <clipPath id={`${id}c`}><path d={BODY} /></clipPath>
        <linearGradient id={`${id}v`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fff" stopOpacity=".2" /><stop offset=".4" stopColor="#fff" stopOpacity=".02" /><stop offset="1" stopColor="#000" stopOpacity=".24" /></linearGradient>
        <linearGradient id={`${id}h`} x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#000" stopOpacity=".3" /><stop offset=".16" stopColor="#000" stopOpacity="0" /><stop offset=".42" stopColor="#000" stopOpacity=".12" /><stop offset=".5" stopColor="#000" stopOpacity=".3" /><stop offset=".58" stopColor="#000" stopOpacity=".12" /><stop offset=".84" stopColor="#000" stopOpacity="0" /><stop offset="1" stopColor="#000" stopOpacity=".32" /></linearGradient>
        <filter id={`${id}b`} filterUnits="userSpaceOnUse" x="-20" y="-20" width="240" height="260"><feGaussianBlur stdDeviation="1.6" /></filter>
        <filter id={`${id}s`} x="-30%" y="-100%" width="160%" height="300%"><feGaussianBlur stdDeviation="4.5" /></filter>
        <filter id={`${id}t`} x="0" y="0" width="100%" height="100%">
          <feTurbulence type="fractalNoise" baseFrequency="1.15" numOctaves="2" seed="7" result="g" />
          <feColorMatrix in="g" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 .7 -.22" result="ga" />
          <feTurbulence type="fractalNoise" baseFrequency="0.5 0.05" numOctaves="2" seed="3" result="s" />
          <feColorMatrix in="s" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 .9 -.3" result="sa" />
          <feComposite in="ga" in2="sa" operator="arithmetic" k1="0" k2=".7" k3=".55" k4="0" />
        </filter>
      </defs>

      {!detail && <>
        <ellipse cx="100" cy="164" rx="74" ry="6" fill="#000" opacity=".2" filter={u('s')} />
        <ellipse cx="100" cy="156.6" rx="58" ry="2.4" fill="#000" opacity=".32" filter={u('b')} />
      </>}
      <path d={BODY} fill={fill} />
      <g clipPath={u('c')}>
        <rect x="0" y="0" width="200" height="200" fill={u('v')} />
        <rect x="0" y="0" width="200" height="200" fill={u('h')} />
        <g filter={u('b')} fill="none" strokeLinecap="round">
          <path d="M52 76 C66 86 82 88 92 84" stroke="#000" strokeOpacity=".11" strokeWidth="6" />
          <path d="M148 76 C134 86 118 88 108 84" stroke="#000" strokeOpacity=".13" strokeWidth="6" />
          <path d="M46 110 C48 126 46 140 48 150" stroke="#fff" strokeOpacity=".13" strokeWidth="5" />
          <path d="M154 110 C152 126 154 140 152 150" stroke="#000" strokeOpacity=".12" strokeWidth="5" />
          <path d="M70 120 C78 128 84 128 90 124" stroke="#000" strokeOpacity=".09" strokeWidth="5" />
        </g>
        {/* waistband */}
        <rect x="40" y="34" width="120" height="16" fill="#000" opacity=".1" />
        <rect x="40" y="34" width="120" height="3" fill="#fff" opacity=".14" />
        <rect x="40" y="49" width="120" height="2" fill="#000" opacity=".16" />
        {/* hem depth */}
        <rect x="30" y="146" width="140" height="10" fill="#000" opacity=".08" />
        {/* side stripes */}
        <path d="M50 52 L40 144" stroke={stripe} strokeWidth="3.2" opacity=".95" />
        <path d="M150 52 L160 144" stroke={stripe} strokeWidth="3.2" opacity=".95" />
        {/* back: the centre seam and two patch pockets */}
        {back && <>
          <path d="M100 52 V104" stroke="#000" strokeOpacity=".22" strokeWidth=".8" />
          {['M60 64 L90 64 L88 92 Q75 98 62 92 Z', 'M110 64 L140 64 L138 92 Q125 98 112 92 Z'].map((d, i) => (
            <g key={i}><path d={d} fill="#000" opacity=".08" /><path d={d} fill="none" stroke="#000" strokeOpacity=".3" strokeWidth=".8" /><path d={d} fill="none" stroke={stitch} strokeWidth=".7" strokeDasharray="1.8 1.5" transform="translate(0 2.2) scale(1 .94)" /></g>
          ))}
        </>}
        <rect x="0" y="0" width="200" height="200" filter={u('t')} opacity={L > 0.6 ? 0.1 : L > 0.35 ? 0.17 : 0.26} />
      </g>

      {/* waistband ribbing and stitching */}
      <g stroke={stitch} strokeWidth=".8" fill="none">
        <path d="M45 50 L155 50" strokeDasharray="2.2 1.8" />
        <path d="M43 142 L38 150 M157 142 L162 150" opacity="0" />
        <path d="M37 150.5 L88 150.5 M112 150.5 L163 150.5" strokeDasharray="2.2 1.8" />
      </g>
      {/* drawstring (front only) */}
      {!back && <><g strokeLinecap="round" fill="none">
        <path d="M100 44 C93 44 90 49 91 55 L89 70" stroke="#000" strokeOpacity=".28" strokeWidth="3.4" />
        <path d="M100 44 C107 44 110 49 109 55 L111 70" stroke="#000" strokeOpacity=".28" strokeWidth="3.4" />
        <path d="M100 43 C93 43 90 48 91 54 L89 69" stroke="#f3f1ec" strokeWidth="2.4" />
        <path d="M100 43 C107 43 110 48 109 54 L111 69" stroke="#f3f1ec" strokeWidth="2.4" />
      </g>
      <circle cx="89" cy="70.5" r="1.7" fill="#f3f1ec" /><circle cx="111" cy="70.5" r="1.7" fill="#f3f1ec" /></>}
    </svg>
  );
}
