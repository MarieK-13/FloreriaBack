export type Paso =
  | 'menu'
  | 'catalogo'
  | 'catalogo-resultado'
  | 'otras-ocasiones'
  | 'presupuesto'
  | 'ocasion'
  | 'productos'
  | 'mensaje'
  | 'sesion'
  | 'enviando'
  | 'listo'
  | 'error'
  | 'pedido'
  | 'servicios'
  | 'recojo'
  | 'pagos'
  | 'no-entendido';

export type Accion =
  | 'menu'
  | 'catalogo'
  | 'rosas'
  | 'cumpleanos'
  | 'aniversarios'
  | 'otras'
  | 'personalizar'
  | 'pedido'
  | 'servicios'
  | 'recojo'
  | 'pagos'
  | 'asesor'
  | 'gracias';

export interface Boton {
  etiqueta: string;
  accion: Accion;
}

export interface OpcionPresupuesto {
  etiqueta: string;
  minimo: number;
  maximo: number | null;
}

export const PRESUPUESTOS: OpcionPresupuesto[] = [
  { etiqueta: '💰 Menos de S/ 50', minimo: 0, maximo: 50 },
  { etiqueta: '🌷 Entre S/ 50 y S/ 100', minimo: 50, maximo: 100 },
  { etiqueta: '💎 Más de S/ 100', minimo: 100, maximo: null },
];

export const B = {
  catalogo: { etiqueta: '🌹 Catálogo y precios', accion: 'catalogo' },
  personalizar: { etiqueta: '💐 Personalizar mi arreglo', accion: 'personalizar' },
  pedido: { etiqueta: '📦 Consultar mi pedido', accion: 'pedido' },
  servicios: { etiqueta: '➕ Más servicios', accion: 'servicios' },
  rosas: { etiqueta: '🌹 Ramos de rosas', accion: 'rosas' },
  cumpleanos: { etiqueta: '🎂 Cumpleaños', accion: 'cumpleanos' },
  aniversarios: { etiqueta: '💝 Aniversarios', accion: 'aniversarios' },
  otras: { etiqueta: '🌷 Otras ocasiones', accion: 'otras' },
  recojo: { etiqueta: '🏪 Recojo en tienda', accion: 'recojo' },
  pagos: { etiqueta: '💳 Métodos de pago', accion: 'pagos' },
  asesor: { etiqueta: '💬 Hablar con un asesor', accion: 'asesor' },
  menu: { etiqueta: '🏠 Menú principal', accion: 'menu' },
} satisfies Record<string, Boton>;

export const BOTONES: Partial<Record<Paso, Boton[]>> = {
  menu: [B.catalogo, B.personalizar, B.pedido, B.servicios],
  catalogo: [B.rosas, B.cumpleanos, B.aniversarios, B.otras],
  'catalogo-resultado': [B.personalizar, B.catalogo, B.asesor, B.menu],
  'otras-ocasiones': [B.personalizar, B.asesor, B.menu],
  servicios: [B.recojo, B.pagos, B.asesor, B.menu],
  recojo: [B.pagos, B.pedido, B.asesor, B.menu],
  pagos: [B.recojo, B.catalogo, B.asesor, B.menu],
  pedido: [B.asesor, B.menu],
  'no-entendido': [B.catalogo, B.personalizar, B.asesor, B.menu],
};

const PALABRAS: [Accion, RegExp][] = [
  ['asesor', /\b(asesor|asesora|humano|persona|whatsapp|hablar)\b/],
  ['personalizar', /(personaliz|cotiz|presupuesto|armar|a medida)/],
  ['pedido', /(pedido|orden|estado de mi|seguimiento)/],
  ['pagos', /(pago|pagar|yape|plin|transferencia|tarjeta)/],
  ['recojo', /(recojo|recoger|entrega|delivery|envio|domicilio|horario|direccion|tienda)/],
  ['rosas', /\brosas?\b/],
  ['cumpleanos', /cumple/],
  ['aniversarios', /aniversario/],
  ['otras', /(ocasion|graduacion|madre|padre|condolencia|nacimiento|amistad)/],
  ['catalogo', /(catalogo|precio|arreglo|ramo|flores|productos?)/],
  ['servicios', /servicio/],
  ['gracias', /(gracias|genial|perfecto)/],
  ['menu', /^(menu|inicio|hola|buenas|buenos dias|buenas tardes|buenas noches|ayuda)\b/],
];

export function normalizar(texto: string): string {
  return texto.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
}

export function interpretar(texto: string): Accion | null {
  const limpio = normalizar(texto);
  return PALABRAS.find(([, patron]) => patron.test(limpio))?.[0] ?? null;
}
