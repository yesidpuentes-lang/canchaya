import { useMemo, useState } from "react";
import AlertaError from "../components/Alerta";
import Cargando from "../components/Cargando";
import EstadoReserva from "../components/EstadoReserva";
import { canchasApi, reservasApi } from "../services/api";
import { fechaLarga, idDe, pesos } from "../utils/formato";
import { useApi } from "../utils/useApi";

export default function HistorialReservas() {
  const [fecha, setFecha] = useState("");
  const [cancha, setCancha] = useState("");
  const [estado, setEstado] = useState("");

  const canchas = useApi(() => canchasApi.listar(), []);
  const reservas = useApi(
    () =>
      reservasApi.listar({
        fecha: fecha || undefined,
        cancha: cancha || undefined,
        estado: estado || undefined,
      }),
    [fecha, cancha, estado]
  );

  const lista = useMemo(() => reservas.datos ?? [], [reservas.datos]);

  const resumen = useMemo(
    () => ({
      total: lista.length,
      confirmadas: lista.filter((r) => r.estado === "confirmada").length,
      canceladas: lista.filter((r) => r.estado === "cancelada").length,
    }),
    [lista]
  );

  const limpiarFiltros = () => {
    setFecha("");
    setCancha("");
    setEstado("");
  };

  return (
    <div className="space-y-6">
      <section className="rounded-3xl bg-[#10251F] px-6 py-8 text-white shadow-lg sm:px-10">
        <span className="text-sm font-semibold text-emerald-300">
          CanchaYa · Administración
        </span>
        <h1 className="mt-2 text-3xl font-extrabold">Historial de reservas</h1>
        <p className="mt-2 text-sm text-slate-300">
          Consulta y revisa todas las reservas registradas en el sistema.
        </p>
      </section>

      {reservas.error && (
        <AlertaError error={reservas.error} onReintentar={reservas.recargar} />
      )}

      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {[
          ["Total", resumen.total, "text-slate-900"],
          ["Confirmadas", resumen.confirmadas, "text-emerald-700"],
          ["Canceladas", resumen.canceladas, "text-slate-600"],
        ].map(([titulo, cantidad, color]) => (
          <article key={titulo} className="tarjeta p-5">
            <p className="text-sm font-medium text-slate-500">{titulo}</p>
            <p className={`mt-2 text-3xl font-extrabold ${color}`}>
              {cantidad}
            </p>
          </article>
        ))}
      </section>

      <section className="tarjeta space-y-4 p-5">
        <div>
          <h2 className="text-lg font-bold text-slate-900">Filtros</h2>
          <p className="text-sm text-slate-500">
            Busca reservas por fecha, cancha o estado.
          </p>
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          <label className="space-y-1 text-sm font-medium text-slate-700">
            Fecha
            <input
              type="date"
              value={fecha}
              onChange={(e) => setFecha(e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-3 py-2.5"
            />
          </label>

          <label className="space-y-1 text-sm font-medium text-slate-700">
            Cancha
            <select
              value={cancha}
              onChange={(e) => setCancha(e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-3 py-2.5"
            >
              <option value="">Todas las canchas</option>
              {(canchas.datos ?? []).map((c) => (
                <option key={idDe(c)} value={idDe(c)}>
                  {c.nombre}
                  {!c.activa ? " (Inactiva)" : ""}
                </option>
              ))}
            </select>
          </label>

          <label className="space-y-1 text-sm font-medium text-slate-700">
            Estado
            <select
              value={estado}
              onChange={(e) => setEstado(e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-3 py-2.5"
            >
              <option value="">Todos los estados</option>
              <option value="confirmada">Confirmada</option>
              <option value="cancelada">Cancelada</option>
            </select>
          </label>
        </div>

        <button
          type="button"
          onClick={limpiarFiltros}
          className="text-sm font-semibold text-emerald-700 hover:underline"
        >
          Limpiar filtros
        </button>
      </section>

      {reservas.cargando ? (
        <Cargando texto="Consultando historial de reservas..." />
      ) : !reservas.error && lista.length === 0 ? (
        <section className="tarjeta px-5 py-12 text-center">
          <div className="text-4xl" aria-hidden="true">
            📋
          </div>
          <h2 className="mt-4 text-xl font-bold text-slate-900">
            No se encontraron reservas
          </h2>
          <p className="mt-2 text-sm text-slate-500">
            Prueba modificando los filtros de búsqueda.
          </p>
        </section>
      ) : !reservas.error ? (
        <section className="tarjeta overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 px-5 py-4">
            <h2 className="text-lg font-semibold text-slate-900">
              Reservas registradas
            </h2>
            <span className="text-sm text-slate-500">
              {lista.length} {lista.length === 1 ? "reserva" : "reservas"}
            </span>
          </div>

          <div className="divide-y divide-slate-100">
            {lista.map((r) => (
              <article key={idDe(r)} className="space-y-4 p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h3 className="font-bold text-slate-900">
                      {r.clienteNombre}
                    </h3>
                    <p className="mt-1 text-sm text-slate-500">
                      {r.clienteTelefono}
                    </p>
                  </div>
                  <EstadoReserva estado={r.estado} />
                </div>

                <div className="rounded-xl bg-slate-50 p-3">
                  <p className="font-semibold text-slate-800">
                    {r.cancha?.nombre ?? "Cancha no disponible"}
                  </p>
                  <p className="mt-1 text-sm text-slate-500">
                    {fechaLarga(r.fecha)}
                  </p>
                </div>

                <dl className="grid grid-cols-2 gap-4 text-sm sm:grid-cols-3">
                  <div>
                    <dt className="text-slate-500">Horario</dt>
                    <dd className="mt-1 font-semibold text-slate-800">
                      {r.horaInicio} – {r.horaFin}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">Valor total</dt>
                    <dd className="mt-1 font-semibold text-slate-800">
                      {pesos(r.valorTotal)}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">Estado</dt>
                    <dd className="mt-1 font-semibold capitalize text-slate-800">
                      {r.estado}
                    </dd>
                  </div>
                </dl>
              </article>
            ))}
          </div>
        </section>
      ) : null}
    </div>
  );
}
