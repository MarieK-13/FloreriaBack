import { Component, computed, input } from '@angular/core';
import { Bienvenida } from '../../../../shared/components/dashboard/bienvenida';
import { KpiCard } from '../../../../shared/components/dashboard/kpi-card';
import { ProximasFestividades } from '../../../../shared/components/dashboard/proximas-festividades';
import { Pedido } from '../../../../shared/models/pedido.model';
import { PedidosPorEstado } from '../../components/dashboard/pedidos-por-estado';
import { RecojosHoy } from '../../components/dashboard/recojos-hoy';
import { StockCritico } from '../../components/dashboard/stock-critico';
import { TableroTaller } from '../../components/dashboard/tablero-taller';
import { DashboardOperativo } from '../../services/dashboard.service';

@Component({
  selector: 'app-dashboard-operario',
  imports: [
    Bienvenida,
    KpiCard,
    ProximasFestividades,
    PedidosPorEstado,
    RecojosHoy,
    StockCritico,
    TableroTaller,
  ],
  template: `
    <div class="fs-dash">
      <app-bienvenida
        [nombre]="nombre()"
        [mensaje]="mensaje()"
        [estado]="'Taller abierto · ' + actualizado()"
      />

      <section class="fs-dash-section" aria-labelledby="prioridades">
        <h2 id="prioridades" class="fs-dash-title">Prioridades de hoy</h2>
        <div class="fs-metrics fs-stagger">
          <app-kpi-card
            etiqueta="Pagos por validar"
            [valor]="datos().pagosPorValidar"
            detalle="Revisar Yape / Plin"
            icono="check"
            tonoIcono="warning"
            [tono]="datos().pagosPorValidar > 0 ? 'warning' : 'normal'"
            ruta="/admin/pedidos"
            [parametros]="{ vista: 'PAGOS' }"
          />
          <app-kpi-card
            etiqueta="Por preparar"
            [valor]="datos().porPreparar"
            detalle="Pagados sin empezar"
            icono="flower"
            tonoIcono="info"
            ruta="/admin/pedidos"
            [parametros]="{ vista: 'PREPARAR' }"
          />
          <app-kpi-card
            etiqueta="Recojos hoy"
            [valor]="datos().recojosHoy.length"
            [detalle]="'Mañana: ' + datos().recojosManana"
            icono="box"
            tonoIcono="success"
            ruta="/admin/pedidos"
            [parametros]="{ vista: 'HOY' }"
          />
          <app-kpi-card
            etiqueta="Personalizados"
            [valor]="datos().personalizadosPendientes"
            detalle="Cotizaciones pendientes"
            icono="sparkle"
            tonoIcono="rose"
          />
          <app-kpi-card
            etiqueta="Stock bajo"
            [valor]="datos().stock.stockBajo"
            [sub]="'/ ' + datos().stock.agotados + ' agotados'"
            detalle="Ver inventario"
            icono="alert"
            tonoIcono="danger"
            [tono]="datos().stock.agotados > 0 ? 'danger' : 'normal'"
            ruta="/admin/inventario"
            [parametros]="{ filtro: 'BAJO' }"
          />
        </div>
      </section>

      <app-tablero-taller [pedidos]="pedidos()" />

      <section class="fs-dash-section" aria-labelledby="detalle-dia">
        <h2 id="detalle-dia" class="fs-dash-title">Detalle del día</h2>
        <div class="fs-dash-grid">
          <app-pedidos-por-estado [conteo]="datos().pedidosHoy" />
          <app-recojos-hoy [recojos]="datos().recojosHoy" [manana]="datos().recojosManana" />
          <app-stock-critico [resumen]="datos().stock" />
          <app-proximas-festividades
            [festividades]="datos().proximasFechas"
            titulo="Próximas fechas para preparar"
          />
        </div>
      </section>
    </div>
  `,
})
export class DashboardOperario {
  readonly datos = input.required<DashboardOperativo>();
  readonly pedidos = input<Pedido[]>([]);
  readonly nombre = input('');
  readonly actualizado = input('');

  protected readonly mensaje = computed(() => {
    const { pagosPorValidar, recojosHoy } = this.datos();
    if (pagosPorValidar === 0 && recojosHoy.length === 0)
      return 'Todo al día: no hay pagos ni recojos pendientes por ahora.';
    return `Tienes ${pagosPorValidar} pago${pagosPorValidar === 1 ? '' : 's'} por validar y ${recojosHoy.length} recojo${recojosHoy.length === 1 ? '' : 's'} programado${recojosHoy.length === 1 ? '' : 's'} para hoy.`;
  });
}
