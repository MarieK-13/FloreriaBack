import { DecimalPipe, NgTemplateOutlet } from '@angular/common';
import { Component, computed, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { IconName, UiIcon } from '../ui-icon/ui-icon';

export type TonoKpi = 'normal' | 'warning' | 'danger';
export type TonoIcono = 'neutral' | 'info' | 'warning' | 'success' | 'danger' | 'rose';

@Component({
  selector: 'app-kpi-card',
  imports: [DecimalPipe, NgTemplateOutlet, RouterLink, UiIcon],
  template: `
    @if (ruta(); as destino) {
      <a
        [class]="clases() + ' fs-metric--link'"
        [routerLink]="destino"
        [queryParams]="parametros()"
      >
        <ng-container [ngTemplateOutlet]="contenido" />
      </a>
    } @else {
      <article [class]="clases()"><ng-container [ngTemplateOutlet]="contenido" /></article>
    }

    <ng-template #contenido>
      <div class="fs-metric__top">
        <span class="fs-metric__label">{{ etiqueta() }}</span>
        @if (icono(); as nombre) {
          <span [class]="'fs-metric__icon fs-metric__icon--' + tonoIcono()">
            <app-ui-icon [name]="nombre" [size]="17" />
          </span>
        }
      </div>
      <div class="fs-metric__middle">
        <strong class="fs-metric__value">
          {{ valor() }}
          @if (sub()) {
            <span class="fs-metric__sub">{{ sub() }}</span>
          }
        </strong>
        @if (tendencia() !== null) {
          <span
            class="fs-metric__trend"
            [class.fs-metric__trend--up]="(tendencia() ?? 0) >= 0"
            [class.fs-metric__trend--down]="(tendencia() ?? 0) < 0"
            [attr.aria-label]="'Variación ' + (tendencia() | number: '1.0-1') + '%'"
          >
            {{ (tendencia() ?? 0) >= 0 ? '↗' : '↘' }} {{ tendencia() | number: '1.0-1' }}%
          </span>
        }
      </div>
      @if (detalle()) {
        <span class="fs-metric__foot">{{ detalle() }}</span>
      }
    </ng-template>
  `,
  styles: `
    :host {
      display: block;
      min-width: 0;
    }
  `,
})
export class KpiCard {
  readonly etiqueta = input.required<string>();
  readonly valor = input.required<string | number>();
  readonly sub = input('');
  readonly detalle = input('');
  readonly icono = input<IconName | null>(null);
  readonly tonoIcono = input<TonoIcono>('success');
  readonly tendencia = input<number | null>(null);
  readonly tono = input<TonoKpi>('normal');
  readonly ruta = input<string | null>(null);
  readonly parametros = input<Record<string, string> | null>(null);

  protected readonly clases = computed(() =>
    this.tono() === 'normal' ? 'fs-metric' : `fs-metric fs-metric--${this.tono()}`,
  );
}
