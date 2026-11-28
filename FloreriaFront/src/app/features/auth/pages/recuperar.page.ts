import { Component, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { API_BASE_URL } from '../../../core/api/api.config';
import { traducirError } from '../../../core/errors/app-error';
import { ToastService } from '../../../shared/components/toast-notification/service/toast.service';

type Paso = 'correo' | 'codigo';

@Component({
  selector: 'app-recuperar-page',
  imports: [ReactiveFormsModule, RouterLink],
  template: `
    <section class="auth-viewport">
      <div class="auth-boutique-card auth-animate-in">
        <aside class="auth-visual-pane" aria-hidden="true">
          <span class="visual-kicker">✿ FloriaSmart</span>
          <div class="visual-frame"><img src="/images/ramo-girasoles.svg" alt="" /></div>
          <p class="visual-caption">Recupera tu acceso en dos pasos.</p>
        </aside>

        <div class="auth-form-pane">
          <header class="auth-header">
            <span class="kicker">Paso {{ paso() === 'correo' ? 1 : 2 }} de 2</span>
            <h1>{{ paso() === 'correo' ? 'Recuperar contraseña' : 'Crea una nueva contraseña' }}</h1>
            <p class="auth-subtitle">
              @if (paso() === 'correo') {
                Te enviaremos un código de 6 dígitos a tu correo.
              } @else {
                Escribe el código que enviamos a <strong>{{ correo() }}</strong>. Vence en 15 minutos.
              }
            </p>
          </header>

          @if (error()) {
            <p class="auth-alert auth-alert--error" role="alert">{{ error() }}</p>
          }

          @if (paso() === 'correo') {
            <form [formGroup]="correoForm" (ngSubmit)="enviarCodigo()" class="auth-form" novalidate>
              <div class="field">
                <label for="rec-email">Correo electrónico</label>
                <input id="rec-email" class="control" type="email" formControlName="email" autocomplete="email" />
              </div>
              <button class="btn-primary-pill" type="submit" [disabled]="cargando() || correoForm.invalid">
                {{ cargando() ? 'Enviando…' : 'Enviar código' }}
              </button>
            </form>
          } @else {
            <form [formGroup]="codigoForm" (ngSubmit)="restablecer()" class="auth-form" novalidate>
              <div class="field">
                <label for="rec-codigo">Código</label>
                <input id="rec-codigo" class="control" inputmode="numeric" maxlength="6" formControlName="codigo" autocomplete="one-time-code" />
                @if (campo('codigo'); as msg) { <span class="field-error">{{ msg }}</span> }
              </div>
              <div class="field">
                <label for="rec-pass">Nueva contraseña</label>
                <input id="rec-pass" class="control" type="password" formControlName="nuevaContrasena" autocomplete="new-password" />
                @if (campo('nuevaContrasena'); as msg) { <span class="field-error">{{ msg }}</span> }
              </div>
              <div class="field">
                <label for="rec-conf">Confirmar contraseña</label>
                <input id="rec-conf" class="control" type="password" formControlName="confirmacion" autocomplete="new-password" />
                @if (noCoinciden()) { <span class="field-error">Las contraseñas no coinciden.</span> }
              </div>
              <button class="btn-primary-pill" type="submit" [disabled]="cargando() || codigoForm.invalid || noCoinciden()">
                {{ cargando() ? 'Guardando…' : 'Cambiar contraseña' }}
              </button>
              <button type="button" class="link-subtle" (click)="volver()">Usar otro correo o reenviar código</button>
            </form>
          }

          <p class="auth-switch"><a routerLink="/ingresar">← Volver a iniciar sesión</a></p>
        </div>
      </div>
    </section>
  `,
  styleUrl: './auth-page.scss',
})
export class RecuperarPage {
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);
  private readonly toast = inject(ToastService);
  private readonly fb = inject(NonNullableFormBuilder);

  protected readonly paso = signal<Paso>('correo');
  protected readonly correo = signal('');
  protected readonly cargando = signal(false);
  protected readonly error = signal<string | null>(null);
  private readonly erroresCampo = signal<Record<string, string>>({});

  protected readonly correoForm = this.fb.group({ email: ['', [Validators.required, Validators.email]] });
  protected readonly codigoForm = this.fb.group({
    codigo: ['', [Validators.required, Validators.pattern(/^\d{6}$/)]],
    nuevaContrasena: ['', [Validators.required, Validators.minLength(6), Validators.maxLength(72)]],
    confirmacion: ['', Validators.required],
  });

  protected noCoinciden(): boolean {
    const { nuevaContrasena, confirmacion } = this.codigoForm.getRawValue();
    return confirmacion.length > 0 && nuevaContrasena !== confirmacion;
  }

  protected campo(nombre: 'codigo' | 'nuevaContrasena'): string | null {
    const control = this.codigoForm.controls[nombre];
    if (this.erroresCampo()[nombre]) return this.erroresCampo()[nombre];
    if (!control.touched || control.valid) return null;
    if (nombre === 'codigo') return 'El código tiene 6 dígitos.';
    return 'Usa entre 6 y 72 caracteres.';
  }

  protected enviarCodigo(): void {
    const email = this.correoForm.getRawValue().email.trim().toLowerCase();
    this.cargando.set(true);
    this.error.set(null);
    this.http.post(`${API_BASE_URL}/auth/recuperar`, { email }).subscribe({
      next: () => {
        this.correo.set(email);
        this.paso.set('codigo');
        this.cargando.set(false);
      },
      error: (err) => {
        this.error.set(traducirError(err).mensaje);
        this.cargando.set(false);
      },
    });
  }

  protected restablecer(): void {
    this.cargando.set(true);
    this.error.set(null);
    this.erroresCampo.set({});
    this.http.post(`${API_BASE_URL}/auth/restablecer`, { email: this.correo(), ...this.codigoForm.getRawValue() }).subscribe({
      next: () => {
        this.toast.mostrar('Contraseña actualizada', 'Ya puedes iniciar sesión', 'success');
        void this.router.navigate(['/ingresar']);
      },
      error: (err) => {
        const e = traducirError(err);
        this.erroresCampo.set(e.errores ?? {});
        this.error.set(e.mensaje);
        this.cargando.set(false);
      },
    });
  }

  protected volver(): void {
    this.paso.set('correo');
    this.codigoForm.reset();
    this.error.set(null);
  }
}
