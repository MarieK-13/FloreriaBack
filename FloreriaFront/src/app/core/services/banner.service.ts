import { HttpClient } from '@angular/common/http';
import { inject, Injectable, signal } from '@angular/core';
import { catchError, of } from 'rxjs';
import { API_BASE_URL } from '../api/api.config';
import { Banner } from '../../shared/models/banner.model';

@Injectable({
  providedIn: 'root',
})
export class BannerService {
  private readonly http = inject(HttpClient);
  private readonly _banners = signal<Banner[]>([]);

  readonly bannersActivos = this._banners.asReadonly();

  cargarBannersActivos(): void {
    this.http
      .get<Banner[]>(`${API_BASE_URL}/banners`, { params: { activos: 'true' } })
      .pipe(catchError(() => of([])))
      .subscribe((banners) => {
        this._banners.set(banners);
      });
  }
}
