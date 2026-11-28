import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { API_BASE_URL } from '../../../core/api/api.config';
import { EstadoPedido, FranjaHoraria } from '../../../shared/models/pedido.model';
import { Festividad } from '../../../shared/models/festividad.model';
import { InventarioResumen } from './inventario.service';

export interface RecojoHoy {
  pedidoId: string;
  franjaHoraria: FranjaHoraria | null;
  nombreRecoge: string | null;
  estado: EstadoPedido;
  total: number;
}

export interface PedidoReciente {
  pedidoId: string;
  fechaPedido: string;
  cliente: string;
  estado: EstadoPedido;
  total: number;
}

export interface DashboardOperativo {
  fecha: string;
  pedidosHoy: Partial<Record<EstadoPedido, number>>;
  pagosPorValidar: number;
  porPreparar: number;
  personalizadosPendientes: number;
  recojosHoy: RecojoHoy[];
  recojosManana: number;
  stock: InventarioResumen;
  proximasFechas: Festividad[];
  ultimosPedidos: PedidoReciente[];
}

export interface PeriodoVentas {
  ingresos: number;
  pedidos: number;
  ticketPromedio: number;
  variacionPct: number | null;
}

export interface DashboardFinanciero {
  moneda: string;
  zonaHoraria: string;
  hoy: PeriodoVentas;
  semana: PeriodoVentas;
  mes: PeriodoVentas;
  anio: PeriodoVentas;
  serieUltimos30Dias: { fecha: string; ingresos: number; pedidos: number }[];
  ventasPorMes: { mes: string; ingresos: number; pedidos: number }[];
  masVendidosMes: { productoId: string; nombre: string; unidades: number; ingresos: number }[];
  categoriaMasVendidaMes: { categoriaId: string; nombre: string; ingresos: number; porcentaje: number } | null;
  clientesActivos: number;
  clientesNuevosMes: number;
  rentabilidadMes: Rentabilidad;
}

export interface Rentabilidad {
  ventas: number;
  compras: number;
  ganancia: number;
  margenPct: number | null;
  comprasMesAnterior: number;
}

@Injectable({ providedIn: 'root' })
export class DashboardService {
  private readonly http = inject(HttpClient);
  private readonly url = `${API_BASE_URL}/dashboard`;

  operativo(): Observable<DashboardOperativo> {
    return this.http.get<DashboardOperativo>(`${this.url}/operativo`);
  }

  financiero(): Observable<DashboardFinanciero> {
    return this.http.get<DashboardFinanciero>(`${this.url}/financiero`);
  }
}
