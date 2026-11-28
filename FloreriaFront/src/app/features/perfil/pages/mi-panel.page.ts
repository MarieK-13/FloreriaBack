import { CurrencyPipe, DatePipe } from '@angular/common';
import { Component, computed, DestroyRef, inject, OnInit, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import { mensajeDeError } from '../../../core/errors/app-error';
import { AuthService } from '../../../core/services/auth.service';
import { FestividadesService } from '../../../core/services/festividades.service';
import {
  FechaImportanteResponse,
  MisFechasService,
} from '../../../core/services/mis-fechas.service';
import { PedidosService } from '../../../core/services/pedidos.service';
import { AccesoRapido, AccesosRapidos } from '../../../shared/components/dashboard/accesos-rapidos';
import { Bienvenida } from '../../../shared/components/dashboard/bienvenida';
import { KpiCard } from '../../../shared/components/dashboard/kpi-card';
import { ProximasFestividades } from '../../../shared/components/dashboard/proximas-festividades';
import { EstadoBadge } from '../../../shared/components/estado-badge/estado-badge';
import { Festividad } from '../../../shared/models/festividad.model';
import {
  codigoCorto,
  ESTADO_INFO,
  ESTADOS_ACTIVOS,
  FLUJO_PEDIDO,
  FRANJA_INFO,
  Pedido,
} from '../../../shared/models/pedido.model';
import { diasHasta, formatearDuracion, proximaOcurrenciaAnual } from '../../../shared/utils/tiempo';
import { FavoritosService } from '../../favoritos/services/favoritos.service';

interface FechaProxima {
  id: string;
  persona: string;
  ocasion: string;
  fecha: Date;
  dias: number;
  avisoEn: number;
}

const PASOS = FLUJO_PEDIDO.map((estado) => ({ estado, etiqueta: ESTADO_INFO[estado].etiqueta }));

@Component({
  selector: 'app-mi-panel-page',
  imports: [
    CurrencyPipe,
    DatePipe,
    RouterLink,
    AccesosRapidos,
    Bienvenida,
    KpiCard,
    ProximasFestividades,
    EstadoBadge,
  ],
  template: `
    <section class="container panel fs-enter">
      <app-bienvenida [nombre]="nombre()" [mensaje]="mensajeBienvenida()" class="bienvenida">
        <a class="fs-btn" routerLink="/catalogo">Hacer un pedido</a>
      </app-bienvenida>

      @if (error()) {
        <div class="fs-card fs-state">
          <strong>{{ error() }}</strong>
          <button type="button" class="fs-btn" (click)="cargar()">Reintentar</button>
        </div>
      } @else if (cargando()) {
        <div class="fs-card fs-state"><span class="fs-spinner"></span>Cargando tu panel…</div>
      } @else {
        <div class="fs-dash">
          @if (enCurso(); as pedido) {
            <article
              class="en-curso fs-card"
              [class.en-curso--listo]="pedido.estado === 'LISTO_PARA_RECOJO'"
            >
              <div class="en-curso__head">
                <div>
                  <span class="eyebrow">Pedido en curso · {{ codigo(pedido.id) }}</span>
                  <h2>{{ estadoInfo[pedido.estado].paraCliente }}</h2>
                </div>
                <app-estado-badge [estado]="pedido.estado" />
              </div>

              <ol class="pasos" aria-label="Avance del pedido">
                @for (paso of pasos; track paso.estado; let i = $index) {
                  <li [class.hecho]="i < pasoActual()" [class.actual]="i === pasoActual()">
                    <span class="punto" aria-hidden="true"></span>
                    <span class="etiqueta">{{ paso.etiqueta }}</span>
                  </li>
                }
              </ol>
              <p class="paso-movil">
                Paso {{ pasoActual() + 1 }} de {{ pasos.length }} ·
                {{ estadoInfo[pedido.estado].etiqueta }}
              </p>

              <div class="en-curso__body">
                @if (tiempoParaPagar(); as tiempo) {
                  <div class="dato" [class.urgente]="tiempo.urgente" role="timer">
                    <span>Tiempo para pagar</span>
                    <strong>{{ tiempo.texto }}</strong>
                  </div>
                }
                @if (pedido.estado === 'LISTO_PARA_RECOJO' && pedido.codigoRecojo) {
                  <div class="dato dato--codigo">
                    <span>Código de recojo</span>
                    <strong>{{ pedido.codigoRecojo }}</strong>
                  </div>
                }
                @if (pedido.fechaRecojo) {
                  <div class="dato">
                    <span>Recojo en tienda</span>
                    <strong class="dato__texto">
                      {{ pedido.fechaRecojo | date: "EEE d 'de' MMM" }}
                      @if (pedido.franjaHoraria) {
                        · {{ franjas[pedido.franjaHoraria].etiqueta }}
                      }
                    </strong>
                  </div>
                }
                <div class="dato">
                  <span>Total</span>
                  <strong>{{ pedido.total | currency: 'PEN' : 'S/ ' : '1.2-2' }}</strong>
                </div>
              </div>

              <div class="en-curso__acciones">
                <a class="fs-btn" [routerLink]="['/mis-pedidos', pedido.id]">
                  @switch (pedido.estado) {
                    @case ('PENDIENTE_PAGO') {
                      Pagar ahora
                    }
                    @case ('LISTO_PARA_RECOJO') {
                      Ver mi ticket
                    }
                    @default {
                      Ver detalle
                    }
                  }
                </a>
                @if (activos().length > 1) {
                  <a class="fs-btn fs-btn--ghost" routerLink="/mis-pedidos"
                    >+{{ activos().length - 1 }} pedido(s) más en curso</a
                  >
                }
              </div>
            </article>
          } @else {
            <article class="vacio fs-card">
              <h2>No tienes pedidos en curso</h2>
              <p>Elige un ramo o un pack y recógelo en tienda el día que prefieras.</p>
              <a class="fs-btn" routerLink="/catalogo">Explorar catálogo</a>
            </article>
          }

          <div class="fs-metrics fs-stagger">
            <app-kpi-card
              etiqueta="En curso"
              [valor]="activos().length"
              icono="clock"
              tonoIcono="warning"
              ruta="/mis-pedidos"
            />
            <app-kpi-card
              etiqueta="Entregados"
              [valor]="entregados()"
              icono="box"
              tonoIcono="success"
              ruta="/mis-pedidos"
            />
            <app-kpi-card
              etiqueta="Favoritos"
              [valor]="favoritos.totalFavoritos()"
              icono="heart"
              tonoIcono="rose"
              ruta="/favoritos"
            />
            <app-kpi-card
              etiqueta="Fechas guardadas"
              [valor]="fechas().length"
              icono="calendar"
              tonoIcono="info"
              ruta="/mis-fechas"
            />
          </div>

          <div class="fs-dash-grid">
            <section class="fs-panel">
              <header class="fs-panel__head">
                <h2>Mis próximas fechas</h2>
                <a routerLink="/mis-fechas">{{
                  fechas().length ? 'Administrar' : 'Agregar fecha'
                }}</a>
              </header>
              <ul class="fs-rows">
                @for (f of proximasFechas(); track f.id) {
                  <li>
                    <span class="fs-rows__main">
                      <strong>{{ f.ocasion }} de {{ f.persona }}</strong>
                      <small>
                        {{ f.fecha | date: "EEEE d 'de' MMMM" }}
                        @if (f.avisoEn > 0) {
                          · te avisamos en {{ f.avisoEn }} días
                        }
                      </small>
                    </span>
                    <span class="fs-rows__side">
                      <span
                        class="fs-badge"
                        [class]="
                          f.dias <= 7 ? 'fs-badge fs-badge--warning' : 'fs-badge fs-badge--neutral'
                        "
                      >
                        {{
                          f.dias === 0
                            ? '¡Hoy!'
                            : f.dias === 1
                              ? 'Mañana'
                              : 'En ' + f.dias + ' días'
                        }}
                      </span>
                    </span>
                  </li>
                } @empty {
                  <li class="fs-empty">
                    Guarda cumpleaños y aniversarios para recordártelos a tiempo.
                  </li>
                }
              </ul>
            </section>

            <app-proximas-festividades
              [festividades]="festividades()"
              titulo="Próximas festividades"
            />

            <section class="fs-panel recientes">
              <header class="fs-panel__head">
                <h2>Mis últimos pedidos</h2>
                <a routerLink="/mis-pedidos">Ver todos</a>
              </header>
              <ul class="fs-rows">
                @for (p of recientes(); track p.id) {
                  <li>
                    <a class="fs-rows__main" [routerLink]="['/mis-pedidos', p.id]">
                      <strong
                        >{{ codigo(p.id) }} · {{ p.detalles.length }} producto{{
                          p.detalles.length === 1 ? '' : 's'
                        }}</strong
                      >
                      <small>{{ p.fechaPedido | date: 'd MMM y' }}</small>
                    </a>
                    <span class="fs-rows__side">
                      <span>{{ p.total | currency: 'PEN' : 'S/ ' : '1.2-2' }}</span>
                      <app-estado-badge [estado]="p.estado" />
                    </span>
                  </li>
                } @empty {
                  <li class="fs-empty">Aún no has hecho pedidos.</li>
                }
              </ul>
            </section>
          </div>

          <app-accesos-rapidos [accesos]="accesos" />
        </div>
      }
    </section>
  `,
  styleUrl: './mi-panel.page.scss',
})
export class MiPanelPage implements OnInit {
  private readonly pedidosService = inject(PedidosService);
  private readonly fechasService = inject(MisFechasService);
  private readonly festividadesService = inject(FestividadesService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly auth = inject(AuthService);
  protected readonly favoritos = inject(FavoritosService);

  protected readonly pasos = PASOS;
  protected readonly estadoInfo = ESTADO_INFO;
  protected readonly franjas = FRANJA_INFO;
  protected readonly pedidos = signal<Pedido[]>([]);
  protected readonly fechas = signal<FechaImportanteResponse[]>([]);
  protected readonly festividades = signal<Festividad[]>([]);
  protected readonly cargando = signal(true);
  protected readonly error = signal<string | null>(null);
  private readonly ahora = signal(Date.now());

  protected readonly nombre = computed(() => this.auth.user()?.name.split(' ')[0] ?? '');

  protected readonly mensajeBienvenida = computed(() => {
    const pedido = this.enCurso();
    if (!pedido) return 'Este es el resumen de tus pedidos y fechas especiales.';
    if (pedido.estado === 'LISTO_PARA_RECOJO')
      return 'Tu pedido ya está listo: acércate a la tienda con tu código.';
    if (pedido.estado === 'PENDIENTE_PAGO') return 'Tienes un pedido esperando tu pago.';
    return 'Tu pedido está en camino de estar listo. Te avisaremos cada cambio.';
  });

  protected readonly activos = computed(() =>
    this.pedidos()
      .filter((p) => ESTADOS_ACTIVOS.has(p.estado))
      .sort((a, b) => b.fechaPedido.localeCompare(a.fechaPedido)),
  );
  protected readonly enCurso = computed(() => this.activos()[0] ?? null);
  protected readonly entregados = computed(
    () => this.pedidos().filter((p) => p.estado === 'ENTREGADO').length,
  );
  protected readonly recientes = computed(() =>
    [...this.pedidos()].sort((a, b) => b.fechaPedido.localeCompare(a.fechaPedido)).slice(0, 4),
  );

  protected readonly pasoActual = computed(() => {
    const pedido = this.enCurso();
    return pedido ? FLUJO_PEDIDO.indexOf(pedido.estado) : -1;
  });

  protected readonly tiempoParaPagar = computed(() => {
    const pedido = this.enCurso();
    if (pedido?.estado !== 'PENDIENTE_PAGO' || !pedido.expiraEn) return null;
    const restante = new Date(pedido.expiraEn).getTime() - this.ahora();
    return { texto: formatearDuracion(restante), urgente: restante < 15 * 60_000 };
  });

  protected readonly proximasFechas = computed<FechaProxima[]>(() =>
    this.fechas()
      .map((f) => {
        const fecha = proximaOcurrenciaAnual(f.fecha);
        const dias = diasHasta(fecha);
        return {
          id: f.id,
          persona: f.persona,
          ocasion: f.ocasion,
          fecha,
          dias,
          avisoEn: dias - f.diasAnticipacion,
        };
      })
      .sort((a, b) => a.dias - b.dias)
      .slice(0, 4),
  );

  protected readonly accesos: AccesoRapido[] = [
    { etiqueta: 'Ver catálogo', ruta: '/catalogo', icono: 'flower' },
    { etiqueta: 'Mis pedidos', ruta: '/mis-pedidos', icono: 'box' },
    { etiqueta: 'Favoritos', ruta: '/favoritos', icono: 'heart' },
    { etiqueta: 'Mis fechas', ruta: '/mis-fechas', icono: 'calendar' },
    { etiqueta: 'Mi cuenta', ruta: '/mi-cuenta', icono: 'user' },
  ];

  ngOnInit(): void {
    this.cargar();
    const reloj = setInterval(() => this.ahora.set(Date.now()), 1000);
    this.destroyRef.onDestroy(() => clearInterval(reloj));
  }

  protected cargar(): void {
    this.cargando.set(true);
    this.error.set(null);
    forkJoin({
      pedidos: this.pedidosService.obtenerMisPedidos(),
      fechas: this.fechasService.listarMisFechas(),
    }).subscribe({
      next: ({ pedidos, fechas }) => {
        this.pedidos.set(pedidos);
        this.fechas.set(fechas);
        this.cargando.set(false);
      },
      error: (err) => {
        this.error.set(mensajeDeError(err));
        this.cargando.set(false);
      },
    });
    this.festividadesService.proximas(3).subscribe({
      next: (lista) => this.festividades.set(lista),
      error: () => this.festividades.set([]),
    });
  }

  protected codigo(id: string): string {
    return codigoCorto(id);
  }
}
