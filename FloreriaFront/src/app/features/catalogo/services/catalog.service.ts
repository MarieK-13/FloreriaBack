import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { catchError, forkJoin, map, Observable, of } from 'rxjs';
import { API_BASE_URL } from '../../../core/api/api.config';
import {
  CampaignSummary,
  CatalogColor,
  CatalogOccasion,
  Product,
  ProductCategory,
  ProductTechnicalDetails,
  StoreCatalog,
  TamanoProducto,
} from '../../../shared/models/product.model';

export interface ProductResponse {
  id: string;
  nombre: string;
  descripcion: string | null;
  precio: number;
  precioReferencia?: number | null;
  descuentoPorcentaje?: number | null;
  descuentoAplicado?: number | null;
  precioFinal?: number | null;
  tipo?: 'PRODUCTO' | 'PACK' | null;
  destacado?: boolean | null;
  packsRestantes?: number | null;
  stock: number;
  disponible: boolean;
  color: string | null;
  tamano: TamanoProducto | string | null;
  imagenUrl?: string | null;
  imagenesGaleria?: string[];
  ocasiones?: string[];
  componentes?: { cantidad: number; descripcion: string }[];
  fechaValidez?: string | null;
  categoriaId?: string | null;
  categoriaNombre: string;
  fechaCreacion?: string | null;
}

interface CategoryResponse {
  id: string;
  nombre: string;
  descripcion: string | null;
}

interface TechnicalDetailsResponse {
  productoId: string;
  cuidados: string | null;
  duracionDias: number | null;
  materiales: string | null;
  instruccionesEntrega: string | null;
}

const TAMANO_LABELS: Record<string, string> = {
  PEQUENO: 'Pequeño',
  MEDIANO: 'Mediano',
  GRANDE: 'Grande',
};

@Injectable({ providedIn: 'root' })
export class CatalogService {
  private readonly http = inject(HttpClient);

  getCatalog(): Observable<StoreCatalog> {
    return forkJoin({
      products: this.http.get<ProductResponse[]>(`${API_BASE_URL}/productos`),
      categories: this.http.get<CategoryResponse[]>(`${API_BASE_URL}/categorias`),
      technicalDetails: this.http
        .get<TechnicalDetailsResponse[]>(`${API_BASE_URL}/detalle-productos`)
        .pipe(catchError(() => of([]))),
    }).pipe(
      map(({ products, categories, technicalDetails }) => {
        const detailByProductId = new Map(
          technicalDetails.map((details) => [details.productoId, this.mapDetails(details)]),
        );

        return {
          categories: categories.map((category) => this.mapCategory(category)),
          products: products.map((product) =>
            this.mapProductResponse(
              product,
              detailByProductId.get(product.id),
              product.categoriaId ??
                categories.find((category) => category.nombre === product.categoriaNombre)?.id ??
                '',
            ),
          ),
        };
      }),
    );
  }

  getProductById(id: string): Observable<Product> {
    return forkJoin({
      product: this.http.get<ProductResponse>(`${API_BASE_URL}/productos/${id}`),
      technicalDetails: this.http
        .get<TechnicalDetailsResponse>(`${API_BASE_URL}/detalle-productos/producto/${id}`)
        .pipe(catchError(() => of(null))),
    }).pipe(
      map(({ product, technicalDetails }) =>
        this.mapProductResponse(
          product,
          technicalDetails ? this.mapDetails(technicalDetails) : undefined,
        ),
      ),
    );
  }

  getColors(): Observable<CatalogColor[]> {
    return this.http
      .get<CatalogColor[]>(`${API_BASE_URL}/colores`)
      .pipe(catchError(() => of([])));
  }

  getOccasions(): Observable<CatalogOccasion[]> {
    return this.http
      .get<CatalogOccasion[]>(`${API_BASE_URL}/ocasiones`)
      .pipe(catchError(() => of([])));
  }

  getActiveCampaigns(): Observable<CampaignSummary[]> {
    return this.http
      .get<CampaignSummary[]>(`${API_BASE_URL}/campanas`, { params: { activas: 'true' } })
      .pipe(catchError(() => of([])));
  }

  mapProductResponse(
    response: ProductResponse,
    details?: ProductTechnicalDetails,
    fallbackCategoryId = '',
  ): Product {
    const color = response.color ?? '';
    const rawSize = response.tamano ?? '';
    const size = TAMANO_LABELS[String(rawSize).toUpperCase()] ?? String(rawSize);
    const tamano =
      rawSize && ['PEQUENO', 'MEDIANO', 'GRANDE'].includes(String(rawSize).toUpperCase())
        ? (String(rawSize).toUpperCase() as TamanoProducto)
        : null;
    const occasion = response.ocasiones?.length ? response.ocasiones.join(', ') : '';
    const category = response.categoriaNombre;
    const categoryId = response.categoriaId ?? fallbackCategoryId;
    const components = (response.componentes ?? []).map((c) => ({
      quantity: c.cantidad,
      description: c.descripcion,
    }));
    const isPack =
      response.tipo === 'PACK' ||
      (!response.tipo &&
        (components.length > 0 || category.toLocaleLowerCase('es').includes('pack')));
    const kind = isPack ? 'pack' : 'product';
    const tags = [color, size, occasion].filter(Boolean);

    const galleryImages = Array.from(
      new Set(
        [response.imagenUrl, ...(response.imagenesGaleria ?? [])].filter(Boolean) as string[],
      ),
    );

    const descuento = response.descuentoAplicado ?? response.descuentoPorcentaje ?? 0;
    const precioFinal = response.precioFinal ?? response.precio;

    return {
      id: response.id,
      categoryId,
      category,
      kind,
      tipo: response.tipo ?? (isPack ? 'PACK' : 'PRODUCTO'),
      name: response.nombre,
      description: response.descripcion ?? '',
      price: precioFinal,
      precioOriginal: precioFinal < response.precio ? response.precio : undefined,
      precioReferencia: response.precioReferencia ?? undefined,
      descuentoPorcentaje: descuento || undefined,
      destacado: Boolean(response.destacado),
      packsRestantes: response.packsRestantes ?? (isPack ? response.stock : null),
      stock: response.stock,
      available: response.disponible && response.stock > 0,
      color,
      size,
      tamano,
      occasion,
      imageUrl: response.imagenUrl ?? undefined,
      galleryImages,
      components,
      validUntil: response.fechaValidez ?? undefined,
      durationDays: details?.durationDays ?? undefined,
      materials: details?.materials,
      care: details?.care,
      deliveryInstructions: details?.deliveryInstructions,
      tags,
      badge:
        kind === 'pack'
          ? descuento
            ? `Pack -${descuento}%`
            : 'Pack de flores'
          : descuento
            ? `-${descuento}%`
            : undefined,
      fechaCreacion: response.fechaCreacion ?? undefined,
    };
  }

  private mapCategory(response: CategoryResponse): ProductCategory {
    return {
      id: response.id,
      name: response.nombre,
      description: response.descripcion ?? '',
    };
  }

  private mapDetails(response: TechnicalDetailsResponse): ProductTechnicalDetails {
    return {
      productId: response.productoId,
      durationDays: response.duracionDias,
      materials: response.materiales ?? '',
      care: response.cuidados ?? '',
      deliveryInstructions: response.instruccionesEntrega ?? '',
    };
  }
}
