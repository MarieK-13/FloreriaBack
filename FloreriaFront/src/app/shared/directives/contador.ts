import { afterNextRender, DestroyRef, Directive, ElementRef, inject, input } from '@angular/core';

const DURACION_MS = 1400;

@Directive({
  selector: '[appContador]',
})
export class Contador {
  readonly texto = input.required<string>({ alias: 'appContador' });

  constructor() {
    const elemento = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    const destroyRef = inject(DestroyRef);

    afterNextRender(() => {
      const original = this.texto();
      elemento.textContent = original;
      const partes = /^(\D*)([\d.,]+)(.*)$/.exec(original);
      const sinMovimiento = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
      if (!partes || sinMovimiento || typeof IntersectionObserver === 'undefined') return;

      const [, prefijo, numero, sufijo] = partes;
      const decimales = numero.includes('.') ? numero.split('.')[1].length : 0;
      const usaMiles = numero.includes(',');
      const objetivo = Number(numero.replace(/,/g, ''));
      const formato = new Intl.NumberFormat('en-US', {
        minimumFractionDigits: decimales,
        maximumFractionDigits: decimales,
        useGrouping: usaMiles,
      });
      const pintar = (valor: number) => (elemento.textContent = `${prefijo}${formato.format(valor)}${sufijo}`);
      let cuadro = 0;

      const observador = new IntersectionObserver(([entrada]) => {
        if (!entrada?.isIntersecting) return;
        observador.disconnect();
        const inicio = performance.now();
        const paso = (ahora: number) => {
          const avance = Math.min((ahora - inicio) / DURACION_MS, 1);
          pintar(objetivo * (1 - Math.pow(1 - avance, 3)));
          if (avance < 1) cuadro = requestAnimationFrame(paso);
        };
        pintar(0);
        cuadro = requestAnimationFrame(paso);
      }, { threshold: 0.6 });

      observador.observe(elemento);
      destroyRef.onDestroy(() => {
        observador.disconnect();
        cancelAnimationFrame(cuadro);
      });
    });
  }
}
