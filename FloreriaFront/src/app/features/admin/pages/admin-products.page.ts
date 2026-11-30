import { Component, computed, effect, inject, signal } from '@angular/core';
import { FormControl, FormGroup, NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { forkJoin } from 'rxjs';
import { AuthService } from '../../../core/services/auth.service';
import { KpiCard } from '../../../shared/components/dashboard/kpi-card';
import { FilterChips, OpcionFiltro } from '../../../shared/components/panel/filter-chips';
import { InfoTip } from '../../../shared/components/panel/info-tip';
import { Modal } from '../../../shared/components/panel/modal';
import { paginar, Pagination } from '../../../shared/components/panel/pagination';
import { SearchField } from '../../../shared/components/panel/search-field';
import { UiIcon } from '../../../shared/components/ui-icon/ui-icon';
import { CatalogColor, CatalogOccasion, TamanoProducto } from '../../../shared/models/product.model';
import {
  adminApiErrorMessage,
  AdminDataService,
  CategoriaAdmin,
  ComponenteProductoAdmin,
  ProductoAdmin,
  ProductoAdminPayload,
} from '../services/admin-data.service';
import { ImagenesService, validarImagen } from '../services/imagenes.service';

type EstadoStock = 'TODOS' | 'DISPONIBLE' | 'BAJO' | 'AGOTADO';
type ComponenteForm = FormGroup<{ cantidad: FormControl<number>; descripcion: FormControl<string> }>;

const POR_PAGINA = 8;
const STOCK_MINIMO_DEFECTO = 5;
const SOLES = new Intl.NumberFormat('es-PE', { style: 'currency', currency: 'PEN' });
const TAMANOS: { valor: TamanoProducto; etiqueta: string }[] = [
  { valor: 'PEQUENO', etiqueta: 'Pequeño' },
  { valor: 'MEDIANO', etiqueta: 'Mediano' },
  { valor: 'GRANDE', etiqueta: 'Grande' },
];

@Component({
  selector: 'app-admin-products-page',
  imports: [ReactiveFormsModule, FilterChips, InfoTip, KpiCard, Modal, Pagination, SearchField, UiIcon],
  template: `
    <section class="fs-page fs-enter">
      <header class="fs-head">
        <div>
          <h1>Productos</h1>
          <p>Catálogo, precios y existencias de la tienda.</p>
        </div>
        <div class="fs-head__actions">
          <button type="button" class="fs-btn fs-btn--ghost" (click)="exportar()" [disabled]="filtrados().length === 0">
            <app-ui-icon name="download" [size]="16" /> Exportar
          </button>
          @if (puedeEditar()) {
            <button type="button" class="fs-btn" (click)="nuevo()">
              <app-ui-icon name="plus" [size]="16" /> Nuevo producto
            </button>
          }
        </div>
      </header>

      @if (mensajeExito()) {
        <p class="fs-alert fs-alert--success" role="status">{{ mensajeExito() }}</p>
      }
      @if (mensajeError() && !modalAbierto()) {
        <p class="fs-alert fs-alert--error" role="alert">{{ mensajeError() }}</p>
      }

      <div class="fs-metrics fs-stagger">
        <app-kpi-card etiqueta="Productos" [valor]="productos().length" [detalle]="categorias().length + ' categorías'" icono="flower" tonoIcono="success" />
        <app-kpi-card etiqueta="Disponibles" [valor]="contar('DISPONIBLE')" detalle="Con stock sobre el mínimo" icono="check" tonoIcono="info" />
        <app-kpi-card
          etiqueta="Stock bajo"
          [valor]="contar('BAJO')"
          [sub]="'/ ' + contar('AGOTADO') + ' agotados'"
          detalle="Necesitan reposición"
          icono="alert"
          tonoIcono="danger"
          [tono]="contar('AGOTADO') > 0 ? 'danger' : 'normal'"
        />
        <app-kpi-card etiqueta="Destacados" [valor]="destacados()" [detalle]="packs() + ' packs en catálogo'" icono="star" tonoIcono="rose" />
      </div>

      <div class="fs-toolbar">
        <app-search-field class="fs-toolbar__grow" [(valor)]="busqueda" placeholder="Buscar por nombre, categoría u ocasión…" />
        <select class="fs-select" [value]="categoria()" (change)="categoria.set($any($event.target).value)" aria-label="Filtrar por categoría">
          <option value="">Todas las categorías</option>
          @for (c of categorias(); track c.id) {
            <option [value]="c.id">{{ c.nombre }}</option>
          }
        </select>
        <select class="fs-select" [value]="tipo()" (change)="tipo.set($any($event.target).value)" aria-label="Filtrar por tipo">
          <option value="">Productos y packs</option>
          <option value="PRODUCTO">Solo productos</option>
          <option value="PACK">Solo packs</option>
        </select>
        @if (hayFiltros()) {
          <button type="button" class="fs-toolbar__clear" (click)="limpiarFiltros()">Limpiar</button>
        }
      </div>

      <section class="fs-panel">
        <header class="fs-panel__head">
          <app-filter-chips [opciones]="opcionesEstado()" [(seleccion)]="estado" etiqueta="Estado del stock" />
          <span class="fs-panel__meta">{{ filtrados().length }} de {{ productos().length }} productos</span>
        </header>

        @if (cargando()) {
          <div class="fs-state"><span class="fs-spinner"></span>Cargando catálogo…</div>
        } @else if (filtrados().length === 0) {
          <div class="fs-state">
            <strong>No hay productos con esos filtros</strong>
            @if (hayFiltros()) {
              <button type="button" class="fs-btn fs-btn--ghost" (click)="limpiarFiltros()">Quitar filtros</button>
            }
          </div>
        } @else {
          <div class="tabla">
            <table class="fs-table">
              <thead>
                <tr>
                  <th>Producto</th>
                  <th>Categoría</th>
                  <th>Precio</th>
                  <th>Stock</th>
                  <th>Estado</th>
                  <th><span class="sr-only">Destacado</span></th>
                  @if (puedeEditar()) {
                    <th class="fs-num">Acciones</th>
                  }
                </tr>
              </thead>
              <tbody>
                @for (p of pagina(); track p.id) {
                  <tr>
                    <td>
                      <div class="fs-cell-product">
                        <span class="fs-thumb">
                          @if (p.imagenUrl) {
                            <img [src]="p.imagenUrl" alt="" loading="lazy" />
                          } @else {
                            <app-ui-icon name="flower" [size]="18" />
                          }
                        </span>
                        <span>
                          <strong>{{ p.nombre }}</strong>
                          <small>
                            @if (p.color) {
                              <i class="fs-color-dot" [style.background]="hexDe(p.color)"></i>{{ p.color }} ·
                            }
                            {{ p.tipo === 'PACK' ? 'Pack' : tamanoDe(p.tamano) }}
                          </small>
                        </span>
                      </div>
                    </td>
                    <td>{{ p.categoriaNombre }}</td>
                    <td>
                      <span class="fs-price">
                        {{ soles(p.precio) }}
                        @if (p.precioReferencia && p.precioReferencia > p.precio) {
                          <del>{{ soles(p.precioReferencia) }}</del>
                        }
                      </span>
                    </td>
                    <td>
                      <span class="fs-stockbar">
                        <span>{{ p.stock }} <small class="minimo">/ mín. {{ minimoDe(p) }}</small></span>
                        <i><b [style.width.%]="porcentajeStock(p)" [class]="'fs-tone--' + tonoStock(p)"></b></i>
                      </span>
                    </td>
                    <td>
                      <span [class]="'fs-badge fs-badge--' + tonoStock(p)">{{ etiquetaStock(p) }}</span>
                    </td>
                    <td>
                      <button
                        type="button"
                        class="fs-icon-btn"
                        [class.fs-icon-btn--active]="p.destacado"
                        [disabled]="!puedeEditar()"
                        (click)="alternarDestacado(p)"
                        [attr.aria-label]="p.destacado ? 'Quitar de destacados' : 'Destacar en portada'"
                        [attr.aria-pressed]="!!p.destacado"
                      >
                        <app-ui-icon name="star" [size]="16" />
                      </button>
                    </td>
                    @if (puedeEditar()) {
                      <td>
                        <div class="fs-row-actions">
                          <button type="button" class="fs-icon-btn" (click)="editar(p)" [attr.aria-label]="'Editar ' + p.nombre">
                            <app-ui-icon name="edit" [size]="16" />
                          </button>
                          <button type="button" class="fs-icon-btn fs-icon-btn--danger" (click)="eliminar(p)" [attr.aria-label]="'Eliminar ' + p.nombre">
                            <app-ui-icon name="trash" [size]="16" />
                          </button>
                        </div>
                      </td>
                    }
                  </tr>
                }
              </tbody>
            </table>
          </div>
          <app-pagination [total]="filtrados().length" [porPagina]="porPagina" [(pagina)]="paginaActual" unidad="productos" />
        }
      </section>
    </section>

    <app-modal
      [abierto]="modalAbierto()"
      [titulo]="editando() ? 'Editar producto' : 'Nuevo producto'"
      [subtitulo]="editando() ? editando()!.nombre : 'Completa los datos y guarda para publicarlo.'"
      etiqueta="Catálogo"
      ancho="grande"
      (cerrar)="cerrarModal()"
    >
      <form id="form-producto" [formGroup]="form" (ngSubmit)="guardar()" novalidate>
        @if (mensajeError()) {
          <p class="fs-alert fs-alert--error" role="alert">{{ mensajeError() }}</p>
        }

        <fieldset class="fs-form-section">
          <legend>Datos básicos</legend>
          <div class="fs-form-grid">
            <label class="fs-field">
              <span>Nombre *</span>
              <input formControlName="nombre" name="nombre" maxlength="100" placeholder="Ej. Ramo de rosas rojas" />
              @if (invalido('nombre')) {
                <small class="fs-field-error">Escribe el nombre del producto.</small>
              }
            </label>
            <label class="fs-field">
              <span>Categoría *</span>
              <select formControlName="categoriaId" name="categoriaId">
                <option value="">Selecciona una categoría</option>
                @for (c of categorias(); track c.id) {
                  <option [value]="c.id">{{ c.nombre }}</option>
                }
              </select>
              @if (invalido('categoriaId')) {
                <small class="fs-field-error">Elige una categoría.</small>
              }
            </label>
            <label class="fs-field fs-span-all">
              <span>Descripción</span>
              <textarea formControlName="descripcion" name="descripcion" rows="3" maxlength="2000" placeholder="Qué incluye, flores, cuidados…"></textarea>
            </label>
            <div class="fs-field fs-span-all">
              <span>Tipo</span>
              <div class="fs-check-chips" role="radiogroup" aria-label="Tipo de producto">
                <label><input type="radio" formControlName="tipo" value="PRODUCTO" /> Producto</label>
                <label><input type="radio" formControlName="tipo" value="PACK" /> Pack / combo</label>
              </div>
            </div>
          </div>
        </fieldset>

        <fieldset class="fs-form-section">
          <legend>Precio y stock</legend>
          <div class="fs-form-grid fs-form-grid--3">
            <label class="fs-field">
              <span>Precio (S/) *</span>
              <input type="number" formControlName="precio" name="precio" min="0.01" step="0.10" />
              @if (invalido('precio')) {
                <small class="fs-field-error">El precio debe ser mayor a 0.</small>
              }
            </label>
            <label class="fs-field">
              <span>Stock *</span>
              <input type="number" formControlName="stock" name="stock" min="0" step="1" />
              @if (editando()) {
                <small>Para cambiarlo usa Inventario, así queda registrado.</small>
              } @else if (invalido('stock')) {
                <small class="fs-field-error">No puede ser negativo.</small>
              }
            </label>
            <label class="fs-field">
              <span>Stock mínimo</span>
              <input type="number" formControlName="stockMinimo" name="stockMinimo" min="0" step="1" />
              <small>Avisa cuando quede esta cantidad.</small>
            </label>
            @if (form.controls.tipo.value === 'PACK') {
              <label class="fs-field">
                <span>Valor por separado (S/)</span>
                <input type="number" formControlName="precioReferencia" name="precioReferencia" min="0" step="0.10" />
                @if (ahorro() > 0) {
                  <small>El cliente ahorra {{ ahorro() }}%.</small>
                }
              </label>
            }
            <div class="fs-field">
              <span class="fs-field__titulo">
                <label for="descuentoPorcentaje">Descuento (%)</label>
                <app-info-tip etiqueta="Para qué sirve el descuento">
                  Úsalo cuando quieras rebajar este producto, por ejemplo para liquidar flores que no se venden.
                  Se descuenta al cobrar y en la tienda se ve el precio anterior tachado. Si el producto también
                  está en una campaña, se aplica el descuento mayor.
                </app-info-tip>
              </span>
              <input id="descuentoPorcentaje" type="number" formControlName="descuentoPorcentaje" name="descuentoPorcentaje" min="0" max="100" />
            </div>
          </div>
        </fieldset>

        @if (form.controls.tipo.value === 'PACK') {
          <fieldset class="fs-form-section">
            <legend>Contenido del pack</legend>
            <div class="fs-componentes">
              @for (grupo of componentes.controls; track grupo; let i = $index) {
                <div class="fs-componente" [formGroup]="grupo">
                  <input type="number" formControlName="cantidad" min="1" step="1" [attr.aria-label]="'Cantidad del componente ' + (i + 1)" />
                  <input type="text" formControlName="descripcion" maxlength="150" placeholder="Ej. Rosas rojas" [attr.aria-label]="'Descripción del componente ' + (i + 1)" />
                  <button type="button" class="fs-icon-btn" (click)="quitarComponente(i)" [attr.aria-label]="'Quitar componente ' + (i + 1)">
                    <app-ui-icon name="trash" />
                  </button>
                </div>
              } @empty {
                <p class="fs-componentes__vacio">Agrega lo que incluye el pack, por ejemplo 12 rosas rojas o 1 caja de chocolates.</p>
              }
              <button type="button" class="fs-btn fs-btn--ghost fs-btn--sm" (click)="agregarComponente()">
                <app-ui-icon name="plus" /> Agregar componente
              </button>
            </div>
          </fieldset>
        }

        <fieldset class="fs-form-section">
          <legend>Características</legend>
          <div class="fs-form-grid">
            <label class="fs-field">
              <span>Color</span>
              <select formControlName="color" name="color">
                <option value="">Sin color</option>
                @for (c of colores(); track c.id) {
                  <option [value]="c.nombre">{{ c.nombre }}</option>
                }
              </select>
            </label>
            <label class="fs-field">
              <span>Tamaño</span>
              <select formControlName="tamano" name="tamano">
                <option value="">Sin especificar</option>
                @for (t of tamanos; track t.valor) {
                  <option [value]="t.valor">{{ t.etiqueta }}</option>
                }
              </select>
            </label>
            <div class="fs-field fs-span-all">
              <span>Ocasiones</span>
              <div class="fs-check-chips">
                @for (o of ocasiones(); track o.id) {
                  <label>
                    <input type="checkbox" [checked]="ocasionMarcada(o.nombre)" (change)="alternarOcasion(o.nombre)" />
                    {{ o.nombre }}
                  </label>
                } @empty {
                  <small>No hay ocasiones registradas.</small>
                }
              </div>
            </div>
          </div>
        </fieldset>

        <fieldset class="fs-form-section">
          <legend>Imagen y publicación</legend>
          <div class="imagen">
            <span class="fs-thumb fs-thumb--grande">
              @if (form.controls.imagenUrl.value) {
                <img [src]="form.controls.imagenUrl.value" alt="Vista previa" />
              } @else {
                <app-ui-icon name="flower" [size]="26" />
              }
            </span>
            <div class="imagen__campos">
              <div class="imagen__subida">
                <input
                  #archivoImagen
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  hidden
                  (change)="subirImagen(archivoImagen)"
                />
                <button type="button" class="fs-btn fs-btn--ghost fs-btn--sm" (click)="archivoImagen.click()" [disabled]="subiendoImagen()">
                  <app-ui-icon name="upload" [size]="16" />
                  {{ subiendoImagen() ? 'Subiendo foto…' : 'Subir foto desde tu computadora' }}
                </button>
                <small>JPG, PNG o WebP de hasta 5 MB.</small>
                @if (errorImagen()) {
                  <small class="fs-field-error" role="alert">{{ errorImagen() }}</small>
                }
              </div>
              <label class="fs-field">
                <span>O pega el enlace de la imagen</span>
                <input formControlName="imagenUrl" name="imagenUrl" placeholder="https://…" />
              </label>
              <label class="fs-switch">
                <input type="checkbox" formControlName="destacado" name="destacado" />
                Destacar en la portada de la tienda
              </label>
            </div>
          </div>
        </fieldset>
      </form>

      <ng-container modal-pie>
        <button type="button" class="fs-btn fs-btn--ghost" (click)="cerrarModal()">Cancelar</button>
        <button type="submit" form="form-producto" class="fs-btn" [disabled]="guardando()">
          {{ guardando() ? 'Guardando…' : editando() ? 'Guardar cambios' : 'Crear producto' }}
        </button>
      </ng-container>
    </app-modal>
  `,
  styleUrl: './admin-products.page.scss',
})
export class AdminProductsPage {
  private readonly api = inject(AdminDataService);
  private readonly imagenes = inject(ImagenesService);
  private readonly auth = inject(AuthService);
  private readonly fb = inject(NonNullableFormBuilder);
  private readonly ruta = inject(ActivatedRoute, { optional: true });

  protected readonly porPagina = POR_PAGINA;
  protected readonly tamanos = TAMANOS;
  protected readonly productos = signal<ProductoAdmin[]>([]);
  protected readonly categorias = signal<CategoriaAdmin[]>([]);
  protected readonly colores = signal<CatalogColor[]>([]);
  protected readonly ocasiones = signal<CatalogOccasion[]>([]);
  protected readonly cargando = signal(true);
  protected readonly guardando = signal(false);
  protected readonly modalAbierto = signal(false);
  protected readonly editando = signal<ProductoAdmin | null>(null);
  protected readonly ocasionesElegidas = signal<string[]>([]);
  protected readonly mensajeExito = signal('');
  protected readonly mensajeError = signal('');

  protected readonly busqueda = signal('');
  protected readonly categoria = signal('');
  protected readonly tipo = signal('');
  protected readonly estado = signal<EstadoStock>('TODOS');
  protected readonly paginaActual = signal(1);

  protected readonly puedeEditar = computed(() => this.auth.hasRole('ADMINISTRADOR'));
  protected readonly destacados = computed(() => this.productos().filter((p) => p.destacado).length);
  protected readonly packs = computed(() => this.productos().filter((p) => p.tipo === 'PACK').length);
  protected readonly hayFiltros = computed(
    () => !!this.busqueda().trim() || !!this.categoria() || !!this.tipo() || this.estado() !== 'TODOS',
  );

  private readonly baseFiltrada = computed(() => {
    const texto = this.busqueda().trim().toLocaleLowerCase();
    return this.productos().filter(
      (p) =>
        (!this.categoria() || this.categoriaIdDe(p) === this.categoria()) &&
        (!this.tipo() || (p.tipo ?? 'PRODUCTO') === this.tipo()) &&
        (!texto || [p.nombre, p.categoriaNombre, p.color, ...(p.ocasiones ?? [])].join(' ').toLocaleLowerCase().includes(texto)),
    );
  });

  protected readonly filtrados = computed(() =>
    this.baseFiltrada().filter((p) => this.estado() === 'TODOS' || this.estadoDe(p) === this.estado()),
  );
  protected readonly pagina = computed(() => paginar(this.filtrados(), this.paginaActual(), POR_PAGINA));

  protected readonly opcionesEstado = computed<OpcionFiltro[]>(() => {
    const base = this.baseFiltrada();
    const cuenta = (e: EstadoStock) => base.filter((p) => this.estadoDe(p) === e).length;
    return [
      { valor: 'TODOS', etiqueta: 'Todos', cantidad: base.length },
      { valor: 'DISPONIBLE', etiqueta: 'Disponibles', cantidad: cuenta('DISPONIBLE'), tono: 'success' },
      { valor: 'BAJO', etiqueta: 'Stock bajo', cantidad: cuenta('BAJO'), tono: 'warning' },
      { valor: 'AGOTADO', etiqueta: 'Agotados', cantidad: cuenta('AGOTADO'), tono: 'danger' },
    ];
  });

  protected readonly form = this.fb.group({
    nombre: ['', [Validators.required, Validators.maxLength(100)]],
    categoriaId: ['', Validators.required],
    descripcion: [''],
    tipo: ['PRODUCTO' as 'PRODUCTO' | 'PACK'],
    precio: [1, [Validators.required, Validators.min(0.01)]],
    precioReferencia: [null as number | null],
    descuentoPorcentaje: [null as number | null, [Validators.min(0), Validators.max(100)]],
    stock: [0, [Validators.required, Validators.min(0)]],
    stockMinimo: [STOCK_MINIMO_DEFECTO, [Validators.min(0)]],
    color: [''],
    tamano: [''],
    imagenUrl: [''],
    destacado: [false],
  });

  protected readonly componentes = this.fb.array<ComponenteForm>([]);
  protected readonly subiendoImagen = signal(false);
  protected readonly errorImagen = signal('');

  private readonly precioForm = signal({ precio: 1, referencia: null as number | null });
  protected readonly ahorro = computed(() => {
    const { precio, referencia } = this.precioForm();
    return referencia && referencia > precio ? Math.round(((referencia - precio) / referencia) * 100) : 0;
  });

  constructor() {
    const params = this.ruta?.snapshot.queryParamMap;
    this.categoria.set(params?.get('categoria') ?? '');
    const tipo = params?.get('tipo');
    this.tipo.set(tipo === 'PACK' || tipo === 'PRODUCTO' ? tipo : '');
    this.cargar();
    this.form.valueChanges.subscribe((v) =>
      this.precioForm.set({ precio: v.precio ?? 0, referencia: v.precioReferencia ?? null }),
    );
    effect(() => {
      this.busqueda();
      this.categoria();
      this.tipo();
      this.estado();
      this.paginaActual.set(1);
    });
  }

  protected contar(estado: Exclude<EstadoStock, 'TODOS'>): number {
    return this.productos().filter((p) => this.estadoDe(p) === estado).length;
  }

  protected limpiarFiltros(): void {
    this.busqueda.set('');
    this.categoria.set('');
    this.tipo.set('');
    this.estado.set('TODOS');
  }

  protected nuevo(): void {
    this.editando.set(null);
    this.form.reset();
    this.form.controls.stock.enable();
    this.componentes.clear();
    this.ocasionesElegidas.set([]);
    this.abrirModal();
  }

  protected editar(p: ProductoAdmin): void {
    this.editando.set(p);
    this.form.setValue({
      nombre: p.nombre,
      categoriaId: this.categoriaIdDe(p),
      descripcion: p.descripcion ?? '',
      tipo: p.tipo ?? 'PRODUCTO',
      precio: p.precio,
      precioReferencia: p.precioReferencia ?? null,
      descuentoPorcentaje: p.descuentoPorcentaje ?? null,
      stock: p.stock,
      stockMinimo: this.minimoDe(p),
      color: p.color ?? '',
      tamano: p.tamano ? String(p.tamano).toUpperCase() : '',
      imagenUrl: p.imagenUrl ?? '',
      destacado: Boolean(p.destacado),
    });
    this.form.controls.stock.disable();
    this.componentes.clear();
    (p.componentes ?? []).forEach((c) => this.agregarComponente(c));
    this.ocasionesElegidas.set([...(p.ocasiones ?? [])]);
    this.abrirModal();
  }

  protected cerrarModal(): void {
    this.modalAbierto.set(false);
    this.mensajeError.set('');
  }

  protected invalido(campo: 'nombre' | 'categoriaId' | 'precio' | 'stock'): boolean {
    const control = this.form.controls[campo];
    return control.invalid && (control.touched || control.dirty);
  }

  protected ocasionMarcada(nombre: string): boolean {
    return this.ocasionesElegidas().includes(nombre);
  }

  protected alternarOcasion(nombre: string): void {
    this.ocasionesElegidas.update((lista) =>
      lista.includes(nombre) ? lista.filter((o) => o !== nombre) : [...lista, nombre],
    );
  }

  protected agregarComponente(c: ComponenteProductoAdmin = { cantidad: 1, descripcion: '' }): void {
    this.componentes.push(
      this.fb.group({
        cantidad: [c.cantidad, [Validators.required, Validators.min(1)]],
        descripcion: [c.descripcion, [Validators.required, Validators.maxLength(150)]],
      }),
    );
  }

  protected subirImagen(selector: HTMLInputElement): void {
    const archivo = selector.files?.[0];
    selector.value = '';
    if (!archivo) return;
    const error = validarImagen(archivo);
    this.errorImagen.set(error ?? '');
    if (error) return;
    this.subiendoImagen.set(true);
    this.imagenes.subir(archivo).subscribe({
      next: (url) => {
        this.form.controls.imagenUrl.setValue(url);
        this.form.controls.imagenUrl.markAsDirty();
        this.subiendoImagen.set(false);
      },
      error: (e: unknown) => {
        this.subiendoImagen.set(false);
        this.errorImagen.set(adminApiErrorMessage(e, 'No se pudo subir la foto. Inténtalo otra vez.'));
      },
    });
  }

  protected quitarComponente(indice: number): void {
    this.componentes.removeAt(indice);
  }

  protected guardar(): void {
    const esPack = this.form.controls.tipo.value === 'PACK';
    if (this.form.invalid || (esPack && this.componentes.invalid)) {
      this.form.markAllAsTouched();
      this.componentes.markAllAsTouched();
      return;
    }
    if (esPack && !this.componentes.length) {
      this.mensajeError.set('Agrega al menos un componente al pack.');
      return;
    }
    const actual = this.editando();
    this.enviar(actual, this.payloadDesdeFormulario(actual), actual ? 'Producto actualizado.' : 'Producto agregado.');
  }

  protected alternarDestacado(p: ProductoAdmin): void {
    const payload = { ...this.payloadDesdeProducto(p), destacado: !p.destacado };
    this.api.saveProduct(p.id, payload).subscribe({
      next: (guardado) => this.productos.update((lista) => lista.map((x) => (x.id === p.id ? { ...x, ...guardado } : x))),
      error: (error: unknown) => this.mensajeError.set(adminApiErrorMessage(error, 'No se pudo actualizar el producto.')),
    });
  }

  protected eliminar(p: ProductoAdmin): void {
    if (!window.confirm(`¿Eliminar "${p.nombre}" del catálogo? Esta acción no se puede deshacer.`)) return;
    this.limpiarMensajes();
    this.api.deleteProduct(p.id).subscribe({
      next: () => {
        this.mensajeExito.set('Producto eliminado.');
        this.cargar();
      },
      error: (error: unknown) =>
        this.mensajeError.set(adminApiErrorMessage(error, 'No se pudo eliminar el producto. Inténtalo otra vez.')),
    });
  }

  protected exportar(): void {
    const filas = [
      ['Producto', 'Categoría', 'Tipo', 'Precio', 'Stock', 'Stock mínimo', 'Estado', 'Color', 'Destacado'],
      ...this.filtrados().map((p) => [
        p.nombre,
        p.categoriaNombre,
        p.tipo ?? 'PRODUCTO',
        p.precio.toFixed(2),
        String(p.stock),
        String(this.minimoDe(p)),
        this.etiquetaStock(p),
        p.color ?? '',
        p.destacado ? 'Sí' : 'No',
      ]),
    ];
    const csv = filas.map((fila) => fila.map((c) => `"${c.replaceAll('"', '""')}"`).join(';')).join('\r\n');
    const enlace = document.createElement('a');
    enlace.href = URL.createObjectURL(new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8' }));
    enlace.download = 'productos-floriasmart.csv';
    enlace.click();
    URL.revokeObjectURL(enlace.href);
  }

  protected soles(valor: number): string {
    return SOLES.format(valor);
  }

  protected hexDe(color: string): string {
    return this.colores().find((c) => c.nombre === color)?.hex ?? '#d9d3cc';
  }

  protected tamanoDe(tamano: string | null): string {
    return TAMANOS.find((t) => t.valor === String(tamano).toUpperCase())?.etiqueta ?? 'Sin tamaño';
  }

  protected minimoDe(p: ProductoAdmin): number {
    return p.stockMinimo ?? STOCK_MINIMO_DEFECTO;
  }

  protected porcentajeStock(p: ProductoAdmin): number {
    return Math.min(100, (p.stock / Math.max(1, this.minimoDe(p) * 3)) * 100);
  }

  protected tonoStock(p: ProductoAdmin): 'success' | 'warning' | 'danger' {
    const estado = this.estadoDe(p);
    return estado === 'AGOTADO' ? 'danger' : estado === 'BAJO' ? 'warning' : 'success';
  }

  protected etiquetaStock(p: ProductoAdmin): string {
    const estado = this.estadoDe(p);
    return estado === 'AGOTADO' ? 'Agotado' : estado === 'BAJO' ? 'Stock bajo' : 'Disponible';
  }

  private estadoDe(p: ProductoAdmin): Exclude<EstadoStock, 'TODOS'> {
    if (p.stock <= 0) return 'AGOTADO';
    return p.stock <= this.minimoDe(p) ? 'BAJO' : 'DISPONIBLE';
  }

  private categoriaIdDe(p: ProductoAdmin): string {
    return p.categoriaId ?? this.categorias().find((c) => c.nombre === p.categoriaNombre)?.id ?? '';
  }

  private abrirModal(): void {
    this.limpiarMensajes();
    this.errorImagen.set('');
    this.modalAbierto.set(true);
  }

  private limpiarMensajes(): void {
    this.mensajeExito.set('');
    this.mensajeError.set('');
  }

  private payloadDesdeFormulario(actual: ProductoAdmin | null): ProductoAdminPayload {
    const v = this.form.getRawValue();
    const tamano = TAMANOS.some((t) => t.valor === v.tamano) ? (v.tamano as TamanoProducto) : null;
    return {
      nombre: v.nombre.trim(),
      categoriaId: v.categoriaId,
      descripcion: v.descripcion.trim(),
      tipo: v.tipo,
      precio: v.precio,
      precioReferencia: v.tipo === 'PACK' && v.precioReferencia && v.precioReferencia > 0 ? v.precioReferencia : null,
      descuentoPorcentaje: v.descuentoPorcentaje !== null && v.descuentoPorcentaje >= 0 ? v.descuentoPorcentaje : null,
      stock: v.stock,
      stockMinimo: v.stockMinimo ?? STOCK_MINIMO_DEFECTO,
      color: v.color || null,
      tamano,
      imagenUrl: v.imagenUrl.trim(),
      destacado: v.destacado,
      ocasiones: this.ocasionesElegidas(),
      imagenesGaleria: actual?.imagenesGaleria ?? [],
      componentes: v.tipo === 'PACK'
        ? this.componentes.getRawValue().map((c) => ({ cantidad: c.cantidad, descripcion: c.descripcion.trim() }))
        : [],
      fechaValidez: actual?.fechaValidez ?? null,
    };
  }

  private payloadDesdeProducto(p: ProductoAdmin): ProductoAdminPayload {
    const tamano = TAMANOS.find((t) => t.valor === String(p.tamano).toUpperCase())?.valor ?? null;
    return {
      nombre: p.nombre,
      categoriaId: this.categoriaIdDe(p),
      descripcion: p.descripcion ?? '',
      tipo: p.tipo ?? 'PRODUCTO',
      precio: p.precio,
      precioReferencia: p.precioReferencia ?? null,
      descuentoPorcentaje: p.descuentoPorcentaje ?? null,
      stock: p.stock,
      stockMinimo: this.minimoDe(p),
      color: p.color,
      tamano,
      imagenUrl: p.imagenUrl ?? '',
      destacado: Boolean(p.destacado),
      ocasiones: p.ocasiones ?? [],
      imagenesGaleria: p.imagenesGaleria ?? [],
      componentes: p.componentes ?? [],
      fechaValidez: p.fechaValidez,
    };
  }

  private enviar(actual: ProductoAdmin | null, payload: ProductoAdminPayload, exito: string): void {
    this.guardando.set(true);
    this.mensajeError.set('');
    this.api.saveProduct(actual?.id ?? null, payload).subscribe({
      next: () => {
        this.guardando.set(false);
        this.modalAbierto.set(false);
        this.mensajeExito.set(exito);
        this.cargar();
      },
      error: (error: unknown) => {
        this.guardando.set(false);
        this.mensajeError.set(adminApiErrorMessage(error, 'No se pudo guardar el producto. Revisa los datos e inténtalo otra vez.'));
      },
    });
  }

  private cargar(): void {
    this.cargando.set(true);
    forkJoin({
      productos: this.api.listProducts(),
      categorias: this.api.listCategories(),
      colores: this.api.listColors(),
      ocasiones: this.api.listOccasions(),
    }).subscribe({
      next: ({ productos, categorias, colores, ocasiones }) => {
        this.productos.set(productos);
        this.categorias.set(categorias);
        this.colores.set(colores);
        this.ocasiones.set(ocasiones);
        this.cargando.set(false);
      },
      error: (error: unknown) => {
        this.mensajeError.set(adminApiErrorMessage(error, 'No se pudo cargar el catálogo de productos.'));
        this.cargando.set(false);
      },
    });
  }
}
