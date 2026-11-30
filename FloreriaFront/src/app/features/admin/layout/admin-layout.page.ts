import { Component, computed, DestroyRef, effect, inject, OnInit, signal } from '@angular/core';
import { NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { filter } from 'rxjs';
import { BRAND_CONFIG } from '../../../core/config/brand.config';
import { AuthService } from '../../../core/services/auth.service';
import { NotificationBell } from '../../../layout/components/notification-bell/notification-bell';
import { IconName, UiIcon } from '../../../shared/components/ui-icon/ui-icon';
import { estadoTienda } from '../../../shared/utils/tienda';
import { DashboardService } from '../services/dashboard.service';

interface ItemMenu {
  ruta: string;
  etiqueta: string;
  icono: IconName;
  contador?: () => number;
  tono?: 'warning' | 'danger';
}

interface GrupoMenu {
  titulo: string;
  items: ItemMenu[];
}

const FECHA = new Intl.DateTimeFormat('es-PE', { weekday: 'long', day: 'numeric', month: 'long' });
const HORA = new Intl.DateTimeFormat('es-PE', { hour: '2-digit', minute: '2-digit' });

@Component({
  selector: 'app-admin-layout-page',
  imports: [RouterLink, RouterLinkActive, RouterOutlet, NotificationBell, UiIcon],
  template: `
    <div class="shell">
      <aside id="menu-panel" class="sidebar" [class.is-open]="menuAbierto()" aria-label="Navegación del panel" (keydown.escape)="menuAbierto.set(false)">
        <button type="button" class="sidebar__close" (click)="menuAbierto.set(false)" aria-label="Cerrar menú">
          <app-ui-icon name="x" [size]="20" />
        </button>
        <a class="sidebar__brand" routerLink="/admin">
          <span class="sidebar__logo" aria-hidden="true"><app-ui-icon name="flower" [size]="20" /></span>
          <span>
            <strong>FloriaSmart</strong>
            <small>{{ esAdmin() ? 'Administración' : 'Taller y mostrador' }}</small>
          </span>
        </a>

        <nav class="sidebar__nav">
          @for (grupo of grupos(); track grupo.titulo) {
            <p class="sidebar__group">{{ grupo.titulo }}</p>
            @for (item of grupo.items; track item.ruta) {
              <a
                class="sidebar__item"
                [routerLink]="item.ruta"
                routerLinkActive="is-active"
                [routerLinkActiveOptions]="{ exact: item.ruta === '/admin' }"
              >
                <app-ui-icon [name]="item.icono" [size]="18" />
                <span>{{ item.etiqueta }}</span>
                @if (item.contador && item.contador() > 0) {
                  <span class="sidebar__count" [class]="'sidebar__count sidebar__count--' + item.tono">{{ item.contador() }}</span>
                }
              </a>
            }
          }
        </nav>

        <div class="sidebar__shift">
          <span class="sidebar__shift-status" [class.is-cerrada]="!estado().abierta">{{ estado().abierta ? 'Tienda abierta' : 'Tienda cerrada' }}</span>
          <strong>{{ horas }}</strong>
          <small>{{ tienda.nombre }}</small>
        </div>

        <div class="sidebar__foot">
          <a class="sidebar__item sidebar__item--muted" routerLink="/">
            <app-ui-icon name="store" [size]="18" /><span>Ver la tienda</span>
          </a>
          <button type="button" class="sidebar__item sidebar__item--muted" (click)="auth.logout()">
            <app-ui-icon name="logout" [size]="18" /><span>Cerrar sesión</span>
          </button>
        </div>
      </aside>

      @if (menuAbierto()) {
        <div class="backdrop" (click)="menuAbierto.set(false)" aria-hidden="true"></div>
      }
      <div class="workspace">
        <header class="topbar">
          <button type="button" class="topbar__menu" (click)="menuAbierto.set(true)" aria-label="Abrir menú" [attr.aria-expanded]="menuAbierto()" aria-controls="menu-panel">
            <app-ui-icon name="menu" [size]="22" />
          </button>
          <div class="reloj">
            <time class="reloj__hora" [attr.datetime]="ahora().toISOString()">{{ hora() }}</time>
            <span class="reloj__fecha">{{ fecha() }}</span>
          </div>
          <div class="topbar__actions">
            <app-notification-bell class="topbar__bell" />
            <div class="topbar__profile">
              <span class="topbar__avatar" aria-hidden="true">{{ iniciales() }}</span>
              <span class="topbar__who">
                <strong>{{ nombre() }}</strong>
                <small>{{ rol() }}</small>
              </span>
            </div>
          </div>
        </header>

        <main class="page">
          <router-outlet />
        </main>
      </div>
    </div>
  `,
  styleUrl: './admin-layout.page.scss',
})
export class AdminLayoutPage implements OnInit {
  protected readonly auth = inject(AuthService);
  private readonly dashboard = inject(DashboardService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly tienda = BRAND_CONFIG.store;
  protected readonly horas = BRAND_CONFIG.store.horario.split('·').pop()?.trim().replace(' a ', ' — ') ?? '';
  protected readonly ahora = signal(new Date());
  protected readonly menuAbierto = signal(false);
  private readonly router = inject(Router);
  private readonly pagosPorValidar = signal(0);
  private readonly alertasStock = signal(0);

  protected readonly esAdmin = computed(() => this.auth.user()?.role === 'ADMINISTRADOR');
  protected readonly rol = computed(() => (this.esAdmin() ? 'Administrador' : 'Operario'));
  protected readonly nombre = computed(() => this.auth.user()?.name ?? '');
  protected readonly iniciales = computed(() =>
    this.nombre()
      .split(' ')
      .filter(Boolean)
      .slice(0, 2)
      .map((p) => p[0].toLocaleUpperCase())
      .join(''),
  );
  protected readonly hora = computed(() => HORA.format(this.ahora()));
  protected readonly fecha = computed(() => FECHA.format(this.ahora()));
  protected readonly estado = computed(() => estadoTienda(BRAND_CONFIG.store, this.ahora()));

  protected readonly grupos = computed<GrupoMenu[]>(() => {
    const operacion: GrupoMenu = {
      titulo: 'Operación',
      items: [
        { ruta: '/admin', etiqueta: 'Resumen', icono: 'grid' },
        { ruta: '/admin/pedidos', etiqueta: 'Pedidos', icono: 'clipboard', contador: this.pagosPorValidar, tono: 'warning' },
        { ruta: '/admin/inventario', etiqueta: 'Inventario', icono: 'package', contador: this.alertasStock, tono: 'danger' },
        { ruta: '/admin/cotizaciones', etiqueta: 'Cotizaciones', icono: 'chat' },
      ],
    };
    const tienda: GrupoMenu = {
      titulo: 'Tienda',
      items: [
        { ruta: '/admin/banners', etiqueta: 'Banners de portada', icono: 'image' },
        ...(this.esAdmin() ? [{ ruta: '/admin/campanas', etiqueta: 'Campañas', icono: 'megaphone' as const }] : []),
      ],
    };
    if (!this.esAdmin()) return [operacion, tienda];
    return [
      operacion,
      {
        titulo: 'Catálogo',
        items: [
          { ruta: '/admin/productos', etiqueta: 'Productos', icono: 'flower' },
          { ruta: '/admin/categorias', etiqueta: 'Categorías y packs', icono: 'tag' },
          { ruta: '/admin/colores-ocasiones', etiqueta: 'Colores y ocasiones', icono: 'sparkle' },
          { ruta: '/admin/festividades', etiqueta: 'Calendario', icono: 'calendar' },
        ],
      },
      tienda,
      { titulo: 'Administración', items: [{ ruta: '/admin/usuarios', etiqueta: 'Usuarios y roles', icono: 'users' }] },
    ];
  });

  constructor() {
    effect(() => {
      document.body.style.overflow = this.menuAbierto() ? 'hidden' : '';
    });
  }

  ngOnInit(): void {
    const navegacion = this.router.events
      .pipe(filter((e) => e instanceof NavigationEnd))
      .subscribe(() => this.menuAbierto.set(false));
    this.cargarContadores();
    const reloj = setInterval(() => this.ahora.set(new Date()), 30_000);
    const contadores = setInterval(() => this.cargarContadores(), 60_000);
    this.destroyRef.onDestroy(() => {
      navegacion.unsubscribe();
      document.body.style.overflow = '';
      clearInterval(reloj);
      clearInterval(contadores);
    });
  }

  private cargarContadores(): void {
    this.dashboard.operativo().subscribe({
      next: (op) => {
        this.pagosPorValidar.set(op.pagosPorValidar);
        this.alertasStock.set(op.stock.stockBajo + op.stock.agotados);
      },
      error: () => undefined,
    });
  }
}
