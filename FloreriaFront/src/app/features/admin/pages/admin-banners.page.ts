import { Component, computed, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Modal } from '../../../shared/components/panel/modal';
import { UiIcon } from '../../../shared/components/ui-icon/ui-icon';
import { Banner } from '../../../shared/models/banner.model';
import { SubirImagen } from '../components/subir-imagen';
import { adminApiErrorMessage, AdminDataService } from '../services/admin-data.service';

const ENLACE_VALIDO = /^(\/[^\s]*|https?:\/\/[^\s]+)?$/;

@Component({
  selector: 'app-admin-banners-page',
  imports: [ReactiveFormsModule, Modal, SubirImagen, UiIcon],
  template: `
    <section class="fs-page fs-enter">
      <header class="fs-head">
        <div>
          <h1>Banners de portada</h1>
          <p>Las imágenes que rotan en el carrusel de la página de inicio, en el orden que elijas.</p>
        </div>
        <div class="fs-head__actions">
          <button type="button" class="fs-btn" (click)="nuevo()"><app-ui-icon name="plus" [size]="16" /> Nuevo banner</button>
        </div>
      </header>

      @if (mensajeExito()) {
        <p class="fs-alert fs-alert--success" role="status">{{ mensajeExito() }}</p>
      }
      @if (mensajeError() && !modalAbierto()) {
        <p class="fs-alert fs-alert--error" role="alert">{{ mensajeError() }}</p>
      }

      @if (cargando()) {
        <div class="fs-card fs-state"><span class="fs-spinner"></span>Cargando banners…</div>
      } @else if (banners().length === 0) {
        <div class="fs-card fs-state">
          <strong>Todavía no hay banners</strong>
          <span>La portada muestra solo la imagen de bienvenida hasta que subas el primero.</span>
        </div>
      } @else {
        <p class="banners__resumen">{{ activos() }} de {{ banners().length }} se muestran en la portada.</p>
        <ul class="banners">
          @for (b of banners(); track b.id; let i = $index) {
            <li class="banner" [class.banner--oculto]="!b.activo">
              <div class="banner__imagen">
                <img [src]="b.imagenUrl" [alt]="b.titulo" loading="lazy" />
                <span class="banner__orden">{{ i + 1 }}</span>
              </div>
              <div class="banner__cuerpo">
                <strong>{{ b.titulo }}</strong>
                <small>{{ b.subtitulo || 'Sin subtítulo' }}</small>
                @if (b.enlace) {
                  <small class="banner__enlace">Lleva a {{ b.enlace }}</small>
                }
              </div>
              <footer class="banner__pie">
                <label class="fs-switch">
                  <input type="checkbox" [checked]="b.activo" [disabled]="ocupado() === b.id" (change)="alternar(b)" />
                  {{ b.activo ? 'Visible' : 'Oculto' }}
                </label>
                <div class="fs-row-actions">
                  <button type="button" class="fs-icon-btn" [disabled]="i === 0 || !!ocupado()" (click)="mover(i, -1)" [attr.aria-label]="'Subir ' + b.titulo">
                    <app-ui-icon name="chevron-left" [size]="16" />
                  </button>
                  <button type="button" class="fs-icon-btn" [disabled]="i === banners().length - 1 || !!ocupado()" (click)="mover(i, 1)" [attr.aria-label]="'Bajar ' + b.titulo">
                    <app-ui-icon name="chevron-right" [size]="16" />
                  </button>
                  <button type="button" class="fs-icon-btn" (click)="editar(b)" [attr.aria-label]="'Editar ' + b.titulo">
                    <app-ui-icon name="edit" [size]="16" />
                  </button>
                  <button type="button" class="fs-icon-btn fs-icon-btn--danger" (click)="eliminar(b)" [attr.aria-label]="'Eliminar ' + b.titulo">
                    <app-ui-icon name="trash" [size]="16" />
                  </button>
                </div>
              </footer>
            </li>
          }
        </ul>
      }
    </section>

    <app-modal [abierto]="modalAbierto()" [titulo]="editando() ? 'Editar banner' : 'Nuevo banner'" subtitulo="Usa una foto horizontal, al menos de 1600 px de ancho, para que no se vea borrosa." (cerrar)="cerrarModal()">
      <form id="form-banner" [formGroup]="form" (ngSubmit)="guardar()" novalidate>
        @if (mensajeError()) {
          <p class="fs-alert fs-alert--error" role="alert">{{ mensajeError() }}</p>
        }
        <div class="vista-previa" [class.vista-previa--vacia]="!form.controls.imagenUrl.value">
          @if (form.controls.imagenUrl.value) {
            <img [src]="form.controls.imagenUrl.value" alt="Vista previa del banner" />
            @if (form.controls.mostrarTexto.value) {
            <div class="vista-previa__texto">
              <strong>{{ form.controls.titulo.value || 'Título del banner' }}</strong>
              @if (form.controls.subtitulo.value) {
                <span>{{ form.controls.subtitulo.value }}</span>
              }
            </div>
            }
          } @else {
            <app-ui-icon name="image" [size]="28" />
            <span>Aquí verás cómo queda en la portada</span>
          }
        </div>
        <app-subir-imagen [etiqueta]="form.controls.imagenUrl.value ? 'Cambiar foto' : 'Subir foto'" (subida)="form.controls.imagenUrl.setValue($event)" />
        @if (form.controls.imagenUrl.invalid && form.controls.imagenUrl.touched) {
          <small class="fs-field-error">Sube una foto para el banner.</small>
        }
        <div class="fs-form-grid formulario">
          <label class="fs-field fs-span-all">
            <span>Título *</span>
            <input formControlName="titulo" maxlength="120" placeholder="Ej. Flores frescas para mamá" />
            @if (form.controls.titulo.invalid && form.controls.titulo.touched) {
              <small class="fs-field-error">Escribe un título de hasta 120 caracteres.</small>
            }
          </label>
          <label class="fs-field fs-span-all">
            <span>Subtítulo</span>
            <input formControlName="subtitulo" maxlength="250" placeholder="Ej. Envío el mismo día en Ica" />
          </label>
          <label class="fs-field">
            <span>Enlace</span>
            <input formControlName="enlace" maxlength="250" placeholder="/catalogo?ocasion=Amor" />
            @if (form.controls.enlace.invalid && form.controls.enlace.touched) {
              <small class="fs-field-error">Empieza con / o con https://</small>
            } @else {
              <small>Adónde va el cliente al hacer clic. Puede quedar vacío.</small>
            }
          </label>
          <div class="fs-field">
            <span>Estado</span>
            <label class="fs-switch">
              <input type="checkbox" formControlName="activo" />
              {{ form.controls.activo.value ? 'Visible en la portada' : 'Oculto' }}
            </label>
          </div>
          <div class="fs-field fs-span-all">
            <span>Texto sobre la foto</span>
            <label class="fs-switch">
              <input type="checkbox" formControlName="mostrarTexto" />
              {{ form.controls.mostrarTexto.value ? 'Mostrar título y subtítulo' : 'Solo la foto' }}
            </label>
            <small>Apágalo si la imagen ya trae su propio texto, así no se tapan.</small>
          </div>
        </div>
      </form>
      <ng-container modal-pie>
        <button type="button" class="fs-btn fs-btn--ghost" (click)="cerrarModal()">Cancelar</button>
        <button type="submit" form="form-banner" class="fs-btn" [disabled]="guardando()">
          {{ guardando() ? 'Guardando…' : editando() ? 'Guardar cambios' : 'Crear banner' }}
        </button>
      </ng-container>
    </app-modal>
  `,
  styleUrl: './admin-banners.page.scss',
})
export class AdminBannersPage {
  private readonly api = inject(AdminDataService);
  private readonly fb = inject(NonNullableFormBuilder);

