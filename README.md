# CanchaYa

Aplicación web para la consulta y reserva de canchas deportivas.

## Descripción del proyecto

CanchaYa es una aplicación web que facilita la consulta de canchas deportivas y la gestión de reservas en establecimientos que ofrecen este servicio.

En muchos establecimientos, la administración de las reservas se realiza mediante llamadas telefónicas, mensajes de WhatsApp o registros manuales. Estos métodos pueden ocasionar cruces de horarios, dificultades para consultar la disponibilidad y problemas en el seguimiento de las reservas.

CanchaYa centraliza esta información en una plataforma web que permite a los visitantes consultar las canchas disponibles e iniciar el proceso de reserva. También proporciona herramientas para que los administradores gestionen las canchas y supervisen las reservas registradas.

## Integrantes

- Yesid Leonardo Puentes Cristancho ([@yesidpuentes-lang](https://github.com/yesidpuentes-lang))
- Camilo Esteban Zuluaga Viloria ([@VIPER1890](https://github.com/VIPER1890))

## Caso de negocio

El sistema busca mejorar el proceso de administración de reservas deportivas mediante una solución web que centraliza la información de las canchas y sus horarios.

La aplicación contempla dos tipos principales de interacción:

- **Visitantes:** consultan el catálogo, las características de las canchas y su disponibilidad.
- **Administradores:** gestionan las canchas y consultan y administran las reservas.

Con esta solución se busca reducir la dependencia de registros manuales y facilitar el acceso a la información relacionada con la oferta deportiva.

## Objetivos

### Objetivo general

Desarrollar una aplicación web que facilite la consulta de disponibilidad y la gestión de reservas de canchas deportivas mediante una arquitectura desacoplada de frontend, backend y base de datos.

### Objetivos específicos

- Presentar un catálogo de canchas deportivas con sus características y tarifas.
- Facilitar la consulta de información y disponibilidad.
- Implementar funcionalidades para el registro y la gestión de reservas.
- Proporcionar herramientas administrativas para gestionar canchas y reservas.
- Construir una API REST para la comunicación entre el frontend y el backend.
- Implementar persistencia de datos mediante MongoDB.
- Incorporar pruebas para validar el funcionamiento de los componentes del sistema.
- Utilizar servicios de infraestructura en la nube para la publicación de la aplicación.

## Funcionalidades principales

### Visitantes

- Consultar el catálogo de canchas deportivas.
- Visualizar las características y tarifas de las canchas.
- Consultar la disponibilidad.
- Iniciar el proceso de reserva.

### Administradores

- Iniciar sesión mediante autenticación.
- Consultar el resumen de reservas.
- Registrar nuevas canchas.
- Actualizar la información de las canchas.
- Eliminar canchas cuando las reglas del sistema lo permiten.
- Consultar y gestionar las reservas.

## Arquitectura del sistema

CanchaYa utiliza una arquitectura cliente-servidor con separación entre la capa de presentación, la lógica de negocio y la persistencia de datos.

### Componentes

1. **Frontend:** aplicación web desarrollada con React. Gestiona la interfaz, la navegación y la comunicación con la API.
2. **Backend:** API REST desarrollada con Node.js y Express. Procesa las solicitudes, aplica las validaciones y reglas de negocio y gestiona el acceso a los datos.
3. **Base de datos:** MongoDB. Almacena la información de usuarios, canchas y reservas.
4. **Infraestructura Cloud:** Firebase Hosting para publicar el frontend y Google Cloud Run para ejecutar el backend mediante un contenedor Docker. MongoDB Atlas permite alojar la base de datos en la nube.

### Flujo general de comunicación

```text
Usuario
   |
   v
Frontend React
   |
   | HTTP / HTTPS
   v
API REST - Node.js / Express
   |
   | Mongoose
   v
Base de datos MongoDB
```

## Tecnologías utilizadas

### Frontend

- React 18.
- React Router 7.
- Vite 8.
- Tailwind CSS 4.
- Vitest.
- ESLint.
- Firebase Hosting.

### Backend

- Node.js 22.
- Express 5.
- Mongoose.
- MongoDB.
- JSON Web Tokens (JWT).
- bcryptjs.
- express-validator.
- Helmet.
- Swagger UI y OpenAPI.
- Jest.
- Supertest.
- Docker.
- Google Cloud Run.

## Pruebas y aseguramiento de calidad

El proyecto incorpora herramientas de validación para comprobar el comportamiento de sus componentes.

- **Frontend:** Vitest para la ejecución de pruebas y ESLint para el análisis estático del código.
- **Backend:** Jest y Supertest para pruebas unitarias y de integración de la API.
- **API REST:** validación de solicitudes, respuestas HTTP, autenticación, permisos y manejo de errores.

- **Endpoints:** colección Postman con 34 peticiones y 113 aserciones, en [`tests/postman/`](tests/postman/).
- **Interfaz:** Playwright en móvil, tableta y escritorio, en [`tests/e2e/`](tests/e2e/).

La matriz de casos y las capturas están en [docs/pruebas.md](docs/pruebas.md).

## Documentación

- **[Índice de entregables y evidencias por actividad](docs/README.md)**
- [Arquitectura, diagramas C4 y MER](docs/arquitectura.md)
- [Matriz de roles](docs/matriz-roles.md)
- [Propuesta y despliegue en la nube](docs/nube.md)
- [Pruebas de validación](docs/pruebas.md)

## Infraestructura y despliegue

La solución utiliza servicios de Google Cloud y Firebase para alojar sus componentes.

| Componente | Servicio |
|---|---|
| Frontend | Firebase Hosting |
| Backend | Google Cloud Run |
| Base de datos | MongoDB Atlas |

La API se empaqueta mediante Docker y está preparada para ejecutarse en Google Cloud Run. La conexión con la base de datos y los parámetros de seguridad se gestionan mediante variables de entorno.

La disponibilidad de los servicios bajo planes gratuitos depende de sus límites, condiciones y políticas de facturación vigentes.

## Estructura del repositorio

```text
CanchaYa/
├── frontend/
│   ├── public/
│   ├── src/
│   ├── firebase.json
│   ├── package.json
│   └── README.md
│
├── backend/
│   ├── database/
│   ├── src/
│   ├── tests/
│   ├── Dockerfile
│   ├── package.json
│   └── README.md
│
├── docs/
│   ├── arquitectura.md
│   ├── matriz-roles.md
│   ├── nube.md
│   ├── pruebas.md
│   ├── diagramas/
│   └── evidencias/
│
├── tests/
│   ├── postman/
│   └── e2e/
│
└── README.md
```

## Instalación y ejecución

El frontend y el backend se instalan y ejecutan de manera independiente.

Consulta la documentación de cada componente para conocer sus requisitos, variables de entorno, comandos de ejecución y procedimientos de despliegue:

- [Documentación del frontend](frontend/README.md).
- [Documentación del backend](backend/README.md).

## Acceso a la aplicación

- **Sitio de demostración:** https://canchaya-2026.web.app
- **API REST:** https://canchaya-api-586610207644.us-east1.run.app/api
- **Documentación Swagger:** https://canchaya-api-586610207644.us-east1.run.app/api/docs
- **Instancia principal (documentada en docs/nube.md):** https://canchaya-cun1890.web.app
- **Repositorio de desarrollo:** https://github.com/VIPER1890/reservas-canchas-cun

