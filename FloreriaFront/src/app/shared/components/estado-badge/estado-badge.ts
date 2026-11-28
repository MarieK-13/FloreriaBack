import { Component, computed, input } from '@angular/core';
import { ESTADO_INFO, EstadoPedido } from '../../models/pedido.model';

@Component({
  selector: 'app-estado-badge',
  template: `<span class="fs-badge" [class]="'fs-badge fs-badge--' + info().tono">{{ info().etiqueta }}</span>`,
})
export class EstadoBadge {
  readonly estado = input.required<EstadoPedido>();
  protected readonly info = computed(() => ESTADO_INFO[this.estado()]);
}
