const { matchedData } = require("express-validator");
const servicio = require("../services/reservas.service");

async function listar(req, res) {
  const filtros = matchedData(req, { locations: ["query"] });
  res.status(200).json(await servicio.listar(filtros, req.cliente));
}

async function obtener(req, res) {
  res.status(200).json(await servicio.obtener(req.params.id, req.cliente));
}

async function crear(req, res) {
  const reserva = await servicio.crear(req.body, req.cliente);
  res.status(201).location(`/api/reservas/${reserva._id}`).json(reserva);
}

async function actualizar(req, res) {
  res
    .status(200)
    .json(await servicio.actualizar(req.params.id, req.body, req.cliente));
}

async function cancelar(req, res) {
  res.status(200).json(await servicio.cancelar(req.params.id, req.cliente));
}

async function eliminar(req, res) {
  await servicio.eliminar(req.params.id);
  res.status(204).end();
}

async function registrarInasistencia(req, res) {
  const inasistencia = await servicio.registrarInasistencia(
    req.params.id,
    req.usuario.id
  );

  res.status(201).json(inasistencia);
}

module.exports = {
  listar,
  obtener,
  crear,
  actualizar,
  cancelar,
  eliminar,
  registrarInasistencia,
};
