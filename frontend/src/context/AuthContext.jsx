import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { authApi, sesion, sesionCliente } from "../services/api";

const AuthContext = createContext(null);

function leerToken(token) {
  try {
    const payload = JSON.parse(
      atob(token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/"))
    );

    if (payload.exp && payload.exp * 1000 < Date.now()) {
      return null;
    }

    return payload;
  } catch {
    return null;
  }
}

export function AuthProvider({ children }) {
  const [usuario, setUsuario] = useState(() => {
    const token = sesion.obtenerToken();
    const payload = token ? leerToken(token) : null;

    if (
      token &&
      (!payload || payload.rol !== "admin" || payload.tipoToken !== "admin")
    ) {
      sesion.borrarToken();
    }

    return payload;
  });

  const [cliente, setCliente] = useState(() => {
    const token = sesionCliente.obtenerToken();
    const payload = token ? leerToken(token) : null;

    if (
      token &&
      (!payload || payload.rol !== "cliente" || payload.tipoToken !== "cliente")
    ) {
      sesionCliente.borrarToken();
    }

    return payload;
  });

  const cerrarSesion = useCallback(() => {
    sesion.borrarToken();
    setUsuario(null);
  }, []);

  const cerrarSesionCliente = useCallback(() => {
    sesionCliente.borrarToken();
    setCliente(null);
  }, []);

  useEffect(() => {
    window.addEventListener("canchaya:sesion-expirada", cerrarSesion);
    window.addEventListener(
      "canchaya:sesion-cliente-expirada",
      cerrarSesionCliente
    );

    return () => {
      window.removeEventListener("canchaya:sesion-expirada", cerrarSesion);
      window.removeEventListener(
        "canchaya:sesion-cliente-expirada",
        cerrarSesionCliente
      );
    };
  }, [cerrarSesion, cerrarSesionCliente]);

  const iniciarSesion = useCallback(async (email, password) => {
    const respuesta = await authApi.login(email, password);
    const token = respuesta?.token ?? respuesta?.datos?.token;

    if (!token) {
      throw new Error("La API no devolvió un token.");
    }

    const payload = leerToken(token);

    if (!payload || payload.rol !== "admin" || payload.tipoToken !== "admin") {
      throw new Error("La API no devolvió un token administrativo válido.");
    }

    sesion.guardarToken(token);

    const datos = {
      ...payload,
      ...(respuesta.usuario ?? {}),
    };

    setUsuario(datos);
    return datos;
  }, []);

  const iniciarSesionCliente = useCallback((respuesta) => {
    const token = respuesta?.token ?? respuesta?.datos?.token;

    if (!token) {
      throw new Error("La API no devolvió el token del cliente.");
    }

    const payload = leerToken(token);

    if (
      !payload ||
      payload.rol !== "cliente" ||
      payload.tipoToken !== "cliente"
    ) {
      throw new Error("El token de cliente no es válido.");
    }

    sesionCliente.guardarToken(token);

    const datos = {
      ...(respuesta.cliente ?? {}),
      ...payload,
    };

    setCliente(datos);
    return datos;
  }, []);

  const valor = useMemo(
    () => ({
      usuario,
      cliente,
      esAdmin: usuario?.rol === "admin" && usuario?.tipoToken === "admin",
      esCliente: cliente?.rol === "cliente" && cliente?.tipoToken === "cliente",
      iniciarSesion,
      iniciarSesionCliente,
      cerrarSesion,
      cerrarSesionCliente,
    }),
    [
      usuario,
      cliente,
      iniciarSesion,
      iniciarSesionCliente,
      cerrarSesion,
      cerrarSesionCliente,
    ]
  );

  return <AuthContext.Provider value={valor}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const contexto = useContext(AuthContext);

  if (!contexto) {
    throw new Error("useAuth debe utilizarse dentro de AuthProvider.");
  }

  return contexto;
}
