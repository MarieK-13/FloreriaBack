const MARGEN_ESCRITORIO = 88;
const MARGEN_MOVIL = 16;

// Al filtrar o paginar la lista se acorta y el navegador recorta el scroll: esto la deja a la vista
export function mantenerEnVista(elemento: Element | null): void {
  if (!elemento || typeof window === 'undefined') return;
  const margen = window.innerWidth >= 900 ? MARGEN_ESCRITORIO : MARGEN_MOVIL;
  const { top } = elemento.getBoundingClientRect();
  if (top >= margen && top <= window.innerHeight * 0.6) return;
  const suave = !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  window.scrollTo({ top: window.scrollY + top - margen, behavior: suave ? 'smooth' : 'auto' });
}
