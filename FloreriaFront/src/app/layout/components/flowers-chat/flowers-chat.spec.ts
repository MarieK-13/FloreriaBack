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

    clic('💐 Personalizar mi arreglo');
    avanzar();
    clic('🌷 Entre S/ 50 y S/ 100');
    avanzar();
    clic('Amor');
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
    expect(JSON.parse(sessionStorage.getItem('floriasmart.flowers.v2')!).paso).toBe('listo');
    fixture.nativeElement.remove();
  });

  async function abrir() {
    const fixture = TestBed.createComponent(FlowersChat);
    document.body.appendChild(fixture.nativeElement);
    fixture.detectChanges();
    (fixture.nativeElement.querySelector('.lanzador') as HTMLButtonElement).click();
    fixture.detectChanges();
    http.expectOne(`${API_BASE_URL}/productos`).flush(PRODUCTOS);
    http.expectOne(`${API_BASE_URL}/categorias`).flush([]);
    http.expectOne(`${API_BASE_URL}/detalle-productos`).flush([]);
    http.expectOne(`${API_BASE_URL}/ocasiones`).flush([{ id: 'o1', nombre: 'Amor' }, { id: 'o2', nombre: 'Cumpleaños' }, { id: 'o3', nombre: 'Graduación' }]);
    fixture.detectChanges();
    return fixture;
  }

  it('muestra el menú principal de cuatro opciones y la vitrina real de cumpleaños', async () => {
    const fixture = await abrir();
    const menu = Array.from(fixture.nativeElement.querySelectorAll('.opcion')).map((b) => (b as HTMLElement).textContent?.trim());
    expect(menu).toEqual(['🌹 Catálogo y precios', '💐 Personalizar mi arreglo', '📦 Consultar mi pedido', '➕ Más servicios']);

    clic('🌹 Catálogo y precios');
    vi.advanceTimersByTime(500);
    fixture.detectChanges();
    clic('🎂 Cumpleaños');
    vi.advanceTimersByTime(500);
    fixture.detectChanges();

    const vitrina = fixture.nativeElement.querySelectorAll('.vitrina__item');
    expect(vitrina.length).toBe(1);
    expect(vitrina[0].textContent).toContain('Box de tulipanes');
    expect(fixture.nativeElement.querySelectorAll('.opciones .opcion').length).toBeLessThanOrEqual(4);
    fixture.nativeElement.remove();
  });

  it('entiende texto libre sin importar mayúsculas ni tildes y avisa cuando no entiende', async () => {
    const fixture = await abrir();
    const escribir = (texto: string) => {
      const input = fixture.nativeElement.querySelector('.panel__entrada input') as HTMLInputElement;
      input.value = texto;
      input.dispatchEvent(new Event('input'));
      fixture.detectChanges();
      (fixture.nativeElement.querySelector('.panel__entrada') as HTMLFormElement).dispatchEvent(new Event('submit'));
      vi.advanceTimersByTime(500);
      fixture.detectChanges();
    };

    escribir('¿CÓMO PUEDO PAGAR?');
    expect(fixture.nativeElement.textContent).toContain('Yape, Plin y transferencia');

    escribir('xyz');
    expect(fixture.nativeElement.textContent).toContain('no logré entender');
    fixture.nativeElement.remove();
  });

  it('consulta el estado real de los pedidos del cliente', async () => {
    const fixture = await abrir();
    clic('📦 Consultar mi pedido');
    http.expectOne(`${API_BASE_URL}/pedidos/mis-pedidos`).flush([
      { id: 'abc123ff-0000', fechaPedido: '2026-11-29T10:00:00', total: 89.9, estado: 'LISTO_PARA_RECOJO', codigoRecojo: 'K7P2QX', fechaRecojo: '2026-11-30', franjaHoraria: 'TARDE', detalles: [] },
    ]);
    fixture.detectChanges();

    const pedido = fixture.nativeElement.querySelector('.pedido') as HTMLElement;
    expect(pedido.textContent).toContain('FS-ABC123');
    expect(pedido.textContent).toContain('Listo para recoger');
    expect(pedido.textContent).toContain('K7P2QX');
    fixture.nativeElement.remove();
  });
});
