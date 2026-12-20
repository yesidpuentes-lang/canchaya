// Pruebas unitarias de utilidades de formato y del cálculo de bloques horarios (Vitest).
import { describe, expect, test } from 'vitest';
import { aHora, aMinutos, bloquesDelDia, infoDeporte, pesos, soloFecha } from './formato';

describe('formato', () => {
  test('convierte entre HH:mm y minutos', () => {
    expect(aMinutos('19:30')).toBe(1170);
    expect(aHora(1170)).toBe('19:30');
    expect(aHora(aMinutos('06:00'))).toBe('06:00');
  });

  test('formatea pesos colombianos sin decimales', () => {
    expect(pesos(80000).replace(/\s/g, ' ')).toMatch(/\$ ?80\.000/);
    expect(pesos('no-numero')).toMatch(/0/);
  });

  test('acepta fechas AAAA-MM-DD o ISO completas y deportes desconocidos', () => {
    expect(soloFecha('2027-03-15T05:00:00.000Z')).toBe('2027-03-15');
    expect(soloFecha(null)).toBe('');
    expect(infoDeporte('futbol5').etiqueta).toBe('Fútbol 5');
    expect(infoDeporte('tenis')).toMatchObject({ valor: 'tenis', icono: '🏟️' });
  });

  test('bloquesDelDia marca como ocupados los bloques que se cruzan con una reserva', () => {
    const bloques = bloquesDelDia('18:00', '22:00', [{ horaInicio: '19:00', horaFin: '20:30' }]);
    expect(bloques.map((b) => [b.horaInicio, b.ocupado])).toEqual([
      ['18:00', false],
      ['19:00', true],
      ['20:00', true],
      ['21:00', false],
    ]);
  });
});
