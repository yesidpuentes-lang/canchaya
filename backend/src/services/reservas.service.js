const Cancha = require("../models/Cancha");
const Reserva = require("../models/Reserva");
const Inasistencia = require("../models/Inasistencia");
const inasistenciasService = require("./inasistencias.service");
const ApiError = require("../utils/ApiError");
const {
  duracionHoras,
  ahoraNegocio,
  esFechaValida,
} = require("../utils/horas");

const CAMPOS_EDITABLES_ADMIN = [
  "cancha",
  "clienteNombre",
  "clienteTelefono",
  "fecha",
  "horaInicio",
  "horaFin",
  "estado",
  "notas",
];

const CAMPOS_EDITABLES_CLIENTE = [
  "cancha",
  "clienteNombre",
  "fecha",
  "horaInicio",
  "horaFin",
  "notas",
];

const POBLAR_CANCHA = {
  path: "cancha",
  select: "nombre deporte ubicacion precioHora horaApertura horaCierre activa",
};

const MAX_RESERVAS_FUTURAS = 2;

function soloEditables(datos, cliente, esCreacion = false) {
  const camposPermitidos = cliente
    ? esCreacion
      ? [...CAMPOS_EDITABLES_CLIENTE, "clienteTelefono"]
      : CAMPOS_EDITABLES_CLIENTE
    : CAMPOS_EDITABLES_ADMIN;

  return Object.fromEntries(
    Object.entries(datos).filter(([k]) => camposPermitidos.includes(k))
  );
}

async function listar({ cancha, fecha, estado, desde, hasta } = {}, cliente) {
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
  if (cliente) {
    filtro.clienteTelefono = cliente.telefono;
  }

  return Reserva.find(filtro)
    .populate(POBLAR_CANCHA)
    .sort({ fecha: 1, horaInicio: 1 });
}

async function obtener(id, cliente) {
  const filtro = cliente
    ? { _id: id, clienteTelefono: cliente.telefono }
    : { _id: id };

  const reserva = await Reserva.findOne(filtro).populate(POBLAR_CANCHA);
  if (!reserva) throw ApiError.noEncontrado("Reserva");
  return reserva;
}

/**
 * Reglas de negocio de una reserva confirmada (RF-04, RF-05, RF-06).
 * Devuelve la cancha para calcular el valor. Lanza 400, 404 o 409.
 */
async function validarReglas(
  { cancha: canchaId, fecha, horaInicio, horaFin },
  idExcluir
) {
  if (!esFechaValida(fecha)) {
    throw ApiError.solicitudInvalida(
      `La fecha ${fecha} no existe en el calendario.`,
      [],
      "FECHA_INVALIDA"
    );
  }
  if (horaFin <= horaInicio) {
    throw ApiError.solicitudInvalida(
      "La hora de fin debe ser posterior a la hora de inicio.",
      [],
      "HORARIO_INVALIDO"
    );
  }

  const ahora = ahoraNegocio();
  if (
    fecha < ahora.fecha ||
    (fecha === ahora.fecha && horaInicio < ahora.hora)
  ) {
    throw ApiError.solicitudInvalida(
      "No se puede reservar en una fecha u hora que ya pasó.",
      [],
      "FECHA_PASADA"
    );
  }

  const cancha = await Cancha.findById(canchaId);
  if (!cancha || !cancha.activa) {
    throw new ApiError(
      404,
      "CANCHA_NO_DISPONIBLE",
      "La cancha no existe o no está activa."
    );
  }

  if (horaInicio < cancha.horaApertura || horaFin > cancha.horaCierre) {
    throw ApiError.solicitudInvalida(
      `La cancha atiende de ${cancha.horaApertura} a ${cancha.horaCierre}.`,
      [],
      "FUERA_DE_HORARIO"
    );
  }

  // Dos intervalos [a,b) y [c,d) se cruzan si a < d y c < b.
  const filtroCruce = {
    cancha: canchaId,
    fecha,
    estado: "confirmada",
    horaInicio: { $lt: horaFin },
    horaFin: { $gt: horaInicio },
  };
  if (idExcluir) filtroCruce._id = { $ne: idExcluir };
  const cruce = await Reserva.findOne(filtroCruce).select("horaInicio horaFin");
  if (cruce) {
    throw ApiError.conflicto(
      "HORARIO_OCUPADO",
      `La cancha ya tiene una reserva entre ${cruce.horaInicio} y ${cruce.horaFin} el ${fecha}.`,
      [
        {
          reservaId: cruce._id,
          horaInicio: cruce.horaInicio,
          horaFin: cruce.horaFin,
        },
      ]
    );
  }

  return cancha;
}

function calcularValor(cancha, horaInicio, horaFin) {
  return Math.round(cancha.precioHora * duracionHoras(horaInicio, horaFin));
}

async function validarLimiteReservas(telefono, idExcluir) {
  const { fecha, hora } = ahoraNegocio();

  const filtro = {
    clienteTelefono: telefono,
    estado: "confirmada",
    $or: [
      { fecha: { $gt: fecha } },
      {
        fecha,
        horaInicio: { $gt: hora },
      },
    ],
  };

  if (idExcluir) {
    filtro._id = { $ne: idExcluir };
  }

  const futuras = await Reserva.countDocuments(filtro);

  if (futuras >= MAX_RESERVAS_FUTURAS) {
    throw ApiError.conflicto(
      "LIMITE_RESERVAS_FUTURAS",
      `El número de teléfono ya tiene ${MAX_RESERVAS_FUTURAS} reservas futuras confirmadas.`
    );
  }
}

