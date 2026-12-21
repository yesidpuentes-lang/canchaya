const { matchedData } = require('express-validator');
const servicio = require('../services/reservas.service');

async function listar(req, res) {
  const filtros = matchedData(req, { locations: ['query'] });
  res.status(200).json(await servicio.listar(filtros));
}

async function obtener(req, res) {
  res.status(200).json(await servicio.obtener(req.params.id));
}

async function crear(req, res) {
  const reserva = await servicio.crear(req.body);
  res.status(201).location(`/api/reservas/${reserva._id}`).json(reserva);
}

async function actualizar(req, res) {
  res.status(200).json(await servicio.actualizar(req.params.id, req.body));
}

async function cancelar(req, res) {
  res.status(200).json(await servicio.cancelar(req.params.id));
}

async function eliminar(req, res) {
  await servicio.eliminar(req.params.id);
  res.status(204).end();
}

module.exports = { listar, obtener, crear, actualizar, cancelar, eliminar };
