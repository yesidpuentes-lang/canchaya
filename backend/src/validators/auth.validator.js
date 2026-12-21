const { body } = require('express-validator');

module.exports = {
  login: [
    body('email').isEmail().withMessage('email no es válido.').normalizeEmail({ gmail_remove_dots: false }),
    body('password').isString().notEmpty().withMessage('password es obligatorio.'),
  ],
};
