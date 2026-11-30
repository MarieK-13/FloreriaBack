import { Component, computed, inject, signal } from '@angular/core';
import { AbstractControl, NonNullableFormBuilder, ReactiveFormsModule, ValidationErrors, Validators } from '@angular/forms';
import { catchError, forkJoin, of } from 'rxjs';
import { FestividadesService } from '../../../core/services/festividades.service';
import { Festividad } from '../../../shared/models/festividad.model';
import { InfoTip } from '../../../shared/components/panel/info-tip';
import { Modal } from '../../../shared/components/panel/modal';
import { UiIcon } from '../../../shared/components/ui-icon/ui-icon';
import { CampaignSummary } from '../../../shared/models/product.model';
import { SubirImagen } from '../components/subir-imagen';
import { adminApiErrorMessage, AdminDataService, ProductoAdmin } from '../services/admin-data.service';

type Estado = 'EN_CURSO' | 'PROGRAMADA' | 'TERMINADA' | 'PAUSADA';

const ESTADOS: Record<Estado, { etiqueta: string; tono: string }> = {
  EN_CURSO: { etiqueta: 'En curso', tono: 'success' },
  PROGRAMADA: { etiqueta: 'Programada', tono: 'info' },
  TERMINADA: { etiqueta: 'Terminada', tono: 'neutral' },
  PAUSADA: { etiqueta: 'Pausada', tono: 'warning' },
};
const MAX_DESCRIPCION = 500;
const FECHA = new Intl.DateTimeFormat('es-PE', { day: 'numeric', month: 'short', timeZone: 'UTC' });

function normalizar(texto: string): string {
  return texto.normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().toLowerCase();
}

