import { CurrencyPipe, DatePipe } from '@angular/common';
import { Component, computed, DestroyRef, inject, OnInit, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { BRAND_CONFIG } from '../../../core/config/brand.config';
import { mensajeDeError, traducirError } from '../../../core/errors/app-error';
import { PedidosService } from '../../../core/services/pedidos.service';
import { EstadoBadge } from '../../../shared/components/estado-badge/estado-badge';
import {
  codigoCorto,
  ESTADO_INFO,
  ESTADOS_FINALIZADOS_MAL,
  FLUJO_PEDIDO,
  FRANJA_INFO,
  HistorialPedido,
  METODO_PAGO_INFO,
  MetodoPago,
  Pedido,
} from '../../../shared/models/pedido.model';
import { formatearDuracion } from '../../../shared/utils/tiempo';

const ESTADOS_CON_SEGUIMIENTO = new Set(['PENDIENTE_PAGO', 'PAGO_POR_VALIDAR', 'PAGADO', 'EN_PREPARACION']);

@Component({
  selector: 'app-pedido-detalle-page',
  imports: [CurrencyPipe, DatePipe, ReactiveFormsModule, RouterLink, EstadoBadge],
  template: `
    <div class="detail fs-enter">
      <a routerLink="/mis-pedidos" class="back no-print">← Mis pedidos</a>

      @if (error()) {
        <div class="fs-card fs-state">
          <strong>No pudimos cargar el pedido</strong>
          <p>{{ error() }}</p>
          <button type="button" class="fs-btn" (click)="cargar()">Reintentar</button>
        </div>
      } @else if (pedido(); as p) {
        @if (esNuevo()) {
          <div class="fs-alert fs-alert--success no-print">¡Pedido creado! Ahora realiza el pago para que empecemos a prepararlo.</div>
        }

        <header class="head no-print">
          <div>
            <h1>Pedido {{ codigo(p.id) }}</h1>
            <p>{{ p.fechaPedido | date: "d 'de' MMMM, HH:mm" }}</p>
          </div>
          <app-estado-badge [estado]="p.estado" />
        </header>

        @if (cancelado()) {
          <div class="fs-alert fs-alert--error">
            <strong>{{ info[p.estado].etiqueta }}.</strong> {{ p.motivoCancelacion || info[p.estado].paraCliente }}
          </div>
        } @else {
          <ol class="steps no-print" aria-label="Avance del pedido">
            @for (paso of flujo; track paso; let i = $index) {
              <li [class.done]="i < pasoActual()" [class.current]="i === pasoActual()">
                <span class="dot" aria-hidden="true"></span>
                <span>{{ info[paso].etiqueta }}</span>
              </li>
            }
          </ol>
        }

        @if (p.estado === 'PENDIENTE_PAGO') {
          <section class="fs-card pay no-print">
            <div class="pay-head">
              <div>
                <h2>Paga {{ p.total | currency: 'PEN' : 'S/ ' }}</h2>
                <p>Yape o Plin a <strong>{{ pagos.yape }}</strong> · Titular: {{ pagos.titular }}</p>
              </div>
              <div class="countdown" [class.urgent]="minutosRestantes() < 15" role="timer">
                <small>Tiempo para pagar</small>
                <strong>{{ cuentaRegresiva() }}</strong>
              </div>
            </div>

            <form [formGroup]="pagoForm" (ngSubmit)="informarPago(p)" class="pay-form">
              <div class="metodos" role="radiogroup" aria-label="Método de pago">
                @for (metodo of metodos; track metodo) {
                  <label [class.selected]="pagoForm.controls.metodoPago.value === metodo">
                    <input type="radio" formControlName="metodoPago" [value]="metodo" />
                    {{ metodoInfo[metodo] }}
                  </label>
                }
              </div>
              <label class="fs-field">
                <span>Número de operación</span>
                <input formControlName="numeroOperacion" placeholder="Ej. 01234567" autocomplete="off" />
                @if (errorPago(); as msg) { <em class="fs-field-error">{{ msg }}</em> }
              </label>
              <div class="pay-actions">
                <button type="submit" class="fs-btn" [disabled]="procesando() || pagoForm.invalid">
                  {{ procesando() ? 'Enviando…' : 'Ya pagué, informar' }}
                </button>
                <button type="button" class="fs-btn fs-btn--danger" (click)="confirmarCancelacion.set(true)" [disabled]="procesando()">
                  Cancelar pedido
                </button>
              </div>
            </form>
          </section>
        }

        @if (p.estado === 'PAGO_POR_VALIDAR') {
          <div class="fs-alert fs-alert--info no-print">
            Recibimos tu operación <strong>{{ p.numeroOperacion }}</strong> ({{ p.metodoPago ? metodoInfo[p.metodoPago] : '' }}).
            La estamos validando; te avisaremos en tus notificaciones.
          </div>
        }

        @if (p.estado === 'LISTO_PARA_RECOJO' && p.codigoRecojo) {
          <article class="ticket" aria-label="Ticket de recojo">
            <header>
              <span>Ticket de recojo</span>
              <strong>{{ brand }}</strong>
            </header>
            <div class="code">
              <small>Código de recojo</small>
              <strong>{{ p.codigoRecojo }}</strong>
            </div>
            <dl>
              <div><dt>Pedido</dt><dd>{{ codigo(p.id) }}</dd></div>
              <div><dt>Recoge</dt><dd>{{ p.nombreRecoge }}</dd></div>
              <div><dt>Fecha</dt><dd>{{ p.fechaRecojo | date: 'EEE d MMM' }} · {{ franja() }}</dd></div>
              <div><dt>Recoger hasta</dt><dd>{{ p.limiteRecojo | date: 'd MMM yyyy' }}</dd></div>
              <div><dt>Sede</dt><dd>{{ store.direccion }}</dd></div>
              <div><dt>Total pagado</dt><dd>{{ p.total | currency: 'PEN' : 'S/ ' }}</dd></div>
            </dl>
            <button type="button" class="fs-btn fs-btn--block no-print" (click)="imprimir()">Imprimir o guardar PDF</button>
          </article>
        }

        <div class="grid no-print">
          <section class="fs-card">
            <h2>Productos</h2>
            <ul class="lines">
              @for (d of p.detalles; track d.id) {
                <li><span>{{ d.cantidad }} × {{ d.productoNombre }}</span><strong>{{ d.subtotal | currency: 'PEN' : 'S/ ' }}</strong></li>
              }
              <li class="total"><span>Total</span><strong>{{ p.total | currency: 'PEN' : 'S/ ' }}</strong></li>
            </ul>
            @if (p.mensajeTarjeta) {
              <blockquote>“{{ p.mensajeTarjeta }}”</blockquote>
            }
          </section>

          <section class="fs-card">
            <h2>Recojo</h2>
            <dl class="facts">
              <div><dt>Quién recoge</dt><dd>{{ p.nombreRecoge || '—' }}</dd></div>
              <div><dt>Fecha</dt><dd>{{ p.fechaRecojo ? (p.fechaRecojo | date: 'EEEE d MMM') : '—' }}</dd></div>
              <div><dt>Horario</dt><dd>{{ franja() || '—' }}</dd></div>
              <div><dt>Sede</dt><dd>{{ store.direccion }}</dd></div>
            </dl>
            @if (historial().length) {
              <h3>Historial</h3>
              <ol class="history">
                @for (h of historial(); track h.fecha) {
                  <li>
                    <strong>{{ info[h.estadoNuevo].etiqueta }}</strong>
                    <small>{{ h.fecha | date: 'd MMM, HH:mm' }}{{ h.motivo ? ' · ' + h.motivo : '' }}</small>
                  </li>
                }
              </ol>
            }
          </section>
        </div>
      } @else {
        <div class="fs-card fs-state"><span class="fs-spinner"></span>Cargando pedido…</div>
      }

      @if (confirmarCancelacion()) {
        <div class="fs-modal-backdrop" (click)="confirmarCancelacion.set(false)">
          <div class="fs-modal" role="dialog" aria-modal="true" aria-labelledby="cancel-title" (click)="$event.stopPropagation()">
            <h2 id="cancel-title">¿Cancelar este pedido?</h2>
            <p>Liberaremos las flores reservadas. Esta acción no se puede deshacer.</p>
            <div class="fs-modal-actions">
              <button type="button" class="fs-btn fs-btn--ghost" (click)="confirmarCancelacion.set(false)">Volver</button>
              <button type="button" class="fs-btn fs-btn--danger" (click)="cancelar()">Sí, cancelar</button>
            </div>
          </div>
        </div>
      }
    </div>
  `,
  styleUrl: './pedido-detalle.page.scss',
})
export class PedidoDetallePage implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly pedidosService = inject(PedidosService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly info = ESTADO_INFO;
  protected readonly flujo = FLUJO_PEDIDO;
  protected readonly metodoInfo = METODO_PAGO_INFO;
  protected readonly metodos = Object.keys(METODO_PAGO_INFO) as MetodoPago[];
  protected readonly pagos = BRAND_CONFIG.pagos;
  protected readonly store = BRAND_CONFIG.store;
  protected readonly brand = BRAND_CONFIG.name;

  protected readonly pedido = signal<Pedido | null>(null);
  protected readonly historial = signal<HistorialPedido[]>([]);
  protected readonly error = signal<string | null>(null);
  protected readonly procesando = signal(false);
  protected readonly errorPago = signal<string | null>(null);
  protected readonly confirmarCancelacion = signal(false);
  protected readonly esNuevo = signal(false);
  private readonly ahora = signal(Date.now());

  protected readonly pagoForm = inject(FormBuilder).nonNullable.group({
    metodoPago: ['YAPE' as MetodoPago, Validators.required],
    numeroOperacion: ['', [Validators.required, Validators.pattern(/^[A-Za-z0-9-]{4,50}$/)]],
  });

  protected readonly cancelado = computed(() => {
    const p = this.pedido();
    return p !== null && ESTADOS_FINALIZADOS_MAL.has(p.estado);
  });
  protected readonly pasoActual = computed(() => {
    const p = this.pedido();
    return p ? FLUJO_PEDIDO.indexOf(p.estado) : -1;
  });
  protected readonly franja = computed(() => {
    const f = this.pedido()?.franjaHoraria;
    return f ? `${FRANJA_INFO[f].etiqueta} (${FRANJA_INFO[f].horario})` : '';
  });
  protected readonly minutosRestantes = computed(() => {
    const expira = this.pedido()?.expiraEn;
    return expira ? Math.max(0, (new Date(expira).getTime() - this.ahora()) / 60000) : 0;
  });
  protected readonly cuentaRegresiva = computed(() => formatearDuracion(this.minutosRestantes() * 60000));

  ngOnInit(): void {
    this.route.paramMap.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(() => {
      this.pedido.set(null);
      this.historial.set([]);
      this.confirmarCancelacion.set(false);
      this.errorPago.set(null);
      this.pagoForm.reset({ metodoPago: 'YAPE', numeroOperacion: '' });
      this.esNuevo.set(this.route.snapshot.queryParamMap.has('nuevo'));
      this.cargar();
    });
    const reloj = setInterval(() => this.ahora.set(Date.now()), 1000);
    const seguimiento = setInterval(() => {
      const estado = this.pedido()?.estado;
      if (estado && ESTADOS_CON_SEGUIMIENTO.has(estado)) this.cargar(false);
    }, 30000);
    this.destroyRef.onDestroy(() => {
      clearInterval(reloj);
      clearInterval(seguimiento);
    });
  }

  protected cargar(mostrarCarga = true): void {
    const id = this.route.snapshot.paramMap.get('id');
    if (!id) return;
    if (mostrarCarga) this.error.set(null);
    const sigueAbierto = () => this.route.snapshot.paramMap.get('id') === id;
    this.pedidosService.buscar(id).subscribe({
      next: (p) => sigueAbierto() && this.pedido.set(p),
      error: (err) => sigueAbierto() && this.error.set(mensajeDeError(err)),
    });
    this.pedidosService.historial(id).subscribe({
      next: (h) => sigueAbierto() && this.historial.set(h),
      error: () => undefined,
    });
  }

  protected informarPago(p: Pedido): void {
    if (this.pagoForm.invalid) return;
    this.procesando.set(true);
    this.errorPago.set(null);
    this.pedidosService.reportarPago(p.id, this.pagoForm.getRawValue()).subscribe({
      next: (actualizado) => {
        this.pedido.set(actualizado);
        this.esNuevo.set(false);
        this.procesando.set(false);
        this.cargar(false);
      },
      error: (err) => {
        const e = traducirError(err);
        this.errorPago.set(e.errores?.['numeroOperacion'] ?? e.mensaje);
        this.procesando.set(false);
      },
    });
  }

  protected cancelar(): void {
    const p = this.pedido();
    if (!p) return;
    this.confirmarCancelacion.set(false);
    this.procesando.set(true);
    this.pedidosService.cancelar(p.id).subscribe({
      next: (actualizado) => {
        this.pedido.set(actualizado);
        this.procesando.set(false);
        this.cargar(false);
      },
      error: (err) => {
        this.errorPago.set(mensajeDeError(err));
        this.procesando.set(false);
      },
    });
  }

  protected codigo(id: string): string {
    return codigoCorto(id);
  }

  protected imprimir(): void {
    window.print();
  }
}
