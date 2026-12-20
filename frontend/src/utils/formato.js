export const DEPORTES = [
  { valor: 'futbol5', etiqueta: 'Fútbol 5', icono: '⚽' },
  { valor: 'microfutbol', etiqueta: 'Microfútbol', icono: '🥅' },
  { valor: 'baloncesto', etiqueta: 'Baloncesto', icono: '🏀' },
  { valor: 'voleibol', etiqueta: 'Voleibol', icono: '🏐' },
];

export function infoDeporte(valor) {
  return DEPORTES.find((d) => d.valor === valor) ?? { valor, etiqueta: valor || 'Otro', icono: '🏟️' };
}

const formatoPesos = new Intl.NumberFormat('es-CO', { style: 'currency', currency: 'COP', maximumFractionDigits: 0 });

export const pesos = (valor) => formatoPesos.format(Number(valor) || 0);

/** Fecha local en formato AAAA-MM-DD (hora de Colombia en el navegador del usuario). */
export function hoyISO() {
  const ahora = new Date();
  const local = new Date(ahora.getTime() - ahora.getTimezoneOffset() * 60000);
  return local.toISOString().slice(0, 10);
}

/** La API puede devolver la fecha como "AAAA-MM-DD" o como ISO completo. */
export const soloFecha = (fecha) => (fecha ? String(fecha).slice(0, 10) : '');

export function fechaLarga(fecha) {
  const iso = soloFecha(fecha);
  if (!iso) return '';
  const [a, m, d] = iso.split('-').map(Number);
  const texto = new Date(a, m - 1, d).toLocaleDateString('es-CO', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
  return texto.charAt(0).toUpperCase() + texto.slice(1);
}

/** "HH:mm" → minutos desde la medianoche. */
export function aMinutos(hora) {
  const [h, m] = String(hora || '').split(':').map(Number);
  return h * 60 + (m || 0);
}

export function aHora(minutos) {
  const h = String(Math.floor(minutos / 60)).padStart(2, '0');
  const m = String(minutos % 60).padStart(2, '0');
  return `${h}:${m}`;
}

/** Bloques de una hora entre apertura y cierre, marcando los que se cruzan con un horario ocupado. */
export function bloquesDelDia(horaApertura = '06:00', horaCierre = '22:00', ocupados = []) {
  const inicio = aMinutos(horaApertura);
  const fin = aMinutos(horaCierre);
  const bloques = [];
  for (let t = inicio; t + 60 <= fin; t += 60) {
    const ocupado = ocupados.some((o) => aMinutos(o.horaInicio) < t + 60 && aMinutos(o.horaFin) > t);
    bloques.push({ horaInicio: aHora(t), horaFin: aHora(t + 60), ocupado });
  }
  return bloques;
}

export const idDe = (obj) => obj?._id ?? obj?.id;
