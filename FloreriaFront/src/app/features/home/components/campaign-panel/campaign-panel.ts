import { Component, computed, DestroyRef, inject, OnInit, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { catchError, forkJoin, of } from 'rxjs';
import { AuthService } from '../../../../core/services/auth.service';
import { FestividadesService } from '../../../../core/services/festividades.service';
import { MisFechasService } from '../../../../core/services/mis-fechas.service';
import { UiButton } from '../../../../shared/components/ui-button/ui-button';
import { Festividad } from '../../../../shared/models/festividad.model';
import { CampaignSummary, Product } from '../../../../shared/models/product.model';
import { CatalogService } from '../../../catalogo/services/catalog.service';
import { fechaDesdeIso } from '../../../../shared/utils/tiempo';

interface PanelCampana {
  titulo: string;
  ocasion: string;
  descripcion: string;
  fechaInicio: string;
  fechaFin: string;
  enCurso: boolean;
  esCampana: boolean;
  imagenUrl: string | null;
  items: ItemCampana[];
  extra: number;
  objetivo: Date;
}

interface ItemCampana {
  texto: string;
  enlace?: string;
  imagen?: string | null;
}

const MAX_ITEMS = 4;

const FORMATO_DIA = new Intl.DateTimeFormat('es-PE', { day: 'numeric', month: 'long' });

@Component({
  selector: 'app-campaign-panel',
  imports: [RouterLink, UiButton],
  template: `
    @if (campana(); as c) {
      <section class="campaign page-width fs-enter" aria-labelledby="campaign-title">
        <div class="campaign-inner">
          <div class="campaign-copy">
            <p class="campaign-label">{{ c.enCurso ? 'CAMPAÑA EN CURSO' : 'CAMPAÑA PRÓXIMA' }}</p>
            <h2 id="campaign-title">{{ c.titulo }}</h2>
            <p class="campaign-desc">
              {{ c.descripcion }}{{ c.descripcion ? ', ' : '' }}{{ rango(c) }}.
              @if (!c.enCurso) { Activa el aviso y te recordamos antes de que empiece. }
            </p>

            <div class="campaign-actions">
              @if (!c.enCurso) {
                <app-ui-button [disabled]="guardandoAviso() || avisoActivado()" (click)="activarAviso(c)">
                  @if (guardandoAviso()) { Activando... } @else if (avisoActivado()) { ✓ Aviso activado } @else { Avísame cuando empiece }
                </app-ui-button>
              }
              <app-ui-button variant="outline" routerLink="/catalogo" [queryParams]="c.esCampana ? {} : { ocasion: c.ocasion }">
                Ver productos
              </app-ui-button>
            </div>

            <p class="campaign-personal-link">
              ¿Tienes un cumpleaños o aniversario propio?
              <a routerLink="/mis-fechas">Guárdalo en Mis fechas importantes →</a>
            </p>

            @if (avisoActivado()) {
              <p class="campaign-feedback" role="status">
                ¡Listo! Guardamos <strong>{{ c.titulo }}</strong> en tus <a routerLink="/mis-fechas">fechas importantes</a>.
              </p>
            }
          </div>

          <div class="campaign-side">
            @if (c.imagenUrl) {
              <img class="campaign-photo" [src]="c.imagenUrl" [alt]="c.titulo" loading="lazy" />
            }
            <p class="side-heading">{{ c.enCurso ? 'Termina en' : 'Comienza en' }}</p>
            <div class="countdown-grid" aria-label="Tiempo restante">
              <div class="time-box"><strong>{{ cuenta().days }}</strong><span>días</span></div>
              <div class="time-box"><strong>{{ cuenta().hours }}</strong><span>horas</span></div>
              <div class="time-box"><strong>{{ cuenta().minutes }}</strong><span>min</span></div>
              <div class="time-box"><strong>{{ cuenta().seconds }}</strong><span>seg</span></div>
            </div>

            @if (c.items.length) {
              <p class="side-heading side-heading--list">Entra en la campaña</p>
              <ul class="campaign-list">
                @for (item of c.items; track item.texto) {
                  <li>
                    @if (item.enlace) {
                      <a class="campaign-item" [routerLink]="item.enlace">
                        @if (item.imagen) {
                          <img class="list-dot list-dot--foto" [src]="item.imagen" alt="" loading="lazy" />
                        } @else {
                          <span class="list-dot" aria-hidden="true"></span>
                        }
                        <span>{{ item.texto }}</span>
                      </a>
                    } @else {
                      <span class="list-dot" aria-hidden="true"></span><span>{{ item.texto }}</span>
                    }
                  </li>
                }
              </ul>
              @if (c.extra > 0) {
                <a class="campaign-more" routerLink="/catalogo">y {{ c.extra }} {{ c.extra === 1 ? 'arreglo más' : 'arreglos más' }}</a>
              }
            }
          </div>
        </div>
      </section>
    }
  `,
  styleUrl: './campaign-panel.scss',
})
export class CampaignPanel implements OnInit {
  private readonly destroyRef = inject(DestroyRef);
  private readonly router = inject(Router);
  private readonly auth = inject(AuthService);
  private readonly misFechas = inject(MisFechasService);
  private readonly festividades = inject(FestividadesService);
  private readonly catalogo = inject(CatalogService);

  private readonly ahora = signal(Date.now());
  protected readonly campana = signal<PanelCampana | null>(null);
  protected readonly avisoActivado = signal(false);
  protected readonly guardandoAviso = signal(false);

  protected readonly cuenta = computed(() => {
    const c = this.campana();
    const diff = c ? Math.max(0, c.objetivo.getTime() - this.ahora()) : 0;
    const dos = (n: number) => String(n).padStart(2, '0');
    return {
      days: dos(Math.floor(diff / 86400000)),
      hours: dos(Math.floor((diff / 3600000) % 24)),
      minutes: dos(Math.floor((diff / 60000) % 60)),
      seconds: dos(Math.floor((diff / 1000) % 60)),
    };
  });

  ngOnInit(): void {
    const reloj = setInterval(() => this.ahora.set(Date.now()), 1000);
    this.destroyRef.onDestroy(() => clearInterval(reloj));

    forkJoin({
      campanas: this.catalogo.getActiveCampaigns(),
      fiestas: this.festividades.proximas(1),
      productos: this.catalogo.getCatalog().pipe(catchError(() => of({ products: [] as Product[] }))),
    }).subscribe({
      next: ({ campanas, fiestas, productos }) => {
        const elegida = campanas.length
          ? desdeCampana(campanas[0], productos.products)
          : fiestas.length
            ? desdeFestividad(fiestas[0])
            : null;
        this.campana.set(elegida);
        if (elegida && this.auth.getToken()) this.verificarAviso(elegida);
      },
      error: () => this.campana.set(null),
    });
  }

  protected rango(c: PanelCampana): string {
    const inicio = FORMATO_DIA.format(fechaDesdeIso(c.fechaInicio));
    const fin = FORMATO_DIA.format(fechaDesdeIso(c.fechaFin));
    return inicio === fin ? `el ${inicio}` : `del ${inicio} al ${fin}`;
  }

  protected activarAviso(c: PanelCampana): void {
    if (!this.auth.getToken()) {
      void this.router.navigate(['/ingresar'], { queryParams: { redirect: '/' } });
      return;
    }
    if (this.avisoActivado() || this.guardandoAviso()) return;
    this.guardandoAviso.set(true);
    this.misFechas
      .crearFecha({ ocasion: c.titulo.slice(0, 80), persona: 'Campaña FloriaSmart', fecha: c.fechaInicio, diasAnticipacion: 3 })
      .subscribe({
        next: () => {
          this.guardandoAviso.set(false);
          this.avisoActivado.set(true);
        },
        error: () => this.guardandoAviso.set(false),
      });
  }

  private verificarAviso(c: PanelCampana): void {
    const titulo = c.titulo.toLowerCase();
    this.misFechas.listarMisFechas().subscribe({
      next: (fechas) => this.avisoActivado.set(fechas.some((f) => f.ocasion.toLowerCase() === titulo)),
      error: () => undefined,
    });
  }
}

function desdeFestividad(f: Festividad): PanelCampana {
  const fin = fechaDesdeIso(f.proximaFechaFin);
  fin.setHours(23, 59, 59);
  return {
    titulo: f.nombre,
    ocasion: f.ocasion ?? f.nombre,
    descripcion: f.descripcion ?? '',
    fechaInicio: f.proximaFechaInicio,
    fechaFin: f.proximaFechaFin,
    enCurso: f.enCurso,
    esCampana: false,
    imagenUrl: null,
    items: f.items.map((texto) => ({ texto })),
    extra: 0,
    objetivo: f.enCurso ? fin : fechaDesdeIso(f.proximaFechaInicio),
  };
}

function desdeCampana(c: CampaignSummary, catalogo: Product[]): PanelCampana {
  const fin = fechaDesdeIso(c.fechaFin);
  fin.setHours(23, 59, 59);
  const incluidos = catalogo.filter((p) => c.productoIds.includes(p.id));
  return {
    titulo: c.nombre,
    ocasion: c.nombre,
    descripcion: c.descripcion || `${c.descuentoPorcentaje}% de descuento`,
    fechaInicio: c.fechaInicio,
    fechaFin: c.fechaFin,
    enCurso: true,
    esCampana: true,
    imagenUrl: c.imagenUrl,
    items: incluidos.slice(0, MAX_ITEMS).map((p) => ({ texto: p.name, enlace: `/catalogo/${p.id}`, imagen: p.imageUrl ?? null })),
    extra: Math.max(0, incluidos.length - MAX_ITEMS),
    objetivo: fin,
  };
}
