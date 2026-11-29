import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { API_BASE_URL } from '../../../core/api/api.config';
import { Product } from '../../../shared/models/product.model';
import { CatalogService, ProductResponse } from './catalog.service';

const base: ProductResponse = {
  id: 'p1',
  nombre: 'Ramo de rosas',
  descripcion: null,
  precio: 30,
  stock: 5,
  disponible: true,
  color: null,
  tamano: null,
  categoriaNombre: 'Ramos',
};

describe('CatalogService', () => {
  let service: CatalogService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    service = TestBed.inject(CatalogService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  function cargar(respuesta: ProductResponse): Product {
    let producto: Product | undefined;
    service.getProductById('p1').subscribe((p) => (producto = p));
    http.expectOne(`${API_BASE_URL}/productos/p1`).flush(respuesta);
    http.expectOne(`${API_BASE_URL}/detalle-productos/producto/p1`).flush(null);
    return producto!;
  }

  it('muestra el precio que se cobra y tacha el anterior cuando hay descuento', () => {
    const producto = cargar({ ...base, descuentoPorcentaje: 10, descuentoAplicado: 20, precioFinal: 24 });

    expect(producto.price).toBe(24);
    expect(producto.precioOriginal).toBe(30);
    expect(producto.badge).toBe('-20%');
  });

  it('sin descuento no muestra precio tachado ni etiqueta', () => {
    const producto = cargar({ ...base, descuentoAplicado: 0, precioFinal: 30 });

    expect(producto.price).toBe(30);
    expect(producto.precioOriginal).toBeUndefined();
    expect(producto.badge).toBeUndefined();
  });
});
