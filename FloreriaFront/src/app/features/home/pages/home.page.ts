import { Component, computed, DestroyRef, ElementRef, inject, OnInit, signal, viewChild } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { Router, RouterLink } from '@angular/router';
import { catchError, of } from 'rxjs';
import { BannerService } from '../../../core/services/banner.service';
import { CatalogService } from '../../catalogo/services/catalog.service';
import { CatalogOccasion, Product } from '../../../shared/models/product.model';
import { Reveal } from '../../../shared/directives/reveal';
import { CampaignPanel } from '../components/campaign-panel/campaign-panel';
import { ProductCard } from '../../../shared/components/product-card/product-card';
import { SectionHeading } from '../../../shared/components/section-heading/section-heading';
import { UiButton } from '../../../shared/components/ui-button/ui-button';

const INTERVALO_CARRUSEL_MS = 9000;
const PASO_CARRUSEL_MS = 250;

@Component({
  selector: 'app-home-page',
  imports: [CampaignPanel, ProductCard, Reveal, RouterLink, SectionHeading, UiButton],
  template: `
    <div class="hero-wrapper page-width">
      <button
        type="button"
        class="carousel-arrow carousel-arrow--prev"
        (click)="prevSlide()"
        aria-label="Anterior"
      >
        <svg
          width="18"
          height="18"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
          stroke-linecap="round"
          stroke-linejoin="round"
        >
          <path d="m15 18-6-6 6-6" />
        </svg>
      </button>

      <section
        class="hero"
        aria-roledescription="carrusel"
        aria-labelledby="hero-title"
        (mouseenter)="pausado.set(true)"
        (mouseleave)="pausado.set(false)"
        (focusin)="pausado.set(true)"
        (focusout)="pausado.set(false)"
      >
        <div class="hero-copy" [attr.aria-hidden]="currentSlide() !== 0">
          <span class="eyebrow-pill">Especial de Aniversario</span>
          <h1 id="hero-title">Flores que cuentan <em>tu historia</em></h1>
          <p>
            Elige de nuestro catálogo o cuéntale a nuestro asistente qué necesitas y recibe tu
            cotización al instante.
          </p>
          <div class="hero-actions">
            <app-ui-button routerLink="/catalogo">Ver catálogo</app-ui-button>
            <app-ui-button variant="outline" routerLink="/" fragment="cotizador">
              Cotiza tu arreglo
            </app-ui-button>
          </div>
        </div>

        <div class="hero-art-wrap" aria-hidden="true">
          <div class="hero-art">
            <span class="hero-flower">✿</span>
          </div>
          <span class="delivery-note">Entrega hoy</span>
          <span class="occasion-note">
            <strong>Tu aniversario es en 7 días</strong>
            <small>Mira arreglos para esa fecha</small>
          </span>
        </div>

        @for (banner of banners(); track banner.id; let i = $index) {
          <a
            class="hero-banner-full"
            [class.is-active]="currentSlide() === i + 1"
            [href]="banner.enlace || '/catalogo'"
            [attr.tabindex]="currentSlide() === i + 1 ? 0 : -1"
            [attr.aria-hidden]="currentSlide() !== i + 1"
            (click)="abrirBanner($event, banner.enlace)"
          >
            <img [src]="banner.imagenUrl" [alt]="banner.titulo" class="hero-banner-img" [attr.loading]="i === 0 ? 'eager' : 'lazy'" />
            @if (banner.mostrarTexto !== false) {
              <span class="hero-banner-caption">
                <strong>{{ banner.titulo }}</strong>
                @if (banner.subtitulo) {
                  <small>{{ banner.subtitulo }}</small>
                }
              </span>
            }
          </a>
        }

        @if (totalSlides() > 1) {
          <div class="carousel-dots" [class.carousel-dots--sobre-foto]="currentSlide() !== 0" [style.--duracion-slide]="intervalo + 'ms'">
            @for (item of slidesIndices(); track item) {
              <button
                type="button"
                class="dot"
                [class.active]="currentSlide() === item"
                [class.dot--pausado]="pausado()"
                (click)="irA(item)"
                [attr.aria-label]="'Ir a diapositiva ' + (item + 1)"
                [attr.aria-current]="currentSlide() === item"
              ></button>
            }
          </div>
        }
      </section>

      <button
        type="button"
        class="carousel-arrow carousel-arrow--next"
        (click)="nextSlide()"
        aria-label="Siguiente"
      >
        <svg
          width="18"
          height="18"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
          stroke-linecap="round"
          stroke-linejoin="round"
        >
          <path d="m9 18 6-6-6-6" />
        </svg>
      </button>
    </div>

    <section class="benefits page-width" aria-label="Beneficios" appReveal>
      <article class="benefit">
        <span class="benefit-icon" aria-hidden="true">↗</span>
        <span><strong>Entrega el mismo día</strong><small>En Ica y alrededores</small></span>
      </article>
      <article class="benefit">
        <span class="benefit-icon" aria-hidden="true">▦</span>
        <span><strong>Pedidos programados</strong><small>Elige fecha y hora</small></span>
      </article>
      <article class="benefit">
        <span class="benefit-icon" aria-hidden="true">✿</span>
        <span><strong>Flores frescas</strong><small>Duran de 5 a 10 días</small></span>
      </article>
      <article class="benefit" id="cotizador">
        <span class="benefit-icon" aria-hidden="true">♡</span>
        <span><strong>Asistente de cotización</strong><small>Arma tu arreglo ideal</small></span>
      </article>
    </section>

    @if (ocasiones().length) {
      <section class="occasions-section page-width" aria-labelledby="occasions-title" appReveal>
        <app-section-heading
          headingId="occasions-title"
          eyebrow="Pequeños grandes momentos"
          title="Un detalle para cada momento"
          subtitle="Encuentra flores para celebrar cada historia."
        />

        <div class="occasion-marquee">
          <div class="occasion-track" [style.animation-duration.s]="ocasionesCinta().length * 3.2">
            @for (occasion of ocasionesCinta(); track $index) {
              <a
                class="occasion-card"
                routerLink="/catalogo"
                [queryParams]="{ ocasion: occasion.nombre }"
                [attr.tabindex]="$index < ocasionesCinta().length / 2 ? 0 : -1"
                [attr.aria-hidden]="$index >= ocasionesCinta().length / 2"
              >
                <div class="occasion-photo-ring">
                  <img [src]="occasion.imagenUrl" [alt]="occasion.nombre" class="occasion-photo" loading="lazy" />
                </div>
                <strong>{{ occasion.nombre }}</strong>
                @if (occasion.detalle) {
                  <small>{{ occasion.detalle }}</small>
                }
              </a>
            }
          </div>
        </div>
      </section>
    }

    <section class="products-section new-products page-width" aria-labelledby="new-products-title" appReveal>
      <app-section-heading
        headingId="new-products-title"
        eyebrow="Para regalar"
        title="Novedades"
        subtitle="Packs de flores preparados para regalar."
      />

      @if (newProducts().length === 0) {
        <p class="catalog-state">Pronto encontrarás aquí nuestros packs de novedad.</p>
      } @else {
        <div class="new-carousel-wrapper">
          @if (newProducts().length > 4) {
            <button
              type="button"
              class="carousel-arrow carousel-arrow--prev"
              (click)="scrollNewProducts(-1)"
              aria-label="Ver novedades anteriores"
            >
              <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="2"
                stroke-linecap="round"
                stroke-linejoin="round"
              >
                <path d="m15 18-6-6 6-6" />
              </svg>
            </button>
          }

          <div class="new-carousel-track" #newTrack>
            @for (product of newProducts(); track product.id) {
              <div class="new-carousel-item">
                <app-product-card [product]="product" (add)="addToCart($event)" />
              </div>
            }
          </div>

          @if (newProducts().length > 4) {
            <button
              type="button"
              class="carousel-arrow carousel-arrow--next"
              (click)="scrollNewProducts(1)"
              aria-label="Ver más novedades"
            >
              <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="2"
                stroke-linecap="round"
                stroke-linejoin="round"
              >
                <path d="m9 18 6-6-6-6" />
              </svg>
            </button>
          }
        </div>
      }
    </section>

    <div appReveal><app-campaign-panel /></div>

    <section class="products-section page-width" aria-labelledby="products-title" appReveal>
      <app-section-heading
        headingId="products-title"
        eyebrow="Hechos con cariño"
        title="Productos destacados"
        subtitle="Arreglos frescos para regalar o alegrar tu espacio."
      />

      @if (isLoading()) {
        <p class="catalog-state" role="status">Cargando productos...</p>
      } @else if (loadError()) {
        <div class="catalog-state catalog-state--error" role="alert">
          <p>{{ loadError() }}</p>
          <app-ui-button variant="outline" (click)="loadCatalog()">Volver a intentar</app-ui-button>
        </div>
      } @else if (featuredProducts().length === 0) {
        <p class="catalog-state">Pronto encontrarás aquí los arreglos destacados.</p>
      } @else {
        <div class="product-grid">
          @for (product of featuredProducts(); track product.id) {
            <app-product-card [product]="product" (add)="addToCart($event)" />
          }
        </div>
      }

      <p class="cart-message" aria-live="polite">{{ cartMessage() }}</p>
    </section>
  `,
  styleUrl: './home.page.scss',
})
export class HomePage implements OnInit {
  private readonly catalogService = inject(CatalogService);
  private readonly bannerService = inject(BannerService);
  private readonly newTrack = viewChild<ElementRef<HTMLElement>>('newTrack');

  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly currentSlide = signal(0);
  protected readonly pausado = signal(false);
  protected readonly intervalo = INTERVALO_CARRUSEL_MS;
  protected readonly banners = this.bannerService.bannersActivos;
  protected readonly totalSlides = computed(() => this.banners().length + 1);
  protected readonly slidesIndices = computed(() => Array.from({ length: this.totalSlides() }, (_, i) => i));
  private transcurrido = 0;

