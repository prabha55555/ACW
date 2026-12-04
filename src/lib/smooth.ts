import Lenis from 'lenis';

// Inertial smooth scrolling for mouse/trackpad users only. Touch devices keep native momentum scrolling,
// and reduced-motion users get plain scrolling.
let inst: Lenis | null = null;
let raf = 0;

export function startSmooth() {
  if (inst || typeof window === 'undefined') return;
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  if (reduce || !fine) return;
  inst = new Lenis({ lerp: 0.1, smoothWheel: true });
  const loop = (t: number) => { inst?.raf(t); raf = requestAnimationFrame(loop); };
  raf = requestAnimationFrame(loop);
}
export function stopSmooth() { cancelAnimationFrame(raf); inst?.destroy(); inst = null; }
/** Lock page scroll while a drawer or modal is open. */
export function lockScroll(lock: boolean) {
  if (lock) inst?.stop(); else inst?.start();
  document.body.style.overflow = lock ? 'hidden' : '';
}
export function toTop() { if (inst) inst.scrollTo(0, { immediate: true }); else window.scrollTo(0, 0); }
export function scrollToEl(el: HTMLElement, offset = -130) { if (inst) inst.scrollTo(el, { offset }); else el.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
