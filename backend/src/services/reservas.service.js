const Cancha = require('../models/Cancha');
const Reserva = require('../models/Reserva');
const ApiError = require('../utils/ApiError');
const { duracionHoras, ahoraNegocio, esFechaValida } = require('../utils/horas');

const CAMPOS_EDITABLES = [
  'cancha', 'clienteNombre', 'clienteTelefono', 'fecha', 'horaInicio', 'horaFin', 'estado', 'notas',
];
const POBLAR_CANCHA = { path: 'cancha', select: 'nombre deporte ubicacion precioHora horaApertura horaCierre activa' };

function soloEditables(datos) {
  return Object.fromEntries(Object.entries(datos).filter(([k]) => CAMPOS_EDITABLES.includes(k)));
}

async function listar({ cancha, fecha, estado, desde, hasta } = {}) {
  const filtro = {};
  if (cancha) filtro.cancha = cancha;
  if (estado) filtro.estado = estado;
  if (fecha) {
    filtro.fecha = fecha;
  } else if (desde || hasta) {
    filtro.fecha = {};
    if (desde) filtro.fecha.$gte = desde;
    if (hasta) filtro.fecha.$lte = hasta;
  }
  return Reserva.find(filtro).populate(POBLAR_CANCHA).sort({ fecha: 1, horaInicio: 1 });
}

async function obtener(id) {
  const reserva = await Reserva.findById(id).populate(POBLAR_CANCHA);
  if (!reserva) throw ApiError.noEncontrado('Reserva');
  return reserva;
}

/**
 * Reglas de negocio de una reserva confirmada (RF-04, RF-05, RF-06).
 * Devuelve la cancha para calcular el valor. Lanza 400, 404 o 409.
 */
async function validarReglas({ cancha: canchaId, fecha, horaInicio, horaFin }, idExcluir) {
  if (!esFechaValida(fecha)) {
    throw ApiError.solicitudInvalida(`La fecha ${fecha} no existe en el calendario.`, [], 'FECHA_INVALIDA');
  }
  if (horaFin <= horaInicio) {
    throw ApiError.solicitudInvalida('La hora de fin debe ser posterior a la hora de inicio.', [], 'HORARIO_INVALIDO');
  }

  const ahora = ahoraNegocio();
  if (fecha < ahora.fecha || (fecha === ahora.fecha && horaInicio < ahora.hora)) {
    throw ApiError.solicitudInvalida('No se puede reservar en una fecha u hora que ya pasó.', [], 'FECHA_PASADA');
  }

  const cancha = await Cancha.findById(canchaId);
  if (!cancha || !cancha.activa) {
    throw new ApiError(404, 'CANCHA_NO_DISPONIBLE', 'La cancha no existe o no está activa.');
  }

  if (horaInicio < cancha.horaApertura || horaFin > cancha.horaCierre) {
    throw ApiError.solicitudInvalida(
      `La cancha atiende de ${cancha.horaApertura} a ${cancha.horaCierre}.`,
      [],
      'FUERA_DE_HORARIO'
    );
  }

  // Dos intervalos [a,b) y [c,d) se cruzan si a < d y c < b.
  const filtroCruce = {
    cancha: canchaId,
    fecha,
    estado: 'confirmada',
    horaInicio: { $lt: horaFin },
    horaFin: { $gt: horaInicio },
  };
  if (idExcluir) filtroCruce._id = { $ne: idExcluir };
  const cruce = await Reserva.findOne(filtroCruce).select('horaInicio horaFin');
  if (cruce) {
    throw ApiError.conflicto(
      'HORARIO_OCUPADO',
      `La cancha ya tiene una reserva entre ${cruce.horaInicio} y ${cruce.horaFin} el ${fecha}.`,
      [{ reservaId: cruce._id, horaInicio: cruce.horaInicio, horaFin: cruce.horaFin }]
    );
  }

  return cancha;
}

function calcularValor(cancha, horaInicio, horaFin) {
  return Math.round(cancha.precioHora * duracionHoras(horaInicio, horaFin));
}

async function crear(datos) {
  const reserva = new Reserva({ ...soloEditables(datos), estado: 'confirmada', valorTotal: 0 });
  // Primero la validación del esquema (formatos y obligatorios) y luego las reglas de negocio.
  await reserva.validate();
  const cancha = await validarReglas(reserva);
  reserva.valorTotal = calcularValor(cancha, reserva.horaInicio, reserva.horaFin);
  await reserva.save();
  return reserva.populate(POBLAR_CANCHA);
}

async function actualizar(id, datos) {
  const reserva = await Reserva.findById(id);
  if (!reserva) throw ApiError.noEncontrado('Reserva');

  const estadoAnterior = reserva.estado;
  reserva.set(soloEditables(datos));
  await reserva.validate();

  // Se revalida la disponibilidad si cambia el horario o la cancha, o si se reactiva una reserva cancelada (RF-07).
  const cambioHorario = ['cancha', 'fecha', 'horaInicio', 'horaFin'].some((c) => reserva.isModified(c));
  const reactivada = estadoAnterior === 'cancelada' && reserva.estado === 'confirmada';
  if (reserva.estado === 'confirmada' && (cambioHorario || reactivada)) {
    const cancha = await validarReglas(reserva, reserva._id);
    reserva.valorTotal = calcularValor(cancha, reserva.horaInicio, reserva.horaFin);
  }

  await reserva.save();
  return reserva.populate(POBLAR_CANCHA);
}

async function cancelar(id) {
  const reserva = await Reserva.findById(id);
  if (!reserva) throw ApiError.noEncontrado('Reserva');
  reserva.estado = 'cancelada';
  await reserva.save();
  return reserva.populate(POBLAR_CANCHA);
}

async function eliminar(id) {
  const resultado = await Reserva.deleteOne({ _id: id });
  if (resultado.deletedCount === 0) throw ApiError.noEncontrado('Reserva');
}

module.exports = { listar, obtener, crear, actualizar, cancelar, eliminar, validarReglas };
