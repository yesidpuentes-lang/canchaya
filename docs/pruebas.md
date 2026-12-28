# Serie de pruebas de validación (Actividad 5)

**Proyecto:** CanchaYa · **Equipo:** Camilo y Yesid Puentes

Esta es la estrategia de QA, la matriz de casos de prueba y la guía para ejecutar cada suite. Todo lo descrito está en el repositorio y corre solo en GitHub Actions.

## 1. Estrategia de validación

| Nivel | Herramienta | Qué valida | Dónde está | Cantidad |
|---|---|---|---|---:|
| Unitarias backend | Jest + mocks (`jest.mock`, `jest.fn`) | Utilidades de horas, middlewares JWT (administrador y cliente) y de errores, reglas de reservas e inasistencias sin base de datos | `backend/tests/unit/` | 29 |
| Integración backend | Jest + Supertest + MongoDB | Endpoints completos (rutas → controladores → servicios → MongoDB), seguridad de entradas, CORS y cabeceras | `backend/tests/integracion/` | 46 |
| Unitarias frontend | Vitest | Validaciones de formularios del cliente y cálculo de horarios | `frontend/src/utils/*.test.js` | 12 |
| API / endpoints | Postman + Newman | 34 peticiones con 113 aserciones sobre GET, POST, PUT, PATCH y DELETE, con casos exitosos y de error | `tests/postman/` | 34 |
| Funcionales de interfaz | Playwright | Formularios, diseño responsivo (móvil, tableta y escritorio) y comunicación cliente → API en la nube | `tests/e2e/` | 10 × 3 pantallas = 30 |

