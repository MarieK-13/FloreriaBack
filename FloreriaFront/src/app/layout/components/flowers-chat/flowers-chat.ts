import { CurrencyPipe } from '@angular/common';
import { afterNextRender, Component, computed, effect, ElementRef, inject, signal, untracked, viewChild } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, forkJoin, of } from 'rxjs';
import { enlaceWhatsapp } from '../../../core/config/brand.config';
import { AuthService } from '../../../core/services/auth.service';
import { CotizacionesService } from '../../../core/services/cotizaciones.service';
import { CatalogService } from '../../../features/catalogo/services/catalog.service';
import { Cotizacion } from '../../../shared/models/cotizacion.model';
import { CatalogOccasion, Product } from '../../../shared/models/product.model';

type Paso = 'inicio' | 'ocasion' | 'presupuesto' | 'productos' | 'mensaje' | 'sesion' | 'enviando' | 'listo' | 'error';

interface Mensaje {
  de: 'flowers' | 'cliente';
  texto: string;
}

interface OpcionPresupuesto {
  etiqueta: string;
  minimo: number;
  maximo: number | null;
}

interface Estado {
  abierto: boolean;
  paso: Paso;
  mensajes: Mensaje[];
  ocasion: string | null;
  presupuesto: OpcionPresupuesto | null;
  seleccion: Record<string, number>;
  comentario: string;
  resultado: Cotizacion | null;
}

const CLAVE = 'floriasmart.flowers';
const MAX_SUGERENCIAS = 6;
const MAX_COMENTARIO = 500;
const PRESUPUESTOS: OpcionPresupuesto[] = [
  { etiqueta: 'Hasta S/ 80', minimo: 0, maximo: 80 },
  { etiqueta: 'S/ 80 a S/ 150', minimo: 80, maximo: 150 },
  { etiqueta: 'Más de S/ 150', minimo: 150, maximo: null },
  { etiqueta: 'No tengo un límite', minimo: 0, maximo: null },
];
const SALUDO = 'Hola, soy Flowers 🌸, la asistente de FloriaSmart. Te ayudo a armar una cotización en un minuto y luego te paso con una asesora para coordinar.';

const estadoInicial = (): Estado => ({
  abierto: false,
  paso: 'inicio',
  mensajes: [{ de: 'flowers', texto: SALUDO }],
  ocasion: null,
  presupuesto: null,
  seleccion: {},
  comentario: '',
  resultado: null,
});

function normalizar(texto: string): string {
  return texto.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
}

function leerEstado(): Estado {
  try {
    const guardado = sessionStorage.getItem(CLAVE);
    return guardado ? { ...estadoInicial(), ...(JSON.parse(guardado) as Estado) } : estadoInicial();
  } catch {
    return estadoInicial();
  }
}

@Component({
  selector: 'app-flowers-chat',
  imports: [CurrencyPipe],
  templateUrl: './flowers-chat.html',
  styleUrl: './flowers-chat.scss',
})
export class FlowersChat {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly catalogo = inject(CatalogService);
  private readonly cotizaciones = inject(CotizacionesService);
  private readonly lista = viewChild<ElementRef<HTMLElement>>('lista');

  protected readonly presupuestos = PRESUPUESTOS;
  protected readonly maxComentario = MAX_COMENTARIO;
  protected readonly estado = signal<Estado>(leerEstado());
  protected readonly productos = signal<Product[]>([]);
  protected readonly ocasiones = signal<CatalogOccasion[]>([]);
  protected readonly cargandoDatos = signal(false);
  protected readonly escribiendo = signal(false);
  protected readonly errorMensaje = signal('');

  protected readonly abierto = computed(() => this.estado().abierto);
  protected readonly paso = computed(() => this.estado().paso);

  protected readonly sugerencias = computed(() => {
    const { ocasion, presupuesto } = this.estado();
    const enRango = (p: Product) =>
      p.available && p.stock > 0 && (!presupuesto || (p.price >= presupuesto.minimo && (presupuesto.maximo === null || p.price <= presupuesto.maximo)));
    const disponibles = this.productos().filter(enRango).sort((a, b) => a.price - b.price);
    if (!ocasion) return disponibles.slice(0, MAX_SUGERENCIAS);
    const buscada = normalizar(ocasion);
    const deLaOcasion = disponibles.filter((p) => normalizar(p.occasion ?? '').includes(buscada));
    return (deLaOcasion.length ? deLaOcasion : disponibles).slice(0, MAX_SUGERENCIAS);
  });

