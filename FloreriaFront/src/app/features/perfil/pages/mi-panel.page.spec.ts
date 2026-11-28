import { registerLocaleData } from '@angular/common';
import localeEsPe from '@angular/common/locales/es-PE';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { API_BASE_URL } from '../../../core/api/api.config';
import { environment } from '../../../../environments/environment';
import { Pedido } from '../../../shared/models/pedido.model';
import { MiPanelPage } from './mi-panel.page';

function pedido(parcial: Partial<Pedido>): Pedido {
  return {
    id: 'abc12345-0000',
    fechaPedido: '2026-11-28T10:00:00',
    total: 85,
    estado: 'PENDIENTE_PAGO',
    estadosSiguientes: [],
    usuarioId: 'u',
    usuarioNombre: 'Ana',
    instruccionesEntrega: null,
    fechaRecojo: '2026-11-29',
    franjaHoraria: 'TARDE',
    nombreRecoge: 'Ana',
    telefonoRecoge: null,
    mensajeTarjeta: null,
    metodoPago: null,
    numeroOperacion: null,
    expiraEn: new Date(Date.now() + 90 * 60_000).toISOString(),
    fechaPagoConfirmado: null,
    codigoRecojo: null,
    limiteRecojo: null,
    motivoCancelacion: null,
    detalles: [],
    ...parcial,
  };
}

describe('MiPanelPage', () => {
  let http: HttpTestingController;

  beforeEach(async () => {
    registerLocaleData(localeEsPe);
    await TestBed.configureTestingModule({
      imports: [MiPanelPage],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  async function render(pedidos: Pedido[]) {
    const fixture = TestBed.createComponent(MiPanelPage);
    fixture.detectChanges();
    http.expectOne(`${API_BASE_URL}/pedidos/mis-pedidos`).flush(pedidos);
    http.expectOne(`${environment.apiUrl}/mis-fechas`).flush([
      { id: 'f1', ocasion: 'Cumpleaños', persona: 'Mamá', fecha: '1970-12-25', diasAnticipacion: 7, fechaCreacion: '' },
    ]);
    http.expectOne((r) => r.url === `${API_BASE_URL}/festividades/proximas`).flush([]);
    await fixture.whenStable();
    fixture.detectChanges();
    return fixture.nativeElement.textContent as string;
  }

  it('muestra la cuenta regresiva y el botón de pago cuando el pedido espera pago', async () => {
    const texto = await render([pedido({})]);
    expect(texto).toContain('Pedido en curso');
    expect(texto).toContain('Tiempo para pagar');
    expect(texto).toContain('Pagar ahora');
    expect(texto).toContain('Cumpleaños de Mamá');
  });

  it('muestra el código de recojo cuando el pedido está listo', async () => {
    const texto = await render([pedido({ estado: 'LISTO_PARA_RECOJO', codigoRecojo: 'K7P2QX', expiraEn: null })]);
    expect(texto).toContain('K7P2QX');
    expect(texto).toContain('Ver mi ticket');
    expect(texto).not.toContain('Tiempo para pagar');
  });

  it('invita a comprar si no hay pedidos en curso', async () => {
    const texto = await render([pedido({ estado: 'ENTREGADO', expiraEn: null })]);
    expect(texto).toContain('No tienes pedidos en curso');
  });
});
