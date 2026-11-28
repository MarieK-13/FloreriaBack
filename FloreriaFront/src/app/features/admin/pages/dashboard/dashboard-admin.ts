import { DecimalPipe } from '@angular/common';
import { Component, computed, input } from '@angular/core';
import { Bienvenida } from '../../../../shared/components/dashboard/bienvenida';
import {
  GraficoBarras,
  PuntoGrafico,
} from '../../../../shared/components/dashboard/grafico-barras';
import { KpiCard } from '../../../../shared/components/dashboard/kpi-card';
import { ProximasFestividades } from '../../../../shared/components/dashboard/proximas-festividades';
import { ItemRanking, RankingBarras } from '../../../../shared/components/dashboard/ranking-barras';
import { fechaDesdeIso } from '../../../../shared/utils/tiempo';
import { PedidosPorEstado } from '../../components/dashboard/pedidos-por-estado';
import { RecojosHoy } from '../../components/dashboard/recojos-hoy';
import { StockCritico } from '../../components/dashboard/stock-critico';
import { UltimosPedidos } from '../../components/dashboard/ultimos-pedidos';
import { DashboardFinanciero, DashboardOperativo } from '../../services/dashboard.service';

const SOLES = new Intl.NumberFormat('es-PE', {
  style: 'currency',
  currency: 'PEN',
  maximumFractionDigits: 0,
});
const SOLES_2 = new Intl.NumberFormat('es-PE', {
  style: 'currency',
  currency: 'PEN',
  minimumFractionDigits: 2,
});
const DIA_CORTO = new Intl.DateTimeFormat('es-PE', { day: 'numeric' });
const DIA_LARGO = new Intl.DateTimeFormat('es-PE', {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
});
const MES = new Intl.DateTimeFormat('es-PE', { month: 'short' });
const MES_LARGO = new Intl.DateTimeFormat('es-PE', { month: 'long', year: 'numeric' });

