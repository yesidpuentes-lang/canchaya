# Backend  CanchaYa

API RESTful para reservar canchas deportivas. Responsable (A): Camilo. Apoyo: Yesid

| | |
|---|---|
| **Framework** | Node.js 22 + Express 5 |
| **Base de datos** | MongoDB 7 (Atlas M0 en GCP us-central1) con Mongoose |
| **Validación** | express-validator (petición) + esquemas Mongoose + `$jsonSchema` en MongoDB |
| **Seguridad** | JWT + bcrypt, `helmet`, CORS con lista blanca, variables de entorno |
| **Documentación** | Swagger UI en `/api/docs` (OpenAPI 3 en [`src/docs/openapi.yaml`](src/docs/openapi.yaml)) |
| **Pruebas** | Jest + Supertest (75 pruebas) |
| **Despliegue** | Docker → Google Cloud Run |

## Arquitectura y Caracteristicas técnicas

| Caracteristica | Implementación |
|---|---|
| API RESTful con **CRUD completo** sobre **2 entidades relacionadas** | `Cancha` y `Reserva` (Cancha 1:N Reserva): [`src/routes/`](src/routes/), [`src/services/`](src/services/) |
| Lógica de negocio | Cruce de horarios (`409`), horario de atención, fechas pasadas, cálculo de `valorTotal`, no borrar canchas con reservas pendientes: [`src/services/reservas.service.js`](src/services/reservas.service.js) |
| Conexión a motor de BD | MongoDB con Mongoose: [`src/config/db.js`](src/config/db.js), [`src/models/`](src/models/) |
| Validación de esquemas | [`src/validators/`](src/validators/) + esquemas Mongoose + [`database/esquema.mongodb.js`](database/esquema.mongodb.js) |
| Manejo estructurado de errores | [`src/middlewares/errores.js`](src/middlewares/errores.js): formato único `{ error: { codigo, mensaje, detalles } }` |
| Códigos HTTP 200, 201, 204, 400, 401, 403, 404, 409, 500 | Ver tabla de endpoints y pruebas en [`tests/integracion/`](tests/integracion/) |
| Framework robusto | Express con capas rutas → validadores → controladores → servicios → modelos |
| **Entregable:** script/esquema de BD | [`database/esquema.mongodb.js`](database/esquema.mongodb.js) (colecciones, validadores e índices) y [`database/seed.js`](database/seed.js) (datos de ejemplo) |
| **Entregable:** documentación de endpoints | Swagger en `/api/docs` y tabla de abajo |

## Estructura

```
backend/
├── src/
│   ├── app.js                 # Express: helmet, CORS, JSON, Swagger, rutas y errores
│   ├── server.js              # Arranque, conexión a MongoDB y apagado limpio (SIGTERM de Cloud Run)
│   ├── config/                # Variables de entorno y conexión a la BD
│   ├── routes/                # auth, canchas, reservas, health
│   ├── validators/            # Reglas de express-validator por endpoint
│   ├── controllers/           # Traducen HTTP ↔ servicios y fijan el código de estado
│   ├── services/              # Reglas de negocio
│   ├── models/                # Esquemas Mongoose: Cancha, Reserva, Usuario
│   ├── middlewares/           # auth (JWT/rol), validar, errores
│   ├── utils/                 # ApiError, utilidades de fechas y horas (hora de Colombia)
│   └── docs/openapi.yaml      # Especificación OpenAPI 3
├── database/
│   ├── esquema.mongodb.js     # Script mongosh: colecciones con $jsonSchema e índices
│   └── seed.js                # Administrador, 5 canchas y reservas de ejemplo
├── tests/                     # Jest + Supertest
├── Dockerfile                 # Imagen para Cloud Run (node:22-alpine, usuario sin privilegios)
└── .env.example
```

## Ejecutar en local

Requisitos: Node.js 22 y un MongoDB (local, Docker o un clúster gratuito de Atlas).

```bash
cd backend
npm install
cp .env.example .env          # y ajuste MONGODB_URI y JWT_SECRET
# MongoDB local con Docker (opcional):
docker run -d --name mongo -p 27017:27017 mongo:7
npm run seed                  # crea admin@canchaya.co / CambiarEsta123, canchas y reservas
npm run dev                   # http://localhost:8080/api/docs
```

