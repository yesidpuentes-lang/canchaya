
import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import Cargando from '../components/Cargando';
import TarjetaCancha from '../components/TarjetaCancha';
import { AlertaError } from '../components/Alerta';
import { useAuth } from '../context/AuthContext';
import { canchasApi } from '../services/api';
import { DEPORTES, idDe } from '../utils/formato';
import { useApi } from '../utils/useApi';

export default function Catalogo() {
  const [params, setParams] = useSearchParams();
  const deporte = params.get('deporte') ?? '';
  const [busqueda, setBusqueda] = useState('');
  const { esAdmin } = useAuth();

  // El filtro por deporte lo resuelve la API. El público solo ve canchas activas.
  const { datos: canchas, cargando, error, recargar } = useApi(
    () => canchasApi.listar({ deporte, activa: esAdmin ? undefined : true }),
    [deporte, esAdmin],
  );

  const texto = busqueda.trim().toLowerCase();
  const visibles = (canchas ?? []).filter(
    (c) =>
      !texto ||
      c.nombre?.toLowerCase().includes(texto) ||
      c.ubicacion?.toLowerCase().includes(texto),
  );

  const cambiarDeporte = (valor) => setParams(valor ? { deporte: valor } : {});

  const deporteActivo = DEPORTES.find((d) => d.valor === deporte);

  return (
    <div className="space-y-8">
      <section className="relative overflow-hidden rounded-3xl bg-[#10251F] px-6 py-9 text-white shadow-lg sm:px-10 sm:py-12">
        <div className="pointer-events-none absolute -right-16 -top-24 h-72 w-72 rounded-full bg-emerald-400/10 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 right-1/3 h-56 w-56 rounded-full bg-emerald-500/10 blur-3xl" />

        <div className="relative flex flex-col justify-between gap-6 sm:flex-row sm:items-end">
          <div className="max-w-2xl">
            <span className="mb-4 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-xs font-semibold uppercase tracking-wider text-emerald-300">
              <span className="h-2 w-2 rounded-full bg-emerald-400" />
              Encuentra tu próximo partido
            </span>
            <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl lg:text-5xl">
              Explora nuestras <span className="text-emerald-400">canchas</span>
            </h1>
            <p className="mt-3 max-w-xl text-sm leading-6 text-slate-300 sm:text-base">
              Encuentra el espacio ideal para jugar, compartir y disfrutar del deporte.
            </p>
          </div>

          {esAdmin && (
            <Link
              to="/admin/canchas/nueva"
              className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-emerald-500 px-5 py-3 text-sm font-bold text-white shadow-lg shadow-emerald-950/20 transition hover:bg-emerald-400"
            >
              <span className="text-lg leading-none">+</span>
              Nueva cancha
            </Link>
          )}
        </div>
      </section>

      <section className="space-y-4" aria-label="Búsqueda y filtros de canchas">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
          <label htmlFor="buscar" className="mb-2 block text-sm font-semibold text-slate-800">
            ¿Dónde quieres jugar?
          </label>

          <div className="relative">
            <svg
              className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              aria-hidden="true"
            >
              <circle cx="11" cy="11" r="7" />
              <path d="m20 20-4-4" />
            </svg>

            <input
              id="buscar"
              type="search"
              className="campo mt-0 h-12 rounded-xl border-slate-200 pl-12 focus:border-emerald-500 focus:ring-emerald-500"
              placeholder="Busca por nombre o ubicación..."
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
            />
          </div>

          <div className="mt-5">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-bold text-slate-800">Filtrar por deporte</h2>
              {deporteActivo && (
                <button
                  type="button"
                  onClick={() => cambiarDeporte('')}
                  className="text-xs font-semibold text-emerald-700 hover:text-emerald-800 hover:underline"
                >
                  Limpiar filtro
                </button>
              )}
            </div>

            <div className="flex flex-wrap gap-2" role="group" aria-label="Filtrar por deporte">
              {[{ valor: '', etiqueta: 'Todos' }, ...DEPORTES].map((d) => {
                const seleccionado = deporte === d.valor;

                return (
                  <button
                    key={d.valor}
                    type="button"
                    onClick={() => cambiarDeporte(d.valor)}
                    aria-pressed={seleccionado}
                    className={`rounded-xl border px-4 py-2.5 text-sm font-semibold transition ${
                      seleccionado
                        ? 'border-emerald-700 bg-emerald-700 text-white shadow-sm'
                        : 'border-slate-200 bg-white text-slate-600 hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-800'
                    }`}
                  >
                    {d.etiqueta}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      <section aria-label="Resultados de canchas" className="space-y-5">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
              {deporteActivo ? `Canchas de ${deporteActivo.etiqueta.toLowerCase()}` : 'Canchas disponibles'}
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              {cargando
                ? 'Buscando espacios deportivos...'
                : `${visibles.length} ${visibles.length === 1 ? 'resultado encontrado' : 'resultados encontrados'}`}
            </p>
          </div>
        </div>

        {cargando && <Cargando texto="Cargando canchas..." />}

        <AlertaError error={error} onReintentar={recargar} />

        {!cargando && !error && (
          visibles.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-5 py-14 text-center">
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-emerald-50 text-3xl" aria-hidden="true">
                🏟️
              </div>
              <h3 className="mt-5 text-lg font-bold text-slate-900">
                No encontramos canchas
              </h3>
              <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-500">
                Prueba con otro nombre, ubicación o deporte para encontrar más opciones.
              </p>
              <button
                type="button"
                onClick={() => {
                  setBusqueda('');
                  cambiarDeporte('');
                }}
                className="mt-5 rounded-xl bg-emerald-700 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-800"
              >
                Limpiar búsqueda y filtros
              </button>
            </div>
          ) : (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {visibles.map((c) => (
                <TarjetaCancha key={idDe(c)} cancha={c} />
              ))}
            </div>
          )
        )}
      </section>
    </div>
  );
}
