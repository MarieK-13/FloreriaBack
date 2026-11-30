import { CurrencyPipe, DatePipe } from '@angular/common';
import { afterNextRender, Component, computed, effect, ElementRef, inject, signal, untracked, viewChild } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { catchError, forkJoin, of } from 'rxjs';
import { BRAND_CONFIG, enlaceWhatsapp } from '../../../core/config/brand.config';
import { AuthService } from '../../../core/services/auth.service';
import { CotizacionesService } from '../../../core/services/cotizaciones.service';
import { PedidosService } from '../../../core/services/pedidos.service';
import { CatalogService } from '../../../features/catalogo/services/catalog.service';
import { Cotizacion } from '../../../shared/models/cotizacion.model';
import { codigoCorto, ESTADO_INFO, FRANJA_INFO, Pedido } from '../../../shared/models/pedido.model';
import { CatalogOccasion, Product } from '../../../shared/models/product.model';
import { Accion, B, Boton, BOTONES, interpretar, normalizar, OpcionPresupuesto, Paso, PRESUPUESTOS } from './flowers.flujo';

interface Mensaje {
  de: 'flowers' | 'cliente';
  texto: string;
}

interface Estado {
  abierto: boolean;
  paso: Paso;
  mensajes: Mensaje[];
  filtroCatalogo: string | null;
  ocasion: string | null;
  presupuesto: OpcionPresupuesto | null;
  seleccion: Record<string, number>;
  comentario: string;
  resultado: Cotizacion | null;
}

const CLAVE = 'floriasmart.flowers.v2';
const MAX_SUGERENCIAS = 6;
const MAX_VITRINA = 4;
const MAX_COMENTARIO = 500;
const DEMORA_MS = 450;
const SALUDO = '🌸 ¡Bienvenido a FloriaSmart! Soy Flowers, tu asistente floral. Te ayudo a encontrar el regalo perfecto. ¿Qué necesitas?';

const estadoInicial = (): Estado => ({
  abierto: false,
  paso: 'menu',
  mensajes: [{ de: 'flowers', texto: SALUDO }],
  filtroCatalogo: null,
  ocasion: null,
  presupuesto: null,
  seleccion: {},
  comentario: '',
  resultado: null,
});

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
  imports: [CurrencyPipe, DatePipe, RouterLink],
  templateUrl: './flowers-chat.html',
  styleUrl: './flowers-chat.scss',
})
export class FlowersChat {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly catalogo = inject(CatalogService);
  private readonly cotizaciones = inject(CotizacionesService);
  private readonly pedidosApi = inject(PedidosService);
  private readonly lista = viewChild<ElementRef<HTMLElement>>('lista');

  protected readonly presupuestos = PRESUPUESTOS;
  protected readonly botonMenu = B.menu;
  protected readonly maxComentario = MAX_COMENTARIO;
  protected readonly estadoPedido = ESTADO_INFO;
  protected readonly franjas = FRANJA_INFO;
  protected readonly codigoPedido = codigoCorto;
  protected readonly estado = signal<Estado>(leerEstado());
  protected readonly productos = signal<Product[]>([]);
  protected readonly ocasiones = signal<CatalogOccasion[]>([]);
  protected readonly pedidos = signal<Pedido[]>([]);
  protected readonly cargandoDatos = signal(false);
  protected readonly escribiendo = signal(false);
  protected readonly errorMensaje = signal('');
  protected readonly textoLibre = signal('');

  protected readonly abierto = computed(() => this.estado().abierto);
  protected readonly conSesion = computed(() => this.auth.isLoggedIn());
  protected readonly paso = computed(() => this.estado().paso);
  protected readonly botones = computed<Boton[]>(() => BOTONES[this.paso()] ?? []);
  protected readonly admiteTexto = computed(() => !['mensaje', 'enviando'].includes(this.paso()));

  protected readonly vitrina = computed(() => {
    const filtro = this.estado().filtroCatalogo;
    if (!filtro) return [];
    const buscado = normalizar(filtro);
    return this.productos()
      .filter((p) => p.available && p.stock > 0)
      .filter((p) => normalizar(`${p.occasion ?? ''} ${p.name} ${p.description}`).includes(buscado))
      .sort((a, b) => a.price - b.price)
      .slice(0, MAX_VITRINA);
  });

  protected readonly otrasOcasiones = computed(() =>
    this.ocasiones().filter((o) => !/cumple|aniversario/.test(normalizar(o.nombre))),
  );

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
      this.escribiendo();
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

  protected pulsar(boton: Boton): void {
    this.decir('cliente', boton.etiqueta);
    this.ejecutar(boton.accion);
  }

