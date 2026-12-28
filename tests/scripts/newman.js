/**
 * Ejecuta la colección Postman con Newman y genera un reporte HTML.
 *
 *   node scripts/newman.js local        → API en http://localhost:8080/api
 *   node scripts/newman.js produccion   → API en Cloud Run
 *
 * La contraseña del administrador se lee de la variable de entorno ADMIN_PASSWORD
 * (nunca se escribe en el repositorio):
 *   Linux/macOS:  ADMIN_PASSWORD='...' npm run api:produccion
 *   PowerShell:   $env:ADMIN_PASSWORD='...'; npm run api:produccion
 * Opcional: BASE_URL para usar otra URL de la API (debe terminar en /api).
 */
const path = require('path');
const newman = require('newman');

const entorno = process.argv[2] || 'local';
const password = process.env.ADMIN_PASSWORD;
if (!password) {
  console.error('Falta la variable de entorno ADMIN_PASSWORD con la contraseña del administrador.');
  process.exit(1);
}

const carpeta = path.join(__dirname, '..', 'postman');
const marca = new Date().toISOString().slice(0, 16).replace(/[:T]/g, '-');
const envVar = [{ key: 'adminPassword', value: password }];
if (process.env.BASE_URL) envVar.push({ key: 'baseUrl', value: process.env.BASE_URL });

newman.run(
  {
    collection: path.join(carpeta, 'CanchaYa.postman_collection.json'),
    environment: path.join(carpeta, `CanchaYa-${entorno}.postman_environment.json`),
    envVar,
    reporters: ['cli', 'htmlextra', 'junit'],
    reporter: {
      htmlextra: {
        export: path.join(__dirname, '..', 'reportes', `newman-${entorno}-${marca}.html`),
        title: `CanchaYa · Pruebas de API (${entorno})`,
        browserTitle: 'CanchaYa · Newman',
        // No mostrar la contraseña ni el token en el reporte.
        skipEnvironmentVars: ['adminPassword'],
        skipHeaders: 'Authorization',
        hideRequestBody: ['POST Login administrador (200)'],
      },
      junit: { export: path.join(__dirname, '..', 'reportes', `newman-${entorno}.xml`) },
    },
  },
  (err, resumen) => {
    if (err) {
      console.error(err);
      process.exit(1);
    }
    const fallas = resumen.run.failures.length;
    console.log(fallas ? `\n${fallas} aserciones fallaron.` : '\nTodas las aserciones pasaron.');
    process.exit(fallas ? 1 : 0);
  }
);