  protected readonly sinCoincidencias = computed(() => {
    const ocasion = this.estado().ocasion;
    if (!ocasion) return false;
    const buscada = normalizar(ocasion);
    return !this.sugerencias().some((p) => normalizar(p.occasion ?? '').includes(buscada));
  });

  protected readonly elegidos = computed(() => {
    const seleccion = this.estado().seleccion;
    return this.productos()
      .filter((p) => seleccion[p.id])
      .map((p) => ({ producto: p, cantidad: seleccion[p.id] }));
  });

  protected readonly total = computed(() => this.elegidos().reduce((suma, e) => suma + e.producto.price * e.cantidad, 0));

  protected readonly superaPresupuesto = computed(() => {
    const maximo = this.estado().presupuesto?.maximo;
    return maximo !== null && maximo !== undefined && this.total() > maximo;
  });

  constructor() {
    effect(() => {
      const estado = this.estado();
      try {
        sessionStorage.setItem(CLAVE, JSON.stringify(estado));
      } catch {
        /* sessionStorage no disponible */
      }
    });

    effect(() => {
      this.estado().mensajes.length;
      this.paso();
      queueMicrotask(() => {
        const el = this.lista()?.nativeElement;
        if (el) el.scrollTop = el.scrollHeight;
      });
    });

    effect(() => {
      if (this.auth.isLoggedIn() && this.paso() === 'sesion') untracked(() => this.retomarTrasSesion());
    });

    afterNextRender(() => {
      if (this.abierto()) this.cargarDatos();
    });
  }

  protected alternar(): void {
    const abrir = !this.abierto();
    this.actualizar({ abierto: abrir });
    if (abrir) this.cargarDatos();
  }

  protected empezar(): void {
    this.decir('cliente', 'Quiero cotizar un arreglo');
    this.responder('¡Perfecto! ¿Para qué ocasión son las flores?', 'ocasion');
  }

  protected verCatalogo(): void {
    this.actualizar({ abierto: false });
    this.router.navigateByUrl('/catalogo');
  }

  protected elegirOcasion(nombre: string | null): void {
    this.decir('cliente', nombre ?? 'Todavía no lo sé');
    this.actualizar({ ocasion: nombre });
    this.responder(
      nombre ? `Qué lindo, ${nombre.toLowerCase()}. ¿Cuánto te gustaría invertir?` : 'No te preocupes. ¿Cuánto te gustaría invertir?',
      'presupuesto',
    );
  }

  protected elegirPresupuesto(opcion: OpcionPresupuesto): void {
    this.decir('cliente', opcion.etiqueta);
    this.actualizar({ presupuesto: opcion, seleccion: {} });
    const texto = this.sugerencias().length
      ? this.sinCoincidencias()
        ? 'No encontré arreglos marcados para esa ocasión en tu rango, pero estos te pueden gustar. Elige uno o varios:'
        : 'Estos son los arreglos que te recomiendo. Elige uno o varios y la cantidad:'
      : 'Por ahora no tengo arreglos en ese rango. Una asesora puede armarte algo a medida.';
    this.responder(texto, 'productos');
  }

  protected cantidadDe(producto: Product): number {
    return this.estado().seleccion[producto.id] || 0;
  }

  protected cambiarCantidad(producto: Product, delta: number): void {
    const actual = this.cantidadDe(producto);
    const nueva = Math.max(0, Math.min(producto.stock, actual + delta));
    const seleccion = { ...this.estado().seleccion };
    if (nueva === 0) delete seleccion[producto.id];
    else seleccion[producto.id] = nueva;
    this.actualizar({ seleccion });
  }

  protected confirmarProductos(): void {
    const resumen = this.elegidos()
      .map((e) => `${e.cantidad} × ${e.producto.name}`)
      .join(', ');
    this.decir('cliente', resumen);
    this.responder('¿Quieres agregar un comentario? Por ejemplo, colores, una tarjeta o para cuándo lo necesitas.', 'mensaje');
  }

  protected escribirComentario(evento: Event): void {
    this.actualizar({ comentario: (evento.target as HTMLTextAreaElement).value.slice(0, MAX_COMENTARIO) });
  }

  protected enviarComentario(conComentario: boolean): void {
    const comentario = conComentario ? this.estado().comentario.trim() : '';
    this.actualizar({ comentario });
    this.decir('cliente', comentario || 'Sin comentario');
    if (!this.auth.isLoggedIn()) {
      this.responder('Para guardar tu cotización necesito que inicies sesión. No te preocupes, cuando vuelvas sigo donde nos quedamos.', 'sesion');
      return;
    }
    this.enviar();
  }

