const mongoose = require('mongoose');
const ApiError = require('../utils/ApiError');

/** 404 para cualquier ruta que no exista. */
function rutaNoEncontrada(req, _res, next) {
  next(new ApiError(404, 'RUTA_NO_ENCONTRADA', `No existe la ruta ${req.method} ${req.originalUrl}.`));
}

/**
 * Manejador central de errores: traduce cualquier excepción al formato uniforme
 * { error: { codigo, mensaje, detalles } } con el código HTTP correcto.
 */
// eslint-disable-next-line no-unused-vars
function manejadorErrores(err, req, res, _next) {
  let error = err;

  if (err instanceof ApiError) {
    // ya viene con status y código
  } else if (err instanceof mongoose.Error.ValidationError) {
    const detalles = Object.values(err.errors).map((e) => ({ campo: e.path, mensaje: e.message, valor: e.value }));
    error = ApiError.solicitudInvalida('La solicitud tiene datos inválidos.', detalles);
  } else if (err instanceof mongoose.Error.CastError) {
    error = ApiError.solicitudInvalida(`El valor '${err.value}' no es válido para ${err.path}.`, [], 'ID_INVALIDO');
  } else if (err && err.code === 11000) {
    const campo = Object.keys(err.keyValue || err.keyPattern || {})[0] || 'campo';
    error = ApiError.conflicto('DUPLICADO', `Ya existe un registro con ese ${campo}.`, [{ campo }]);
  } else if (err && err.type === 'entity.parse.failed') {
    error = ApiError.solicitudInvalida('El cuerpo de la solicitud no es un JSON válido.', [], 'JSON_INVALIDO');
  } else if (err && err.message && err.message.startsWith('CORS')) {
    error = new ApiError(403, 'CORS_NO_PERMITIDO', err.message);
  } else {
    // Error no controlado: se registra en el servidor, pero no se expone la traza al cliente.
    if (process.env.NODE_ENV !== 'test') console.error(err);
    error = new ApiError(500, 'ERROR_INTERNO', 'Ocurrió un error inesperado en el servidor.');
  }

  res.status(error.status).json({
    error: { codigo: error.codigo, mensaje: error.message, detalles: error.detalles || [] },
  });
}

module.exports = { rutaNoEncontrada, manejadorErrores };
