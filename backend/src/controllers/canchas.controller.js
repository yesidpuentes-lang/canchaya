const { matchedData } = require('express-validator');
const servicio = require('../services/canchas.service');

// En Express 5 los controladores async propagan sus errores al manejador central automáticamente.

async function listar(req, res) {
  const filtros = matchedData(req, { locations: ['query'] });
  res.status(200).json(await servicio.listar(filtros));
}

async function obtener(req, res) {
  res.status(200).json(await servicio.obtener(req.params.id));
}

async function disponibilidad(req, res) {
  const { fecha } = matchedData(req, { locations: ['query'] });
  res.status(200).json(await servicio.disponibilidad(req.params.id, fecha));
}

async function crear(req, res) {
  const cancha = await servicio.crear(req.body, req.usuario.id);
  res.status(201).location(`/api/canchas/${cancha._id}`).json(cancha);
}

async function actualizar(req, res) {
  res.status(200).json(await servicio.actualizar(req.params.id, req.body));
}

async function eliminar(req, res) {
  await servicio.eliminar(req.params.id);
  res.status(204).end();
}

module.exports = { listar, obtener, disponibilidad, crear, actualizar, eliminar };
