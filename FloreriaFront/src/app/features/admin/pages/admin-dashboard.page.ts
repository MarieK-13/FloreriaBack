import { DatePipe } from '@angular/common';
import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { mensajeDeError } from '../../../core/errors/app-error';
import { AuthService } from '../../../core/services/auth.service';
import { PedidosService } from '../../../core/services/pedidos.service';
import { Pedido } from '../../../shared/models/pedido.model';
import {
  DashboardFinanciero,
  DashboardOperativo,
  DashboardService,
} from '../services/dashboard.service';
import { DashboardAdmin } from './dashboard/dashboard-admin';
import { DashboardOperario } from './dashboard/dashboard-operario';

const HORA = new Intl.DateTimeFormat('es-PE', { hour: '2-digit', minute: '2-digit' });

@Component({
  selector: 'app-admin-dashboard-page',
  imports: [DatePipe, DashboardAdmin, DashboardOperario],
  template: `
    <section class="fs-enter">
      <header class="fs-page-head">
        <div>
          <h1 class="titulo">Resumen</h1>
          <p>
            {{ hoy | date: "EEEE d 'de' MMMM" }} ·
            {{ esAdmin() ? 'Visión general del negocio' : 'Trabajo del taller' }}
          </p>
        </div>
        <button
          type="button"
          class="fs-btn fs-btn--ghost"
          (click)="cargar()"
          [disabled]="cargando()"
        >
          {{ cargando() ? 'Actualizando…' : 'Actualizar' }}
        </button>
      </header>

      @if (error()) {
        <div class="fs-card fs-state">
          <strong>{{ error() }}</strong>
          <button type="button" class="fs-btn" (click)="cargar()">Reintentar</button>
        </div>
      }

      @if (esAdmin()) {
        <app-dashboard-admin
          [operativo]="operativo()"
          [financiero]="financiero()"
          [errorFinanciero]="errorFinanciero()"
          [nombre]="nombre()"
          [actualizado]="actualizado()"
        />
      } @else if (operativo(); as op) {
        <app-dashboard-operario
          [datos]="op"
          [pedidos]="pedidos()"
          [nombre]="nombre()"
          [actualizado]="actualizado()"
        />
      }

      @if (cargando() && !operativo()) {
        <div class="fs-card fs-state"><span class="fs-spinner"></span>Cargando resumen…</div>
      }
    </section>
  `,
  styles: `
    .titulo {
      font-family: var(--font-display);
      font-size: clamp(1.9rem, 3vw, 2.4rem) !important;
      font-weight: 600;
    }
  `,
})
export class AdminDashboardPage implements OnInit {
  private readonly dashboard = inject(DashboardService);
  private readonly auth = inject(AuthService);
  private readonly pedidosService = inject(PedidosService);

  protected readonly hoy = new Date();
  protected readonly operativo = signal<DashboardOperativo | null>(null);
  protected readonly financiero = signal<DashboardFinanciero | null>(null);
  protected readonly pedidos = signal<Pedido[]>([]);
  protected readonly actualizado = signal('');
  protected readonly cargando = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly errorFinanciero = signal(false);

  protected readonly esAdmin = computed(() => this.auth.user()?.role === 'ADMINISTRADOR');
  protected readonly nombre = computed(() => this.auth.user()?.name.split(' ')[0] ?? '');

  ngOnInit(): void {
    this.cargar();
  }

  protected cargar(): void {
    this.cargando.set(true);
    this.error.set(null);
    this.errorFinanciero.set(false);
    this.dashboard.operativo().subscribe({
      next: (op) => {
        this.operativo.set(op);
        this.actualizado.set(HORA.format(new Date()));
        this.cargando.set(false);
      },
      error: (err) => {
        this.error.set(mensajeDeError(err));
        this.cargando.set(false);
      },
    });
    if (this.esAdmin()) {
      this.dashboard.financiero().subscribe({
        next: (fin) => this.financiero.set(fin),
        error: () => this.errorFinanciero.set(true),
      });
    } else {
      this.pedidosService.listarTodos().subscribe({
        next: (lista) => this.pedidos.set(lista),
        error: () => this.pedidos.set([]),
      });
    }
  }
}
