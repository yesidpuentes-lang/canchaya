/**
 * Cliente HTTP de la API REST de CanchaYa.
 *
 * La URL base se toma de la variable de entorno VITE_API_URL (ver .env.example),
 * así el mismo código funciona en local y contra Cloud Run.
 */
export const API_URL = (
  import.meta.env.VITE_API_URL || "http://localhost:3000/api"
).replace(/\/+$/, "");

const CLAVE_TOKEN = "canchaya_token";
const CLAVE_TOKEN_CLIENTE = "canchaya_cliente_token";

export const sesion = {
  obtenerToken: () => localStorage.getItem(CLAVE_TOKEN),
  guardarToken: (token) => localStorage.setItem(CLAVE_TOKEN, token),
  borrarToken: () => localStorage.removeItem(CLAVE_TOKEN),
};

export const sesionCliente = {
  obtenerToken: () => localStorage.getItem(CLAVE_TOKEN_CLIENTE),
  guardarToken: (token) => localStorage.setItem(CLAVE_TOKEN_CLIENTE, token),
  borrarToken: () => localStorage.removeItem(CLAVE_TOKEN_CLIENTE),
};

/** Error con el código HTTP y el formato { error: { codigo, mensaje, detalles } } de la API. */
export class ApiError extends Error {
  constructor(estado, mensaje, codigo, detalles = []) {
    super(mensaje);
    this.name = "ApiError";
    this.estado = estado;
    this.codigo = codigo;
    this.detalles = detalles;
  }
}

const MENSAJES_POR_ESTADO = {
  400: "Los datos enviados no son válidos.",
  401: "Tu sesión expiró o no has iniciado sesión.",
  403: "No tienes permisos para esta acción.",
  404: "El recurso solicitado no existe.",
  409: "La operación entra en conflicto con datos existentes.",
  500: "Error interno del servidor. Intenta de nuevo más tarde.",
};

function construirQuery(params = {}) {
  const query = new URLSearchParams();
  Object.entries(params).forEach(([clave, valor]) => {
    if (valor !== undefined && valor !== null && valor !== "")
      query.append(clave, valor);
  });
  const texto = query.toString();
  return texto ? `?${texto}` : "";
}

async function solicitar(
  ruta,
  { metodo = "GET", cuerpo, params, tipoSesion = "admin" } = {}
) {
  const cabeceras = { Accept: "application/json" };
  if (cuerpo !== undefined) cabeceras["Content-Type"] = "application/json";

  const sesiones = {
    admin: {
      obtenerToken: sesion.obtenerToken,
      borrarToken: sesion.borrarToken,
      evento: "canchaya:sesion-expirada",
    },
    cliente: {
      obtenerToken: sesionCliente.obtenerToken,
      borrarToken: sesionCliente.borrarToken,
      evento: "canchaya:sesion-cliente-expirada",
    },
    ninguna: null,
  };

  const sesionActiva = sesiones[tipoSesion];

  if (
    tipoSesion !== "admin" &&
    tipoSesion !== "cliente" &&
    tipoSesion !== "ninguna"
  ) {
    throw new Error("Tipo de sesión no válido.");
  }

  const token = sesionActiva?.obtenerToken();
  if (token) cabeceras.Authorization = `Bearer ${token}`;

  let respuesta;
  try {
    respuesta = await fetch(`${API_URL}${ruta}${construirQuery(params)}`, {
      method: metodo,
      headers: cabeceras,
      body: cuerpo !== undefined ? JSON.stringify(cuerpo) : undefined,
    });
  } catch {
    throw new ApiError(
      0,
      "No se pudo conectar con el servidor. Revisa tu conexión o la URL de la API.",
      "SIN_CONEXION"
    );
  }

  if (respuesta.status === 204) return null;

  const datos = await respuesta.json().catch(() => null);

  if (!respuesta.ok) {
    const error = datos?.error ?? {};

    if (respuesta.status === 401 && sesionActiva) {
      sesionActiva.borrarToken();
      window.dispatchEvent(new Event(sesionActiva.evento));
    }

    throw new ApiError(
      respuesta.status,
      error.mensaje ||
        datos?.mensaje ||
        MENSAJES_POR_ESTADO[respuesta.status] ||
        `Error ${respuesta.status}`,
      error.codigo,
      error.detalles || []
    );
  }

  return datos;
}

