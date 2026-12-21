const jwt = require('jsonwebtoken');
const config = require('../config');
const ApiError = require('../utils/ApiError');

/** Exige un JWT válido en la cabecera Authorization: Bearer <token>. Responde 401 si falta o no sirve. */
function requiereAuth(req, _res, next) {
  const cabecera = req.headers.authorization || '';
  const [tipo, token] = cabecera.split(' ');
  if (tipo !== 'Bearer' || !token) {
    return next(ApiError.noAutenticado('Falta el token. Envíe la cabecera Authorization: Bearer <token>.'));
  }
  try {
    const datos = jwt.verify(token, config.jwtSecret);
    req.usuario = { id: datos.sub, email: datos.email, rol: datos.rol };
    return next();
  } catch (err) {
    const mensaje = err.name === 'TokenExpiredError' ? 'El token expiró. Inicie sesión de nuevo.' : 'Token inválido.';
    return next(ApiError.noAutenticado(mensaje));
  }
}

/** Exige que el usuario autenticado tenga uno de los roles indicados. Responde 403 si no. */
function requiereRol(...roles) {
  return (req, _res, next) => {
    if (!req.usuario || !roles.includes(req.usuario.rol)) {
      return next(ApiError.prohibido());
    }
    return next();
  };
}

module.exports = { requiereAuth, requiereRol, soloAdmin: [requiereAuth, requiereRol('admin')] };