Para aplicar el esquema formal con validadores en la base de datos (opcional, por ejemplo en Atlas):

```bash
mongosh "mongodb+srv://<usuario>@<cluster>.mongodb.net/canchaya" --file database/esquema.mongodb.js
```

### Variables de entorno

| Variable | Descripción | Ejemplo |
|---|---|---|
| `PORT` | Puerto HTTP (Cloud Run lo inyecta) | `8080` |
| `MONGODB_URI` | Cadena de conexión | `mongodb+srv://…/canchaya` |
| `JWT_SECRET` | Secreto para firmar los tokens (obligatorio en producción) | cadena aleatoria de 48+ bytes |
| `JWT_EXPIRES_IN` | Vigencia del token | `8h` |
| `CORS_ORIGIN` | Orígenes del frontend permitidos, separados por coma | `https://canchaya.web.app,http://localhost:5173` |
| `OTP_MODO_DEMO` | `true`: la API devuelve el código de verificación en la respuesta porque no hay SMS real. En producción está apagado si no se define | `true` |
| `OTP_EXPIRA_MINUTOS`, `OTP_MAX_INTENTOS`, `OTP_ESPERA_SEGUNDOS`, `OTP_MAX_SOLICITUDES_HORA` | Límites del código de verificación | `5`, `5`, `60`, `5` |
| `JWT_CLIENTE_EXPIRA_EN` | Vigencia del token de cliente | `30m` |
| `ADMIN_EMAIL` / `ADMIN_PASSWORD` | Administrador que crea `npm run seed` | |

## Endpoints

URL base: `/api`. 🔒 = requiere `Authorization: Bearer <token>` de un administrador. 👤 = requiere token de administrador o de cliente verificado.

| Método | Ruta | Descripción | Respuestas |
|---|---|---|---|
| `GET` | `/health` | Estado de la API y de la conexión a MongoDB | `200`, `503` |
| `POST` | `/auth/login` | Inicia sesión y devuelve `{ token, usuario }` | `200`, `400`, `401` |
| `POST` | `/auth/cliente/solicitar-codigo` | Genera el código de verificación del celular | `200`, `400`, `403`, `429` |
| `POST` | `/auth/cliente/verificar-codigo` | Verifica el código y devuelve el token de cliente | `200`, `400`, `401`, `403`, `429` |
| `GET` | `/auth/perfil` 🔒 | Datos del administrador autenticado | `200`, `401` |
| `GET` | `/canchas?deporte=&activa=&q=` | Lista canchas (filtros por deporte, estado y nombre) | `200`, `400` |
| `GET` | `/canchas/:id` | Detalle de una cancha | `200`, `400`, `404` |
| `GET` | `/canchas/:id/disponibilidad?fecha=AAAA-MM-DD` | Horario de atención y franjas ocupadas | `200`, `400`, `404` |
| `POST` | `/canchas` 🔒 | Crea una cancha | `201`, `400`, `401`, `403`, `409` |
| `PUT` | `/canchas/:id` 🔒 | Actualiza una cancha (parcial) | `200`, `400`, `401`, `403`, `404`, `409` |
| `DELETE` | `/canchas/:id` 🔒 | Desactiva una cancha sin reservas confirmadas pendientes | `204`, `401`, `403`, `404`, `409` |
| `GET` | `/reservas?cancha=&fecha=&desde=&hasta=&estado=` 👤 | Lista reservas con la cancha incluida (el cliente, solo las suyas) | `200`, `400`, `401` |
| `GET` | `/reservas/:id` 👤 | Detalle de una reserva | `200`, `400`, `401`, `404` |
| `POST` | `/reservas` 👤 | Crea una reserva validando disponibilidad | `201`, `400`, `401`, `403`, `404`, `409` |
| `PUT` | `/reservas/:id` 👤 | Modifica una reserva y revalida disponibilidad | `200`, `400`, `401`, `403`, `404`, `409` |
| `PATCH` | `/reservas/:id/cancelar` 👤 | Cancela la reserva y libera el horario | `200`, `400`, `401`, `403`, `404` |
| `PATCH` | `/reservas/:id/inasistencia` 🔒 | Registra que el cliente no asistió | `201`, `401`, `403`, `404`, `409` |
| `DELETE` | `/reservas/:id` 🔒 | Retira la reserva y la conserva como cancelada | `204`, `401`, `403`, `404` |

