import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { UserProfile } from '../../../core/models/auth.model';
import { AccountService } from '../../../core/services/account.service';
import { BRAND_CONFIG } from '../../../core/config/brand.config';
import { AuthService } from '../../../core/services/auth.service';
import { UiIcon } from '../../../shared/components/ui-icon/ui-icon';
import { DatosPersonales } from '../components/datos-personales';
import { SeguridadCuenta } from '../components/seguridad-cuenta';

@Component({
  selector: 'app-mi-cuenta-page',
  imports: [RouterLink, UiIcon, DatosPersonales, SeguridadCuenta],
  template: `
    <div class="account-page">
      <header class="account-hero">
        <div class="hero-copy">
          <span class="hero-kicker">Tu perfil</span>
          <h1>Mi cuenta</h1>
        </div>

        @if (profile(); as current) {
          <div class="hero-highlights" aria-label="Resumen de tu cuenta">
            @if (esPersonal()) {
              <div class="highlight-card">
                <div class="highlight-icon"><app-ui-icon name="user" [size]="20" /></div>
                <div class="highlight-info">
                  <span class="highlight-label">Tu rol</span>
                  <strong>{{ rolLegible() }}</strong>
                  <span>{{ esAdmin() ? 'Acceso completo al panel' : 'Pedidos e inventario' }}</span>
                </div>
              </div>
              <div class="highlight-card">
                <div class="highlight-icon"><app-ui-icon name="phone" [size]="20" /></div>
                <div class="highlight-info">
                  <span class="highlight-label">Teléfono</span>
                  <strong>{{ current.telefono || 'Sin teléfono' }}</strong>
                  <span>Para coordinar con la tienda</span>
                </div>
              </div>
              <a class="highlight-card highlight-accent" routerLink="/admin">
                <div class="highlight-icon"><app-ui-icon name="grid" [size]="20" /></div>
                <div class="highlight-info">
                  <span class="highlight-label">Tu trabajo</span>
                  <strong>Ir al panel</strong>
                  <span>{{ esAdmin() ? 'Resumen del negocio' : 'Tablero del taller' }}</span>
                </div>
              </a>
            } @else {
              <div class="highlight-card">
                <div class="highlight-icon"><app-ui-icon name="store" [size]="20" /></div>
                <div class="highlight-info">
                  <span class="highlight-label">Recojo en tienda</span>
                  <strong>{{ tienda.nombre }}</strong>
                  <span>{{ tienda.direccion }}</span>
                </div>
              </div>
              <div class="highlight-card">
                <div class="highlight-icon"><app-ui-icon name="phone" [size]="20" /></div>
                <div class="highlight-info">
                  <span class="highlight-label">Teléfono para avisos</span>
                  <strong>{{ current.telefono || 'Agrega tu teléfono' }}</strong>
                  <span>Te avisamos cuando tu pedido esté listo</span>
                </div>
              </div>
              <div class="highlight-card highlight-accent">
                <div class="highlight-icon"><app-ui-icon name="cash" [size]="20" /></div>
                <div class="highlight-info">
                  <span class="highlight-label">Forma de pago</span>
                  <strong>Yape o Plin</strong>
                  <span>Tienes {{ horasParaPagar }} horas para pagar cada pedido</span>
                </div>
              </div>
            }
          </div>
        }
      </header>

      @if (loadError()) {
        <div class="state-card state-error" role="alert">
          <p>{{ loadError() }}</p>
          <button type="button" class="retry-button" (click)="load()">Reintentar</button>
        </div>
      } @else {
        @if (profile(); as current) {
          <div class="account-layout">
            <aside class="account-sidebar">
              <div class="identity">
                <span class="avatar" aria-hidden="true">{{ initials() }}</span>
                <div class="identity-text">
                  <span class="role-badge">{{ rolLegible() }}</span>
                  <strong>{{ fullName() }}</strong>
                  <span class="email-text">{{ current.email }}</span>
                </div>
              </div>

              <div class="sidebar-divider"></div>

              <nav aria-label="Secciones de mi cuenta">
                <a
                  routerLink="/mi-cuenta"
                  fragment="datos"
                  [class.active]="section() === 'datos'"
                  [attr.aria-current]="section() === 'datos' ? 'true' : null"
                >
                  <app-ui-icon name="user" [size]="18" />
                  <span>Mis datos</span>
                </a>
                <a
                  routerLink="/mi-cuenta"
                  fragment="seguridad"
                  [class.active]="section() === 'seguridad'"
                  [attr.aria-current]="section() === 'seguridad' ? 'true' : null"
                >
                  <app-ui-icon name="lock" [size]="18" />
                  <span>Seguridad</span>
                </a>

                <div class="sidebar-divider"></div>

                @if (esPersonal()) {
                  <a routerLink="/admin" class="nav-highlight">
                    <app-ui-icon name="grid" [size]="18" />
                    <span>Ir al panel</span>
                  </a>
                } @else {
                  <a routerLink="/mi-panel">
                    <app-ui-icon name="grid" [size]="18" />
                    <span>Mi panel</span>
                  </a>
                  <a routerLink="/mis-pedidos" class="nav-highlight">
                    <app-ui-icon name="box" [size]="18" />
                    <span>Mis pedidos</span>
                    <span class="nav-pill">Historial</span>
                  </a>
                  <a routerLink="/mis-fechas">
                    <app-ui-icon name="calendar" [size]="18" />
                    <span>Mis fechas</span>
                  </a>
                  <a routerLink="/favoritos">
                    <app-ui-icon name="heart" [size]="18" />
                    <span>Favoritos</span>
                  </a>
                }

                <div class="sidebar-divider"></div>

                <button type="button" class="nav-logout" (click)="auth.logout()">
                  <app-ui-icon name="logout" [size]="18" />
                  <span>Cerrar sesión</span>
                </button>
              </nav>
            </aside>

            <div class="account-main">
              @if (section() === 'datos') {
                <section class="account-card fs-enter">
                  <app-datos-personales id="datos" [profile]="current" (profileChange)="profile.set($event)" />
                </section>
              } @else {
                <section class="account-card fs-enter">
                  <app-seguridad-cuenta id="seguridad" [profile]="current" (emailChange)="onEmailChange($event)" />
                </section>
              }
            </div>
          </div>
        } @else {
          <div class="state-card" role="status">
            <span class="spinner" aria-hidden="true"></span>
            <span>Cargando tus datos personales…</span>
          </div>
        }
      }
    </div>
  `,
  styleUrl: './mi-cuenta.page.scss',
})
export class MiCuentaPage implements OnInit {
  private readonly account = inject(AccountService);
  private readonly route = inject(ActivatedRoute);
  protected readonly auth = inject(AuthService);