@Component({
  selector: 'app-dashboard-admin',
  imports: [
    DecimalPipe,
    Bienvenida,
    GraficoBarras,
    KpiCard,
    ProximasFestividades,
    PedidosPorEstado,
    RankingBarras,
    RecojosHoy,
    StockCritico,
    UltimosPedidos,
  ],
  template: `
    <div class="fs-dash">
      <app-bienvenida
        [nombre]="nombre()"
        [mensaje]="mensaje()"
        [estado]="'En vivo · ' + actualizado()"
      />

      @if (financiero(); as fin) {
        <section class="fs-dash-section" aria-labelledby="ventas">
          <h2 id="ventas" class="fs-dash-title">Ventas</h2>
          <div class="fs-metrics fs-stagger">
            <app-kpi-card
              etiqueta="Ventas de hoy"
              [valor]="soles(fin.hoy.ingresos)"
              [tendencia]="fin.hoy.variacionPct"
              [detalle]="fin.hoy.pedidos + ' pedidos · vs. ayer'"
              icono="cash"
              tonoIcono="success"
            />
            <app-kpi-card
              etiqueta="Ventas del mes"
              [valor]="soles(fin.mes.ingresos)"
              [tendencia]="fin.mes.variacionPct"
              [detalle]="fin.mes.pedidos + ' pedidos · ticket ' + soles2(fin.mes.ticketPromedio)"
              icono="receipt"
              tonoIcono="info"
            />
            <app-kpi-card
              etiqueta="Compras del mes"
              [valor]="soles(fin.rentabilidadMes.compras)"
              [detalle]="'Mes pasado: ' + soles(fin.rentabilidadMes.comprasMesAnterior)"
              icono="truck"
              tonoIcono="warning"
              ruta="/admin/inventario"
              [parametros]="{ vista: 'movimientos' }"
            />
            <app-kpi-card
              etiqueta="Ganancia del mes"
              [valor]="soles(fin.rentabilidadMes.ganancia)"
              [detalle]="fin.rentabilidadMes.margenPct !== null ? 'Margen ' + fin.rentabilidadMes.margenPct + '% · ventas menos compras' : 'Ventas menos compras'"
              icono="trend"
              tonoIcono="success"
              [tono]="fin.rentabilidadMes.ganancia < 0 ? 'danger' : 'normal'"
            />
            <app-kpi-card
              etiqueta="Clientes activos"
              [valor]="fin.clientesActivos"
              [detalle]="'+' + fin.clientesNuevosMes + ' nuevos este mes'"
              icono="users"
              tonoIcono="rose"
            />
          </div>

          <div class="fs-dash-grid fs-dash-grid--main">
            <article class="fs-panel">
              <header class="fs-panel__head">
                <h2>Ingresos por día</h2>
                <span class="fs-panel__meta">Últimos 30 días</span>
              </header>
              <div class="fs-bars">
                <div class="fs-bars__summary">
                  <div>
                    <strong>{{ soles(total30()) }}</strong
                    ><span>en 30 días</span>
                  </div>
                  <span
                    class="fs-metric__trend"
                    [class.fs-metric__trend--up]="(fin.semana.variacionPct ?? 0) >= 0"
                    [class.fs-metric__trend--down]="(fin.semana.variacionPct ?? 0) < 0"
                  >
                    Semana {{ soles(fin.semana.ingresos) }}
                    @if (fin.semana.variacionPct !== null) {
                      · {{ fin.semana.variacionPct >= 0 ? '↗' : '↘' }}
                      {{ fin.semana.variacionPct | number: '1.0-1' }}%
                    }
                  </span>
                </div>
                <app-grafico-barras
                  [puntos]="serieDiaria()"
                  [cadaEtiqueta]="5"
                  descripcion="Ingresos diarios de los últimos 30 días"
                />
              </div>
            </article>

            <article class="fs-panel">
              <header class="fs-panel__head">
                <h2>Más vendidos</h2>
                <span class="fs-panel__meta">{{ mesActual }}</span>
              </header>
              <app-ranking-barras [items]="ranking()" vacio="Aún no hay ventas este mes." />
              @if (fin.categoriaMasVendidaMes; as cat) {
                <p class="fs-panel__foot">
                  Categoría líder: <strong>{{ cat.nombre }}</strong> ·
                  {{ cat.porcentaje | number: '1.0-1' }}% de las ventas
                </p>
              }
            </article>

            <article class="fs-panel">
              <header class="fs-panel__head">
                <h2>Ventas por mes</h2>
                <span class="fs-panel__meta">{{ anio }}</span>
              </header>
              <div class="fs-bars">
                <div class="fs-bars__summary">
                  <div>
                    <strong>{{ soles(fin.anio.ingresos) }}</strong
                    ><span>en el año</span>
                  </div>
                  @if (fin.anio.variacionPct !== null) {
                    <span
                      class="fs-metric__trend"
                      [class.fs-metric__trend--up]="fin.anio.variacionPct >= 0"
                      [class.fs-metric__trend--down]="fin.anio.variacionPct < 0"
                    >
                      {{ fin.anio.variacionPct >= 0 ? '↗' : '↘' }}
                      {{ fin.anio.variacionPct | number: '1.0-1' }}% vs. año pasado
                    </span>
                  }
                </div>
                <app-grafico-barras
                  [puntos]="serieMensual()"
                  descripcion="Ingresos por mes del año"
                />
              </div>
            </article>

            @if (operativo(); as op) {
              <app-pedidos-por-estado [conteo]="op.pedidosHoy" />
            }
          </div>
        </section>
      } @else if (errorFinanciero()) {
        <div class="fs-card fs-state"><strong>No se pudieron cargar las ventas.</strong></div>
      }

      @if (operativo(); as op) {
        <section class="fs-dash-section" aria-labelledby="operacion">
          <h2 id="operacion" class="fs-dash-title">Operación de hoy</h2>
          <div class="fs-metrics fs-stagger">
            <app-kpi-card
              etiqueta="Pagos por validar"
              [valor]="op.pagosPorValidar"
              icono="check"
              tonoIcono="warning"
              [tono]="op.pagosPorValidar > 0 ? 'warning' : 'normal'"
              ruta="/admin/pedidos"
              [parametros]="{ vista: 'PAGOS' }"
            />
            <app-kpi-card
              etiqueta="Por preparar"
              [valor]="op.porPreparar"
              icono="flower"
              tonoIcono="info"
              ruta="/admin/pedidos"
              [parametros]="{ vista: 'PREPARAR' }"
            />
            <app-kpi-card
              etiqueta="Personalizados"
              [valor]="op.personalizadosPendientes"
              detalle="Cotizaciones pendientes"
              icono="sparkle"
              tonoIcono="rose"
            />
            <app-kpi-card
              etiqueta="Stock bajo"
              [valor]="op.stock.stockBajo"
              [sub]="'/ ' + op.stock.agotados + ' agotados'"
              icono="alert"
              tonoIcono="danger"
              [tono]="op.stock.agotados > 0 ? 'danger' : 'normal'"
              ruta="/admin/inventario"
              [parametros]="{ filtro: 'BAJO' }"
            />
          </div>
          <div class="fs-dash-grid">
            <app-recojos-hoy [recojos]="op.recojosHoy" [manana]="op.recojosManana" />
            <app-ultimos-pedidos [pedidos]="op.ultimosPedidos" />
            <app-stock-critico [resumen]="op.stock" />
            <app-proximas-festividades
              [festividades]="op.proximasFechas"
              rutaVerTodo="/admin/festividades"
            />
          </div>
        </section>
      }
    </div>
  `,
})
export class DashboardAdmin {
  readonly operativo = input<DashboardOperativo | null>(null);
  readonly financiero = input<DashboardFinanciero | null>(null);
  readonly errorFinanciero = input(false);
  readonly nombre = input('');
  readonly actualizado = input('');

