import { CurrencyPipe, DatePipe } from '@angular/common';
import { Component, computed, effect, inject, OnInit, signal } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { mensajeDeError } from '../../../core/errors/app-error';
import { PedidosService } from '../../../core/services/pedidos.service';
import { EstadoBadge } from '../../../shared/components/estado-badge/estado-badge';
import { FilterChips, OpcionFiltro } from '../../../shared/components/panel/filter-chips';
import { paginar, Pagination } from '../../../shared/components/panel/pagination';
import { SearchField } from '../../../shared/components/panel/search-field';
import { ToastService } from '../../../shared/components/toast-notification/service/toast.service';
import {
  ACCION_ESTADO,
  codigoCorto,
  EstadoPedido,
  FRANJA_INFO,
  FranjaHoraria,
  METODO_PAGO_INFO,
  Pedido,
} from '../../../shared/models/pedido.model';
import { fechaIsoLocal } from '../../../shared/utils/tiempo';

type Vista = 'PAGOS' | 'PREPARAR' | 'LISTOS' | 'HOY' | 'TODOS';

interface AccionPendiente {
  pedido: Pedido;
  destino: EstadoPedido;
  pide: 'motivo' | 'codigo' | null;
}

const TONO_VISTA: Record<Vista, OpcionFiltro['tono']> = {
  PAGOS: 'warning',
  PREPARAR: 'info',
  LISTOS: 'success',
  HOY: 'rose',
  TODOS: undefined,
};

const ACCION_PELIGROSA = new Set<EstadoPedido>(['CANCELADO', 'NO_RECOGIDO', 'PENDIENTE_PAGO']);

