import { Component, inject, input, output, signal } from '@angular/core';
import { UiIcon } from '../../../shared/components/ui-icon/ui-icon';
import { adminApiErrorMessage } from '../services/admin-data.service';
import { ImagenesService, validarImagen } from '../services/imagenes.service';

@Component({
  selector: 'app-subir-imagen',
  imports: [UiIcon],
  template: `
    <div class="subir-imagen">
      <input #selector type="file" accept="image/jpeg,image/png,image/webp" hidden (change)="subir(selector)" />
      <button type="button" class="fs-btn fs-btn--ghost fs-btn--sm" (click)="selector.click()" [disabled]="subiendo()">
        @if (subiendo()) {
          <span class="fs-spinner fs-spinner--sm" aria-hidden="true"></span> Subiendo foto…
        } @else {
          <app-ui-icon name="upload" [size]="16" /> {{ etiqueta() }}
        }
      </button>
      <small>{{ ayuda() }}</small>
      @if (error()) {
        <small class="fs-field-error" role="alert">{{ error() }}</small>
      }
    </div>
  `,
  styles: `
    .subir-imagen {
      display: grid;
      justify-items: start;
      gap: 4px;

      small {
        color: var(--color-muted);
        font-size: 0.78rem;
      }

      .fs-field-error {
        color: var(--color-danger);
      }
    }
  `,
})
export class SubirImagen {
  readonly etiqueta = input('Subir foto desde tu computadora');
  readonly ayuda = input('JPG, PNG o WebP de hasta 5 MB.');
  readonly subida = output<string>();

  private readonly imagenes = inject(ImagenesService);
  protected readonly subiendo = signal(false);
  protected readonly error = signal('');

  protected subir(selector: HTMLInputElement): void {
    const archivo = selector.files?.[0];
    selector.value = '';
    if (!archivo) return;
    const invalida = validarImagen(archivo);
    this.error.set(invalida ?? '');
    if (invalida) return;
    this.subiendo.set(true);
    this.imagenes.subir(archivo).subscribe({
      next: (url) => {
        this.subiendo.set(false);
        this.subida.emit(url);
      },
      error: (e: unknown) => {
        this.subiendo.set(false);
        this.error.set(adminApiErrorMessage(e, 'No se pudo subir la foto. Inténtalo otra vez.'));
      },
    });
  }
}
