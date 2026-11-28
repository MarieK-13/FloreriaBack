import { CurrencyPipe, DatePipe } from '@angular/common';
import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { mensajeDeError } from '../../../core/errors/app-error';
import { PedidosService } from '../../../core/services/pedidos.service';
import { EstadoBadge } from '../../../shared/components/estado-badge/estado-badge';
import {
  codigoCorto,
  ESTADO_INFO,
  ESTADOS_ACTIVOS,
  ESTADOS_FINALIZADOS_MAL,
  FRANJA_INFO,
  Pedido,
} from '../../../shared/models/pedido.model';

type Filtro = 'TODOS' | 'ACTIVOS' | 'ENTREGADOS' | 'CANCELADOS';

@Component({
  selector: 'app-mis-pedidos-page',
  imports: [CurrencyPipe, DatePipe, RouterLink, EstadoBadge],
  template: `
    <div class="orders fs-enter">
      <header class="fs-page-head">
        <div>
          <a routerLink="/mi-cuenta" class="back">← Mi cuenta</a>
          <h1>Mis pedidos</h1>
          <p>Paga, sigue la preparación y descarga tu ticket de recojo.</p>
        </div>
        <button type="button" class="fs-btn fs-btn--ghost" (click)="cargar()" [disabled]="cargando()">Actualizar</button>
      </header>

      @if (porPagar() > 0) {
        <div class="fs-alert fs-alert--warning">
          Tienes {{ porPagar() }} pedido(s) esperando pago. Si no pagas a tiempo se cancelan automáticamente.
        </div>
      }

      <nav class="fs-tabs" aria-label="Filtrar pedidos">
        @for (opcion of filtros; track opcion.valor) {
          <button type="button" [class.is-active]="filtro() === opcion.valor" (click)="filtro.set(opcion.valor)">
            {{ opcion.etiqueta }} ({{ contar(opcion.valor) }})
          </button>
        }
      </nav>

      @if (error()) {
        <div class="fs-card fs-state">
          <strong>No pudimos cargar tus pedidos</strong>
          <p>{{ error() }}</p>
          <button type="button" class="fs-btn" (click)="cargar()">Reintentar</button>
        </div>
      } @else if (cargando()) {
        <div class="fs-card fs-state"><span class="fs-spinner"></span>Cargando…</div>
      } @else if (filtrados().length === 0) {
        <div class="fs-card fs-state">
          <strong>{{ pedidos().length ? 'No hay pedidos en esta pestaña' : 'Aún no tienes pedidos' }}</strong>
          <a routerLink="/catalogo" class="fs-btn">Explorar catálogo</a>
        </div>
      } @else {
        <ul class="list fs-stagger">
          @for (pedido of filtrados(); track pedido.id) {
            <li>
              <a class="row fs-card fs-lift" [routerLink]="['/mis-pedidos', pedido.id]">
                <div class="main">
                  <div class="title">
                    <strong>{{ codigo(pedido.id) }}</strong>
                    <app-estado-badge [estado]="pedido.estado" />
                  </div>
                  <span class="items">{{ resumenItems(pedido) }}</span>
                  <small>{{ info[pedido.estado].paraCliente }}</small>
                </div>
                <div class="meta">
                  @if (pedido.fechaRecojo) {
                    <span>Recojo {{ pedido.fechaRecojo | date: 'EEE d MMM' }} · {{ franja(pedido) }}</span>
                  }
                  <strong>{{ pedido.total | currency: 'PEN' : 'S/ ' }}</strong>
                </div>
                <span class="chevron" aria-hidden="true">›</span>
              </a>
            </li>
          }
        </ul>
      }
    </div>
  `,
  styleUrl: './mis-pedidos.page.scss',
})
export class MisPedidosPage implements OnInit {
  private readonly pedidosService = inject(PedidosService);

  protected readonly info = ESTADO_INFO;
  protected readonly filtros: { valor: Filtro; etiqueta: string }[] = [
    { valor: 'TODOS', etiqueta: 'Todos' },
    { valor: 'ACTIVOS', etiqueta: 'En curso' },
    { valor: 'ENTREGADOS', etiqueta: 'Entregados' },
    { valor: 'CANCELADOS', etiqueta: 'Cancelados' },
  ];
  protected readonly pedidos = signal<Pedido[]>([]);
  protected readonly cargando = signal(true);
  protected readonly error = signal<string | null>(null);
  protected readonly filtro = signal<Filtro>('TODOS');

  protected readonly filtrados = computed(() => this.pedidos().filter((p) => this.coincide(p, this.filtro())));
  protected readonly porPagar = computed(() => this.pedidos().filter((p) => p.estado === 'PENDIENTE_PAGO').length);

  ngOnInit(): void {
    this.cargar();
  }

  protected cargar(): void {
    this.cargando.set(true);
    this.error.set(null);
    this.pedidosService.obtenerMisPedidos().subscribe({
      next: (lista) => {
        this.pedidos.set(lista);
        this.cargando.set(false);
      },
      error: (err) => {
        this.error.set(mensajeDeError(err));
        this.cargando.set(false);
      },
    });
  }

  protected contar(filtro: Filtro): number {
    return this.pedidos().filter((p) => this.coincide(p, filtro)).length;
  }

  protected codigo(id: string): string {
    return codigoCorto(id);
  }

  protected franja(pedido: Pedido): string {
    return pedido.franjaHoraria ? FRANJA_INFO[pedido.franjaHoraria].etiqueta : '';
  }

  protected resumenItems(pedido: Pedido): string {
    return pedido.detalles.map((d) => `${d.cantidad} × ${d.productoNombre}`).join(' · ');
  }

  private coincide(pedido: Pedido, filtro: Filtro): boolean {
    switch (filtro) {
      case 'ACTIVOS':
        return ESTADOS_ACTIVOS.has(pedido.estado);
      case 'ENTREGADOS':
        return pedido.estado === 'ENTREGADO';
      case 'CANCELADOS':
        return ESTADOS_FINALIZADOS_MAL.has(pedido.estado);
      default:
        return true;
    }
  }
}
