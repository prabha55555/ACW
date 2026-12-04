// Swatches for the colour names used in the catalogue (fallback: grey).
const MAP: Record<string, string> = {
  black: '#0b0f0f', white: '#f7f7f5', red: '#e5232d', navy: '#14213d', 'navy blue': '#14213d', blue: '#1f5fd6',
  'royal blue': '#2349c9', sky: '#6cc3f2', 'sky blue': '#6cc3f2', green: '#1e9b57', 'bottle green': '#0e5a3a',
  yellow: '#f5c518', orange: '#f47b20', maroon: '#7a1425', grey: '#8a9090', gray: '#8a9090', 'melange grey': '#aab0b0',
  pink: '#f06fa0', purple: '#6b3fa0', brown: '#6b4428', beige: '#d9c6a5', 'off white': '#efe9de', teal: '#117a7a',
};
export const swatch = (name: string) => MAP[name.trim().toLowerCase()] || '#9aa0a0';
