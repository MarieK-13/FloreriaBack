import { registerLocaleData } from '@angular/common';
import localeEsPe from '@angular/common/locales/es-PE';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { API_BASE_URL } from '../../../core/api/api.config';
import { AuthResponse } from '../../../core/models/auth.model';
import { AuthService } from '../../../core/services/auth.service';
import { AdminDashboardPage } from './admin-dashboard.page';

const operativo = {
  fecha: '2026-11-28',
  pedidosHoy: { PAGADO: 2, ENTREGADO: 1 },
  pagosPorValidar: 2,
  porPreparar: 1,
  personalizadosPendientes: 4,
  recojosHoy: [{ pedidoId: 'abcdef12-0000', franjaHoraria: 'TARDE', nombreRecoge: 'Luis', estado: 'LISTO_PARA_RECOJO', total: 80 }],
  recojosManana: 3,
  stock: { totalProductos: 5, enStock: 4, stockBajo: 1, agotados: 1, criticos: [] },
  proximasFechas: [],
  ultimosPedidos: [
    { pedidoId: 'fedcba98-0000', fechaPedido: '2026-11-28T10:00:00', cliente: 'Ana Pérez', estado: 'PAGADO', total: 120 },
  ],
};

function sesion(rol: AuthResponse['rol']): AuthResponse {
  return { token: 't', tipo: 'Bearer', expiraEnMs: 60000, usuarioId: 'u', nombre: 'Ana', email: 'a@a.com', rol };
}

describe('AdminDashboardPage', () => {
  let http: HttpTestingController;

  beforeEach(async () => {
    registerLocaleData(localeEsPe);
    localStorage.clear();
    await TestBed.configureTestingModule({
      imports: [AdminDashboardPage],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    http.verify();
    localStorage.clear();
  });

  function iniciarSesion(rol: AuthResponse['rol']): void {
    TestBed.inject(AuthService).login({ email: 'a@a.com', contrasena: 'x' }).subscribe();
    http.expectOne(`${API_BASE_URL}/auth/login`).flush(sesion(rol));
  }

  it('el operario solo consulta el resumen operativo', async () => {
    iniciarSesion('OPERARIO');
    const fixture = TestBed.createComponent(AdminDashboardPage);
    fixture.detectChanges();

    http.expectOne(`${API_BASE_URL}/dashboard/operativo`).flush(operativo);
    http.expectOne(`${API_BASE_URL}/pedidos`).flush([]);
    http.expectNone(`${API_BASE_URL}/dashboard/financiero`);
    await fixture.whenStable();
    fixture.detectChanges();

    const texto: string = fixture.nativeElement.textContent;
    expect(texto).toContain('Pagos por validar');
    expect(texto).toContain('Tablero del taller');
    expect(texto).toContain('Tienes 2 pagos por validar');
    expect(texto).toContain('FS-ABCDEF');
    expect(texto).toContain('Cotizaciones pendientes');
    expect(texto).not.toContain('Ventas de hoy');
    expect(texto).not.toContain('S/');
  });

  it('el administrador ve además las ventas', async () => {
    iniciarSesion('ADMINISTRADOR');
    const fixture = TestBed.createComponent(AdminDashboardPage);
    fixture.detectChanges();

    const periodo = { ingresos: 100, pedidos: 2, ticketPromedio: 50, variacionPct: 10 };
    http.expectOne(`${API_BASE_URL}/dashboard/operativo`).flush(operativo);
    http.expectOne(`${API_BASE_URL}/dashboard/financiero`).flush({
      moneda: 'PEN',
      zonaHoraria: 'America/Lima',
      hoy: periodo,
      semana: periodo,
      mes: periodo,
      anio: periodo,
      serieUltimos30Dias: [{ fecha: '2026-11-28', ingresos: 100, pedidos: 2 }],
      ventasPorMes: [],
      masVendidosMes: [],
      categoriaMasVendidaMes: null,
      clientesActivos: 10,
      clientesNuevosMes: 3,
      rentabilidadMes: { ventas: 100, compras: 40, ganancia: 60, margenPct: 60, comprasMesAnterior: 30 },
    });
    await fixture.whenStable();
    fixture.detectChanges();

    const texto: string = fixture.nativeElement.textContent;
    expect(texto).toContain('Ventas de hoy');
    expect(texto).toContain('+3 nuevos este mes');
    expect(texto).toContain('Más vendidos');
    expect(texto).toContain('Ganancia del mes');
    expect(texto).toContain('Margen 60%');
    expect(texto).toContain('Ana Pérez');
    expect(texto).toContain('Operación de hoy');
  });
});
