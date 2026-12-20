
import { Link } from 'react-router-dom';
import { idDe, infoDeporte, pesos } from '../utils/formato';

const imagenesDeporte = {
  futbol: 'https://images.unsplash.com/photo-1522778119026-d647f0596c20?w=900&auto=format&fit=crop&q=85',
  futbol5: 'https://images.unsplash.com/photo-1522778119026-d647f0596c20?w=900&auto=format&fit=crop&q=85',
  baloncesto: 'https://images.unsplash.com/photo-1546519638-68e109498ffc?w=900&auto=format&fit=crop&q=85',
  voleibol: 'https://images.unsplash.com/photo-1612872087720-bb876e2e67d1?w=900&auto=format&fit=crop&q=85',
  tenis: 'https://images.unsplash.com/photo-1622279457486-62dcc4a431d6?w=900&auto=format&fit=crop&q=85',
  padel: 'https://images.unsplash.com/photo-1626224583764-f87db24ac4ea?w=900&auto=format&fit=crop&q=85',
};

export default function TarjetaCancha({ cancha }) {
  const deporte = infoDeporte(cancha.deporte);
  const id = idDe(cancha);
  const imagen = imagenesDeporte[cancha.deporte] || imagenesDeporte.futbol;

  return (
    <article className="group flex h-full flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition duration-300 hover:-translate-y-1 hover:border-emerald-200 hover:shadow-xl">
      <div className="relative h-52 overflow-hidden bg-slate-100">
        <img
          src={imagen}
          alt={`Instalaciones deportivas para ${deporte.etiqueta}`}
          loading="lazy"
          className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
        />

        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/55 via-transparent to-transparent" />

        <span className="absolute bottom-4 left-4 rounded-full border border-white/30 bg-white/95 px-3 py-1.5 text-xs font-bold text-slate-800 shadow-sm">
          {deporte.icono} {deporte.etiqueta}
        </span>

        {cancha.activa === false && (
          <span className="absolute right-4 top-4 rounded-full bg-slate-900/85 px-3 py-1.5 text-xs font-semibold text-white">
            Inactiva
          </span>
        )}
      </div>

      <div className="flex flex-1 flex-col p-5">
        <div className="mb-3">
          <h3 className="text-lg font-bold text-slate-900 transition group-hover:text-emerald-700">
            {cancha.nombre}
          </h3>
          <p className="mt-2 flex items-start gap-2 text-sm leading-relaxed text-slate-500">
            <svg
              className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              viewBox="0 0 24 24"
              aria-hidden="true"
            >
              <path strokeLinecap="round" strokeLinejoin="round" d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z" />
              <circle cx="12" cy="10" r="2.5" />
            </svg>
            {cancha.ubicacion || 'Ubicación no especificada'}
          </p>
        </div>

        <div className="mb-4 flex items-center gap-2 rounded-xl bg-slate-50 px-3 py-2.5 text-sm text-slate-600">
          <svg
            className="h-4 w-4 shrink-0 text-emerald-600"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            viewBox="0 0 24 24"
            aria-hidden="true"
          >
            <circle cx="12" cy="12" r="9" />
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 7v5l3 2" />
          </svg>
          <span>
            {cancha.horaApertura || '--:--'} – {cancha.horaCierre || '--:--'}
          </span>
        </div>

        <div className="mt-auto flex items-end justify-between gap-3 border-t border-slate-100 pt-4">
          <div>
            <p className="text-xs font-medium text-slate-400">Precio por hora</p>
            <p className="mt-1 text-xl font-extrabold tracking-tight text-slate-900">
              {pesos(cancha.precioHora)}
            </p>
          </div>

          <span className="rounded-lg bg-emerald-50 px-2.5 py-1.5 text-xs font-bold text-emerald-700">
            Por hora
          </span>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-2">
          <Link
            to={`/canchas/${id}`}
            className="rounded-xl border border-slate-200 px-3 py-2.5 text-center text-sm font-bold text-slate-700 transition hover:border-emerald-600 hover:bg-emerald-50 hover:text-emerald-700"
          >
            Ver detalles
          </Link>

          {cancha.activa !== false ? (
            <Link
              to={`/reservar?cancha=${id}`}
              className="rounded-xl bg-emerald-600 px-3 py-2.5 text-center text-sm font-bold text-white shadow-sm transition hover:bg-emerald-700 hover:shadow-md"
            >
              Reservar
            </Link>
          ) : (
            <span className="rounded-xl bg-slate-100 px-3 py-2.5 text-center text-sm font-semibold text-slate-400">
              No disponible
            </span>
          )}
        </div>
      </div>
    </article>
  );
}
