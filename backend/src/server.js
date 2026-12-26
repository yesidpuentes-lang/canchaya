const config = require('./config');
const crearApp = require('./app');
const { conectar, desconectar } = require('./config/db');

const ESPERA_REINTENTO_MS = 5000;

/**
 * Conecta a MongoDB y, si falla, reintenta cada 5 s sin detener el servidor.
 * Así Cloud Run ve el contenedor escuchando en PORT aunque Atlas tarde o falle,
 * y el error queda visible en los registros y en GET /api/health (503, "desconectada").
 */
async function conectarConReintentos() {
  for (let intento = 1; ; intento += 1) {
    try {
      await conectar(config.mongodbUri);
      console.log('MongoDB conectado.');
      return;
    } catch (err) {
      console.error(`No se pudo conectar a MongoDB (intento ${intento}): ${err.message}`);
      await new Promise((resolver) => setTimeout(resolver, ESPERA_REINTENTO_MS));
    }
  }
}

function iniciar() {
  const app = crearApp();
  // Se escucha primero (en todas las interfaces) para cumplir el chequeo de arranque de Cloud Run.
  const servidor = app.listen(config.puerto, '0.0.0.0', () => {
    console.log(`API de CanchaYa escuchando en el puerto ${config.puerto} (${config.entorno}).`);
    console.log(`Documentación: http://localhost:${config.puerto}/api/docs`);
  });

  conectarConReintentos();

  // Cloud Run envía SIGTERM antes de apagar la instancia.
  const apagar = (senal) => {
    console.log(`${senal} recibido, cerrando el servidor...`);
    servidor.close(async () => {
      await desconectar();
      process.exit(0);
    });
  };
  process.on('SIGTERM', () => apagar('SIGTERM'));
  process.on('SIGINT', () => apagar('SIGINT'));
}

iniciar();
