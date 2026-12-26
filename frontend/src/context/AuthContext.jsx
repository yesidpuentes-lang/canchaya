import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { authApi, sesion } from "../services/api";

const AuthContext = createContext(null);

/** Lee el payload de un JWT sin validarlo (la validación real la hace la API). */
function leerToken(token) {
  try {
    const payload = JSON.parse(
      atob(token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/"))
    );
    if (payload.exp && payload.exp * 1000 < Date.now()) return null;
    return payload;
  } catch {
    return null;
  }
}

export function AuthProvider({ children }) {
  const [usuario, setUsuario] = useState(() => {
    const token = sesion.obtenerToken();
    const payload = token ? leerToken(token) : null;
    if (token && !payload) sesion.borrarToken();
    return payload;
  });

  const cerrarSesion = useCallback(() => {
    sesion.borrarToken();
    setUsuario(null);
  }, []);

  useEffect(() => {
    window.addEventListener("canchaya:sesion-expirada", cerrarSesion);
    return () =>
      window.removeEventListener("canchaya:sesion-expirada", cerrarSesion);
  }, [cerrarSesion]);

  const iniciarSesion = useCallback(async (email, password) => {
    const respuesta = await authApi.login(email, password);
    const token = respuesta?.token ?? respuesta?.datos?.token;
    if (!token) throw new Error("La API no devolvió un token.");
    sesion.guardarToken(token);
    const datos = { ...leerToken(token), ...(respuesta.usuario ?? {}) };
    setUsuario(datos);
    return datos;
  }, []);

  const valor = useMemo(
    () => ({
      usuario,
      esAdmin: usuario?.rol === "admin" && usuario?.tipoToken === "admin",
      iniciarSesion,
      cerrarSesion,
    }),
    [usuario, iniciarSesion, cerrarSesion]
  );

  return <AuthContext.Provider value={valor}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const contexto = useContext(AuthContext);
  if (!contexto)
    throw new Error("useAuth debe usarse dentro de <AuthProvider>");
  return contexto;
}