async function crear(datos, cliente) {
  if (cliente) {
    const bloqueo = await inasistenciasService.obtenerBloqueo(cliente.telefono);

    if (bloqueo) {
      throw ApiError.prohibido(
        `Su número está bloqueado por inasistencias hasta ${bloqueo.bloqueadoHasta.toLocaleString(
          "es-CO"
        )}.`
      );
    }
  }

  if (cliente) {
    datos = { ...datos, clienteTelefono: cliente.telefono };
  } else if (!datos.clienteTelefono) {
    throw ApiError.solicitudInvalida("El teléfono del cliente es obligatorio.");
  }
  await validarLimiteReservas(datos.clienteTelefono);
  const reserva = new Reserva({
    ...soloEditables(datos, cliente, true),
    estado: "confirmada",
    valorTotal: 0,
  });
  // Primero la validación del esquema (formatos y obligatorios) y luego las reglas de negocio.
  await reserva.validate();
  const cancha = await validarReglas(reserva);
  reserva.valorTotal = calcularValor(
    cancha,
    reserva.horaInicio,
    reserva.horaFin
  );
  await reserva.save();
  return reserva.populate(POBLAR_CANCHA);
}

async function actualizar(id, datos, cliente) {
  const camposPermitidos = cliente
    ? CAMPOS_EDITABLES_CLIENTE
    : CAMPOS_EDITABLES_ADMIN;

  const camposNoPermitidos = Object.keys(datos).filter(
    (campo) => !camposPermitidos.includes(campo)
  );

  if (camposNoPermitidos.length > 0) {
    throw ApiError.prohibido(
      `No puedes modificar los siguientes campos: ${camposNoPermitidos.join(
        ", "
      )}.`
    );
  }

  const filtro = cliente
    ? { _id: id, clienteTelefono: cliente.telefono }
    : { _id: id };

  const reserva = await Reserva.findOne(filtro);
  if (!reserva) throw ApiError.noEncontrado("Reserva");

  if (cliente) {
    const bloqueo = await inasistenciasService.obtenerBloqueo(cliente.telefono);

    if (bloqueo) {
      throw ApiError.prohibido(
        `Su número está bloqueado por inasistencias hasta ${bloqueo.bloqueadoHasta.toLocaleString(
          "es-CO"
        )}.`
      );
    }
  }

  const estadoAnterior = reserva.estado;

  if (cliente && estadoAnterior === "cancelada") {
    throw ApiError.prohibido(
      "Esta reserva está cancelada y no puede modificarse. Si necesita cambiar algún dato, debe comunicarse directamente con el establecimiento."
    );
  }

  if (reserva.estado === "confirmada" || datos.estado === "confirmada") {
    await validarLimiteReservas(
      datos.clienteTelefono || reserva.clienteTelefono,
      reserva._id
    );
  }
  reserva.set(soloEditables(datos, cliente));
  await reserva.validate();

  // Se revalida la disponibilidad si cambia el horario o la cancha, o si se reactiva una reserva cancelada (RF-07).
  const cambioHorario = ["cancha", "fecha", "horaInicio", "horaFin"].some((c) =>
    reserva.isModified(c)
  );
  const reactivada =
    estadoAnterior === "cancelada" && reserva.estado === "confirmada";
  if (reserva.estado === "confirmada" && (cambioHorario || reactivada)) {
    const cancha = await validarReglas(reserva, reserva._id);
    reserva.valorTotal = calcularValor(
      cancha,
      reserva.horaInicio,
      reserva.horaFin
    );
  }

  await reserva.save();
  return reserva.populate(POBLAR_CANCHA);
}

async function cancelar(id, cliente) {
  const filtro = cliente
    ? { _id: id, clienteTelefono: cliente.telefono }
    : { _id: id };

  const reserva = await Reserva.findOne(filtro);
  if (!reserva) throw ApiError.noEncontrado("Reserva");
  if (cliente && reserva.estado === "cancelada") {
    throw ApiError.prohibido(
      "Esta reserva ya está cancelada. Si necesita realizar algún cambio, debe comunicarse directamente con el establecimiento."
    );
  }
  reserva.estado = "cancelada";
  await reserva.save();
  return reserva.populate(POBLAR_CANCHA);
}

async function eliminar(id) {
  const reserva = await Reserva.findById(id);

  if (!reserva) throw ApiError.noEncontrado("Reserva");

  reserva.estado = "cancelada";
  await reserva.save();
}

async function registrarInasistencia(id, registradaPor) {
  const reserva = await Reserva.findById(id);

  if (!reserva) {
    throw ApiError.noEncontrado("Reserva");
  }

  if (reserva.estado !== "confirmada") {
    throw ApiError.conflicto(
      "RESERVA_NO_CONFIRMADA",
      "Solo se puede registrar una inasistencia para una reserva confirmada."
    );
  }

  const { fecha, hora } = ahoraNegocio();

  if (
    reserva.fecha > fecha ||
    (reserva.fecha === fecha && reserva.horaFin > hora)
  ) {
    throw ApiError.conflicto(
      "RESERVA_NO_FINALIZADA",
      "No se puede registrar una inasistencia antes de finalizar la reserva."
    );
  }

  const existente = await Inasistencia.findOne({ reserva: reserva._id });

  if (existente) {
    throw ApiError.conflicto(
      "INASISTENCIA_YA_REGISTRADA",
      "Ya existe una inasistencia registrada para esta reserva."
    );
  }

  const inasistencia = await Inasistencia.create({
    reserva: reserva._id,
    telefono: reserva.clienteTelefono,
    registradaPor,
  });

  return inasistencia;
}

module.exports = {
  listar,
  obtener,
  crear,
  actualizar,
  cancelar,
  eliminar,
  registrarInasistencia,
  validarReglas,
};
