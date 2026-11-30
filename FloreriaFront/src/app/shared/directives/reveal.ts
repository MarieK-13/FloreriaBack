import { afterNextRender, DestroyRef, Directive, ElementRef, inject, input } from '@angular/core';

export type EfectoReveal = 'subir' | 'rebote' | 'izquierda' | 'derecha';

@Directive({
  selector: '[appReveal]',
})
export class Reveal {
  readonly retraso = input(0, { alias: 'appReveal', transform: (valor: number | string) => Number(valor) || 0 });
  readonly efecto = input<EfectoReveal>('subir', { alias: 'revealEfecto' });

  constructor() {
    const elemento = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    const destroyRef = inject(DestroyRef);

    afterNextRender(() => {
      const sinMovimiento = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
      if (sinMovimiento || typeof IntersectionObserver === 'undefined') return;

      elemento.classList.add('reveal', `reveal--${this.efecto()}`);
      elemento.style.setProperty('--reveal-retraso', `${this.retraso()}ms`);
      const observador = new IntersectionObserver(
        ([entrada]) => {
          if (!entrada?.isIntersecting) return;
          elemento.classList.add('reveal--visible');
          observador.disconnect();
        },
        { threshold: 0.12, rootMargin: '0px 0px -40px 0px' },
      );
      observador.observe(elemento);
      destroyRef.onDestroy(() => observador.disconnect());
    });
  }
}
