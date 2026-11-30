import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { API_BASE_URL } from '../../../core/api/api.config';
import { AdminCampanasPage } from './admin-campanas.page';

const PRODUCTOS = [
  { id: 'p1', nombre: 'Ramo de rosas', precio: 89, stock: 4, categoriaNombre: 'Ramos', imagenUrl: null },
  { id: 'p2', nombre: 'Caja de tulipanes', precio: 120, stock: 2, categoriaNombre: 'Cajas', imagenUrl: null },
];

describe('AdminCampanasPage', () => {
  let http: HttpTestingController;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AdminCampanasPage],
      providers: [provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  async function montar(campanas: unknown[] = []) {
    const fixture = TestBed.createComponent(AdminCampanasPage);
    fixture.detectChanges();
    http.expectOne(`${API_BASE_URL}/campanas`).flush(campanas);
    http.expectOne(`${API_BASE_URL}/productos`).flush(PRODUCTOS);
    http.expectOne(`${API_BASE_URL}/festividades`).flush([]);
    await fixture.whenStable();
    fixture.detectChanges();
    return fixture;
  }

  function escribir(selector: string, valor: string) {
    const campo = document.querySelector(selector) as HTMLInputElement | HTMLTextAreaElement;
    campo.value = valor;
    campo.dispatchEvent(new Event('input'));
  }

  it('marca como pausada una campaña inactiva', async () => {
    const fixture = await montar([
      { id: 'c1', nombre: 'Verano', descripcion: null, fechaInicio: '2020-01-01', fechaFin: '2020-01-10', descuentoPorcentaje: 15, activa: false, imagenUrl: null, productoIds: ['p1'] },
    ]);
    expect(fixture.nativeElement.querySelector('.campana').textContent).toContain('Pausada');
  });

  it('crea una campaña con los arreglos elegidos en el buscador', async () => {
    const fixture = await montar();
    (fixture.nativeElement.querySelector('.fs-head .fs-btn') as HTMLButtonElement).click();
    fixture.detectChanges();

    escribir('#form-campana input[formcontrolname="nombre"]', 'Día de la Madre');
    escribir('#form-campana textarea', 'Rosas con envío gratis');
    escribir('#form-campana input[formcontrolname="fechaInicio"]', '2027-05-01');
    escribir('#form-campana input[formcontrolname="fechaFin"]', '2027-05-12');
    escribir('.buscador input', 'tulip');
    fixture.detectChanges();
    const opciones = document.querySelectorAll('.producto input') as NodeListOf<HTMLInputElement>;
    expect(opciones.length).toBe(1);
    opciones[0].click();
    fixture.detectChanges();
    expect(document.querySelector('.contador')?.textContent).toContain('478 caracteres');

    (document.querySelector('form#form-campana') as HTMLFormElement).dispatchEvent(new Event('submit'));
    const peticion = http.expectOne(`${API_BASE_URL}/campanas`);
    expect(peticion.request.method).toBe('POST');
    expect(peticion.request.body).toEqual({
      nombre: 'Día de la Madre',
      descripcion: 'Rosas con envío gratis',
      fechaInicio: '2027-05-01',
      fechaFin: '2027-05-12',
      descuentoPorcentaje: 10,
      activa: true,
      imagenUrl: null,
      productoIds: ['p2'],
    });
    peticion.flush({});
    http.expectOne(`${API_BASE_URL}/campanas`).flush([]);
    http.expectOne(`${API_BASE_URL}/productos`).flush(PRODUCTOS);
    http.expectOne(`${API_BASE_URL}/festividades`).flush([]);
  });

  it('no deja guardar si la fecha de fin es anterior al inicio', async () => {
    const fixture = await montar();
    (fixture.nativeElement.querySelector('.fs-head .fs-btn') as HTMLButtonElement).click();
    fixture.detectChanges();
    escribir('#form-campana input[formcontrolname="nombre"]', 'Prueba');
    escribir('#form-campana input[formcontrolname="fechaInicio"]', '2027-05-10');
    escribir('#form-campana input[formcontrolname="fechaFin"]', '2027-05-01');
    (document.querySelector('form#form-campana') as HTMLFormElement).dispatchEvent(new Event('submit'));
    fixture.detectChanges();

    http.expectNone(`${API_BASE_URL}/campanas`);
    expect(document.body.textContent).toContain('Debe ser igual o posterior');
  });
});
