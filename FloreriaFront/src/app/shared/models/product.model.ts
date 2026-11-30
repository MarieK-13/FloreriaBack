export type ProductKind = 'product' | 'pack';
export type TamanoProducto = 'PEQUENO' | 'MEDIANO' | 'GRANDE';

export interface Product {
  id: string;
  categoryId: string;
  category: string;
  kind: ProductKind;
  tipo?: 'PRODUCTO' | 'PACK';
  name: string;
  description: string;
  price: number;
  precioOriginal?: number;
  precioReferencia?: number;
  descuentoPorcentaje?: number;
  destacado?: boolean;
  packsRestantes?: number | null;
  stock: number;
  available: boolean;
  color: string;
  size: string;
  tamano?: TamanoProducto | null;
  occasion: string;
  durationDays?: number;
  materials?: string;
  care?: string;
  deliveryInstructions?: string;
  imageUrl?: string;
  galleryImages?: string[];
  tags: string[];
  badge?: string;
  components?: ProductComponent[];
  validUntil?: string;
  fechaCreacion?: string;
}

export interface ProductComponent {
  quantity: number;
  description: string;
}

export interface ProductCategory {
  id: string;
  name: string;
  description: string;
}

export interface CatalogColor {
  id: string;
  nombre: string;
  hex: string | null;
}

export interface CatalogOccasion {
  id: string;
  nombre: string;
  imagenUrl?: string | null;
  detalle?: string | null;
}

export interface CampaignSummary {
  id: string;
  nombre: string;
  descripcion: string | null;
  fechaInicio: string;
  fechaFin: string;
  descuentoPorcentaje: number;
  activa: boolean;
  imagenUrl: string | null;
  productoIds: string[];
}

export interface ProductTechnicalDetails {
  productId: string;
  durationDays: number | null;
  materials: string;
  care: string;
  deliveryInstructions: string;
}

export interface StoreCatalog {
  categories: ProductCategory[];
  products: Product[];
}
