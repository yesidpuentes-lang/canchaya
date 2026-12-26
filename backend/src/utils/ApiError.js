/**
 * Error de negocio con código HTTP. El manejador de errores lo convierte en
 * la respuesta uniforme { error: { codigo, mensaje, detalles } }.
 */
class ApiError extends Error {
  constructor(status, codigo, mensaje, detalles = []) {
    super(mensaje);
    this.status = status;
    this.codigo = codigo;
    this.detalles = detalles;
  }

  static solicitudInvalida(mensaje, detalles = [], codigo = "DATOS_INVALIDOS") {
    return new ApiError(400, codigo, mensaje, detalles);
  }

  static noAutenticado(
    mensaje = "Debe iniciar sesión para realizar esta operación."
  ) {
    return new ApiError(401, "NO_AUTENTICADO", mensaje);
  }

  static prohibido(
    mensaje = "No tiene permisos para realizar esta operación."
  ) {
    return new ApiError(403, "PROHIBIDO", mensaje);
  }

  static noEncontrado(entidad = "Entidad") {
    return new ApiError(404, "NO_ENCONTRADO", `${entidad} no encontrada.`);
  }

  static conflicto(codigo, mensaje, detalles = []) {
    return new ApiError(409, codigo, mensaje, detalles);
  }

  static demasiadasSolicitudes(
    mensaje = "Demasiadas solicitudes. Inténtelo más tarde."
  ) {
    return new ApiError(429, "LIMITE_SOLICITUDES", mensaje);
  }
}

module.exports = ApiError;
