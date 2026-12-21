const path = require('path');
const fs = require('fs');
const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const morgan = require('morgan');
const swaggerUi = require('swagger-ui-express');
const YAML = require('yaml');

const config = require('./config');
const rutas = require('./routes');
const { rutaNoEncontrada, manejadorErrores } = require('./middlewares/errores');

const especificacion = YAML.parse(fs.readFileSync(path.join(__dirname, 'docs', 'openapi.yaml'), 'utf8'));

function crearApp() {
  const app = express();

  // Cloud Run está detrás de un proxy de Google: así req.ip y req.protocol son correctos.
  app.set('trust proxy', 1);
  app.disable('x-powered-by');

  app.use(helmet());
  app.use(
    cors({
      origin(origen, callback) {
        // Sin cabecera Origin (Postman, curl, pruebas) o en la lista blanca: permitido.
        if (!origen || config.corsOrigenes.includes('*') || config.corsOrigenes.includes(origen)) {
          return callback(null, true);
        }
        return callback(new Error(`CORS: el origen ${origen} no está permitido.`));
      },
      methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization'],
      exposedHeaders: ['Location'],
    })
  );
  app.use(express.json({ limit: '100kb' }));
  if (config.entorno !== 'test') app.use(morgan(config.entorno === 'production' ? 'combined' : 'dev'));

  // Documentación interactiva (Swagger UI) y especificación OpenAPI en JSON.
  app.get('/api/docs.json', (_req, res) => res.json(especificacion));
  app.use(
    '/api/docs',
    // Swagger UI necesita scripts en línea, así que se relaja la CSP solo en esta ruta.
    helmet.contentSecurityPolicy({ useDefaults: true, directives: { 'script-src': ["'self'", "'unsafe-inline'"] } }),
    swaggerUi.serve,
    swaggerUi.setup(especificacion, { customSiteTitle: 'CanchaYa API · Documentación' })
  );

  app.get('/', (_req, res) => res.redirect('/api/docs'));
  app.use('/api', rutas);

  app.use(rutaNoEncontrada);
  app.use(manejadorErrores);

  return app;
}

module.exports = crearApp;
