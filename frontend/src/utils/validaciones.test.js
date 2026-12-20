// Pruebas unitarias de las validaciones del lado del cliente (Vitest).
import { describe, expect, test } from 'vitest';
import { validarCancha, validarLogin, validarReserva } from './validaciones';
import { hoyISO } from './formato';

const CANCHA = { _id: 'c1', horaApertura: '06:00', horaCierre: '22:00' };

function enDias(n) {
  const [a, m, d] = hoyISO().split('-').map(Number);
  const f = new Date(Date.UTC(a, m - 1, d + n));
  return f.toISOString().slice(0, 10);
}

const reservaValida = () => ({
  cancha: 'c1',
  clienteNombre: 'Yesid Puentes',
  clienteTelefono: '3001234567',
  fecha: enDias(2),
  horaInicio: '19:00',
  horaFin: '21:00',
});

describe('validarReserva', () => {
  test('una reserva completa y correcta no tiene errores', () => {
    expect(validarReserva(reservaValida(), CANCHA)).toEqual({});
  });

  test('marca cada campo obligatorio vacío con su mensaje', () => {
    const errores = validarReserva({}, CANCHA);
    expect(Object.keys(errores)).toEqual(
      expect.arrayContaining(['cancha', 'clienteNombre', 'clienteTelefono', 'fecha', 'horaInicio', 'horaFin'])
    );
  });

  test('exige un celular colombiano de 10 dígitos que empiece por 3', () => {
    for (const telefono of ['12345', '2001234567', '30012345678', 'abc']) {
      expect(validarReserva({ ...reservaValida(), clienteTelefono: telefono }, CANCHA)).toHaveProperty('clienteTelefono');
    }
  });

  test('rechaza una fecha pasada y una hora de fin anterior a la de inicio', () => {
    expect(validarReserva({ ...reservaValida(), fecha: '2020-01-01' }, CANCHA).fecha).toMatch(/pasado/);
    expect(validarReserva({ ...reservaValida(), horaInicio: '21:00', horaFin: '20:00' }, CANCHA).horaFin).toMatch(
      /posterior/
    );
  });

  test('rechaza un horario fuera de la atención de la cancha', () => {
    const errores = validarReserva({ ...reservaValida(), horaInicio: '21:00', horaFin: '23:00' }, CANCHA);
    expect(errores.horaInicio).toMatch(/atiende de 06:00 a 22:00/);
  });
});

describe('validarCancha', () => {
  const cancha = {
    nombre: 'Cancha Norte',
    deporte: 'futbol5',
    ubicacion: 'Calle 100 # 15-20',
    precioHora: '90000',
    horaApertura: '06:00',
    horaCierre: '22:00',
  };

  test('una cancha válida no tiene errores', () => {
    expect(validarCancha(cancha)).toEqual({});
  });

  test('valida precio positivo y entero, y al menos una hora de atención', () => {
    expect(validarCancha({ ...cancha, precioHora: '-1' }).precioHora).toMatch(/mayor que cero/);
    expect(validarCancha({ ...cancha, precioHora: '1000.5' }).precioHora).toMatch(/entero/);
    expect(validarCancha({ ...cancha, horaCierre: '06:30' }).horaCierre).toMatch(/una hora/);
  });
});

describe('validarLogin', () => {
  test('exige correo válido y contraseña de 6 o más caracteres', () => {
    expect(validarLogin({ email: 'admin@canchaya.co', password: '123456' })).toEqual({});
    expect(validarLogin({ email: 'no-es-correo', password: '123' })).toEqual({
      email: expect.any(String),
      password: expect.any(String),
    });
  });
});
