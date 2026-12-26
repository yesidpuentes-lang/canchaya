const { body, query } = require("express-validator");
const { ESTADOS } = require("../models/Reserva");
const { REGEX_HORA } = require("../utils/horas");
const { idValido, fechaQuery } = require("./comunes");

function reglasCuerpo(esCreacion) {
  // El mensaje se pasa a body() para que aplique a todos los validadores de la cadena.
  // En creación primero se exige que el campo exista (mensaje "es obligatorio") y luego su formato.
  const campo = (nombre, mensaje) =>
    esCreacion
      ? body(nombre, mensaje)
          .exists({ values: "null" })
          .withMessage(`${nombre} es obligatorio.`)
          .bail()
      : body(nombre, mensaje).optional();
  return [
    campo("cancha", "cancha debe ser el id de una cancha.").isMongoId(),
    campo("clienteNombre", "clienteNombre: entre 3 y 80 caracteres.")
      .isString()
      .trim()
      .isLength({ min: 3, max: 80 }),
    body("clienteTelefono")
      .optional()
      .isString()
      .trim()
      .matches(/^\d{7,10}$/)
      .withMessage("clienteTelefono debe tener entre 7 y 10 dígitos."),
    campo("fecha", "fecha debe tener formato AAAA-MM-DD.").matches(
      /^\d{4}-\d{2}-\d{2}$/
    ),
    campo("horaInicio", "horaInicio debe tener formato HH:mm.").matches(
      REGEX_HORA
    ),
    campo("horaFin", "horaFin debe tener formato HH:mm.").matches(REGEX_HORA),
    body("notas")
      .optional()
      .isString()
      .isLength({ max: 300 })
      .withMessage("notas: máximo 300 caracteres."),
    ...(esCreacion
      ? []
      : [
          body("estado")
            .optional()
            .isIn(ESTADOS)
            .withMessage(`estado debe ser uno de: ${ESTADOS.join(", ")}.`),
        ]),
  ];
}

const listar = [
  query("cancha")
    .optional()
    .isMongoId()
    .withMessage("cancha debe ser un id válido."),
  query("estado")
    .optional()
    .isIn(ESTADOS)
    .withMessage(`estado debe ser uno de: ${ESTADOS.join(", ")}.`),
  fechaQuery("fecha"),
  fechaQuery("desde"),
  fechaQuery("hasta"),
];

module.exports = {
  listar,
  porId: [idValido()],
  crear: reglasCuerpo(true),
  actualizar: [idValido(), ...reglasCuerpo(false)],
};
