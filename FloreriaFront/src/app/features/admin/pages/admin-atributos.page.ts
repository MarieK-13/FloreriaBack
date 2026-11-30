import { Component, computed, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { forkJoin, Observable } from 'rxjs';
import { Modal } from '../../../shared/components/panel/modal';
import { UiIcon } from '../../../shared/components/ui-icon/ui-icon';
import { SubirImagen } from '../components/subir-imagen';
import { CatalogColor, CatalogOccasion } from '../../../shared/models/product.model';
import { adminApiErrorMessage, AdminDataService, ProductoAdmin } from '../services/admin-data.service';

type Tipo = 'color' | 'ocasion';
interface Fila {
  id: string;
  nombre: string;
  hex?: string | null;
  imagenUrl?: string | null;
  detalle?: string | null;
  usos: number;
}
interface Bloque {
  tipo: Tipo;
  titulo: string;
  boton: string;
  filas: Fila[];
}

const HEX = /^#[0-9A-Fa-f]{6}$/;
const MENSAJES: Record<Tipo, { creado: string; editado: string }> = {
  color: { creado: 'Color agregado.', editado: 'Color actualizado.' },
  ocasion: { creado: 'Ocasión agregada.', editado: 'Ocasión actualizada.' },
};

@Component({
  selector: 'app-admin-atributos-page',
  imports: [ReactiveFormsModule, RouterLink, Modal, SubirImagen, UiIcon],
  template: `
    <section class="fs-page fs-enter">
      <header class="fs-head">
        <div>
          <h1>Colores y ocasiones</h1>
          <p>Las opciones que eliges al crear un producto y que los clientes usan para filtrar el catálogo.</p>
        </div>
      </header>

      @if (mensajeExito()) {
        <p class="fs-alert fs-alert--success" role="status">{{ mensajeExito() }}</p>
      }
      @if (mensajeError() && !modalAbierto()) {
        <p class="fs-alert fs-alert--error" role="alert">{{ mensajeError() }}</p>
      }

      @if (cargando()) {
        <div class="fs-card fs-state"><span class="fs-spinner"></span>Cargando opciones…</div>
      } @else {
        <div class="atributos">
          @for (bloque of bloques(); track bloque.tipo) {
            <section class="fs-panel">
              <header class="fs-panel__head">
                <div>
                  <h2>{{ bloque.titulo }}</h2>
                  <small class="atributos__conteo">{{ bloque.filas.length }} {{ bloque.filas.length === 1 ? 'opción' : 'opciones' }}</small>
                </div>
                <button type="button" class="fs-btn fs-btn--sm" (click)="nuevo(bloque.tipo)">
                  <app-ui-icon name="plus" [size]="15" /> {{ bloque.boton }}
                </button>
              </header>
              <ul class="atributos__lista">
                @for (f of bloque.filas; track f.id) {
                  <li class="atributo">
                    @if (bloque.tipo === 'color') {
                      <span class="atributo__muestra" [style.background]="f.hex || 'transparent'" aria-hidden="true"></span>
                    } @else if (f.imagenUrl) {
                      <img class="atributo__foto" [src]="f.imagenUrl" alt="" loading="lazy" />
                    } @else {
                      <span class="atributo__icono" aria-hidden="true"><app-ui-icon name="sparkle" [size]="15" /></span>
                    }
                    <div class="atributo__info">
                      <strong>{{ f.nombre }}</strong>
                      <small>
                        @if (bloque.tipo === 'color' && f.hex) {
                          {{ f.hex.toUpperCase() }} ·
                        }
                        @if (bloque.tipo === 'ocasion') {
                          {{ f.detalle || 'Sin detalle' }} · {{ f.imagenUrl ? 'Con foto' : 'Sin foto' }} ·
                        }
                        {{ f.usos === 0 ? 'Sin productos' : f.usos === 1 ? '1 producto' : f.usos + ' productos' }}
                      </small>
                    </div>
                    <div class="fs-row-actions">
                      <button type="button" class="fs-icon-btn" (click)="editar(bloque.tipo, f)" [attr.aria-label]="'Editar ' + f.nombre">
                        <app-ui-icon name="edit" [size]="16" />
                      </button>
                      <button
                        type="button"
                        class="fs-icon-btn fs-icon-btn--danger"
                        (click)="eliminar(bloque.tipo, f)"
                        [disabled]="f.usos > 0"
                        [title]="f.usos > 0 ? 'Quítalo de sus productos antes de borrarlo' : 'Eliminar'"
                        [attr.aria-label]="'Eliminar ' + f.nombre"
                      >
                        <app-ui-icon name="trash" [size]="16" />
                      </button>
                    </div>
                  </li>
                } @empty {
                  <li class="fs-empty">Todavía no hay opciones. Crea la primera con el botón de arriba.</li>
                }
              </ul>
            </section>
          }
        </div>
        <p class="atributos__nota">
          Los tamaños (Pequeño, Mediano y Grande) son fijos y se eligen en cada producto desde
          <a routerLink="/admin/productos">Productos</a>.
        </p>
      }
    </section>

    <app-modal [abierto]="modalAbierto()" [titulo]="tituloModal()" [subtitulo]="subtituloModal()" (cerrar)="cerrarModal()">
      <form id="form-atributo" [formGroup]="form" (ngSubmit)="guardar()" novalidate>
        @if (mensajeError()) {
          <p class="fs-alert fs-alert--error" role="alert">{{ mensajeError() }}</p>
        }
        <div class="fs-form-grid">
          <label class="fs-field fs-span-all">
            <span>Nombre *</span>
            <input formControlName="nombre" name="nombre" maxlength="60" [placeholder]="tipo() === 'color' ? 'Ej. Lila' : 'Ej. Bautizo'" />
            @if (form.controls.nombre.invalid && form.controls.nombre.touched) {
              <small class="fs-field-error">Escribe un nombre de hasta 60 caracteres.</small>
            }
          </label>
          @if (tipo() === 'color') {
            <div class="fs-field fs-span-all">
              <label for="hex-color">Color</label>
              <div class="selector-color">
                <input
                  type="color"
                  aria-label="Elegir color"
                  [value]="hexValido() ? form.controls.hex.value : '#ffffff'"
                  (input)="form.controls.hex.setValue($any($event.target).value)"
                />
                <input id="hex-color" formControlName="hex" name="hex" maxlength="7" placeholder="#B39DDB" />
              </div>
              @if (form.controls.hex.invalid && form.controls.hex.touched) {
                <small class="fs-field-error">Usa el formato #RRGGBB, por ejemplo #B39DDB.</small>
              } @else {
                <small>Es el punto de color que ve el cliente en el filtro.</small>
              }
            </div>
          } @else {
            <label class="fs-field fs-span-all">
              <span>Detalle</span>
              <input formControlName="detalle" name="detalle" maxlength="40" placeholder="Ej. Mayo, Todo el año" />
              <small>Texto corto que aparece debajo del nombre en la portada.</small>
            </label>
            <div class="fs-field fs-span-all">
              <span>Foto para la portada</span>
              <div class="foto-ocasion">
                @if (form.controls.imagenUrl.value) {
                  <img [src]="form.controls.imagenUrl.value" alt="Vista previa de la ocasión" />
                  <button type="button" class="fs-btn fs-btn--ghost fs-btn--sm" (click)="form.controls.imagenUrl.setValue('')">Quitar foto</button>
                } @else {
                  <div class="foto-ocasion__vacia" aria-hidden="true"><app-ui-icon name="upload" [size]="20" /></div>
                }
                <app-subir-imagen [etiqueta]="form.controls.imagenUrl.value ? 'Cambiar foto' : 'Subir foto'" (subida)="form.controls.imagenUrl.setValue($event)" />
              </div>
              <small>Sin foto, la ocasión no se muestra en la sección "Un detalle para cada momento".</small>
            </div>
          }
        </div>
      </form>
      <ng-container modal-pie>
        <button type="button" class="fs-btn fs-btn--ghost" (click)="cerrarModal()">Cancelar</button>
        <button type="submit" form="form-atributo" class="fs-btn" [disabled]="guardando()">
          {{ guardando() ? 'Guardando…' : editando() ? 'Guardar cambios' : tipo() === 'color' ? 'Crear color' : 'Crear ocasión' }}
        </button>
      </ng-container>
    </app-modal>
  `,
  styleUrl: './admin-atributos.page.scss',
})
export class AdminAtributosPage {
  private readonly api = inject(AdminDataService);
  private readonly fb = inject(NonNullableFormBuilder);

  private readonly colores = signal<CatalogColor[]>([]);
  private readonly ocasiones = signal<CatalogOccasion[]>([]);
  private readonly productos = signal<ProductoAdmin[]>([]);
  protected readonly cargando = signal(true);
  protected readonly guardando = signal(false);
  protected readonly modalAbierto = signal(false);
  protected readonly tipo = signal<Tipo>('color');
  protected readonly editando = signal<Fila | null>(null);
  protected readonly mensajeExito = signal('');
  protected readonly mensajeError = signal('');

  protected readonly form = this.fb.group({
    nombre: ['', [Validators.required, Validators.maxLength(60)]],
    hex: ['', Validators.pattern(HEX)],
    detalle: ['', Validators.maxLength(40)],
    imagenUrl: [''],
  });

  protected readonly bloques = computed<Bloque[]>(() => {
    const productos = this.productos();
    const porNombre = (a: Fila, b: Fila) => a.nombre.localeCompare(b.nombre, 'es');
    return [
      {
        tipo: 'color',
        titulo: 'Colores',
        boton: 'Nuevo color',
        filas: this.colores()
          .map((c) => ({ ...c, usos: productos.filter((p) => p.color === c.nombre).length }))
          .sort(porNombre),
      },
      {
        tipo: 'ocasion',
        titulo: 'Ocasiones',
        boton: 'Nueva ocasión',
        filas: this.ocasiones()
          .map((o) => ({ ...o, usos: productos.filter((p) => (p.ocasiones ?? []).includes(o.nombre)).length }))
          .sort(porNombre),
      },
    ];
  });

  protected readonly tituloModal = computed(() => {
    if (this.tipo() === 'color') return this.editando() ? 'Editar color' : 'Nuevo color';
    return this.editando() ? 'Editar ocasión' : 'Nueva ocasión';
  });
  protected readonly subtituloModal = computed(() =>
    this.tipo() === 'color'
      ? 'Los productos que ya lo usan muestran el cambio al instante.'
      : 'Aparece en el formulario de productos y en los filtros del catálogo.',
  );

  constructor() {
    this.cargar();
  }

  protected hexValido(): boolean {
    return HEX.test(this.form.controls.hex.value);
  }

  protected nuevo(tipo: Tipo): void {
    this.tipo.set(tipo);
    this.editando.set(null);
    this.form.reset({ nombre: '', hex: tipo === 'color' ? '#B39DDB' : '', detalle: '', imagenUrl: '' });
    this.abrirModal();
  }

  protected editar(tipo: Tipo, fila: Fila): void {
    this.tipo.set(tipo);
    this.editando.set(fila);
    this.form.reset({ nombre: fila.nombre, hex: fila.hex ?? '', detalle: fila.detalle ?? '', imagenUrl: fila.imagenUrl ?? '' });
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
    const nombre = this.form.controls.nombre.value.trim();
    const esColor = this.tipo() === 'color';
    const peticion: Observable<unknown> = esColor
      ? this.api.saveColor(actual?.id ?? null, { nombre, hex: this.form.controls.hex.value.trim() || null })
      : this.api.saveOccasion(actual?.id ?? null, {
          nombre,
          detalle: this.form.controls.detalle.value.trim() || null,
          imagenUrl: this.form.controls.imagenUrl.value || null,
        });
    this.guardando.set(true);
    this.mensajeError.set('');
    peticion.subscribe({
      next: () => {
        this.guardando.set(false);
        this.modalAbierto.set(false);
        this.mensajeExito.set(MENSAJES[esColor ? 'color' : 'ocasion'][actual ? 'editado' : 'creado']);
        this.cargar();
      },
      error: (error: unknown) => {
        this.guardando.set(false);
        this.mensajeError.set(adminApiErrorMessage(error, 'No se pudo guardar. Inténtalo otra vez.'));
      },
    });
  }

  protected eliminar(tipo: Tipo, fila: Fila): void {
    if (fila.usos > 0) return;
    const esColor = tipo === 'color';
    if (!window.confirm(`¿Eliminar ${esColor ? 'el color' : 'la ocasión'} "${fila.nombre}"? Esta acción no se puede deshacer.`)) return;
    this.mensajeExito.set('');
    this.mensajeError.set('');
    (esColor ? this.api.deleteColor(fila.id) : this.api.deleteOccasion(fila.id)).subscribe({
      next: () => {
        this.mensajeExito.set(`${esColor ? 'Color eliminado' : 'Ocasión eliminada'}.`);
        this.cargar();
      },
      error: (error: unknown) => this.mensajeError.set(adminApiErrorMessage(error, 'No se pudo eliminar.')),
    });
  }

  private abrirModal(): void {
    this.mensajeExito.set('');
    this.mensajeError.set('');
    this.modalAbierto.set(true);
  }

  private cargar(): void {
    this.cargando.set(true);
    forkJoin({
      colores: this.api.listColors(),
      ocasiones: this.api.listOccasions(),
      productos: this.api.listProducts(),
    }).subscribe({
      next: ({ colores, ocasiones, productos }) => {
        this.colores.set(colores);
        this.ocasiones.set(ocasiones);
        this.productos.set(productos);
        this.cargando.set(false);
      },
      error: (error: unknown) => {
        this.mensajeError.set(adminApiErrorMessage(error, 'No se pudieron cargar las opciones.'));
        this.cargando.set(false);
      },
    });
  }
}
