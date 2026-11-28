import { Component, ElementRef, HostListener, input, model, viewChild } from '@angular/core';
import { UiIcon } from '../ui-icon/ui-icon';

@Component({
  selector: 'app-search-field',
  imports: [UiIcon],
  template: `
    <label class="fs-search">
      <app-ui-icon name="search" [size]="16" />
      <span class="sr-only">{{ etiqueta() || placeholder() }}</span>
      <input
        #campo
        type="search"
        [placeholder]="placeholder()"
        [value]="valor()"
        (input)="valor.set(campo.value)"
        (keydown.escape)="limpiar()"
        autocomplete="off"
      />
      @if (valor()) {
        <button type="button" class="fs-search__clear" (click)="limpiar()" aria-label="Limpiar búsqueda">
          <app-ui-icon name="x" [size]="14" />
        </button>
      } @else if (atajo()) {
        <kbd class="fs-search__kbd" aria-hidden="true">/</kbd>
      }
    </label>
  `,
})
export class SearchField {
  readonly valor = model('');
  readonly placeholder = input('Buscar…');
  readonly etiqueta = input('');
  readonly atajo = input(false);

  private readonly campo = viewChild.required<ElementRef<HTMLInputElement>>('campo');

  @HostListener('document:keydown', ['$event'])
  protected enfocarConAtajo(evento: KeyboardEvent): void {
    if (!this.atajo() || evento.key !== '/') return;
    const destino = evento.target as HTMLElement | null;
    if (destino && ['INPUT', 'TEXTAREA', 'SELECT'].includes(destino.tagName)) return;
    evento.preventDefault();
    this.campo().nativeElement.focus();
  }

  protected limpiar(): void {
    this.valor.set('');
    this.campo().nativeElement.focus();
  }
}
