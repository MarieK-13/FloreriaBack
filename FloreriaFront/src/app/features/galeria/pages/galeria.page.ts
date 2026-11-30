import { Component, computed, DestroyRef, ElementRef, HostListener, inject, signal, ViewChild } from '@angular/core';
import { Reveal } from '../../../shared/directives/reveal';
import { RouterLink } from '@angular/router';
import { SectionHeading } from '../../../shared/components/section-heading/section-heading';
import { UiButton } from '../../../shared/components/ui-button/ui-button';

interface InstaPost {
  id: number;
  purpose: string;
  title: string;
  caption: string;
  hashtags: string[];
  likes: number;
  liked?: boolean;
  burst?: number;
  imageUrl: string;
  location: string;
}

interface DayMoment {
  id: number;
  title: string;
  subtitle: string;
  imageUrl: string;
}

@Component({
  selector: 'app-galeria-page',
  imports: [Reveal, RouterLink, SectionHeading, UiButton],
  template: `
    <div class="gallery-page gallery-bounds">
      <section class="gallery-hero" aria-labelledby="gallery-title">
        <div class="hero-copy fs-stagger">
          <span class="eyebrow-pill">✿ Diario botánico · Ica</span>
          <h1 id="gallery-title">Historias contadas en <em>pétalos</em></h1>
          <p>
            Explora nuestras entregas reales, el ambiente de nuestro taller y los pequeños
            detalles hechos a mano que acompañan cada ramo.
          </p>
          <div class="hero-actions">
            <app-ui-button routerLink="/catalogo">Ver arreglos disponibles</app-ui-button>
          </div>
        </div>

        <div class="hero-collage" aria-hidden="true">
          <div class="collage-main">
            <img
              src="https://lasdonas.pe/cdn/shop/files/download_97577d8e-ced1-4c9f-bc8d-a25e44f228d8.webp?v=1790619763&width=720"
              alt=""
            />
          </div>
          <div class="collage-secondary">
            <img
              src="https://lasdonas.pe/cdn/shop/files/download_f0820ea7-61b2-43e5-811b-b1f9e4c232f8.webp?v=1790619798&width=720"
              alt=""
            />
          </div>
          <span class="collage-tag">100% artesanal</span>
        </div>
      </section>

      <section class="insta-section" aria-labelledby="insta-title" appReveal>
        <div class="section-header-row">
          <div>
            <span class="eyebrow">Entregas con propósito</span>
            <h2 id="insta-title">Momentos que salieron de nuestro taller</h2>
          </div>

          <div class="carousel-controls" aria-label="Controles del carrusel">
            <button
              type="button"
              class="nav-arrow"
              aria-label="Anterior"
              (click)="scrollCarousel(-1)"
            >
              ‹
            </button>
            <button
              type="button"
              class="nav-arrow"
              aria-label="Siguiente"
              (click)="scrollCarousel(1)"
            >
              ›
            </button>
          </div>
        </div>

        <div #carouselTrack class="insta-carousel">
          @for (post of instaPosts(); track post.id; let i = $index) {
            <div class="insta-slot" [appReveal]="i * 110" revealEfecto="rebote">
            <article class="insta-card">
              <header class="insta-card__header">
                <div class="insta-avatar" aria-hidden="true">✿</div>
                <div class="insta-user">
                  <strong>floriasmart.ica</strong>
                  <span>{{ post.location }}</span>
                </div>
                <span class="purpose-chip">{{ post.purpose }}</span>
              </header>

              <div class="insta-card__photo" (dblclick)="darLike(post.id)" title="Doble clic para darle me gusta">
                <img [src]="post.imageUrl" [alt]="post.title" loading="lazy" />
                @if (post.burst) {
                  @for (b of [post.burst]; track b) {
                    <span class="like-burst" aria-hidden="true">♥</span>
                  }
                }
              </div>

              <div class="insta-card__actions">
                <div class="left-icons">
                  <button
                    type="button"
                    class="icon-btn"
                    [class.is-liked]="post.liked"
                    [class.late]="post.liked"
                    [attr.aria-label]="post.liked ? 'Quitar me gusta' : 'Dar me gusta'"
                    (click)="toggleLike(post.id)"
                  >
                    {{ post.liked ? '♥' : '♡' }}
                  </button>
                  <a
                    href="https://wa.me/51956123456?text=Hola%20FloriaSmart,%20me%20gust%C3%B3%20este%20arreglo%20de%20su%20galer%C3%ADa"
                    target="_blank"
                    rel="noopener noreferrer"
                    class="icon-btn"
                    aria-label="Consultar por WhatsApp"
                  >
                    ➤
                  </a>
                </div>
                <span class="bookmark-icon" aria-hidden="true">🔖</span>
              </div>

              <div class="insta-card__body">
                <p class="likes-count">
                  @for (n of [post.likes]; track n) {
                    <span class="likes-num">{{ n }}</span>
                  }
                  Me gusta
                </p>
                <p class="post-caption">
                  <strong>{{ post.title }}</strong> {{ post.caption }}
                </p>
                <p class="post-hashtags">
                  @for (tag of post.hashtags; track tag) {
                    <span>{{ tag }}</span>
                  }
                </p>
              </div>
            </article>
            </div>
          }
        </div>
      </section>

      <section class="day-strip-section" aria-labelledby="day-title" appReveal>
        <div class="day-strip-header">
          <div class="day-strip-title-group">
            <h2 id="day-title">Detrás de cada pétalo</h2>
            <p class="day-strip-subtitle">
              Un recorrido por nuestro taller en Ica: selección fresca, armado a mano y acabados artesanales.
            </p>
          </div>
          <p class="day-strip-follow">
            Síguenos en
            <a
              href="https://instagram.com"
              target="_blank"
              rel="noopener noreferrer"
              class="ig-handle"
            >
              &#64;floriasmart.ica
            </a>
          </p>
        </div>

        <div class="day-strip-grid">
          @for (moment of dayMoments; track moment.id; let i = $index) {
            <figure
              class="day-tile"
              [appReveal]="i * 90"
              revealEfecto="rebote"
              tabindex="0"
              role="button"
              [attr.aria-label]="'Ver foto: ' + moment.title"
              (click)="abrir(i)"
              (keydown.enter)="abrir(i)"
              (keydown.space)="$event.preventDefault(); abrir(i)"
            >
              <img [src]="moment.imageUrl" [alt]="moment.title" loading="lazy" />
              <span class="day-tile__zoom" aria-hidden="true">⤢</span>
              <figcaption class="day-tile__caption">
                <strong>{{ moment.title }}</strong>
                <span>{{ moment.subtitle }}</span>
              </figcaption>
            </figure>
          }
        </div>
      </section>

      <section class="gallery-cta" appReveal revealEfecto="rebote">
        <app-section-heading
          headingId="cta-gallery-title"
          title="¿Quieres que preparemos tu próximo detalle?"
          subtitle="Elige un diseño de nuestro catálogo o escríbenos para personalizar cada flor."
        />
        <div class="cta-actions">
          <app-ui-button routerLink="/catalogo">Explorar catálogo</app-ui-button>
          <a
            href="https://wa.me/51956123456?text=Hola%20Flowers,%20quisiera%20cotizar%20un%20arreglo%20floral"
            target="_blank"
            rel="noopener noreferrer"
            class="whatsapp-pill"
          >
            Cotiza con Flowers
          </a>
        </div>
      </section>
    </div>

    @if (fotoAbierta(); as foto) {
      <div class="lightbox" role="dialog" aria-modal="true" [attr.aria-label]="foto.title" (click)="cerrar()">
        <button type="button" class="lightbox__cerrar" aria-label="Cerrar" (click)="cerrar()">✕</button>
        <button type="button" class="lightbox__nav lightbox__nav--prev" aria-label="Foto anterior" (click)="$event.stopPropagation(); mover(-1)">‹</button>
        @for (f of [foto]; track f.id) {
          <figure class="lightbox__figura" (click)="$event.stopPropagation()">
            <img [src]="f.imageUrl.replace('w=700', 'w=1400')" [alt]="f.title" />
            <figcaption>
              <strong>{{ f.title }}</strong>
              <span>{{ f.subtitle }}</span>
              <small>{{ (indiceAbierto() ?? 0) + 1 }} / {{ dayMoments.length }}</small>
            </figcaption>
          </figure>
        }
        <button type="button" class="lightbox__nav lightbox__nav--next" aria-label="Foto siguiente" (click)="$event.stopPropagation(); mover(1)">›</button>
      </div>
    }
  `,
  styleUrl: './galeria.page.scss',
})

