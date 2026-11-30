import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { API_BASE_URL } from '../../../core/api/api.config';
import { AdminAtributosPage } from './admin-atributos.page';

describe('AdminAtributosPage', () => {
  let http: HttpTestingController;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AdminAtributosPage],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  function cargar() {
    http.expectOne(`${API_BASE_URL}/colores`).flush([
      { id: 'c1', nombre: 'Rojo', hex: '#C62828' },
      { id: 'c2', nombre: 'Lila', hex: '#B39DDB' },
    ]);
    http.expectOne(`${API_BASE_URL}/ocasiones`).flush([{ id: 'o1', nombre: 'Aniversario' }]);
    http.expectOne(`${API_BASE_URL}/productos`).flush([
      { id: 'p1', nombre: 'Ramo', precio: 50, stock: 3, color: 'Rojo', ocasiones: ['Aniversario'], categoriaNombre: 'Ramos' },
    ]);
  }

  it('cuenta los productos que usan cada opción y no deja borrar las que están en uso', async () => {
    const fixture = TestBed.createComponent(AdminAtributosPage);
    fixture.detectChanges();
    cargar();
    await fixture.whenStable();
    fixture.detectChanges();

    const filas = Array.from(fixture.nativeElement.querySelectorAll('.atributo')) as HTMLElement[];
    const rojo = filas.find((f) => f.textContent?.includes('Rojo'))!;
    const lila = filas.find((f) => f.textContent?.includes('Lila'))!;
    expect(rojo.textContent).toContain('1 producto');
    expect((rojo.querySelector('.fs-icon-btn--danger') as HTMLButtonElement).disabled).toBe(true);
    expect((lila.querySelector('.fs-icon-btn--danger') as HTMLButtonElement).disabled).toBe(false);
  });

  it('crea un color nuevo y recarga la lista', async () => {
    const fixture = TestBed.createComponent(AdminAtributosPage);
    fixture.detectChanges();
    cargar();
    await fixture.whenStable();
    fixture.detectChanges();

    (fixture.nativeElement.querySelector('.fs-panel .fs-btn') as HTMLButtonElement).click();
    fixture.detectChanges();
    const nombre = document.querySelector('input[name="nombre"]') as HTMLInputElement;
    nombre.value = 'Celeste';
    nombre.dispatchEvent(new Event('input'));
    const hex = document.querySelector('input[name="hex"]') as HTMLInputElement;
    hex.value = '#81D4FA';
    hex.dispatchEvent(new Event('input'));
    (document.querySelector('form#form-atributo') as HTMLFormElement).dispatchEvent(new Event('submit'));

    const peticion = http.expectOne(`${API_BASE_URL}/colores`);
    expect(peticion.request.method).toBe('POST');
    expect(peticion.request.body).toEqual({ nombre: 'Celeste', hex: '#81D4FA' });
    peticion.flush({ id: 'c3', nombre: 'Celeste', hex: '#81D4FA' });
    cargar();
  });
});
