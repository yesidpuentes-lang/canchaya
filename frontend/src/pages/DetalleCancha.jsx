import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import Alerta, { AlertaError } from "../components/Alerta";
import Cargando from "../components/Cargando";
import EstadoReserva from "../components/EstadoReserva";
import SelectorHorario from "../components/SelectorHorario";
import { useAuth } from "../context/AuthContext";
import { canchasApi, reservasApi } from "../services/api";
import { fechaLarga, hoyISO, idDe, infoDeporte, pesos } from "../utils/formato";
import { useApi } from "../utils/useApi";

const imagenesDeporte = {
  futbol:
    "https://images.unsplash.com/photo-1522778119026-d647f0596c20?w=900&auto=format&fit=crop&q=85",
  futbol5:
    "https://images.unsplash.com/photo-1522778119026-d647f0596c20?w=900&auto=format&fit=crop&q=85",
  baloncesto:
    "https://images.unsplash.com/photo-1546519638-68e109498ffc?w=900&auto=format&fit=crop&q=85",
  voleibol:
    "https://images.unsplash.com/photo-1612872087720-bb876e2e67d1?w=900&auto=format&fit=crop&q=85",
  tenis:
    "https://images.unsplash.com/photo-1622279457486-62dcc4a431d6?w=900&auto=format&fit=crop&q=85",
  padel:
    "https://images.unsplash.com/photo-1626224583764-f87db24ac4ea?w=900&auto=format&fit=crop&q=85",
};