export class GaleriaPage {
  @ViewChild('carouselTrack') private carouselTrack?: ElementRef<HTMLDivElement>;

  protected readonly instaPosts = signal<InstaPost[]>([
    {
      id: 1,
      purpose: 'Aniversario',
      title: 'Ramo Primaveral Pastel',
      caption: 'Rosas crema, astromelias y eucalipto fresco envueltos en papel seda.',
      hashtags: ['#AniversarioIca', '#FloresFrescas'],
      likes: 362,
      imageUrl: 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcTmsWz7m9ZDKMr_KVkBsNYtjmfNFExILJipxGi_iL73fA&s=10',
      location: 'La Angostura, Ica',
    },
    {
      id: 2,
      purpose: 'Amor & Romance',
      title: 'Box de 24 Rosas Rojas',
      caption: 'Tallos seleccionados de corte largo con tarjeta dedicatoria sellada.',
      hashtags: ['#RosasRojas', '#FloriaSmart'],
      likes: 418,
      imageUrl: 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcR0acEvOtn1dmSgS3B4CzpTQcDHHNMtIK18MlFfKxZBZnSxbM5ccZm2_9s&s=10',
      location: 'San Isidro, Ica',
    },
    {
      id: 3,
      purpose: 'Cumpleaños',
      title: 'Girasoles de Mañana',
      caption: 'Un arreglo luminoso con follaje silvestre para empezar el día sonriendo.',
      hashtags: ['#Girasoles', '#RegalaFlores'],
      likes: 289,
      imageUrl: 'https://www.floresysorpresas.pe/img/sorpresas-de-cumpleanos.webp',
      location: 'Cercado de Ica',
    },
    {
      id: 4,
      purpose: 'Gratitud',
      title: 'Bouquet & Lazo de Seda',
      caption: 'Envoltura coreana de doble capa con cinta satinada anudada a mano.',
      hashtags: ['#DetallesArtesanales', '#IcaPerú'],
      likes: 345,
      imageUrl: 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcSvNKvxtr4fRaPubG05Jn-e8Hp5ZqjE0QWhAtlGQIDRkK2Ql3jsPIp56Zwp&s=10',
      location: 'La Moderna, Ica',
    },
    {
      id: 5,
      purpose: 'Especial',
      title: 'Tulipanes & Follaje',
      caption: 'Combinación suave en tonos pastel con tarjeta personalizada.',
      hashtags: ['#Tulipanes', '#HechoAMano'],
      likes: 310,
      imageUrl: 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcQ1l3xvapR82Xmsk9IDtcDIbp1WN_yj_3fNXiYv4iTKRGvshNzB2mV1KoM&s=10',
      location: 'Parcona, Ica',
    },
  ]);

