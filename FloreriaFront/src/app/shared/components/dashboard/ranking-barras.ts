import { Component, computed, input } from '@angular/core';

export interface ItemRanking {
  id: string;
  nombre: string;
  valor: number;
  monto: string;
  detalle: string;
}

@Component({
  selector: 'app-ranking-barras',
  template: `
    <ol class="fs-rank">
      @for (item of items(); track item.id; let i = $index) {
        <li class="fs-rank__item">
          <span class="fs-rank__pos" [class.fs-rank__pos--top]="i === 0">{{ i + 1 }}</span>
          <div class="fs-rank__body">
            <div class="fs-rank__row">
              <span class="fs-rank__name">{{ item.nombre }}</span>
              <span class="fs-rank__amount">{{ item.monto }}</span>
              <span class="fs-rank__count">{{ item.detalle }}</span>
            </div>
            <div class="fs-rank__track" aria-hidden="true">
              <div
                class="fs-rank__fill"
                [class.fs-rank__fill--top]="i === 0"
                [style.width.%]="porcentaje(item.valor)"
              ></div>
            </div>
          </div>
        </li>
      } @empty {
        <li class="fs-empty">{{ vacio() }}</li>
      }
    </ol>
  `,
})
export class RankingBarras {
  readonly items = input.required<ItemRanking[]>();
  readonly vacio = input('Sin datos todavía.');

  private readonly maximo = computed(() => Math.max(1, ...this.items().map((i) => i.valor)));

  protected porcentaje(valor: number): number {
    return Math.max(4, (valor / this.maximo()) * 100);
  }
}
