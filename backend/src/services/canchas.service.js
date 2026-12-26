const Cancha = require("../models/Cancha");
const Reserva = require("../models/Reserva");
const ApiError = require("../utils/ApiError");
const { ahoraNegocio } = require("../utils/horas");

const CAMPOS_EDITABLES = [
  "nombre",
  "deporte",
  "ubicacion",
  "descripcion",
  "imagenUrl",
  "precioHora",
  "horaApertura",
  "horaCierre",
  "activa",
];

function escaparRegex(texto) {
  return texto.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

async function listar({ deporte, activa, q } = {}) {
  const filtro = {};
  if (deporte) filtro.deporte = deporte;
  if (activa !== undefined) filtro.activa = activa;
  if (q) filtro.nombre = { $regex: escaparRegex(q), $options: "i" };
  return Cancha.find(filtro).sort({ nombre: 1 });
}

async function obtener(id) {
  const cancha = await Cancha.findById(id);
  if (!cancha) throw ApiError.noEncontrado("Cancha");
  return cancha;
}

/** Horarios ocupados (reservas confirmadas) de una cancha en una fecha. */
async function disponibilidad(id, fecha) {
  const cancha = await obtener(id);
  const reservas = await Reserva.find({
    cancha: id,
    fecha,
    estado: "confirmada",
  })
    .select("horaInicio horaFin")
    .sort({ horaInicio: 1 });
  return {
    cancha: { _id: cancha._id, nombre: cancha.nombre, activa: cancha.activa },
    fecha,
    horaApertura: cancha.horaApertura,
    horaCierre: cancha.horaCierre,
    ocupados: reservas.map((r) => ({
      reservaId: r._id,
      horaInicio: r.horaInicio,
      horaFin: r.horaFin,
    })),
  };
}

function soloEditables(datos) {
  return Object.fromEntries(
    Object.entries(datos).filter(([k]) => CAMPOS_EDITABLES.includes(k))
  );
}

async function crear(datos, usuarioId) {
  return Cancha.create({ ...soloEditables(datos), creadaPor: usuarioId });
}

async function actualizar(id, datos) {
  const cancha = await obtener(id);
  cancha.set(soloEditables(datos));
  // save() ejecuta todas las validaciones del esquema (incluida apertura < cierre).
  return cancha.save();
}

/**
 * Desactiva una cancha. No permite hacerlo si tiene reservas
 * confirmadas desde hoy en adelante (409).
 * Conserva la cancha y todas sus reservas como historial.
 */
async function eliminar(id) {
  const cancha = await obtener(id);
  const { fecha: hoy } = ahoraNegocio();

  const futuras = await Reserva.countDocuments({
    cancha: id,
    estado: "confirmada",
    fecha: { $gte: hoy },
  });

  if (futuras > 0) {
    throw ApiError.conflicto(
      "CANCHA_CON_RESERVAS",
      `No se puede eliminar la cancha: tiene ${futuras} reserva(s) confirmada(s) pendiente(s). Cancélelas o desactive la cancha.`
    );
  }

  cancha.activa = false;
  await cancha.save();
}

module.exports = {
  listar,
  obtener,
  disponibilidad,
  crear,
  actualizar,
  eliminar,
};
