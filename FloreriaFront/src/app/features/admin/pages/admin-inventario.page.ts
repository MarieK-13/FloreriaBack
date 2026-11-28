import { DatePipe } from '@angular/common';
import { Component, computed, effect, inject, OnInit, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { mensajeDeError } from '../../../core/errors/app-error';
import { AuthService } from '../../../core/services/auth.service';
import { KpiCard } from '../../../shared/components/dashboard/kpi-card';
import { FilterChips, OpcionFiltro } from '../../../shared/components/panel/filter-chips';
import { paginar, Pagination } from '../../../shared/components/panel/pagination';
import { SearchField } from '../../../shared/components/panel/search-field';
import { UiIcon } from '../../../shared/components/ui-icon/ui-icon';
import { ToastService } from '../../../shared/components/toast-notification/service/toast.service';
import {
  EstadoStock,
  InventarioItem,
  InventarioService,
  MotivoAjuste,
  MovimientoInventario,
  TIPO_MOVIMIENTO_LABEL,
} from '../services/inventario.service';

type Filtro = 'TODOS' | EstadoStock;
type Modal = { tipo: 'entrada' | 'ajuste'; item: InventarioItem } | null;

const SOLES = new Intl.NumberFormat('es-PE', { style: 'currency', currency: 'PEN' });

const ESTADO_STOCK: Record<EstadoStock, { etiqueta: string; tono: string }> = {
  AGOTADO: { etiqueta: 'Agotado', tono: 'danger' },
  BAJO: { etiqueta: 'Stock bajo', tono: 'warning' },
  OK: { etiqueta: 'OK', tono: 'success' },
};

@Component({
  selector: 'app-admin-inventario-page',
  imports: [DatePipe, ReactiveFormsModule, FilterChips, KpiCard, Pagination, SearchField, UiIcon],
  template: `
    <section class="fs-page fs-enter">
      <header class="fs-head">
        <div>
          <h1>Inventario</h1>
          <p>Stock actual, alertas y reposición de mercadería.</p>
        </div>
        <div class="fs-head__actions">
          <button type="button" class="fs-btn fs-btn--ghost" [class.is-on]="verMovimientos()" (click)="alternarMovimientos()">
            <app-ui-icon name="clock" [size]="16" /> {{ verMovimientos() ? 'Ver stock' : 'Movimientos' }}
          </button>
        </div>
      </header>

      <div class="fs-metrics fs-stagger">
        <app-kpi-card etiqueta="Productos" [valor]="items().length" detalle="En el catálogo" icono="package" tonoIcono="success" />
        <app-kpi-card etiqueta="En stock" [valor]="contar('OK') + contar('BAJO')" detalle="Disponibles para vender" icono="check" tonoIcono="info" />
        <app-kpi-card etiqueta="Stock bajo" [valor]="contar('BAJO')" detalle="Por debajo del mínimo" icono="alert" tonoIcono="warning" [tono]="contar('BAJO') > 0 ? 'warning' : 'normal'" />
        <app-kpi-card etiqueta="Agotados" [valor]="contar('AGOTADO')" detalle="No se pueden vender" icono="x" tonoIcono="danger" [tono]="contar('AGOTADO') > 0 ? 'danger' : 'normal'" />
      </div>

      @if (contar('AGOTADO') + contar('BAJO') > 0) {
        <p class="fs-alert fs-alert--warning">⚠ {{ alerta() }}</p>
      }

      @if (!verMovimientos()) {
        <div class="fs-toolbar">
          <app-search-field class="fs-toolbar__grow" [(valor)]="busqueda" placeholder="Buscar producto…" />
          <app-filter-chips [opciones]="opcionesFiltro()" [(seleccion)]="filtro" etiqueta="Filtrar inventario" />
        </div>
      }

      <section class="fs-panel">
        <header class="fs-panel__head">
          <h2>{{ verMovimientos() ? 'Últimos movimientos' : 'Existencias' }}</h2>
          <span class="fs-panel__meta">{{ verMovimientos() ? movimientos().length + ' registros' : filtrados().length + ' productos' }}</span>
        </header>
      @if (error()) {
        <div class="fs-state"><strong>{{ error() }}</strong><button type="button" class="fs-btn" (click)="cargar()">Reintentar</button></div>
      } @else if (verMovimientos()) {
        <div class="tabla">
          <table class="fs-table">
            <thead><tr><th>Fecha</th><th>Producto</th><th>Tipo</th><th class="fs-num">Cantidad</th><th class="fs-num">Stock</th><th class="fs-num">Costo</th><th>Proveedor / nota</th><th>Usuario</th></tr></thead>
            <tbody>
              @for (m of movimientosPagina(); track m.id) {
                <tr>
                  <td>{{ m.fecha | date: 'd MMM HH:mm' }}</td>
                  <td>{{ m.productoNombre }}</td>
                  <td>{{ tipoLabel[m.tipo] }}</td>
                  <td class="fs-num" [class.pos]="m.cantidad > 0" [class.neg]="m.cantidad < 0">{{ m.cantidad > 0 ? '+' : '' }}{{ m.cantidad }}</td>
                  <td class="fs-num">{{ m.stockAntes }} → {{ m.stockDespues }}</td>
                  <td class="fs-num">
                    @if (m.costoTotal !== null) {
                      <strong>{{ soles(m.costoTotal) }}</strong>
                      <small class="sub">{{ soles(m.costoUnitario ?? 0) }} c/u</small>
                    } @else { — }
                  </td>
                  <td class="note">{{ m.proveedor || '' }}{{ m.proveedor && m.nota ? ' · ' : '' }}{{ m.nota || (m.proveedor ? '' : '—') }}</td>
                  <td>{{ m.usuarioNombre }}</td>
                </tr>
              } @empty {
                <tr><td colspan="8" class="muted">Sin movimientos registrados.</td></tr>
              }
            </tbody>
          </table>
        </div>
        <app-pagination [total]="movimientos().length" [porPagina]="porPagina" [(pagina)]="paginaMov" unidad="movimientos" />
      } @else {
        <div class="tabla">
          <table class="fs-table">
            <thead><tr><th>Producto</th><th>Categoría</th><th>Stock</th><th>Estado</th><th class="fs-num">Acciones</th></tr></thead>
            <tbody>
              @for (item of stockPagina(); track item.productoId) {
                <tr>
                  <td>
                    <div class="fs-cell-product">
                      <span class="fs-thumb">
                        @if (item.imagenUrl) { <img [src]="item.imagenUrl" alt="" loading="lazy" /> } @else { <app-ui-icon name="flower" [size]="18" /> }
                      </span>
                      <strong>{{ item.nombre }}</strong>
                    </div>
                  </td>
                  <td>{{ item.categoriaNombre || '—' }}</td>
                  <td>
                    <span class="fs-stockbar">
                      <span>{{ item.stock }} <small class="minimo">/ mín. {{ item.stockMinimo }}</small></span>
                      <i><b [style.width.%]="porcentaje(item)" [class]="'fs-tone--' + estado[item.estado].tono"></b></i>
                    </span>
                  </td>
                  <td><span class="fs-badge" [class]="'fs-badge fs-badge--' + estado[item.estado].tono">{{ estado[item.estado].etiqueta }}</span></td>
                  <td>
                    <div class="fs-row-actions">
                      <button type="button" class="fs-btn fs-btn--sm" (click)="abrir('entrada', item)"><app-ui-icon name="plus" [size]="14" /> Reponer</button>
                      @if (esAdmin()) {
                        <button type="button" class="fs-icon-btn" (click)="abrir('ajuste', item)" [attr.aria-label]="'Ajustar stock de ' + item.nombre">
                          <app-ui-icon name="edit" [size]="16" />
                        </button>
                      }
                    </div>
                  </td>
                </tr>
              } @empty {
                <tr><td colspan="5" class="muted">{{ cargando() ? 'Cargando…' : 'Sin productos para este filtro.' }}</td></tr>
              }
            </tbody>
          </table>
        </div>
        <app-pagination [total]="filtrados().length" [porPagina]="porPagina" [(pagina)]="paginaStock" unidad="productos" />
      }

      </section>

      @if (modal(); as m) {
        <div class="fs-modal-backdrop" (click)="modal.set(null)">
          @if (m.tipo === 'entrada') {
            <form class="fs-modal" role="dialog" aria-modal="true" [formGroup]="entradaForm" (ngSubmit)="guardarEntrada(m.item)" (click)="$event.stopPropagation()">
              <h2>Reponer {{ m.item.nombre }}</h2>
              <p class="muted">Hay {{ m.item.stock }} en stock. Registra lo que llegó y cuánto pagaste.</p>
              <div class="form">
                <div class="fs-grid-2">
                  <label class="fs-field"><span>Cantidad que llegó *</span><input type="number" min="1" formControlName="cantidad" /></label>
                  <label class="fs-field">
                    <span>Total pagado al proveedor (S/)</span>
                    <input type="number" min="0" step="0.10" formControlName="costoTotal" placeholder="Ej. 125.00" />
                  </label>
                </div>
                @if (costoPorUnidad(); as unidad) {
                  <p class="costo">Te cuesta <strong>{{ unidad }}</strong> por unidad. Quedarán {{ m.item.stock + (entradaForm.controls.cantidad.value || 0) }} en stock.</p>
                }
                <label class="fs-field"><span>Proveedor</span><input formControlName="proveedor" maxlength="120" placeholder="Ej. Vivero Ica" /></label>
                <label class="fs-field"><span>Nota</span><input formControlName="nota" maxlength="250" placeholder="Ej. Boleta 001-2345" /></label>
              </div>
              @if (errorModal()) { <p class="fs-alert fs-alert--error">{{ errorModal() }}</p> }
              <div class="fs-modal-actions">
                <button type="button" class="fs-btn fs-btn--ghost" (click)="modal.set(null)">Cancelar</button>
                <button type="submit" class="fs-btn" [disabled]="entradaForm.invalid || guardando()">Registrar entrada</button>
              </div>
            </form>
          } @else {
            <form class="fs-modal" role="dialog" aria-modal="true" [formGroup]="ajusteForm" (ngSubmit)="guardarAjuste(m.item)" (click)="$event.stopPropagation()">
              <h2>Ajustar · {{ m.item.nombre }}</h2>
              <p class="muted">Stock en sistema: {{ m.item.stock }}</p>
              <div class="form">
                <div class="fs-grid-2">
                  <label class="fs-field"><span>Stock real</span><input type="number" min="0" formControlName="nuevoStock" /></label>
                  <label class="fs-field"><span>Motivo</span>
                    <select formControlName="motivo">
                      @for (motivo of motivos; track motivo.valor) { <option [value]="motivo.valor">{{ motivo.etiqueta }}</option> }
                    </select>
                  </label>
                </div>
                <label class="fs-field"><span>Explica el ajuste</span><textarea rows="2" formControlName="nota" maxlength="250"></textarea></label>
              </div>
              @if (errorModal()) { <p class="fs-alert fs-alert--error">{{ errorModal() }}</p> }
              <div class="fs-modal-actions">
                <button type="button" class="fs-btn fs-btn--ghost" (click)="modal.set(null)">Cancelar</button>
                <button type="submit" class="fs-btn" [disabled]="ajusteForm.invalid || guardando()">Guardar ajuste</button>
              </div>
            </form>
          }
        </div>
      }
    </section>
  `,
  styleUrl: './admin-inventario.page.scss',
})
export class AdminInventarioPage implements OnInit {
  private readonly inventario = inject(InventarioService);
  private readonly auth = inject(AuthService);
  private readonly toast = inject(ToastService);
  private readonly fb = inject(FormBuilder);
  private readonly route = inject(ActivatedRoute);
  private reponerPendiente = this.route.snapshot.queryParamMap.get('reponer');

  protected readonly estado = ESTADO_STOCK;
  protected readonly tipoLabel = TIPO_MOVIMIENTO_LABEL;
  protected readonly filtros: { valor: Filtro; etiqueta: string }[] = [
    { valor: 'TODOS', etiqueta: 'Todos' },
    { valor: 'AGOTADO', etiqueta: 'Agotados' },
    { valor: 'BAJO', etiqueta: 'Stock bajo' },
    { valor: 'OK', etiqueta: 'OK' },
  ];
  protected readonly motivos: { valor: MotivoAjuste; etiqueta: string }[] = [
    { valor: 'CONTEO', etiqueta: 'Conteo físico' },
    { valor: 'MERMA', etiqueta: 'Merma' },
    { valor: 'DANIO', etiqueta: 'Daño' },
    { valor: 'VENCIDO', etiqueta: 'Vencido / marchito' },
  ];

  protected readonly items = signal<InventarioItem[]>([]);
  protected readonly movimientos = signal<MovimientoInventario[]>([]);
  protected readonly filtro = signal<Filtro>('TODOS');
  protected readonly busqueda = signal('');
  protected readonly verMovimientos = signal(false);
  protected readonly cargando = signal(true);
  protected readonly error = signal<string | null>(null);
  protected readonly modal = signal<Modal>(null);
  protected readonly guardando = signal(false);
  protected readonly errorModal = signal<string | null>(null);

  protected readonly esAdmin = computed(() => this.auth.user()?.role === 'ADMINISTRADOR');
  protected readonly filtrados = computed(() => {
    const texto = this.busqueda().trim().toLowerCase();
    return this.items().filter(
      (i) => (this.filtro() === 'TODOS' || i.estado === this.filtro()) && (!texto || i.nombre.toLowerCase().includes(texto)),
    );
  });
  protected readonly alerta = computed(() => {
    const critico = this.items().find((i) => i.estado !== 'OK');
    if (!critico) return '';
    return critico.estado === 'AGOTADO'
      ? `"${critico.nombre}" está agotado.`
      : `"${critico.nombre}" tiene solamente ${critico.stock} unidades disponibles.`;
  });

  protected readonly entradaForm = this.fb.nonNullable.group({
    cantidad: [1, [Validators.required, Validators.min(1), Validators.max(10000)]],
    proveedor: [''],
    costoTotal: [null as number | null, Validators.min(0)],
    nota: [''],
  });
  protected readonly ajusteForm = this.fb.nonNullable.group({
    nuevoStock: [0, [Validators.required, Validators.min(0)]],
    motivo: ['CONTEO' as MotivoAjuste, Validators.required],
    nota: ['', [Validators.required, Validators.maxLength(250)]],
  });

  ngOnInit(): void {
    if (this.route.snapshot.queryParamMap.get('vista') === 'movimientos') {
      this.alternarMovimientos();
    }
    const filtro = this.route.snapshot.queryParamMap.get('filtro');
    if (this.filtros.some((f) => f.valor === filtro)) {
      this.filtro.set(filtro as Filtro);
    }
    this.cargar();
  }

  protected cargar(): void {
    this.cargando.set(true);
    this.error.set(null);
    this.inventario.listar().subscribe({
      next: (lista) => {
        this.items.set(lista);
        this.cargando.set(false);
        this.abrirReposicionPendiente(lista);
      },
      error: (err) => {
        this.error.set(mensajeDeError(err));
        this.cargando.set(false);
      },
    });
  }

  private abrirReposicionPendiente(lista: InventarioItem[]): void {
    const item = lista.find((i) => i.productoId === this.reponerPendiente);
    this.reponerPendiente = null;
    if (item) {
      this.abrir('entrada', item);
    }
  }

    protected readonly opcionesFiltro = computed<OpcionFiltro[]>(() => [
    { valor: 'TODOS', etiqueta: 'Todos', cantidad: this.items().length },
    { valor: 'AGOTADO', etiqueta: 'Agotados', cantidad: this.contar('AGOTADO'), tono: 'danger' },
    { valor: 'BAJO', etiqueta: 'Stock bajo', cantidad: this.contar('BAJO'), tono: 'warning' },
    { valor: 'OK', etiqueta: 'OK', cantidad: this.contar('OK'), tono: 'success' },
  ]);

  protected readonly porPagina = 10;
  protected readonly paginaStock = signal(1);
  protected readonly paginaMov = signal(1);
  protected readonly stockPagina = computed(() => paginar(this.filtrados(), this.paginaStock(), this.porPagina));
  protected readonly movimientosPagina = computed(() => paginar(this.movimientos(), this.paginaMov(), this.porPagina));
  private readonly valoresEntrada = toSignal(this.entradaForm.valueChanges, { initialValue: this.entradaForm.getRawValue() });
  protected readonly costoPorUnidad = computed(() => {
    const { cantidad, costoTotal } = this.valoresEntrada();
    return cantidad && cantidad > 0 && costoTotal && costoTotal > 0 ? SOLES.format(costoTotal / cantidad) : null;
  });

  constructor() {
    effect(() => {
      this.filtro();
      this.busqueda();
      this.paginaStock.set(1);
    });
  }

  protected soles(valor: number): string {
    return SOLES.format(valor);
  }

  protected porcentaje(item: InventarioItem): number {
    return Math.min(100, (item.stock / Math.max(1, item.stockMinimo * 3)) * 100);
  }

  protected contar(estado: EstadoStock): number {
    return this.items().filter((i) => i.estado === estado).length;
  }

  protected alternarMovimientos(): void {
    this.verMovimientos.update((v) => !v);
    if (this.verMovimientos()) {
      this.inventario.movimientos().subscribe({
        next: (m) => this.movimientos.set(m),
        error: (err) => this.error.set(mensajeDeError(err)),
      });
    }
  }

  protected abrir(tipo: 'entrada' | 'ajuste', item: InventarioItem): void {
    this.errorModal.set(null);
    this.entradaForm.reset();
    this.ajusteForm.reset({ nuevoStock: item.stock, motivo: 'CONTEO', nota: '' });
    this.modal.set({ tipo, item });
  }

  protected guardarEntrada(item: InventarioItem): void {
    const v = this.entradaForm.getRawValue();
    this.guardar(
      this.inventario.registrarEntrada({
        productoId: item.productoId,
        cantidad: v.cantidad,
        proveedor: v.proveedor.trim() || undefined,
        costoTotal: v.costoTotal,
        nota: v.nota.trim() || undefined,
      }),
      `Se sumaron ${v.cantidad} unidades a ${item.nombre}`,
    );
  }

  protected guardarAjuste(item: InventarioItem): void {
    const v = this.ajusteForm.getRawValue();
    this.guardar(
      this.inventario.registrarAjuste({ productoId: item.productoId, nuevoStock: v.nuevoStock, motivo: v.motivo, nota: v.nota.trim() }),
      `Stock de ${item.nombre} ajustado a ${v.nuevoStock}`,
    );
  }

  private guardar(peticion: ReturnType<InventarioService['registrarEntrada']>, mensaje: string): void {
    this.guardando.set(true);
    this.errorModal.set(null);
    peticion.subscribe({
      next: () => {
        this.guardando.set(false);
        this.modal.set(null);
        this.toast.mostrar('Inventario actualizado', mensaje, 'success');
        this.cargar();
      },
      error: (err) => {
        this.guardando.set(false);
        this.errorModal.set(mensajeDeError(err));
      },
    });
  }
}
