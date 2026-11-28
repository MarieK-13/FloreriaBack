import { Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { IconName, UiIcon } from '../ui-icon/ui-icon';

export interface AccesoRapido {
  etiqueta: string;
  ruta: string;
  icono: IconName;
  parametros?: Record<string, string>;
}

@Component({
  selector: 'app-accesos-rapidos',
  imports: [RouterLink, UiIcon],
  template: `
    <nav class="fs-quick" aria-label="Accesos rápidos">
      @for (acceso of accesos(); track acceso.ruta + acceso.etiqueta) {
        <a [routerLink]="acceso.ruta" [queryParams]="acceso.parametros ?? null">
          <span class="fs-quick__icon"><app-ui-icon [name]="acceso.icono" [size]="17" /></span>
          {{ acceso.etiqueta }}
        </a>
      }
    </nav>
  `,
})
export class AccesosRapidos {
  readonly accesos = input.required<AccesoRapido[]>();
}
