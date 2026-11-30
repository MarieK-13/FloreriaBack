export type EstadoCotizacion = 'PENDIENTE' | 'EN_CARRITO' | 'PROCESADA' | 'CANCELADA';

export interface ItemCotizacion {
  productoNombre: string;
  cantidad: number;
  precioUnitario: number;
  subtotal: number;
}

export interface Cotizacion {
  id: string;
  fechaCreacion: string;
  total: number;
  mensajeCliente: string | null;
  presupuesto: number | null;
  estado: EstadoCotizacion;
  items: ItemCotizacion[];
  clienteNombre?: string | null;
  clienteEmail?: string | null;
  clienteTelefono?: string | null;
}

export interface CotizacionPayload {
  usuarioId: string;
  mensajeCliente: string | null;
  presupuesto: number | null;
  items: { productoId: string; cantidad: number }[];
}
