const { validationResult } = require('express-validator');
const ApiError = require('../utils/ApiError');

/** Recoge los errores de express-validator y responde 400 con el detalle por campo. */
function validar(req, _res, next) {
  const resultado = validationResult(req);
  if (resultado.isEmpty()) return next();
  const detalles = resultado.array({ onlyFirstError: true }).map((e) => ({
    campo: e.path,
    mensaje: e.msg,
    valor: e.value,
  }));
  return next(ApiError.solicitudInvalida('La solicitud tiene datos inválidos.', detalles));
}

module.exports = validar;
