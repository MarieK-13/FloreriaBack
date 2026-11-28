import { describe, expect, it } from 'vitest';
import { estadoTienda } from './tienda';

const horario = { apertura: '09:00', cierre: '19:30', diasAbiertos: [1, 2, 3, 4, 5, 6] };

describe('estadoTienda', () => {
  it('está abierta dentro del horario', () => {
    expect(estadoTienda(horario, new Date(2026, 10, 28, 12, 0))).toEqual({ abierta: true, detalle: 'Cierra a las 19:30' });
  });

  it('avisa cuándo abre si aún es temprano', () => {
    expect(estadoTienda(horario, new Date(2026, 10, 27, 7, 30)).detalle).toBe('Abre hoy a las 09:00');
  });

  it('el sábado por la noche abre el lunes', () => {
    expect(estadoTienda(horario, new Date(2026, 10, 28, 20, 0))).toEqual({ abierta: false, detalle: 'Abre el lunes a las 09:00' });
  });
});
