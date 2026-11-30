import { Component, ElementRef, HostListener, inject, input, signal } from '@angular/core';
import { UiIcon } from '../ui-icon/ui-icon';

let siguienteId = 0;

@Component({
  selector: 'app-info-tip',
  imports: [UiIcon],
  template: `
    <button
      type="button"
      class="fs-info-tip__boton"
      [attr.aria-label]="etiqueta()"
      [attr.aria-expanded]="abierto()"
      [attr.aria-controls]="id"
      (click)="abierto.set(!abierto())"
    >
      <app-ui-icon name="info" [size]="15" />
    </button>
    @if (abierto()) {
      <span class="fs-info-tip__globo" role="tooltip" [id]="id">
        <ng-content />
      </span>
    }
  `,
  host: { class: 'fs-info-tip' },
})
export class InfoTip {
  readonly etiqueta = input('Más información');
  protected readonly abierto = signal(false);
  protected readonly id = `info-tip-${++siguienteId}`;
  private readonly elemento = inject(ElementRef<HTMLElement>);

  @HostListener('document:click', ['$event'])
  protected cerrarAlHacerClicFuera(evento: MouseEvent): void {
    if (this.abierto() && !this.elemento.nativeElement.contains(evento.target as Node)) {
      this.abierto.set(false);
    }
  }

  @HostListener('document:keydown.escape')
  protected cerrarConEscape(): void {
    this.abierto.set(false);
  }
}
