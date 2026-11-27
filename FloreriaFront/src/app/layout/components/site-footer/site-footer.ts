import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-site-footer',
  imports: [RouterLink],
  template: `
    <footer class="footer" id="nosotros">
      <div class="footer-inner">
        <section class="footer-brand">
          <a routerLink="/" class="brand">FloriaSmart</a>
          <p>Flores frescas, cotizaciones a tu medida y recordatorios de tus fechas especiales.</p>
        </section>
        <nav class="footer-links" aria-label="Tienda">
          <h2>Tienda</h2>
          <a routerLink="/catalogo">Catálogo</a>
          <a routerLink="/mis-fechas">Mis fechas</a>
          <a routerLink="/favoritos">Mis favoritos</a>
        </nav>
        <nav class="footer-links" aria-label="Ayuda">
          <h2>Ayuda</h2>
          <a routerLink="/nosotros">Nosotros y tienda</a>
          <a routerLink="/galeria">Galería</a>
          <a routerLink="/carrito">Carrito</a>
        </nav>
        <p class="copyright">Fotos referenciales<br />© {{ year }} FloriaSmart</p>
      </div>
    </footer>
  `,
  styleUrl: './site-footer.scss',
})
export class SiteFooter {
  protected readonly year = new Date().getFullYear();
}