export default function DetalleCancha() {
  const { id } = useParams();
  const navegar = useNavigate();
  const { esAdmin, esCliente } = useAuth();
  const [fecha, setFecha] = useState(hoyISO());
  const [aviso, setAviso] = useState(null);
  const [errorAccion, setErrorAccion] = useState(null);

  const cancha = useApi(() => canchasApi.obtener(id), [id]);
  const ocupados = useApi(
    () => canchasApi.disponibilidad(id, fecha),
    [id, fecha]
  );
  // El administrador consulta todas las reservas; el cliente, únicamente las asociadas a su teléfono verificado.
  const reservas = useApi(
    () =>
      esAdmin || esCliente
        ? reservasApi.listar(
            { cancha: id, fecha },
            { tipoSesion: esAdmin ? "admin" : "cliente" }
          )
        : Promise.resolve([]),
    [id, fecha, esAdmin, esCliente]
  );

  const ejecutar = async (accion, mensaje) => {
    setAviso(null);
    setErrorAccion(null);
    try {
      await accion();
      setAviso(mensaje);
      ocupados.recargar();
      reservas.recargar();
    } catch (error) {
      setErrorAccion(error);
    }
  };

  const cancelarReserva = (r) => {
    if (
      window.confirm(
        `¿Cancelar la reserva de ${r.clienteNombre} (${r.horaInicio} – ${r.horaFin})?`
      )
    )
      ejecutar(
        () =>
          reservasApi.cancelar(idDe(r), {
            tipoSesion: esAdmin ? "admin" : "cliente",
          }),
        "Reserva cancelada."
      );
  };
  const eliminarReserva = (r) => {
    if (window.confirm("¿Eliminar definitivamente esta reserva?"))
      ejecutar(() => reservasApi.eliminar(idDe(r)), "Reserva eliminada.");
  };
  const eliminarCancha = async () => {
    if (
      !window.confirm(
        `¿Eliminar la cancha "${cancha.datos.nombre}"? Esta acción no se puede deshacer.`
      )
    )
      return;
    setErrorAccion(null);
    try {
      await canchasApi.eliminar(id);
      navegar("/canchas", { replace: true });
    } catch (error) {
      setErrorAccion(error); // p. ej. 409 si tiene reservas futuras
    }
  };

  if (cancha.cargando) return <Cargando texto="Cargando cancha…" />;
  if (cancha.error)
    return (
      <div className="space-y-4">
        <AlertaError error={cancha.error} onReintentar={cancha.recargar} />
        <Link to="/canchas" className="btn-secundario">
          ← Volver al catálogo
        </Link>
      </div>
    );

  const c = cancha.datos;
  const deporte = infoDeporte(c.deporte);
  const imagen = imagenesDeporte[c.deporte] || imagenesDeporte.futbol;
  const listaReservas = [...(reservas.datos ?? [])].sort((a, b) =>
    a.horaInicio.localeCompare(b.horaInicio)
  );

  return (
    <div className="space-y-6">
      <nav className="text-sm text-slate-500" aria-label="Ruta de navegación">
        <Link to="/canchas" className="hover:text-emerald-700">
          Canchas
        </Link>{" "}
        / <span className="text-slate-700">{c.nombre}</span>
      </nav>

      <section className="tarjeta overflow-hidden md:flex">
        <div className="relative h-56 overflow-hidden bg-slate-100 md:h-auto md:min-h-[320px] md:w-2/5">
          <img
            src={imagen}
            alt={`Instalaciones deportivas para ${deporte.etiqueta}`}
            className="h-full w-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950/30 to-transparent" />
          <span className="absolute bottom-4 left-4 rounded-full bg-white/95 px-4 py-2 text-sm font-bold text-slate-800 shadow">
            {deporte.icono} {deporte.etiqueta}
          </span>
        </div>

        <div className="flex-1 space-y-3 p-5 sm:p-6">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl">
              {c.nombre}
            </h1>
            {c.activa === false && (
              <span className="rounded-full bg-slate-200 px-2 py-0.5 text-xs font-medium text-slate-600">
                Inactiva
              </span>
            )}
          </div>
          <dl className="grid gap-3 text-sm sm:grid-cols-2">
            <div>
              <dt className="text-slate-500">Deporte</dt>
              <dd className="font-medium">{deporte.etiqueta}</dd>
            </div>
            <div>
              <dt className="text-slate-500">Precio por hora</dt>
              <dd className="font-medium">{pesos(c.precioHora)}</dd>
            </div>
            <div>
              <dt className="text-slate-500">Ubicación</dt>
              <dd className="font-medium">{c.ubicacion}</dd>
            </div>
            <div>
              <dt className="text-slate-500">Horario de atención</dt>
              <dd className="font-medium">
                {c.horaApertura} – {c.horaCierre}
              </dd>
            </div>
          </dl>
          <div className="flex flex-wrap gap-2 pt-2">
            {c.activa !== false && (
              <Link
                to={`/reservar?cancha=${id}&fecha=${fecha}`}
                className="btn-primario"
              >
                Reservar esta cancha
              </Link>
            )}
            {esAdmin && (
              <>
                <Link
                  to={`/admin/canchas/${id}/editar`}
                  className="btn-secundario"
                >
                  Editar cancha
                </Link>
                <button
                  type="button"
                  onClick={eliminarCancha}
                  className="btn-peligro"
                >
                  Eliminar
                </button>
              </>
            )}
          </div>
        </div>
      </section>

      {aviso && (
        <Alerta tipo="exito" onCerrar={() => setAviso(null)}>
          {aviso}
        </Alerta>
      )}
      <AlertaError error={errorAccion} />

      <section
        className="tarjeta p-5 sm:p-6"
        aria-labelledby="titulo-disponibilidad"
      >
        <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2
              id="titulo-disponibilidad"
              className="text-lg font-semibold text-slate-900"
            >
              Disponibilidad
            </h2>
            <p className="text-sm text-slate-500">{fechaLarga(fecha)}</p>
          </div>
          <div>
            <label htmlFor="fecha-detalle" className="etiqueta">
              Fecha
            </label>
            <input
              id="fecha-detalle"
              type="date"
              className="campo"
              value={fecha}
              min={esAdmin ? undefined : hoyISO()}
              onChange={(e) => e.target.value && setFecha(e.target.value)}
            />
          </div>
        </div>
        {ocupados.cargando ? (
          <Cargando texto="Consultando horarios…" />
        ) : ocupados.error ? (
          <AlertaError
            error={ocupados.error}
            onReintentar={ocupados.recargar}
          />
        ) : (
          <SelectorHorario
            cancha={c}
            ocupados={ocupados.datos}
            onSeleccionar={
              c.activa !== false
                ? (b) =>
                    navegar(
                      `/reservar?cancha=${id}&fecha=${fecha}&inicio=${b.horaInicio}`
                    )
                : undefined
            }
          />
        )}
      </section>

      {(esAdmin || esCliente) && (
        <section className="tarjeta" aria-labelledby="titulo-reservas">
          <h2
            id="titulo-reservas"
            className="border-b border-slate-200 px-5 py-3 text-lg font-semibold text-slate-900"
          >
            {esAdmin ? "Reservas del día" : "Tus reservas en esta cancha"}
          </h2>
          {reservas.cargando ? (
            <Cargando />
          ) : reservas.error ? (
            <div className="p-4">
              <AlertaError
                error={reservas.error}
                onReintentar={reservas.recargar}
              />
            </div>
          ) : listaReservas.length === 0 ? (
            <p className="px-5 py-8 text-center text-sm text-slate-500">
              No hay reservas en esta fecha.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full text-left text-sm">
                <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                  <tr>
                    <th scope="col" className="px-5 py-2">
                      Horario
                    </th>
                    <th scope="col" className="px-5 py-2">
                      Cliente
                    </th>
                    <th scope="col" className="px-5 py-2">
                      Valor
                    </th>
                    <th scope="col" className="px-5 py-2">
                      Estado
                    </th>
                    <th scope="col" className="px-5 py-2">
                      <span className="sr-only">Acciones</span>
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {listaReservas.map((r) => (
                    <tr key={idDe(r)}>
                      <td className="whitespace-nowrap px-5 py-3 font-medium">
                        {r.horaInicio} – {r.horaFin}
                      </td>
                      <td className="px-5 py-3">
                        {r.clienteNombre}
                        <br />
                        <span className="text-slate-500">
                          {r.clienteTelefono}
                        </span>
                      </td>
                      <td className="whitespace-nowrap px-5 py-3">
                        {pesos(r.valorTotal)}
                      </td>
                      <td className="px-5 py-3">
                        <EstadoReserva estado={r.estado} />
                      </td>
                      <td className="whitespace-nowrap px-5 py-3 text-right">
                        <div className="flex justify-end gap-2">
                          {r.estado !== "cancelada" && (
                            <>
                              <Link
                                to={`/reservas/${idDe(r)}/editar`}
                                className="text-emerald-700 hover:underline"
                              >
                                Editar
                              </Link>
                              <button
                                type="button"
                                onClick={() => cancelarReserva(r)}
                                className="text-amber-700 hover:underline"
                              >
                                Cancelar
                              </button>
                            </>
                          )}
                          {esAdmin && (
                            <button
                              type="button"
                              onClick={() => eliminarReserva(r)}
                              className="text-red-600 hover:underline"
                            >
                              Eliminar
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}
    </div>
  );
}
