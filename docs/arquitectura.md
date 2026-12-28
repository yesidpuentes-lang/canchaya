# Documento de arquitectura · CanchaYa (Actividad 1)

**Actividad 1 — Arquitectura del sitio web y propuesta de solución en la nube**
Responsable (A): Camilo ([@VIPER1890](https://github.com/VIPER1890)) · Consultado: Yesid Puentes ([@yesidpuentes-lang](https://github.com/yesidpuentes-lang))
Asignatura: Ingeniería Web · CUN

> **Objetivo de la actividad:** planificar la arquitectura técnica y de despliegue antes de iniciar la fase de codificación.
> **Entregable:** documento de arquitectura con diagramas (C4/Componentes y MER), justificación del stack y matriz de roles.

## Contenido

1. [Caso de negocio](#1-caso-de-negocio)
2. [Alcance](#2-alcance)
3. [Requerimientos funcionales](#3-requerimientos-funcionales)
4. [Requerimientos no funcionales](#4-requerimientos-no-funcionales)
5. [Arquitectura de software (modelo C4)](#5-arquitectura-de-software-modelo-c4)
6. [Arquitectura de despliegue en Google Cloud](#6-arquitectura-de-despliegue-en-google-cloud)
7. [Modelo entidad-relación (MER) y esquema de datos](#7-modelo-entidad-relación-mer-y-esquema-de-datos)
8. [Diseño preliminar de la API REST](#8-diseño-preliminar-de-la-api-rest)
9. [Stack tecnológico y justificación](#9-stack-tecnológico-y-justificación)
10. [Organización del equipo](#10-organización-del-equipo)
11. [Decisiones de arquitectura y riesgos](#11-decisiones-de-arquitectura-y-riesgos)

---

## 1. Caso de negocio

### Problema

Las canchas sintéticas de barrio, los polideportivos pequeños y las canchas de conjuntos residenciales gestionan sus reservas por WhatsApp, llamadas o en un cuaderno. Esto produce tres problemas concretos:

- **Cruces de horario:** dos grupos reservan la misma cancha a la misma hora porque nadie ve la agenda completa.
- **Poca visibilidad:** el cliente no sabe qué horarios están libres sin preguntar y esperar respuesta.
- **Carga operativa:** el administrador responde mensajes uno a uno y lleva las cuentas a mano.

### Solución propuesta

**CanchaYa** es un sitio web donde el cliente consulta las canchas disponibles, revisa los horarios ocupados y crea, modifica o cancela su reserva en línea. El administrador gestiona las canchas (alta, edición, precio, activación) y ve las reservas del día en un tablero. El sistema **impide los cruces de horario en el servidor**: si el horario solicitado ya está ocupado, la API responde `409 Conflict`.

### Actores

| Actor | Descripción | Necesidades principales |
|---|---|---|
| Cliente | Persona o equipo que quiere alquilar una cancha por horas. | Ver disponibilidad, reservar rápido desde el celular, cancelar si no puede asistir. |
| Administrador | Dueño o encargado del escenario deportivo. | Registrar y editar canchas, ver la agenda del día, cancelar reservas, evitar cruces. |

### Justificación del tema

Es un dominio pequeño, fácil de explicar en un video de 5 minutos, que cubre todo lo que pide la rúbrica: dos entidades relacionadas con CRUD completo (`Cancha 1:N Reserva`), reglas de negocio con validaciones y errores HTTP reales (`400`, `401/403`, `404`, `409`, `500`), cuatro vistas naturales para el frontend y un despliegue sencillo en la capa gratuita de Google Cloud.

## 2. Alcance

**Dentro del alcance (MVP):**

- CRUD completo de **Canchas** y de **Reservas**.
- Validación de disponibilidad: no se permiten dos reservas confirmadas que se crucen en la misma cancha y fecha.
- Autenticación del administrador con JWT para las operaciones de gestión de canchas.
- Verificación del celular del cliente con un código de un solo uso (OTP) antes de reservar.
- Vistas en el frontend: Inicio/Dashboard, Catálogo de canchas, Formulario de reserva/cancha, Detalle de cancha, Mis reservas (cliente), Historial de reservas (administrador) e inicio de sesión del administrador.
- Despliegue en Google Cloud Free Tier: frontend en Firebase Hosting, API en Cloud Run y base de datos en MongoDB Atlas M0 sobre infraestructura de GCP.
- Suite de pruebas: colección Postman y pruebas Jest + Supertest.

**Fuera del alcance:**

- Pagos en línea, facturación electrónica y notificaciones por WhatsApp o correo.
- Registro de clientes con cuenta y contraseña. El cliente se identifica verificando su celular con un código de 6 dígitos.
- Envío real del código por SMS: se simula mostrándolo en pantalla (`OTP_MODO_DEMO`).
- Múltiples sedes con varios administradores y reservas recurrentes.

## 3. Requerimientos funcionales

| ID | Requerimiento | Actor | Prioridad |
|---|---|---|---|
| RF-01 | Listar las canchas activas con filtro por deporte. | Cliente | Alta |
| RF-02 | Consultar el detalle de una cancha con sus horarios ocupados en una fecha. | Cliente | Alta |
| RF-03 | Crear una reserva indicando cancha, fecha, hora de inicio, hora de fin, nombre y teléfono. | Cliente | Alta |
| RF-04 | Rechazar una reserva si el horario se cruza con otra reserva confirmada de la misma cancha (`409`). | Sistema | Alta |
| RF-05 | Validar que la reserva esté dentro del horario de la cancha, no esté en el pasado y que `horaFin > horaInicio`. | Sistema | Alta |
| RF-06 | Calcular automáticamente el valor de la reserva (`precioHora × horas`). | Sistema | Media |
| RF-07 | Modificar la fecha u horario de una reserva, volviendo a validar la disponibilidad. | Cliente / Administrador | Alta |
| RF-08 | Cancelar una reserva. La reserva se conserva en el historial como `cancelada`. | Cliente / Administrador | Alta |
| RF-09 | Iniciar sesión como administrador y obtener un token JWT. | Administrador | Alta |
| RF-10 | Crear, editar, activar/desactivar y eliminar canchas (solo administrador). | Administrador | Alta |
| RF-11 | Impedir eliminar una cancha que tenga reservas futuras confirmadas (`409`). | Sistema | Media |
| RF-12 | Ver un tablero con las reservas del día y el número de canchas disponibles. | Administrador | Media |
| RF-13 | Listar reservas con filtros por cancha, fecha y estado. | Administrador | Media |
| RF-14 | Verificar el celular del cliente con un código de 6 dígitos antes de crear, consultar o cambiar reservas. | Cliente | Alta |
| RF-15 | Consultar, modificar y cancelar solo las reservas del celular verificado. | Cliente | Alta |
| RF-16 | Limitar a 2 las reservas futuras confirmadas por celular (`409`). | Sistema | Media |
| RF-17 | Registrar inasistencias y bloquear 7 días el celular con 2 inasistencias en 12 meses (`403`). | Administrador / Sistema | Media |

## 4. Requerimientos no funcionales

| ID | Categoría | Requerimiento | Cómo se cumple |
|---|---|---|---|
| RNF-01 | Usabilidad / responsividad | La interfaz se adapta a móvil (≥ 360 px), tableta y escritorio. | Tailwind CSS con diseño *mobile-first* y *breakpoints* `sm`, `md`, `lg`. |
| RNF-02 | Seguridad | Todo el tráfico viaja cifrado. | HTTPS automático en Firebase Hosting y Cloud Run; TLS hacia MongoDB Atlas. |
| RNF-03 | Seguridad | Las operaciones de administración exigen autenticación. | JWT firmado con `JWT_SECRET`, contraseñas con `bcrypt`; `401` sin token y `403` sin rol `admin`. |
| RNF-04 | Seguridad | La API solo acepta peticiones del dominio del frontend. | CORS con lista blanca (`CORS_ORIGIN`) y cabeceras seguras con `helmet`. |
| RNF-05 | Seguridad | Ninguna credencial se guarda en el repositorio. | Variables de entorno (`.env` local ignorado por Git, variables/secretos en Cloud Run). |
| RNF-06 | Integridad de datos | Los datos se validan en cliente y en servidor. | Validación en formularios React y validación de esquema en Express + Mongoose (`400`). |
| RNF-07 | Mantenibilidad | Código separado en capas y con convenciones comunes. | Frontend y backend desacoplados; backend en rutas → controladores → servicios → modelos; ESLint y commits convencionales. |
| RNF-08 | Interoperabilidad | API REST con JSON y códigos HTTP estándar. | Formato de error uniforme `{ "error": { "codigo", "mensaje", "detalles" } }`. |
| RNF-09 | Rendimiento | Las consultas de disponibilidad responden en menos de 500 ms en condiciones normales. | Índice compuesto `{ cancha, fecha }` en la colección de reservas. |
| RNF-10 | Costo | La operación cuesta **$0** al mes. | Solo servicios de capa gratuita; Cloud Run con `min-instances=0` y alerta de presupuesto en $1. |
| RNF-11 | Disponibilidad | El sitio está accesible desde una URL pública durante la evaluación. | Firebase Hosting (CDN) y Cloud Run administrados por Google. |
| RNF-12 | Calidad | La API tiene pruebas automatizadas y una colección de endpoints. | ≥ 4 pruebas Jest + Supertest y ≥ 8 peticiones Postman con aserciones (Actividad 5). |
| RNF-13 | Trazabilidad | Cada integrante deja evidencia de su trabajo. | Ramas por tarea, *pull requests* y commits individuales en GitHub. |

## 5. Arquitectura de software (modelo C4)

El sistema sigue una **arquitectura cliente-servidor en tres capas desacopladas**: una SPA que se ejecuta en el navegador, una API REST sin estado y una base de datos administrada (DBaaS). Las capas solo se comunican por HTTPS/JSON (frontend ↔ API) y por el driver de MongoDB sobre TLS (API ↔ BD), de modo que cada una se puede desarrollar, probar y desplegar por separado.

Los diagramas se escriben como código en [Mermaid](https://mermaid.js.org/) (archivos `.mmd` en [`docs/diagramas/`](diagramas/)) y se exportan a PNG para el informe.

### 5.1 Nivel 1 · Diagrama de contexto

Muestra el sistema como una caja negra y las personas que lo usan.

![Diagrama de contexto C4](diagramas/c4-contexto.png)

### 5.2 Nivel 2 · Diagrama de contenedores

Muestra las piezas desplegables del sistema y cómo se comunican.

![Diagrama de contenedores C4](diagramas/c4-contenedores.png)

| Contenedor | Tecnología | Responsabilidad |
|---|---|---|
| Aplicación web (SPA) | React 18 + Vite + Tailwind CSS + React Router | Presentación, navegación, validación en cliente, estado de la vista y llamadas `fetch` a la API. |
| API REST | Node.js 20 + Express 4 | Enrutamiento, autenticación, validación, reglas de negocio, manejo de errores y códigos HTTP. |
| Base de datos | MongoDB 7 (Atlas M0) + Mongoose | Persistencia de canchas, reservas y usuarios administradores. |

### 5.3 Nivel 3 · Diagrama de componentes de la API

Muestra la organización interna del backend. Cada petición recorre la misma cadena: middlewares → router → autenticación/validación → controlador → servicio → modelo.

![Diagrama de componentes de la API](diagramas/c4-componentes-backend.png)

Estructura de carpetas prevista para el backend (Actividad 3):

```
backend/
├── src/
│   ├── app.js              # Express, middlewares y routers
│   ├── server.js           # Arranque y conexión a MongoDB
│   ├── config/             # Lectura de variables de entorno
│   ├── routes/             # canchas.routes.js, reservas.routes.js, auth.routes.js
│   ├── controllers/        # Traducen HTTP ↔ servicios
│   ├── services/           # Reglas de negocio (disponibilidad, valor)
│   ├── models/             # Esquemas Mongoose
│   ├── middlewares/        # auth, validar, manejadorErrores
│   └── utils/              # ApiError, helpers de horas
├── tests/                  # Jest + Supertest
├── Dockerfile
└── .env.example
```

Estructura prevista para el frontend (Actividad 2):

```
frontend/
├── src/
│   ├── pages/              # Inicio, Catalogo, DetalleCancha, FormularioReserva, FormularioCancha, Login
│   ├── components/         # TarjetaCancha, SelectorHorario, Navbar, Alerta...
│   ├── services/api.js     # Cliente HTTP (fetch) con VITE_API_URL
│   ├── context/            # Sesión del administrador (token JWT)
│   └── main.jsx
└── .env.example            # VITE_API_URL
```

### 5.4 Flujo principal: crear una reserva

1. El cliente verifica su celular con un código de 6 dígitos y recibe un token de 30 minutos. Luego elige cancha, fecha y horario en el formulario. React valida campos obligatorios, formato de teléfono y que `horaFin > horaInicio`.
2. La SPA envía `POST /api/reservas` con el cuerpo JSON y el token por HTTPS.
3. Express aplica `helmet`, `cors` y `express.json`; el validador revisa el esquema y responde `400` si hay errores.
4. El servicio de reservas busca la cancha (`404` si no existe o está inactiva), comprueba que el horario esté dentro de `horaApertura`–`horaCierre` y busca reservas confirmadas que se crucen:
   `cancha = X AND fecha = F AND estado = 'confirmada' AND horaInicio < nuevaFin AND horaFin > nuevaInicio`.
5. Si hay cruce, responde `409 Conflict`. Si no, calcula `valorTotal`, guarda la reserva y responde `201 Created` con el documento.
6. La SPA muestra la confirmación o el mensaje de error devuelto por la API.

## 6. Arquitectura de despliegue en Google Cloud

![Arquitectura de despliegue en GCP](diagramas/despliegue-gcp.png)

| Componente | Servicio GCP / gratuito | Modelo de servicio | Límite gratuito relevante |
|---|---|---|---|
| Frontend (SPA) | **Firebase Hosting** (cuota sin costo) | PaaS / hosting estático con CDN | 10 GB de almacenamiento y 10 GB/mes de transferencia; SSL incluido. |
| API REST | **Cloud Run** (us-central1), facturación por solicitud | PaaS serverless de contenedores | 2 millones de solicitudes, 180 000 vCPU-s y 360 000 GiB-s al mes. |
| Imagen de la API | **Artifact Registry** | Registro de contenedores | 0,5 GB de almacenamiento gratuito. |
| Base de datos | **MongoDB Atlas M0** en región GCP Iowa (us-central1) | DBaaS | 512 MB de datos, 500 conexiones, 100 operaciones/s. |

Decisiones de red y seguridad:

- **Misma región** (us-central1) para Cloud Run y el clúster Atlas: menor latencia y es una región incluida en la capa gratuita de Cloud Run.
- **HTTPS en todo el recorrido:** dominio `*.web.app` de Firebase y `*.run.app` de Cloud Run con certificados administrados por Google; conexión `mongodb+srv` con TLS.
- **CORS:** la API solo acepta el origen del frontend (`CORS_ORIGIN=https://<proyecto>.web.app`, más `http://localhost:5173` en desarrollo).
- **Variables de entorno:** `CORS_ORIGIN` se configura en el servicio de Cloud Run; `MONGODB_URI` y `JWT_SECRET` se guardan en Secret Manager y Cloud Run los inyecta. Nunca están en el repositorio.
- **Acceso a Atlas:** usuario de base de datos con permisos solo sobre la base `canchaya` y lista de IP permitidas. Como Cloud Run no tiene IP de salida fija en la capa gratuita, se usa `0.0.0.0/0` protegido por usuario, contraseña fuerte y TLS (se documenta como riesgo aceptado, ver sección 11).
- **Control de costos:** `min-instances=0` (escala a cero), `max-instances=2` y alerta de presupuesto de facturación en USD 1.

El detalle de aprovisionamiento, comandos y evidencias de consola se documenta en la Actividad 4 ([`docs/nube.md`](nube.md)).

## 7. Modelo entidad-relación (MER) y esquema de datos

![Modelo entidad-relación](diagramas/mer.png)

### 7.1 Relaciones

| Relación | Cardinalidad | Implementación en MongoDB |
|---|---|---|
| Cancha **tiene** Reservas | 1 : N (una cancha tiene cero o muchas reservas; cada reserva pertenece a una sola cancha) | Referencia `reserva.cancha` (`ObjectId`, `ref: 'Cancha'`), consultada con `populate`. |
| Usuario **administra** Canchas | 1 : N | Referencia `cancha.creadaPor` (`ObjectId`, `ref: 'Usuario'`). |
| Reserva **registra** Inasistencia | 1 : 0..1 | Referencia `inasistencia.reserva` con índice único. |
| Usuario **registra** Inasistencias | 1 : N | Referencia `inasistencia.registradaPor` (`ObjectId`, `ref: 'Usuario'`). |
| CodigoOTP y Reservas | Lógica, por celular | `codigosotp.telefono` coincide con `reserva.clienteTelefono`; no hay referencia porque el código se borra solo (índice TTL). |

Se eligió **referenciar** en lugar de embeber las reservas dentro de la cancha porque las reservas crecen sin límite, se consultan y modifican por separado, y el CRUD de reservas es independiente.

### 7.2 Reglas de integridad

| Regla | Dónde se aplica | Respuesta |
|---|---|---|
| Campos obligatorios, tipos, longitudes y enumeraciones | Validador de Express y esquema Mongoose | `400 Bad Request` |
| `nombre` de cancha único, `email` de usuario único | Índice único en MongoDB | `409 Conflict` |
| `horaFin > horaInicio`, horario dentro de apertura y cierre, fecha no pasada | Servicio de reservas | `400 Bad Request` |
| La cancha referenciada existe y está activa | Servicio de reservas | `404 Not Found` |
| Sin cruce con otra reserva confirmada de la misma cancha y fecha | Servicio de reservas | `409 Conflict` |
| No retirar una cancha con reservas futuras confirmadas | Servicio de canchas | `409 Conflict` |
| Máximo 2 reservas futuras confirmadas por celular | Servicio de reservas | `409 Conflict` |
| Una inasistencia por reserva, solo si la reserva ya terminó | Servicio de reservas e índice único | `409 Conflict` |
| Celular con 2 inasistencias en 12 meses: bloqueo de 7 días | Servicio de inasistencias | `403 Forbidden` |
| Máximo 5 solicitudes de código por hora y 5 intentos por código | Servicio de autenticación de clientes | `429 Too Many Requests` |

### 7.3 Índices

```js
// Reserva: acelera la búsqueda de cruces y la agenda por fecha
reservaSchema.index({ cancha: 1, fecha: 1, horaInicio: 1 });
// Cancha: nombre único y filtro por deporte
canchaSchema.index({ nombre: 1 }, { unique: true });
canchaSchema.index({ deporte: 1, activa: 1 });
// Usuario: email único
usuarioSchema.index({ email: 1 }, { unique: true });
// Inasistencia: consulta por celular y una sola por reserva
inasistenciaSchema.index({ telefono: 1, createdAt: -1 });
inasistenciaSchema.index({ reserva: 1 }, { unique: true });
// CodigoOTP: MongoDB borra el documento al llegar a eliminarEn
codigoOTPSchema.index({ eliminarEn: 1 }, { expireAfterSeconds: 0 });
```

### 7.4 Ejemplo de documentos

```json
// colección canchas
{
  "_id": "66a1f0c2e4b0a1b2c3d4e5f6",
  "nombre": "Cancha Sintética La 80",
  "deporte": "futbol5",
  "ubicacion": "Cra. 80 # 45-12, Bogotá",
  "precioHora": 90000,
  "horaApertura": "06:00",
  "horaCierre": "22:00",
  "activa": true
}

// colección reservas
{
  "_id": "66a1f3d8e4b0a1b2c3d4e600",
  "cancha": "66a1f0c2e4b0a1b2c3d4e5f6",
  "clienteNombre": "Andrés Gómez",
  "clienteTelefono": "3001234567",
  "fecha": "2027-02-20",
  "horaInicio": "19:00",
  "horaFin": "21:00",
  "valorTotal": 180000,
  "estado": "confirmada"
}
```

## 8. Diseño preliminar de la API REST

URL base: `https://<servicio>.run.app/api` · Formato: JSON · Autenticación: `Authorization: Bearer <JWT>` en las rutas marcadas 🔒 (administrador) y 👤 (administrador o cliente verificado).

| Método | Ruta | Descripción | Respuestas |
|---|---|---|---|
| `POST` | `/auth/login` | Inicia sesión del administrador y devuelve un JWT. | `200`, `400`, `401` |
| `POST` | `/auth/cliente/solicitar-codigo` | Genera el código de verificación del celular. | `200`, `400`, `403`, `429` |
| `POST` | `/auth/cliente/verificar-codigo` | Verifica el código y devuelve un JWT de cliente (30 min). | `200`, `400`, `401`, `403`, `429` |
| `GET` | `/canchas?deporte=futbol5&activa=true` | Lista canchas con filtros. | `200` |
| `GET` | `/canchas/:id` | Detalle de una cancha. | `200`, `400`, `404` |
| `GET` | `/canchas/:id/disponibilidad?fecha=AAAA-MM-DD` | Horarios ocupados de la cancha en la fecha. | `200`, `400`, `404` |
| `POST` | `/canchas` 🔒 | Crea una cancha. | `201`, `400`, `401`, `403`, `409` |
| `PUT` | `/canchas/:id` 🔒 | Actualiza una cancha. | `200`, `400`, `401`, `403`, `404` |
| `DELETE` | `/canchas/:id` 🔒 | Retira (desactiva) una cancha sin reservas futuras. | `204`, `401`, `403`, `404`, `409` |
| `GET` | `/reservas?cancha=:id&fecha=AAAA-MM-DD&estado=confirmada` 👤 | Lista reservas con filtros. El cliente solo recibe las suyas. | `200`, `401` |
| `GET` | `/reservas/:id` 👤 | Detalle de una reserva (incluye la cancha). | `200`, `400`, `401`, `404` |
| `POST` | `/reservas` 👤 | Crea una reserva validando disponibilidad. | `201`, `400`, `401`, `403`, `404`, `409` |
| `PUT` | `/reservas/:id` 👤 | Modifica una reserva y revalida disponibilidad. | `200`, `400`, `401`, `403`, `404`, `409` |
| `PATCH` | `/reservas/:id/cancelar` 👤 | Cambia el estado a `cancelada`. | `200`, `401`, `403`, `404` |
| `PATCH` | `/reservas/:id/inasistencia` 🔒 | Registra que el cliente no asistió. | `201`, `401`, `403`, `404`, `409` |
| `DELETE` | `/reservas/:id` 🔒 | Retira una reserva y la conserva como `cancelada`. | `204`, `401`, `403`, `404` |
| `GET` | `/health` | Verificación de vida para Cloud Run y pruebas de conectividad. | `200` |

Cualquier error no controlado responde `500` con un mensaje genérico (sin exponer la traza). Formato de error uniforme:

```json
{
  "error": {
    "codigo": "HORARIO_OCUPADO",
    "mensaje": "La cancha ya tiene una reserva entre 19:00 y 21:00 el 2027-02-20.",
    "detalles": []
  }
}
```

La documentación final de endpoints se publicará con Swagger/OpenAPI en la Actividad 3.

## 9. Stack tecnológico y justificación

| Capa | Tecnología elegida | Justificación | Alternativas consideradas |
|---|---|---|---|
| Frontend | **React 18 + Vite** | Librería de componentes más usada, con mucha documentación; Vite da un servidor de desarrollo rápido y un build estático listo para hosting. Cumple el requisito de framework basado en componentes. | Angular (más pesado para un MVP), Vue (válido, pero el equipo tiene más experiencia con React). |
| Estilos | **Tailwind CSS** | Utilidades *mobile-first* que facilitan el diseño responsivo exigido por la rúbrica sin escribir CSS a mano. | Bootstrap (componentes más genéricos y menos control visual). |
| Enrutamiento cliente | **React Router** | Navegación entre las 4+ vistas sin recargar la página. | — |
| Backend | **Node.js 20 + Express 4** | Mismo lenguaje (JavaScript) en frontend y backend, lo que reduce la curva para un equipo de dos; Express es mínimo y deja explícitas las rutas, controladores y middlewares que evalúa la rúbrica. | NestJS (más estructura, pero más curva), Spring Boot (más pesado para Cloud Run con escalado a cero por el arranque en frío). |
| Validación | **express-validator** + validación de esquema Mongoose | Validación declarativa por ruta y mensajes de error claros para responder `400`. | Joi, Zod. |
| Autenticación | **JWT (jsonwebtoken) + bcrypt** | Sin estado, encaja con una API escalable horizontalmente en Cloud Run. | Sesiones en servidor (requieren almacenamiento compartido). |
| Base de datos | **MongoDB 7 en Atlas M0** + **Mongoose** | Capa gratuita permanente, alojable en la infraestructura de Google Cloud y en la misma región que Cloud Run; Mongoose aporta esquemas, validación y referencias (`populate`) para la relación 1:N. | PostgreSQL en VM `e2-micro` Always Free (relacional, pero exige administrar la VM, parches y copias); Cloud SQL (no tiene capa gratuita); Firestore (gratuito, pero su modelo de consultas complica la regla de cruce de horarios). |
| Contenedor | **Docker** (imagen `node:20-alpine`) | Cloud Run ejecuta contenedores; la imagen garantiza el mismo entorno en local y en la nube. | Buildpacks (también funciona con `gcloud run deploy --source`). |
| Nube | **Google Cloud Platform** | Cloud Run y Firebase Hosting tienen capa gratuita sin tarjeta de por vida y despliegue con un comando; el plan Spark de Firebase no genera cobros. | AWS (capa gratuita de 12 meses en varios servicios), Oracle Cloud (Always Free generoso, pero más configuración de red). |
| Pruebas | **Jest + Supertest**, **Postman** | Estándar para Node.js y exigidos en la Actividad 5; Supertest prueba la API sin levantar un puerto real. | Mocha + Chai, Insomnia. |
| Control de versiones | **Git + GitHub** | Repositorio compartido con ramas, *pull requests* e historial de commits por integrante. | GitLab. |
| Calidad de código | **ESLint + Prettier** | Estilo uniforme entre los dos integrantes. | — |

## 10. Organización del equipo

| Integrante | Rol principal | Actividades donde es responsable final |
|---|---|---|
| Camilo ([@VIPER1890](https://github.com/VIPER1890)) | Arquitectura y Nube · Backend | 1 (Arquitectura), 3 (Backend), 4 (Nube) |
| Yesid Puentes ([@yesidpuentes-lang](https://github.com/yesidpuentes-lang)) | Frontend · QA / Validación | 2 (Frontend), 5 (Pruebas), 6 (Video) |

La matriz RACI completa por tarea está en [`docs/matriz-roles.md`](matriz-roles.md) y la forma de trabajo con ramas y commits en [`CONTRIBUTING.md`](https://github.com/VIPER1890/reservas-canchas-cun/blob/develop/CONTRIBUTING.md).

## 11. Decisiones de arquitectura y riesgos

### Decisiones clave

| # | Decisión | Motivo |
|---|---|---|
| D-01 | Frontend y backend desplegados por separado (SPA + API). | Desacoplamiento exigido por la ACA; cada capa escala y se despliega sola. |
| D-02 | Regla de cruce de horarios en el **servidor**, no solo en el cliente. | El cliente puede ser manipulado; la integridad se garantiza en la API (`409`). |
| D-03 | Reservas como colección aparte, referenciada desde la cancha. | Crecen sin límite y tienen su propio CRUD. |
| D-04 | Horas guardadas como texto `HH:mm` y fecha como día. | Comparación simple en la consulta de cruces y sin problemas de zona horaria (todo en hora de Colombia, UTC-5). |
| D-05 | API sin estado con JWT. | Compatible con el escalado a cero y múltiples instancias de Cloud Run. |

### Riesgos y mitigaciones

| Riesgo | Impacto | Mitigación |
|---|---|---|
| Arranque en frío de Cloud Run (primera petición lenta tras inactividad). | Medio | Imagen `alpine` pequeña; llamar a `/health` antes de la demo del video. |
| Atlas pausa el clúster M0 tras 30 días sin conexiones. | Medio | Uso continuo durante el semestre; script de datos semilla para recrear. |
| Lista de IP abierta en Atlas por la IP dinámica de Cloud Run. | Medio | Usuario con permisos mínimos, contraseña fuerte, TLS obligatorio y URI solo en variables de entorno. |
| El código de verificación se muestra en pantalla porque no hay proveedor de SMS: cualquiera puede verificar un número ajeno. | Medio | Simulación académica aislada en `OTP_MODO_DEMO`; para un uso real se conecta un SMS y se apaga la variable. |
| Superar la capa gratuita y generar cobros. | Bajo | `max-instances=2`, alerta de presupuesto en USD 1, sin servicios de pago (Cloud SQL, balanceadores). |
| Reservas simultáneas al mismo horario (condición de carrera). | Bajo | Validación en el servicio más índice por cancha y fecha; aceptable para el volumen del MVP. |
| Participación desigual en el repositorio. | Alto para la nota | Matriz RACI, ramas por tarea y *pull requests* revisados por el compañero. |

---

### Fuentes de los límites gratuitos

- Cloud Run, precios y capa gratuita: <https://cloud.google.com/run/pricing>
- Firebase, planes de precios (Spark): <https://firebase.google.com/pricing>
- MongoDB Atlas, limitaciones del clúster gratuito M0: <https://www.mongodb.com/docs/atlas/reference/free-shared-limitations/>

*Límites consultados el 14 de diciembre de 2026; se revalidan en la Actividad 4.*
