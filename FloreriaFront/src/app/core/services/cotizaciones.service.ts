import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { API_BASE_URL } from '../api/api.config';
import { Cotizacion, CotizacionPayload } from '../../shared/models/cotizacion.model';

@Injectable({ providedIn: 'root' })
export class CotizacionesService {
  private readonly http = inject(HttpClient);
  private readonly url = `${API_BASE_URL}/cotizaciones`;

  crear(payload: CotizacionPayload): Observable<Cotizacion> {
    return this.http.post<Cotizacion>(this.url, payload);
  }

  listarTodas(): Observable<Cotizacion[]> {
    return this.http.get<Cotizacion[]>(this.url);
  }

  listarDelUsuario(usuarioId: string): Observable<Cotizacion[]> {
    return this.http.get<Cotizacion[]>(`${this.url}/usuario/${usuarioId}`);
  }
}
