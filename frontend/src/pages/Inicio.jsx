import { Link } from "react-router-dom";
import Cargando from "../components/Cargando";
import EstadoReserva from "../components/EstadoReserva";
import { AlertaError } from "../components/Alerta";
import TarjetaCancha from "../components/TarjetaCancha";
import { useAuth } from "../context/AuthContext";
import { canchasApi, reservasApi } from "../services/api";
import {
  aMinutos,
  DEPORTES,
  fechaLarga,
  hoyISO,
  idDe,
  infoDeporte,
} from "../utils/formato";
import { useApi } from "../utils/useApi";

function Indicador({ titulo, valor, detalle, icono }) {
  return (
    <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-1 hover:shadow-lg">
      <div className="flex items-center justify-between">
        <p className="text-sm font-medium text-slate-500">{titulo}</p>
        <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-xl">
          {icono}
        </span>
      </div>
      <p className="mt-3 text-3xl font-extrabold tracking-tight text-slate-900">
        {valor}
      </p>
      {detalle && <p className="mt-1 text-xs text-slate-500">{detalle}</p>}
    </article>
  );
}

export default function Inicio() {
  const hoy = hoyISO();
  const { esAdmin } = useAuth();

  const { datos, cargando, error, recargar } = useApi(
    () =>
      esAdmin
        ? Promise.all([canchasApi.listar(), reservasApi.listar({ fecha: hoy })])
        : canchasApi.listar().then((canchas) => [canchas, []]),
    [hoy, esAdmin]
  );

  const [canchas = [], reservas = []] = datos ?? [];

  const activas = canchas.filter((c) => c.activa !== false);

  const confirmadas = reservas
    .filter((r) => r.estado !== "cancelada")
    .sort((a, b) => a.horaInicio.localeCompare(b.horaInicio));

  const horasReservadas = confirmadas.reduce(
    (total, r) => total + (aMinutos(r.horaFin) - aMinutos(r.horaInicio)) / 60,
    0
  );

  const nombreCancha = (r) =>
    r.cancha?.nombre ??
    canchas.find((c) => idDe(c) === r.cancha)?.nombre ??
    "Cancha";

  const destacadas = activas.slice(0, 3);

  return (
    <div className="space-y-12 pb-8">
      {/* PORTADA PRINCIPAL */}
      <section className="relative isolate overflow-hidden rounded-[2rem] bg-[#10251F] text-white shadow-xl">
        <div className="absolute -right-24 -top-24 -z-10 h-80 w-80 rounded-full bg-emerald-500/20 blur-3xl" />
        <div className="absolute -bottom-32 left-1/3 -z-10 h-80 w-80 rounded-full bg-teal-400/10 blur-3xl" />

        <div className="grid items-center gap-8 px-6 py-12 sm:px-10 sm:py-16 lg:grid-cols-[1.2fr_0.8fr] lg:px-14">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full border border-emerald-400/30 bg-emerald-400/10 px-4 py-2 text-xs font-bold uppercase tracking-[0.18em] text-emerald-300">
              <span className="h-2 w-2 rounded-full bg-emerald-400" />
              Reserva · Juega · Disfruta
            </span>

            <h1 className="mt-7 max-w-2xl text-4xl font-black leading-[1.08] tracking-tight sm:text-5xl lg:text-6xl">
              El próximo partido
              <span className="block text-emerald-400">empieza aquí.</span>
            </h1>

            <p className="mt-6 max-w-xl text-base leading-7 text-slate-300 sm:text-lg">
              Encuentra tu cancha ideal, descubre espacios deportivos y reserva
              el horario perfecto para jugar con tus amigos.
            </p>

            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Link
                to="/canchas"
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-500 px-7 py-4 text-sm font-bold text-white shadow-lg shadow-emerald-950/30 transition hover:-translate-y-1 hover:bg-emerald-400"
              >
                Explorar canchas
                <span aria-hidden="true">→</span>
              </Link>

              <Link
                to="/reservar"
                className="inline-flex items-center justify-center rounded-xl border border-white/20 bg-white/5 px-7 py-4 text-sm font-bold text-white transition hover:bg-white/10"
              >
                Reservar ahora
              </Link>
            </div>

            <div className="mt-9 flex flex-wrap gap-x-7 gap-y-3 text-sm text-slate-300">
              <span>✓ Consulta disponibilidad</span>
              <span>✓ Elige tu horario</span>
              <span>✓ Reserva fácilmente</span>
            </div>
          </div>

          <div className="relative hidden min-h-[340px] items-center justify-center lg:flex">
            <div className="absolute h-72 w-72 rounded-full border border-emerald-400/20" />
            <div className="absolute h-56 w-56 rounded-full border border-emerald-400/20" />

            <div className="relative flex h-64 w-64 rotate-[-8deg] items-center justify-center rounded-[2.5rem] border border-white/10 bg-gradient-to-br from-emerald-500 to-teal-800 shadow-2xl shadow-black/30">
              <span className="text-[8rem] drop-shadow-lg" aria-hidden="true">
                ⚽
              </span>
              <div className="absolute -right-10 top-7 rotate-[8deg] rounded-2xl border border-white/10 bg-white px-4 py-3 text-slate-900 shadow-xl">
                <p className="text-xs font-medium text-slate-500">
                  Tu próximo partido
                </p>
                <p className="mt-1 text-sm font-extrabold">¡Está más cerca!</p>
              </div>
              <div className="absolute -bottom-7 -left-8 rotate-[8deg] rounded-2xl border border-white/10 bg-[#183A30] px-4 py-3 shadow-xl">
                <p className="text-xs text-emerald-200">Encuentra tu espacio</p>
                <p className="mt-1 text-sm font-bold text-white">
                  Juega a tu manera
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* DEPORTES */}
      <section>
        <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-emerald-700">
              Encuentra tu deporte
            </p>
            <h2 className="mt-2 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
              ¿Qué quieres jugar?
            </h2>
            <p className="mt-2 text-sm text-slate-500">
              Explora las opciones deportivas disponibles.
            </p>
          </div>
          <Link
            to="/canchas"
            className="text-sm font-bold text-emerald-700 transition hover:text-emerald-900"
          >
            Ver todas las canchas →
          </Link>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {DEPORTES.map((deporte) => {
            const info = infoDeporte(deporte.valor);
            const total = activas.filter(
              (c) => c.deporte === deporte.valor
            ).length;

            return (
              <Link
                key={deporte.valor}
                to={`/canchas?deporte=${deporte.valor}`}
                className="group flex items-center gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition hover:-translate-y-1 hover:border-emerald-300 hover:shadow-lg"
              >
                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-2xl transition group-hover:bg-emerald-100">
                  {info.icono}
                </span>
                <span className="min-w-0">
                  <span className="block truncate text-sm font-bold text-slate-900">
                    {deporte.etiqueta}
                  </span>
                  <span className="mt-1 block text-xs text-slate-500">
                    {total} {total === 1 ? "cancha" : "canchas"}
                  </span>
                </span>
              </Link>
            );
          })}
        </div>
      </section>

      {/* CANCHAS DESTACADAS */}
      <section>
        <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-emerald-700">
              Espacios deportivos
            </p>
            <h2 className="mt-2 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
              Encuentra tu próxima cancha
            </h2>
            <p className="mt-2 text-sm text-slate-500">
              Conoce los espacios disponibles para tu próximo encuentro.
            </p>
          </div>

          <Link
            to="/canchas"
            className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-bold text-slate-700 transition hover:border-emerald-500 hover:text-emerald-700"
          >
            Explorar catálogo →
          </Link>
        </div>

        {cargando && <Cargando texto="Cargando espacios deportivos…" />}
        <AlertaError error={error} onReintentar={recargar} />

        {!cargando &&
          !error &&
          (destacadas.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-5 py-12 text-center">
              <span className="text-4xl" aria-hidden="true">
                🏟️
              </span>
              <p className="mt-3 font-bold text-slate-800">
                Todavía no hay canchas disponibles.
              </p>
              <p className="mt-1 text-sm text-slate-500">
                Vuelve pronto para descubrir nuevos espacios deportivos.
              </p>
            </div>
          ) : (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {destacadas.map((cancha) => (
                <TarjetaCancha key={idDe(cancha)} cancha={cancha} />
              ))}
            </div>
          ))}
      </section>

      {/* RESUMEN Y AGENDA */}
      {esAdmin ? (
        <section className="rounded-3xl bg-slate-100/80 p-5 sm:p-8">
          <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-emerald-700">
                Actividad de CanchaYa
              </p>
              <h2 className="mt-2 text-2xl font-extrabold tracking-tight text-slate-900">
                Resumen del día
              </h2>
              <p className="mt-1 text-sm text-slate-500">{fechaLarga(hoy)}</p>
            </div>

            <button
              type="button"
              onClick={recargar}
              className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-bold text-slate-700 transition hover:border-emerald-500 hover:text-emerald-700"
            >
              ↻ Actualizar
            </button>
          </div>

          {!cargando && !error && (
            <>
              <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                <Indicador
                  titulo="Canchas disponibles"
                  valor={activas.length}
                  detalle={`${canchas.length} registradas`}
                  icono="🏟️"
                />
                <Indicador
                  titulo="Reservas de hoy"
                  valor={confirmadas.length}
                  detalle="Reservas no canceladas"
                  icono="📅"
                />
                <Indicador
                  titulo="Horas reservadas"
                  valor={horasReservadas}
                  detalle="Durante el día"
                  icono="⏱️"
                />
                <Indicador
                  titulo="Canchas inactivas"
                  valor={canchas.length - activas.length}
                  detalle="No disponibles para reservar"
                  icono="🔒"
                />
              </div>

              <div className="mt-6 grid gap-5 lg:grid-cols-3">
                <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white lg:col-span-2">
                  <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
                    <h3 className="font-bold text-slate-900">Agenda de hoy</h3>
                    <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700">
                      {confirmadas.length} reservas
                    </span>
                  </div>

                  {confirmadas.length === 0 ? (
                    <p className="px-5 py-12 text-center text-sm text-slate-500">
                      No hay reservas para hoy todavía.
                    </p>
                  ) : (
                    <ul className="divide-y divide-slate-100">
                      {confirmadas.map((r) => (
                        <li
                          key={idDe(r)}
                          className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 transition hover:bg-slate-50"
                        >
                          <div className="flex items-center gap-3">
                            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-lg">
                              🏟️
                            </div>
                            <div>
                              <p className="font-bold text-slate-900">
                                {r.horaInicio} – {r.horaFin}
                              </p>
                              <p className="text-sm text-slate-600">
                                {nombreCancha(r)}
                              </p>
                              <p className="mt-1 text-xs text-slate-500">
                                {esAdmin
                                  ? `${r.clienteNombre} · ${r.clienteTelefono}`
                                  : "Horario reservado"}
                              </p>
                            </div>
                          </div>
                          <EstadoReserva estado={r.estado} />
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                <div className="rounded-2xl border border-slate-200 bg-white p-5">
                  <h3 className="font-bold text-slate-900">Accesos rápidos</h3>
                  <p className="mt-1 text-sm text-slate-500">
                    Continúa explorando CanchaYa.
                  </p>

                  <div className="mt-5 space-y-3">
                    <Link
                      to="/canchas"
                      className="flex items-center justify-between rounded-xl bg-emerald-50 p-4 text-sm font-bold text-emerald-800 transition hover:bg-emerald-100"
                    >
                      Explorar canchas <span>→</span>
                    </Link>
                    <Link
                      to="/reservar"
                      className="flex items-center justify-between rounded-xl bg-slate-50 p-4 text-sm font-bold text-slate-800 transition hover:bg-slate-100"
                    >
                      Crear una reserva <span>→</span>
                    </Link>
                    {esAdmin && (
                      <Link
                        to="/admin/canchas/nueva"
                        className="flex items-center justify-between rounded-xl bg-slate-50 p-4 text-sm font-bold text-slate-800 transition hover:bg-slate-100"
                      >
                        Registrar una cancha <span>→</span>
                      </Link>
                    )}
                  </div>
                </div>
              </div>
            </>
          )}
        </section>
      ) : (
        <section className="rounded-3xl bg-slate-100/80 p-8 sm:p-12">
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-emerald-700">
              Actividad de CanchaYa
            </p>

            <h2 className="mt-3 text-3xl font-extrabold tracking-tight text-slate-900">
              ¿Listo para jugar?
            </h2>

            <p className="mx-auto mt-3 max-w-xl text-base leading-relaxed text-slate-600">
              Explora nuestras canchas y encuentra el espacio ideal para tu
              próximo partido.
            </p>

            <div className="mt-7 flex flex-wrap justify-center gap-3">
              <Link
                to="/canchas"
                className="rounded-xl bg-emerald-600 px-6 py-3 text-sm font-bold text-white transition hover:bg-emerald-700"
              >
                Explorar canchas
              </Link>

              <Link
                to="/reservar"
                className="rounded-xl border border-slate-300 bg-white px-6 py-3 text-sm font-bold text-slate-700 transition hover:border-emerald-500 hover:text-emerald-700"
              >
                Crear una reserva
              </Link>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
