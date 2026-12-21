const { aMinutos, duracionHoras, esFechaValida, ahoraNegocio, REGEX_HORA } = require('../../src/utils/horas');

describe('Utilidades de horas (unitarias)', () => {
  test('convierte HH:mm a minutos y calcula la duración en horas', () => {
    expect(aMinutos('00:00')).toBe(0);
    expect(aMinutos('19:30')).toBe(1170);
    expect(duracionHoras('19:00', '21:00')).toBe(2);
    expect(duracionHoras('08:00', '09:30')).toBe(1.5);
  });

  test('valida el formato de hora de 24 horas', () => {
    expect(REGEX_HORA.test('06:00')).toBe(true);
    expect(REGEX_HORA.test('23:59')).toBe(true);
    expect(REGEX_HORA.test('24:00')).toBe(false);
    expect(REGEX_HORA.test('7:00')).toBe(false);
  });

  test('rechaza fechas que no existen en el calendario', () => {
    expect(esFechaValida('2028-02-29')).toBe(true);
    expect(esFechaValida('2027-02-29')).toBe(false);
    expect(esFechaValida('2027-13-01')).toBe(false);
    expect(esFechaValida('20-01-2027')).toBe(false);
  });

  test('obtiene la fecha y hora de Colombia (UTC-5)', () => {
    // 2027-01-01 03:00 UTC = 2026-12-31 22:00 en Bogotá
    expect(ahoraNegocio(new Date('2027-01-01T03:00:00Z'))).toEqual({ fecha: '2026-12-31', hora: '22:00' });
  });
});