/** Acepta respuestas tipo arreglo o envueltas ({ datos: [...] }, { data: [...] }, etc.). */
function comoLista(datos, ...claves) {
  if (Array.isArray(datos)) return datos;
  for (const clave of [...claves, "datos", "data", "items", "resultados"]) {
    if (Array.isArray(datos?.[clave])) return datos[clave];
  }
  return [];
}

/** Acepta el objeto directo o envuelto ({ datos: {...} }). */
function comoObjeto(datos, clave) {
  return datos?.[clave] ?? datos?.datos ?? datos?.data ?? datos;
}

export const authApi = {
  login: (email, password) =>
    solicitar("/auth/login", { metodo: "POST", cuerpo: { email, password } }),
};

export const clienteAuthApi = {
  solicitarCodigo: (telefono) =>
    solicitar("/auth/cliente/solicitar-codigo", {
      metodo: "POST",
      cuerpo: { telefono },
      tipoSesion: "ninguna",
    }),

  verificarCodigo: (telefono, codigo) =>
    solicitar("/auth/cliente/verificar-codigo", {
      metodo: "POST",
      cuerpo: { telefono, codigo },
      tipoSesion: "ninguna",
    }),
};

export const canchasApi = {
  listar: async (filtros) =>
    comoLista(await solicitar("/canchas", { params: filtros }), "canchas"),
  obtener: async (id) =>
    comoObjeto(await solicitar(`/canchas/${id}`), "cancha"),
  disponibilidad: async (id, fecha) => {
    const datos = await solicitar(`/canchas/${id}/disponibilidad`, {
      params: { fecha },
    });
    return comoLista(datos, "ocupados", "horariosOcupados", "reservas");
  },
  crear: async (cancha) =>
    comoObjeto(
      await solicitar("/canchas", { metodo: "POST", cuerpo: cancha }),
      "cancha"
    ),
  actualizar: async (id, cancha) =>
    comoObjeto(
      await solicitar(`/canchas/${id}`, { metodo: "PUT", cuerpo: cancha }),
      "cancha"
    ),
  eliminar: (id) => solicitar(`/canchas/${id}`, { metodo: "DELETE" }),
};

export const reservasApi = {
  listar: async (filtros = {}, { tipoSesion = "admin" } = {}) =>
    comoLista(
      await solicitar("/reservas", { params: filtros, tipoSesion }),
      "reservas"
    ),

  obtener: async (id, { tipoSesion = "admin" } = {}) =>
    comoObjeto(await solicitar(`/reservas/${id}`, { tipoSesion }), "reserva"),

  crear: async (reserva, { tipoSesion = "admin" } = {}) =>
    comoObjeto(
      await solicitar("/reservas", {
        metodo: "POST",
        cuerpo: reserva,
        tipoSesion,
      }),
      "reserva"
    ),

  actualizar: async (id, reserva, { tipoSesion = "admin" } = {}) =>
    comoObjeto(
      await solicitar(`/reservas/${id}`, {
        metodo: "PUT",
        cuerpo: reserva,
        tipoSesion,
      }),
      "reserva"
    ),

  cancelar: async (id, { tipoSesion = "admin" } = {}) =>
    comoObjeto(
      await solicitar(`/reservas/${id}/cancelar`, {
        metodo: "PATCH",
        tipoSesion,
      }),
      "reserva"
    ),

  eliminar: (id, { tipoSesion = "admin" } = {}) =>
    solicitar(`/reservas/${id}`, {
      metodo: "DELETE",
      tipoSesion,
    }),
};

export const saludApi = {
  verificar: () => solicitar("/health"),
};
