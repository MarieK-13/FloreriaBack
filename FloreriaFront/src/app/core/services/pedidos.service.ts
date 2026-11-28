import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { API_BASE_URL } from '../api/api.config';
import {
  CheckoutPayload,
  EstadoPedido,
  HistorialPedido,
  Pedido,
  ReportePagoPayload,
} from '../../shared/models/pedido.model';

@Injectable({ providedIn: 'root' })
export class PedidosService {
  private readonly http = inject(HttpClient);
  private readonly url = `${API_BASE_URL}/pedidos`;

  crearMiPedido(payload: CheckoutPayload): Observable<Pedido> {
    return this.http.post<Pedido>(`${this.url}/mis-pedidos`, payload);
  }

  obtenerMisPedidos(): Observable<Pedido[]> {
    return this.http.get<Pedido[]>(`${this.url}/mis-pedidos`);
  }

  buscar(id: string): Observable<Pedido> {
    return this.http.get<Pedido>(`${this.url}/${id}`);
  }

  historial(id: string): Observable<HistorialPedido[]> {
    return this.http.get<HistorialPedido[]>(`${this.url}/${id}/historial`);
  }

  reportarPago(id: string, payload: ReportePagoPayload): Observable<Pedido> {
    return this.http.post<Pedido>(`${this.url}/${id}/pago`, payload);
  }

  cancelar(id: string): Observable<Pedido> {
    return this.http.post<Pedido>(`${this.url}/${id}/cancelar`, {});
  }

  listarTodos(): Observable<Pedido[]> {
    return this.http.get<Pedido[]>(this.url);
  }

  cambiarEstado(
    id: string,
    nuevoEstado: EstadoPedido,
    extra: { codigo?: string; motivo?: string } = {},
  ): Observable<Pedido> {
    let params = new HttpParams().set('nuevoEstado', nuevoEstado);
    if (extra.codigo?.trim()) params = params.set('codigo', extra.codigo.trim());
    if (extra.motivo?.trim()) params = params.set('motivo', extra.motivo.trim());
    return this.http.patch<Pedido>(`${this.url}/${id}/estado`, null, { params });
  }
}
