import { Component, computed, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ESTADO_INFO, EstadoPedido, TonoEstado } from '../../../../shared/models/pedido.model';

const ORDEN: EstadoPedido[] = [
  'PENDIENTE_PAGO',
  'PAGO_POR_VALIDAR',
  'PAGADO',
  'EN_PREPARACION',
  'LISTO_PARA_RECOJO',
  'ENTREGADO',
  'CANCELADO',
  'NO_RECOGIDO',
];

interface Segmento {
  estado: EstadoPedido;
  etiqueta: string;
  color: string;
  cantidad: number;
}

const INTENSIDADES = [100, 68, 42];

function colorPorEstado(): Record<EstadoPedido, string> {
  const vistos: Partial<Record<TonoEstado, number>> = {};
  return Object.fromEntries(
    ORDEN.map((estado) => {
      const tono = ESTADO_INFO[estado].tono;
      const indice = vistos[tono] ?? 0;
      vistos[tono] = indice + 1;
      const intensidad = INTENSIDADES[Math.min(indice, INTENSIDADES.length - 1)];
      return [estado, `color-mix(in srgb, var(--tono-${tono}) ${intensidad}%, #fff)`];
    }),
  ) as Record<EstadoPedido, string>;
}

const COLORES = colorPorEstado();

@Component({
  selector: 'app-pedidos-por-estado',
  imports: [RouterLink],
  template: `
    <section class="fs-panel">
      <header class="fs-panel__head">
        <h2>Pedidos de hoy</h2>
        <a routerLink="/admin/pedidos" [queryParams]="{ vista: 'TODOS' }">Ver pedidos</a>
      </header>
      @if (total() === 0) {
        <p class="fs-empty">Todavía no entran pedidos hoy.</p>
      } @else {
        <div class="fs-donut">
          <div
            class="fs-donut__ring"
            [style.background]="anillo()"
            role="img"
            [attr.aria-label]="resumen()"
          >
            <div class="fs-donut__center">
              <strong>{{ total() }}</strong>
              <span>pedidos</span>
            </div>
          </div>
          <ul class="fs-legend">
            @for (s of segmentos(); track s.estado) {
              <li>
                <i [style.background]="s.color"></i>{{ s.etiqueta }}<b>{{ s.cantidad }}</b>
              </li>
            }
          </ul>
        </div>
      }
    </section>
  `,
})
export class PedidosPorEstado {
  readonly conteo = input.required<Partial<Record<EstadoPedido, number>>>();

  protected readonly segmentos = computed<Segmento[]>(() =>
    ORDEN.map((estado) => ({
      estado,
      etiqueta: ESTADO_INFO[estado].etiqueta,
      color: COLORES[estado],
      cantidad: this.conteo()[estado] ?? 0,
    })).filter((s) => s.cantidad > 0),
  );

  protected readonly total = computed(() =>
    this.segmentos().reduce((suma, s) => suma + s.cantidad, 0),
  );

  protected readonly anillo = computed(() => {
    let acumulado = 0;
    const tramos = this.segmentos().map((s) => {
      const inicio = (acumulado / this.total()) * 100;
      acumulado += s.cantidad;
      const fin = (acumulado / this.total()) * 100;
      const corte = this.segmentos().length > 1 ? Math.max(inicio, fin - 0.8) : fin;
      return `${s.color} ${inicio}% ${corte}%, #fff ${corte}% ${fin}%`;
    });
    return `conic-gradient(${tramos.join(', ')})`;
  });

  protected readonly resumen = computed(() =>
    this.segmentos()
      .map((s) => `${s.etiqueta}: ${s.cantidad}`)
      .join(', '),
  );
}