@Component({
  selector: 'app-admin-orders-page',
  imports: [CurrencyPipe, DatePipe, FormsModule, EstadoBadge, FilterChips, Pagination, SearchField],
  template: `
    <section class="fs-page fs-enter">
      <header class="fs-head">
        <div>
          <h1>Pedidos</h1>
          <p>Valida pagos, prepara los arreglos y entrega con el código del ticket.</p>
        </div>
        <div class="fs-head__actions">
          <button type="button" class="fs-btn fs-btn--ghost" (click)="cargar()" [disabled]="cargando()">Actualizar</button>
        </div>
      </header>

      <div class="fs-toolbar">
        <app-search-field class="fs-toolbar__grow" [(valor)]="busqueda" placeholder="Buscar por código, cliente, quien recoge u operación…" />
        <select class="fs-select" [value]="franjaFiltro()" (change)="franjaFiltro.set($any($event.target).value)" aria-label="Filtrar por franja">
          <option value="">Todas las franjas</option>
          @for (f of franjas; track f) {
            <option [value]="f">{{ franja[f].etiqueta }} · {{ franja[f].horario }}</option>
          }
        </select>
        @if (busqueda() || franjaFiltro()) {
          <button type="button" class="fs-toolbar__clear" (click)="busqueda.set(''); franjaFiltro.set('')">Limpiar</button>
        }
      </div>

      <section class="fs-panel">
        <header class="fs-panel__head">
          <app-filter-chips [opciones]="opcionesVista()" [(seleccion)]="vista" etiqueta="Vista de pedidos" />
          <span class="fs-panel__meta">{{ filtrados().length }} pedidos</span>
        </header>
      @if (error()) {
        <div class="fs-state"><strong>{{ error() }}</strong><button type="button" class="fs-btn" (click)="cargar()">Reintentar</button></div>
      } @else if (cargando()) {
        <div class="fs-state"><span class="fs-spinner"></span>Cargando pedidos…</div>
      } @else if (filtrados().length === 0) {
        <div class="fs-state"><strong>No hay pedidos en esta vista</strong></div>
      } @else {
        <div class="tabla">
          <table class="fs-table">
            <thead>
              <tr>
                <th>Pedido</th>
                <th>Cliente / recoge</th>
                <th>Recojo</th>
                <th>Pago</th>
                <th class="fs-num">Total</th>
                <th>Estado</th>
                <th>Acciones</th>
              </tr>
            </thead>
            <tbody>
              @for (p of pagina(); track p.id) {
                <tr>
                  <td>
                    <strong>{{ codigo(p.id) }}</strong>
                    <small class="sub">{{ p.fechaPedido | date: 'd MMM HH:mm' }}</small>
                  </td>
                  <td>
                    {{ p.usuarioNombre }}
                    <small class="sub">Recoge: {{ p.nombreRecoge || '—' }}{{ p.telefonoRecoge ? ' · ' + p.telefonoRecoge : '' }}</small>
                  </td>
                  <td>
                    @if (p.fechaRecojo) {
                      {{ p.fechaRecojo | date: 'EEE d MMM' }}
                      <small class="sub">{{ p.franjaHoraria ? franja[p.franjaHoraria].etiqueta : '' }}</small>
                    } @else { — }
                  </td>
                  <td>
                    @if (p.numeroOperacion) {
                      {{ p.metodoPago ? metodo[p.metodoPago] : '' }}
                      <small class="sub mono">{{ p.numeroOperacion }}</small>
                    } @else {
                      <small class="sub">Sin informar</small>
                    }
                  </td>
                  <td class="fs-num">{{ p.total | currency: 'PEN' : 'S/ ' }}</td>
                  <td><app-estado-badge [estado]="p.estado" /></td>
                  <td>
                    <div class="actions">
                      @for (destino of accionesDe(p); track destino) {
                        <button
                          type="button"
                          class="fs-btn"
                          [class.fs-btn--danger]="esPeligrosa(destino)"
                          [disabled]="procesando() === p.id"
                          (click)="iniciar(p, destino)"
                        >
                          {{ etiquetaAccion[destino] }}
                        </button>
                      }
                    </div>
                  </td>
                </tr>
              }
            </tbody>
          </table>
        </div>
        <app-pagination [total]="filtrados().length" [porPagina]="porPagina" [(pagina)]="paginaActual" unidad="pedidos" />
      }
      </section>

      @if (accion(); as a) {
        <div class="fs-modal-backdrop" (click)="accion.set(null)">
          <form class="fs-modal" role="dialog" aria-modal="true" (click)="$event.stopPropagation()" (ngSubmit)="confirmar(a)">
            <h2>{{ etiquetaAccion[a.destino] }} · {{ codigo(a.pedido.id) }}</h2>
            @if (a.pide === 'codigo') {
              <label class="fs-field">
                <span>Código de recojo del cliente</span>
                <input name="codigo" [(ngModel)]="valorModal" maxlength="6" autocomplete="off" class="code-input" required />
                <small>El cliente lo muestra en su ticket. El personal no lo ve en el sistema.</small>
              </label>
            } @else if (a.pide === 'motivo') {
              <label class="fs-field">
                <span>Motivo</span>
                <textarea name="motivo" [(ngModel)]="valorModal" rows="3" maxlength="250" required></textarea>
                <small>El cliente verá este motivo en su notificación.</small>
              </label>
            } @else {
              <p>¿Confirmas el cambio a <strong>{{ etiquetaAccion[a.destino] }}</strong>?</p>
            }
            @if (errorModal()) { <p class="fs-alert fs-alert--error">{{ errorModal() }}</p> }
            <div class="fs-modal-actions">
              <button type="button" class="fs-btn fs-btn--ghost" (click)="accion.set(null)">Volver</button>
              <button type="submit" class="fs-btn" [disabled]="(a.pide !== null && !valorModal.trim()) || procesando() !== null">Confirmar</button>
            </div>
          </form>
        </div>
      }
    </section>
  `,
  styleUrl: './admin-orders.page.scss',
})
export class AdminOrdersPage implements OnInit {
  private readonly pedidosService = inject(PedidosService);
  private readonly route = inject(ActivatedRoute);
  private readonly toast = inject(ToastService);

  protected readonly franja = FRANJA_INFO;
  protected readonly metodo = METODO_PAGO_INFO;
  protected readonly etiquetaAccion = ACCION_ESTADO as Record<EstadoPedido, string>;
  protected readonly vistas: { valor: Vista; etiqueta: string }[] = [
    { valor: 'PAGOS', etiqueta: 'Pagos por validar' },
    { valor: 'PREPARAR', etiqueta: 'Por preparar' },
    { valor: 'LISTOS', etiqueta: 'Listos para recoger' },
    { valor: 'HOY', etiqueta: 'Recojo hoy' },
    { valor: 'TODOS', etiqueta: 'Todos' },
  ];

  protected readonly pedidos = signal<Pedido[]>([]);
  protected readonly cargando = signal(true);
  protected readonly error = signal<string | null>(null);
  protected readonly vista = signal<Vista>('PAGOS');
  protected readonly procesando = signal<string | null>(null);
  protected readonly accion = signal<AccionPendiente | null>(null);
  protected readonly errorModal = signal<string | null>(null);
  protected readonly busqueda = signal('');
  protected valorModal = '';
  private readonly hoy = fechaIsoLocal(new Date());

  protected readonly franjas: FranjaHoraria[] = ['MANANA', 'TARDE', 'NOCHE'];
  protected readonly franjaFiltro = signal<FranjaHoraria | ''>('');
  protected readonly porPagina = 10;
  protected readonly paginaActual = signal(1);

