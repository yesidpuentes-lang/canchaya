import { useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

const enlaces = [
  { a: "/", texto: "Inicio", fin: true },
  { a: "/canchas", texto: "Explorar canchas" },
];

export default function Navbar() {
  const [abierto, setAbierto] = useState(false);

  const { esAdmin, esCliente, cerrarSesion, cerrarSesionCliente } = useAuth();

  const autenticado = esAdmin || esCliente;
  const navegar = useNavigate();

  const cerrar = () => setAbierto(false);

  const salir = () => {
    if (esAdmin) {
      cerrarSesion();
    } else if (esCliente) {
      cerrarSesionCliente();
    }

    cerrar();
    navegar("/");
  };

  const todos = esAdmin
    ? [
        ...enlaces,
        { a: "/admin/reservas", texto: "Historial de reservas" },
        { a: "/admin/canchas/nueva", texto: "Nueva cancha" },
      ]
    : esCliente
    ? [...enlaces, { a: "/mis-reservas", texto: "Mis reservas" }]
    : enlaces;

  const claseEnlace = ({ isActive }) =>
    `rounded-full px-4 py-2 text-sm font-semibold transition-colors ${
      isActive
        ? "bg-emerald-50 text-emerald-800"
        : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
    }`;

  return (
    <header className="sticky top-0 z-30 border-b border-slate-100 bg-white/95 shadow-sm backdrop-blur">
      <nav
        className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6 lg:px-8"
        aria-label="Navegación principal"
      >
        <Link to="/" className="flex items-center gap-2.5" onClick={cerrar}>
          <img src="/favicon.svg" alt="" className="h-10 w-10" />
          <span className="text-xl font-extrabold tracking-tight text-slate-900">
            Cancha<span className="text-emerald-600">Ya</span>
          </span>
        </Link>

        <div className="hidden items-center gap-2 md:flex">
          {todos.map((e) => (
            <NavLink key={e.a} to={e.a} end={e.fin} className={claseEnlace}>
              {e.texto}
            </NavLink>
          ))}

          <Link
            to="/reservar"
            className="ml-2 rounded-full bg-emerald-600 px-5 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-emerald-700 hover:shadow-md"
          >
            Reservar ahora
          </Link>

          {autenticado ? (
            <button
              type="button"
              onClick={salir}
              className="ml-1 rounded-full border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-600 transition hover:border-red-200 hover:bg-red-50 hover:text-red-600"
            >
              Cerrar sesión
            </button>
          ) : (
            <NavLink
              to="/login"
              className="ml-1 rounded-full px-4 py-2 text-sm font-semibold text-slate-500 transition hover:bg-slate-100 hover:text-slate-900"
            >
              Administrador
            </NavLink>
          )}
        </div>

        <button
          type="button"
          className="rounded-xl p-2 text-slate-700 transition hover:bg-slate-100 md:hidden"
          aria-expanded={abierto}
          aria-controls="menu-principal"
          aria-label={abierto ? "Cerrar menú" : "Abrir menú"}
          onClick={() => setAbierto((v) => !v)}
        >
          <svg
            className="h-6 w-6"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            viewBox="0 0 24 24"
            aria-hidden="true"
          >
            {abierto ? (
              <path d="M6 18 18 6M6 6l12 12" />
            ) : (
              <path d="M4 6h16M4 12h16M4 18h16" />
            )}
          </svg>
        </button>
      </nav>

      {abierto && (
        <div
          id="menu-principal"
          className="space-y-2 border-t border-slate-100 bg-white px-4 pb-5 pt-3 md:hidden"
        >
          {todos.map((e) => (
            <NavLink
              key={e.a}
              to={e.a}
              end={e.fin}
              className={({ isActive }) =>
                `block rounded-xl px-4 py-3 text-sm font-semibold ${
                  isActive
                    ? "bg-emerald-50 text-emerald-800"
                    : "text-slate-600 hover:bg-slate-50"
                }`
              }
              onClick={cerrar}
            >
              {e.texto}
            </NavLink>
          ))}

          <Link
            to="/reservar"
            onClick={cerrar}
            className="block rounded-xl bg-emerald-600 px-4 py-3 text-center text-sm font-bold text-white transition hover:bg-emerald-700"
          >
            Reservar ahora
          </Link>

          {autenticado ? (
            <button
              type="button"
              onClick={salir}
              className="block w-full rounded-xl px-4 py-3 text-left text-sm font-semibold text-red-600 hover:bg-red-50"
            >
              Cerrar sesión
            </button>
          ) : (
            <NavLink
              to="/login"
              onClick={cerrar}
              className="block rounded-xl px-4 py-3 text-sm font-semibold text-slate-600 hover:bg-slate-50"
            >
              Administrador
            </NavLink>
          )}
        </div>
      )}
    </header>
  );
}