function hoyIso(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function rangoValido(grupo: AbstractControl): ValidationErrors | null {
  const inicio = grupo.get('fechaInicio')?.value as string;
  const fin = grupo.get('fechaFin')?.value as string;
  return inicio && fin && fin < inicio ? { rango: true } : null;
}

@Component({
  selector: 'app-admin-campanas-page',
  imports: [ReactiveFormsModule, InfoTip, Modal, SubirImagen, UiIcon],
  template: `
    <section class="fs-page fs-enter">
      <header class="fs-head">
        <div>
          <h1>Campañas</h1>
          <p>Descuentos con fecha de inicio y fin que se cobran en los arreglos que elijas.</p>
        </div>
        <div class="fs-head__actions">
          <button type="button" class="fs-btn" (click)="nueva()"><app-ui-icon name="plus" [size]="16" /> Nueva campaña</button>
        </div>
      </header>

      <p class="fs-alert fs-alert--info diferencia">
        El <strong>Calendario</strong> guarda las fechas que se repiten cada año (Navidad, Día de la Madre) para el
        contador de la portada y los recordatorios, sin cambiar precios. Una <strong>campaña</strong> es la oferta
        concreta de un año: tiene descuento y arreglos. Mientras una campaña está en curso, la portada la muestra en
        lugar de la fecha del calendario.
      </p>

      @if (mensajeExito()) {
        <p class="fs-alert fs-alert--success" role="status">{{ mensajeExito() }}</p>
      }
      @if (mensajeError() && !modalAbierto()) {
        <p class="fs-alert fs-alert--error" role="alert">{{ mensajeError() }}</p>
      }

      @if (cargando()) {
        <div class="fs-card fs-state"><span class="fs-spinner"></span>Cargando campañas…</div>
      } @else if (campanas().length === 0) {
        <div class="fs-card fs-state">
          <strong>No hay campañas</strong>
          <span>Mientras no exista una en curso, la portada muestra la próxima fecha del calendario.</span>
        </div>
      } @else {
        <ul class="campanas">
          @for (c of campanasOrdenadas(); track c.id) {
            <li class="campana">
              <div class="campana__imagen">
                @if (c.imagenUrl) {
                  <img [src]="c.imagenUrl" [alt]="c.nombre" loading="lazy" />
                } @else {
                  <app-ui-icon name="megaphone" [size]="26" />
                }
                <span class="campana__descuento">-{{ c.descuentoPorcentaje }}%</span>
              </div>
              <div class="campana__cuerpo">
                <div class="campana__titulo">
                  <strong>{{ c.nombre }}</strong>
                  <span [class]="'fs-badge fs-badge--' + estados[estado(c)].tono">{{ estados[estado(c)].etiqueta }}</span>
                </div>
                <small>{{ rango(c) }} · {{ c.productoIds.length === 1 ? '1 arreglo' : c.productoIds.length + ' arreglos' }}</small>
                @if (c.descripcion) {
                  <p>{{ c.descripcion }}</p>
                }
              </div>
              <div class="fs-row-actions campana__acciones">
                <button type="button" class="fs-icon-btn" (click)="editar(c)" [attr.aria-label]="'Editar ' + c.nombre">
                  <app-ui-icon name="edit" [size]="16" />
                </button>
                <button type="button" class="fs-icon-btn fs-icon-btn--danger" (click)="eliminar(c)" [attr.aria-label]="'Eliminar ' + c.nombre">
                  <app-ui-icon name="trash" [size]="16" />
                </button>
              </div>
            </li>
          }
        </ul>
      }
    </section>

    <app-modal [abierto]="modalAbierto()" [titulo]="editando() ? 'Editar campaña' : 'Nueva campaña'" subtitulo="El descuento se aplica a los arreglos marcados solo entre las fechas indicadas." ancho="grande" (cerrar)="cerrarModal()">
      <form id="form-campana" [formGroup]="form" (ngSubmit)="guardar()" novalidate>
        @if (mensajeError()) {
          <p class="fs-alert fs-alert--error" role="alert">{{ mensajeError() }}</p>
        }
        @if (!editando() && festividades().length) {
          <div class="desde-calendario">
            <label class="fs-field">
              <span>Partir de una fecha del calendario</span>
              <select class="fs-select" (change)="usarFestividad($any($event.target).value)" aria-describedby="ayuda-calendario">
                <option value="">Sin fecha del calendario</option>
                @for (f of festividades(); track f.id) {
                  <option [value]="f.id">{{ f.nombre }} · {{ rangoFestividad(f) }}</option>
                }
              </select>
            </label>
            <small id="ayuda-calendario">Rellena el nombre, las fechas, la foto y marca los arreglos de esa ocasión. Puedes cambiar todo después.</small>
          </div>
        }
        <fieldset class="fs-form-section">
          <legend>Datos de la campaña</legend>
          <div class="fs-form-grid">
            <label class="fs-field fs-span-all">
              <span>Nombre *</span>
              <input formControlName="nombre" maxlength="100" placeholder="Ej. Día de la Madre 2027" />
              @if (form.controls.nombre.invalid && form.controls.nombre.touched) {
                <small class="fs-field-error">Escribe un nombre de hasta 100 caracteres.</small>
              }
            </label>
            <label class="fs-field fs-span-all">
              <span>Descripción</span>
              <textarea formControlName="descripcion" rows="3" [maxlength]="maxDescripcion" placeholder="Ej. Rosas y tulipanes con envío gratis en Ica durante toda la semana."></textarea>
              <small class="contador" [class.contador--limite]="restantes() < 40">
                Es el texto del panel de campaña en la portada · {{ restantes() }} caracteres disponibles
              </small>
            </label>
            <label class="fs-field">
              <span>Desde *</span>
              <input type="date" formControlName="fechaInicio" />
            </label>
            <label class="fs-field">
              <span>Hasta *</span>
              <input type="date" formControlName="fechaFin" [min]="form.controls.fechaInicio.value" />
              @if (form.hasError('rango')) {
                <small class="fs-field-error">Debe ser igual o posterior a la fecha de inicio.</small>
              }
            </label>
            <div class="fs-field">
              <span class="fs-field__titulo">
                <label for="descuento-campana">Descuento (%) *</label>
                <app-info-tip etiqueta="Cómo se aplica el descuento">
                  Se resta del precio de cada arreglo marcado mientras la campaña está en curso. Si un producto ya tiene
                  su propio descuento, se cobra el mayor de los dos.
                </app-info-tip>
              </span>
              <input id="descuento-campana" type="number" formControlName="descuentoPorcentaje" min="1" max="100" />
              @if (form.controls.descuentoPorcentaje.invalid && form.controls.descuentoPorcentaje.touched) {
                <small class="fs-field-error">Entre 1 y 100.</small>
              }
            </div>
            <div class="fs-field">
              <span>Estado</span>
              <label class="fs-switch">
                <input type="checkbox" formControlName="activa" />
                {{ form.controls.activa.value ? 'Activa' : 'Pausada' }}
              </label>
            </div>
            <div class="fs-field fs-span-all">
              <span>Foto del panel</span>
              <div class="foto">
                @if (form.controls.imagenUrl.value) {
                  <img [src]="form.controls.imagenUrl.value" alt="Vista previa de la campaña" />
                  <button type="button" class="fs-btn fs-btn--ghost fs-btn--sm" (click)="form.controls.imagenUrl.setValue('')">Quitar foto</button>
                }
                <app-subir-imagen [etiqueta]="form.controls.imagenUrl.value ? 'Cambiar foto' : 'Subir foto'" (subida)="form.controls.imagenUrl.setValue($event)" />
              </div>
            </div>
          </div>
        </fieldset>

        <fieldset class="fs-form-section">
          <legend>Arreglos incluidos · {{ seleccion().size }}</legend>
          @if (seleccionados().length) {
            <div class="elegidos">
              @for (p of seleccionados(); track p.id) {
                <button type="button" class="elegido" (click)="alternarProducto(p.id)" [attr.aria-label]="'Quitar ' + p.nombre">
                  {{ p.nombre }} <app-ui-icon name="x" [size]="13" />
                </button>
              }
            </div>
          }
          <div class="fs-search buscador">
            <app-ui-icon name="search" [size]="16" />
            <input type="search" placeholder="Buscar arreglo por nombre o categoría…" [value]="busqueda()" (input)="busqueda.set($any($event.target).value)" aria-label="Buscar arreglo" />
          </div>
          <ul class="productos" role="listbox" aria-multiselectable="true" aria-label="Arreglos disponibles">
            @for (p of productosFiltrados(); track p.id) {
              <li>
                <label class="producto" [class.producto--elegido]="seleccion().has(p.id)">
                  <input type="checkbox" [checked]="seleccion().has(p.id)" (change)="alternarProducto(p.id)" />
                  @if (p.imagenUrl) {
                    <img [src]="p.imagenUrl" alt="" loading="lazy" />
                  } @else {
                    <span class="producto__sin-foto"><app-ui-icon name="flower" [size]="14" /></span>
                  }
                  <span class="producto__info">
                    <strong>{{ p.nombre }}</strong>
                    <small>{{ p.categoriaNombre }} · S/ {{ p.precio.toFixed(2) }}</small>
                  </span>
                </label>
              </li>
            } @empty {
              <li class="fs-empty">Ningún arreglo coincide con la búsqueda.</li>
            }
          </ul>
        </fieldset>
      </form>
      <ng-container modal-pie>
        <button type="button" class="fs-btn fs-btn--ghost" (click)="cerrarModal()">Cancelar</button>
        <button type="submit" form="form-campana" class="fs-btn" [disabled]="guardando()">
          {{ guardando() ? 'Guardando…' : editando() ? 'Guardar cambios' : 'Crear campaña' }}
        </button>
      </ng-container>
    </app-modal>
  `,
  styleUrl: './admin-campanas.page.scss',
})
export class AdminCampanasPage {
  private readonly api = inject(AdminDataService);
  private readonly fb = inject(NonNullableFormBuilder);
  private readonly calendario = inject(FestividadesService);
  protected readonly festividades = signal<Festividad[]>([]);

  protected readonly estados = ESTADOS;
  protected readonly maxDescripcion = MAX_DESCRIPCION;
  protected readonly campanas = signal<CampaignSummary[]>([]);
  protected readonly productos = signal<ProductoAdmin[]>([]);
  protected readonly cargando = signal(true);
  protected readonly guardando = signal(false);
  protected readonly modalAbierto = signal(false);
  protected readonly editando = signal<CampaignSummary | null>(null);
  protected readonly mensajeExito = signal('');
  protected readonly mensajeError = signal('');
  protected readonly busqueda = signal('');
  protected readonly seleccion = signal<Set<string>>(new Set());
  protected readonly restantes = signal(MAX_DESCRIPCION);

  protected readonly form = this.fb.group(
    {
      nombre: ['', [Validators.required, Validators.maxLength(100)]],
      descripcion: ['', Validators.maxLength(MAX_DESCRIPCION)],
      fechaInicio: ['', Validators.required],
      fechaFin: ['', Validators.required],
      descuentoPorcentaje: [10, [Validators.required, Validators.min(1), Validators.max(100)]],
      activa: [true],
      imagenUrl: [''],
    },
    { validators: rangoValido },
  );

  protected readonly campanasOrdenadas = computed(() => {
    const peso: Record<Estado, number> = { EN_CURSO: 0, PROGRAMADA: 1, PAUSADA: 2, TERMINADA: 3 };
    return [...this.campanas()].sort(
      (a, b) => peso[this.estado(a)] - peso[this.estado(b)] || a.fechaInicio.localeCompare(b.fechaInicio),
    );
  });

  protected readonly seleccionados = computed(() => {
    const ids = this.seleccion();
    return this.productos().filter((p) => ids.has(p.id));
  });

  protected readonly productosFiltrados = computed(() => {
    const q = this.busqueda().trim().toLocaleLowerCase();
    return this.productos().filter((p) => !q || `${p.nombre} ${p.categoriaNombre}`.toLocaleLowerCase().includes(q));
  });

  constructor() {
    this.form.controls.descripcion.valueChanges.subscribe((texto) => this.restantes.set(MAX_DESCRIPCION - texto.length));
    this.cargar();
  }

  protected estado(c: CampaignSummary): Estado {
    if (!c.activa) return 'PAUSADA';
    const hoy = hoyIso();
    if (c.fechaFin < hoy) return 'TERMINADA';
    if (c.fechaInicio > hoy) return 'PROGRAMADA';
    return 'EN_CURSO';
  }

  protected rango(c: CampaignSummary): string {
    return `${FECHA.format(new Date(c.fechaInicio))} – ${FECHA.format(new Date(c.fechaFin))}`;
  }

  protected rangoFestividad(f: Festividad): string {
    return `${FECHA.format(new Date(f.proximaFechaInicio))} – ${FECHA.format(new Date(f.proximaFechaFin))}`;
  }

  protected usarFestividad(id: string): void {
    const f = this.festividades().find((x) => x.id === id);
    if (!f) return;
    const anio = f.proximaFechaInicio.slice(0, 4);
    const actual = this.form.getRawValue();
    this.form.patchValue({
      nombre: `${f.nombre} ${anio}`.slice(0, 100),
      fechaInicio: f.proximaFechaInicio,
      fechaFin: f.proximaFechaFin,
      descripcion: actual.descripcion || (f.descripcion ?? '').slice(0, MAX_DESCRIPCION),
      imagenUrl: actual.imagenUrl || (f.imagenUrl ?? ''),
    });
    const ocasion = normalizar(f.ocasion ?? f.nombre);
    const deLaOcasion = this.productos().filter((p) => (p.ocasiones ?? []).some((o) => normalizar(o) === ocasion));
    if (deLaOcasion.length) this.seleccion.set(new Set(deLaOcasion.map((p) => p.id)));
  }

  protected alternarProducto(id: string): void {
    this.seleccion.update((actual) => {
      const nueva = new Set(actual);
      if (!nueva.delete(id)) nueva.add(id);
      return nueva;
    });
  }

  protected nueva(): void {
    this.editando.set(null);
    this.form.reset({
      nombre: '',
      descripcion: '',
      fechaInicio: hoyIso(),
      fechaFin: '',
      descuentoPorcentaje: 10,
      activa: true,
      imagenUrl: '',
    });
    this.seleccion.set(new Set());
    this.abrirModal();
  }

  protected editar(c: CampaignSummary): void {
    this.editando.set(c);
    this.form.reset({
      nombre: c.nombre,
      descripcion: c.descripcion ?? '',
      fechaInicio: c.fechaInicio,
      fechaFin: c.fechaFin,
      descuentoPorcentaje: c.descuentoPorcentaje,
      activa: c.activa,
      imagenUrl: c.imagenUrl ?? '',
    });
    this.seleccion.set(new Set(c.productoIds));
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
    if (this.seleccion().size === 0) {
      this.mensajeError.set('Marca al menos un arreglo para la campaña.');
      return;
    }
    const v = this.form.getRawValue();
    const actual = this.editando();
    this.guardando.set(true);
    this.mensajeError.set('');
    this.api
      .saveCampaign(actual?.id ?? null, {
        nombre: v.nombre.trim(),
        descripcion: v.descripcion.trim() || null,
        fechaInicio: v.fechaInicio,
        fechaFin: v.fechaFin,
        descuentoPorcentaje: Number(v.descuentoPorcentaje),
        activa: v.activa,
        imagenUrl: v.imagenUrl || null,
        productoIds: [...this.seleccion()],
      })
      .subscribe({
        next: () => {
          this.guardando.set(false);
          this.modalAbierto.set(false);
          this.mensajeExito.set(actual ? 'Campaña actualizada.' : 'Campaña creada.');
          this.cargar();
        },
        error: (e: unknown) => {
          this.guardando.set(false);
          this.mensajeError.set(adminApiErrorMessage(e, 'No se pudo guardar la campaña.'));
        },
      });
  }

  protected eliminar(c: CampaignSummary): void {
    if (!window.confirm(`¿Eliminar la campaña "${c.nombre}"? Los precios vuelven a la normalidad al instante.`)) return;
    this.mensajeExito.set('');
    this.mensajeError.set('');
    this.api.deleteCampaign(c.id).subscribe({
      next: () => {
        this.mensajeExito.set('Campaña eliminada.');
        this.cargar();
      },
      error: (e: unknown) => this.mensajeError.set(adminApiErrorMessage(e, 'No se pudo eliminar la campaña.')),
    });
  }

  private abrirModal(): void {
    this.busqueda.set('');
    this.mensajeExito.set('');
    this.mensajeError.set('');
    this.modalAbierto.set(true);
  }

  private cargar(): void {
    this.cargando.set(true);
    forkJoin({
      campanas: this.api.listCampaigns(),
      productos: this.api.listProducts(),
      festividades: this.calendario.listar().pipe(catchError(() => of<Festividad[]>([]))),
    }).subscribe({
      next: ({ campanas, productos, festividades }) => {
        this.campanas.set(campanas);
        this.festividades.set(festividades.filter((f) => f.activa).sort((a, b) => a.diasRestantes - b.diasRestantes));
        this.productos.set([...productos].sort((a, b) => a.nombre.localeCompare(b.nombre, 'es')));
        this.cargando.set(false);
      },
      error: (e: unknown) => {
        this.mensajeError.set(adminApiErrorMessage(e, 'No se pudieron cargar las campañas.'));
        this.cargando.set(false);
      },
    });
  }
}
