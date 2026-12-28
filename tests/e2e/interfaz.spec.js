// @ts-check
const { test, expect } = require('@playwright/test');

/** Espera la primera respuesta de la API cuya ruta contiene `fragmento`. */
const respuestaApi = (page, fragmento) =>
  page.waitForResponse((r) => r.url().includes('/api/') && r.url().includes(fragmento) && r.request().method() === 'GET');

/** true si la página no tiene desplazamiento horizontal (no se "sale" de la pantalla). */
const sinDesbordeHorizontal = (page) =>
  page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1);

/** Verifica un celular aleatorio con el código de demostración (la API corre con OTP_MODO_DEMO=true). */
const verificarCelular = async (page) => {
  const telefono = `300${String(Math.floor(Math.random() * 1e7)).padStart(7, '0')}`;
  await page.getByPlaceholder('3001234567').first().fill(telefono);
  await page.getByRole('button', { name: 'Solicitar código' }).click();
  const aviso = page.getByText(/Código de demostración:/);
  await expect(aviso).toBeVisible();
  const codigo = (await aviso.textContent())?.match(/\d{6}/)?.[0] ?? '';
  await page.getByPlaceholder('Código de 6 dígitos').fill(codigo);
  await page.getByRole('button', { name: 'Verificar celular' }).click();
  await expect(page.getByLabel('Celular', { exact: true })).toHaveValue(telefono);
  return telefono;
};

test.describe('Conectividad cliente → API en la nube', () => {
  test('E2E-01 el catálogo consume la API con CORS habilitado para el sitio', async ({ page, baseURL }) => {
    const [res] = await Promise.all([respuestaApi(page, '/canchas'), page.goto('/canchas')]);
    expect(res.status()).toBe(200);
    // El navegador solo acepta la respuesta si la API autoriza el origen del sitio (CORS).
    expect(res.headers()['access-control-allow-origin']).toBe(new URL(baseURL).origin);
    const canchas = await res.json();
    expect(Array.isArray(canchas)).toBe(true);
    await expect(page.getByRole('heading', { level: 1, name: 'Explora nuestras canchas' })).toBeVisible();
    await expect(page.locator('article').first()).toBeVisible();
    expect(await page.locator('article').count()).toBeGreaterThan(0);
  });

  test('E2E-02 el detalle de una cancha carga su disponibilidad desde la API', async ({ page }) => {
    await page.goto('/canchas');
    const primera = page.locator('article').first();
    const nombre = (await primera.getByRole('heading').first().textContent())?.trim();
    const disp = respuestaApi(page, '/disponibilidad');
    await primera.getByRole('link', { name: 'Ver detalle' }).click();
    await expect(page).toHaveURL(/\/canchas\/[a-f0-9]{24}$/);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(nombre || /.+/);
    expect((await disp).status()).toBe(200);
  });
});

test.describe('Validación de formularios en la interfaz', () => {
  test('E2E-03 reservar sin datos muestra los errores por campo y no envía nada', async ({ page }) => {
    await page.goto('/reservar');
    await expect(page.getByRole('heading', { level: 1, name: 'Reserva tu próxima cancha' })).toBeVisible();
    await verificarCelular(page);
    let envios = 0;
    page.on('request', (r) => r.method() === 'POST' && r.url().includes('/api/reservas') && envios++);
    await page.getByRole('button', { name: 'Confirmar reserva' }).click();
    await expect(page.getByText('Escribe tu nombre (mínimo 3 caracteres).')).toBeVisible();
    expect(await page.locator('[aria-invalid="true"]').count()).toBeGreaterThanOrEqual(3);
    expect(envios).toBe(0);
  });

  test('E2E-04 el celular solo acepta dígitos, exige que empiece por 3 y sin verificarlo no se puede reservar', async ({ page }) => {
    await page.goto('/reservar');
    let solicitudes = 0;
    page.on('request', (r) => r.method() === 'POST' && r.url().includes('/auth/cliente/') && solicitudes++);
    const celular = page.getByPlaceholder('3001234567').first();
    await celular.pressSequentially('2abc001234');
    await expect(celular).toHaveValue('2001234'); // las letras se eliminan al escribir
    await page.getByRole('button', { name: 'Solicitar código' }).click();
    await expect(page.getByText('Ingresa un celular colombiano válido de 10 dígitos.')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Confirmar reserva' })).toBeDisabled();
    expect(solicitudes).toBe(0);
  });

  test('E2E-05 el login valida correo y contraseña antes de llamar a la API', async ({ page }) => {
    await page.goto('/login');
    let llamadas = 0;
    page.on('request', (r) => r.url().includes('/api/auth/login') && llamadas++);
    await page.getByLabel('Correo electrónico').fill('no-es-correo');
    await page.getByLabel('Contraseña', { exact: true }).fill('123');
    await page.getByRole('button', { name: 'Iniciar sesión' }).click();
    await expect(page.getByText('Ingresa un correo válido.')).toBeVisible();
    await expect(page.getByText('La contraseña debe tener al menos 6 caracteres.')).toBeVisible();
    expect(llamadas).toBe(0);
  });

  test('E2E-06 una ruta inexistente muestra la página 404 del sitio', async ({ page }) => {
    await page.goto('/ruta-que-no-existe');
    await expect(page.getByText(/no existe|no encontrada|404/i).first()).toBeVisible();
  });
});

test.describe('Sesión del cliente', () => {
  test('E2E-08 el cliente verifica su celular y consulta sus reservas', async ({ page }) => {
    await page.goto('/reservar');
    await verificarCelular(page);
    const respuesta = respuestaApi(page, '/reservas');
    await page.goto('/mis-reservas');
    expect((await respuesta).status()).toBe(200);
    // Un celular recién verificado no ve las reservas de otras personas.
    await expect(page.getByRole('heading', { name: 'Todavía no tienes reservas' })).toBeVisible();
  });
});

test.describe('Diseño responsivo', () => {
  for (const [ruta, nombre] of [
    ['/', 'inicio'],
    ['/canchas', 'catalogo'],
    ['/reservar', 'reserva'],
  ]) {
    test(`E2E-07 ${nombre}: sin desborde horizontal y con el menú adecuado`, async ({ page }, info) => {
      await page.goto(ruta);
      await page.waitForLoadState('networkidle');
      expect(await sinDesbordeHorizontal(page)).toBe(true);

      const botonMenu = page.getByRole('button', { name: 'Abrir menú' });
      const enlaceCatalogoEscritorio = page.locator('nav').getByRole('link', { name: /canchas|catálogo/i }).first();
      const ancho = page.viewportSize()?.width ?? 0;
      if (ancho < 768) {
        // Móvil: menú hamburguesa que despliega los enlaces.
        await expect(botonMenu).toBeVisible();
        await botonMenu.click();
        await expect(page.locator('#menu-principal')).toBeVisible();
      } else {
        await expect(botonMenu).toBeHidden();
        await expect(enlaceCatalogoEscritorio).toBeVisible();
      }

      await page.screenshot({
        path: `reportes/capturas/${nombre}-${info.project.name}.png`,
        fullPage: true,
      });
    });
  }
});