  protected readonly dayMoments: DayMoment[] = [
    {
      id: 1,
      title: 'Selección matutina',
      subtitle: 'Flores recién llegadas al taller',
      imageUrl: 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcRglOftAt4MK0ZHbPG4aeac8rv_qRSEYyfwmU_k9s5MDQ&s',
    },
    {
      id: 2,
      title: 'Diseño a mano',
      subtitle: 'Armando cada ramo en mesa',
      imageUrl: 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcTUhvm4XUJIkyhzwtu7tkHBY_OoomkzgZj9TSW1O4rPWAYiewC2pya76yt4&s=10',
    },
    {
      id: 3,
      title: 'Tarjetas y dedicatorias',
      subtitle: 'Mensajes impresos con cariño',
      imageUrl: 'https://lasdonas.pe/cdn/shop/files/download_f01996f3-fa2b-4d69-98e1-28d29c121d05.webp?v=1790619720&width=720',
    },
    {
      id: 4,
      title: 'Lazos y envolturas',
      subtitle: 'Acabados suaves y elegantes',
      imageUrl: 'https://lasdonas.pe/cdn/shop/files/download_97577d8e-ced1-4c9f-bc8d-a25e44f228d8.webp?v=1790619763&width=720',
    },
    {
      id: 5,
      title: 'Listos para entregar',
      subtitle: 'Hidratados y protegidos en ruta',
      imageUrl: 'https://lasdonas.pe/cdn/shop/files/download_f0820ea7-61b2-43e5-811b-b1f9e4c232f8.webp?v=1790619798&width=720',
    },
  ];

  protected readonly indiceAbierto = signal<number | null>(null);

  constructor() {
    inject(DestroyRef).onDestroy(() => (document.body.style.overflow = ''));
  }
  protected readonly fotoAbierta = computed(() => {
    const i = this.indiceAbierto();
    return i === null ? null : this.dayMoments[i];
  });

  protected abrir(indice: number): void {
    this.indiceAbierto.set(indice);
    document.body.style.overflow = 'hidden';
  }

  protected cerrar(): void {
    this.indiceAbierto.set(null);
    document.body.style.overflow = '';
  }

  protected mover(direccion: -1 | 1): void {
    const total = this.dayMoments.length;
    this.indiceAbierto.update((i) => (i === null ? null : (i + direccion + total) % total));
  }

  @HostListener('document:keydown', ['$event'])
  protected teclado(evento: KeyboardEvent): void {
    if (this.indiceAbierto() === null) return;
    if (evento.key === 'Escape') this.cerrar();
    if (evento.key === 'ArrowRight') this.mover(1);
    if (evento.key === 'ArrowLeft') this.mover(-1);
  }

  protected darLike(postId: number): void {
    this.instaPosts.update((posts) =>
      posts.map((post) =>
        post.id === postId
          ? { ...post, liked: true, likes: post.liked ? post.likes : post.likes + 1, burst: Date.now() }
          : post,
      ),
    );
  }

  protected scrollCarousel(direction: -1 | 1): void {
    const track = this.carouselTrack?.nativeElement;
    if (!track) return;
    track.scrollBy({ left: direction * 300, behavior: 'smooth' });
  }

  protected toggleLike(postId: number): void {
    this.instaPosts.update((posts) =>
      posts.map((post) =>
        post.id === postId
          ? {
              ...post,
              liked: !post.liked,
              likes: post.liked ? post.likes - 1 : post.likes + 1,
            }
          : post,
      ),
    );
  }
}
