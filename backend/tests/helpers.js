const mongoose = require('mongoose');

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = process.env.JWT_SECRET || 'secreto-de-pruebas';

let servidorMemoria;

/**
 * Conecta a una base de datos de pruebas. Usa MONGODB_URI_TEST si existe
 * (por ejemplo, un Mongo local o el servicio de CI); si no, levanta un
 * MongoDB en memoria con mongodb-memory-server.
 */
async function conectarBdPruebas() {
  let uri = process.env.MONGODB_URI_TEST;
  if (!uri) {
    const { MongoMemoryServer } = require('mongodb-memory-server');
    servidorMemoria = await MongoMemoryServer.create();
    uri = servidorMemoria.getUri('canchaya-test');
  }
  const { conectar } = require('../src/config/db');
  await conectar(uri);
}

async function limpiarBd() {
  await Promise.all(Object.values(mongoose.connection.collections).map((c) => c.deleteMany({})));
}

async function cerrarBdPruebas() {
  await mongoose.connection.dropDatabase();
  await mongoose.disconnect();
  if (servidorMemoria) await servidorMemoria.stop();
}

/** Fecha AAAA-MM-DD dentro de n días (siempre futura para no chocar con la regla de fechas pasadas). */
function enDias(n) {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

module.exports = { conectarBdPruebas, limpiarBd, cerrarBdPruebas, enDias };
