import { useEffect, useState } from 'react';

/** True only for a mouse/trackpad user who has NOT asked for reduced motion. Gates tilt, cursor, magnetic effects. */
export function useFinePointer(): boolean {
  const [v, setV] = useState(false);
  useEffect(() => {
    const m = window.matchMedia('(hover: hover) and (pointer: fine)');
    const r = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => setV(m.matches && !r.matches);
    update();
    m.addEventListener('change', update); r.addEventListener('change', update);
    return () => { m.removeEventListener('change', update); r.removeEventListener('change', update); };
  }, []);
  return v;
}