  protected readonly banners = signal<Banner[]>([]);
  protected readonly cargando = signal(true);
  protected readonly guardando = signal(false);
  protected readonly ocupado = signal<string | null>(null);
  protected readonly modalAbierto = signal(false);
  protected readonly editando = signal<Banner | null>(null);
  protected readonly mensajeExito = signal('');
  protected readonly mensajeError = signal('');
  protected readonly activos = computed(() => this.banners().filter((b) => b.activo).length);

  protected readonly form = this.fb.group({
    titulo: ['', [Validators.required, Validators.maxLength(120)]],
    subtitulo: ['', Validators.maxLength(250)],
    enlace: ['', [Validators.maxLength(250), Validators.pattern(ENLACE_VALIDO)]],
    imagenUrl: ['', Validators.required],
    activo: [true],
    mostrarTexto: [true],
  });

  constructor() {
    this.cargar();
  }

  protected nuevo(): void {
    this.editando.set(null);
    this.form.reset({ titulo: '', subtitulo: '', enlace: '', imagenUrl: '', activo: true, mostrarTexto: true });
    this.abrirModal();
  }

  protected editar(banner: Banner): void {
    this.editando.set(banner);
    this.form.reset({
      titulo: banner.titulo,
      subtitulo: banner.subtitulo ?? '',
      enlace: banner.enlace ?? '',
      imagenUrl: banner.imagenUrl,
      activo: banner.activo,
      mostrarTexto: banner.mostrarTexto !== false,
    });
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
    const v = this.form.getRawValue();
    const actual = this.editando();
    const siguienteOrden = Math.max(0, ...this.banners().map((b) => b.orden)) + 1;
    this.guardando.set(true);
    this.mensajeError.set('');
    this.api
      .saveBanner(actual?.id ?? null, {
        titulo: v.titulo.trim(),
        subtitulo: v.subtitulo.trim() || null,
        enlace: v.enlace.trim() || null,
        imagenUrl: v.imagenUrl,
        activo: v.activo,
        mostrarTexto: v.mostrarTexto,
        orden: actual?.orden ?? siguienteOrden,
      })
      .subscribe({
        next: () => {
          this.guardando.set(false);
          this.modalAbierto.set(false);
          this.mensajeExito.set(actual ? 'Banner actualizado.' : 'Banner creado.');
          this.cargar();
        },
        error: (e: unknown) => {
          this.guardando.set(false);
          this.mensajeError.set(adminApiErrorMessage(e, 'No se pudo guardar el banner.'));
        },
      });
  }