> Las pruebas automáticas en GitHub Actions corren en el [repositorio de desarrollo](https://github.com/VIPER1890/reservas-canchas-cun) y los resultados de producción de la matriz son de la instancia principal (<https://canchaya-cun1890.web.app>). Las pruebas de interfaz también pasaron contra la instancia de demostración (<https://canchaya-2026.web.app>) el 27/12/2026: 30 de 30. En este repositorio, las suites apuntan por defecto a la de demostración.

**Criterios de aceptación:** todos los casos pasan, todos los errores responden en el formato uniforme `{ "error": { "codigo", "mensaje", "detalles" } }` con el código HTTP correcto, y ninguna respuesta expone contraseñas, hashes ni trazas internas.

**Integración continua:** [`backend.yml`](https://github.com/VIPER1890/reservas-canchas-cun/blob/develop/.github/workflows/backend.yml) corre Jest en cada cambio del backend y [`qa.yml`](https://github.com/VIPER1890/reservas-canchas-cun/blob/develop/.github/workflows/qa.yml) corre Vitest, Newman y Playwright en cada PR. Los reportes HTML y las capturas quedan como artefacto `reportes-qa` en la ejecución de GitHub Actions.

**Producción:** [`qa-produccion.yml`](https://github.com/VIPER1890/reservas-canchas-cun/blob/develop/.github/workflows/qa-produccion.yml) corre la misma colección Postman (Newman) contra Cloud Run y las pruebas de Playwright contra Firebase Hosting, desde la pestaña Actions. Publica los reportes como artefacto y en la rama `evidencias-act5`.

## 2. Matriz de casos de prueba

Estado: ✅ pasó. La columna **Local / CI** se verificó el 27/12/2026 con MongoDB 7 local, ya con el rediseño y la verificación del celular. La columna **Producción** se verificó el 27/12/2026, después de publicar esa versión, con el flujo `qa-produccion.yml` ([ejecución 52192936338](https://github.com/VIPER1890/reservas-canchas-cun/actions/runs/52192936338)) contra Cloud Run, MongoDB Atlas y Firebase Hosting.

### 2.1 Pruebas de API (colección Postman)

| ID | Método y ruta | Caso | Tipo | Resultado esperado | Local / CI | Producción |
|---|---|---|---|---|:---:|:---:|
| API-01 | GET `/health` | Salud de la API y la base de datos | Éxito | 200, `estado: ok`, `baseDeDatos: conectada` | ✅ | ✅ |
| API-02 | GET `/no-existe` | Ruta inexistente | Error | 404 `RUTA_NO_ENCONTRADA` en JSON | ✅ | ✅ |
| API-03 | POST `/auth/login` | Contraseña incorrecta | Error | 401 `CREDENCIALES_INVALIDAS`, sin token | ✅ | ✅ |
| API-04 | POST `/auth/login` | Correo mal formado e inyección NoSQL `{"$ne": null}` | Seguridad | 400 `DATOS_INVALIDOS` en `email` y `password` | ✅ | ✅ |
| API-05 | POST `/auth/login` | Login del administrador | Éxito | 200, JWT de 3 partes, sin contraseña en la respuesta | ✅ | ✅ |
| API-06 | GET `/auth/perfil` | Perfil con token | Éxito | 200, rol `admin` | ✅ | ✅ |
| API-07 | GET `/canchas` | Catálogo | Éxito | 200, lista con `_id`, `nombre`, `deporte`, `precioHora` | ✅ | ✅ |
| API-08 | POST `/canchas` | Crear sin token | Error | 401 `NO_AUTENTICADO` | ✅ | ✅ |
| API-09 | POST `/canchas` | Datos inválidos | Error | 400 con detalle en `nombre`, `deporte`, `ubicacion`, `precioHora` | ✅ | ✅ |
| API-10 | POST `/canchas` | Crear cancha de prueba | Éxito | 201, cabecera `Location`, `activa: true` | ✅ | ✅ |
| API-11 | POST `/canchas` | Nombre repetido | Error | 409 `DUPLICADO` | ✅ | ✅ |
| API-12 | GET `/canchas/:id` | Detalle | Éxito | 200, la cancha creada | ✅ | ✅ |
| API-13 | PUT `/canchas/:id` | Actualizar precio | Éxito | 200, `precioHora: 100000` | ✅ | ✅ |
| API-14 | GET `/canchas/:id` | Id que no existe | Error | 404 `NO_ENCONTRADO` | ✅ | ✅ |
| API-15 | GET `/canchas/123` | Id mal formado | Error | 400 | ✅ | ✅ |
| API-16 | POST `/auth/cliente/solicitar-codigo` | Celular inválido | Error | 400 `DATOS_INVALIDOS` | ✅ | ✅ |
| API-17 | POST `/auth/cliente/solicitar-codigo` | Pedir el código de verificación | Éxito | 200, `codigoDemo` de 6 dígitos | ✅ | ✅ |
| API-18 | POST `/auth/cliente/verificar-codigo` | Código incorrecto | Seguridad | 401 `NO_AUTENTICADO`, sin token | ✅ | ✅ |
| API-19 | POST `/auth/cliente/verificar-codigo` | Código correcto | Éxito | 200, JWT de cliente | ✅ | ✅ |
| API-20 | POST `/reservas` | Reservar sin verificar el celular | Seguridad | 401 `NO_AUTENTICADO` | ✅ | ✅ |
| API-21 | POST `/reservas` | Reservar 19:00 a 21:00 | Éxito | 201, `confirmada`, `valorTotal: 200000` | ✅ | ✅ |
| API-22 | POST `/reservas` | Horario que se cruza (20:00 a 22:00) | Regla de negocio | 409 `HORARIO_OCUPADO` con el horario que choca | ✅ | ✅ |
| API-23 | POST `/reservas` | Fecha pasada | Error | 400 `FECHA_PASADA` | ✅ | ✅ |
| API-24 | POST `/reservas` | Teléfono con letras | Error | 400 en `clienteTelefono` | ✅ | ✅ |
| API-25 | GET `/canchas/:id/disponibilidad` | Horarios ocupados | Éxito | 200, 19:00 a 21:00 ocupado | ✅ | ✅ |
| API-26 | GET `/reservas?cancha&fecha` | Filtro de reservas | Éxito | 200, exactamente la reserva creada | ✅ | ✅ |
| API-27 | PUT `/reservas/:id` | Cambiar a 08:00 a 09:30 | Éxito | 200, `valorTotal: 150000` recalculado | ✅ | ✅ |
| API-28 | PATCH `/reservas/:id/inasistencia` | Inasistencia de una reserva que no ha terminado | Regla de negocio | 409 `RESERVA_NO_FINALIZADA` | ✅ | ✅ |
| API-29 | PATCH `/reservas/:id/cancelar` | Cancelar | Éxito | 200, `estado: cancelada` | ✅ | ✅ |
| API-30 | DELETE `/reservas/:id` | Eliminar sin token | Error | 401 `NO_AUTENTICADO` | ✅ | ✅ |
| API-31 | DELETE `/reservas/:id` | Eliminar con token de cliente | Seguridad | 403 `PROHIBIDO` | ✅ | ✅ |
| API-32 | DELETE `/reservas/:id` | Eliminar como administrador | Éxito | 204 sin cuerpo | ✅ | ✅ |
| API-33 | GET `/reservas/:id` | La reserva eliminada queda en el historial | Éxito | 200, `estado: cancelada` | ✅ | ✅ |
| API-34 | DELETE `/canchas/:id` | Retirar la cancha de prueba | Éxito | 204 | ✅ | ✅ |

Además, todas las peticiones verifican que la respuesta llegue en menos de 10 s (aserción global de la colección).

### 2.2 Pruebas unitarias y de integración (backend, Jest)

| ID | Suite | Caso | Resultado esperado | Resultado |
|---|---|---|---|:---:|
| UB-01 | Unitaria · horas | Convierte HH:mm a minutos y calcula la duración | 19:30 = 1170 min; 08:00 a 09:30 = 1,5 h | ✅ |
| UB-02 | Unitaria · horas | Formato de hora de 24 h | `24:00` y `7:00` se rechazan | ✅ |
| UB-03 | Unitaria · horas | Fechas que no existen | `2027-02-29` y `2027-13-01` se rechazan | ✅ |
| UB-04 | Unitaria · horas | Hora de Colombia (UTC-5) | 03:00 UTC = 22:00 del día anterior | ✅ |
| UB-05 | Unitaria · middleware JWT | Sin cabecera Authorization | `next(ApiError 401)` | ✅ |
| UB-06 | Unitaria · middleware JWT | Token válido | Guarda `req.usuario` y continúa | ✅ |
| UB-07 | Unitaria · middleware JWT | Token vencido o firmado con otra clave | 401 con mensaje claro | ✅ |
| UB-20 | Unitaria · middleware de rol | Tokens de administrador y de cliente separados (6 pruebas) | Cada ruta acepta solo su tipo de token y un teléfono válido | ✅ |
| UB-21 | Unitaria · inasistencias | Bloqueo por inasistencias (5 pruebas) | 2 en 12 meses bloquean 7 días desde la última; 1 no bloquea | ✅ |
| UB-08 | Unitaria · middleware de rol | Usuario sin rol admin | 403 `PROHIBIDO` | ✅ |
| UB-09 | Unitaria · manejador de errores | ApiError de negocio | Código HTTP y formato uniforme | ✅ |
| UB-10 | Unitaria · manejador de errores | CastError de Mongoose | 400 `ID_INVALIDO` | ✅ |
| UB-11 | Unitaria · manejador de errores | Índice único duplicado (11000) | 409 `DUPLICADO` | ✅ |
| UB-12 | Unitaria · manejador de errores | Error inesperado | 500 `ERROR_INTERNO` sin exponer la traza | ✅ |
| UB-13 | Unitaria · manejador de errores | Ruta no encontrada | 404 con método y ruta | ✅ |
| UB-14 | Unitaria · servicio (mocks) | Horario libre | Devuelve la cancha | ✅ |
| UB-15 | Unitaria · servicio (mocks) | Consulta de cruces | Solo reservas confirmadas que se solapan, excluyendo la propia | ✅ |
| UB-16 | Unitaria · servicio (mocks) | Cruce de horario | 409 `HORARIO_OCUPADO` | ✅ |
| UB-17 | Unitaria · servicio (mocks) | Cancha inexistente o inactiva | 404 `CANCHA_NO_DISPONIBLE` | ✅ |
| UB-18 | Unitaria · servicio (mocks) | Fin antes de inicio, fecha pasada o inexistente | 400 sin consultar la base de datos | ✅ |
| UB-19 | Unitaria · servicio (mocks) | Fuera del horario de atención | 400 `FUERA_DE_HORARIO` | ✅ |
| IB-01 | Integración · sistema | GET `/api/health` | 200 con la BD conectada | ✅ |
| IB-02 | Integración · auth | Login válido | 200 con JWT, sin contraseña | ✅ |
| IB-03 | Integración · auth | Contraseña incorrecta | 401 `CREDENCIALES_INVALIDAS` | ✅ |
| IB-04 | Integración · auth | Crear cancha sin token | 401 | ✅ |
| IB-05 | Integración · canchas | Listar, obtener y actualizar | 200 en las tres operaciones | ✅ |
| IB-06 | Integración · canchas | Datos inválidos | 400 con detalle por campo | ✅ |
| IB-07 | Integración · canchas | Nombre repetido (sin distinguir mayúsculas) | 409 `DUPLICADO` | ✅ |
| IB-08 | Integración · canchas | Inexistente y id mal formado | 404 y 400 | ✅ |
| IB-09 | Integración · canchas | Eliminar con reservas pendientes | 409; sin reservas, 204 | ✅ |
| IB-10 | Integración · reservas | Crear reserva | 201, `Location` y valor total | ✅ |
| IB-11 | Integración · reservas | Cruce de horario y horario contiguo | 409; contiguo 201 | ✅ |
| IB-12 | Integración · reservas | Cancelar libera el horario | 200 y luego 201 | ✅ |
| IB-13 | Integración · reservas | Horario inválido, fuera de atención, fecha pasada, teléfono | 400 con el código de cada caso | ✅ |
| IB-14 | Integración · reservas | Modificar revalida y recalcula | 409 si choca; 200 con nuevo valor | ✅ |
| IB-15 | Integración · reservas | Eliminar exige admin y conserva el historial | 401, luego 204 y estado `cancelada` | ✅ |
| IB-16 | Integración · reservas | Filtros y disponibilidad | 200 con la reserva y el horario ocupado | ✅ |
| IB-17 | Integración · seguridad | Cabeceras de helmet | `nosniff`, CSP y sin `X-Powered-By` | ✅ |
| IB-18 | Integración · seguridad | Preflight CORS de origen permitido | 204 con `Access-Control-Allow-Origin` | ✅ |
| IB-19 | Integración · seguridad | Origen no permitido | 403 `CORS_NO_PERMITIDO` | ✅ |
| IB-20 | Integración · seguridad | Ruta inexistente | 404 JSON | ✅ |
| IB-21 | Integración · seguridad | JSON mal formado | 400 `JSON_INVALIDO` | ✅ |
| IB-22 | Integración · seguridad | Inyección NoSQL en login | 400, sin token | ✅ |
| IB-23 | Integración · seguridad | Token con firma alterada | 401 | ✅ |
| IB-24 | Integración · seguridad | Usuario sin rol admin | 403 `PROHIBIDO` | ✅ |
| IB-25 | Integración · seguridad | Perfil sin contraseña ni hash | 200 | ✅ |
| IB-26 | Integración · cliente | Código de verificación (11 pruebas) | No se reutiliza, máximo 5 intentos, espera de 60 s, solicitudes simultáneas controladas y no se expone con `OTP_MODO_DEMO=false` | ✅ |
| IB-27 | Integración · cliente | Reservas propias (4 pruebas) | Solo ve, modifica y cancela las de su celular; una cancelada no se modifica | ✅ |
| IB-28 | Integración · reservas | Límite de reservas (3 pruebas) | 409 `LIMITE_RESERVAS_FUTURAS` con la tercera; canceladas y la propia no cuentan | ✅ |
| IB-29 | Integración · inasistencias | Registro y bloqueo (3 pruebas) | Solo admin, sin duplicados, después de terminar; un celular bloqueado no reserva (403) | ✅ |

### 2.3 Pruebas unitarias del frontend (Vitest)

| ID | Caso | Resultado esperado | Resultado |
|---|---|---|:---:|
| UF-01 | Reserva completa y correcta | Sin errores | ✅ |
| UF-02 | Reserva vacía | Error en cancha, nombre, celular, fecha, inicio y fin | ✅ |
| UF-03 | Celular inválido (corto, no empieza por 3, 11 dígitos, letras) | Error en `clienteTelefono` | ✅ |
| UF-04 | Fecha pasada y fin antes de inicio | Mensajes "pasado" y "posterior" | ✅ |
| UF-05 | Horario fuera de atención | "La cancha atiende de 06:00 a 22:00" | ✅ |
| UF-06 | Cancha válida | Sin errores | ✅ |
| UF-07 | Precio negativo o con decimales, menos de 1 h de atención | Error por campo | ✅ |
| UF-08 | Login con correo inválido y contraseña corta | Error en ambos campos | ✅ |
| UF-09 | Conversión HH:mm y minutos | Ida y vuelta exactas | ✅ |
| UF-10 | Formato de pesos colombianos | `$ 80.000` | ✅ |
| UF-11 | Fechas ISO y deportes desconocidos | Se normalizan sin fallar | ✅ |
| UF-12 | Bloques horarios ocupados | Marca 19:00 y 20:00 si hay reserva 19:00 a 20:30 | ✅ |

### 2.4 Pruebas funcionales de interfaz y conectividad con la nube (Playwright)

Cada caso corre en **móvil** (Pixel 7, 412 px), **tableta** (820 px) y **escritorio** (1440 px).

| ID | Caso | Resultado esperado | Local / CI | Producción |
|---|---|---|:---:|:---:|
| E2E-01 | El catálogo consume la API en la nube | GET `/api/canchas` 200 y `Access-Control-Allow-Origin` igual al dominio del sitio; se ven tarjetas | ✅ | ✅ |
| E2E-02 | Detalle de cancha | Navega a `/canchas/:id` y carga la disponibilidad (200) | ✅ | ✅ |
| E2E-03 | Reservar sin datos con el celular verificado | Mensajes por campo, `aria-invalid` y ninguna reserva enviada | ✅ | ✅ |
| E2E-04 | Celular con letras o que no empieza por 3 | Las letras se borran, aparece el error, no se pide código y el botón de confirmar sigue deshabilitado | ✅ | ✅ |
| E2E-05 | Login con datos inválidos | Errores de cliente sin llamar a la API | ✅ | ✅ |
| E2E-06 | Ruta inexistente | Página 404 del sitio | ✅ | ✅ |
| E2E-07 | Inicio, catálogo y reserva en 3 tamaños | Sin desplazamiento horizontal; menú hamburguesa en móvil y enlaces visibles en tableta y escritorio | ✅ | ✅ |
| E2E-08 | Verificar el celular y abrir Mis reservas | Sesión de cliente activa, GET `/api/reservas` 200 y sin reservas ajenas | ✅ | ✅ |

## 3. Resultados de la ejecución (27/12/2026)

| Suite | Comando | Resultado |
|---|---|---|
| Backend (Jest) | `cd backend && npm test` | 75 de 75 pruebas pasan (7 suites) |
| Frontend (Vitest) | `cd frontend && npm test` | 12 de 12 pruebas pasan |
| API (Newman) | `cd tests && npm run api:local` | 34 peticiones, 113 de 113 aserciones pasan |
| Interfaz (Playwright) | `cd tests && npm run e2e` con `BASE_URL=http://localhost:5173` | 30 de 30 pasan |
| API en producción (Newman) | Flujo `qa-produccion.yml` contra Cloud Run | 34 peticiones, 113 de 113 aserciones; respuesta promedio de 102 ms |
| Interfaz en producción (Playwright) | Flujo `qa-produccion.yml` contra Firebase Hosting | 30 de 30 pasan |

Evidencias: [`docs/evidencias/actividad-5-pruebas/`](evidencias/actividad-5-pruebas/).

## 4. Cómo ejecutar las pruebas

### 4.1 Contra producción desde GitHub Actions

El flujo [`qa-produccion.yml`](https://github.com/VIPER1890/reservas-canchas-cun/blob/develop/.github/workflows/qa-produccion.yml) corre en el repositorio de desarrollo y prueba la instancia principal. La colección crea una cancha y una reserva de prueba y las retira al final: la cancha queda inactiva y la reserva, cancelada. La API debe tener `OTP_MODO_DEMO=true`. La primera petición espera a que la API esté lista, porque Cloud Run arranca en frío.

### 4.2 Postman con interfaz gráfica

1. Abre Postman y usa **Import** para cargar estos tres archivos de `tests/postman/`:
   `CanchaYa.postman_collection.json`, `CanchaYa-produccion.postman_environment.json` y `CanchaYa-local.postman_environment.json`.
2. Arriba a la derecha elige el entorno **CanchaYa · produccion**.
3. Abre ese entorno y escribe la contraseña del administrador en `adminPassword`, en la columna **Current value** (así queda solo en tu equipo y no se sincroniza ni se sube a Git).
4. Clic derecho en la colección > **Run collection** > **Run CanchaYa API…**. Deja el orden como está: las peticiones comparten el token y los ids.
5. Al terminar deben aparecer 34 peticiones y todas las pruebas en verde.

### 4.3 Newman (línea de comandos, genera reporte HTML)

```bash
cd tests
npm install
# Linux / macOS / Git Bash
ADMIN_PASSWORD='la-contraseña' npm run api:produccion
# Windows PowerShell
$env:ADMIN_PASSWORD='la-contraseña'; npm run api:produccion
```

El reporte queda en `tests/reportes/newman-produccion-<fecha>.html` (no incluye la contraseña ni el token). Para la API local usa `npm run api:local` con el backend corriendo en el puerto 8080.

### 4.4 Playwright (interfaz)

```bash
cd tests
npm install
npx playwright install chromium
npm run e2e            # contra https://canchaya-2026.web.app
npm run e2e:reporte    # abre el reporte HTML
```

Las capturas de cada pantalla quedan en `tests/reportes/capturas/`. Para probar en local: `BASE_URL=http://localhost:5173 npm run e2e` (PowerShell: `$env:BASE_URL='http://localhost:5173'; npm run e2e`).

### 4.5 Unitarias e integración

```bash
cd backend && npm test     # necesita Docker o internet para MongoDB en memoria, o MONGODB_URI_TEST
cd frontend && npm test
```

## 5. Evidencias

- Diseño responsivo y validaciones de los formularios: [actividad 2](evidencias/actividad-2-frontend/).
- Documentación de la API en Swagger: [actividad 3](evidencias/actividad-3-backend/).
- Resultados de Jest, Vitest, Postman/Newman y Playwright: [actividad 5](evidencias/actividad-5-pruebas/).
- Consola de Google Cloud y MongoDB Atlas: [actividad 4](evidencias/actividad-4-nube/).