  protected enviarTexto(evento: Event): void {
    evento.preventDefault();
    const texto = this.textoLibre().trim();
    if (!texto) return;
    this.textoLibre.set('');
    this.decir('cliente', texto);
    const accion = interpretar(texto);
    if (accion) {
      this.ejecutar(accion);
    } else {
      this.responder('🌸 Disculpa, no logré entender tu consulta. Elige una opción o habla con un asesor.', 'no-entendido');
    }
  }

  protected escribirTexto(evento: Event): void {
    this.textoLibre.set((evento.target as HTMLInputElement).value.slice(0, 200));
  }

  protected abrirAsesor(): void {
    this.decir('flowers', '💬 Te abrí WhatsApp para que converses con un asesor de FloriaSmart. Si no se abrió, revisa que tu navegador permita ventanas nuevas.');
  }

  protected elegirOcasionCatalogo(ocasion: CatalogOccasion): void {
    this.decir('cliente', ocasion.nombre);
    this.mostrarVitrina(ocasion.nombre, `🌷 Estos son nuestros arreglos para ${ocasion.nombre.toLowerCase()}:`);
  }

  protected elegirPresupuesto(opcion: OpcionPresupuesto): void {
    this.decir('cliente', opcion.etiqueta);
    this.actualizar({ presupuesto: opcion, seleccion: {} });
    this.responder('¿Para qué ocasión es el regalo?', 'ocasion');
  }

  protected elegirOcasion(nombre: string | null): void {
    this.decir('cliente', nombre ?? 'Todavía no lo sé');
    this.actualizar({ ocasion: nombre });
    const sugerencias = this.sugerencias();
    const exacto = !nombre || sugerencias.some((p) => normalizar(p.occasion ?? '').includes(normalizar(nombre)));
    const texto = !sugerencias.length
      ? '💐 Para ese presupuesto no tengo arreglos listos, pero un asesor puede armarte uno a medida.'
      : exacto
        ? '💐 Te recomiendo estos arreglos. Elige uno o varios y la cantidad:'
        : '💐 No tengo arreglos marcados para esa ocasión en tu rango, pero estos te pueden gustar:';
    this.responder(texto, 'productos');
  }

  protected cantidadDe(producto: Product): number {
    return this.estado().seleccion[producto.id] || 0;
  }

  protected cambiarCantidad(producto: Product, delta: number): void {
    const nueva = Math.max(0, Math.min(producto.stock, this.cantidadDe(producto) + delta));
    const seleccion = { ...this.estado().seleccion };
    if (nueva === 0) delete seleccion[producto.id];
    else seleccion[producto.id] = nueva;
    this.actualizar({ seleccion });
  }

  protected confirmarProductos(): void {
    this.decir('cliente', this.elegidos().map((e) => `${e.cantidad} × ${e.producto.name}`).join(', '));
    this.responder('✍️ ¿Quieres agregar un comentario? Por ejemplo, colores, una tarjeta o para cuándo lo necesitas.', 'mensaje');
  }

  protected escribirComentario(evento: Event): void {
    this.actualizar({ comentario: (evento.target as HTMLTextAreaElement).value.slice(0, MAX_COMENTARIO) });
  }

