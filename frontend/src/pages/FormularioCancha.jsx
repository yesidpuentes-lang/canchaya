
import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { AlertaError } from '../components/Alerta';
import Campo from '../components/Campo';
import Cargando from '../components/Cargando';
import { canchasApi } from '../services/api';
import { DEPORTES, idDe } from '../utils/formato';
import { useApi } from '../utils/useApi';
import { validarCancha } from '../utils/validaciones';

const VACIA = {
  nombre: '',
  deporte: '',
  ubicacion: '',
  precioHora: '',
  horaApertura: '06:00',
  horaCierre: '22:00',
  activa: true,
};

/** Formulario de administración para crear o editar una cancha. */
export default function FormularioCancha() {
  const { id } = useParams();
  const editando = Boolean(id);
  const navegar = useNavigate();

  const [form, setForm] = useState(VACIA);
  const [errores, setErrores] = useState({});
  const [tocado, setTocado] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [errorApi, setErrorApi] = useState(null);

  const original = useApi(
    () => (editando ? canchasApi.obtener(id) : Promise.resolve(null)),
    [id],
  );

  useEffect(() => {
    const c = original.datos;
    if (c) {
      setForm({
        ...VACIA,
        ...c,
        precioHora: String(c.precioHora ?? ''),
        activa: c.activa !== false,
      });
    }
  }, [original.datos]);

  const actualizar = (campo, valor) => {
    const siguiente = { ...form, [campo]: valor };
    setForm(siguiente);

    if (tocado) {
      setErrores(validarCancha(siguiente));
    }
  };

  const enviar = async (e) => {
    e.preventDefault();
    setTocado(true);
    setErrorApi(null);

    const encontrados = validarCancha(form);
    setErrores(encontrados);

    if (Object.keys(encontrados).length > 0) return;

    const cuerpo = {
      nombre: form.nombre.trim(),
      deporte: form.deporte,
      ubicacion: form.ubicacion.trim(),
      precioHora: Number(form.precioHora),
      horaApertura: form.horaApertura,
      horaCierre: form.horaCierre,
      activa: form.activa,
    };

    setEnviando(true);

    try {
      const guardada = editando
        ? await canchasApi.actualizar(id, cuerpo)
        : await canchasApi.crear(cuerpo);

      navegar(`/canchas/${idDe(guardada) ?? id}`);
    } catch (error) {
      setErrorApi(error);
    } finally {
      setEnviando(false);
    }
  };

  if (editando && original.cargando) {
    return <Cargando texto="Cargando cancha…" />;
  }

  if (editando && original.error) {
    return (
      <AlertaError
        error={original.error}
        onReintentar={original.recargar}
      />
    );
  }

  return (
    <div className="mx-auto max-w-6xl space-y-8 pb-10">
      {/* ENCABEZADO */}
      <section className="relative isolate overflow-hidden rounded-[2rem] bg-[#10251F] px-6 py-9 text-white shadow-xl sm:px-10 sm:py-12">
        <div className="absolute -right-20 -top-28 -z-10 h-72 w-72 rounded-full bg-emerald-500/20 blur-3xl" />
        <div className="absolute -bottom-32 left-1/3 -z-10 h-64 w-64 rounded-full bg-teal-400/10 blur-3xl" />

        <Link
          to={editando ? `/canchas/${id}` : '/canchas'}
          className="inline-flex items-center gap-2 text-sm font-semibold text-emerald-200 transition hover:text-white"
        >
          <span aria-hidden="true">←</span>
          Volver a las canchas
        </Link>

        <div className="mt-7 max-w-2xl">
          <span className="inline-flex items-center gap-2 rounded-full border border-emerald-400/30 bg-emerald-400/10 px-3 py-1.5 text-xs font-bold uppercase tracking-wider text-emerald-300">
            <span className="h-2 w-2 rounded-full bg-emerald-400" />
            Administración CanchaYa
          </span>

          <h1 className="mt-5 text-3xl font-black tracking-tight sm:text-4xl lg:text-5xl">
            {editando ? 'Actualiza tu cancha' : 'Registra una nueva cancha'}
          </h1>

          <p className="mt-4 max-w-xl text-sm leading-7 text-slate-300 sm:text-base">
            {editando
              ? 'Mantén actualizada la información de este espacio deportivo y ofrece información clara a tus clientes.'
              : 'Agrega un nuevo espacio deportivo al catálogo de CanchaYa y permite que los usuarios conozcan sus características y horarios.'}
          </p>
        </div>
      </section>

      <AlertaError error={errorApi} />

      <div className="grid items-start gap-6 lg:grid-cols-[1fr_300px]">
        {/* FORMULARIO */}
        <form noValidate onSubmit={enviar} className="space-y-5">
          {/* INFORMACIÓN GENERAL */}
          <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
            <div className="mb-6 flex items-start gap-4">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-xl">
                🏟️
              </span>
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-emerald-700">
                  Paso 01
                </p>
                <h2 className="mt-1 text-lg font-extrabold text-slate-900">
                  Información general
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  Identifica el espacio deportivo y sus características.
                </p>
              </div>
            </div>

            <div className="space-y-5">
              <Campo etiqueta="Nombre de la cancha" error={errores.nombre}>
                {(p) => (
                  <input
                    {...p}
                    type="text"
                    maxLength={80}
                    value={form.nombre}
                    onChange={(e) => actualizar('nombre', e.target.value)}
                    placeholder="Ej. Cancha Sintética La 80"
                  />
                )}
              </Campo>

              <div className="grid gap-5 sm:grid-cols-2">
                <Campo etiqueta="Deporte" error={errores.deporte}>
                  {(p) => (
                    <select
                      {...p}
                      value={form.deporte}
                      onChange={(e) => actualizar('deporte', e.target.value)}
                    >
                      <option value="">Selecciona un deporte</option>
                      {DEPORTES.map((d) => (
                        <option key={d.valor} value={d.valor}>
                          {d.etiqueta}
                        </option>
                      ))}
                    </select>
                  )}
                </Campo>

                <Campo etiqueta="Precio por hora (COP)" error={errores.precioHora}>
                  {(p) => (
                    <div className="relative">
                      <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm font-bold text-slate-400">
                        $
                      </span>
                      <input
                        {...p}
                        className={`${p.className || ''} pl-8`}
                        type="number"
                        inputMode="numeric"
                        min="1"
                        step="1000"
                        value={form.precioHora}
                        onChange={(e) => actualizar('precioHora', e.target.value)}
                        placeholder="90000"
                      />
                    </div>
                  )}
                </Campo>
              </div>
            </div>
          </section>

          {/* UBICACIÓN */}
          <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
            <div className="mb-6 flex items-start gap-4">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-xl">
                📍
              </span>
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-emerald-700">
                  Paso 02
                </p>
                <h2 className="mt-1 text-lg font-extrabold text-slate-900">
                  Ubicación
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  Facilita que los clientes encuentren el establecimiento.
                </p>
              </div>
            </div>

            <Campo etiqueta="Dirección o ubicación" error={errores.ubicacion}>
              {(p) => (
                <input
                  {...p}
                  type="text"
                  maxLength={150}
                  value={form.ubicacion}
                  onChange={(e) => actualizar('ubicacion', e.target.value)}
                  placeholder="Ej. Cra. 80 # 45-12, Bogotá"
                />
              )}
            </Campo>
          </section>

          {/* HORARIOS */}
          <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
            <div className="mb-6 flex items-start gap-4">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-xl">
                🕒
              </span>
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-emerald-700">
                  Paso 03
                </p>
                <h2 className="mt-1 text-lg font-extrabold text-slate-900">
                  Horarios de atención
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  Define el horario en el que se puede reservar esta cancha.
                </p>
              </div>
            </div>

            <div className="grid gap-5 sm:grid-cols-2">
              <Campo etiqueta="Hora de apertura" error={errores.horaApertura}>
                {(p) => (
                  <input
                    {...p}
                    type="time"
                    step="3600"
                    value={form.horaApertura}
                    onChange={(e) => actualizar('horaApertura', e.target.value)}
                  />
                )}
              </Campo>

              <Campo etiqueta="Hora de cierre" error={errores.horaCierre}>
                {(p) => (
                  <input
                    {...p}
                    type="time"
                    step="3600"
                    value={form.horaCierre}
                    onChange={(e) => actualizar('horaCierre', e.target.value)}
                  />
                )}
              </Campo>
            </div>

            <div className="mt-5 rounded-xl bg-slate-50 p-4">
              <p className="text-xs leading-5 text-slate-500">
                <strong className="text-slate-700">Recuerda:</strong> los
                horarios registrados determinan el rango de atención de la
                cancha para las reservas.
              </p>
            </div>
          </section>

          {/* ESTADO */}
          <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-4">
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-50 text-xl">
                  ✓
                </span>
                <div>
                  <h2 className="font-extrabold text-slate-900">
                    Estado de la cancha
                  </h2>
                  <p className="mt-1 text-sm text-slate-500">
                    Controla si aparece disponible para los clientes.
                  </p>
                </div>
              </div>

              <label className="flex cursor-pointer items-center gap-3">
                <span className={`text-sm font-bold ${form.activa ? 'text-emerald-700' : 'text-slate-500'}`}>
                  {form.activa ? 'Activa' : 'Inactiva'}
                </span>
                <input
                  type="checkbox"
                  className="peer sr-only"
                  checked={form.activa}
                  onChange={(e) => actualizar('activa', e.target.checked)}
                />
                <span className="relative h-7 w-12 rounded-full bg-slate-300 transition peer-checked:bg-emerald-500 peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-emerald-600 after:absolute after:left-1 after:top-1 after:h-5 after:w-5 after:rounded-full after:bg-white after:shadow after:transition peer-checked:after:translate-x-5" />
              </label>
            </div>
          </section>

          {/* ACCIONES */}
          <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
            <Link
              to={editando ? `/canchas/${id}` : '/canchas'}
              className="inline-flex items-center justify-center rounded-xl border border-slate-200 bg-white px-6 py-3.5 text-sm font-bold text-slate-700 transition hover:border-slate-300 hover:bg-slate-50"
            >
              Cancelar
            </Link>

            <button
              type="submit"
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-7 py-3.5 text-sm font-bold text-white shadow-lg shadow-emerald-900/15 transition hover:-translate-y-0.5 hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-60"
              disabled={enviando}
            >
              {enviando ? (
                'Guardando…'
              ) : (
                <>
                  {editando ? 'Guardar cambios' : 'Registrar cancha'}
                  <span aria-hidden="true">→</span>
                </>
              )}
            </button>
          </div>
        </form>

        {/* PANEL LATERAL */}
        <aside className="space-y-5 lg:sticky lg:top-24">
          <div className="overflow-hidden rounded-3xl bg-[#10251F] p-6 text-white shadow-lg">
            <span className="text-3xl" aria-hidden="true">⚽</span>
            <h3 className="mt-4 text-lg font-extrabold">
              Una buena ficha atrae más jugadores
            </h3>
            <p className="mt-2 text-sm leading-6 text-slate-300">
              Mantén la información de tus espacios deportivos clara y
              actualizada para facilitar las reservas.
            </p>
          </div>

          <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
            <h3 className="font-extrabold text-slate-900">
              Recomendaciones
            </h3>

            <ul className="mt-4 space-y-4 text-sm text-slate-600">
              <li className="flex gap-3">
                <span className="text-emerald-600">✓</span>
                Utiliza un nombre fácil de reconocer.
              </li>
              <li className="flex gap-3">
                <span className="text-emerald-600">✓</span>
                Registra una ubicación precisa.
              </li>
              <li className="flex gap-3">
                <span className="text-emerald-600">✓</span>
                Verifica el precio por hora.
              </li>
              <li className="flex gap-3">
                <span className="text-emerald-600">✓</span>
                Mantén actualizados los horarios.
              </li>
            </ul>
          </div>

          <div className="rounded-2xl border border-emerald-100 bg-emerald-50 p-4">
            <p className="text-xs font-bold text-emerald-800">
              CANCHAYA · ADMINISTRACIÓN
            </p>
            <p className="mt-1 text-xs leading-5 text-emerald-700">
              Los cambios se reflejarán en la información de la cancha una
              vez guardados correctamente.
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}
