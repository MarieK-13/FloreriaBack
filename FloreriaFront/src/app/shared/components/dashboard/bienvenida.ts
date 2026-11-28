import { Component, computed, input } from '@angular/core';

@Component({
  selector: 'app-bienvenida',
  template: `
    <section class="fs-welcome">
      <div class="fs-welcome__copy">
        <h2 class="fs-welcome__title">{{ saludo() }}, {{ nombre() }}</h2>
        <p class="fs-welcome__text">{{ mensaje() }}</p>
      </div>
      @if (estado()) {
        <span class="fs-welcome__live">{{ estado() }}</span>
      }
      <ng-content />
      <svg class="fs-welcome__ornament" viewBox="0 0 120 120" aria-hidden="true">
        <g fill="currentColor">
          @for (angulo of petalos; track angulo) {
            <ellipse
              cx="60"
              cy="32"
              rx="14"
              ry="28"
              [attr.transform]="'rotate(' + angulo + ' 60 60)'"
            />
          }
        </g>
        <circle cx="60" cy="60" r="11" fill="#fff" opacity="0.8" />
      </svg>
    </section>
  `,
})
export class Bienvenida {
  readonly nombre = input.required<string>();
  readonly mensaje = input.required<string>();
  readonly estado = input('');
  readonly hora = input(new Date().getHours());

  protected readonly petalos = [0, 60, 120, 180, 240, 300];
  protected readonly saludo = computed(() => {
    const h = this.hora();
    return h < 12 ? 'Buenos días' : h < 19 ? 'Buenas tardes' : 'Buenas noches';
  });
}
