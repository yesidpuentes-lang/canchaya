const jwt = require("jsonwebtoken");
const config = require("../config");
const ApiError = require("../utils/ApiError");

/** Exige un JWT válido en Authorization: Bearer <token>. */
function requiereAuth(req, _res, next) {
  const cabecera = req.headers.authorization || "";
  const [tipo, token] = cabecera.split(" ");

  if (tipo !== "Bearer" || !token) {
    return next(
      ApiError.noAutenticado(
        "Falta el token. Envíe la cabecera Authorization: Bearer <token>."
      )
    );
  }

  try {
    const datos = jwt.verify(token, config.jwtSecret);

    req.usuario = {
      id: datos.sub,
      email: datos.email,
      rol: datos.rol,
    };

    if (datos.tipoToken !== undefined) {
      req.usuario.tipoToken = datos.tipoToken;
    }

    if (datos.telefono !== undefined) {
      req.usuario.telefono = datos.telefono;
    }

    return next();
  } catch (err) {
    const mensaje =
      err.name === "TokenExpiredError"
        ? "El token expiró. Inicie sesión de nuevo."
        : "Token inválido.";

    return next(ApiError.noAutenticado(mensaje));
  }
}

/** Exige uno de los roles indicados. */
function requiereRol(...roles) {
  return (req, _res, next) => {
    if (!req.usuario || !roles.includes(req.usuario.rol)) {
      return next(ApiError.prohibido());
    }

    return next();
  };
}

/** Exige un token exclusivo de administrador. */
function requiereAdmin(req, _res, next) {
  if (
    !req.usuario ||
    req.usuario.tipoToken !== "admin" ||
    req.usuario.rol !== "admin"
  ) {
    return next(ApiError.prohibido());
  }

  return next();
}

/** Exige un token exclusivo de cliente vinculado a un teléfono válido. */
function requiereCliente(req, _res, next) {
  const telefono = req.usuario?.telefono;

  if (
    req.usuario?.tipoToken !== "cliente" ||
    typeof telefono !== "string" ||
    !/^\d{7,10}$/.test(telefono)
  ) {
    return next(ApiError.prohibido());
  }

  req.cliente = { telefono };
  return next();
}

/** Permite administrar reservas a administradores y clientes autenticados. */
function requiereAdminOCliente(req, _res, next) {
  if (req.usuario?.tipoToken === "admin" && req.usuario?.rol === "admin") {
    return next();
  }

  const telefono = req.usuario?.telefono;

  if (
    req.usuario?.tipoToken === "cliente" &&
    typeof telefono === "string" &&
    /^\d{7,10}$/.test(telefono)
  ) {
    req.cliente = { telefono };
    return next();
  }

  return next(ApiError.prohibido());
}

module.exports = {
  requiereAuth,
  requiereRol,
  requiereAdmin,
  requiereCliente,
  soloAdmin: [requiereAuth, requiereAdmin],
  soloCliente: [requiereAuth, requiereCliente],
  requiereAdminOCliente,
  soloAdminOCliente: [requiereAuth, requiereAdminOCliente],
};
