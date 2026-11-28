import { Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { InventarioResumen } from '../../services/inventario.service';

@Component({
  selector: 'app-stock-critico',
  imports: [RouterLink],
  template: `
    <section class="fs-panel">
      <header class="fs-panel__head">
        <h2>Stock crítico</h2>
        <a routerLink="/admin/inventario" [queryParams]="{ filtro: 'BAJO' }">Ver inventario</a>
      </header>
      <ul class="fs-rows">
        @for (item of resumen().criticos; track item.productoId) {
          <li>
            <span class="fs-rows__main">
              <strong>{{ item.nombre }}</strong>
              <small [class.agotado]="item.estado === 'AGOTADO'">
                {{
                  item.estado === 'AGOTADO'
                    ? 'Agotado'
                    : item.stock + ' de mín. ' + item.stockMinimo
                }}
              </small>
            </span>
            <a
              class="fs-link-btn"
              routerLink="/admin/inventario"
              [queryParams]="{ reponer: item.productoId }"
              >Reponer</a
            >
          </li>
        } @empty {
          <li class="fs-empty">Todo el inventario está sobre el mínimo.</li>
        }
      </ul>
      <p class="fs-panel__foot">
        {{ resumen().stockBajo }} con stock bajo · {{ resumen().agotados }} agotados
      </p>
    </section>
  `,
  styles: `
    .agotado {
      color: var(--color-danger) !important;
      font-weight: 600;
    }
  `,
})
export class StockCritico {
  readonly resumen = input.required<InventarioResumen>();
}
