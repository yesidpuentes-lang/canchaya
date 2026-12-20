import { Link } from 'react-router-dom';

export default function NoEncontrado() {
  return (
    <div className="py-16 text-center">
      <p className="text-6xl font-extrabold text-emerald-700">404</p>
      <h1 className="mt-2 text-xl font-semibold text-slate-900">Página no encontrada</h1>
      <p className="mt-1 text-slate-500">La dirección que buscas no existe.</p>
      <Link to="/" className="btn-primario mt-6">Volver al inicio</Link>
    </div>
  );
}
