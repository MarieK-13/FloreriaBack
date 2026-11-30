import { DatePipe } from '@angular/common';
import { Component, computed, effect, inject, OnInit, signal } from '@angular/core';
import { FormArray, FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { mensajeDeError } from '../../../core/errors/app-error';
import { FestividadesService } from '../../../core/services/festividades.service';
import { KpiCard } from '../../../shared/components/dashboard/kpi-card';
import { FilterChips, OpcionFiltro } from '../../../shared/components/panel/filter-chips';
import { Modal } from '../../../shared/components/panel/modal';
import { paginar, Pagination } from '../../../shared/components/panel/pagination';
import { SearchField } from '../../../shared/components/panel/search-field';
import { ToastService } from '../../../shared/components/toast-notification/service/toast.service';
import { UiIcon } from '../../../shared/components/ui-icon/ui-icon';
import { Festividad, FestividadPayload } from '../../../shared/models/festividad.model';

type Filtro = 'TODAS' | 'PROXIMAS' | 'EN_CURSO' | 'INACTIVAS';
type Tono = 'rose' | 'warning' | 'info' | 'success' | 'danger' | 'neutral';

const MESES = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Set', 'Oct', 'Nov', 'Dic'];
const MESES_LARGOS = [
  'enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio',
  'julio', 'agosto', 'setiembre', 'octubre', 'noviembre', 'diciembre',
];
const PALETA: Tono[] = ['rose', 'warning', 'info', 'success', 'danger'];
const DIAS_PROXIMAS = 60;

@Component({
  selector: 'app-admin-festividades-page',
  imports: [DatePipe, ReactiveFormsModule, FilterChips, KpiCard, Modal, Pagination, SearchField, UiIcon],
  template: `
    <section class="fs-page fs-enter">
      <header class="fs-head">
        <div>
          <h1>Calendario</h1>
          <p>Fechas que se repiten cada año: alimentan la cuenta regresiva de la portada y los recordatorios. No cambian precios; para un descuento crea una campaña a partir de la fecha.</p>
        </div>
        <div class="fs-head__actions">
          <button type="button" class="fs-btn" (click)="nueva()"><app-ui-icon name="plus" [size]="16" /> Nueva festividad</button>
        </div>
      </header>

      @if (error()) {
        <p class="fs-alert fs-alert--error" role="alert">{{ error() }}</p>
      }

      <div class="fs-metrics fs-stagger">
        <app-kpi-card etiqueta="Activas" [valor]="activas().length" [detalle]="festividades().length + ' registradas'" icono="calendar" tonoIcono="success" />
        <app-kpi-card etiqueta="En curso" [valor]="enCurso().length" [detalle]="enCurso()[0]?.nombre ?? 'Ninguna hoy'" icono="sparkle" tonoIcono="rose" />
        <app-kpi-card
          etiqueta="Próxima"
          [valor]="proxima() ? proxima()!.diasRestantes + ' días' : '—'"
          [detalle]="proxima()?.nombre ?? 'Sin fechas próximas'"
          icono="clock"
          tonoIcono="warning"
        />
        <app-kpi-card etiqueta="En los próximos 60 días" [valor]="proximas60()" detalle="Prepara stock y campañas" icono="trend" tonoIcono="info" />
      </div>

      <section class="fs-panel">
        <header class="fs-panel__head">
          <h2>Vista del año</h2>
          <span class="fs-panel__meta">Haz clic en una festividad para editarla</span>
        </header>
        <ol class="anio">
          @for (mes of mesesDelAnio(); track mes.indice) {
            <li class="anio__mes" [class.is-actual]="mes.indice === mesActual">
              <span class="anio__nombre">{{ mes.nombre }}</span>
              <div class="anio__eventos">
                @for (f of mes.eventos; track f.id) {
                  <button
                    type="button"
                    [class]="'anio__evento anio__evento--' + tono(f)"
                    [class.is-inactiva]="!f.activa"
                    (click)="editar(f)"
                    [title]="f.nombre + ' · ' + rango(f)"
                  >
                    <b>{{ f.diaInicio }}</b> {{ f.nombre }}
                  </button>
                }
              </div>
            </li>
          }
        </ol>
      </section>

      <div class="lista" data-lista>
      <div class="fs-toolbar">
        <app-search-field class="fs-toolbar__grow" [(valor)]="busqueda" placeholder="Buscar festividad u ocasión…" />
        <app-filter-chips [opciones]="opciones()" [(seleccion)]="filtro" etiqueta="Filtrar festividades" />
      </div>

      @if (cargando()) {
        <div class="fs-card fs-state"><span class="fs-spinner"></span>Cargando calendario…</div>
      } @else if (filtradas().length === 0) {
        <div class="fs-card fs-state">
          <strong>No hay festividades en esta vista</strong>
          <button type="button" class="fs-btn fs-btn--ghost" (click)="nueva()">Crear una festividad</button>
        </div>
      } @else {
        <div class="tarjetas fs-stagger">
          @for (f of pagina(); track f.id) {
            <article [class]="'tarjeta tarjeta--' + tono(f)" [class.is-inactiva]="!f.activa">
              <header class="tarjeta__head">
                <div>
                  <span class="tarjeta__ocasion">{{ f.ocasion || 'Sin ocasión' }}</span>
                  <h3>{{ f.nombre }}</h3>
                  <span class="tarjeta__rango">{{ rango(f) }}</span>
                </div>
                <div class="tarjeta__cuenta">
                  @if (f.enCurso) {
                    <strong>Hoy</strong><small>en curso</small>
                  } @else {
                    <strong>{{ f.diasRestantes }}</strong><small>{{ f.diasRestantes === 1 ? 'día' : 'días' }}</small>
                  }
                </div>
              </header>

              <div class="tarjeta__barra" aria-hidden="true"><i [style.width.%]="cercania(f)"></i></div>
              <p class="tarjeta__proxima">Próxima vez: {{ f.proximaFechaInicio | date: "EEEE d 'de' MMMM y" }}</p>

              @if (f.items.length) {
                <ul class="tarjeta__items">
                  @for (item of f.items.slice(0, 3); track item) {
                    <li>{{ item }}</li>
                  }
                  @if (f.items.length > 3) {
                    <li>+{{ f.items.length - 3 }}</li>
                  }
                </ul>
              }

              <footer class="tarjeta__foot">
                <label class="fs-switch">
                  <input type="checkbox" [checked]="f.activa" (change)="alternarActiva(f)" [attr.aria-label]="'Activar ' + f.nombre" />
                  {{ f.activa ? 'Activa' : 'Pausada' }}
                </label>
                <div class="fs-row-actions">
                  <button type="button" class="fs-icon-btn" (click)="editar(f)" [attr.aria-label]="'Editar ' + f.nombre">
                    <app-ui-icon name="edit" [size]="16" />
                  </button>
                  <button type="button" class="fs-icon-btn fs-icon-btn--danger" (click)="eliminar(f)" [attr.aria-label]="'Eliminar ' + f.nombre">
                    <app-ui-icon name="trash" [size]="16" />
                  </button>
                </div>
              </footer>
            </article>
          }
        </div>
        <app-pagination [total]="filtradas().length" [porPagina]="porPagina" [(pagina)]="paginaActual" unidad="festividades" />
      }
      </div>
    </section>

    <app-modal
      [abierto]="abierto()"
      [titulo]="editandoId() ? 'Editar festividad' : 'Nueva festividad'"
      subtitulo="Se repite cada año en las mismas fechas."
      etiqueta="Calendario"
      (cerrar)="abierto.set(false)"
    >
      <form id="form-festividad" [formGroup]="form" (ngSubmit)="guardar()" novalidate>
        @if (errorModal()) {
          <p class="fs-alert fs-alert--error" role="alert">{{ errorModal() }}</p>
        }
        <fieldset class="fs-form-section">
          <legend>Datos</legend>
          <div class="fs-form-grid">
            <label class="fs-field">
              <span>Nombre *</span>
              <input formControlName="nombre" maxlength="80" placeholder="Ej. Día de la Madre" />
            </label>
            <label class="fs-field">
              <span>Ocasión</span>
              <input formControlName="ocasion" maxlength="60" placeholder="Ej. Mamá" />
            </label>
            <label class="fs-field fs-span-all">
              <span>Descripción</span>
              <textarea formControlName="descripcion" rows="2" maxlength="300"></textarea>
            </label>
          </div>
        </fieldset>

        <fieldset class="fs-form-section">
          <legend>Fechas</legend>
          <div class="fs-form-grid">
            <div class="fecha">
              <span>Empieza</span>
              <input type="number" formControlName="diaInicio" min="1" max="31" aria-label="Día de inicio" />
              <select formControlName="mesInicio" aria-label="Mes de inicio">
                @for (m of mesesLargos; track $index) {
                  <option [value]="$index + 1">{{ m }}</option>
                }
              </select>
            </div>
            <div class="fecha">
              <span>Termina</span>
              <input type="number" formControlName="diaFin" min="1" max="31" aria-label="Día de fin" />
              <select formControlName="mesFin" aria-label="Mes de fin">
                @for (m of mesesLargos; track $index) {
                  <option [value]="$index + 1">{{ m }}</option>
                }
              </select>
            </div>
          </div>
          <p class="resumen-fecha">
            <app-ui-icon name="calendar" [size]="15" />
            Del {{ form.controls.diaInicio.value }} de {{ mesesLargos[form.controls.mesInicio.value - 1] }}
            al {{ form.controls.diaFin.value }} de {{ mesesLargos[form.controls.mesFin.value - 1] }}, cada año.
          </p>
        </fieldset>

        <fieldset class="fs-form-section">
          <legend>Productos sugeridos</legend>
          <div class="items" formArrayName="items">
            @for (control of items.controls; track $index; let i = $index) {
              <div class="items__fila">
                <input [formControlName]="i" placeholder="Ej. Ramo de rosas" [attr.aria-label]="'Sugerencia ' + (i + 1)" />
                <button type="button" class="fs-icon-btn fs-icon-btn--danger" (click)="items.removeAt(i)" aria-label="Quitar sugerencia">
                  <app-ui-icon name="x" [size]="15" />
                </button>
              </div>
            }
            <button type="button" class="fs-btn fs-btn--ghost" (click)="agregarItem()"><app-ui-icon name="plus" [size]="15" /> Agregar sugerencia</button>
          </div>
        </fieldset>

        <fieldset class="fs-form-section">
          <legend>Publicación</legend>
          <div class="fs-form-grid">
            <label class="fs-field">
              <span>Imagen (URL)</span>
              <input formControlName="imagenUrl" placeholder="https://…" />
            </label>
            <label class="fs-switch publicacion">
              <input type="checkbox" formControlName="activa" />
              Mostrar en la tienda
            </label>
          </div>
        </fieldset>
      </form>
      <ng-container modal-pie>
        <button type="button" class="fs-btn fs-btn--ghost" (click)="abierto.set(false)">Cancelar</button>
        <button type="submit" form="form-festividad" class="fs-btn" [disabled]="form.invalid || guardando()">
          {{ guardando() ? 'Guardando…' : 'Guardar festividad' }}
        </button>
      </ng-container>
    </app-modal>
  `,
  styleUrl: './admin-festividades.page.scss',
})
export class AdminFestividadesPage implements OnInit {
  private readonly servicio = inject(FestividadesService);
  private readonly toast = inject(ToastService);
  private readonly fb = inject(FormBuilder);

  protected readonly mesesLargos = MESES_LARGOS;
  protected readonly mesActual = new Date().getMonth() + 1;
  protected readonly festividades = signal<Festividad[]>([]);
  protected readonly cargando = signal(true);
  protected readonly error = signal<string | null>(null);
  protected readonly abierto = signal(false);
  protected readonly editandoId = signal<string | null>(null);
  protected readonly guardando = signal(false);
  protected readonly errorModal = signal<string | null>(null);
  protected readonly busqueda = signal('');
  protected readonly filtro = signal<Filtro>('TODAS');

  protected readonly activas = computed(() => this.festividades().filter((f) => f.activa));
  protected readonly enCurso = computed(() => this.activas().filter((f) => f.enCurso));
  protected readonly proxima = computed<Festividad | null>(
    () => [...this.activas()].filter((f) => !f.enCurso).sort((a, b) => a.diasRestantes - b.diasRestantes)[0] ?? null,
  );
  protected readonly proximas60 = computed(
    () => this.activas().filter((f) => f.enCurso || f.diasRestantes <= DIAS_PROXIMAS).length,
  );

  protected readonly mesesDelAnio = computed(() =>
    MESES.map((nombre, i) => ({
      indice: i + 1,
      nombre,
      eventos: this.festividades()
        .filter((f) => f.mesInicio === i + 1)
        .sort((a, b) => a.diaInicio - b.diaInicio),
    })),
  );

  private readonly buscadas = computed(() => {
    const texto = this.busqueda().trim().toLocaleLowerCase();
    return this.festividades()
      .filter((f) => !texto || `${f.nombre} ${f.ocasion ?? ''}`.toLocaleLowerCase().includes(texto))
      .sort((a, b) => Number(b.enCurso) - Number(a.enCurso) || a.diasRestantes - b.diasRestantes);
  });

  protected readonly filtradas = computed(() =>
    this.buscadas().filter((f) => {
      switch (this.filtro()) {
        case 'PROXIMAS':
          return f.activa && !f.enCurso && f.diasRestantes <= DIAS_PROXIMAS;
        case 'EN_CURSO':
          return f.activa && f.enCurso;
        case 'INACTIVAS':
          return !f.activa;
        default:
          return true;
      }
    }),
  );

  protected readonly porPagina = 9;
  protected readonly paginaActual = signal(1);
  protected readonly pagina = computed(() => paginar(this.filtradas(), this.paginaActual(), this.porPagina));

  constructor() {
    effect(() => {
      this.busqueda();
      this.filtro();
      this.paginaActual.set(1);
    });
  }

  protected readonly opciones = computed<OpcionFiltro[]>(() => {
    const base = this.buscadas();
    return [
      { valor: 'TODAS', etiqueta: 'Todas', cantidad: base.length },
      { valor: 'PROXIMAS', etiqueta: 'Próximas', cantidad: base.filter((f) => f.activa && !f.enCurso && f.diasRestantes <= DIAS_PROXIMAS).length, tono: 'warning' },
      { valor: 'EN_CURSO', etiqueta: 'En curso', cantidad: base.filter((f) => f.activa && f.enCurso).length, tono: 'success' },
      { valor: 'INACTIVAS', etiqueta: 'Pausadas', cantidad: base.filter((f) => !f.activa).length, tono: 'neutral' },
    ];
  });

  protected readonly form = this.fb.nonNullable.group({
    nombre: ['', [Validators.required, Validators.maxLength(80)]],
    ocasion: [''],
    descripcion: [''],
    imagenUrl: [''],
    diaInicio: [1, [Validators.required, Validators.min(1), Validators.max(31)]],
    mesInicio: [1, Validators.required],
    diaFin: [1, [Validators.required, Validators.min(1), Validators.max(31)]],
    mesFin: [1, Validators.required],
    activa: [true],
    items: this.fb.nonNullable.array<string>([]),
  });

  protected get items(): FormArray {
    return this.form.controls.items;
  }

  ngOnInit(): void {
    this.cargar();
  }

  protected tono(f: Festividad): Tono {
    if (!f.activa) return 'neutral';
    const clave = (f.ocasion || f.nombre).toLocaleLowerCase();
    const hash = [...clave].reduce((suma, letra) => suma + letra.charCodeAt(0), 0);
    return PALETA[hash % PALETA.length];
  }

  protected rango(f: Festividad): string {
    const inicio = `${f.diaInicio} ${MESES[f.mesInicio - 1]}`;
    const fin = `${f.diaFin} ${MESES[f.mesFin - 1]}`;
    return inicio === fin ? inicio : `${inicio} – ${fin}`;
  }

  protected cercania(f: Festividad): number {
    if (f.enCurso) return 100;
    return Math.max(4, 100 - (f.diasRestantes / 365) * 100);
  }

  protected nueva(): void {
    this.editandoId.set(null);
    this.items.clear();
    this.form.reset();
    this.abrirModal();
  }

  protected editar(f: Festividad): void {
    this.editandoId.set(f.id);
    this.items.clear();
    f.items.forEach((item) => this.items.push(this.fb.nonNullable.control(item, Validators.required)));
    this.form.patchValue({
      nombre: f.nombre,
      ocasion: f.ocasion ?? '',
      descripcion: f.descripcion ?? '',
      imagenUrl: f.imagenUrl ?? '',
      diaInicio: f.diaInicio,
      mesInicio: f.mesInicio,
      diaFin: f.diaFin,
      mesFin: f.mesFin,
      activa: f.activa,
    });
    this.abrirModal();
  }

  protected agregarItem(): void {
    this.items.push(this.fb.nonNullable.control('', Validators.required));
  }

  protected guardar(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const v = this.form.getRawValue();
    const payload: FestividadPayload = {
      nombre: v.nombre.trim(),
      ocasion: v.ocasion.trim() || null,
      descripcion: v.descripcion.trim() || null,
      imagenUrl: v.imagenUrl.trim() || null,
      diaInicio: Number(v.diaInicio),
      mesInicio: Number(v.mesInicio),
      diaFin: Number(v.diaFin),
      mesFin: Number(v.mesFin),
      activa: v.activa,
      items: (v.items as string[]).map((i) => i.trim()).filter(Boolean),
    };
    this.guardando.set(true);
    this.errorModal.set(null);
    this.servicio.guardar(this.editandoId(), payload).subscribe({
      next: () => {
        this.guardando.set(false);
        this.abierto.set(false);
        this.toast.mostrar('Festividad guardada', payload.nombre, 'success');
        this.cargar();
      },
      error: (err) => {
        this.guardando.set(false);
        this.errorModal.set(mensajeDeError(err));
      },
    });
  }

  protected alternarActiva(f: Festividad): void {
    const { id, nombre, ocasion, descripcion, mesInicio, diaInicio, mesFin, diaFin, imagenUrl, items } = f;
    const payload: FestividadPayload = { nombre, ocasion, descripcion, mesInicio, diaInicio, mesFin, diaFin, imagenUrl, items, activa: !f.activa };
    this.servicio.guardar(id, payload).subscribe({
      next: () => {
        this.toast.mostrar(payload.activa ? 'Festividad activada' : 'Festividad pausada', nombre, 'info');
        this.cargar();
      },
      error: (err) => this.toast.mostrar('No se pudo actualizar', mensajeDeError(err), 'error'),
    });
  }

  protected eliminar(f: Festividad): void {
    if (!confirm(`¿Eliminar "${f.nombre}"? Esta acción no se puede deshacer.`)) return;
    this.servicio.eliminar(f.id).subscribe({
      next: () => {
        this.toast.mostrar('Festividad eliminada', f.nombre, 'info');
        this.cargar();
      },
      error: (err) => this.toast.mostrar('No se pudo eliminar', mensajeDeError(err), 'error'),
    });
  }

  private cargar(): void {
    this.cargando.set(true);
    this.error.set(null);
    this.servicio.listar().subscribe({
      next: (lista) => {
        this.festividades.set(lista);
        this.cargando.set(false);
      },
      error: (err) => {
        this.error.set(mensajeDeError(err));
        this.cargando.set(false);
      },
    });
  }

  private abrirModal(): void {
    this.errorModal.set(null);
    this.abierto.set(true);
  }
}
