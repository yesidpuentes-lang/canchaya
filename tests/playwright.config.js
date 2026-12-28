// @ts-check
const { defineConfig, devices } = require('@playwright/test');

/**
 * Pruebas funcionales de la interfaz de CanchaYa.
 * Por defecto se ejecutan contra el sitio en producción (Firebase Hosting + Cloud Run).
 * Para probar en local: BASE_URL=http://localhost:5173 npx playwright test
 *
 * Cada prueba corre en tres tamaños de pantalla (móvil, tableta y escritorio)
 * para validar el diseño responsivo.
 */
module.exports = defineConfig({
  testDir: './e2e',
  timeout: 45_000,
  expect: { timeout: 15_000 },
  fullyParallel: true,
  retries: process.env.CI ? 1 : 0,
  reporter: [['list'], ['html', { open: 'never', outputFolder: 'reportes/playwright' }]],
  use: {
    baseURL: process.env.BASE_URL || 'https://canchaya-2026.web.app',
    locale: 'es-CO',
    timezoneId: 'America/Bogota',
    screenshot: 'only-on-failure',
    trace: 'off',
    // Opcional: usar un Chromium ya instalado (CHROMIUM_PATH=/ruta/al/chrome).
    launchOptions: process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {},
  },
  projects: [
    { name: 'movil', use: { ...devices['Pixel 7'] } },
    { name: 'tableta', use: { ...devices['Desktop Chrome'], viewport: { width: 820, height: 1180 } } },
    { name: 'escritorio', use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 } } },
  ],
});
