import { DatePipe } from '@angular/common';
import { Component, ElementRef, HostListener, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { Notificacion, NotificacionesService } from '../../../core/services/notificaciones.service';

@Component({
  selector: 'app-notification-bell',
  imports: [DatePipe],
  template: `
    <button
      type="button"
      class="bell"
      [attr.aria-expanded]="abierto()"
      [attr.aria-label]="'Notificaciones: ' + servicio.noLeidas() + ' sin leer'"
      (click)="alternar()"
    >
      <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
        <path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" />
        <path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" />
      </svg>
      @if (servicio.noLeidas() > 0) {
        <span class="count">{{ servicio.noLeidas() > 9 ? '9+' : servicio.noLeidas() }}</span>
      }
    </button>

    @if (abierto()) {
      <div class="panel" role="dialog" aria-label="Notificaciones">
        <header>
          <strong>Notificaciones</strong>
          @if (servicio.noLeidas() > 0) {
            <button type="button" (click)="servicio.marcarTodas()">Marcar todo como leído</button>
          }
        </header>
        @if (servicio.cargando() && servicio.lista().length === 0) {
          <p class="empty">Cargando…</p>
        } @else if (servicio.lista().length === 0) {
          <p class="empty">No tienes notificaciones.</p>
        } @else {
          <ul>
            @for (n of servicio.lista(); track n.id) {
              <li>
                <button type="button" [class.unread]="!n.leida" (click)="abrir(n)">
                  <strong>{{ n.titulo }}</strong>
                  <span>{{ n.mensaje }}</span>
                  <small>{{ n.fecha | date: 'd MMM, HH:mm' }}</small>
                </button>
              </li>
            }
          </ul>
        }
      </div>
    }
  `,
  styleUrl: './notification-bell.scss',
})
export class NotificationBell {
  protected readonly servicio = inject(NotificacionesService);
  private readonly router = inject(Router);
  private readonly host = inject(ElementRef<HTMLElement>);
  protected readonly abierto = signal(false);

  @HostListener('document:click', ['$event'])
  protected cerrarAlHacerClicFuera(event: MouseEvent): void {
    if (this.abierto() && !this.host.nativeElement.contains(event.target as Node)) {
      this.abierto.set(false);
    }
  }

  @HostListener('document:keydown.escape')
  protected cerrarConEscape(): void {
    this.abierto.set(false);
  }

  protected alternar(): void {
    this.abierto.update((v) => !v);
    if (this.abierto()) this.servicio.cargarLista();
  }

  protected abrir(n: Notificacion): void {
    this.servicio.marcarLeida(n);
    this.abierto.set(false);
    if (n.pedidoId) void this.router.navigate(['/mis-pedidos', n.pedidoId]);
  }
}
