/** @type {import('tailwindcss').Config} */
// Colours, type families, radii and shadows are CSS variables (see src/index.css). Fresh Pastel is the default look;
// the Bento theme redefines the same variables under <html data-theme="bento">. Colour variables hold "R G B" triplets,
// so Tailwind's opacity modifiers (bg-ink/10) keep working.
const c = (name) => `rgb(var(--c-${name}) / <alpha-value>)`;
const scale = (name, keys) => Object.fromEntries(keys.map((k) => [k, c(`${name}-${k}`)]));

export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      // smallest text step is 13px (was 12px): labels and chips stay readable
      fontSize: { xs: ['0.8125rem', { lineHeight: '1.25rem' }] },
      colors: {
        brand: scale('brand', [50, 100, 200, 300, 400, 500, 600, 700, 800, 900]), // signal red (actions and accents)
        ink: { DEFAULT: c('ink'), ...scale('ink', [700, 600, 500, 400]) }, // text tones
        grey: c('grey'), // secondary grey (Bento theme only)
        pearl: { DEFAULT: c('pearl'), ...scale('pearl', [100, 200]) }, // page ground
        cement: scale('cement', [50, 100, 200, 300, 400, 500]), // soft surfaces
        moon: scale('moon', [50, 100, 200, 300, 400, 500]),
        mint: scale('mint', [50, 100, 200, 300]),
        peach: scale('peach', [50, 100, 200, 300]),
        lilac: scale('lilac', [50, 100, 200, 300]),
        sky: scale('sky', [50, 100, 200]),
        butter: scale('butter', [50, 100, 200]),
      },
      fontFamily: {
        display: ['var(--ff-display)'],
        sans: ['var(--ff-sans)'],
        mono: ['var(--ff-mono)'],
      },
      borderRadius: {
        '2xl': 'var(--rad-2xl)',
        '3xl': 'var(--rad-3xl)',
      },
      boxShadow: {
        gloss: 'var(--sh-gloss)',
        lift: 'var(--sh-lift)',
        red: 'var(--sh-red)',
      },
      transitionTimingFunction: { silk: 'cubic-bezier(.22,1,.36,1)', snap: 'cubic-bezier(.76,0,.24,1)' },
    },
  },
  plugins: [],
};
