import { registerLocaleData } from '@angular/common';
import localeEsPe from '@angular/common/locales/es-PE';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { API_BASE_URL } from '../../../core/api/api.config';
import { Pedido } from '../../../shared/models/pedido.model';
import { AdminOrdersPage } from './admin-orders.page';

const pedidoBase: Pedido = {
  id: 'order-1',
  fechaPedido: '2026-11-15T12:00:00',
  total: 40,
  estado: 'PAGO_POR_VALIDAR',
  estadosSiguientes: ['PAGADO', 'PENDIENTE_PAGO', 'CANCELADO'],
  usuarioId: 'user-1',
  usuarioNombre: 'Ana Flores',
  instruccionesEntrega: null,
  fechaRecojo: '2026-11-16',
  franjaHoraria: 'TARDE',
  nombreRecoge: 'Ana Flores',
  telefonoRecoge: null,
  mensajeTarjeta: null,
  metodoPago: 'YAPE',
  numeroOperacion: 'OP123456',
  expiraEn: null,
  fechaPagoConfirmado: null,
  codigoRecojo: null,
  limiteRecojo: null,
  motivoCancelacion: null,
  detalles: [],
};

describe('AdminOrdersPage', () => {
  let http: HttpTestingController;

  beforeEach(async () => {
    registerLocaleData(localeEsPe);
    await TestBed.configureTestingModule({
      imports: [AdminOrdersPage],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('confirma un pago con la transición que envía el backend', async () => {
    const fixture = TestBed.createComponent(AdminOrdersPage);
    fixture.detectChanges();
    http.expectOne(`${API_BASE_URL}/pedidos`).flush([pedidoBase]);
    await fixture.whenStable();
    fixture.detectChanges();

    const boton = Array.from(fixture.nativeElement.querySelectorAll('button') as NodeListOf<HTMLButtonElement>).find(
      (b) => b.textContent?.trim() === 'Confirmar pago',
    );
    expect(boton).toBeTruthy();
    boton!.click();

    const req = http.expectOne(`${API_BASE_URL}/pedidos/order-1/estado?nuevoEstado=PAGADO`);
    expect(req.request.method).toBe('PATCH');
    req.flush({ ...pedidoBase, estado: 'PAGADO', estadosSiguientes: ['EN_PREPARACION', 'CANCELADO'] });
    await fixture.whenStable();
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('No hay pedidos en esta vista');
  });

  it('pide motivo antes de rechazar un pago', async () => {
    const fixture = TestBed.createComponent(AdminOrdersPage);
    fixture.detectChanges();
    http.expectOne(`${API_BASE_URL}/pedidos`).flush([pedidoBase]);
    await fixture.whenStable();
    fixture.detectChanges();

    const rechazar = Array.from(fixture.nativeElement.querySelectorAll('button') as NodeListOf<HTMLButtonElement>).find(
      (b) => b.textContent?.trim() === 'Rechazar pago',
    );
    rechazar!.click();
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('[role="dialog"] textarea')).toBeTruthy();
    http.expectNone(`${API_BASE_URL}/pedidos/order-1/estado?nuevoEstado=PENDIENTE_PAGO`);
  });

  it('abre la vista y la búsqueda indicadas en el enlace del dashboard', async () => {
    TestBed.resetTestingModule();
    await TestBed.configureTestingModule({
      imports: [AdminOrdersPage],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        {
          provide: ActivatedRoute,
          useValue: { snapshot: { queryParamMap: convertToParamMap({ vista: 'TODOS', q: 'op123456' }) } },
        },
      ],
    }).compileComponents();
    http = TestBed.inject(HttpTestingController);
    const fixture = TestBed.createComponent(AdminOrdersPage);
    fixture.detectChanges();
    http.expectOne(`${API_BASE_URL}/pedidos`).flush([pedidoBase, { ...pedidoBase, id: 'order-2', numeroOperacion: 'XYZ999', usuarioNombre: 'Luis Rojas', nombreRecoge: 'Luis Rojas' }]);
    await fixture.whenStable();
    fixture.detectChanges();

    const texto: string = fixture.nativeElement.textContent;
    expect(texto).toContain('Ana Flores');
    expect(texto).not.toContain('Luis Rojas');
  });
});