  protected readonly profile = signal<UserProfile | null>(null);
  protected readonly loadError = signal<string | null>(null);
  protected readonly tienda = BRAND_CONFIG.store;
  protected readonly horasParaPagar = BRAND_CONFIG.pagos.minutosParaPagar / 60;
  protected readonly esPersonal = computed(() => this.auth.hasRole('ADMINISTRADOR', 'OPERARIO'));
  protected readonly esAdmin = computed(() => this.auth.hasRole('ADMINISTRADOR'));
  protected readonly rolLegible = computed(() =>
    this.esAdmin() ? 'Administrador' : this.esPersonal() ? 'Operario' : 'Cliente',
  );

  private readonly fragment = toSignal(this.route.fragment, { initialValue: null });
  protected readonly section = computed(() =>
    this.fragment() === 'seguridad' ? 'seguridad' : 'datos',
  );

  protected readonly fullName = computed(() => {
    const current = this.profile();
    return current ? [current.nombre, current.apellidos].filter(Boolean).join(' ') : '';
  });

  protected readonly initials = computed(() => {
    const current = this.profile();
    if (!current) {
      return '';
    }
    const first = current.nombre?.trim().charAt(0) ?? '';
    const last =
      current.apellidos?.trim().charAt(0) ??
      current.nombre?.trim().split(/\s+/)[1]?.charAt(0) ??
      '';
    return (first + last).toUpperCase();
  });

  ngOnInit(): void {
    this.load();
  }

  protected load(): void {
    this.loadError.set(null);
    this.account.getProfile().subscribe({
      next: (profile) => this.profile.set(profile),
      error: (error: unknown) => this.loadError.set(this.auth.toAuthError(error).message),
    });
  }

  protected onEmailChange(email: string): void {
    this.profile.update((current) => (current ? { ...current, email } : current));
  }
}
