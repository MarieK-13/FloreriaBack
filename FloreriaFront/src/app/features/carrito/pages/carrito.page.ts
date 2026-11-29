import { CurrencyPipe } from '@angular/common';
import { Component, computed, effect, inject, OnInit, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { BRAND_CONFIG } from '../../../core/config/brand.config';
import { traducirError } from '../../../core/errors/app-error';
import { AccountService } from '../../../core/services/account.service';
import { AuthService } from '../../../core/services/auth.service';
import { PedidosService } from '../../../core/services/pedidos.service';
import { FRANJA_INFO, FranjaHoraria } from '../../../shared/models/pedido.model';
import { fechaIsoLocal } from '../../../shared/utils/tiempo';
import { CatalogService } from '../../catalogo/services/catalog.service';
import { CarritoService } from '../services/carrito.service';

interface OpcionFecha {
  valor: string;
  etiqueta: string;
}

const CELULAR_PERU = /^(\+?51)?[\s-]*9([\s-]*\d){8}$/;

@Component({
  selector: 'app-carrito-page',
  imports: [CurrencyPipe, ReactiveFormsModule, RouterLink],
  template: `
    <div class="cart-page fs-enter">
      <header class="cart-head">
        <div>
          <span class="eyebrow">Tu selección floral</span>
          <h1>Carrito</h1>
        </div>
        @if (carrito.items().length > 0) {
          <button type="button" class="fs-btn fs-btn--ghost" (click)="carrito.vaciarCarrito(true)">Vaciar carrito</button>
        }
      </header>

      @if (carrito.items().length === 0) {
        <section class="fs-card fs-state">
          <span class="empty-icon" aria-hidden="true">✿</span>
          <strong>Tu carrito está vacío</strong>
          <p>Descubre ramos frescos, boxes y detalles para sorprender.</p>
          <a routerLink="/catalogo" class="fs-btn">Explorar catálogo</a>
        </section>
      } @else {
        <div class="cart-layout">
          <section class="items fs-stagger" aria-label="Productos en el carrito">
            @for (item of carrito.items(); track item.producto.id) {
              <article class="item fs-card">
                <div class="thumb fs-zoom">
                  @if (item.producto.imageUrl) {
                    <img [src]="item.producto.imageUrl" [alt]="item.producto.name" loading="lazy" />
                  } @else {
                    <span aria-hidden="true">✿</span>
                  }
                </div>
                <div class="item-info">
                  <small>{{ item.producto.category }}</small>
                  <h3>{{ item.producto.name }}</h3>
                  <span class="unit">
                    @if (item.producto.precioOriginal; as antes) {
                      <del>{{ antes | currency: 'PEN' : 'S/ ' }}</del>
                    }
                    {{ item.producto.price | currency: 'PEN' : 'S/ ' }} c/u
                  </span>
                </div>
                <div class="qty" role="group" [attr.aria-label]="'Cantidad de ' + item.producto.name">
                  <button type="button" aria-label="Disminuir" (click)="carrito.actualizarCantidad(item.producto.id, item.cantidad - 1)">−</button>
                  <span>{{ item.cantidad }}</span>
                  <button type="button" aria-label="Aumentar" (click)="carrito.actualizarCantidad(item.producto.id, item.cantidad + 1)">+</button>
                </div>
                <strong class="subtotal">{{ item.producto.price * item.cantidad | currency: 'PEN' : 'S/ ' }}</strong>
                <button type="button" class="remove" aria-label="Quitar producto" (click)="carrito.eliminarProducto(item.producto.id)">✕</button>
              </article>
            }
          </section>

          <aside class="checkout fs-card">
            <h2>Recojo en tienda</h2>
            <p class="store">📍 {{ store.nombre }} · {{ store.direccion }}<br /><small>{{ store.horario }}</small></p>

            @if (!auth.isLoggedIn()) {
              <div class="fs-alert fs-alert--info">Inicia sesión para generar tu pedido.</div>
              <a routerLink="/ingresar" [queryParams]="{ redirect: '/carrito' }" class="fs-btn fs-btn--block">Iniciar sesión</a>
            } @else {
              <form [formGroup]="form" (ngSubmit)="confirmar()" class="checkout-form" novalidate>
                <label class="fs-field">
                  <span>¿Quién recoge?</span>
                  <input formControlName="nombreRecoge" autocomplete="name" maxlength="100" />
                  @if (error('nombreRecoge'); as msg) { <em class="fs-field-error">{{ msg }}</em> }
                </label>

                <label class="fs-field">
                  <span>Celular de quien recoge <small>(opcional)</small></span>
                  <input formControlName="telefonoRecoge" inputmode="tel" placeholder="987 654 321" />
                  @if (error('telefonoRecoge'); as msg) { <em class="fs-field-error">{{ msg }}</em> }
                </label>

                <div class="fs-grid-2">
                  <label class="fs-field">
                    <span>Fecha</span>
                    <select formControlName="fechaRecojo">
                      @for (opcion of fechas; track opcion.valor) {
                        <option [value]="opcion.valor">{{ opcion.etiqueta }}</option>
                      }
                    </select>
                  </label>
                  <label class="fs-field">
                    <span>Horario</span>
                    <select formControlName="franjaHoraria">
                      @for (franja of franjas(); track franja.valor) {
                        <option [value]="franja.valor">{{ franja.etiqueta }} · {{ franja.horario }}</option>
                      }
                    </select>
                  </label>
                </div>

                <label class="fs-field">
                  <span>Dedicatoria para la tarjeta <small>(opcional)</small></span>
                  <textarea formControlName="mensajeTarjeta" rows="2" maxlength="300"></textarea>
                  <small>{{ form.controls.mensajeTarjeta.value.length }}/300</small>
                </label>

                <div class="terms">
                  <p><strong>Pago anticipado:</strong> al confirmar tendrás <strong>{{ horasParaPagar }} horas</strong> para pagar por Yape o Plin e informar el número de operación. Si no, el pedido se cancela y liberamos las flores.</p>
                  <p><strong>Recojo:</strong> tienes hasta <strong>{{ diasParaRecoger }} día</strong> después de la fecha elegida. Pasado ese plazo el pedido no es reembolsable.</p>
                  <label class="accept">
                    <input type="checkbox" formControlName="aceptaTerminos" />
                    <span>Acepto las condiciones de pago y recojo</span>
                  </label>
                </div>

                @if (errorGeneral()) {
                  <p class="fs-alert fs-alert--error" role="alert">{{ errorGeneral() }}</p>
                }

                <dl class="summary">
                  <div><dt>Productos ({{ carrito.totalUnidades() }})</dt><dd>{{ carrito.subtotal() | currency: 'PEN' : 'S/ ' }}</dd></div>
                  <div><dt>Tarjeta dedicatoria</dt><dd class="free">Gratis</dd></div>
                  <div class="total"><dt>Total a pagar</dt><dd>{{ carrito.subtotal() | currency: 'PEN' : 'S/ ' }}</dd></div>
                </dl>

                <button type="submit" class="fs-btn fs-btn--block" [disabled]="enviando() || form.invalid">
                  {{ enviando() ? 'Creando pedido…' : 'Confirmar pedido' }}
                </button>
              </form>
            }
          </aside>
        </div>
      }
    </div>
  `,
  styleUrl: './carrito.page.scss',
})
export class CarritoPage implements OnInit {
  protected readonly carrito = inject(CarritoService);
  protected readonly auth = inject(AuthService);
  private readonly pedidos = inject(PedidosService);
  private readonly account = inject(AccountService);
  private readonly router = inject(Router);
  private readonly catalogo = inject(CatalogService);

  protected readonly store = BRAND_CONFIG.store;
  protected readonly horasParaPagar = BRAND_CONFIG.pagos.minutosParaPagar / 60;
  protected readonly diasParaRecoger = BRAND_CONFIG.pagos.diasParaRecoger;
  protected readonly fechas = proximasFechas(7);

  protected readonly form = inject(FormBuilder).nonNullable.group({
    nombreRecoge: ['', [Validators.required, Validators.maxLength(100)]],
    telefonoRecoge: ['', Validators.pattern(CELULAR_PERU)],
    fechaRecojo: [this.fechas[0].valor, Validators.required],
    franjaHoraria: ['TARDE' as FranjaHoraria, Validators.required],
    mensajeTarjeta: ['', Validators.maxLength(300)],
    aceptaTerminos: [false, Validators.requiredTrue],
  });

  private readonly fechaElegida = toSignal(this.form.controls.fechaRecojo.valueChanges, {
    initialValue: this.form.controls.fechaRecojo.value,
  });
  protected readonly franjas = computed(() => franjasDisponibles(this.fechaElegida()));

  protected readonly enviando = signal(false);
  protected readonly errorGeneral = signal<string | null>(null);
  private readonly erroresServidor = signal<Record<string, string>>({});

  constructor() {
    effect(() => {
      const disponibles = this.franjas();
      const control = this.form.controls.franjaHoraria;
      if (disponibles.length && !disponibles.some((f) => f.valor === control.value)) {
        control.setValue(disponibles[0].valor);
      }
    });
  }

  ngOnInit(): void {
    if (this.carrito.items().length) {
      this.catalogo.getCatalog().subscribe({
        next: ({ products }) => this.carrito.actualizarProductos(products),
        error: () => undefined,
      });
    }
    if (this.auth.isLoggedIn()) {
      this.account.getProfile().subscribe({
        next: (perfil) => {
          const nombre = [perfil.nombre, perfil.apellidos].filter(Boolean).join(' ').trim();
          if (!this.form.controls.nombreRecoge.value && nombre) {
            this.form.patchValue({ nombreRecoge: nombre, telefonoRecoge: perfil.telefono ?? '' });
          }
        },
      });
    }
  }

  protected error(campo: 'nombreRecoge' | 'telefonoRecoge'): string | null {
    const control = this.form.controls[campo];
    if (this.erroresServidor()[campo]) return this.erroresServidor()[campo];
    if (!control.touched || control.valid) return null;
    if (control.hasError('required')) return 'Este dato es obligatorio.';
    if (control.hasError('pattern')) return 'Ingresa un celular de 9 dígitos que empiece en 9.';
    return 'Revisa este dato.';
  }

  protected confirmar(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const valores = this.form.getRawValue();
    this.enviando.set(true);
    this.errorGeneral.set(null);
    this.erroresServidor.set({});

    this.pedidos
      .crearMiPedido({
        fechaRecojo: valores.fechaRecojo,
        franjaHoraria: valores.franjaHoraria,
        nombreRecoge: valores.nombreRecoge.trim(),
        telefonoRecoge: valores.telefonoRecoge.trim() || undefined,
        mensajeTarjeta: valores.mensajeTarjeta.trim() || undefined,
        detalles: this.carrito.lineasParaPedido(),
      })
      .subscribe({
        next: (pedido) => {
          this.carrito.vaciarCarrito(false);
          void this.router.navigate(['/mis-pedidos', pedido.id], { queryParams: { nuevo: 1 } });
        },
        error: (err) => {
          const error = traducirError(err);
          this.enviando.set(false);
          this.erroresServidor.set(error.errores ?? {});
          this.errorGeneral.set(error.mensaje);
        },
      });
  }
}

const DIAS_ABIERTOS: readonly number[] = BRAND_CONFIG.store.diasAbiertos;

function franjaVigente(franja: FranjaHoraria, fechaIso: string, ahora = new Date()): boolean {
  if (fechaIso !== fechaIsoLocal(ahora)) return true;
  const [hora, minuto] = FRANJA_INFO[franja].fin.split(':').map(Number);
  return ahora.getHours() * 60 + ahora.getMinutes() < hora * 60 + minuto;
}

function franjasDisponibles(fechaIso: string) {
  return (Object.keys(FRANJA_INFO) as FranjaHoraria[])
    .filter((valor) => franjaVigente(valor, fechaIso))
    .map((valor) => ({ valor, ...FRANJA_INFO[valor] }));
}

function proximasFechas(cantidad: number): OpcionFecha[] {
  const formato = new Intl.DateTimeFormat('es-PE', { weekday: 'short', day: 'numeric', month: 'short' });
  const hoy = new Date();
  const opciones: OpcionFecha[] = [];
  for (let i = 0; opciones.length < cantidad; i++) {
    const fecha = new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate() + i);
    const valor = fechaIsoLocal(fecha);
    if (!DIAS_ABIERTOS.includes(fecha.getDay())) continue;
    if (i === 0 && !franjasDisponibles(valor).length) continue;
    const prefijo = i === 0 ? 'Hoy · ' : i === 1 ? 'Mañana · ' : '';
    opciones.push({ valor, etiqueta: prefijo + formato.format(fecha) });
  }
  return opciones;
}
