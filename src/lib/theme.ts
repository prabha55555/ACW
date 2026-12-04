/**
 * Visual theme. 'pastel' is the approved Fresh Pastel look (the default). 'bento' is the Apple Keynote-style alternative. 'sport' is the black and signal red look with condensed Anton headings.
 * Both use the same pages, copy and code; only the design tokens in src/index.css differ.
 *   - VITE_THEME=bento in the environment makes Bento the default for every visitor (set it in Vercel; no code change).
 *   - VITE_THEME=sport makes the black and red Sport look the default.
 *   - ?theme=pastel, ?theme=bento or ?theme=sport on any URL shows that look for that visit, for review.
 */
export type Theme = 'pastel' | 'bento' | 'sport';
const THEMES: Theme[] = ['pastel', 'bento', 'sport'];

export function defaultTheme(): Theme {
  const v = import.meta.env.VITE_THEME as string | undefined;
  return v === 'bento' || v === 'sport' ? v : 'pastel';
}

export function currentTheme(): Theme {
  try {
    const q = new URLSearchParams(window.location.search).get('theme') as Theme | null;
    if (q && THEMES.includes(q)) return q;
  } catch { /* no URL access: use the default */ }
  return defaultTheme();
}

/** Fonts the optional looks need. The default look's font (Geist, which Bento also uses) is in index.html; these load only on demand. */
const THEME_FONTS: Partial<Record<Theme, string>> = {
  bento: 'https://fonts.googleapis.com/css2?family=Geist+Mono:wght@400..600&display=swap',
  sport: 'https://fonts.googleapis.com/css2?family=Anton&family=Inter:wght@400;500;600;700&display=swap',
};

export function applyTheme(t: Theme = currentTheme()): void {
  document.documentElement.dataset.theme = t;
  const href = THEME_FONTS[t];
  if (href && !document.querySelector(`link[href="${href}"]`)) {
    const link = document.createElement('link'); link.rel = 'stylesheet'; link.href = href; document.head.appendChild(link);
  }
}

applyTheme();