  protected alternar(banner: Banner): void {
    this.actualizar(banner, { activo: !banner.activo }, banner.activo ? 'Banner oculto.' : 'Banner visible en la portada.');
  }

  protected mover(indice: number, direccion: -1 | 1): void {
    const lista = this.banners();
    const a = lista[indice];
    const b = lista[indice + direccion];
    if (!a || !b) return;
    const ordenA = a.orden === b.orden ? a.orden + direccion : b.orden;
    this.ocupado.set(a.id);
    this.mensajeExito.set('');
    this.mensajeError.set('');
    this.api.saveBanner(a.id, this.payload(a, { orden: ordenA })).subscribe({
      next: () =>
        this.api.saveBanner(b.id, this.payload(b, { orden: a.orden })).subscribe({
          next: () => this.terminarCambio('Orden actualizado.'),
          error: (e: unknown) => this.fallarCambio(e),
        }),
      error: (e: unknown) => this.fallarCambio(e),
    });
  }

  protected eliminar(banner: Banner): void {
    if (!window.confirm(`¿Eliminar el banner "${banner.titulo}"? Esta acción no se puede deshacer.`)) return;
    this.ocupado.set(banner.id);
    this.mensajeExito.set('');
    this.mensajeError.set('');
    this.api.deleteBanner(banner.id).subscribe({
      next: () => this.terminarCambio('Banner eliminado.'),
      error: (e: unknown) => this.fallarCambio(e),
    });
  }

  private actualizar(banner: Banner, cambios: Partial<Banner>, mensaje: string): void {
    this.ocupado.set(banner.id);
    this.mensajeExito.set('');
    this.mensajeError.set('');
    this.api.saveBanner(banner.id, this.payload(banner, cambios)).subscribe({
      next: () => this.terminarCambio(mensaje),
      error: (e: unknown) => this.fallarCambio(e),
    });
  }

  private payload(banner: Banner, cambios: Partial<Banner>) {
    const { id: _id, ...resto } = { ...banner, ...cambios };
    return resto;
  }

  private terminarCambio(mensaje: string): void {
    this.ocupado.set(null);
    this.mensajeExito.set(mensaje);
    this.cargar(false);
  }

  private fallarCambio(e: unknown): void {
    this.ocupado.set(null);
    this.mensajeError.set(adminApiErrorMessage(e, 'No se pudo aplicar el cambio.'));
    this.cargar(false);
  }

  private abrirModal(): void {
    this.mensajeExito.set('');
    this.mensajeError.set('');
    this.modalAbierto.set(true);
  }

  private cargar(mostrarCarga = true): void {
    if (mostrarCarga) this.cargando.set(true);
    this.api.listBanners().subscribe({
      next: (banners) => {
        this.banners.set(banners);
        this.cargando.set(false);
      },
      error: (e: unknown) => {
        this.mensajeError.set(adminApiErrorMessage(e, 'No se pudieron cargar los banners.'));
        this.cargando.set(false);
      },
    });
  }
}
