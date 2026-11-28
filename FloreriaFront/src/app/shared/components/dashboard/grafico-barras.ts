import { Component, computed, input, signal } from '@angular/core';

export interface PuntoGrafico {
  etiqueta: string;
  valor: number;
  titulo: string;
  detalle: string;
}

@Component({
  selector: 'app-grafico-barras',
  template: `
    <div
      class="fs-bars__plot"
      [style.--fs-bars-gap.px]="separacion()"
      [attr.aria-label]="descripcion()"
    >
      @for (punto of puntos(); track punto.etiqueta; let i = $index) {
        <button
          type="button"
          class="fs-bars__col"
          [attr.aria-label]="punto.titulo + ': ' + punto.detalle"
          (mouseenter)="activo.set(i)"
          (mouseleave)="activo.set(null)"
          (focus)="activo.set(i)"
          (blur)="activo.set(null)"
        >
          <span class="fs-bars__track">
            @if (activo() === i) {
              <span
                class="fs-bars__tip"
                [class.fs-bars__tip--fin]="i >= puntos().length - 2"
                role="tooltip"
                >{{ punto.titulo }}<b>{{ punto.detalle }}</b></span
              >
            }
            <span
              class="fs-bars__fill"
              [class.fs-bars__fill--active]="indiceActivo() === i"
              [style.height.%]="altura(punto.valor)"
            ></span>
          </span>
          <span
            class="fs-bars__label"
            [class.fs-bars__label--active]="indiceActivo() === i"
            [class.fs-bars__label--oculta]="!mostrarEtiqueta(i)"
            aria-hidden="true"
            >{{ punto.etiqueta }}</span
          >
        </button>
      }
    </div>
  `,
  styles: `
    :host {
      display: flex;
      flex: 1;
      flex-direction: column;
    }
  `,
})
export class GraficoBarras {
  readonly puntos = input.required<PuntoGrafico[]>();
  readonly descripcion = input('Gráfico de barras');
  readonly cadaEtiqueta = input(1);

  protected readonly activo = signal<number | null>(null);
  protected readonly indiceActivo = computed(() => this.activo() ?? this.puntos().length - 1);
  protected readonly separacion = computed(() => (this.puntos().length > 14 ? 4 : 12));
  private readonly maximo = computed(() => Math.max(1, ...this.puntos().map((p) => p.valor)));

  protected altura(valor: number): number {
    return valor <= 0 ? 0 : Math.max(4, (valor / this.maximo()) * 100);
  }

  protected mostrarEtiqueta(i: number): boolean {
    const ultimo = this.puntos().length - 1;
    return i === this.indiceActivo() || i === ultimo || i % this.cadaEtiqueta() === 0;
  }
}
