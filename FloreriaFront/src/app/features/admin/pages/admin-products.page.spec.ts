import { registerLocaleData } from '@angular/common';
import localeEsPe from '@angular/common/locales/es-PE';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { API_BASE_URL } from '../../../core/api/api.config';
import { AuthService } from '../../../core/services/auth.service';
import { AdminProductsPage } from './admin-products.page';

describe('AdminProductsPage', () => {
  let http: HttpTestingController;

  beforeEach(async () => {
    registerLocaleData(localeEsPe);
    await TestBed.configureTestingModule({
      imports: [AdminProductsPage],
      providers: [
        { provide: AuthService, useValue: { hasRole: () => true } },
        provideHttpClient(),
        provideHttpClientTesting(),
      ],
    }).compileComponents();
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    http.verify();
  });

  function cargarCatalogo(productos: unknown[] = []) {
    http.expectOne(`${API_BASE_URL}/productos`).flush(productos);
    http.expectOne(`${API_BASE_URL}/categorias`).flush([{ id: 'category-1', nombre: 'Ramos', descripcion: '' }]);
    http.expectOne(`${API_BASE_URL}/colores`).flush([]);
    http.expectOne(`${API_BASE_URL}/ocasiones`).flush([
      { id: 'o1', nombre: 'Cumpleaños' },
      { id: 'o2', nombre: 'Aniversario' },
    ]);
  }

  const producto = (id: string, nombre: string, stock: number) => ({
    id,
    nombre,
    descripcion: null,
    precio: 50,
    stock,
    stockMinimo: 5,
    disponible: stock > 0,
    color: null,
    tamano: null,
    imagenUrl: null,
    imagenesGaleria: [],
    ocasiones: [],
    componentes: [],
    fechaValidez: null,
    categoriaId: 'category-1',
    categoriaNombre: 'Ramos',
  });

  it('crea un producto desde el modal y recarga el catálogo', async () => {
    const fixture = TestBed.createComponent(AdminProductsPage);
    fixture.detectChanges();
    cargarCatalogo();
    await fixture.whenStable();
    fixture.detectChanges();

    const botonNuevo = Array.from(fixture.nativeElement.querySelectorAll('button') as NodeListOf<HTMLButtonElement>).find((b) =>
      b.textContent?.includes('Nuevo producto'),
    );
    botonNuevo!.click();
    fixture.detectChanges();
    await fixture.whenStable();

    const setValue = (selector: string, value: string) => {
      const input = fixture.nativeElement.querySelector(selector) as HTMLInputElement;
      input.value = value;
      input.dispatchEvent(new Event('input', { bubbles: true }));
    };
    setValue('[formControlName="nombre"]', 'Ramo de prueba');
    setValue('[formControlName="descripcion"]', 'Flores frescas');
    setValue('[formControlName="precio"]', '35.5');
    setValue('[formControlName="stock"]', '4');

    const category = fixture.nativeElement.querySelector('select[formControlName="categoriaId"]') as HTMLSelectElement;
    category.value = 'category-1';
    category.dispatchEvent(new Event('change', { bubbles: true }));
    const ocasiones = fixture.nativeElement.querySelectorAll('.fs-check-chips input[type="checkbox"]') as NodeListOf<HTMLInputElement>;
    ocasiones[0].click();
    ocasiones[1].click();
    fixture.nativeElement.querySelector('#form-producto')?.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    fixture.detectChanges();

    const createRequest = http.expectOne(`${API_BASE_URL}/productos`);
    expect(createRequest.request.method).toBe('POST');
    expect(createRequest.request.body).toMatchObject({
      nombre: 'Ramo de prueba',
      descripcion: 'Flores frescas',
      precio: 35.5,
      stock: 4,
      stockMinimo: 5,
      categoriaId: 'category-1',
      ocasiones: ['Cumpleaños', 'Aniversario'],
    });
    createRequest.flush(producto('product-1', 'Ramo de prueba', 4));
    cargarCatalogo();
    await fixture.whenStable();
    fixture.detectChanges();

    const texto = (fixture.nativeElement as HTMLElement).textContent;
    expect(texto).toContain('Producto agregado.');
    expect(fixture.nativeElement.querySelector('[role="dialog"]')).toBeNull();
  });

  it('filtra por estado del stock con los chips', async () => {
    const fixture = TestBed.createComponent(AdminProductsPage);
    fixture.detectChanges();
    cargarCatalogo([producto('a', 'Rosas', 0), producto('b', 'Girasoles', 3), producto('c', 'Tulipanes', 30)]);
    await fixture.whenStable();
    fixture.detectChanges();

    const chip = Array.from(fixture.nativeElement.querySelectorAll('.fs-chip') as NodeListOf<HTMLButtonElement>).find((b) =>
      b.textContent?.includes('Agotados'),
    );
    chip!.click();
    fixture.detectChanges();

    const filas = fixture.nativeElement.querySelectorAll('tbody tr');
    expect(filas.length).toBe(1);
    expect(filas[0].textContent).toContain('Rosas');
  });
});
