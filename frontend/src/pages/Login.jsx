
import { useState } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { AlertaError } from '../components/Alerta';
import Campo from '../components/Campo';
import { useAuth } from '../context/AuthContext';
import { validarLogin } from '../utils/validaciones';

export default function Login() {
  const { usuario, iniciarSesion } = useAuth();
  const navegar = useNavigate();
  const ubicacion = useLocation();

  const [form, setForm] = useState({ email: '', password: '' });
  const [errores, setErrores] = useState({});
  const [errorApi, setErrorApi] = useState(null);
  const [enviando, setEnviando] = useState(false);
  const [mostrarPassword, setMostrarPassword] = useState(false);

  if (usuario) {
    return <Navigate to={ubicacion.state?.desde ?? '/'} replace />;
  }

  const enviar = async (e) => {
    e.preventDefault();
    setErrorApi(null);

    const encontrados = validarLogin(form);
    setErrores(encontrados);

    if (Object.keys(encontrados).length > 0) return;

    setEnviando(true);

    try {
      await iniciarSesion(form.email.trim(), form.password);
      navegar(ubicacion.state?.desde ?? '/', { replace: true });
    } catch (error) {
      setErrorApi(error);
    } finally {
      setEnviando(false);
    }
  };

  return (
    <div className="mx-auto max-w-6xl py-6 sm:py-10">
      <div className="grid min-h-[620px] overflow-hidden rounded-[2rem] border border-slate-200 bg-white shadow-xl lg:grid-cols-2">
        {/* PANEL VISUAL */}
        <section className="relative isolate flex min-h-[280px] flex-col justify-between overflow-hidden bg-[#10251F] p-7 text-white sm:p-10 lg:min-h-full lg:p-12">
          <img
            src="https://images.unsplash.com/photo-1522778119026-d647f0596c20?w=1400&auto=format&fit=crop&q=85"
            alt="Instalaciones deportivas"
            className="absolute inset-0 -z-20 h-full w-full object-cover"
          />

          <div className="absolute inset-0 -z-10 bg-gradient-to-br from-[#10251F]/95 via-[#10251F]/75 to-[#10251F]/50" />

          <LinkLogo />

          <div className="relative z-10 mt-10 max-w-lg lg:mt-20">
            <span className="inline-flex items-center gap-2 rounded-full border border-emerald-300/30 bg-emerald-400/10 px-3 py-1.5 text-xs font-bold uppercase tracking-wider text-emerald-200">
              <span className="h-2 w-2 rounded-full bg-emerald-400" />
              Tu espacio deportivo
            </span>

            <h1 className="mt-6 text-3xl font-black leading-tight tracking-tight sm:text-4xl lg:text-5xl">
              El deporte se vive mejor cuando todo está organizado.
            </h1>

            <p className="mt-5 max-w-md text-sm leading-7 text-slate-200 sm:text-base">
              Administra las canchas, consulta las reservas y mantén la
              información de tu establecimiento en un solo lugar.
            </p>
          </div>

          <div className="relative z-10 mt-12 flex items-center gap-3 border-t border-white/20 pt-5">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-400/15 text-xl">
              ⚽
            </span>
            <div>
              <p className="text-sm font-bold">CanchaYa</p>
              <p className="text-xs text-slate-300">
                Gestión deportiva más sencilla
              </p>
            </div>
          </div>
        </section>

        {/* PANEL DE ACCESO */}
        <section className="flex flex-col justify-center px-6 py-10 sm:px-12 lg:px-14">
          <div className="mx-auto w-full max-w-md">
            <div className="mb-9">
              <img
                src="/favicon.svg"
                alt="CanchaYa"
                className="h-12 w-12"
              />

              <p className="mt-8 text-xs font-bold uppercase tracking-[0.18em] text-emerald-700">
                Panel de administración
              </p>

              <h2 className="mt-3 text-3xl font-black tracking-tight text-slate-900 sm:text-4xl">
                Bienvenido de nuevo
              </h2>

              <p className="mt-3 text-sm leading-6 text-slate-500">
                Ingresa tus credenciales para acceder a la plataforma y
                gestionar tu establecimiento.
              </p>
            </div>

            <AlertaError error={errorApi} />

            <form noValidate onSubmit={enviar} className="space-y-5">
              <Campo etiqueta="Correo electrónico" error={errores.email}>
                {(p) => (
                  <input
                    {...p}
                    type="email"
                    autoComplete="username"
                    value={form.email}
                    onChange={(e) =>
                      setForm({ ...form, email: e.target.value })
                    }
                    placeholder="correo@ejemplo.com"
                  />
                )}
              </Campo>

              <Campo etiqueta="Contraseña" error={errores.password}>
                {(p) => (
                  <div className="relative">
                    <input
                      {...p}
                      className={`${p.className || ''} pr-20`}
                      type={mostrarPassword ? 'text' : 'password'}
                      autoComplete="current-password"
                      value={form.password}
                      onChange={(e) =>
                        setForm({ ...form, password: e.target.value })
                      }
                      placeholder="Ingresa tu contraseña"
                    />

                    <button
                      type="button"
                      onClick={() => setMostrarPassword(!mostrarPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-500 transition hover:text-emerald-700"
                      aria-label={
                        mostrarPassword
                          ? 'Ocultar contraseña'
                          : 'Mostrar contraseña'
                      }
                    >
                      {mostrarPassword ? 'Ocultar' : 'Mostrar'}
                    </button>
                  </div>
                )}
              </Campo>

              <button
                type="submit"
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-6 py-4 text-sm font-bold text-white shadow-lg shadow-emerald-900/15 transition hover:-translate-y-0.5 hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-60"
                disabled={enviando}
              >
                {enviando ? (
                  'Ingresando…'
                ) : (
                  <>
                    Iniciar sesión
                    <span aria-hidden="true">→</span>
                  </>
                )}
              </button>
            </form>

            <div className="mt-8 border-t border-slate-100 pt-6">
              <p className="text-center text-xs leading-5 text-slate-400">
                Acceso exclusivo para administradores autorizados.
                <br />
                CanchaYa · Plataforma de gestión deportiva
              </p>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}

function LinkLogo() {
  return (
    <div className="relative z-10 flex items-center gap-3">
      <img
        src="/favicon.svg"
        alt=""
        className="h-11 w-11 rounded-xl bg-white p-1.5"
      />
      <span className="text-2xl font-black tracking-tight">CanchaYa</span>
    </div>
  );
}
