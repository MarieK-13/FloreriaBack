import { Component, effect, ElementRef, input, output, viewChild } from '@angular/core';
import { UiIcon } from '../ui-icon/ui-icon';

let siguienteId = 0;

@Component({
  selector: 'app-modal',
  imports: [UiIcon],
  template: `
    @if (abierto()) {
      <div class="fs-dialog" (click)="cerrar.emit()">
        <section
          #dialogo
          class="fs-dialog__panel"
          [class.fs-dialog__panel--ancho]="ancho() === 'grande'"
          role="dialog"
          aria-modal="true"
          [attr.aria-labelledby]="idTitulo"
          tabindex="-1"
          (click)="$event.stopPropagation()"
          (keydown.escape)="cerrar.emit()"
        >
          <header class="fs-dialog__head">
            <div>
              @if (etiqueta()) {
                <span class="fs-dialog__eyebrow">{{ etiqueta() }}</span>
              }
              <h2 [id]="idTitulo">{{ titulo() }}</h2>
              @if (subtitulo()) {
                <p>{{ subtitulo() }}</p>
              }
            </div>
            <button type="button" class="fs-icon-btn" (click)="cerrar.emit()" aria-label="Cerrar">
              <app-ui-icon name="x" [size]="18" />
            </button>
          </header>
          <div class="fs-dialog__body"><ng-content /></div>
          <footer class="fs-dialog__foot"><ng-content select="[modal-pie]" /></footer>
        </section>
      </div>
    }
  `,
})
export class Modal {
  readonly abierto = input.required<boolean>();
  readonly titulo = input.required<string>();
  readonly subtitulo = input('');
  readonly etiqueta = input('');
  readonly ancho = input<'normal' | 'grande'>('normal');
  readonly cerrar = output<void>();

  protected readonly idTitulo = `fs-modal-titulo-${siguienteId++}`;
  private readonly dialogo = viewChild<ElementRef<HTMLElement>>('dialogo');

  constructor() {
    effect((limpieza) => {
      if (!this.abierto()) return;
      const anterior = document.activeElement as HTMLElement | null;
      document.body.style.overflow = 'hidden';
      queueMicrotask(() => {
        const dialogo = this.dialogo()?.nativeElement;
        const primerCampo = dialogo?.querySelector<HTMLElement>('input, select, textarea');
        (primerCampo ?? dialogo)?.focus();
      });
      limpieza(() => {
        document.body.style.overflow = '';
        anterior?.focus();
      });
    });
  }
}
