import { HttpClient, HttpContext } from '@angular/common/http';
import { effect, inject, Injectable, signal } from '@angular/core';
import { API_BASE_URL } from '../api/api.config';
import { SILENT_ERRORS } from '../errors/app-error';
import { AuthService } from './auth.service';

export interface Notificacion {
  id: string;
  titulo: string;
  mensaje: string;
  pedidoId: string | null;
  leida: boolean;
  fecha: string;
}

const INTERVALO_MS = 45000;

@Injectable({ providedIn: 'root' })
export class NotificacionesService {
  private readonly http = inject(HttpClient);
  private readonly auth = inject(AuthService);
  private readonly url = `${API_BASE_URL}/notificaciones`;
  private readonly silencioso = { context: new HttpContext().set(SILENT_ERRORS, true) };

  readonly noLeidas = signal(0);
  readonly lista = signal<Notificacion[]>([]);
  readonly cargando = signal(false);

  constructor() {
    effect((onCleanup) => {
      if (!this.auth.isLoggedIn()) {
        this.noLeidas.set(0);
        this.lista.set([]);
        return;
      }
      this.actualizarContador();
      const timer = setInterval(() => this.actualizarContador(), INTERVALO_MS);
      onCleanup(() => clearInterval(timer));
    });
  }

  actualizarContador(): void {
    this.http.get<{ cantidad: number }>(`${this.url}/no-leidas`, this.silencioso).subscribe({
      next: ({ cantidad }) => this.noLeidas.set(cantidad),
      error: () => undefined,
    });
  }

  cargarLista(): void {
    this.cargando.set(true);
    this.http.get<Notificacion[]>(this.url, this.silencioso).subscribe({
      next: (lista) => {
        this.lista.set(lista);
        this.cargando.set(false);
      },
      error: () => this.cargando.set(false),
    });
  }

  marcarLeida(notificacion: Notificacion): void {
    if (notificacion.leida) return;
    this.lista.update((lista) => lista.map((n) => (n.id === notificacion.id ? { ...n, leida: true } : n)));
    this.noLeidas.update((n) => Math.max(0, n - 1));
    this.http.patch(`${this.url}/${notificacion.id}/leida`, null, this.silencioso).subscribe({ error: () => undefined });
  }

  marcarTodas(): void {
    this.lista.update((lista) => lista.map((n) => ({ ...n, leida: true })));
    this.noLeidas.set(0);
    this.http.patch(`${this.url}/leer-todas`, null, this.silencioso).subscribe({ error: () => undefined });
  }
}
