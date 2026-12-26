const { body } = require("express-validator");

module.exports = {
  login: [
    body("email")
      .isEmail()
      .withMessage("email no es válido.")
      .normalizeEmail({ gmail_remove_dots: false }),
    body("password")
      .isString()
      .notEmpty()
      .withMessage("password es obligatorio."),
  ],

  solicitarCodigo: [
    body("telefono")
      .isString()
      .matches(/^\d{7,10}$/)
      .withMessage("El teléfono debe contener entre 7 y 10 dígitos."),
  ],

  verificarCodigo: [
    body("telefono")
      .isString()
      .matches(/^\d{7,10}$/)
      .withMessage("El teléfono debe contener entre 7 y 10 dígitos."),

    body("codigo")
      .isString()
      .matches(/^\d{6}$/)
      .withMessage("El código debe contener exactamente 6 dígitos."),
  ],
};
