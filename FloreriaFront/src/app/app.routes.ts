import { Routes } from '@angular/router';
import { authGuard, guestGuard, roleGuard } from './core/guards/auth.guards';

const detalleProducto = () =>
  import('./features/catalogo/pages/detalle-producto.page').then((m) => m.DetalleProductoPage);

export const routes: Routes = [
  {
    path: '',
    title: 'Inicio | FloriaSmart',
    loadComponent: () => import('./features/home/pages/home.page').then((m) => m.HomePage),
  },
  {
    path: 'catalogo',
    title: 'Catálogo | FloriaSmart',
    loadComponent: () => import('./features/catalogo/pages/catalogo.page').then((m) => m.CatalogoPage),
  },
  { path: 'catalogo/:id', title: 'Producto | FloriaSmart', loadComponent: detalleProducto },
  { path: 'productos/:id', redirectTo: 'catalogo/:id' },
  { path: 'packs/:id', redirectTo: 'catalogo/:id' },
  {
    path: 'nosotros',
    title: 'Nosotros | FloriaSmart',
    loadComponent: () => import('./features/nosotros/pages/nosotros.page').then((m) => m.NosotrosPage),
  },
  {
    path: 'galeria',
    title: 'Galería | FloriaSmart',
    loadComponent: () => import('./features/galeria/pages/galeria.page').then((m) => m.GaleriaPage),
  },
  {
    path: 'ingresar',
    title: 'Iniciar sesión | FloriaSmart',
    canActivate: [guestGuard],
    loadComponent: () => import('./features/auth/pages/login.page').then((m) => m.LoginPage),
  },
  {
    path: 'registro',
    title: 'Crear cuenta | FloriaSmart',
    canActivate: [guestGuard],
    loadComponent: () => import('./features/auth/pages/registro.page').then((m) => m.RegistroPage),
  },
  {
    path: 'recuperar-contrasena',
    title: 'Recuperar contraseña | FloriaSmart',
    canActivate: [guestGuard],
    loadComponent: () => import('./features/auth/pages/recuperar.page').then((m) => m.RecuperarPage),
  },
  {
    path: 'mi-panel',
    title: 'Mi panel | FloriaSmart',
    canActivate: [roleGuard('CLIENTE')],
    loadComponent: () => import('./features/perfil/pages/mi-panel.page').then((m) => m.MiPanelPage),
  },
  {
    path: 'mi-cuenta',
    title: 'Mi cuenta | FloriaSmart',
    canActivate: [authGuard],
    loadComponent: () => import('./features/perfil/pages/mi-cuenta.page').then((m) => m.MiCuentaPage),
  },
  {
    path: 'mis-fechas',
    title: 'Mis fechas | FloriaSmart',
    loadComponent: () => import('./features/mis-fechas/pages/mis-fechas.page').then((m) => m.MisFechasPage),
  },
  {
    path: 'favoritos',
    title: 'Mis favoritos | FloriaSmart',
    loadComponent: () => import('./features/favoritos/pages/favoritos.page').then((m) => m.FavoritosPage),
  },
  {
    path: 'carrito',
    title: 'Carrito | FloriaSmart',
    loadComponent: () => import('./features/carrito/pages/carrito.page').then((m) => m.CarritoPage),
  },
  {
    path: 'mis-pedidos',
    title: 'Mis pedidos | FloriaSmart',
    canActivate: [authGuard],
    loadComponent: () => import('./features/pedidos/pages/mis-pedidos.page').then((m) => m.MisPedidosPage),
  },
  {
    path: 'mis-pedidos/:id',
    title: 'Pedido | FloriaSmart',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/pedidos/pages/pedido-detalle.page').then((m) => m.PedidoDetallePage),
  },
  {
    path: 'admin',
    title: 'Panel | FloriaSmart',
    canActivate: [roleGuard('ADMINISTRADOR', 'OPERARIO')],
    loadComponent: () => import('./features/admin/layout/admin-layout.page').then((m) => m.AdminLayoutPage),
    children: [
      {
        path: '',
        pathMatch: 'full',
        title: 'Resumen | Panel',
        loadComponent: () =>
          import('./features/admin/pages/admin-dashboard.page').then((m) => m.AdminDashboardPage),
      },
      {
        path: 'pedidos',
        title: 'Pedidos | Panel',
        loadComponent: () => import('./features/admin/pages/admin-orders.page').then((m) => m.AdminOrdersPage),
      },
      {
        path: 'inventario',
        title: 'Inventario | Panel',
        loadComponent: () =>
          import('./features/admin/pages/admin-inventario.page').then((m) => m.AdminInventarioPage),
      },
      {
        path: 'productos',
        title: 'Productos | Panel',
        canActivate: [roleGuard('ADMINISTRADOR')],
        loadComponent: () =>
          import('./features/admin/pages/admin-products.page').then((m) => m.AdminProductsPage),
      },
      {
        path: 'categorias',
        title: 'Categorías | Panel',
        canActivate: [roleGuard('ADMINISTRADOR')],
        loadComponent: () =>
          import('./features/admin/pages/admin-categories.page').then((m) => m.AdminCategoriesPage),
      },
      {
        path: 'colores-ocasiones',
        title: 'Colores y ocasiones | Panel',
        canActivate: [roleGuard('ADMINISTRADOR')],
        loadComponent: () =>
          import('./features/admin/pages/admin-atributos.page').then((m) => m.AdminAtributosPage),
      },
      {
        path: 'festividades',
        title: 'Calendario | Panel',
        canActivate: [roleGuard('ADMINISTRADOR')],
        loadComponent: () =>
          import('./features/admin/pages/admin-festividades.page').then((m) => m.AdminFestividadesPage),
      },
      {
        path: 'cotizaciones',
        title: 'Cotizaciones | Panel',
        loadComponent: () =>
          import('./features/admin/pages/admin-cotizaciones.page').then((m) => m.AdminCotizacionesPage),
      },
      {
        path: 'banners',
        title: 'Banners | Panel',
        loadComponent: () => import('./features/admin/pages/admin-banners.page').then((m) => m.AdminBannersPage),
      },
      {
        path: 'campanas',
        title: 'Campañas | Panel',
        canActivate: [roleGuard('ADMINISTRADOR')],
        loadComponent: () =>
          import('./features/admin/pages/admin-campanas.page').then((m) => m.AdminCampanasPage),
      },
      {
        path: 'usuarios',
        title: 'Usuarios | Panel',
        canActivate: [roleGuard('ADMINISTRADOR')],
        loadComponent: () => import('./features/admin/pages/admin-users.page').then((m) => m.AdminUsersPage),
      },
    ],
  },
  { path: '**', redirectTo: '' },
];
