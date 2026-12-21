const config = require('../config');

const REGEX_HORA = /^([01]\d|2[0-3]):[0-5]\d$/;
const REGEX_FECHA = /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/;

/** "19:30" -> 1170 */
function aMinutos(hora) {
  const [h, m] = hora.split(':').map(Number);
  return h * 60 + m;
}

/** Duración en horas entre dos "HH:mm" (puede ser fraccionaria, ej. 1.5). */
function duracionHoras(inicio, fin) {
  return (aMinutos(fin) - aMinutos(inicio)) / 60;
}

/** Comprueba que "AAAA-MM-DD" sea una fecha real del calendario (no 2027-02-30). */
function esFechaValida(fecha) {
  if (!REGEX_FECHA.test(fecha)) return false;
  const [a, m, d] = fecha.split('-').map(Number);
  const f = new Date(Date.UTC(a, m - 1, d));
  return f.getUTCFullYear() === a && f.getUTCMonth() === m - 1 && f.getUTCDate() === d;
}

/** Fecha y hora actuales en la zona horaria del negocio (Colombia, UTC-5). */
function ahoraNegocio(ahora = new Date()) {
  const partes = new Intl.DateTimeFormat('en-CA', {
    timeZone: config.zonaHoraria,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  })
    .formatToParts(ahora)
    .reduce((acc, p) => ({ ...acc, [p.type]: p.value }), {});
  return { fecha: `${partes.year}-${partes.month}-${partes.day}`, hora: `${partes.hour}:${partes.minute}` };
}

module.exports = { REGEX_HORA, REGEX_FECHA, aMinutos, duracionHoras, esFechaValida, ahoraNegocio };