  protected irAIniciarSesion(): void {
    this.router.navigate(['/ingresar'], { queryParams: { redirect: this.router.url } });
  }

  protected reintentar(): void {
    this.enviar();
  }

  protected nuevaCotizacion(): void {
    this.estado.set({ ...estadoInicial(), abierto: true, mensajes: [{ de: 'flowers', texto: '¿Armamos otra? ¿Para qué ocasión son las flores?' }], paso: 'ocasion' });
  }

  protected enlaceAsesor(): string {
    const resultado = this.estado().resultado;
    const nombre = this.auth.user()?.name;
    if (!resultado) {
      return enlaceWhatsapp(`Hola${nombre ? `, soy ${nombre}` : ''}. Vengo del chat de Flowers en la web de FloriaSmart y quisiera ayuda con un arreglo.`);
    }
    const detalle = resultado.items.map((i) => `• ${i.cantidad} × ${i.productoNombre}`).join('\n');
    const lineas = [
      `Hola${nombre ? `, soy ${nombre}` : ''}. Acabo de cotizar con Flowers en la web de FloriaSmart.`,
      `Código: ${this.codigo(resultado)}`,
      detalle,
      `Total: S/ ${Number(resultado.total).toFixed(2)}`,
      resultado.mensajeCliente ? `Comentario: ${resultado.mensajeCliente}` : '',
      '¿Me ayudan a coordinar el pedido?',
    ];
    return enlaceWhatsapp(lineas.filter(Boolean).join('\n'));
  }

  protected codigo(cotizacion: Cotizacion): string {
    return cotizacion.id.slice(0, 8).toUpperCase();
  }

  private retomarTrasSesion(): void {
    this.actualizar({ abierto: true, paso: 'enviando' });
    this.cargarDatos();
    this.decir('flowers', `¡Hola${this.auth.user()?.name ? `, ${this.auth.user()?.name}` : ''}! Ya iniciaste sesión, guardo tu cotización.`);
    this.enviar();
  }

  private enviar(): void {
    const usuario = this.auth.user();
    const { seleccion, comentario, presupuesto } = this.estado();
    if (!usuario) return;
    this.actualizar({ paso: 'enviando' });
    this.errorMensaje.set('');
    this.cotizaciones
      .crear({
        usuarioId: usuario.id,
        mensajeCliente: comentario || null,
        presupuesto: presupuesto?.maximo && this.total() <= presupuesto.maximo ? presupuesto.maximo : null,
        items: Object.entries(seleccion).map(([productoId, cantidad]) => ({ productoId, cantidad })),
      })
      .subscribe({
        next: (cotizacion) => {
          this.actualizar({ resultado: cotizacion });
          this.responder(
            `¡Listo! Guardé tu cotización ${this.codigo(cotizacion)} por S/ ${Number(cotizacion.total).toFixed(2)}. Ahora te paso con una asesora por WhatsApp para confirmar la fecha y el pago.`,
            'listo',
          );
        },
        error: (error: { error?: { mensaje?: string } }) => {
          this.errorMensaje.set(error?.error?.mensaje ?? 'No pude guardar la cotización. Revisa tu conexión e inténtalo otra vez.');
          this.actualizar({ paso: 'error' });
        },
      });
  }

  private cargarDatos(): void {
    if (this.productos().length || this.cargandoDatos()) return;
    this.cargandoDatos.set(true);
    forkJoin({
      catalogo: this.catalogo.getCatalog().pipe(catchError(() => of({ products: [] as Product[], categories: [] }))),
      ocasiones: this.catalogo.getOccasions(),
    }).subscribe(({ catalogo, ocasiones }) => {
      this.productos.set(catalogo.products);
      this.ocasiones.set(ocasiones);
      this.cargandoDatos.set(false);
    });
  }

  private decir(de: Mensaje['de'], texto: string): void {
    this.estado.update((e) => ({ ...e, mensajes: [...e.mensajes, { de, texto }] }));
  }

  private responder(texto: string, paso: Paso): void {
    this.escribiendo.set(true);
    setTimeout(() => {
      this.escribiendo.set(false);
      this.decir('flowers', texto);
      this.actualizar({ paso });
    }, 450);
  }

  private actualizar(cambios: Partial<Estado>): void {
    this.estado.update((e) => ({ ...e, ...cambios }));
  }
}
