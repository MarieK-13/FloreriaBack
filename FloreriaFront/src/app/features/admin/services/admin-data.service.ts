import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { catchError, of } from 'rxjs';
import { API_BASE_URL } from '../../../core/api/api.config';
import { Banner } from '../../../shared/models/banner.model';
import { CampaignSummary, CatalogColor, CatalogOccasion, TamanoProducto } from '../../../shared/models/product.model';


export type RolUsuarioAdmin = 'ADMINISTRADOR' | 'OPERARIO' | 'CLIENTE';

export interface ComponenteProductoAdmin {
  cantidad: number;
  descripcion: string;
}

export interface ProductoAdmin {
  id: string;
  nombre: string;
  descripcion: string | null;
  precio: number;
  precioReferencia?: number | null;
  descuentoPorcentaje?: number | null;
  tipo?: 'PRODUCTO' | 'PACK';
  destacado?: boolean;
  packsRestantes?: number | null;
  stock: number;
  stockMinimo?: number | null;
  disponible: boolean;
  color: string | null;
  tamano: TamanoProducto | string | null;
  imagenUrl: string | null;
  imagenesGaleria: string[] | null;
  ocasiones: string[] | null;
  componentes: ComponenteProductoAdmin[] | null;
  fechaValidez: string | null;
  categoriaId?: string | null;
  categoriaNombre: string;
}

export interface ProductoAdminPayload {
  nombre: string;
  descripcion: string;
  precio: number;
  precioReferencia: number | null;
  descuentoPorcentaje: number | null;
  tipo: 'PRODUCTO' | 'PACK';
  destacado: boolean;
  stock: number;
  stockMinimo: number;
  color: string | null;
  tamano: TamanoProducto | null;
  imagenUrl: string;
  imagenesGaleria: string[];
  ocasiones: string[];
  componentes: ComponenteProductoAdmin[];
  fechaValidez: string | null;
  categoriaId: string;
}

export interface CategoriaAdmin {
  id: string;
  nombre: string;
  descripcion: string | null;
}

export interface UsuarioAdmin {
  id: string;
  nombre: string;
  apellidos: string | null;
  email: string;
  telefono: string | null;
  distrito: string | null;
  direccion: string | null;
  rol: RolUsuarioAdmin;
  activo: boolean;
}

export interface UsuarioAdminPayload {
  nombre: string;
  email: string;
  rol: RolUsuarioAdmin;
  contrasena: string;
}

export interface UsuarioAdminCreatePayload {
  nombre: string;
  apellidos: string;
  telefono: string;
  email: string;
  contrasena: string;
  rol: RolUsuarioAdmin;
}

export type BannerPayload = Omit<Banner, 'id'>;
export type CampanaPayload = Omit<CampaignSummary, 'id'>;

export function adminApiErrorMessage(error: unknown, fallback: string): string {
  if (!(error instanceof HttpErrorResponse)) {
    return fallback;
  }
  if (error.status === 0) {
    return 'No se pudo conectar con el servidor. Revisa la conexión e inténtalo otra vez.';
  }
  const cuerpo = error.error as { mensaje?: unknown; errores?: Record<string, unknown> } | null;
  const primerError = cuerpo?.errores ? Object.values(cuerpo.errores).find((e) => typeof e === 'string') : undefined;
  if (typeof primerError === 'string' && primerError.trim()) {
    return primerError;
  }
  const message = cuerpo?.mensaje;
  return typeof message === 'string' && message.trim() ? message : fallback;
}

@Injectable({ providedIn: 'root' })
export class AdminDataService {
  private readonly http = inject(HttpClient);

  listProducts() {
    return this.http.get<ProductoAdmin[]>(`${API_BASE_URL}/productos`);
  }

  saveProduct(id: string | null, payload: ProductoAdminPayload) {
    return id
      ? this.http.put<ProductoAdmin>(`${API_BASE_URL}/productos/${id}`, payload)
      : this.http.post<ProductoAdmin>(`${API_BASE_URL}/productos`, payload);
  }

