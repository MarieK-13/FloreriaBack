import { afterNextRender, Component, ElementRef, inject, Injector, input, model } from '@angular/core';
import { mantenerEnVista } from '../../utils/desplazamiento';

export interface OpcionFiltro<T extends string = string> {
  valor: T;
  etiqueta: string;
  cantidad?: number;
  tono?: 'neutral' | 'info' | 'warning' | 'success' | 'danger' | 'rose';
}

@Component({
  selector: 'app-filter-chips',
  template: `
    <div class="fs-chips" role="radiogroup" [attr.aria-label]="etiqueta()">
      @for (opcion of opciones(); track opcion.valor) {
        <button
          type="button"
          role="radio"
          class="fs-chip"
          [class.is-active]="seleccion() === opcion.valor"
          [attr.aria-checked]="seleccion() === opcion.valor"
          (click)="elegir(opcion.valor)"
        >
          @if (opcion.tono) {
            <i [class]="'fs-tone--' + opcion.tono" aria-hidden="true"></i>
          }
          {{ opcion.etiqueta }}
          @if (opcion.cantidad !== undefined) {
            <span class="fs-chip__count">{{ opcion.cantidad }}</span>
          }
        </button>
      }
    </div>
  `,
  styles: `
    :host {
      display: block;
      max-width: 100%;
      min-width: 0;
    }
  `,
})
export class FilterChips {
  readonly opciones = input.required<OpcionFiltro[]>();
  readonly seleccion = model.required<string>();
  readonly etiqueta = input('Filtro');

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly injector = inject(Injector);

  protected elegir(valor: string): void {
    if (valor === this.seleccion()) return;
    this.seleccion.set(valor);
    afterNextRender(() => mantenerEnVista(this.host.nativeElement.closest('[data-lista], .fs-panel') ?? this.host.nativeElement), {
      injector: this.injector,
    });
  }
}
