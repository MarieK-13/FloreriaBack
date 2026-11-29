export type EstadoPedido =
  | 'PENDIENTE_PAGO'
  | 'PAGO_POR_VALIDAR'
  | 'PAGADO'
  | 'EN_PREPARACION'
  | 'LISTO_PARA_RECOJO'
  | 'ENTREGADO'
  | 'CANCELADO'
  | 'NO_RECOGIDO';

export type FranjaHoraria = 'MANANA' | 'TARDE' | 'NOCHE';
export type MetodoPago = 'YAPE' | 'PLIN' | 'TRANSFERENCIA';
export type TonoEstado = 'neutral' | 'info' | 'warning' | 'success' | 'danger';

export interface DetallePedido {
  id: string;
  productoId: string;
  productoNombre: string;
  cantidad: number;
  precioUnitario: number;
  subtotal: number;
}

export interface Pedido {
  id: string;
  fechaPedido: string;
  total: number;
  estado: EstadoPedido;
  estadosSiguientes: EstadoPedido[];
  usuarioId: string;
  usuarioNombre: string;
  instruccionesEntrega: string | null;
  fechaRecojo: string | null;
  franjaHoraria: FranjaHoraria | null;
  nombreRecoge: string | null;
  telefonoRecoge: string | null;
  mensajeTarjeta: string | null;
  metodoPago: MetodoPago | null;
  numeroOperacion: string | null;
  expiraEn: string | null;
  fechaPagoConfirmado: string | null;
  codigoRecojo: string | null;
  limiteRecojo: string | null;
  motivoCancelacion: string | null;
  detalles: DetallePedido[];
}

export interface HistorialPedido {
  estadoAnterior: EstadoPedido | null;
  estadoNuevo: EstadoPedido;
  usuarioNombre: string;
  motivo: string | null;
  fecha: string;
}

export interface CheckoutPayload {
  fechaRecojo: string;
  franjaHoraria: FranjaHoraria;
  nombreRecoge: string;
  telefonoRecoge?: string;
  mensajeTarjeta?: string;
  instruccionesEntrega?: string;
  detalles: { productoId: string; cantidad: number }[];
}

export interface ReportePagoPayload {
  metodoPago: MetodoPago;
  numeroOperacion: string;
}

export interface EstadoInfo {
  etiqueta: string;
  tono: TonoEstado;
  paraCliente: string;
}

export const ESTADO_INFO: Record<EstadoPedido, EstadoInfo> = {
  PENDIENTE_PAGO: {
    etiqueta: 'Pendiente de pago',
    tono: 'warning',
    paraCliente: 'Paga por Yape o Plin e informa el número de operación.',
  },
  PAGO_POR_VALIDAR: {
    etiqueta: 'Pago por validar',
    tono: 'info',
    paraCliente: 'Estamos validando tu pago. Te avisaremos en minutos.',
  },
  PAGADO: { etiqueta: 'Pagado', tono: 'info', paraCliente: 'Pago confirmado. Pronto empezamos a prepararlo.' },
  EN_PREPARACION: {
    etiqueta: 'En preparación',
    tono: 'info',
    paraCliente: 'Nuestro taller floral está armando tu pedido.',
  },
  LISTO_PARA_RECOJO: {
    etiqueta: 'Listo para recoger',
    tono: 'success',
    paraCliente: 'Presenta tu ticket en tienda para retirarlo.',
  },
  ENTREGADO: { etiqueta: 'Entregado', tono: 'success', paraCliente: 'Gracias por tu compra.' },
  CANCELADO: { etiqueta: 'Cancelado', tono: 'danger', paraCliente: 'Este pedido fue cancelado.' },
  NO_RECOGIDO: {
    etiqueta: 'No recogido',
    tono: 'danger',
    paraCliente: 'Venció el plazo de recojo. El pedido no es reembolsable.',
  },
};

export const FLUJO_PEDIDO: EstadoPedido[] = [
  'PENDIENTE_PAGO',
  'PAGO_POR_VALIDAR',
  'PAGADO',
  'EN_PREPARACION',
  'LISTO_PARA_RECOJO',
  'ENTREGADO',
];

export const ESTADOS_ACTIVOS: ReadonlySet<EstadoPedido> = new Set<EstadoPedido>([
  'PENDIENTE_PAGO',
  'PAGO_POR_VALIDAR',
  'PAGADO',
  'EN_PREPARACION',
  'LISTO_PARA_RECOJO',
]);

export const ESTADOS_FINALIZADOS_MAL: ReadonlySet<EstadoPedido> = new Set<EstadoPedido>([
  'CANCELADO',
  'NO_RECOGIDO',
]);

export const FRANJA_INFO: Record<FranjaHoraria, { etiqueta: string; horario: string; fin: string }> = {
  MANANA: { etiqueta: 'Mañana', horario: '9:00 – 12:30', fin: '12:30' },
  TARDE: { etiqueta: 'Tarde', horario: '12:30 – 16:00', fin: '16:00' },
  NOCHE: { etiqueta: 'Noche', horario: '16:00 – 19:30', fin: '19:30' },
};

export const METODO_PAGO_INFO: Record<MetodoPago, string> = {
  YAPE: 'Yape',
  PLIN: 'Plin',
  TRANSFERENCIA: 'Transferencia',
};

export const ACCION_ESTADO: Partial<Record<EstadoPedido, string>> = {
  PAGADO: 'Confirmar pago',
  PENDIENTE_PAGO: 'Rechazar pago',
  EN_PREPARACION: 'Empezar preparación',
  LISTO_PARA_RECOJO: 'Marcar listo',
  ENTREGADO: 'Entregar con código',
  CANCELADO: 'Cancelar',
  NO_RECOGIDO: 'Marcar no recogido',
};

export function codigoCorto(id: string): string {
  return `FS-${id.slice(0, 6).toUpperCase()}`;
}
