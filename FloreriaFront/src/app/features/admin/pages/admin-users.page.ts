import { Component, computed, effect, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { AuthService } from '../../../core/services/auth.service';
import { KpiCard } from '../../../shared/components/dashboard/kpi-card';
import { FilterChips, OpcionFiltro } from '../../../shared/components/panel/filter-chips';
import { Modal } from '../../../shared/components/panel/modal';
import { paginar, Pagination } from '../../../shared/components/panel/pagination';
import { SearchField } from '../../../shared/components/panel/search-field';
import { UiIcon } from '../../../shared/components/ui-icon/ui-icon';
import {
  AdminDataService,
  adminApiErrorMessage,
  RolUsuarioAdmin,
  UsuarioAdmin,
} from '../services/admin-data.service';

const USER_ROLES: RolUsuarioAdmin[] = ['CLIENTE', 'OPERARIO', 'ADMINISTRADOR'];

@Component({
  selector: 'app-admin-users-page',
  standalone: true,
  imports: [ReactiveFormsModule, FilterChips, KpiCard, Modal, Pagination, SearchField, UiIcon],
  template: `
    <section class="fs-page fs-enter">
      <header class="fs-head">
        <div>
          <h1>Usuarios y roles</h1>
          <p>Quién entra al panel, con qué permisos y qué clientes tienen cuenta.</p>
        </div>
        <div class="fs-head__actions">
          <button type="button" class="fs-btn" (click)="abrirModal()"><app-ui-icon name="plus" [size]="16" /> Nuevo usuario</button>
        </div>
      </header>

      @if (successMessage()) {
        <p class="fs-alert fs-alert--success" role="status">{{ successMessage() }}</p>
      }
      @if (errorMessage() && !modalAbierto()) {
        <p class="fs-alert fs-alert--error" role="alert">{{ errorMessage() }}</p>
      }

      <div class="fs-metrics">
        <app-kpi-card etiqueta="Equipo" [valor]="contarRol('ADMINISTRADOR') + contarRol('OPERARIO')" [detalle]="contarRol('ADMINISTRADOR') + ' admin · ' + contarRol('OPERARIO') + ' operarios'" icono="users" tonoIcono="success" />
        <app-kpi-card etiqueta="Clientes" [valor]="contarRol('CLIENTE')" detalle="Con cuenta en la tienda" icono="heart" tonoIcono="rose" />
        <app-kpi-card etiqueta="Activos" [valor]="activos()" detalle="Pueden iniciar sesión" icono="check" tonoIcono="info" />
        <app-kpi-card etiqueta="Desactivados" [valor]="users().length - activos()" detalle="Sin acceso" icono="lock" tonoIcono="neutral" />
      </div>

      <div class="fs-toolbar">
        <app-search-field class="fs-toolbar__grow" [(valor)]="searchTerm" placeholder="Buscar por nombre, correo o teléfono…" />
        <select class="fs-select" [value]="filtroEstado()" (change)="filtroEstado.set($any($event.target).value)" aria-label="Filtrar por estado">
          <option value="">Activos y desactivados</option>
          <option value="ACTIVO">Solo activos</option>
          <option value="INACTIVO">Solo desactivados</option>
        </select>
      </div>

      <section class="fs-panel">
        <header class="fs-panel__head">
          <app-filter-chips [opciones]="opcionesRol()" [(seleccion)]="filtroRol" etiqueta="Filtrar por rol" />
          <span class="fs-panel__meta">{{ filteredUsers().length }} cuentas</span>
        </header>

        @if (isLoading()) {
          <div class="fs-state"><span class="fs-spinner"></span>Cargando usuarios…</div>
        } @else if (filteredUsers().length === 0) {
          <div class="fs-state"><strong>Ninguna cuenta coincide con la búsqueda</strong></div>
        } @else {
          <div class="tabla">
            <table class="fs-table">
              <thead>
                <tr>
                  <th>Usuario</th>
                  <th>Teléfono</th>
                  <th>Rol</th>
                  <th>Estado</th>
                  <th class="fs-num">Acceso</th>
                </tr>
              </thead>
              <tbody>
                @for (user of pagina(); track user.id) {
                  <tr>
                    <td>
                      <div class="persona">
                        <span [class]="'avatar avatar--' + user.rol.toLowerCase()">{{ iniciales(user) }}</span>
                        <span>
                          <strong>{{ user.nombre }} {{ user.apellidos ?? '' }}</strong>
                          <small>{{ user.email }}</small>
                        </span>
                      </div>
                    </td>
                    <td>{{ user.telefono || '—' }}</td>
                    <td>
                      @if (user.id === currentUserId()) {
                        <span class="fs-badge fs-badge--success">{{ roleLabel(user.rol) }}</span>
                      } @else {
                        <div class="rol-edit">
                          <select
                            class="fs-select fs-select--sm"
                            [id]="'role-' + user.id"
                            [value]="selectedRole(user)"
                            (change)="changeSelectedRole(user, $event)"
                            [attr.aria-label]="'Rol de ' + user.nombre"
                          >
                            @for (role of roles; track role) {
                              <option [value]="role" [selected]="role === selectedRole(user)">{{ roleLabel(role) }}</option>
                            }
                          </select>
                          @if (selectedRole(user) !== user.rol) {
                            <button type="button" class="fs-btn fs-btn--sm" [disabled]="savingUserId() === user.id" (click)="saveRole(user)">Guardar</button>
                          }
                        </div>
                      }
                    </td>
                    <td>
                      <span [class]="'fs-badge fs-badge--' + (user.activo ? 'success' : 'neutral')">{{ user.activo ? 'Activo' : 'Desactivado' }}</span>
                    </td>
                    <td class="fs-num">
                      <div class="acciones">
                      <button type="button" class="fs-icon-btn" (click)="editar(user)" [attr.aria-label]="'Editar ' + user.nombre">
                        <app-ui-icon name="edit" [size]="16" />
                      </button>
                      @if (user.id === currentUserId()) {
                        <small class="muted">Tu cuenta</small>
                      } @else {
                        <button
                          type="button"
                          class="fs-btn fs-btn--sm"
                          [class.fs-btn--ghost]="!user.activo"
                          [class.fs-btn--danger]="user.activo"
                          [disabled]="savingUserId() === user.id"
                          (click)="toggleUser(user)"
                        >
                          {{ user.activo ? 'Desactivar' : 'Activar' }}
                        </button>
                      }
                      </div>
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
          <app-pagination [total]="filteredUsers().length" [porPagina]="porPagina" [(pagina)]="paginaActual" unidad="cuentas" />
        }
      </section>
    </section>

    <app-modal [abierto]="modalAbierto()" titulo="Nuevo usuario" subtitulo="La persona podrá iniciar sesión con este correo y la contraseña temporal." (cerrar)="cerrarModal()">
      <form id="form-usuario" [formGroup]="form" (ngSubmit)="createUser()" novalidate>
        @if (errorMessage()) {
          <p class="fs-alert fs-alert--error" role="alert">{{ errorMessage() }}</p>
        }
        <fieldset class="fs-form-section">
          <legend>Datos personales</legend>
          <div class="fs-form-grid">
            <label class="fs-field">
              <span>Nombre *</span>
              <input formControlName="nombre" autocomplete="off" />
            </label>
            <label class="fs-field">
              <span>Apellidos</span>
              <input formControlName="apellidos" autocomplete="off" />
            </label>
            <label class="fs-field">
              <span>Teléfono</span>
              <input formControlName="telefono" inputmode="tel" autocomplete="off" />
            </label>
            <label class="fs-field">
              <span>Correo electrónico *</span>
              <input type="email" formControlName="email" autocomplete="off" />
              @if (form.controls.email.invalid && form.controls.email.touched) {
                <small class="fs-field-error">Escribe un correo válido.</small>
              }
            </label>
          </div>
        </fieldset>
        <fieldset class="fs-form-section">
          <legend>Acceso</legend>
          <div class="fs-form-grid">
            <label class="fs-field">
              <span>Contraseña temporal *</span>
              <input type="password" formControlName="contrasena" autocomplete="new-password" />
              <small>Mínimo 6 caracteres. Pídele que la cambie al entrar.</small>
            </label>
            <div class="fs-field">
              <span>Rol *</span>
              <div class="fs-check-chips" role="radiogroup" aria-label="Rol">
                @for (role of roles; track role) {
                  <label><input type="radio" formControlName="rol" [value]="role" /> {{ roleLabel(role) }}</label>
                }
              </div>
            </div>
          </div>
        </fieldset>
      </form>
      <ng-container modal-pie>
        <button type="button" class="fs-btn fs-btn--ghost" (click)="cerrarModal()">Cancelar</button>
        <button type="submit" form="form-usuario" class="fs-btn" [disabled]="isSaving()">{{ isSaving() ? 'Creando…' : 'Crear usuario' }}</button>
      </ng-container>
    </app-modal>

    <app-modal
      [abierto]="!!editando()"
      titulo="Editar usuario"
      [subtitulo]="editando()?.id === currentUserId() ? 'Es tu cuenta: puedes cambiar tu nombre y correo, pero no tu rol.' : 'Si cambias el correo, la persona tendrá que volver a iniciar sesión con el nuevo.'"
      (cerrar)="cerrarEdicion()"
    >
      <form id="form-edicion" [formGroup]="formEdicion" (ngSubmit)="guardarEdicion()" novalidate>
        @if (errorEdicion()) {
          <p class="fs-alert fs-alert--error" role="alert">{{ errorEdicion() }}</p>
        }
        <div class="fs-form-grid">
          <label class="fs-field">
            <span>Nombre *</span>
            <input formControlName="nombre" autocomplete="off" />
            @if (formEdicion.controls.nombre.invalid && formEdicion.controls.nombre.touched) {
              <small class="fs-field-error">Escribe un nombre.</small>
            }
          </label>
          <label class="fs-field">
            <span>Correo electrónico *</span>
            <input type="email" formControlName="email" autocomplete="off" />
            @if (formEdicion.controls.email.invalid && formEdicion.controls.email.touched) {
              <small class="fs-field-error">Escribe un correo válido.</small>
            }
          </label>
          <div class="fs-field fs-span-all">
            <span>Rol *</span>
            <div class="fs-check-chips" role="radiogroup" aria-label="Rol">
              @for (role of roles; track role) {
                <label><input type="radio" formControlName="rol" [value]="role" /> {{ roleLabel(role) }}</label>
              }
            </div>
            <small>La contraseña no se cambia aquí: cada persona la recupera con el código que llega a su correo.</small>
          </div>
        </div>
      </form>
      <ng-container modal-pie>
        <button type="button" class="fs-btn fs-btn--ghost" (click)="cerrarEdicion()">Cancelar</button>
        <button type="submit" form="form-edicion" class="fs-btn" [disabled]="isSaving()">{{ isSaving() ? 'Guardando…' : 'Guardar cambios' }}</button>
      </ng-container>
    </app-modal>
  `,
  styleUrl: './admin-users.page.scss',
})
export class AdminUsersPage {
  private readonly api = inject(AdminDataService);
  private readonly auth = inject(AuthService);
  private readonly fb = inject(NonNullableFormBuilder);
  protected readonly users = signal<UsuarioAdmin[]>([]);
  protected readonly modalAbierto = signal(false);
  protected readonly filtroRol = signal<'TODOS' | 'EQUIPO' | RolUsuarioAdmin>('TODOS');
  protected readonly filtroEstado = signal<'' | 'ACTIVO' | 'INACTIVO'>('');
  protected readonly porPagina = 10;
  protected readonly paginaActual = signal(1);

  protected readonly roles = USER_ROLES;
  protected readonly selectedRoles = signal<Record<string, RolUsuarioAdmin>>({});
  protected readonly isLoading = signal(true);
  protected readonly isSaving = signal(false);
  protected readonly savingUserId = signal<string | null>(null);
  protected readonly errorMessage = signal('');
  protected readonly successMessage = signal('');
  protected readonly searchTerm = signal('');
  protected readonly currentUserId = computed(() => this.auth.user()?.id ?? '');
  private readonly buscados = computed(() => {
    const query = this.searchTerm().trim().toLocaleLowerCase();
    return this.users().filter(
      (user) =>
        (!this.filtroEstado() || user.activo === (this.filtroEstado() === 'ACTIVO')) &&
        (!query || `${user.nombre} ${user.apellidos ?? ''} ${user.email} ${user.telefono ?? ''}`.toLocaleLowerCase().includes(query)),
    );
  });
  protected readonly filteredUsers = computed(() =>
    this.buscados().filter((u) => this.coincideRol(u, this.filtroRol())),
  );
  protected readonly pagina = computed(() => paginar(this.filteredUsers(), this.paginaActual(), this.porPagina));
  protected readonly activos = computed(() => this.users().filter((u) => u.activo).length);
  protected readonly opcionesRol = computed<OpcionFiltro[]>(() => {
    const cuenta = (rol: 'TODOS' | 'EQUIPO' | RolUsuarioAdmin) => this.buscados().filter((u) => this.coincideRol(u, rol)).length;
    return [
      { valor: 'TODOS', etiqueta: 'Todos', cantidad: cuenta('TODOS') },
      { valor: 'EQUIPO', etiqueta: 'Equipo', cantidad: cuenta('EQUIPO'), tono: 'success' },
      { valor: 'CLIENTE', etiqueta: 'Clientes', cantidad: cuenta('CLIENTE'), tono: 'rose' },
    ];
  });

  protected readonly form = this.fb.group({
    nombre: ['', [Validators.required, Validators.maxLength(100)]],
    apellidos: ['', Validators.maxLength(100)],
    telefono: ['', Validators.maxLength(20)],
    email: ['', [Validators.required, Validators.email, Validators.maxLength(150)]],
    contrasena: ['', [Validators.required, Validators.minLength(6), Validators.maxLength(72)]],
    rol: ['CLIENTE' as RolUsuarioAdmin, Validators.required],
  });

  protected readonly editando = signal<UsuarioAdmin | null>(null);
  protected readonly errorEdicion = signal('');
  protected readonly formEdicion = this.fb.group({
    nombre: ['', [Validators.required, Validators.maxLength(100)]],
    email: ['', [Validators.required, Validators.email, Validators.maxLength(150)]],
    rol: ['CLIENTE' as RolUsuarioAdmin, Validators.required],
  });

  constructor() {
    this.loadUsers();
    effect(() => {
      this.searchTerm();
      this.filtroRol();
      this.filtroEstado();
      this.paginaActual.set(1);
    });
  }

  protected contarRol(rol: RolUsuarioAdmin): number {
    return this.users().filter((u) => u.rol === rol).length;
  }

  protected iniciales(user: UsuarioAdmin): string {
    return `${user.nombre[0] ?? ''}${user.apellidos?.[0] ?? ''}`.toLocaleUpperCase();
  }

  protected abrirModal(): void {
    this.errorMessage.set('');
    this.successMessage.set('');
    this.modalAbierto.set(true);
  }

  protected cerrarModal(): void {
    this.modalAbierto.set(false);
    this.errorMessage.set('');
  }

  private coincideRol(user: UsuarioAdmin, rol: 'TODOS' | 'EQUIPO' | RolUsuarioAdmin): boolean {
    if (rol === 'TODOS') return true;
    if (rol === 'EQUIPO') return user.rol !== 'CLIENTE';
    return user.rol === rol;
  }

  protected roleLabel(role: RolUsuarioAdmin): string {
    const labels: Record<RolUsuarioAdmin, string> = {
      ADMINISTRADOR: 'Administrador',
      OPERARIO: 'Operario',
      CLIENTE: 'Cliente',
    };
    return labels[role];
  }

  protected selectedRole(user: UsuarioAdmin): RolUsuarioAdmin {
    return this.selectedRoles()[user.id] ?? user.rol;
  }

  protected changeSelectedRole(user: UsuarioAdmin, event: Event): void {
    const role = (event.target as HTMLSelectElement).value;
    if (USER_ROLES.some((knownRole) => knownRole === role)) {
      this.selectedRoles.update((roles) => ({ ...roles, [user.id]: role as RolUsuarioAdmin }));
    }
  }

  protected createUser(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const value = this.form.getRawValue();
    this.isSaving.set(true);
    this.errorMessage.set('');
    this.successMessage.set('');
    this.api
      .createUser({
        ...value,
        nombre: value.nombre.trim(),
        apellidos: value.apellidos.trim(),
        telefono: value.telefono.trim(),
        email: value.email.trim(),
      })
      .subscribe({
        next: () => {
          this.isSaving.set(false);
          this.modalAbierto.set(false);
          this.successMessage.set('Usuario creado.');
          this.form.reset({
            nombre: '',
            apellidos: '',
            telefono: '',
            email: '',
            contrasena: '',
            rol: 'CLIENTE',
          });
          this.loadUsers();
        },
        error: (error: unknown) => {
          this.isSaving.set(false);
          this.errorMessage.set(
            adminApiErrorMessage(error, 'No se pudo crear el usuario. Revisa los datos.'),
          );
        },
      });
  }

  protected saveRole(user: UsuarioAdmin): void {
    const role = this.selectedRole(user);
    if (user.id === this.currentUserId() || role === user.rol) {
      return;
    }
    const activeAdmins = this.users().filter(
      (current) => current.rol === 'ADMINISTRADOR' && current.activo,
    ).length;
    if (
      user.rol === 'ADMINISTRADOR' &&
      user.activo &&
      role !== 'ADMINISTRADOR' &&
      activeAdmins <= 1
    ) {
      this.errorMessage.set('No se puede quitar el rol del único administrador activo.');
      return;
    }

    this.savingUserId.set(user.id);
    this.errorMessage.set('');
    this.successMessage.set('');
    this.api
      .updateUser(user.id, {
        nombre: user.nombre,
        email: user.email,
        rol: role,
        contrasena: '',
      })
      .subscribe({
        next: (updatedUser) => {
          this.users.update((users) =>
            users.map((current) => (current.id === updatedUser.id ? updatedUser : current)),
          );
          this.selectedRoles.update((roles) => {
            const updated = { ...roles };
            delete updated[user.id];
            return updated;
          });
          this.savingUserId.set(null);
          this.successMessage.set('Rol actualizado.');
        },
        error: (error: unknown) => {
          this.savingUserId.set(null);
          this.errorMessage.set(
            adminApiErrorMessage(error, 'No se pudo actualizar el rol del usuario.'),
          );
        },
      });
  }

  protected editar(user: UsuarioAdmin): void {
    this.successMessage.set('');
    this.errorEdicion.set('');
    this.formEdicion.reset({ nombre: user.nombre, email: user.email, rol: user.rol });
    if (user.id === this.currentUserId()) {
      this.formEdicion.controls.rol.disable();
    } else {
      this.formEdicion.controls.rol.enable();
    }
    this.editando.set(user);
  }

  protected cerrarEdicion(): void {
    this.editando.set(null);
    this.errorEdicion.set('');
  }

  protected guardarEdicion(): void {
    const user = this.editando();
    if (!user) return;
    if (this.formEdicion.invalid) {
      this.formEdicion.markAllAsTouched();
      return;
    }
    const valores = this.formEdicion.getRawValue();
    const adminsActivos = this.users().filter((u) => u.rol === 'ADMINISTRADOR' && u.activo).length;
    if (user.rol === 'ADMINISTRADOR' && user.activo && valores.rol !== 'ADMINISTRADOR' && adminsActivos <= 1) {
      this.errorEdicion.set('No se puede quitar el rol del único administrador activo.');
      return;
    }
    const email = valores.email.trim().toLowerCase();
    const esMiCuenta = user.id === this.currentUserId();
    this.isSaving.set(true);
    this.errorEdicion.set('');
    this.api.updateUser(user.id, { nombre: valores.nombre.trim(), email, rol: valores.rol, contrasena: '' }).subscribe({
      next: (actualizado) => {
        this.isSaving.set(false);
        this.editando.set(null);
        this.users.update((lista) => lista.map((u) => (u.id === actualizado.id ? actualizado : u)));
        if (esMiCuenta && email !== user.email.toLowerCase()) {
          this.auth.logout('/ingresar');
          return;
        }
        if (esMiCuenta) this.auth.updateSessionName(actualizado.nombre);
        this.successMessage.set('Datos del usuario actualizados.');
      },
      error: (error: unknown) => {
        this.isSaving.set(false);
        this.errorEdicion.set(adminApiErrorMessage(error, 'No se pudieron guardar los cambios.'));
      },
    });
  }

  protected toggleUser(user: UsuarioAdmin): void {
    if (user.id === this.currentUserId()) {
      return;
    }
    const activeAdmins = this.users().filter(
      (current) => current.rol === 'ADMINISTRADOR' && current.activo,
    ).length;
    if (user.activo && user.rol === 'ADMINISTRADOR' && activeAdmins <= 1) {
      this.errorMessage.set('No se puede desactivar al único administrador activo.');
      return;
    }
    const action = user.activo ? 'desactivar' : 'activar';
    if (
      !window.confirm(
        `¿${action[0].toLocaleUpperCase()}${action.slice(1)} la cuenta de ${user.nombre}?`,
      )
    ) {
      return;
    }

    this.savingUserId.set(user.id);
    this.errorMessage.set('');
    this.successMessage.set('');
    this.api.setUserActive(user.id, !user.activo).subscribe({
      next: (updatedUser) => {
        this.users.update((users) =>
          users.map((current) => (current.id === updatedUser.id ? updatedUser : current)),
        );
        this.savingUserId.set(null);
        this.successMessage.set(`Cuenta ${updatedUser.activo ? 'activada' : 'desactivada'}.`);
      },
      error: (error: unknown) => {
        this.savingUserId.set(null);
        this.errorMessage.set(
          adminApiErrorMessage(error, 'No se pudo cambiar el acceso del usuario.'),
        );
      },
    });
  }

  private loadUsers(): void {
    this.isLoading.set(true);
    this.errorMessage.set('');
    this.api.listUsers().subscribe({
      next: (users) => {
        this.users.set(users);
        this.isLoading.set(false);
      },
      error: (error: unknown) => {
        this.errorMessage.set(adminApiErrorMessage(error, 'No se pudieron cargar los usuarios.'));
        this.isLoading.set(false);
      },
    });
  }
}
