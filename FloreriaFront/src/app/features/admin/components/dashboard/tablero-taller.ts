import { Component, computed, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import {
  codigoCorto,
  EstadoPedido,
  FRANJA_INFO,
  FranjaHoraria,
  Pedido,
} from '../../../../shared/models/pedido.model';
import { fechaDesdeIso, fechaIsoLocal } from '../../../../shared/utils/tiempo';

type TonoColumna = 'warning' | 'info' | 'rose' | 'success';

interface Columna {
  estado: EstadoPedido;
  titulo: string;
  ayuda: string;
  tono: TonoColumna;
  vista: string;
}

const COLUMNAS: Columna[] = [
  {
    estado: 'PAGO_POR_VALIDAR',
    titulo: 'Por validar',
    ayuda: 'Revisar Yape / Plin',
    tono: 'warning',
    vista: 'PAGOS',
  },
  {
    estado: 'PAGADO',
    titulo: 'Por preparar',
    ayuda: 'Pagados, sin empezar',
    tono: 'info',
    vista: 'PREPARAR',
  },
  {
    estado: 'EN_PREPARACION',
    titulo: 'En el taller',
    ayuda: 'Armándose ahora',
    tono: 'rose',
    vista: 'PREPARAR',
  },
  {
    estado: 'LISTO_PARA_RECOJO',
    titulo: 'Listos',
    ayuda: 'Esperan al cliente',
    tono: 'success',
    vista: 'LISTOS',
  },
];

const ORDEN_FRANJA: Record<FranjaHoraria, number> = { MANANA: 0, TARDE: 1, NOCHE: 2 };
const MAXIMO_POR_COLUMNA = 4;
const DIA = new Intl.DateTimeFormat('es-PE', { weekday: 'short', day: 'numeric' });

@Component({
  selector: 'app-tablero-taller',
  imports: [RouterLink],
  template: `
    <section class="fs-panel">
      <header class="fs-panel__head">
        <h2>Tablero del taller</h2>
        <span class="fs-panel__meta">{{ totalActivos() }} pedidos en curso</span>
      </header>
      <div class="fs-board">
        @for (col of columnas(); track col.estado) {
          <div [class]="'fs-board__col fs-board__col--' + col.tono">
            <div class="fs-board__head">
              <div>
                <h3>{{ col.titulo }}</h3>
                <small>{{ col.ayuda }}</small>
              </div>
              <span class="fs-board__count">{{ col.pedidos.length }}</span>
            </div>
            <div class="fs-board__list">
              @for (p of col.visibles; track p.id) {
                <a
                  class="fs-board__card"
                  routerLink="/admin/pedidos"
                  [queryParams]="{ vista: 'TODOS', q: codigo(p.id) }"
                >
                  <div class="fs-board__card-head">
                    <strong>{{ codigo(p.id) }}</strong>
                    <span class="fs-board__meta">{{ cuando(p) }}</span>
                  </div>
                  <span class="fs-board__meta"
                    >Recoge: {{ p.nombreRecoge || p.usuarioNombre }}</span
                  >
                  <ul class="fs-board__items">
                    @for (d of p.detalles.slice(0, 2); track d.id) {
                      <li>{{ d.cantidad }} × {{ d.productoNombre }}</li>
                    }
                    @if (p.detalles.length > 2) {
                      <li>+{{ p.detalles.length - 2 }} más</li>
                    }
                  </ul>
                </a>
              } @empty {
                <p class="fs-board__empty">Nada por aquí</p>
              }
              @if (col.pedidos.length > col.visibles.length) {
                <a
                  class="fs-board__more"
                  routerLink="/admin/pedidos"
                  [queryParams]="{ vista: col.vista }"
                >
                  Ver {{ col.pedidos.length - col.visibles.length }} más
                </a>
              }
            </div>
          </div>
        }
      </div>
    </section>
  `,
})
export class TableroTaller {
  readonly pedidos = input.required<Pedido[]>();
  readonly hoy = input(fechaIsoLocal(new Date()));

  protected readonly columnas = computed(() =>
    COLUMNAS.map((col) => {
      const pedidos = this.pedidos()
        .filter((p) => p.estado === col.estado)
        .sort((a, b) => clave(a).localeCompare(clave(b)));
      return { ...col, pedidos, visibles: pedidos.slice(0, MAXIMO_POR_COLUMNA) };
    }),
  );

  protected readonly totalActivos = computed(() =>
    this.columnas().reduce((suma, c) => suma + c.pedidos.length, 0),
  );

  protected codigo(id: string): string {
    return codigoCorto(id);
  }

  protected cuando(p: Pedido): string {
    const franja = p.franjaHoraria ? FRANJA_INFO[p.franjaHoraria].etiqueta : '';
    if (!p.fechaRecojo) return franja;
    const dia = p.fechaRecojo === this.hoy() ? 'Hoy' : DIA.format(fechaDesdeIso(p.fechaRecojo));
    return franja ? `${dia} · ${franja}` : dia;
  }
}

function clave(p: Pedido): string {
  const franja = p.franjaHoraria ? ORDEN_FRANJA[p.franjaHoraria] : 9;
  return `${p.fechaRecojo ?? '9999'}-${franja}-${p.fechaPedido}`;
}
