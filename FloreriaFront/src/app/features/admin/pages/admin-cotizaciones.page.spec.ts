import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { API_BASE_URL } from '../../../core/api/api.config';
import { AdminCotizacionesPage } from './admin-cotizaciones.page';

describe('AdminCotizacionesPage', () => {
  let http: HttpTestingController;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AdminCotizacionesPage],
      providers: [provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('lista las cotizaciones más recientes primero con el cliente y el total', async () => {
    const fixture = TestBed.createComponent(AdminCotizacionesPage);
    fixture.detectChanges();
    http.expectOne(`${API_BASE_URL}/cotizaciones`).flush([
      { id: 'aaaa1111-x', fechaCreacion: '2026-11-28T10:00:00', total: 89.9, mensajeCliente: null, presupuesto: null, estado: 'PROCESADA', items: [{ productoNombre: 'Ramo', cantidad: 1, precioUnitario: 89.9, subtotal: 89.9 }], clienteNombre: 'Diego Ramírez', clienteEmail: 'diego@example.com', clienteTelefono: null },
      { id: 'bbbb2222-x', fechaCreacion: '2026-11-30T09:00:00', total: 280, mensajeCliente: 'Tonos rosados', presupuesto: 300, estado: 'PENDIENTE', items: [{ productoNombre: 'Box', cantidad: 2, precioUnitario: 140, subtotal: 280 }], clienteNombre: 'Valeria Mendoza', clienteEmail: 'valeria@example.com', clienteTelefono: '+51962875130' },
    ]);
    await fixture.whenStable();
    fixture.detectChanges();

    const filas = fixture.nativeElement.querySelectorAll('tbody tr') as NodeListOf<HTMLElement>;
    expect(filas.length).toBe(2);
    expect(filas[0].textContent).toContain('BBBB2222');
    expect(filas[0].textContent).toContain('Valeria Mendoza');
    expect(filas[0].textContent).toContain('Pendiente');

    (filas[0].querySelector('.fs-icon-btn') as HTMLButtonElement).click();
    fixture.detectChanges();
    expect(document.body.textContent).toContain('Tonos rosados');
    const enlace = document.querySelector('a[href^="https://wa.me/51962875130"]');
    expect(enlace).toBeTruthy();
  });
});