  protected readonly isLoading = signal(true);
  protected readonly loadError = signal('');
  protected readonly products = signal<Product[]>([]);
  protected readonly cartMessage = signal('');

  // Solo packs, del más reciente al más antiguo
  protected readonly newProducts = computed(() =>
    this.products().filter((product) => product.kind === 'pack'),
  );

  // Si nadie marcó destacados, se muestran productos sueltos
  protected readonly featuredProducts = computed(() => {
    const destacados = this.products().filter((product) => product.destacado);
    if (destacados.length > 0) {
      return destacados.slice(0, 4);
    }
    return this.products()
      .filter((product) => product.kind === 'product')
      .slice(0, 4);
  });

  private readonly todasLasOcasiones = toSignal(
    this.catalogService.getOccasions().pipe(catchError(() => of<CatalogOccasion[]>([]))),
    { initialValue: [] },
  );
  protected readonly ocasiones = computed(() => this.todasLasOcasiones().filter((o) => !!o.imagenUrl));
  protected readonly ocasionesCinta = computed(() => {
    const base = this.ocasiones();
    if (!base.length) return [];
    const mitad = Array.from({ length: Math.ceil(8 / base.length) }, () => base).flat();
    return [...mitad, ...mitad];
  });

  ngOnInit(): void {
    this.bannerService.cargarBannersActivos();
    this.loadCatalog();
    this.iniciarAutoplay();
  }

