const Inasistencia = require("../models/Inasistencia");

const DIAS_BLOQUEO = 7;

async function obtenerBloqueo(telefono) {
  const ahora = new Date();

  const desde = new Date(ahora);
  desde.setFullYear(desde.getFullYear() - 1);

  const registros = await Inasistencia.find({
    telefono,
    createdAt: { $gte: desde, $lte: ahora },
  })
    .sort({ createdAt: -1 })
    .limit(2)
    .lean();

  if (registros.length < 2) {
    return null;
  }

  const ultimaInasistencia = registros[0].createdAt;

  const bloqueadoHasta = new Date(
    ultimaInasistencia.getTime() + DIAS_BLOQUEO * 24 * 60 * 60 * 1000
  );

  if (ahora >= bloqueadoHasta) {
    return null;
  }

  return {
    bloqueado: true,
    bloqueadoHasta,
    inasistencias: registros.length,
  };
}

module.exports = {
  obtenerBloqueo,
};
