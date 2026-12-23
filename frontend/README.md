# CanchaYa - Frontend

Aplicación web de CanchaYa, desarrollada con React, que permite consultar canchas deportivas, visualizar su información e interactuar con el sistema de reservas.

## Descripción

El frontend constituye la capa de presentación de CanchaYa. Su función es proporcionar una interfaz para visitantes y administradores, facilitar la navegación entre las diferentes funcionalidades y comunicarse con el backend mediante solicitudes HTTP a la API REST.

La aplicación utiliza una arquitectura basada en componentes y permite adaptar la interfaz a diferentes tamaños de pantalla.

## Tecnologías utilizadas

| Tecnología | Versión | Uso |
|---|---|---|
| React | 18.3.1 | Construcción de interfaces. |
| React DOM | 18.3.1 | Renderizado de la aplicación. |
| React Router | 7.18.7 | Navegación y gestión de rutas. |
| Vite | 8.4.3 | Desarrollo y compilación. |
| Tailwind CSS | 4.3.5 | Estilos y diseño responsivo. |
| Vitest | 5.1.2 | Pruebas del frontend. |
| ESLint | 10.17.0 | Análisis estático del código. |

## Funcionalidades

### Visitantes

- Consultar la página de inicio.
- Explorar el catálogo de canchas deportivas.
- Consultar los detalles de una cancha.
- Consultar información relacionada con las reservas.
- Iniciar el proceso de reserva.

### Administradores

- Iniciar sesión.
- Consultar el resumen de actividad y reservas del día.
- Consultar y gestionar canchas.
- Registrar nuevas canchas.
- Editar la información de las canchas.
- Acceder a las funcionalidades administrativas disponibles.

## Rutas de la aplicación

| Ruta | Funcionalidad |
|---|---|
| `/` | Página de inicio. |
| `/canchas` | Catálogo de canchas. |
| `/canchas/:id` | Detalle de una cancha. |
| `/reservar` | Formulario de reserva. |
| `/reservas/:id/editar` | Edición de una reserva. |
| `/admin/canchas/nueva` | Registro de una cancha. |
| `/admin/canchas/:id/editar` | Edición de una cancha. |
| `/login` | Inicio de sesión. |

Las rutas administrativas están protegidas mediante los mecanismos de autenticación y autorización de la aplicación.

## Requisitos previos

Para ejecutar el frontend localmente se requiere:

- Node.js compatible con Vite 8.
- npm.
- Acceso al repositorio del proyecto.
- Backend de CanchaYa disponible para las funcionalidades que consumen la API.

Se recomienda utilizar Node.js 22 o una versión compatible más reciente.

## Instalación

Ubicarse en la carpeta `frontend`:

```bash
cd frontend
```

Instalar las dependencias:

```bash
npm install
```

## Configuración de variables de entorno

El frontend utiliza la variable `VITE_API_URL` para establecer la dirección base de la API REST.

Crear un archivo `.env` a partir del archivo `.env.example` y configurar la dirección correspondiente.

Ejemplo para desarrollo local cuando el backend utiliza el puerto 8080:

```env
VITE_API_URL=http://localhost:8080/api
```

Ejemplo para producción:

```env
VITE_API_URL=https://canchaya-api-xxxxxxxx-uc.a.run.app/api
```

La dirección debe incluir `/api` y no debe terminar en una barra diagonal.

**Importante:** el backend utiliza el puerto 8080 por defecto. Si se configura para utilizar otro puerto, la dirección de `VITE_API_URL` debe coincidir con ese valor.

Las variables que comienzan con `VITE_` se incorporan al código del frontend durante la compilación. Por esta razón, no deben contener contraseñas, claves privadas ni otros secretos.

## Ejecución en desarrollo

Desde la carpeta `frontend`, ejecutar:

```bash
npm run dev
```

Vite iniciará el servidor de desarrollo. Normalmente estará disponible en:

```text
http://localhost:5173
```

Para utilizar las funcionalidades que requieren información del servidor, el backend debe estar ejecutándose y la API debe ser accesible desde el navegador.

## Scripts disponibles

| Comando | Descripción |
|---|---|
| `npm run dev` | Inicia el servidor de desarrollo. |
| `npm run build` | Genera la compilación de producción. |
| `npm run preview` | Permite previsualizar la compilación. |
| `npm run lint` | Ejecuta ESLint sobre el proyecto. |
| `npm test` | Ejecuta las pruebas con Vitest. |

## Compilación para producción

Para generar los archivos optimizados:

```bash
npm run build
```

Los archivos resultantes se almacenan en la carpeta `dist`, que constituye el directorio publicado en Firebase Hosting.

Para previsualizar la compilación localmente:

```bash
npm run preview
```

## Comunicación con el backend

El frontend consume los servicios de la API REST de CanchaYa para consultar y gestionar la información del sistema.

Entre las operaciones disponibles desde la capa de presentación se encuentran:

- Autenticación de usuarios.
- Consulta y visualización de canchas.
- Consulta de disponibilidad.
- Registro y actualización de canchas.
- Consulta y gestión de reservas.
- Verificación del estado de la API.

La comunicación se realiza mediante solicitudes HTTP y el envío de tokens de autenticación cuando la operación lo requiere.

La dirección de la API se configura mediante `VITE_API_URL`.

## Despliegue en Firebase Hosting

El proyecto utiliza Firebase Hosting para publicar el frontend.

El archivo `firebase.json` establece:

- `dist` como directorio público.
- Reescritura de rutas hacia `index.html` para el funcionamiento de React Router.
- Política de caché para los recursos estáticos.
- Cabeceras HTTP de seguridad y referencia.

### Procedimiento de publicación

Después de instalar las dependencias y configurar las variables de entorno:

1. Generar la compilación de producción:

```bash
npm run build
```

2. Iniciar sesión en Firebase CLI:

```bash
firebase login
```

3. Seleccionar el proyecto de Firebase correspondiente:

```bash
firebase use ID-DEL-PROYECTO
```

4. Publicar únicamente el alojamiento:

```bash
firebase deploy --only hosting
```

El despliegue requiere tener Firebase CLI instalado y contar con permisos sobre el proyecto correspondiente.

## URL de producción

Frontend CanchaYa:

https://canchaya-cun1890.web.app

## Estructura del proyecto

```text
frontend/
├── public/
├── src/
│   ├── components/
│   ├── context/
│   ├── pages/
│   ├── services/
│   ├── utils/
│   ├── App.jsx
│   └── main.jsx
├── .env.example
├── firebase.json
├── index.html
├── package.json
└── vite.config.js
```

## Pruebas y validación

El proyecto utiliza Vitest para ejecutar las pruebas automatizadas del frontend.

Ejecutar:

```bash
npm test
```

Para revisar la calidad estática del código:

```bash
npm run lint
```

Para verificar que la aplicación puede compilarse correctamente:

```bash
npm run build
```

Estas comprobaciones permiten detectar errores durante el desarrollo y verificar la generación de los archivos de producción.