  deleteProduct(id: string) {
    return this.http.delete<void>(`${API_BASE_URL}/productos/${id}`);
  }

  listCategories() {
    return this.http.get<CategoriaAdmin[]>(`${API_BASE_URL}/categorias`);
  }

  listColors() {
    return this.http
      .get<CatalogColor[]>(`${API_BASE_URL}/colores`)
      .pipe(catchError(() => of([])));
  }

  listOccasions() {
    return this.http
      .get<CatalogOccasion[]>(`${API_BASE_URL}/ocasiones`)
      .pipe(catchError(() => of([])));
  }

  saveColor(id: string | null, payload: Omit<CatalogColor, 'id'>) {
    return id
      ? this.http.put<CatalogColor>(`${API_BASE_URL}/colores/${id}`, payload)
      : this.http.post<CatalogColor>(`${API_BASE_URL}/colores`, payload);
  }

  deleteColor(id: string) {
    return this.http.delete<void>(`${API_BASE_URL}/colores/${id}`);
  }

  saveOccasion(id: string | null, payload: Omit<CatalogOccasion, 'id'>) {
    return id
      ? this.http.put<CatalogOccasion>(`${API_BASE_URL}/ocasiones/${id}`, payload)
      : this.http.post<CatalogOccasion>(`${API_BASE_URL}/ocasiones`, payload);
  }

  deleteOccasion(id: string) {
    return this.http.delete<void>(`${API_BASE_URL}/ocasiones/${id}`);
  }

  listBanners() {
    return this.http.get<Banner[]>(`${API_BASE_URL}/banners`);
  }

  saveBanner(id: string | null, payload: BannerPayload) {
    return id
      ? this.http.put<Banner>(`${API_BASE_URL}/banners/${id}`, payload)
      : this.http.post<Banner>(`${API_BASE_URL}/banners`, payload);
  }

  deleteBanner(id: string) {
    return this.http.delete<void>(`${API_BASE_URL}/banners/${id}`);
  }

  listCampaigns() {
    return this.http.get<CampaignSummary[]>(`${API_BASE_URL}/campanas`);
  }

  saveCampaign(id: string | null, payload: CampanaPayload) {
    return id
      ? this.http.put<CampaignSummary>(`${API_BASE_URL}/campanas/${id}`, payload)
      : this.http.post<CampaignSummary>(`${API_BASE_URL}/campanas`, payload);
  }

  deleteCampaign(id: string) {
    return this.http.delete<void>(`${API_BASE_URL}/campanas/${id}`);
  }

  saveCategory(id: string | null, payload: Pick<CategoriaAdmin, 'nombre' | 'descripcion'>) {
    return id
      ? this.http.put<CategoriaAdmin>(`${API_BASE_URL}/categorias/${id}`, payload)
      : this.http.post<CategoriaAdmin>(`${API_BASE_URL}/categorias`, payload);
  }

  deleteCategory(id: string) {
    return this.http.delete<void>(`${API_BASE_URL}/categorias/${id}`);
  }

  listUsers() {
    return this.http.get<UsuarioAdmin[]>(`${API_BASE_URL}/usuarios`);
  }

  createUser(payload: UsuarioAdminCreatePayload) {
    return this.http.post<UsuarioAdmin>(`${API_BASE_URL}/usuarios`, payload);
  }

  updateUser(id: string, payload: UsuarioAdminPayload) {
    return this.http.put<UsuarioAdmin>(`${API_BASE_URL}/usuarios/${id}`, payload);
  }

  setUserActive(id: string, active: boolean) {
    const action = active ? 'activar' : 'desactivar';
    return this.http.patch<UsuarioAdmin>(`${API_BASE_URL}/usuarios/${id}/${action}`, null);
  }
}
