# Aureson Apparels: design system

This file records the design tokens the site uses, so every page is built from the same values. The source of truth is `tailwind.config.js` and `src/index.css`.

**Elevated pass (Dec 2026).** The default Fresh Pastel look was refined with colours, gradients, shadows and radii only. No size, spacing, border width or type metric was changed: every element on 15 pages, at 1440px and 390px, was measured before and after and stayed in the same place. The one exception is the Custom T-Shirts "how it works" panel, which was invisible (zero width) and now fills its column. The refinements are listed under "Depth" below.

## Colour

Pastel light theme. Text is always the ink tones; red is reserved for actions and accents.

| Role | Token | Value |
| --- | --- | --- |
| Primary action, accent | `brand-500` (hover `brand-600`) | `#e5232d` (`#c91a24`) |
| Brand tints | `brand-50` to `brand-900` | `#fff1f1` to `#5e0b11` |
| Text | `ink` (default), `ink-700` to `ink-400` | `#161a20`, `#262c34`, `#363d46`, `#4c5561`, `#626b78` |
| Page ground | `pearl` (`bg-pearl`) | `#fdfaf6` (the body paints `#fcfaf7` with soft mint, peach and lilac glows) |
| Soft surfaces | `cement-50` to `cement-500` | `#fffdfb` to `#d6c3b1` |
| Section tints | `mint`, `peach`, `lilac`, `sky`, `butter` (50 to 300) | pale tints of each hue |
| Page background texture | `body` radial gradients | grey, plus a faint red glow (set in `index.css`) |

Contrast: all running text uses `ink` or `ink-500` and above on the pastel surfaces.

## Typography

| Role | Family | Where |
| --- | --- | --- |
| Display and headings | Geist (fallback system-ui) | `font-display`, `.h-display` |
| Body and UI | Geist (fallback system-ui) | `font-sans` (default body) |

One family, one request (`index.html`, variable weights 400 to 800, `display=swap`). Geist is a modern geometric grotesk: cleaner and lighter in feel than the earlier Sora (heavy, rounded) and than Inter Tight (which read as a generic bold Helvetica). It covers the rupee sign and the punctuation the site uses. Tracking is em-based so every size tightens in proportion: `.h-display`, `h1` and `h2` at -0.028em, the hero title at -0.034em, other display text at -0.014em, body text untouched. Paragraphs use `text-wrap: pretty` so lines do not end on a single orphan word. Keep headings at 600 to 700; 800 looks heavy in Geist.

The optional Bento (Geist plus Geist Mono) and Sport (Anton plus Inter) looks load only their extra fonts when selected (`src/lib/theme.ts`), so the default site does not download fonts it never shows.

Scale (Tailwind defaults, with one change):

- `text-xs` is 13px with a 20px line height. The smallest text on the site is 13px.
- Page titles: `text-4xl` on phones, `text-5xl` from `sm`. Hero: `clamp(2.4rem, 6.4vw, 5.6rem)`.
- Section titles: `text-3xl` to `text-4xl`.
- `.h-display` adds bold weight, tight tracking and balanced line wrapping.
- `.eyebrow` is a small uppercase red label with a short rule before it.

## Spacing and layout

- Base unit: Tailwind's 4px scale.
- `.container-x`: centred, `max-w-7xl`, horizontal padding 16px, 24px from `sm`, 32px from `lg`.
- `.section`: vertical padding 56px, 96px from `sm`.

## Breakpoints

Tailwind defaults: `sm` 640px, `md` 768px, `lg` 1024px, `xl` 1280px, `2xl` 1536px. Layouts are checked at 390px (phone) and 1440px (desktop).

## Radius

| Use | Class |
| --- | --- |
| Buttons, chips, pills | `rounded-full` |
| Header bar, small blocks | `rounded-md` |
| Menus, small cards | `rounded-2xl` |
| Product and feature cards | `rounded-3xl` (`.gloss-card`) |
| Hero and large panels | `rounded-[2rem]` to `rounded-[2.5rem]` |

