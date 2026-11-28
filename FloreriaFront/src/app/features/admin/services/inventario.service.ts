import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { API_BASE_URL } from '../../../core/api/api.config';

export type EstadoStock = 'AGOTADO' | 'BAJO' | 'OK';
export type TipoMovimiento = 'ENTRADA' | 'SALIDA_VENTA' | 'ENTRADA_CANCELACION' | 'AJUSTE' | 'MERMA';
export type MotivoAjuste = 'CONTEO' | 'MERMA' | 'DANIO' | 'VENCIDO';

export interface InventarioItem {
  productoId: string;
  nombre: string;
  categoriaNombre: string | null;
  imagenUrl: string | null;
  stock: number;
  stockMinimo: number;
  estado: EstadoStock;
}

export interface InventarioResumen {
  totalProductos: number;
  enStock: number;
  stockBajo: number;
  agotados: number;
  criticos: InventarioItem[];
}

export interface MovimientoInventario {
  id: string;
  productoId: string;
  productoNombre: string;
  tipo: TipoMovimiento;
  cantidad: number;
  stockAntes: number;
  stockDespues: number;
  proveedor: string | null;
  costoUnitario: number | null;
  costoTotal: number | null;
  nota: string | null;
  pedidoId: string | null;
  usuarioNombre: string;
  fecha: string;
}

export const TIPO_MOVIMIENTO_LABEL: Record<TipoMovimiento, string> = {
  ENTRADA: 'Reposición',
  SALIDA_VENTA: 'Venta',
  ENTRADA_CANCELACION: 'Cancelación',
  AJUSTE: 'Ajuste',
  MERMA: 'Merma',
};

@Injectable({ providedIn: 'root' })
export class InventarioService {
  private readonly http = inject(HttpClient);
  private readonly url = `${API_BASE_URL}/inventario`;

  resumen(): Observable<InventarioResumen> {
    return this.http.get<InventarioResumen>(`${this.url}/resumen`);
  }

  listar(): Observable<InventarioItem[]> {
    return this.http.get<InventarioItem[]>(this.url);
  }

  movimientos(productoId?: string): Observable<MovimientoInventario[]> {
    const params = productoId ? new HttpParams().set('productoId', productoId) : undefined;
    return this.http.get<MovimientoInventario[]>(`${this.url}/movimientos`, { params });
  }

  registrarEntrada(payload: {
    productoId: string;
    cantidad: number;
    proveedor?: string;
    costoTotal?: number | null;
    nota?: string;
  }): Observable<MovimientoInventario> {
    return this.http.post<MovimientoInventario>(`${this.url}/entradas`, payload);
  }

  registrarAjuste(payload: {
    productoId: string;
    nuevoStock: number;
    motivo: MotivoAjuste;
    nota: string;
  }): Observable<MovimientoInventario> {
    return this.http.post<MovimientoInventario>(`${this.url}/ajustes`, payload);
  }
}
