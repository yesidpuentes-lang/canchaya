/**
 * Pruebas unitarias de los middlewares (sin servidor ni base de datos).
 * req, res y next se simulan con objetos y funciones espía de Jest (jest.fn).
 */
process.env.JWT_SECRET = process.env.JWT_SECRET || 'secreto-de-pruebas';
process.env.NODE_ENV = 'test';

const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');
const config = require('../../src/config');
const ApiError = require('../../src/utils/ApiError');
const {
  requiereAuth,
  requiereRol,
  requiereAdmin,
  requiereCliente,
} = require('../../src/middlewares/auth');
const { manejadorErrores, rutaNoEncontrada } = require('../../src/middlewares/errores');

function resSimulada() {
  const res = {};
  res.status = jest.fn(() => res);
  res.json = jest.fn(() => res);
  return res;
}

function firmar(datos, opciones = {}) {
  return jwt.sign(datos, config.jwtSecret, { expiresIn: '1h', ...opciones });
}

describe('requiereAuth (JWT)', () => {
  test('sin cabecera Authorization llama a next con un 401', () => {
    const next = jest.fn();
    requiereAuth({ headers: {} }, {}, next);
    const error = next.mock.calls[0][0];
    expect(error).toBeInstanceOf(ApiError);
    expect(error.status).toBe(401);
    expect(error.codigo).toBe('NO_AUTENTICADO');
  });

  test('con un token válido guarda el usuario en req y continúa sin error', () => {
    const token = firmar({ sub: 'u1', email: 'admin@test.co', rol: 'admin' });
    const req = { headers: { authorization: `Bearer ${token}` } };
    const next = jest.fn();
    requiereAuth(req, {}, next);
    expect(next).toHaveBeenCalledWith();
    expect(req.usuario).toEqual({ id: 'u1', email: 'admin@test.co', rol: 'admin' });
  });

  test('con un token vencido o firmado con otra clave responde 401 con mensaje claro', () => {
    const vencido = firmar({ sub: 'u1', rol: 'admin' }, { expiresIn: -10 });
    const ajeno = jwt.sign({ sub: 'u1', rol: 'admin' }, 'otra-clave');

    const next1 = jest.fn();
    requiereAuth({ headers: { authorization: `Bearer ${vencido}` } }, {}, next1);
    expect(next1.mock.calls[0][0].message).toMatch(/expiró/);

    const next2 = jest.fn();
    requiereAuth({ headers: { authorization: `Bearer ${ajeno}` } }, {}, next2);
    expect(next2.mock.calls[0][0]).toMatchObject({ status: 401, message: 'Token inválido.' });
  });

  test('requiereRol("admin") bloquea con 403 a un usuario sin ese rol', () => {
    const next = jest.fn();
    requiereRol('admin')({ usuario: { id: 'u2', rol: 'cliente' } }, {}, next);
    expect(next.mock.calls[0][0]).toMatchObject({ status: 403, codigo: 'PROHIBIDO' });

    const nextOk = jest.fn();
    requiereRol('admin')({ usuario: { id: 'u1', rol: 'admin' } }, {}, nextOk);
    expect(nextOk).toHaveBeenCalledWith();
  });
});

describe('Separación de tokens', () => {
  test('requiereAdmin acepta únicamente tokens administrativos', () => {
    const nextAdmin = jest.fn();

    requiereAdmin({
      usuario: { id: 'u1', rol: 'admin', tipoToken: 'admin' },
    }, {}, nextAdmin);

    expect(nextAdmin).toHaveBeenCalledWith();

    const nextCliente = jest.fn();

    requiereAdmin({
      usuario: { id: 'c1', rol: undefined, tipoToken: 'cliente', telefono: '3001234567' },
    }, {}, nextCliente);

    expect(nextCliente.mock.calls[0][0]).toMatchObject({
      status: 403,
      codigo: 'PROHIBIDO',
    });
  });

  test('requiereAdmin rechaza tokens antiguos sin tipoToken', () => {
    const next = jest.fn();

    requiereAdmin({
      usuario: { id: 'u1', rol: 'admin' },
    }, {}, next);

    expect(next.mock.calls[0][0]).toMatchObject({
      status: 403,
      codigo: 'PROHIBIDO',
    });
  });

  test('requiereCliente acepta un cliente con teléfono válido', () => {
    const next = jest.fn();
    const req = {
      usuario: {
        id: '3001234567',
        tipoToken: 'cliente',
        telefono: '3001234567',
      },
    };

    requiereCliente(req, {}, next);

    expect(next).toHaveBeenCalledWith();
    expect(req.cliente).toEqual({ telefono: '3001234567' });
  });

  test('requiereCliente rechaza tokens administrativos', () => {
    const next = jest.fn();

    requiereCliente({
      usuario: { id: 'u1', rol: 'admin', tipoToken: 'admin' },
    }, {}, next);

    expect(next.mock.calls[0][0]).toMatchObject({
      status: 403,
      codigo: 'PROHIBIDO',
    });
  });

  test('requiereCliente rechaza teléfonos inválidos', () => {
    const next = jest.fn();

    requiereCliente({
      usuario: {
        id: 'cliente1',
        tipoToken: 'cliente',
        telefono: '123',
      },
    }, {}, next);

    expect(next.mock.calls[0][0]).toMatchObject({
      status: 403,
      codigo: 'PROHIBIDO',
    });
  });
});

describe('manejadorErrores (respuesta uniforme de errores)', () => {
  test('traduce un ApiError a su código HTTP y al formato { error: { codigo, mensaje, detalles } }', () => {
    const res = resSimulada();
    manejadorErrores(ApiError.conflicto('HORARIO_OCUPADO', 'Ocupado'), {}, res, jest.fn());
    expect(res.status).toHaveBeenCalledWith(409);
    expect(res.json).toHaveBeenCalledWith({
      error: { codigo: 'HORARIO_OCUPADO', mensaje: 'Ocupado', detalles: [] },
    });
  });

  test('un CastError de Mongoose se responde como 400 ID_INVALIDO', () => {
    const res = resSimulada();
    const err = new mongoose.Error.CastError('ObjectId', 'abc', '_id');
    manejadorErrores(err, {}, res, jest.fn());
    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json.mock.calls[0][0].error.codigo).toBe('ID_INVALIDO');
  });

  test('un índice único duplicado (código 11000) se responde como 409 DUPLICADO', () => {
    const res = resSimulada();
    manejadorErrores({ code: 11000, keyValue: { nombre: 'X' } }, {}, res, jest.fn());
    expect(res.status).toHaveBeenCalledWith(409);
    expect(res.json.mock.calls[0][0].error).toMatchObject({ codigo: 'DUPLICADO', detalles: [{ campo: 'nombre' }] });
  });

  test('un error inesperado responde 500 sin exponer la traza interna', () => {
    const res = resSimulada();
    manejadorErrores(new Error('detalle interno con /ruta/secreta'), {}, res, jest.fn());
    expect(res.status).toHaveBeenCalledWith(500);
    const cuerpo = JSON.stringify(res.json.mock.calls[0][0]);
    expect(cuerpo).toContain('ERROR_INTERNO');
    expect(cuerpo).not.toContain('/ruta/secreta');
  });

  test('rutaNoEncontrada genera un 404 con el método y la ruta', () => {
    const next = jest.fn();
    rutaNoEncontrada({ method: 'GET', originalUrl: '/api/nada' }, {}, next);
    expect(next.mock.calls[0][0]).toMatchObject({ status: 404, codigo: 'RUTA_NO_ENCONTRADA' });
    expect(next.mock.calls[0][0].message).toContain('GET /api/nada');
  });
});