## Shadows and depth

A hairline edge plus three levels of soft, layered shadow (variables in `:root` of `src/index.css`):

| Token | Use |
| --- | --- |
| `--e-line`, `--e-line-2` | 1px edges at rest and on hover (`rgba(22,26,32,.07 / .13)`) |
| `--e-sh-1` | Resting cards and panels |
| `--e-sh-2` | Raised panels (the newsletter card) |
| `--e-sh-3`, `--sh-lift` | Hover lift, menus, the drawer, the hero tile |
| `--e-red-glow`, `--sh-red` | Red buttons and badges |

- `.glass`: white at 88%, 1px hairline, `--e-sh-1`, 18px radius. No blur, except the header pill and menus.
- Header pill (`.island`): white at 80%, 16px blur with saturation, hairline ring and a deeper shadow once the page scrolls.
- Mint product and category tiles carry a soft spotlight behind the garment and a gentle tint at the floor (`background-image` on `.bg-mint-100`).
- The announcement bar is deep charcoal with white text and a light sweep (off for reduced motion).
- Footer: the lilac band fades in from the page, with a hairline at its top edge.

## Buttons

Base `.btn`: pill shape, 14px semibold, 12px by 24px padding, a press-in scale of 0.96, and a 0.4s ease. Edges and depth use inset shadows, never borders, so button sizes do not change.

| Variant | Class | Use |
| --- | --- | --- |
| Primary (red) | `.btn btn-primary` | Main action on a screen: red gradient with a top light, a soft glow, and a light sweep on hover |
| Ghost (lilac) | `.btn btn-ghost` | Secondary action: lilac gradient with an inset hairline |
| Dark | `.btn btn-dark` | "Buy now", active filters and tabs, admin and staff actions: charcoal gradient, white text |
| Small | add `.btn-sm` | Header and inline actions |

Disabled: 50% opacity, no pointer.

## Inputs

`.field`: white, 12px radius, 1px border (darker on hover). On focus the border turns brand red and a 4px soft red ring appears.

## Cards

- `.gloss-card`: product and feature card. White, 18px radius, hairline edge and `--e-sh-1` at rest; lifts 5px with `--e-sh-3` on hover and the photo zooms slightly.
- `.glass`: overlays and menus.

## Focus and hover

- Focus: 2px red outline, 3px offset, on every interactive element (`:focus-visible` in `index.css`).
- Hover on cards: lift and sheen (`.gloss-card`).

## Motion

Easing tokens: `--ease` `cubic-bezier(.22,1,.36,1)` for entrances, `--snap` `cubic-bezier(.76,0,.24,1)` for route changes.

- Page titles and hero words rise in one by one (`SplitWords`).
- Sections fade up as they enter view (`Reveal`, `Stagger`).
- Route changes: a silver curtain with a red leading edge wipes across (`PageChrome`).
- Reduced motion: `MotionConfig reducedMotion="user"` in `main.tsx` removes Framer Motion transforms and keeps opacity. In `index.css` the CSS transition and animation durations drop to near zero under `prefers-reduced-motion: reduce`.

## Product artwork (until real photos are uploaded)

