import { Product } from '../../../shared/models/product.model';

export interface CarritoItem {
  producto: Product;
  cantidad: number;
}