  private readonly buscados = computed(() => {
    const texto = this.busqueda().trim().toLowerCase();
    return this.pedidos()
      .filter((p) => !this.franjaFiltro() || p.franjaHoraria === this.franjaFiltro())
      .filter((p) => !texto || this.textoBusqueda(p).includes(texto));
  });

  protected readonly filtrados = computed(() => this.buscados().filter((p) => this.enVista(p, this.vista())));
  protected readonly pagina = computed(() => paginar(this.filtrados(), this.paginaActual(), this.porPagina));

  protected readonly opcionesVista = computed<OpcionFiltro[]>(() =>
    this.vistas.map((v) => ({
      valor: v.valor,
      etiqueta: v.etiqueta,
      cantidad: this.buscados().filter((p) => this.enVista(p, v.valor)).length,
      tono: TONO_VISTA[v.valor],
    })),
  );

  constructor() {
    effect(() => {
      this.vista();
      this.busqueda();
      this.franjaFiltro();
      this.paginaActual.set(1);
    });
  }

  ngOnInit(): void {
    const params = this.route.snapshot.queryParamMap;
    const vista = params.get('vista');
    if (this.vistas.some((v) => v.valor === vista)) {
      this.vista.set(vista as Vista);
    }
    this.busqueda.set(params.get('q') ?? '');
    this.cargar();
  }

  protected cargar(): void {
    this.cargando.set(true);
    this.error.set(null);
    this.pedidosService.listarTodos().subscribe({
      next: (lista) => {
        this.pedidos.set(lista);
        this.cargando.set(false);
      },
      error: (err) => {
        this.error.set(mensajeDeError(err));
        this.cargando.set(false);
      },
    });
  }

  protected accionesDe(p: Pedido): EstadoPedido[] {
    return (p.estadosSiguientes ?? []).filter((e) => e !== 'PAGO_POR_VALIDAR');
  }

  protected esPeligrosa(destino: EstadoPedido): boolean {
    return ACCION_PELIGROSA.has(destino);
  }

  protected codigo(id: string): string {
    return codigoCorto(id);
  }

  protected iniciar(pedido: Pedido, destino: EstadoPedido): void {
    const pide = destino === 'ENTREGADO' ? 'codigo' : destino === 'CANCELADO' || destino === 'PENDIENTE_PAGO' ? 'motivo' : null;
    this.valorModal = '';
    this.errorModal.set(null);
    if (pide === null && !this.esPeligrosa(destino)) {
      this.ejecutar({ pedido, destino, pide });
      return;
    }
    this.accion.set({ pedido, destino, pide });
  }

  protected confirmar(a: AccionPendiente): void {
    this.ejecutar(a);
  }

  private ejecutar(a: AccionPendiente): void {
    this.procesando.set(a.pedido.id);
    const extra = a.pide === 'codigo' ? { codigo: this.valorModal } : a.pide === 'motivo' ? { motivo: this.valorModal } : {};
    this.pedidosService.cambiarEstado(a.pedido.id, a.destino, extra).subscribe({
      next: (actualizado) => {
        this.pedidos.update((lista) => lista.map((p) => (p.id === actualizado.id ? actualizado : p)));
        this.procesando.set(null);
        this.accion.set(null);
        this.toast.mostrar('Pedido actualizado', `${codigoCorto(actualizado.id)} · ${this.etiquetaAccion[a.destino]}`, 'success');
      },
      error: (err) => {
        this.procesando.set(null);
        const mensaje = mensajeDeError(err);
        if (this.accion()) {
          this.errorModal.set(mensaje);
        } else {
          this.toast.mostrar('No se pudo actualizar', mensaje, 'error');
        }
        this.refrescar(a.pedido.id);
      },
    });
  }

  private refrescar(id: string): void {
    this.pedidosService.buscar(id).subscribe({
      next: (p) => this.pedidos.update((lista) => lista.map((x) => (x.id === p.id ? p : x))),
      error: () => undefined,
    });
  }

  private enVista(p: Pedido, vista: Vista): boolean {
    switch (vista) {
      case 'PAGOS':
        return p.estado === 'PAGO_POR_VALIDAR';
      case 'PREPARAR':
        return p.estado === 'PAGADO' || p.estado === 'EN_PREPARACION';
      case 'LISTOS':
        return p.estado === 'LISTO_PARA_RECOJO';
      case 'HOY':
        return p.fechaRecojo === this.hoy && ['PAGADO', 'EN_PREPARACION', 'LISTO_PARA_RECOJO'].includes(p.estado);
      default:
        return true;
    }
  }

  private textoBusqueda(p: Pedido): string {
    return [codigoCorto(p.id), p.usuarioNombre, p.nombreRecoge, p.numeroOperacion].filter(Boolean).join(' ').toLowerCase();
  }
}
