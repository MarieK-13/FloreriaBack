import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { API_BASE_URL } from '../../../core/api/api.config';
import { AuthService } from '../../../core/services/auth.service';
import { FlowersChat } from './flowers-chat';

const PRODUCTOS = [
  { id: 'p1', nombre: 'Ramo de rosas', precio: 70, precioFinal: 70, stock: 5, disponible: true, ocasiones: ['Amor'], categoriaNombre: 'Ramos', imagenUrl: null },
  { id: 'p2', nombre: 'Box de tulipanes', precio: 140, precioFinal: 140, stock: 3, disponible: true, ocasiones: ['Cumpleaños'], categoriaNombre: 'Box', imagenUrl: null },
];

describe('FlowersChat', () => {
  let http: HttpTestingController;
  const logueado = signal(true);

  beforeEach(async () => {
    sessionStorage.clear();
    vi.useFakeTimers();
    await TestBed.configureTestingModule({
      imports: [FlowersChat],
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: AuthService, useValue: { user: () => ({ id: 'u1', name: 'Valeria', email: 'v@example.com', role: 'CLIENTE' }), isLoggedIn: logueado } },
      ],
    }).compileComponents();
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    http.verify();
    vi.useRealTimers();
  });

  function clic(texto: string) {
    const boton = Array.from(document.querySelectorAll('.flowers button, .flowers a')).find((b) => b.textContent?.trim().startsWith(texto)) as HTMLElement;
    expect(boton, `botón "${texto}"`).toBeTruthy();
    boton.click();
  }

  it('arma la cotización por pasos, la guarda en el backend y ofrece pasar a WhatsApp', async () => {
    const fixture = TestBed.createComponent(FlowersChat);
    document.body.appendChild(fixture.nativeElement);
    fixture.detectChanges();

    (fixture.nativeElement.querySelector('.lanzador') as HTMLButtonElement).click();
    fixture.detectChanges();
    http.expectOne(`${API_BASE_URL}/productos`).flush(PRODUCTOS);
    http.expectOne(`${API_BASE_URL}/categorias`).flush([]);
    http.expectOne(`${API_BASE_URL}/detalle-productos`).flush([]);
    http.expectOne(`${API_BASE_URL}/ocasiones`).flush([{ id: 'o1', nombre: 'Amor' }, { id: 'o2', nombre: 'Cumpleaños' }]);
    fixture.detectChanges();

    const avanzar = () => {
      vi.advanceTimersByTime(500);
      fixture.detectChanges();
    };

    clic('Cotizar un arreglo');
    avanzar();
    clic('Amor');
    avanzar();
    clic('Hasta S/ 80');
    avanzar();

    const productos = fixture.nativeElement.querySelectorAll('.producto');
    expect(productos.length).toBe(1);
    expect(productos[0].textContent).toContain('Ramo de rosas');
    (productos[0].querySelector('[aria-label="Agregar Ramo de rosas"]') as HTMLButtonElement).click();
    (productos[0].querySelector('[aria-label="Agregar Ramo de rosas"]') as HTMLButtonElement).click();
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('.resumen').textContent).toContain('140.00');
    expect(fixture.nativeElement.querySelector('.aviso')).toBeTruthy();

    clic('Continuar');
    avanzar();
    clic('Seguir sin comentario');

    const peticion = http.expectOne(`${API_BASE_URL}/cotizaciones`);
    expect(peticion.request.method).toBe('POST');
    expect(peticion.request.body).toEqual({ usuarioId: 'u1', mensajeCliente: null, presupuesto: null, items: [{ productoId: 'p1', cantidad: 2 }] });
    peticion.flush({
      id: 'abcd1234-0000-0000-0000-000000000000',
      fechaCreacion: '2026-11-30T10:00:00',
      total: 140,
      mensajeCliente: null,
      presupuesto: null,
      estado: 'PENDIENTE',
      items: [{ productoNombre: 'Ramo de rosas', cantidad: 2, precioUnitario: 70, subtotal: 140 }],
    });
    avanzar();

    expect(fixture.nativeElement.querySelector('.ticket').textContent).toContain('ABCD1234');
    const whatsapp = Array.from(fixture.nativeElement.querySelectorAll('a')).find((a) => (a as HTMLElement).textContent?.includes('WhatsApp')) as HTMLAnchorElement;
    expect(decodeURIComponent(whatsapp.href)).toContain('Código: ABCD1234');
    expect(JSON.parse(sessionStorage.getItem('floriasmart.flowers')!).paso).toBe('listo');
    fixture.nativeElement.remove();
  });
});