  protected readonly anio = new Date().getFullYear();
  protected readonly mesActual = MES_LARGO.format(new Date());

  protected readonly mensaje = computed(() => {
    const fin = this.financiero();
    const op = this.operativo();
    if (!fin) return 'Este es el resumen de tu florería.';
    const pendientes = op
      ? ` Hay ${op.pagosPorValidar} pago${op.pagosPorValidar === 1 ? '' : 's'} esperando validación.`
      : '';
    return `Hoy llevas ${SOLES.format(fin.hoy.ingresos)} en ${fin.hoy.pedidos} pedido${fin.hoy.pedidos === 1 ? '' : 's'}.${pendientes}`;
  });

  protected readonly total30 = computed(() =>
    (this.financiero()?.serieUltimos30Dias ?? []).reduce((suma, p) => suma + p.ingresos, 0),
  );

  protected readonly serieDiaria = computed<PuntoGrafico[]>(() =>
    (this.financiero()?.serieUltimos30Dias ?? []).map((p) => {
      const fecha = fechaDesdeIso(p.fecha);
      return {
        etiqueta: DIA_CORTO.format(fecha),
        valor: p.ingresos,
        titulo: DIA_LARGO.format(fecha),
        detalle: `${SOLES.format(p.ingresos)} · ${p.pedidos} pedidos`,
      };
    }),
  );

  protected readonly serieMensual = computed<PuntoGrafico[]>(() =>
    (this.financiero()?.ventasPorMes ?? []).map((m) => {
      const fecha = fechaDesdeIso(`${m.mes}-01`);
      return {
        etiqueta: MES.format(fecha).replace('.', ''),
        valor: m.ingresos,
        titulo: MES_LARGO.format(fecha),
        detalle: `${SOLES.format(m.ingresos)} · ${m.pedidos} pedidos`,
      };
    }),
  );

  protected readonly ranking = computed<ItemRanking[]>(() =>
    (this.financiero()?.masVendidosMes ?? []).map((m) => ({
      id: m.productoId,
      nombre: m.nombre,
      valor: m.unidades,
      monto: SOLES.format(m.ingresos),
      detalle: `${m.unidades} u.`,
    })),
  );

  protected soles(valor: number): string {
    return SOLES.format(valor);
  }

  protected soles2(valor: number): string {
    return SOLES_2.format(valor);
  }
}
