import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

/** Protege las vistas de administración: sin sesión redirige al inicio de sesión. */
export default function RutaAdmin({ children }) {
  const { usuario, esAdmin } = useAuth();
  const ubicacion = useLocation();
  if (!usuario) return <Navigate to="/login" replace state={{ desde: ubicacion.pathname }} />;
  if (!esAdmin) return <Navigate to="/" replace />;
  return children;
}
