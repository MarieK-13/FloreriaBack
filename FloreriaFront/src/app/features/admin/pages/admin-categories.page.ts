import { Component, computed, effect, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import { KpiCard } from '../../../shared/components/dashboard/kpi-card';
import { Modal } from '../../../shared/components/panel/modal';
import { paginar, Pagination } from '../../../shared/components/panel/pagination';
import { SearchField } from '../../../shared/components/panel/search-field';
import { UiIcon } from '../../../shared/components/ui-icon/ui-icon';
import { adminApiErrorMessage, AdminDataService, CategoriaAdmin, ProductoAdmin } from '../services/admin-data.service';

type Tono = 'rose' | 'success' | 'info' | 'warning' | 'danger';
const PALETA: Tono[] = ['success', 'rose', 'info', 'warning', 'danger'];
const SOLES = new Intl.NumberFormat('es-PE', { style: 'currency', currency: 'PEN' });

interface CategoriaVista extends CategoriaAdmin {
  productos: ProductoAdmin[];
  tono: Tono;
}

@Component({
  selector: 'app-admin-categories-page',
  imports: [ReactiveFormsModule, RouterLink, KpiCard, Modal, Pagination, SearchField, UiIcon],
  template: `
    <section class="fs-page fs-enter">
      <header class="fs-head">
        <div>
          <h1>Categorías y packs</h1>
          <p>Cómo se agrupa el catálogo en la tienda y qué combos ofreces.</p>
        </div>
        <div class="fs-head__actions">
          <button type="button" class="fs-btn" (click)="nueva()"><app-ui-icon name="plus" [size]="16" /> Nueva categoría</button>
        </div>
      </header>

      @if (mensajeExito()) {
        <p class="fs-alert fs-alert--success" role="status">{{ mensajeExito() }}</p>
      }
      @if (mensajeError() && !modalAbierto()) {
        <p class="fs-alert fs-alert--error" role="alert">{{ mensajeError() }}</p>
      }

      <div class="fs-metrics">
        <app-kpi-card etiqueta="Categorías" [valor]="categorias().length" detalle="Visibles en el catálogo" icono="tag" tonoIcono="success" />
        <app-kpi-card etiqueta="Sin productos" [valor]="vacias()" detalle="Conviene llenarlas u ocultarlas" icono="alert" tonoIcono="warning" [tono]="vacias() > 0 ? 'warning' : 'normal'" />
        <app-kpi-card etiqueta="Packs" [valor]="packs().length" detalle="Combos a precio especial" icono="package" tonoIcono="rose" />
        <app-kpi-card etiqueta="Ahorro promedio" [valor]="ahorroPromedio() + '%'" detalle="Que ofrecen los packs" icono="trend" tonoIcono="info" />
      </div>

      <div class="lista" data-lista>
      <div class="fs-toolbar">
        <app-search-field class="fs-toolbar__grow" [(valor)]="busqueda" placeholder="Buscar categoría…" />
      </div>

      @if (cargando()) {
        <div class="fs-card fs-state"><span class="fs-spinner"></span>Cargando categorías…</div>
      } @else {
        <div class="categorias">
          @for (c of pagina(); track c.id) {
            <article [class]="'categoria categoria--' + c.tono">
              <header class="categoria__head">
                <span class="categoria__icono"><app-ui-icon name="tag" [size]="18" /></span>
                <div class="fs-row-actions">
                  <button type="button" class="fs-icon-btn" (click)="editar(c)" [attr.aria-label]="'Editar ' + c.nombre">
                    <app-ui-icon name="edit" [size]="16" />
                  </button>
                  <button
                    type="button"
                    class="fs-icon-btn fs-icon-btn--danger"
                    (click)="eliminar(c)"
                    [disabled]="c.productos.length > 0"
                    [title]="c.productos.length > 0 ? 'Mueve o elimina sus productos antes de borrarla' : 'Eliminar'"
                    [attr.aria-label]="'Eliminar ' + c.nombre"
                  >
                    <app-ui-icon name="trash" [size]="16" />
                  </button>
                </div>
              </header>
              <h2>{{ c.nombre }}</h2>
              <p class="categoria__desc">{{ c.descripcion || 'Sin descripción' }}</p>
              <div class="categoria__cifra">
                <strong>{{ c.productos.length }}</strong>
                <span>{{ c.productos.length === 1 ? 'producto' : 'productos' }}</span>
              </div>
              @if (c.productos.length) {
                <ul class="categoria__muestra">
                  @for (p of c.productos.slice(0, 3); track p.id) {
                    <li>{{ p.nombre }}</li>
                  }
                </ul>
              }
              <a class="categoria__link" routerLink="/admin/productos" [queryParams]="{ categoria: c.id }">Ver sus productos</a>
            </article>
          } @empty {
            <div class="fs-card fs-state">
              <strong>{{ busqueda() ? 'Ninguna categoría coincide' : 'Aún no hay categorías' }}</strong>
              <button type="button" class="fs-btn fs-btn--ghost" (click)="nueva()">Crear categoría</button>
            </div>
          }
        </div>
        <app-pagination [total]="filtradas().length" [porPagina]="porPagina" [(pagina)]="paginaActual" unidad="categorías" />

        <section class="fs-panel">
          <header class="fs-panel__head">
            <h2>Packs y combos</h2>
            <a routerLink="/admin/productos" [queryParams]="{ tipo: 'PACK' }">Gestionar en Productos</a>
          </header>
          @if (packs().length === 0) {
            <p class="fs-empty">No hay packs. Crea un producto de tipo “Pack / combo” para ofrecer un precio especial.</p>
          } @else {
            <ul class="packs">
              @for (p of packs(); track p.id) {
                <li class="pack">
                  <span class="fs-thumb"><app-ui-icon name="package" [size]="18" /></span>
                  <div class="pack__info">
                    <strong>{{ p.nombre }}</strong>
                    <small>{{ p.categoriaNombre }} · quedan {{ p.stock }}</small>
                  </div>
                  <div class="pack__precio">
                    <strong>{{ soles(p.precio) }}</strong>
                    @if (p.precioReferencia && p.precioReferencia > p.precio) {
                      <del>{{ soles(p.precioReferencia) }}</del>
                    }
                  </div>
                  @if (ahorroDe(p) > 0) {
                    <span class="fs-badge fs-badge--rose">Ahorra {{ ahorroDe(p) }}%</span>
                  }
                </li>
              }
            </ul>
          }
        </section>
      }
      </div>
    </section>

    <app-modal
      [abierto]="modalAbierto()"
      [titulo]="editando() ? 'Editar categoría' : 'Nueva categoría'"
      subtitulo="Los clientes la verán como filtro en el catálogo."
      (cerrar)="cerrarModal()"
    >
      <form id="form-categoria" [formGroup]="form" (ngSubmit)="guardar()" novalidate>
        @if (mensajeError()) {
          <p class="fs-alert fs-alert--error" role="alert">{{ mensajeError() }}</p>
        }
        <div class="fs-form-grid">
          <label class="fs-field fs-span-all">
            <span>Nombre *</span>
            <input formControlName="nombre" name="nombre" maxlength="80" placeholder="Ej. Ramos" />
            @if (form.controls.nombre.invalid && form.controls.nombre.touched) {
              <small class="fs-field-error">Escribe un nombre.</small>
            }
          </label>
          <label class="fs-field fs-span-all">
            <span>Descripción</span>
            <textarea formControlName="descripcion" name="descripcion" rows="3" maxlength="250" placeholder="Qué tipo de productos incluye"></textarea>
          </label>
        </div>
      </form>
      <ng-container modal-pie>
        <button type="button" class="fs-btn fs-btn--ghost" (click)="cerrarModal()">Cancelar</button>
        <button type="submit" form="form-categoria" class="fs-btn" [disabled]="guardando()">
          {{ guardando() ? 'Guardando…' : editando() ? 'Guardar cambios' : 'Crear categoría' }}
        </button>
      </ng-container>
    </app-modal>
  `,
  styleUrl: './admin-categories.page.scss',
})
export class AdminCategoriesPage {
  private readonly api = inject(AdminDataService);
  private readonly fb = inject(NonNullableFormBuilder);

  protected readonly categorias = signal<CategoriaAdmin[]>([]);
  private readonly productos = signal<ProductoAdmin[]>([]);
  protected readonly cargando = signal(true);
  protected readonly guardando = signal(false);
  protected readonly modalAbierto = signal(false);
  protected readonly editando = signal<CategoriaAdmin | null>(null);
  protected readonly busqueda = signal('');
  protected readonly mensajeExito = signal('');
  protected readonly mensajeError = signal('');

  protected readonly form = this.fb.group({
    nombre: ['', [Validators.required, Validators.maxLength(80)]],
    descripcion: [''],
  });

  private readonly vistas = computed<CategoriaVista[]>(() =>
    this.categorias().map((c, i) => ({
      ...c,
      tono: PALETA[i % PALETA.length],
      productos: this.productos().filter((p) => p.categoriaId === c.id || (!p.categoriaId && p.categoriaNombre === c.nombre)),
    })),
  );
  protected readonly filtradas = computed(() => {
    const texto = this.busqueda().trim().toLocaleLowerCase();
    return this.vistas().filter((c) => !texto || `${c.nombre} ${c.descripcion ?? ''}`.toLocaleLowerCase().includes(texto));
  });
  protected readonly porPagina = 8;
  protected readonly paginaActual = signal(1);
  protected readonly pagina = computed(() => paginar(this.filtradas(), this.paginaActual(), this.porPagina));
  protected readonly vacias = computed(() => this.vistas().filter((c) => c.productos.length === 0).length);
  protected readonly packs = computed(() => this.productos().filter((p) => p.tipo === 'PACK'));
  protected readonly ahorroPromedio = computed(() => {
    const ahorros = this.packs().map((p) => this.ahorroDe(p)).filter((a) => a > 0);
    return ahorros.length ? Math.round(ahorros.reduce((s, a) => s + a, 0) / ahorros.length) : 0;
  });

  constructor() {
    this.cargar();
    effect(() => {
      this.busqueda();
      this.paginaActual.set(1);
    });
  }

  protected soles(valor: number): string {
    return SOLES.format(valor);
  }

  protected ahorroDe(p: ProductoAdmin): number {
    return p.precioReferencia && p.precioReferencia > p.precio
      ? Math.round(((p.precioReferencia - p.precio) / p.precioReferencia) * 100)
      : 0;
  }

  protected nueva(): void {
    this.editando.set(null);
    this.form.reset();
    this.abrirModal();
  }

  protected editar(c: CategoriaAdmin): void {
    this.editando.set(c);
    this.form.setValue({ nombre: c.nombre, descripcion: c.descripcion ?? '' });
    this.abrirModal();
  }

  protected cerrarModal(): void {
    this.modalAbierto.set(false);
    this.mensajeError.set('');
  }

  protected guardar(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const actual = this.editando();
    const v = this.form.getRawValue();
    this.guardando.set(true);
    this.mensajeError.set('');
    this.api.saveCategory(actual?.id ?? null, { nombre: v.nombre.trim(), descripcion: v.descripcion.trim() }).subscribe({
      next: () => {
        this.guardando.set(false);
        this.modalAbierto.set(false);
        this.mensajeExito.set(actual ? 'Categoría actualizada.' : 'Categoría agregada.');
        this.cargar();
      },
      error: (error: unknown) => {
        this.guardando.set(false);
        this.mensajeError.set(adminApiErrorMessage(error, 'No se pudo guardar la categoría.'));
      },
    });
  }

  protected eliminar(c: CategoriaVista): void {
    if (c.productos.length > 0) return;
    if (!window.confirm(`¿Eliminar la categoría "${c.nombre}"? Esta acción no se puede deshacer.`)) return;
    this.mensajeExito.set('');
    this.mensajeError.set('');
    this.api.deleteCategory(c.id).subscribe({
      next: () => {
        this.mensajeExito.set('Categoría eliminada.');
        this.cargar();
      },
      error: (error: unknown) => this.mensajeError.set(adminApiErrorMessage(error, 'No se pudo eliminar la categoría.')),
    });
  }

  private abrirModal(): void {
    this.mensajeExito.set('');
    this.mensajeError.set('');
    this.modalAbierto.set(true);
  }

  private cargar(): void {
    this.cargando.set(true);
    forkJoin({ categorias: this.api.listCategories(), productos: this.api.listProducts() }).subscribe({
      next: ({ categorias, productos }) => {
        this.categorias.set(categorias);
        this.productos.set(productos);
        this.cargando.set(false);
      },
      error: (error: unknown) => {
        this.mensajeError.set(adminApiErrorMessage(error, 'No se pudieron cargar las categorías.'));
        this.cargando.set(false);
      },
    });
  }
}