Cualquier error no controlado responde `500` con un mensaje genérico, sin exponer la traza.

### Ejemplo: reserva que se cruza (409)

```http
POST /api/reservas
Content-Type: application/json
Authorization: Bearer <token>

{ "cancha": "66a1f0c2e4b0a1b2c3d4e5f6", "clienteNombre": "Juan Pérez", "clienteTelefono": "3001112233",
  "fecha": "2027-02-20", "horaInicio": "20:00", "horaFin": "22:00" }
```

```json
{
  "error": {
    "codigo": "HORARIO_OCUPADO",
    "mensaje": "La cancha ya tiene una reserva entre 19:00 y 21:00 el 2027-02-20.",
    "detalles": [{ "reservaId": "66a1f3d8e4b0a1b2c3d4e600", "horaInicio": "19:00", "horaFin": "21:00" }]
  }
}
```

### Códigos de error de negocio

| `codigo` | HTTP | Cuándo |
|---|---|---|
| `DATOS_INVALIDOS` | 400 | Falta un campo o su formato no es válido (`detalles` indica cada campo) |
| `ID_INVALIDO` / `JSON_INVALIDO` | 400 | Id mal formado o cuerpo que no es JSON |
| `FECHA_INVALIDA`, `FECHA_PASADA` | 400 | Fecha inexistente (ej. 30 de febrero) o ya pasada |
| `HORARIO_INVALIDO`, `FUERA_DE_HORARIO` | 400 | `horaFin ≤ horaInicio` o fuera de la apertura y cierre de la cancha |
| `NO_AUTENTICADO`, `CREDENCIALES_INVALIDAS` | 401 | Sin token, token inválido o vencido, o login fallido |
| `PROHIBIDO`, `CORS_NO_PERMITIDO` | 403 | Rol sin permisos, celular bloqueado por inasistencias u origen no permitido |
| `NO_ENCONTRADO`, `CANCHA_NO_DISPONIBLE`, `RUTA_NO_ENCONTRADA` | 404 | El recurso no existe o la cancha está inactiva |
| `HORARIO_OCUPADO`, `DUPLICADO`, `CANCHA_CON_RESERVAS` | 409 | Cruce de horario, nombre de cancha repetido o cancha con reservas pendientes |
| `LIMITE_RESERVAS_FUTURAS` | 409 | El celular ya tiene 2 reservas futuras confirmadas |
| `RESERVA_NO_FINALIZADA`, `RESERVA_NO_CONFIRMADA`, `INASISTENCIA_YA_REGISTRADA` | 409 | La inasistencia no se puede registrar |
| `LIMITE_SOLICITUDES` | 429 | Demasiados códigos pedidos o intentos fallidos |
| `ERROR_INTERNO` | 500 | Error inesperado |

## Pruebas

```bash
npm test
```

Usa `MONGODB_URI_TEST` si está definida (por ejemplo `mongodb://127.0.0.1:27017/canchaya-test`); si no, levanta un MongoDB en memoria con `mongodb-memory-server` (la primera vez descarga el binario). El script usa `--experimental-vm-modules` porque el driver de MongoDB 7 carga un módulo con `import()` dinámico, que Jest necesita para conectarse.

Resultado actual: **75 pruebas** en verde:

- `tests/unit/` (29): utilidades de horas, middlewares de JWT y errores, y reglas de los servicios de reservas e inasistencias con los modelos simulados (`jest.mock`).
- `tests/integracion/` (46): endpoints completos con Supertest y MongoDB, incluida la verificación del cliente, más seguridad de entradas (CORS, cabeceras, JSON mal formado, inyección NoSQL, tokens alterados).

La matriz completa de casos de prueba está en [`docs/pruebas.md`](../docs/pruebas.md).

## Imagen Docker / Cloud Run

```bash
docker build -t canchaya-api ./backend
docker run -p 8080:8080 --env-file backend/.env canchaya-api
```

El despliegue en Cloud Run (región us-central1, `min-instances=0`, `max-instances=2`, secretos en variables de entorno) se documenta en la guia de despliegue ([`docs/nube.md`](../docs/nube.md)).