`src/lib/placeholder.tsx` draws nine garments, each as a ghost-mannequin product shot: tee, oversize (drop-shoulder) tee, polo (folded collar, three-button placket), sporty raglan tee (contrast sleeves and collar), hoodie (hood with lining, drawstrings, kangaroo pocket, ribbed cuffs and hem), zip jacket (stand collar, centre zip, side pockets, sleeve stripes), tank/vest, shorts and track pants. Each also has a back view (neck label; a big back print on the oversize tee; the hood lying flat; patch pockets on the shorts) and a close-up crop of the collar, print and stitching (`view="back"` / `view="detail"` on `ProductArt`). On a product page without photos, `ReferenceGallery` shows these as Front / Back / Detail / Colours thumbnails down the left edge of the tile, with a "Reference image" chip. The home page has a "Shop by garment" row (`ShopByGarment`): one tile per category, using the category photo from Admin when set. `garmentFor()` picks one from a product's category and name (Hoodies and Jackets: hoodie; Polo and Dry-fit Polos: polo; Tank Tops, Stringers and Vests: tank; Oversize: oversize; Track Pants: pants; Shorts: shorts; anything else: tee), and `ProductArt` draws it on product cards, the product page and the cart. The home banner shows a fanned lineup of the range (`src/components/BannerArt.tsx`) until the first banner is uploaded, and the Upper Body and Lower Body tiles show two garments leaning together. All of it is placeholder art: uploading photos replaces it. The common drawing rules: a natural silhouette, sleeves and collar shaded as tubes, a ribbed collar band with the inner back neck and a care label, stitched hems, soft folds falling from the armpits, a knit grain with faint vertical wale streaks (over the chest print too), and a two-part floor shadow. Light comes from the upper left; highlights use `mix-blend-mode: soft-light` so a red shirt stays a rich red instead of washing out pink, and very dark shirts get a gentle rim light instead. Blur filters use `filterUnits="userSpaceOnUse"` because a thin vertical path would otherwise clip its own blur into a hard stripe, and a blend mode only works against the fabric when the filter is on the element itself, not on a wrapping group. Same props and drawing boxes as the old flat icons, so nothing around them moves. The chest mark is red on every colour except red, where it turns white. On the home hero the artwork stands on a soft pedestal disc with halo rings (`.hero-stage`), and each product card has a lighter disc behind the garment; both are scoped to the default look and a real photo covers them. Real photos replace this automatically. The in-code 3D cut-out is off (see `FEATURES` in `src/lib/config.ts`); an uploaded `.glb` still gets the real 3D viewer.

The empty home banner (before the first banner is uploaded) is a deep-charcoal panel with a red glow and faint sport stripes.

## Images

- Product cards use a fixed 4:5 frame (`aspect-[4/5]`), so the layout does not jump when a photo loads.
- Product photos are shown with `object-cover`.

## Themes

Two looks use the same pages, copy, routes and logic. Only tokens and surfaces change.

- **Fresh Pastel** (default, the approved look). Tokens are defined on `:root` in `src/index.css`.
- **Bento** (Apple Keynote-inspired alternative). Tokens are redefined under `:root[data-theme="bento"]` in the Bento block at the end of `src/index.css`.

Choosing the look:

- `VITE_THEME=pastel` or `VITE_THEME=bento` at build time (default `pastel`). Read in `src/lib/theme.ts`.
- `?theme=pastel` or `?theme=bento` in the URL overrides it for one visit, for review.

Reverting to Fresh Pastel: set `VITE_THEME=pastel` and redeploy. To remove Bento completely, delete the Bento block (everything from the `BENTO THEME` comment to the end of the file). The Bento rules only match under `data-theme="bento"`, so they do nothing under Fresh Pastel.

Bento rules:

- Palette: red `#E31E26` (actions, accents), ink `#050808` (text, the one black tile), ground `#F5F5F7`, tiles `#FFFFFF`, grey `#8A8A90`. Tints are neutral greys; no gradients, no glass, no blur.
- Contrast: `#8A8A90` on `#F5F5F7` is below WCAG AA for body text (about 3.3:1). It is used only for field borders and large text. Body secondary text uses `#4B5254` or darker. Small red text uses `#C4171E`.
- Type: Geist for text and headings, Geist Mono for small uppercase labels. No Inter, Space Grotesk or Instrument Serif in this theme.
- Shape: tiles 28px radius, header and glass 20px, buttons pill-shaped. Sections are white tiles on the grey ground; the home hero is one white text tile beside one black product tile.
- Motion: tiles rise in on scroll (opacity and transform only). Reduced-motion turns all of it off.

