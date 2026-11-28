import { afterNextRender, Component, computed, ElementRef, inject, Injector, input, model } from '@angular/core';
import { mantenerEnVista } from '../../utils/desplazamiento';
import { UiIcon } from '../ui-icon/ui-icon';

@Component({
  selector: 'app-pagination',
  imports: [UiIcon],
  template: `
    @if (total() > 0) {
      <nav class="fs-pager" aria-label="Paginación">
        <span class="fs-pager__info">Mostrando {{ desde() }}–{{ hasta() }} de {{ total() }} {{ unidad() }}</span>
        @if (paginas() > 1) {
          <div class="fs-pager__pages">
            <button type="button" class="fs-pager__btn" [disabled]="pagina() === 1" (click)="irA(pagina() - 1)" aria-label="Página anterior">
              <app-ui-icon name="chevron-left" [size]="14" />
            </button>
            @for (n of numeros(); track n) {
              <button
                type="button"
                class="fs-pager__btn"
                [class.is-active]="n === pagina()"
                [attr.aria-current]="n === pagina() ? 'page' : null"
                (click)="irA(n)"
              >
                {{ n }}
              </button>
            }
            <button type="button" class="fs-pager__btn" [disabled]="pagina() === paginas()" (click)="irA(pagina() + 1)" aria-label="Página siguiente">
              <app-ui-icon name="chevron-right" [size]="14" />
            </button>
          </div>
        }
      </nav>
    }
  `,
})
export class Pagination {
  readonly total = input.required<number>();
  readonly porPagina = input(10);
  readonly unidad = input('registros');
  readonly pagina = model(1);

  protected readonly paginas = computed(() => Math.max(1, Math.ceil(this.total() / this.porPagina())));
  protected readonly desde = computed(() => (this.total() === 0 ? 0 : (this.pagina() - 1) * this.porPagina() + 1));
  protected readonly hasta = computed(() => Math.min(this.total(), this.pagina() * this.porPagina()));
  protected readonly numeros = computed(() => Array.from({ length: this.paginas() }, (_, i) => i + 1));

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly injector = inject(Injector);

  protected irA(numero: number): void {
    if (numero < 1 || numero > this.paginas() || numero === this.pagina()) return;
    this.pagina.set(numero);
    afterNextRender(
      () => mantenerEnVista(this.host.nativeElement.closest('[data-lista], .fs-panel') ?? this.host.nativeElement.parentElement),
      { injector: this.injector },
    );
  }
}

export function paginar<T>(lista: T[], pagina: number, porPagina: number): T[] {
  return lista.slice((pagina - 1) * porPagina, pagina * porPagina);
}
