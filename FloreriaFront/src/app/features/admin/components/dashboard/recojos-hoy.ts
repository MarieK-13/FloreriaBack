import { Component, computed, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { EstadoBadge } from '../../../../shared/components/estado-badge/estado-badge';
import { codigoCorto, FRANJA_INFO, FranjaHoraria } from '../../../../shared/models/pedido.model';
import { RecojoHoy } from '../../services/dashboard.service';

const FRANJAS: FranjaHoraria[] = ['MANANA', 'TARDE', 'NOCHE'];

@Component({
  selector: 'app-recojos-hoy',
  imports: [RouterLink, EstadoBadge],
  template: `
    <section class="fs-panel">
      <header class="fs-panel__head">
        <h2>Recojos de hoy · {{ recojos().length }}</h2>
        <a routerLink="/admin/pedidos" [queryParams]="{ vista: 'HOY' }">Ver todos</a>
      </header>
      @if (recojos().length === 0) {
        <p class="fs-empty">No hay recojos programados para hoy.</p>
      } @else {
        @for (grupo of grupos(); track grupo.franja) {
          <div class="franja">
            <h3>
              {{ franjas[grupo.franja].etiqueta }}
              <small>{{ franjas[grupo.franja].horario }}</small>
            </h3>
            <ul class="fs-rows">
              @for (r of grupo.items; track r.pedidoId) {
                <li>
                  <a
                    class="fs-rows__main"
                    routerLink="/admin/pedidos"
                    [queryParams]="{ vista: 'TODOS', q: codigo(r.pedidoId) }"
                  >
                    <strong>{{ codigo(r.pedidoId) }}</strong>
                    <small>Recoge: {{ r.nombreRecoge || 'Sin nombre' }}</small>
                  </a>
                  <span class="fs-rows__side"><app-estado-badge [estado]="r.estado" /></span>
                </li>
              }
            </ul>
          </div>
        }
      }
      <p class="fs-panel__foot">
        Mañana hay {{ manana() }} recojo{{ manana() === 1 ? '' : 's' }} programado{{
          manana() === 1 ? '' : 's'
        }}.
      </p>
    </section>
  `,
  styles: `
    .franja + .franja {
      margin-top: var(--space-2);
    }
    h3 {
      margin: 0 0 6px;
      font-size: 0.8rem;
      font-weight: 600;
      color: var(--color-brand-dark);
    }
    h3 small {
      font-weight: 500;
      color: var(--color-muted);
    }
    a.fs-rows__main {
      color: inherit;
      text-decoration: none;
    }
    a.fs-rows__main:hover strong {
      color: var(--color-brand);
    }
  `,
})
export class RecojosHoy {
  readonly recojos = input.required<RecojoHoy[]>();
  readonly manana = input(0);

  protected readonly franjas = FRANJA_INFO;
  protected readonly grupos = computed(() =>
    FRANJAS.map((franja) => ({
      franja,
      items: this.recojos().filter((r) => r.franjaHoraria === franja),
    })).filter((g) => g.items.length > 0),
  );

  protected codigo(id: string): string {
    return codigoCorto(id);
  }
}
