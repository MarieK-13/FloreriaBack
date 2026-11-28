import { CurrencyPipe, DatePipe } from '@angular/common';
import { Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { EstadoBadge } from '../../../../shared/components/estado-badge/estado-badge';
import { codigoCorto } from '../../../../shared/models/pedido.model';
import { PedidoReciente } from '../../services/dashboard.service';

@Component({
  selector: 'app-ultimos-pedidos',
  imports: [CurrencyPipe, DatePipe, RouterLink, EstadoBadge],
  template: `
    <section class="fs-panel">
      <header class="fs-panel__head">
        <h2>Últimos pedidos</h2>
        <a routerLink="/admin/pedidos" [queryParams]="{ vista: 'TODOS' }">Ver todos</a>
      </header>
      <ul class="fs-rows">
        @for (p of pedidos(); track p.pedidoId) {
          <li>
            <a
              class="fs-rows__main"
              routerLink="/admin/pedidos"
              [queryParams]="{ vista: 'TODOS', q: codigo(p.pedidoId) }"
            >
              <strong>{{ p.cliente }}</strong>
              <small>{{ codigo(p.pedidoId) }} · {{ p.fechaPedido | date: 'd MMM, HH:mm' }}</small>
            </a>
            <span class="fs-rows__side">
              @if (mostrarTotal()) {
                <span>{{ p.total | currency: 'PEN' : 'S/ ' : '1.2-2' }}</span>
              }
              <app-estado-badge [estado]="p.estado" />
            </span>
          </li>
        } @empty {
          <li class="fs-empty">Aún no hay pedidos.</li>
        }
      </ul>
    </section>
  `,
  styles: `
    a.fs-rows__main {
      color: inherit;
      text-decoration: none;
    }
    a.fs-rows__main:hover strong {
      color: var(--color-brand);
    }
  `,
})
export class UltimosPedidos {
  readonly pedidos = input.required<PedidoReciente[]>();
  readonly mostrarTotal = input(true);

  protected codigo(id: string): string {
    return codigoCorto(id);
  }
}
