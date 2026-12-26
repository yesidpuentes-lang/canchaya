import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

/** Protege las vistas administrativas y exige una sesión de administrador. */
export default function RutaAdmin({ children }) {
  const { usuario, esAdmin } = useAuth();
  const ubicacion = useLocation();

  if (!usuario || !esAdmin) {
    return (
      <Navigate to="/login" replace state={{ desde: ubicacion.pathname }} />
    );
  }

  return children;
}
