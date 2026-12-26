import { useEffect, useMemo, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import Alerta, { AlertaError } from "../components/Alerta";
import Campo from "../components/Campo";
import Cargando from "../components/Cargando";
import SelectorHorario from "../components/SelectorHorario";
import { canchasApi, reservasApi, clienteAuthApi } from "../services/api";
import { useAuth } from "../context/AuthContext";
import {
  aHora,
  aMinutos,
  fechaLarga,
  hoyISO,
  idDe,
  infoDeporte,
  pesos,
  soloFecha,
} from "../utils/formato";
import { useApi } from "../utils/useApi";
import { validarReserva } from "../utils/validaciones";

const VACIA = {
  cancha: "",
  clienteNombre: "",
  clienteTelefono: "",
  fecha: hoyISO(),
  horaInicio: "",
  horaFin: "",
};

/** Formulario para crear (/reservar) o editar (/reservas/:id/editar) una reserva. */
export default function FormularioReserva() {
  const { id } = useParams();
  const editando = Boolean(id);
  const [params] = useSearchParams();
  const { esAdmin, esCliente, cliente, iniciarSesionCliente } = useAuth();

  const [telefonoOtp, setTelefonoOtp] = useState("");
  const [codigoOtp, setCodigoOtp] = useState("");
  const [codigoDemo, setCodigoDemo] = useState("");
  const [otpSolicitado, setOtpSolicitado] = useState(false);
  const [otpCargando, setOtpCargando] = useState(false);
  const [errorOtp, setErrorOtp] = useState(null);
  const [mensajeOtp, setMensajeOtp] = useState("");

  const [form, setForm] = useState(() => {
    const inicio = params.get("inicio") ?? "";
    return {
      ...VACIA,
      cancha: params.get("cancha") ?? "",
      fecha: params.get("fecha") ?? VACIA.fecha,
      horaInicio: inicio,
      horaFin: inicio ? aHora(aMinutos(inicio) + 60) : "",
    };
  });

  const [errores, setErrores] = useState({});
  const [tocado, setTocado] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [errorApi, setErrorApi] = useState(null);
  const [resultado, setResultado] = useState(null);
  useEffect(() => {
    if (editando) {
      setResultado(null);
    }
  }, [editando, id]);

  const solicitarOtp = async () => {
    setErrorOtp(null);
    setMensajeOtp("");
    setCodigoDemo("");

    const telefono = telefonoOtp.trim();

    if (!/^3\d{9}$/.test(telefono)) {
      setErrorOtp(
        new Error("Ingresa un celular colombiano válido de 10 dígitos.")
      );
      return;
    }

    setOtpCargando(true);

    try {
      const respuesta = await clienteAuthApi.solicitarCodigo(telefono);

      setOtpSolicitado(true);
      setMensajeOtp(respuesta?.mensaje ?? "Código solicitado correctamente.");
      setCodigoDemo(
        respuesta?.codigoDemo ?? respuesta?.datos?.codigoDemo ?? ""
      );
    } catch (error) {
      setErrorOtp(error);
    } finally {
      setOtpCargando(false);
    }
  };

  const verificarOtp = async () => {
    setErrorOtp(null);
    setMensajeOtp("");

    if (!/^\d{6}$/.test(codigoOtp)) {
      setErrorOtp(new Error("El código debe tener 6 dígitos."));
      return;
    }

    setOtpCargando(true);

    try {
      const respuesta = await clienteAuthApi.verificarCodigo(
        telefonoOtp.trim(),
        codigoOtp.trim()
      );

      const sesionCliente = iniciarSesionCliente(respuesta);

      setForm((actual) => ({
        ...actual,
        clienteTelefono: sesionCliente.telefono,
      }));

      setMensajeOtp("Teléfono verificado correctamente.");
      setCodigoOtp("");
      setCodigoDemo("");
    } catch (error) {
      setErrorOtp(error);
    } finally {
      setOtpCargando(false);
    }
  };

  const canchas = useApi(() => canchasApi.listar({ activa: true }), []);
  const original = useApi(
    () =>
      editando && (esAdmin || esCliente)
        ? reservasApi.obtener(id, {
            tipoSesion: esAdmin ? "admin" : "cliente",
          })
        : Promise.resolve(null),
    [id, editando, esAdmin, esCliente]
  );

  // Al editar, se precarga el formulario con la reserva existente.
  useEffect(() => {
    const r = original.datos;
    if (!r) return;
    setForm({
      cancha: idDe(r.cancha) ?? r.cancha,
      clienteNombre: r.clienteNombre ?? "",
      clienteTelefono: esCliente ? cliente.telefono : r.clienteTelefono ?? "",
      fecha: soloFecha(r.fecha),
      horaInicio: r.horaInicio ?? "",
      horaFin: r.horaFin ?? "",
    });
  }, [original.datos, esCliente, cliente?.telefono]);

  const cancha = useMemo(() => {
    const lista = canchas.datos ?? [];
    const encontrada = lista.find((c) => idDe(c) === form.cancha);
    return (
      encontrada ??
      (typeof original.datos?.cancha === "object"
        ? original.datos.cancha
        : null)
    );
  }, [canchas.datos, form.cancha, original.datos]);

  const disponibilidad = useApi(
    () =>
      form.cancha && form.fecha
        ? canchasApi.disponibilidad(form.cancha, form.fecha)
        : Promise.resolve([]),
    [form.cancha, form.fecha]
  );

  // Al editar, excluir únicamente la reserva actual.
  const ocupados = useMemo(() => {
    const lista = disponibilidad.datos ?? [];
    const r = original.datos;

    if (!r) return lista;

    return lista.filter((o) => String(o.reservaId) !== String(idDe(r)));
  }, [disponibilidad.datos, original.datos]);

  const cruce =
    form.horaInicio && form.horaFin
      ? ocupados.find(
          (o) =>
            aMinutos(o.horaInicio) < aMinutos(form.horaFin) &&
            aMinutos(o.horaFin) > aMinutos(form.horaInicio)
        )
      : null;

  const horas =
    form.horaInicio && form.horaFin
      ? Math.max(0, (aMinutos(form.horaFin) - aMinutos(form.horaInicio)) / 60)
      : 0;

  const total = cancha ? horas * Number(cancha.precioHora) : 0;

  const opcionesHora = useMemo(() => {
    if (!cancha) return [];
    const lista = [];
    for (
      let t = aMinutos(cancha.horaApertura);
      t <= aMinutos(cancha.horaCierre);
      t += 60
    ) {
      lista.push(aHora(t));
    }
    return lista;
  }, [cancha]);

  const actualizar = (campo, valor) => {
    const siguiente = { ...form, [campo]: valor };
    if (campo === "cancha")
      Object.assign(siguiente, { horaInicio: "", horaFin: "" });
    setForm(siguiente);
    if (tocado) {
      setErrores(
        validarReserva(
          {
            ...siguiente,
            clienteTelefono: esCliente
              ? cliente.telefono
              : siguiente.clienteTelefono,
          },
          cancha
        )
      );
    }
  };

  const elegirBloque = (b) => {
    // Si ya hay un inicio elegido y el bloque está después, se extiende la reserva.
    if (form.horaInicio && form.horaFin === b.horaInicio) {
      setForm({ ...form, horaFin: b.horaFin });
    } else {
      setForm({ ...form, horaInicio: b.horaInicio, horaFin: b.horaFin });
    }
  };

  const enviar = async (e) => {
    e.preventDefault();
    setTocado(true);
    setErrorApi(null);

    if (!esAdmin && !esCliente) {
      setErrorApi(new Error("Debes verificar tu teléfono antes de reservar."));
      return;
    }

    const formularioValidar = {
      ...form,
      clienteTelefono: esCliente ? cliente.telefono : form.clienteTelefono,
    };

    const encontrados = validarReserva(formularioValidar, cancha);
    if (cruce)
      encontrados.horaInicio = `El horario se cruza con una reserva de ${cruce.horaInicio} a ${cruce.horaFin}.`;
    setErrores(encontrados);

    if (Object.keys(encontrados).length > 0) return;

    const { clienteTelefono, ...datosReserva } = form;

    const cuerpo = {
      ...datosReserva,
      clienteNombre: form.clienteNombre.trim(),
    };

    if (esAdmin) {
      cuerpo.clienteTelefono = clienteTelefono.trim();
    }
    setEnviando(true);
    try {
      const opcionesSesion = {
        tipoSesion: esAdmin ? "admin" : "cliente",
      };

      const guardada = editando
        ? await reservasApi.actualizar(id, cuerpo, opcionesSesion)
        : await reservasApi.crear(cuerpo, opcionesSesion);
      setResultado({ ...cuerpo, ...guardada });
    } catch (error) {
      setErrorApi(error);
      if (error.estado === 409) disponibilidad.recargar();
    } finally {
      setEnviando(false);
    }
  };

  if (editando && original.cargando)
    return <Cargando texto="Cargando reserva…" />;
  if (editando && original.error) {
    return (
      <AlertaError error={original.error} onReintentar={original.recargar} />
    );
  }

  if (resultado) {
    const idReserva = idDe(resultado);

    return (
      <div className="mx-auto max-w-2xl space-y-6">
        <div className="overflow-hidden rounded-3xl bg-[#10251F] px-6 py-9 text-center text-white shadow-lg sm:px-10">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-400/15 text-3xl text-emerald-300">
            ✓
          </div>
          <p className="mt-4 text-sm font-semibold uppercase tracking-widest text-emerald-300">
            CanchaYa · Reservas
          </p>
          <h1 className="mt-2 text-2xl font-extrabold sm:text-3xl">
            {editando ? "¡Reserva actualizada!" : "¡Reserva confirmada!"}
          </h1>
          <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-300">
            Tu información ha sido procesada correctamente. Guarda el código de
            reserva para futuras consultas.
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
          <div className="flex items-center justify-between border-b border-slate-100 pb-4">
            <h2 className="font-bold text-slate-900">Detalle de la reserva</h2>
            <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700">
              Confirmada
            </span>
          </div>

          <div className="mt-5 space-y-4 text-sm">
            {idReserva && (
              <div className="rounded-xl bg-slate-50 p-4">
                <p className="text-xs font-medium text-slate-500">
                  Código de reserva
                </p>
                <p className="mt-1 break-all font-mono font-bold text-slate-900">
                  {idReserva}
                </p>
              </div>
            )}
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <p className="text-slate-500">Cancha</p>
                <p className="mt-1 font-semibold text-slate-900">
                  {cancha?.nombre}
                </p>
              </div>
              <div>
                <p className="text-slate-500">Fecha</p>
                <p className="mt-1 font-semibold text-slate-900">
                  {fechaLarga(resultado.fecha)}
                </p>
              </div>
              <div>
                <p className="text-slate-500">Horario</p>
                <p className="mt-1 font-semibold text-slate-900">
                  {resultado.horaInicio} – {resultado.horaFin}
                </p>
              </div>
              <div>
                <p className="text-slate-500">A nombre de</p>
                <p className="mt-1 font-semibold text-slate-900">
                  {resultado.clienteNombre}
                </p>
              </div>
            </div>
          </div>

          <div className="mt-6 flex items-center justify-between rounded-xl bg-emerald-50 p-4">
            <span className="font-semibold text-emerald-900">
              Total de la reserva
            </span>
            <span className="text-xl font-extrabold text-emerald-800">
              {pesos(resultado.valorTotal ?? total)}
            </span>
          </div>
        </div>

        <div className="flex flex-col-reverse gap-3 sm:flex-row">
          {idReserva && (
            <Link
              to={`/reservas/${idReserva}/editar`}
              onClick={() => setResultado(null)}
              className="btn-secundario flex-1 text-center"
            >
              Modificar reserva
            </Link>
          )}
          <Link
            to={`/canchas/${form.cancha}`}
            className="btn-secundario flex-1 text-center"
          >
            Ver la cancha
          </Link>
          <Link to="/" className="btn-primario flex-1 text-center">
            Ir al inicio
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <section className="relative overflow-hidden rounded-3xl bg-[#10251F] px-6 py-8 text-white shadow-lg sm:px-9 sm:py-10">
        <div className="pointer-events-none absolute -right-16 -top-20 h-64 w-64 rounded-full bg-emerald-400/10 blur-3xl" />
        <div className="relative flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-xs font-semibold uppercase tracking-wider text-emerald-300">
              <span className="h-2 w-2 rounded-full bg-emerald-400" />
              CanchaYa · Reserva deportiva
            </span>
            <h1 className="mt-4 text-3xl font-extrabold tracking-tight sm:text-4xl">
              {editando ? "Modifica tu reserva" : "Reserva tu próxima cancha"}
            </h1>
            <p className="mt-2 max-w-xl text-sm leading-6 text-slate-300 sm:text-base">
              {editando
                ? "Actualiza los datos y consulta los horarios disponibles."
                : "Elige tu espacio deportivo, selecciona el horario y prepárate para jugar."}
            </p>
          </div>
          <Link
            to="/canchas"
            className="inline-flex items-center justify-center rounded-xl border border-white/20 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-white/10"
          >
            Explorar canchas
          </Link>
        </div>
      </section>

      <AlertaError error={errorApi} />
      <AlertaError error={canchas.error} onReintentar={canchas.recargar} />

      <form
        noValidate
        onSubmit={enviar}
        className="grid items-start gap-6 lg:grid-cols-5"
      >
        <div className="space-y-5 lg:col-span-3">
          <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            <div className="border-b border-slate-100 px-5 py-4 sm:px-6">
              <div className="flex items-center gap-3">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-sm font-extrabold text-emerald-700">
                  01
                </span>
                <div>
                  <h2 className="font-bold text-slate-900">
                    Datos de la reserva
                  </h2>
                  <p className="text-xs text-slate-500">
                    Selecciona la cancha y la fecha.
                  </p>
                </div>
              </div>
            </div>

            <div className="space-y-5 p-5 sm:p-6">
              <Campo etiqueta="Cancha deportiva" error={errores.cancha}>
                {(p) => (
                  <select
                    {...p}
                    value={form.cancha}
                    onChange={(e) => actualizar("cancha", e.target.value)}
                    disabled={canchas.cargando}
                  >
                    <option value="">
                      {canchas.cargando
                        ? "Cargando canchas…"
                        : "Selecciona una cancha"}
                    </option>
                    {(canchas.datos ?? []).map((c) => (
                      <option key={idDe(c)} value={idDe(c)}>
                        {infoDeporte(c.deporte).icono} {c.nombre} ·{" "}
                        {pesos(c.precioHora)}/h
                      </option>
                    ))}
                  </select>
                )}
              </Campo>

              {cancha && (
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-emerald-50 p-4">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wide text-emerald-700">
                      Cancha seleccionada
                    </p>
                    <p className="mt-1 font-bold text-slate-900">
                      {cancha.nombre}
                    </p>
                    <p className="mt-1 text-xs text-slate-600">
                      {infoDeporte(cancha.deporte).etiqueta} ·{" "}
                      {cancha.horaApertura} – {cancha.horaCierre}
                    </p>
                  </div>
                  <span className="rounded-lg bg-white px-3 py-2 text-sm font-extrabold text-emerald-800 shadow-sm">
                    {pesos(cancha.precioHora)}/h
                  </span>
                </div>
              )}

              <Campo etiqueta="Fecha de la reserva" error={errores.fecha}>
                {(p) => (
                  <input
                    {...p}
                    type="date"
                    min={hoyISO()}
                    value={form.fecha}
                    onChange={(e) => actualizar("fecha", e.target.value)}
                  />
                )}
              </Campo>
            </div>
          </section>

          <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            <div className="border-b border-slate-100 px-5 py-4 sm:px-6">
              <div className="flex items-center gap-3">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-sm font-extrabold text-emerald-700">
                  02
                </span>
                <div>
                  <h2 className="font-bold text-slate-900">
                    Datos del cliente
                  </h2>
                  <p className="text-xs text-slate-500">
                    Información de contacto de quien reserva.
                  </p>
                </div>
              </div>
            </div>

            {!esAdmin && !esCliente && (
              <div className="space-y-4 border-b border-slate-100 p-5 sm:p-6">
                <div>
                  <h3 className="font-semibold text-slate-900">
                    Verificación del celular
                  </h3>
                  <p className="mt-1 text-sm text-slate-500">
                    Verifica tu número para gestionar tus reservas.
                  </p>
                </div>

                <AlertaError error={errorOtp} />

                {mensajeOtp && <Alerta tipo="exito">{mensajeOtp}</Alerta>}

                <div className="flex flex-col gap-3 sm:flex-row">
                  <input
                    type="tel"
                    inputMode="numeric"
                    maxLength={10}
                    className="campo flex-1"
                    placeholder="3001234567"
                    value={telefonoOtp}
                    onChange={(e) => {
                      setTelefonoOtp(e.target.value.replace(/\D/g, ""));
                      setOtpSolicitado(false);
                      setCodigoDemo("");
                      setMensajeOtp("");
                    }}
                    disabled={otpCargando}
                  />

                  <button
                    type="button"
                    className="btn-secundario"
                    onClick={solicitarOtp}
                    disabled={otpCargando}
                  >
                    {otpCargando ? "Procesando…" : "Solicitar código"}
                  </button>
                </div>

                {otpSolicitado && (
                  <div className="space-y-3">
                    {codigoDemo && (
                      <Alerta tipo="aviso">
                        Código de demostración: <strong>{codigoDemo}</strong>
                      </Alerta>
                    )}

                    <div className="flex flex-col gap-3 sm:flex-row">
                      <input
                        type="text"
                        inputMode="numeric"
                        maxLength={6}
                        className="campo flex-1"
                        placeholder="Código de 6 dígitos"
                        value={codigoOtp}
                        onChange={(e) =>
                          setCodigoOtp(e.target.value.replace(/\D/g, ""))
                        }
                        disabled={otpCargando}
                      />

                      <button
                        type="button"
                        className="btn-primario"
                        onClick={verificarOtp}
                        disabled={otpCargando}
                      >
                        {otpCargando ? "Verificando…" : "Verificar celular"}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}

            <div className="grid gap-5 p-5 sm:grid-cols-2 sm:p-6">
              <Campo
                etiqueta="Nombre de quien reserva"
                error={errores.clienteNombre}
              >
                {(p) => (
                  <input
                    {...p}
                    type="text"
                    autoComplete="name"
                    maxLength={80}
                    value={form.clienteNombre}
                    onChange={(e) =>
                      actualizar("clienteNombre", e.target.value)
                    }
                    placeholder="Ej. Andrés Gómez"
                  />
                )}
              </Campo>

              <Campo
                etiqueta="Celular"
                error={errores.clienteTelefono}
                ayuda="10 dígitos, sin espacios."
              >
                {(p) => (
                  <input
                    {...p}
                    type="tel"
                    inputMode="numeric"
                    disabled={esCliente}
                    autoComplete="tel"
                    maxLength={10}
                    value={esCliente ? cliente.telefono : form.clienteTelefono}
                    onChange={(e) =>
                      actualizar(
                        "clienteTelefono",
                        e.target.value.replace(/\D/g, "")
                      )
                    }
                    placeholder="3001234567"
                  />
                )}
              </Campo>
            </div>
          </section>

          <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            <div className="border-b border-slate-100 px-5 py-4 sm:px-6">
              <div className="flex items-center gap-3">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-sm font-extrabold text-emerald-700">
                  03
                </span>
                <div>
                  <h2 className="font-bold text-slate-900">Horario de juego</h2>
                  <p className="text-xs text-slate-500">
                    Selecciona la hora de inicio y finalización.
                  </p>
                </div>
              </div>
            </div>

            <div className="space-y-5 p-5 sm:p-6">
              <div className="grid gap-4 sm:grid-cols-2">
                <Campo etiqueta="Hora de inicio" error={errores.horaInicio}>
                  {(p) => (
                    <select
                      {...p}
                      value={form.horaInicio}
                      onChange={(e) => actualizar("horaInicio", e.target.value)}
                      disabled={!cancha}
                    >
                      <option value="">Selecciona inicio</option>
                      {opcionesHora.slice(0, -1).map((h) => (
                        <option key={h} value={h}>
                          {h}
                        </option>
                      ))}
                    </select>
                  )}
                </Campo>

                <Campo etiqueta="Hora de finalización" error={errores.horaFin}>
                  {(p) => (
                    <select
                      {...p}
                      value={form.horaFin}
                      onChange={(e) => actualizar("horaFin", e.target.value)}
                      disabled={!cancha}
                    >
                      <option value="">Selecciona fin</option>
                      {opcionesHora.slice(1).map((h) => (
                        <option key={h} value={h}>
                          {h}
                        </option>
                      ))}
                    </select>
                  )}
                </Campo>
              </div>

              {cruce && !errores.horaInicio && (
                <Alerta tipo="aviso">
                  El horario elegido se cruza con una reserva de{" "}
                  {cruce.horaInicio} a {cruce.horaFin}.
                </Alerta>
              )}

              <p className="text-xs leading-5 text-slate-500">
                También puedes seleccionar los bloques disponibles en el
                calendario de horarios.
              </p>
            </div>
          </section>

          <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
            <Link
              to={editando ? `/canchas/${form.cancha}` : "/canchas"}
              className="btn-secundario text-center"
            >
              Cancelar
            </Link>
            <button
              type="submit"
              className="btn-primario min-w-48"
              disabled={enviando || (!esAdmin && !esCliente)}
            >
              {enviando
                ? "Guardando…"
                : editando
                ? "Guardar cambios"
                : "Confirmar reserva"}
            </button>
          </div>
        </div>

        <aside className="space-y-5 lg:sticky lg:top-24 lg:col-span-2">
          <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            <div className="border-b border-slate-100 px-5 py-4">
              <h2 className="font-bold text-slate-900">Disponibilidad</h2>
              <p className="mt-1 text-xs text-slate-500">
                {form.fecha ? fechaLarga(form.fecha) : "Selecciona una fecha"}
              </p>
            </div>

            <div className="p-5">
              {!cancha ? (
                <div className="py-7 text-center">
                  <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-slate-100 text-2xl">
                    🗓️
                  </div>
                  <p className="mt-3 text-sm font-semibold text-slate-700">
                    Selecciona una cancha
                  </p>
                  <p className="mt-1 text-xs leading-5 text-slate-500">
                    Aquí aparecerán los horarios disponibles para reservar.
                  </p>
                </div>
              ) : disponibilidad.cargando ? (
                <Cargando texto="Consultando horarios…" />
              ) : disponibilidad.error ? (
                <AlertaError
                  error={disponibilidad.error}
                  onReintentar={disponibilidad.recargar}
                />
              ) : (
                <SelectorHorario
                  cancha={cancha}
                  ocupados={ocupados}
                  seleccion={form.horaInicio && form.horaFin ? form : null}
                  onSeleccionar={elegirBloque}
                />
              )}
            </div>
          </section>

          <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            <div className="bg-[#10251F] px-5 py-4 text-white">
              <h2 className="font-bold">Resumen de tu reserva</h2>
              <p className="mt-1 text-xs text-slate-300">
                El valor se actualiza según el horario.
              </p>
            </div>

            <div className="space-y-4 p-5 text-sm">
              <div>
                <p className="text-xs text-slate-500">Cancha</p>
                <p className="mt-1 font-semibold text-slate-900">
                  {cancha?.nombre || "Sin seleccionar"}
                </p>
              </div>

              <div>
                <p className="text-xs text-slate-500">Fecha</p>
                <p className="mt-1 font-semibold text-slate-900">
                  {form.fecha ? fechaLarga(form.fecha) : "Sin seleccionar"}
                </p>
              </div>

              <div>
                <p className="text-xs text-slate-500">Horario</p>
                <p className="mt-1 font-semibold text-slate-900">
                  {form.horaInicio && form.horaFin
                    ? `${form.horaInicio} – ${form.horaFin}`
                    : "Sin seleccionar"}
                </p>
              </div>

              <div className="flex justify-between border-t border-slate-100 pt-4">
                <span className="text-slate-500">Precio por hora</span>
                <span className="font-semibold text-slate-800">
                  {cancha ? pesos(cancha.precioHora) : "—"}
                </span>
              </div>

              <div className="flex justify-between">
                <span className="text-slate-500">Duración</span>
                <span className="font-semibold text-slate-800">
                  {horas ? `${horas} ${horas === 1 ? "hora" : "horas"}` : "—"}
                </span>
              </div>

              <div className="rounded-xl bg-emerald-50 p-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-emerald-900">
                    Total estimado
                  </span>
                  <span className="text-xl font-extrabold text-emerald-800">
                    {pesos(total)}
                  </span>
                </div>
                <p className="mt-1 text-xs text-emerald-700">
                  El valor final se confirmará al guardar la reserva.
                </p>
              </div>
            </div>
          </section>
        </aside>
      </form>
    </div>
  );
}
