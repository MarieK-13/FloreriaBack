import { CurrencyPipe, DatePipe } from '@angular/common';
import { Component, computed, effect, inject, signal } from '@angular/core';
import { CotizacionesService } from '../../../core/services/cotizaciones.service';
import { KpiCard } from '../../../shared/components/dashboard/kpi-card';
import { FilterChips, OpcionFiltro } from '../../../shared/components/panel/filter-chips';
import { Modal } from '../../../shared/components/panel/modal';
import { paginar, Pagination } from '../../../shared/components/panel/pagination';
import { SearchField } from '../../../shared/components/panel/search-field';
import { UiIcon } from '../../../shared/components/ui-icon/ui-icon';
import { Cotizacion, EstadoCotizacion } from '../../../shared/models/cotizacion.model';
import { adminApiErrorMessage } from '../services/admin-data.service';

const ESTADOS: Record<EstadoCotizacion, { etiqueta: string; tono: string }> = {
  PENDIENTE: { etiqueta: 'Pendiente', tono: 'warning' },
  EN_CARRITO: { etiqueta: 'En carrito', tono: 'info' },
  PROCESADA: { etiqueta: 'Procesada', tono: 'success' },
  CANCELADA: { etiqueta: 'Cancelada', tono: 'neutral' },
};

@Component({
  selector: 'app-admin-cotizaciones-page',
  imports: [CurrencyPipe, DatePipe, FilterChips, KpiCard, Modal, Pagination, SearchField, UiIcon],
  template: `
    <section class="fs-page fs-enter">
      <header class="fs-head">
        <div>
          <h1>Cotizaciones</h1>
          <p>Lo que los clientes armaron con Flowers, el asistente de la tienda. Contáctalos por WhatsApp para cerrar el pedido.</p>
        </div>
      </header>

      @if (error()) {
        <p class="fs-alert fs-alert--error" role="alert">{{ error() }}</p>
      }

      <div class="fs-metrics">
        <app-kpi-card etiqueta="Cotizaciones" [valor]="cotizaciones().length" detalle="Desde que se abrió el chat" icono="chat" tonoIcono="info" />
        <app-kpi-card etiqueta="Pendientes" [valor]="contar('PENDIENTE')" detalle="Esperan respuesta" icono="clock" tonoIcono="warning" />
        <app-kpi-card etiqueta="Monto cotizado" [valor]="(montoTotal() | currency: 'PEN' : 'S/ ' : '1.0-0') ?? ''" detalle="Suma de todos los totales" icono="cash" tonoIcono="success" />
        <app-kpi-card etiqueta="Ticket promedio" [valor]="(promedio() | currency: 'PEN' : 'S/ ' : '1.0-0') ?? ''" detalle="Por cotización" icono="receipt" tonoIcono="rose" />
      </div>

      <div class="fs-toolbar">
        <app-search-field class="fs-toolbar__grow" [(valor)]="busqueda" placeholder="Buscar por cliente, correo o arreglo…" />
      </div>

      <section class="fs-panel">
        <header class="fs-panel__head">
          <app-filter-chips [opciones]="opcionesEstado()" [(seleccion)]="filtroEstado" etiqueta="Filtrar por estado" />
          <span class="fs-panel__meta">{{ filtradas().length }} cotizaciones</span>
        </header>

        @if (cargando()) {
          <div class="fs-state"><span class="fs-spinner"></span>Cargando cotizaciones…</div>
        } @else if (filtradas().length === 0) {
          <div class="fs-state">
            <strong>{{ cotizaciones().length ? 'Ninguna cotización coincide con la búsqueda' : 'Todavía no hay cotizaciones' }}</strong>
            @if (!cotizaciones().length) {
              <span>Aparecen aquí cuando un cliente completa la conversación con Flowers.</span>
            }
          </div>
        } @else {
          <div class="tabla">
            <table class="fs-table">
              <thead>
                <tr>
                  <th>Código</th>
                  <th>Cliente</th>
                  <th>Arreglos</th>
                  <th class="fs-num">Total</th>
                  <th>Estado</th>
                  <th class="fs-num">Detalle</th>
                </tr>
              </thead>
              <tbody>
                @for (c of pagina(); track c.id) {
                  <tr>
                    <td>
                      <strong>{{ codigo(c) }}</strong>
                      <small class="muted">{{ c.fechaCreacion | date: 'd MMM, HH:mm' }}</small>
                    </td>
                    <td>
                      <strong>{{ c.clienteNombre || 'Cliente' }}</strong>
                      <small class="muted">{{ c.clienteEmail || '—' }}</small>
                    </td>
                    <td class="arreglos">{{ resumen(c) }}</td>
                    <td class="fs-num"><strong>{{ c.total | currency: 'PEN' : 'S/ ' : '1.2-2' }}</strong></td>
                    <td><span [class]="'fs-badge fs-badge--' + estados[c.estado].tono">{{ estados[c.estado].etiqueta }}</span></td>
                    <td class="fs-num">
                      <button type="button" class="fs-icon-btn" (click)="abierta.set(c)" [attr.aria-label]="'Ver cotización ' + codigo(c)">
                        <app-ui-icon name="eye" [size]="16" />
                      </button>
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
          <app-pagination [total]="filtradas().length" [porPagina]="porPagina" [(pagina)]="paginaActual" unidad="cotizaciones" />
        }
      </section>
    </section>

    <app-modal [abierto]="!!abierta()" [titulo]="abierta() ? 'Cotización ' + codigo(abierta()!) : ''" [subtitulo]="(abierta()?.fechaCreacion | date: 'EEEE d MMMM, HH:mm') ?? ''" (cerrar)="abierta.set(null)">
      @if (abierta(); as c) {
        <div class="detalle">
          <div class="detalle__cliente">
            <strong>{{ c.clienteNombre || 'Cliente' }}</strong>
            <span>{{ c.clienteEmail }}</span>
            @if (c.clienteTelefono) {
              <span>{{ c.clienteTelefono }}</span>
            }
          </div>
          <table class="fs-table">
            <thead>
              <tr><th>Arreglo</th><th class="fs-num">Cant.</th><th class="fs-num">P. unit.</th><th class="fs-num">Subtotal</th></tr>
            </thead>
            <tbody>
              @for (i of c.items; track $index) {
                <tr>
                  <td>{{ i.productoNombre }}</td>
                  <td class="fs-num">{{ i.cantidad }}</td>
                  <td class="fs-num">{{ i.precioUnitario | currency: 'PEN' : 'S/ ' : '1.2-2' }}</td>
                  <td class="fs-num">{{ i.subtotal | currency: 'PEN' : 'S/ ' : '1.2-2' }}</td>
                </tr>
              }
            </tbody>
          </table>
          <div class="detalle__totales">
            @if (c.presupuesto) {
              <span>Presupuesto del cliente: {{ c.presupuesto | currency: 'PEN' : 'S/ ' : '1.2-2' }}</span>
            }
            <strong>Total {{ c.total | currency: 'PEN' : 'S/ ' : '1.2-2' }}</strong>
          </div>
          @if (c.mensajeCliente) {
            <blockquote class="detalle__mensaje">{{ c.mensajeCliente }}</blockquote>
          }
        </div>
      }
      <ng-container modal-pie>
        <button type="button" class="fs-btn fs-btn--ghost" (click)="abierta.set(null)">Cerrar</button>
        @if (abierta()?.clienteTelefono) {
          <a class="fs-btn" [href]="whatsappCliente(abierta()!)" target="_blank" rel="noopener noreferrer">Escribir al cliente por WhatsApp</a>
        }
      </ng-container>
    </app-modal>
  `,
  styleUrl: './admin-cotizaciones.page.scss',
})
export class AdminCotizacionesPage {
  private readonly api = inject(CotizacionesService);

