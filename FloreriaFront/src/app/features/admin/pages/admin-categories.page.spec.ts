import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { API_BASE_URL } from '../../../core/api/api.config';
import { AdminCategoriesPage } from './admin-categories.page';

describe('AdminCategoriesPage', () => {
  let http: HttpTestingController;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AdminCategoriesPage],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  function cargar(categorias: unknown[], productos: unknown[] = []) {
    http.expectOne(`${API_BASE_URL}/categorias`).flush(categorias);
    http.expectOne(`${API_BASE_URL}/productos`).flush(productos);
  }

  it('crea una categoría desde el modal y actualiza la lista', async () => {
    const fixture = TestBed.createComponent(AdminCategoriesPage);
    fixture.detectChanges();
    cargar([]);
    await fixture.whenStable();
    fixture.detectChanges();

    const nueva = Array.from(fixture.nativeElement.querySelectorAll('button') as NodeListOf<HTMLButtonElement>).find((b) =>
      b.textContent?.includes('Nueva categoría'),
    );
    nueva!.click();
    fixture.detectChanges();

    const nombre = fixture.nativeElement.querySelector('input[formControlName="nombre"]') as HTMLInputElement;
    nombre.value = 'Ramos';
    nombre.dispatchEvent(new Event('input', { bubbles: true }));
    const descripcion = fixture.nativeElement.querySelector('textarea[formControlName="descripcion"]') as HTMLTextAreaElement;
    descripcion.value = 'Ramos frescos';
    descripcion.dispatchEvent(new Event('input', { bubbles: true }));
    fixture.nativeElement.querySelector('#form-categoria')?.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));

    const crear = http.expectOne(`${API_BASE_URL}/categorias`);
    expect(crear.request.method).toBe('POST');
    expect(crear.request.body).toEqual({ nombre: 'Ramos', descripcion: 'Ramos frescos' });
    crear.flush({ id: 'c1', nombre: 'Ramos', descripcion: 'Ramos frescos' });
    cargar([{ id: 'c1', nombre: 'Ramos', descripcion: 'Ramos frescos' }]);
    await fixture.whenStable();
    fixture.detectChanges();

    const texto = (fixture.nativeElement as HTMLElement).textContent;
    expect(texto).toContain('Categoría agregada.');
    expect(texto).toContain('Ramos');
  });

  it('no deja borrar una categoría que tiene productos', async () => {
    const fixture = TestBed.createComponent(AdminCategoriesPage);
    fixture.detectChanges();
    cargar(
      [{ id: 'c1', nombre: 'Ramos', descripcion: null }],
      [{ id: 'p1', nombre: 'Rosas', categoriaId: 'c1', categoriaNombre: 'Ramos', precio: 50, stock: 3, tipo: 'PRODUCTO' }],
    );
    await fixture.whenStable();
    fixture.detectChanges();

    const borrar = fixture.nativeElement.querySelector('[aria-label="Eliminar Ramos"]') as HTMLButtonElement;
    expect(borrar.disabled).toBe(true);
    expect(fixture.nativeElement.textContent).toContain('1producto');
  });
});