  protected enviarComentario(conComentario: boolean): void {
    const comentario = conComentario ? this.estado().comentario.trim() : '';
    this.actualizar({ comentario });
    this.decir('cliente', comentario || 'Sin comentario');
    if (!this.auth.isLoggedIn()) {
      this.responder('🔐 Para guardar tu cotización inicia sesión. Cuando vuelvas, sigo donde nos quedamos.', 'sesion');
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
    this.actualizar({ ocasion: null, presupuesto: null, seleccion: {}, comentario: '', resultado: null });
    this.decir('cliente', '💐 Hacer otra cotización');
    this.ejecutar('personalizar');
  }

  protected enlaceAsesor(): string {
    const resultado = this.estado().resultado;
    const nombre = this.auth.user()?.name;
    const saludo = `Hola${nombre ? `, soy ${nombre}` : ''}.`;
    if (!resultado || this.paso() !== 'listo') {
      return enlaceWhatsapp(`${saludo} Vengo del chat de Flowers en la web de FloriaSmart y quisiera ayuda con un arreglo.`);
    }
    const lineas = [
      `${saludo} Acabo de cotizar con Flowers en la web de FloriaSmart.`,
      `Código: ${this.codigo(resultado)}`,
      resultado.items.map((i) => `• ${i.cantidad} × ${i.productoNombre}`).join('\n'),
      `Total: S/ ${Number(resultado.total).toFixed(2)}`,
      resultado.mensajeCliente ? `Comentario: ${resultado.mensajeCliente}` : '',
      '¿Me ayudan a coordinar el pedido?',
    ];
    return enlaceWhatsapp(lineas.filter(Boolean).join('\n'));
  }

  protected codigo(cotizacion: Cotizacion): string {
    return cotizacion.id.slice(0, 8).toUpperCase();
  }

  private ejecutar(accion: Accion): void {
    const { store, pagos } = BRAND_CONFIG;
    switch (accion) {
      case 'menu':
        return this.responder('🌸 Volviste al menú principal. ¿En qué te ayudo?', 'menu');
      case 'catalogo':
        return this.responder('🌹 ¡Hay flores para cada ocasión! ¿Qué estás buscando?', 'catalogo');
      case 'rosas':
        return this.mostrarVitrina('rosa', '🌹 Las rojas dicen amor, las rosadas cariño, las blancas sinceridad y las amarillas alegría. Estos son nuestros ramos de rosas:');
      case 'cumpleanos':
        return this.mostrarVitrina('cumpleaños', '🎂 Para un cumpleaños te recomiendo estos arreglos:');
      case 'aniversarios':
        return this.mostrarVitrina('aniversario', '💝 Para celebrar su historia de amor, estos arreglos son ideales:');
      case 'otras':
        return this.responder('🌷 ¡Cada ocasión merece flores! Elige una:', 'otras-ocasiones');
      case 'personalizar':
        this.actualizar({ ocasion: null, presupuesto: null, seleccion: {}, comentario: '', resultado: null });
        return this.responder('💐 ¡Creemos algo único! ¿Cuánto deseas invertir en tu regalo?', 'presupuesto');
      case 'pedido':
        return this.consultarPedidos();
      case 'servicios':
        return this.responder('🌸 ¿Sobre qué servicio quieres saber más?', 'servicios');
      case 'recojo':
        return this.responder(
          `🏪 Todos los pedidos se recogen en ${store.direccion}, de lunes a sábado, en tres franjas: mañana, tarde o noche. No hacemos delivery. Cuando tu pedido esté listo te damos un código de recojo.`,
          'recojo',
        );
      case 'pagos':
        return this.responder(
          `💳 Aceptamos Yape, Plin y transferencia a nombre de ${pagos.titular}. Después de pedir tienes ${pagos.minutosParaPagar} minutos para informar el número de operación.`,
          'pagos',
        );
      case 'asesor':
        window.open(this.enlaceAsesor(), '_blank', 'noopener');
        return this.responder('💬 Te abrí WhatsApp con un asesor de FloriaSmart. Si no se abrió, toca el botón Asesor de arriba.', 'menu');
      case 'gracias':
        return this.responder('🌸 ¡Con gusto! Si necesitas algo más, aquí estoy.', 'menu');
    }
  }

  private mostrarVitrina(filtro: string, introduccion: string): void {
    this.actualizar({ filtroCatalogo: filtro });
    const hay = this.vitrina().length > 0;
    this.responder(hay ? introduccion : '🌷 Por ahora no tengo arreglos de ese tipo en stock. Un asesor puede ayudarte con algo a medida.', 'catalogo-resultado');
  }

  private consultarPedidos(): void {
    if (!this.auth.isLoggedIn()) {
      this.responder('📦 Para ver el estado de tus pedidos inicia sesión. También puedes darle tu código a un asesor.', 'pedido');
      return;
    }
    this.escribiendo.set(true);
    this.pedidosApi
      .obtenerMisPedidos()
      .pipe(catchError(() => of<Pedido[] | null>(null)))
      .subscribe((lista) => {
        this.escribiendo.set(false);
        if (lista === null) {
          this.decir('flowers', '📦 No pude consultar tus pedidos ahora. Inténtalo en un momento o habla con un asesor.');
        } else {
          const recientes = [...lista].sort((a, b) => b.fechaPedido.localeCompare(a.fechaPedido)).slice(0, 3);
          this.pedidos.set(recientes);
          this.decir('flowers', recientes.length ? '📦 Estos son tus pedidos más recientes:' : '📦 Todavía no tienes pedidos. ¿Te ayudo a elegir un arreglo?');
        }
        this.actualizar({ paso: 'pedido' });
      });
  }

  private retomarTrasSesion(): void {
    this.actualizar({ abierto: true, paso: 'enviando' });
    this.cargarDatos();
    this.decir('flowers', `🌸 ¡Hola${this.auth.user()?.name ? `, ${this.auth.user()?.name}` : ''}! Ya iniciaste sesión, guardo tu cotización.`);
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
            `✅ Guardé tu cotización ${this.codigo(cotizacion)} por S/ ${Number(cotizacion.total).toFixed(2)}. Ahora te paso con un asesor por WhatsApp para confirmar la fecha y el pago.`,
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
    }, DEMORA_MS);
  }

  private actualizar(cambios: Partial<Estado>): void {
    this.estado.update((e) => ({ ...e, ...cambios }));
  }
}
