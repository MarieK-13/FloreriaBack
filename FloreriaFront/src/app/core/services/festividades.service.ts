import { HttpClient, HttpContext, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { API_BASE_URL } from '../api/api.config';
import { SILENT_ERRORS } from '../errors/app-error';
import { Festividad, FestividadPayload } from '../../shared/models/festividad.model';

@Injectable({ providedIn: 'root' })
export class FestividadesService {
  private readonly http = inject(HttpClient);
  private readonly url = `${API_BASE_URL}/festividades`;

  proximas(limite = 3): Observable<Festividad[]> {
    return this.http.get<Festividad[]>(`${this.url}/proximas`, {
      params: new HttpParams().set('limite', limite),
      context: new HttpContext().set(SILENT_ERRORS, true),
    });
  }

  listar(): Observable<Festividad[]> {
    return this.http.get<Festividad[]>(this.url);
  }

  guardar(id: string | null, payload: FestividadPayload): Observable<Festividad> {
    return id ? this.http.put<Festividad>(`${this.url}/${id}`, payload) : this.http.post<Festividad>(this.url, payload);
  }

  eliminar(id: string): Observable<void> {
    return this.http.delete<void>(`${this.url}/${id}`);
  }
}
