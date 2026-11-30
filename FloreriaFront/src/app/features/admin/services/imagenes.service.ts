import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { map, Observable, switchMap } from 'rxjs';
import { API_BASE_URL } from '../../../core/api/api.config';

interface FirmaSubida {
  cloudName: string;
  apiKey: string;
  timestamp: number;
  folder: string;
  allowedFormats: string;
  signature: string;
}

export const TAMANO_MAXIMO_IMAGEN = 5 * 1024 * 1024;
export const TIPOS_IMAGEN = ['image/jpeg', 'image/png', 'image/webp'];

export function validarImagen(archivo: File): string | null {
  if (!TIPOS_IMAGEN.includes(archivo.type)) return 'Elige una imagen JPG, PNG o WebP.';
  if (archivo.size > TAMANO_MAXIMO_IMAGEN) return 'La imagen pesa más de 5 MB. Elige una más liviana.';
  return null;
}

@Injectable({ providedIn: 'root' })
export class ImagenesService {
  private readonly http = inject(HttpClient);

  subir(archivo: File): Observable<string> {
    return this.http.post<FirmaSubida>(`${API_BASE_URL}/imagenes/firma`, {}).pipe(
      switchMap((firma) => {
        const datos = new FormData();
        datos.append('file', archivo);
        datos.append('api_key', firma.apiKey);
        datos.append('timestamp', String(firma.timestamp));
        datos.append('folder', firma.folder);
        datos.append('allowed_formats', firma.allowedFormats);
        datos.append('signature', firma.signature);
        return this.http.post<{ secure_url: string }>(
          `https://api.cloudinary.com/v1_1/${firma.cloudName}/image/upload`,
          datos,
        );
      }),
      map((respuesta) => respuesta.secure_url),
    );
  }
}
