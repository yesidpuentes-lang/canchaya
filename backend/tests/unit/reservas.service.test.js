/**
 * Pruebas unitarias del servicio de reservas con los modelos simulados (jest.mock),
 * al estilo de Mockito: no se usa base de datos, solo se verifica la lógica de negocio.
 */
jest.mock('../../src/models/Cancha', () => ({ findById: jest.fn() }));
jest.mock('../../src/models/Reserva', () => ({ findOne: jest.fn() }));

const Cancha = require('../../src/models/Cancha');
const Reserva = require('../../src/models/Reserva');
const { validarReglas } = require('../../src/services/reservas.service');

const CANCHA = { _id: 'c1', activa: true, horaApertura: '06:00', horaCierre: '22:00', precioHora: 80000 };

/** Fecha AAAA-MM-DD dentro de n días, para que nunca sea una fecha pasada. */
function enDias(n) {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

/** Simula Reserva.findOne(filtro).select(campos) devolviendo el cruce indicado. */
function simularCruce(cruce) {
  Reserva.findOne.mockReturnValue({ select: jest.fn().mockResolvedValue(cruce) });
}

const base = { cancha: 'c1', fecha: enDias(3), horaInicio: '19:00', horaFin: '21:00' };

beforeEach(() => {
  jest.clearAllMocks();
  Cancha.findById.mockResolvedValue(CANCHA);
  simularCruce(null);
});

describe('reservas.service · validarReglas', () => {
  test('un horario libre dentro de la atención devuelve la cancha', async () => {
    await expect(validarReglas(base)).resolves.toBe(CANCHA);
    expect(Cancha.findById).toHaveBeenCalledWith('c1');
  });

  test('busca cruces solo con reservas confirmadas que se solapan [inicio, fin)', async () => {
    await validarReglas(base, 'r9');
    expect(Reserva.findOne).toHaveBeenCalledWith({
      cancha: 'c1',
      fecha: base.fecha,
      estado: 'confirmada',
      horaInicio: { $lt: '21:00' },
      horaFin: { $gt: '19:00' },
      _id: { $ne: 'r9' }, // al editar, la reserva no choca consigo misma
    });
  });

  test('si existe un cruce lanza 409 HORARIO_OCUPADO con el horario que choca', async () => {
    simularCruce({ _id: 'r1', horaInicio: '20:00', horaFin: '22:00' });
    await expect(validarReglas(base)).rejects.toMatchObject({
      status: 409,
      codigo: 'HORARIO_OCUPADO',
      detalles: [{ reservaId: 'r1', horaInicio: '20:00', horaFin: '22:00' }],
    });
  });

  test('una cancha inexistente o inactiva lanza 404 CANCHA_NO_DISPONIBLE', async () => {
    Cancha.findById.mockResolvedValue({ ...CANCHA, activa: false });
    await expect(validarReglas(base)).rejects.toMatchObject({ status: 404, codigo: 'CANCHA_NO_DISPONIBLE' });

    Cancha.findById.mockResolvedValue(null);
    await expect(validarReglas(base)).rejects.toMatchObject({ status: 404 });
  });

  test('rechaza con 400 sin consultar la base de datos: fin antes de inicio, fecha pasada o inexistente', async () => {
    await expect(validarReglas({ ...base, horaInicio: '21:00', horaFin: '20:00' })).rejects.toMatchObject({
      status: 400,
      codigo: 'HORARIO_INVALIDO',
    });
    await expect(validarReglas({ ...base, fecha: '2020-01-01' })).rejects.toMatchObject({ codigo: 'FECHA_PASADA' });
    await expect(validarReglas({ ...base, fecha: '2027-02-30' })).rejects.toMatchObject({ codigo: 'FECHA_INVALIDA' });
    expect(Cancha.findById).not.toHaveBeenCalled();
  });

  test('fuera del horario de atención de la cancha lanza 400 FUERA_DE_HORARIO', async () => {
    await expect(validarReglas({ ...base, horaInicio: '05:00', horaFin: '07:00' })).rejects.toMatchObject({
      status: 400,
      codigo: 'FUERA_DE_HORARIO',
    });
    expect(Reserva.findOne).not.toHaveBeenCalled();
  });
});
