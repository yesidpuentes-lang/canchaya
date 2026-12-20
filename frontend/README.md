# Frontend · CanchaYa (Actividad 2)

Aplicación web de una sola página (SPA) construida con **React 18 + Vite + Tailwind CSS 4 + React Router**. Consume la API REST de CanchaYa (Actividad 3) y se despliega en **Firebase Hosting** (Actividad 4).

Responsable (A): Yesid Puentes ([@yesidpuentes-lang](https://github.com/yesidpuentes-lang)) · Apoyo: Camilo 

## Cómo cumple la rúbrica de la Actividad 2

| Criterio de la rúbrica | Dónde se cumple |
|---|---|
| Interfaz responsiva (móvil, tableta, escritorio) | Tailwind *mobile-first* con *breakpoints* `sm`, `md` y `lg`; menú hamburguesa en móvil (`components/Navbar.jsx`), grillas de 1 → 2 → 3 columnas, tablas con desplazamiento horizontal. |
| Validaciones en el lado del cliente | `utils/validaciones.js`: campos obligatorios, longitud del nombre, celular colombiano de 10 dígitos, fecha no pasada, `horaFin > horaInicio`, horario dentro de apertura/cierre, aviso de cruce con horarios ocupados, precio entero positivo, correo y contraseña. Los errores se muestran junto a cada campo con `aria-invalid` y `aria-describedby`. |
| Mínimo 4 vistas integradas con la API | Ver tabla de vistas. Todas cargan datos con `fetch` desde la API (`services/api.js`). |
| Framework de componentes + sistema de diseño | React (componentes funcionales y *hooks*) + Tailwind CSS. |
| Capa desacoplada | La URL de la API se define en `VITE_API_URL`; el frontend no conoce la base de datos. |

## Vistas

| # | Vista | Ruta | Endpoints que usa |
|---|---|---|---|
| 1 | **Inicio / Dashboard**: indicadores del día, agenda y canchas por deporte | `/` | `GET /canchas`, `GET /reservas?fecha=` |
| 2 | **Catálogo de canchas**: filtro por deporte y búsqueda | `/canchas` | `GET /canchas?deporte=&activa=` |
| 3 | **Detalle de cancha**: datos, disponibilidad por fecha y, para el administrador, reservas con editar/cancelar/eliminar | `/canchas/:id` | `GET /canchas/:id`, `GET /canchas/:id/disponibilidad?fecha=`, `GET /reservas?cancha=&fecha=`, `PATCH /reservas/:id/cancelar`, `DELETE /reservas/:id`, `DELETE /canchas/:id` |
| 4 | **Formulario de reserva** (crear y editar) con selector visual de horarios | `/reservar`, `/reservas/:id/editar` | `POST /reservas`, `PUT /reservas/:id`, `GET /reservas/:id` |
| 5 | **Formulario de cancha** (solo administrador) | `/admin/canchas/nueva`, `/admin/canchas/:id/editar` | `POST /canchas`, `PUT /canchas/:id` |
| 6 | **Inicio de sesión del administrador** (JWT) | `/login` | `POST /auth/login` |

Los errores de la API (`400`, `401`, `403`, `404`, `409`, `500`) se muestran con el mensaje del formato `{ "error": { "codigo", "mensaje", "detalles" } }` definido en `docs/arquitectura.md`. Un `401` cierra la sesión automáticamente.

## Ejecutar en local

Requisitos: Node.js 20 o superior.

```bash
cd frontend
cp .env.example .env        # ajusta VITE_API_URL si la API no está en localhost:3000
npm install
npm run dev                 # http://localhost:5173
```

Otros comandos:

```bash
npm run lint      # ESLint
npm run build     # genera dist/ para producción
npm run preview   # sirve dist/ en http://localhost:4173
```

## Variables de entorno

| Variable | Ejemplo | Uso |
|---|---|---|
| `VITE_API_URL` | `http://localhost:3000/api` | URL base de la API, **incluyendo `/api`** y sin barra final. Vite la inserta en el build, así que hay que volver a compilar si cambia. |

El archivo `.env` no se sube al repositorio (está en `.gitignore`).

## Despliegue en Firebase Hosting (plan Spark, gratuito)

```bash
npm install -g firebase-tools
firebase login
cd frontend
cp .firebaserc.example .firebaserc        # pon el ID de tu proyecto de Firebase
echo "VITE_API_URL=https://<servicio>.run.app/api" > .env.production
npm run build
firebase deploy --only hosting
```

`firebase.json` ya publica la carpeta `dist/`, redirige todas las rutas a `index.html` (necesario para React Router) y agrega cabeceras de caché y seguridad básicas. Después del despliegue, agrega la URL `https://<proyecto>.web.app` a `CORS_ORIGIN` en Cloud Run.

## Estructura

```
frontend/
├── src/
│   ├── pages/          # Inicio, Catalogo, DetalleCancha, FormularioReserva, FormularioCancha, Login, NoEncontrado
│   ├── components/     # Navbar, Layout, TarjetaCancha, SelectorHorario, Campo, Alerta, Cargando, EstadoReserva, RutaAdmin
│   ├── services/api.js # Cliente HTTP (fetch) con VITE_API_URL, token JWT y manejo de errores
│   ├── context/        # AuthContext: sesión del administrador
│   ├── utils/          # formato (moneda, fechas, horas), validaciones y hook useApi
│   ├── App.jsx         # Rutas
│   └── main.jsx
├── firebase.json       # Configuración de Firebase Hosting
└── .env.example
```

## Capturas de diseño responsivo

Las capturas para el informe se guardan en [`docs/capturas/`](../docs/capturas/) con el nombre `vista-dispositivo.png` (por ejemplo `catalogo-movil.png`). Anchos sugeridos: móvil 390 px, tableta 820 px y escritorio 1440 px (en Chrome: F12 → *Toggle device toolbar*).