  protected nextSlide(): void {
    this.irA((this.currentSlide() + 1) % this.totalSlides());
  }

  protected prevSlide(): void {
    this.irA((this.currentSlide() - 1 + this.totalSlides()) % this.totalSlides());
  }

  protected irA(indice: number): void {
    this.currentSlide.set(indice);
    this.transcurrido = 0;
  }

  protected abrirBanner(evento: MouseEvent, enlace?: string | null): void {
    const destino = enlace || '/catalogo';
    if (!destino.startsWith('/') || evento.ctrlKey || evento.metaKey || evento.shiftKey) return;
    evento.preventDefault();
    this.router.navigateByUrl(destino);
  }

  private iniciarAutoplay(): void {
    if (typeof window === 'undefined' || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    const temporizador = window.setInterval(() => {
      if (this.pausado() || document.hidden || this.totalSlides() < 2) return;
      this.transcurrido += PASO_CARRUSEL_MS;
      if (this.transcurrido >= INTERVALO_CARRUSEL_MS) this.nextSlide();
    }, PASO_CARRUSEL_MS);
    this.destroyRef.onDestroy(() => window.clearInterval(temporizador));
  }

  protected scrollNewProducts(direction: 1 | -1): void {
    const track = this.newTrack()?.nativeElement;
    if (!track) return;
    const step = track.clientWidth * 0.78;
    track.scrollBy({ left: direction * step, behavior: 'smooth' });
  }

  protected loadCatalog(): void {
    this.isLoading.set(true);
    this.loadError.set('');

    this.catalogService.getCatalog().subscribe({
      next: (catalog) => {
        this.products.set(catalog.products);
        this.isLoading.set(false);
      },
      error: () => {
        this.loadError.set(
          'No se pudieron cargar los productos. Verifica la conexión con el catálogo.',
        );
        this.isLoading.set(false);
      },
    });
  }

  protected addToCart(product: Product): void {
    this.cartMessage.set(
      product.available
        ? `${product.name} se añadió al carrito.`
        : `${product.name} no está disponible.`,
    );
  }
}
