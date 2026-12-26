import { useState } from "react";
import { Link } from "react-router-dom";
import Alerta, { AlertaError } from "../components/Alerta";
import Cargando from "../components/Cargando";
import EstadoReserva from "../components/EstadoReserva";
import { useAuth } from "../context/AuthContext";
import { reservasApi } from "../services/api";
import { fechaLarga, idDe, pesos } from "../utils/formato";
import { useApi } from "../utils/useApi";

export default function MisReservas() {
  const { esCliente } = useAuth();
  const [aviso, setAviso] = useState(null);
  const [errorAccion, setErrorAccion] = useState(null);

  const reservas = useApi(
    () =>
      esCliente
        ? reservasApi.listar({}, { tipoSesion: "cliente" })
        : Promise.resolve([]),
    [esCliente]
  );

  const cancelarReserva = async (reserva) => {
    if (
      !window.confirm(
        `¿Deseas cancelar la reserva de ${
          reserva.cancha?.nombre ?? "esta cancha"
        } para el ${fechaLarga(reserva.fecha)}?`
      )
    ) {
      return;
    }

    setAviso(null);
    setErrorAccion(null);

    try {
      await reservasApi.cancelar(idDe(reserva), {
        tipoSesion: "cliente",
      });
      setAviso("Tu reserva fue cancelada correctamente.");
      reservas.recargar();
    } catch (error) {
      setErrorAccion(error);
    }
  };

  if (!esCliente) {
    return (
      <section className="tarjeta space-y-4 p-8 text-center">
        <h1 className="text-2xl font-bold text-slate-900">Mis reservas</h1>
        <p className="text-sm text-slate-600">
          Verifica tu celular para consultar las reservas asociadas a tu número.
        </p>
        <Link to="/reservar" className="btn-primario">
          Verificar mi celular
        </Link>
      </section>
    );
  }

  const lista = reservas.datos ?? [];

  return (
    <div className="space-y-6">
      <section className="rounded-3xl bg-[#10251F] px-6 py-8 text-white shadow-lg sm:px-10">
        <span className="text-sm font-semibold text-emerald-300">
          CanchaYa · Área del cliente
        </span>
        <h1 className="mt-2 text-3xl font-extrabold">Mis reservas</h1>
        <p className="mt-2 text-sm text-slate-300">
          Consulta y administra tus reservas desde un solo lugar.
        </p>
      </section>

      {aviso && (
        <Alerta tipo="exito" onCerrar={() => setAviso(null)}>
          {aviso}
        </Alerta>
      )}

      <AlertaError error={errorAccion} />

      {reservas.cargando ? (
        <Cargando texto="Consultando tus reservas..." />
      ) : reservas.error ? (
        <AlertaError error={reservas.error} onReintentar={reservas.recargar} />
      ) : lista.length === 0 ? (
        <section className="tarjeta px-5 py-12 text-center">
          <div className="text-4xl" aria-hidden="true">
            🏟️
          </div>
          <h2 className="mt-4 text-xl font-bold text-slate-900">
            Todavía no tienes reservas
          </h2>
          <p className="mt-2 text-sm text-slate-500">
            Cuando reserves una cancha, aparecerá aquí.
          </p>
          <Link to="/canchas" className="btn-primario mt-5">
            Explorar canchas
          </Link>
        </section>
      ) : (
        <section className="tarjeta overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 px-5 py-4">
            <h2 className="text-lg font-semibold text-slate-900">
              Historial de reservas
            </h2>
            <span className="text-sm text-slate-500">
              {lista.length} {lista.length === 1 ? "reserva" : "reservas"}
            </span>
          </div>

          <div className="divide-y divide-slate-100">
            {lista.map((r) => {
              const canchaId = idDe(r.cancha);

              return (
                <article key={idDe(r)} className="space-y-4 p-5">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <h3 className="font-bold text-slate-900">
                        {r.cancha?.nombre ?? "Cancha"}
                      </h3>
                      <p className="mt-1 text-sm text-slate-500">
                        {fechaLarga(r.fecha)}
                      </p>
                    </div>
                    <EstadoReserva estado={r.estado} />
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
                      <dt className="text-slate-500">A nombre de</dt>
                      <dd className="mt-1 font-semibold text-slate-800">
                        {r.clienteNombre}
                      </dd>
                    </div>
                  </dl>

                  <div className="flex flex-wrap gap-3 border-t border-slate-100 pt-3">
                    {canchaId && (
                      <Link
                        to={`/canchas/${canchaId}`}
                        className="text-sm font-semibold text-slate-600 hover:underline"
                      >
                        Ver cancha
                      </Link>
                    )}

                    {r.estado === "confirmada" && (
                      <>
                        <Link
                          to={`/reservas/${idDe(r)}/editar`}
                          className="text-sm font-semibold text-emerald-700 hover:underline"
                        >
                          Modificar
                        </Link>
                        <button
                          type="button"
                          onClick={() => cancelarReserva(r)}
                          className="text-sm font-semibold text-amber-700 hover:underline"
                        >
                          Cancelar reserva
                        </button>
                      </>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}
