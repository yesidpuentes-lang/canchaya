const { body, query } = require('express-validator');
const { DEPORTES } = require('../models/Cancha');
const { REGEX_HORA } = require('../utils/horas');
const { idValido } = require('./comunes');

/** Reglas comunes; en PUT todos los campos son opcionales (actualización parcial). */
function reglasCuerpo(esCreacion) {
  // El mensaje se pasa a body() para que aplique a todos los validadores de la cadena.
  // En creación primero se exige que el campo exista (mensaje "es obligatorio") y luego su formato.
  const campo = (nombre, mensaje) =>
    esCreacion
      ? body(nombre, mensaje).exists({ values: 'null' }).withMessage(`${nombre} es obligatorio.`).bail()
      : body(nombre, mensaje).optional();
  return [
    campo('nombre', 'nombre: entre 3 y 80 caracteres.').isString().trim().isLength({ min: 3, max: 80 }),
    campo('deporte', `deporte debe ser uno de: ${DEPORTES.join(', ')}.`).isIn(DEPORTES),
    campo('ubicacion', 'ubicacion: entre 3 y 150 caracteres.').isString().trim().isLength({ min: 3, max: 150 }),
    campo('precioHora', 'precioHora debe ser un número mayor o igual a 0.').isFloat({ min: 0 }).toFloat(),
    body('descripcion').optional().isString().isLength({ max: 500 }).withMessage('descripcion: máximo 500 caracteres.'),
    body('imagenUrl').optional({ values: 'falsy' }).isURL().withMessage('imagenUrl debe ser una URL válida.'),
    body('horaApertura').optional().matches(REGEX_HORA).withMessage('horaApertura debe tener formato HH:mm.'),
    body('horaCierre').optional().matches(REGEX_HORA).withMessage('horaCierre debe tener formato HH:mm.'),
    body('activa').optional().isBoolean({ strict: true }).withMessage('activa debe ser true o false.'),
  ];
}

const listar = [
  query('deporte').optional().isIn(DEPORTES).withMessage(`deporte debe ser uno de: ${DEPORTES.join(', ')}.`),
  query('activa').optional().isIn(['true', 'false']).withMessage('activa debe ser true o false.').toBoolean(),
  query('q').optional().isString().isLength({ max: 80 }),
];

const disponibilidad = [
  idValido(),
  query('fecha').exists({ values: 'falsy' }).withMessage('El parámetro fecha es obligatorio.')
    .bail().matches(/^\d{4}-\d{2}-\d{2}$/).withMessage('fecha debe tener formato AAAA-MM-DD.'),
];

module.exports = {
  listar,
  porId: [idValido()],
  disponibilidad,
  crear: reglasCuerpo(true),
  actualizar: [idValido(), ...reglasCuerpo(false)],
};
