import { aMinutos, hoyISO } from './formato';

const HORA = /^([01]\d|2[0-3]):[0-5]\d$/;
const TELEFONO = /^3\d{9}$/; // Celular colombiano: 10 dígitos que empiezan por 3
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Valida el formulario de reserva. Devuelve un objeto { campo: mensaje } vacío si todo está bien. */
export function validarReserva(reserva, cancha) {
  const errores = {};
  const nombre = reserva.clienteNombre?.trim() ?? '';

  if (!reserva.cancha) errores.cancha = 'Selecciona una cancha.';
  if (nombre.length < 3) errores.clienteNombre = 'Escribe tu nombre (mínimo 3 caracteres).';
  else if (nombre.length > 80) errores.clienteNombre = 'El nombre no puede superar 80 caracteres.';
  if (!TELEFONO.test(reserva.clienteTelefono?.trim() ?? ''))
    errores.clienteTelefono = 'Ingresa un celular válido de 10 dígitos que empiece por 3.';

  if (!reserva.fecha) errores.fecha = 'Selecciona la fecha.';
  else if (reserva.fecha < hoyISO()) errores.fecha = 'La fecha no puede estar en el pasado.';

  if (!HORA.test(reserva.horaInicio ?? '')) errores.horaInicio = 'Selecciona la hora de inicio.';
  if (!HORA.test(reserva.horaFin ?? '')) errores.horaFin = 'Selecciona la hora de fin.';

  if (!errores.horaInicio && !errores.horaFin) {
    const inicio = aMinutos(reserva.horaInicio);
    const fin = aMinutos(reserva.horaFin);
    if (fin <= inicio) errores.horaFin = 'La hora de fin debe ser posterior a la de inicio.';
    else if (cancha && (inicio < aMinutos(cancha.horaApertura) || fin > aMinutos(cancha.horaCierre)))
      errores.horaInicio = `La cancha atiende de ${cancha.horaApertura} a ${cancha.horaCierre}.`;
  }
  return errores;
}

/** Valida el formulario de cancha (solo administrador). */
export function validarCancha(cancha) {
  const errores = {};
  const nombre = cancha.nombre?.trim() ?? '';
  const ubicacion = cancha.ubicacion?.trim() ?? '';
  const precio = Number(cancha.precioHora);

  if (nombre.length < 3) errores.nombre = 'El nombre debe tener al menos 3 caracteres.';
  else if (nombre.length > 80) errores.nombre = 'El nombre no puede superar 80 caracteres.';
  if (!cancha.deporte) errores.deporte = 'Selecciona el deporte.';
  if (ubicacion.length < 5) errores.ubicacion = 'Escribe la dirección o ubicación (mínimo 5 caracteres).';
  if (cancha.precioHora === '' || Number.isNaN(precio)) errores.precioHora = 'Ingresa el precio por hora.';
  else if (precio <= 0) errores.precioHora = 'El precio debe ser mayor que cero.';
  else if (!Number.isInteger(precio)) errores.precioHora = 'Usa un valor entero en pesos.';
  if (!HORA.test(cancha.horaApertura ?? '')) errores.horaApertura = 'Hora inválida (HH:mm).';
  if (!HORA.test(cancha.horaCierre ?? '')) errores.horaCierre = 'Hora inválida (HH:mm).';
  if (!errores.horaApertura && !errores.horaCierre && aMinutos(cancha.horaCierre) - aMinutos(cancha.horaApertura) < 60)
    errores.horaCierre = 'El cierre debe ser al menos una hora después de la apertura.';
  return errores;
}

export function validarLogin({ email, password }) {
  const errores = {};
  if (!EMAIL.test(email?.trim() ?? '')) errores.email = 'Ingresa un correo válido.';
  if (!password || password.length < 6) errores.password = 'La contraseña debe tener al menos 6 caracteres.';
  return errores;
}
