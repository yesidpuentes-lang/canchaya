const jwt = require('jsonwebtoken');
const config = require('../config');
const Usuario = require('../models/Usuario');
const ApiError = require('../utils/ApiError');

async function login(email, password) {
  const usuario = await Usuario.findOne({ email: String(email).toLowerCase() }).select('+password');
  // Mismo mensaje si el email no existe o la contraseña falla, para no revelar qué cuentas existen.
  if (!usuario || !(await usuario.compararPassword(password))) {
    throw new ApiError(401, 'CREDENCIALES_INVALIDAS', 'Email o contraseña incorrectos.');
  }
  const token = jwt.sign({ sub: usuario._id.toString(), email: usuario.email, rol: usuario.rol, tipoToken: 'admin' }, config.jwtSecret, {
    expiresIn: config.jwtExpiraEn,
  });
  return {
    token,
    tipo: 'Bearer',
    expiraEn: config.jwtExpiraEn,
    usuario: { _id: usuario._id, nombre: usuario.nombre, email: usuario.email, rol: usuario.rol },
  };
}

async function perfil(id) {
  const usuario = await Usuario.findById(id);
  if (!usuario) throw ApiError.noAutenticado('El usuario del token ya no existe.');
  return usuario;
}

module.exports = { login, perfil };
