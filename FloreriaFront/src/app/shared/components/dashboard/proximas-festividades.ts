import { DatePipe } from '@angular/common';
import { Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Festividad } from '../../models/festividad.model';

@Component({
  selector: 'app-proximas-festividades',
  imports: [DatePipe, RouterLink],
  template: `
    <section class="fs-panel">
      <header class="fs-panel__head">
        <h2>{{ titulo() }}</h2>
        @if (rutaVerTodo(); as ruta) {
          <a [routerLink]="ruta">Ver calendario</a>
        }
      </header>
      <ul class="fs-rows">
        @for (f of festividades(); track f.id) {
          <li>
            <span class="fs-rows__main">
              <strong>{{ f.nombre }}</strong>
              <small
                >{{ f.proximaFechaInicio | date: "d 'de' MMMM" }}
                @if (f.ocasion) {
                  · {{ f.ocasion }}
                }
              </small>
            </span>
            <span class="fs-rows__side">
              @if (f.enCurso) {
                <span class="fs-badge fs-badge--success">En curso</span>
              } @else {
                <span
                  class="fs-badge"
                  [class]="
                    f.diasRestantes <= 7
                      ? 'fs-badge fs-badge--warning'
                      : 'fs-badge fs-badge--neutral'
                  "
                >
                  {{ f.diasRestantes === 1 ? 'Mañana' : 'En ' + f.diasRestantes + ' días' }}
                </span>
              }
            </span>
          </li>
        } @empty {
          <li class="fs-empty">No hay festividades próximas registradas.</li>
        }
      </ul>
    </section>
  `,
})
export class ProximasFestividades {
  readonly festividades = input.required<Festividad[]>();
  readonly titulo = input('Próximas fechas');
  readonly rutaVerTodo = input<string | null>(null);
}