  protected readonly estados = ESTADOS;
  protected readonly porPagina = 10;
  protected readonly cotizaciones = signal<Cotizacion[]>([]);
  protected readonly cargando = signal(true);
  protected readonly error = signal('');
  protected readonly busqueda = signal('');
  protected readonly filtroEstado = signal<'TODAS' | EstadoCotizacion>('TODAS');
  protected readonly paginaActual = signal(1);
  protected readonly abierta = signal<Cotizacion | null>(null);

  private readonly buscadas = computed(() => {
    const q = this.busqueda().trim().toLocaleLowerCase();
    if (!q) return this.cotizaciones();
    return this.cotizaciones().filter((c) =>
      `${c.clienteNombre ?? ''} ${c.clienteEmail ?? ''} ${this.codigo(c)} ${c.items.map((i) => i.productoNombre).join(' ')}`
        .toLocaleLowerCase()
        .includes(q),
    );
  });
  protected readonly filtradas = computed(() =>
    this.buscadas().filter((c) => this.filtroEstado() === 'TODAS' || c.estado === this.filtroEstado()),
  );
  protected readonly pagina = computed(() => paginar(this.filtradas(), this.paginaActual(), this.porPagina));
  protected readonly montoTotal = computed(() => this.cotizaciones().reduce((s, c) => s + Number(c.total), 0));
  protected readonly promedio = computed(() => (this.cotizaciones().length ? this.montoTotal() / this.cotizaciones().length : 0));
  protected readonly opcionesEstado = computed<OpcionFiltro[]>(() => {
    const cuenta = (e: EstadoCotizacion) => this.buscadas().filter((c) => c.estado === e).length;
    return [
      { valor: 'TODAS', etiqueta: 'Todas', cantidad: this.buscadas().length },
      { valor: 'PENDIENTE', etiqueta: 'Pendientes', cantidad: cuenta('PENDIENTE'), tono: 'warning' },
      { valor: 'PROCESADA', etiqueta: 'Procesadas', cantidad: cuenta('PROCESADA'), tono: 'success' },
    ];
  });

  constructor() {
    effect(() => {
      this.busqueda();
      this.filtroEstado();
      this.paginaActual.set(1);
    });
    this.api.listarTodas().subscribe({
      next: (lista) => {
        this.cotizaciones.set([...lista].sort((a, b) => b.fechaCreacion.localeCompare(a.fechaCreacion)));
        this.cargando.set(false);
      },
      error: (e: unknown) => {
        this.error.set(adminApiErrorMessage(e, 'No se pudieron cargar las cotizaciones.'));
        this.cargando.set(false);
      },
    });
  }

  protected contar(estado: EstadoCotizacion): number {
    return this.cotizaciones().filter((c) => c.estado === estado).length;
  }

  protected codigo(c: Cotizacion): string {
    return c.id.slice(0, 8).toUpperCase();
  }

  protected resumen(c: Cotizacion): string {
    const [primero, ...resto] = c.items;
    if (!primero) return '—';
    return `${primero.cantidad} × ${primero.productoNombre}${resto.length ? ` y ${resto.length} más` : ''}`;
  }

  protected whatsappCliente(c: Cotizacion): string {
    const numero = (c.clienteTelefono ?? '').replace(/\D/g, '');
    const texto = `Hola ${c.clienteNombre ?? ''}, te escribimos de FloriaSmart por tu cotización ${this.codigo(c)} por S/ ${Number(c.total).toFixed(2)}. ¿Coordinamos la fecha de recojo?`;
    return `https://wa.me/${numero}?text=${encodeURIComponent(texto)}`;
  }
}
