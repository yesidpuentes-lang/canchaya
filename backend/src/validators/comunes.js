const { param, query } = require('express-validator');

const idValido = (nombre = 'id') => param(nombre).isMongoId().withMessage('El id no es un identificador válido.');
const fechaQuery = (nombre) =>
  query(nombre).optional().matches(/^\d{4}-\d{2}-\d{2}$/).withMessage(`${nombre} debe tener formato AAAA-MM-DD.`);

module.exports = { idValido, fechaQuery };
