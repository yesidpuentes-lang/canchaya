# Matriz de asignación de roles

**Proyecto:** CanchaYa · Reservas de canchas deportivas
**Asignatura:** Ingeniería Web (CUN) · ACA Ingeniería Web y Cloud

## Integrantes y roles principales

| Integrante | GitHub | Rol principal | Rol de apoyo |
|---|---|---|---|
| Camilo | [@VIPER1890](https://github.com/VIPER1890) | Arquitectura y Nube · Backend | Revisión de código del frontend |
| Yesid Puentes | [@yesidpuentes-lang](https://github.com/yesidpuentes-lang) | Frontend · QA / Validación | Revisión de código del backend |

Cada integrante es el responsable final (A) de **tres actividades** y apoya activamente en las otras tres, lo que da una distribución equitativa del trabajo.

## Leyenda RACI

- **R (Responsable):** ejecuta la tarea.
- **A (Aprobador):** responde por el resultado final y lo aprueba.
- **C (Consultado):** aporta opinión o revisión antes de cerrar.
- **I (Informado):** se le comunica el avance.

## Matriz RACI por actividad

| # | Actividad / tarea | Camilo | Yesid |
|---|---|:---:|:---:|
| **1** | **Arquitectura y propuesta en la nube** | **A** | |
| 1.1 | Caso de negocio, requerimientos funcionales y no funcionales | R/A | C |
| 1.2 | Diagrama de arquitectura (C4 / componentes) | R/A | C |
| 1.3 | Modelo entidad-relación (MER) | R/A | C |
| 1.4 | Selección y justificación del stack | A | R |
| 1.5 | Matriz de roles | A | R |
| **2** | **Desarrollo Frontend** | | **A** |
| 2.1 | Configuración del proyecto React + Vite + Tailwind | C | R/A |
| 2.2 | Vistas Inicio/Dashboard y Catálogo de canchas | C | R/A |
| 2.3 | Formulario de reserva/cancha con validaciones en cliente | R | A |
| 2.4 | Vista de detalle e integración con la API | C | R/A |
| 2.5 | Capturas de diseño responsivo (móvil, tableta, escritorio) | I | R/A |
| **3** | **Desarrollo Backend y persistencia** | **A** | |
| 3.1 | Servidor Express, rutas y controladores | R/A | I |
| 3.2 | Modelos y conexión a la base de datos | R/A | C |
| 3.3 | CRUD de Canchas | R/A | C |
| 3.4 | CRUD de Reservas y regla de horarios ocupados | A | R |
| 3.5 | Manejo de errores y códigos HTTP (200, 201, 400, 404, 409, 500) | R/A | C |
| 3.6 | Documentación de endpoints (Swagger / tabla) | A | R |
| **4** | **Plus: implementación en Google Cloud (Free Tier)** | **A** | |
| 4.1 | Análisis de costo cero y justificación del servicio | R/A | C |
| 4.2 | Despliegue del backend en Cloud Run | R/A | I |
| 4.3 | Despliegue del frontend en Firebase Hosting | C | R |
| 4.4 | Base de datos, variables de entorno, CORS y reglas de red | R/A | I |
| 4.5 | Evidencias de consola y URL pública | R/A | C |
| **5** | **Pruebas de validación (QA)** | | **A** |
| 5.1 | Estrategia y matriz de casos de prueba | C | R/A |
| 5.2 | Colección Postman (≥ 8 peticiones con aserciones) | C | R/A |
| 5.3 | Pruebas unitarias e integración con Jest + Supertest (≥ 4) | R | A |
| 5.4 | Pruebas funcionales de interfaz y responsividad | I | R/A |
| 5.5 | Verificación de conectividad cliente ↔ nube | R | A |
| **6** | **Sustentación técnica (video ≤ 5 min)** | | **A** |
| 6.1 | Guion y presentación del equipo, roles y arquitectura | R | R/A |
| 6.2 | Demo funcional del flujo completo y entorno cloud | R | C |
| 6.3 | Ejecución en vivo de las pruebas | C | R |
| 6.4 | Edición y publicación en YouTube (público o no listado) | I | R/A |
| — | **Informe final en PDF** (consolidación) | R | R/A |

## Resumen de carga

| Integrante | Actividades donde es responsable final (A) | Tareas donde ejecuta (R) |
|---|---|---|
| Camilo | 1, 3, 4 | 17 |
| Yesid Puentes | 2, 5, 6 | 16 |

## Evidencia de participación

Ambos integrantes trabajan en ramas propias y suben sus commits con su cuenta de GitHub (ver [`CONTRIBUTING.md`](https://github.com/VIPER1890/reservas-canchas-cun/blob/develop/CONTRIBUTING.md)). La evidencia de commits se toma de la pestaña **Insights → Contributors** del repositorio y del historial `git log` para incluirla en la sección 3 del informe.
