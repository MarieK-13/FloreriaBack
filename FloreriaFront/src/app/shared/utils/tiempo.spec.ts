import { describe, expect, it } from 'vitest';
import { diasHasta, formatearDuracion, proximaOcurrenciaAnual } from './tiempo';

describe('tiempo', () => {
  it('formatea una duración como hh:mm:ss y nunca negativa', () => {
    expect(formatearDuracion(3_725_000)).toBe('01:02:05');
    expect(formatearDuracion(-5000)).toBe('00:00:00');
  });

  it('calcula la próxima ocurrencia anual de una fecha', () => {
    const hoy = new Date(2026, 10, 28);
    expect(proximaOcurrenciaAnual('1990-12-25', hoy)).toEqual(new Date(2026, 11, 25));
    expect(proximaOcurrenciaAnual('1990-03-10', hoy)).toEqual(new Date(2027, 2, 10));
    expect(proximaOcurrenciaAnual('2000-11-28', hoy)).toEqual(hoy);
  });

  it('cuenta los días que faltan', () => {
    expect(diasHasta(new Date(2026, 11, 25), new Date(2026, 10, 28, 18, 30))).toBe(27);
  });
});
