# Propuesta e implementación en Google Cloud (Actividad 4)

> **Objetivo de la actividad:** integrar prácticas reales de despliegue en la nube optimizando recursos bajo esquemas 100 % gratuitos.
>
> Responsable (A): Camilo ([@VIPER1890](https://github.com/VIPER1890)) · Apoyo: Yesid Puentes ([@yesidpuentes-lang](https://github.com/yesidpuentes-lang)).

> **Dos instancias.** El proyecto está publicado dos veces, en proyectos de Google Cloud y bases de datos distintos. La principal (<https://canchaya-cun1890.web.app>) es la que documentan las capturas de esta carpeta. La de demostración, publicada por Yesid, es <https://canchaya-2026.web.app> (API: <https://canchaya-api-586610207644.us-east1.run.app/api>). Los scripts de infraestructura y los flujos de GitHub Actions están en el [repositorio de desarrollo](https://github.com/VIPER1890/reservas-canchas-cun).

## Contenido

1. [Resumen y enlaces activos](#1-resumen-y-enlaces-activos)
2. [Selección del proveedor y de los servicios gratuitos](#2-selección-del-proveedor-y-de-los-servicios-gratuitos)
3. [Arquitectura cloud](#3-arquitectura-cloud)
4. [Análisis de costo cero y viabilidad](#4-análisis-de-costo-cero-y-viabilidad)
5. [Configuración de red](#5-configuración-de-red)
6. [Seguridad básica](#6-seguridad-básica)
7. [Variables de entorno y secretos](#7-variables-de-entorno-y-secretos)
8. [Despliegue paso a paso y despliegue continuo](#8-despliegue-paso-a-paso-y-despliegue-continuo)
9. [Evidencia funcional de conectividad](#9-evidencia-funcional-de-conectividad)
10. [Evidencias de aprovisionamiento en consola](#10-evidencias-de-aprovisionamiento-en-consola)
11. [Riesgos y decisiones](#11-riesgos-y-decisiones)
12. [Referencias](#12-referencias)

## 1. Resumen y enlaces activos

Se desplegaron **los tres componentes** de CanchaYa en servicios gratuitos que corren sobre la infraestructura de Google Cloud (la rúbrica exige al menos uno):

| Componente | Servicio | Modelo | URL pública |
|---|---|---|---|
| Frontend (React SPA) | Firebase Hosting | PaaS / hosting estático con CDN | <https://canchaya-cun1890.web.app> |
| Backend (API REST) | Cloud Run, región `us-central1` | PaaS serverless de contenedores | <https://canchaya-api-7eani7e7ha-uc.a.run.app/api> |
| Documentación de la API | Swagger UI servido por la misma API | — | <https://canchaya-api-7eani7e7ha-uc.a.run.app/api/docs> |
| Base de datos | MongoDB Atlas, clúster gratuito (M0) en GCP Iowa (`us-central1`) | DBaaS | Privada (solo por `mongodb+srv` con usuario y contraseña) |

Proyecto de Google Cloud: `canchaya-cun1890` (región `us-central1`).

Todo el código de infraestructura está en el repositorio: scripts en [`infra/gcp/`](https://github.com/VIPER1890/reservas-canchas-cun/tree/develop/infra/gcp) y flujo de despliegue continuo en [`.github/workflows/deploy-gcp.yml`](https://github.com/VIPER1890/reservas-canchas-cun/blob/develop/.github/workflows/deploy-gcp.yml). La guía con cada clic y comando está en [guia-despliegue-gcp.md](https://github.com/VIPER1890/reservas-canchas-cun/blob/develop/docs/guia-despliegue-gcp.md).

## 2. Selección del proveedor y de los servicios gratuitos

**Proveedor elegido: Google Cloud Platform (GCP).**

| Criterio | Google Cloud | AWS | Oracle Cloud |
|---|---|---|---|
| Contenedores serverless con capa gratuita permanente | **Cloud Run**: 2 M solicitudes/mes, escala a cero | App Runner sin capa gratuita; Lambda requiere adaptar Express | No tiene; se usaría una VM |
| Hosting estático con HTTPS y CDN gratis | **Firebase Hosting** | Amplify (gratis 12 meses) | Object Storage sin HTTPS de dominio propio sencillo |
| Base de datos gratuita | MongoDB Atlas M0 corre sobre GCP en la misma región | RDS gratis 12 meses | Autonomous DB Always Free |
| Esfuerzo de operación | Bajo: sin servidores que parchear | Medio | Alto: VM, firewall, parches |
| Despliegue continuo sin llaves | Workload Identity Federation con GitHub | OIDC con IAM | Llaves API |

**Decisión:** la combinación Cloud Run + Firebase Hosting + Atlas M0 da HTTPS de extremo a extremo, escala a cero (costo cero cuando nadie la usa) y no exige administrar sistemas operativos. Es la opción con menos trabajo de operación para un equipo de dos personas.

**Modelos de servicio usados:** PaaS (Cloud Run y Firebase Hosting), DBaaS (Atlas) y servicios administrados de soporte (Artifact Registry, Secret Manager, IAM). No se usa IaaS (máquinas virtuales).

## 3. Arquitectura cloud

![Arquitectura de despliegue en GCP](diagramas/despliegue-gcp.png)

Fuente editable: [`diagramas/despliegue-gcp.mmd`](diagramas/despliegue-gcp.mmd).

Flujo de una petición:

1. El navegador descarga la SPA desde Firebase Hosting (`https://<PROYECTO>.web.app`), que la sirve desde su CDN con certificado TLS administrado.
2. La SPA llama a la API en `https://canchaya-api-…run.app/api` (la URL quedó fija en el build mediante `VITE_API_URL`). El navegador hace primero una petición *preflight* `OPTIONS` y la API responde con `Access-Control-Allow-Origin` solo si el origen es el sitio de Firebase.
3. Cloud Run enruta la petición a una instancia del contenedor (o crea una si estaba en cero). El contenedor recibe `MONGODB_URI` y `JWT_SECRET` desde Secret Manager como variables de entorno.
4. La API consulta MongoDB Atlas por `mongodb+srv` con TLS y responde JSON.

Recursos creados en el proyecto de GCP:

| Recurso | Nombre | Para qué |
|---|---|---|
| Servicio de Cloud Run | `canchaya-api` (`us-central1`) | Ejecuta la API |
| Repositorio de Artifact Registry | `canchaya` (Docker, `us-central1`) | Guarda las imágenes; política de limpieza que conserva las 3 últimas |
| Secretos | `mongodb-uri`, `jwt-secret` | Credenciales fuera del código |
| Cuenta de servicio de ejecución | `canchaya-api-run` | Identidad de la API; solo puede leer sus dos secretos |
| Cuenta de servicio de despliegue | `github-deployer` | La usa GitHub Actions; solo puede publicar imágenes y desplegar |
| Grupo de identidades | `github` / proveedor `reservas-canchas-cun` | Permite a GitHub Actions autenticarse sin llaves JSON |
| Sitio de Firebase Hosting | `<PROYECTO>` | Sirve el frontend |
| Presupuesto de facturación | `CanchaYa USD 1` | Alerta por correo al 50 %, 90 % y 100 % |

## 4. Análisis de costo cero y viabilidad

### 4.1 Límites gratuitos frente al uso esperado

Uso esperado durante el semestre: pruebas del equipo, la evaluación del docente y la grabación del video. Se estima con holgura en **5 000 peticiones al mes**, con 0,2 s de CPU por petición y respuestas de 5 KB en promedio.

| Servicio | Límite gratuito mensual | Uso estimado | Margen |
|---|---|---|---|
| **Cloud Run**, solicitudes | 2 000 000 | ~5 000 | 0,25 % |
| **Cloud Run**, cómputo | 180 000 vCPU-s y 360 000 GiB-s | ~1 000 vCPU-s y ~500 GiB-s (0,2 s × 5 000, 512 MiB) | < 1 % |
| **Cloud Run**, transferencia de salida (Norteamérica) | 1 GB | ~25 MB de JSON + Swagger | ~3 % |
| **Artifact Registry**, almacenamiento | 0,5 GB | 3 imágenes × ~70 MB ≈ 210 MB (la política de limpieza borra el resto) | ~42 % |
| **Secret Manager** | 6 versiones activas y 10 000 accesos | 2 versiones (los scripts destruyen las anteriores); un acceso por arranque de instancia | 33 % / < 1 % |
| **Cloud Logging** | 50 GiB por proyecto | Unos pocos MB | < 1 % |
| **Firebase Hosting** | 10 GB de almacenamiento y 10 GB/mes de transferencia | ~1 MB por versión; ~250 KB por visita (≈ 70 KB comprimido) | < 1 % |
| **MongoDB Atlas M0** | 0,5 GB de datos, 500 conexiones, 100 operaciones/s, 10 GB de entrada y salida por semana | < 1 MB (5 canchas y decenas de reservas); ≤ 2 instancias × pool de conexiones | < 1 % |

El build de la imagen se hace con Docker en GitHub Actions o en Cloud Shell, que no generan cargos (por eso no se usa Cloud Build, aunque también tiene 2 500 minutos gratis al mes).

### 4.2 Configuración que garantiza el costo cero

- **`min-instances = 0`**: sin tráfico no hay instancias ni cobro de cómputo. El costo es el arranque en frío de 1 a 3 s en la primera petición.
- **`max-instances = 2`**: limita el gasto máximo aunque alguien envíe muchas peticiones (también protege las 500 conexiones de Atlas).
- **Facturación por solicitud (`--cpu-throttling`)**: la CPU solo se cobra mientras se atiende una petición.
- **512 MiB y 1 vCPU**: lo mínimo cómodo para Node.js. Con 512 MiB los 360 000 GiB-s gratis equivalen a 200 horas de instancia activa al mes.
- **Región `us-central1`**: está en el nivel de precios 1 de Cloud Run, y la transferencia gratuita de 1 GB aplica a Norteamérica. La API y Atlas quedan en la misma región, lo que reduce la latencia y evita transferencia entre regiones.
- **Política de limpieza de Artifact Registry** (`infra/gcp/limpieza-imagenes.json`): conserva las 3 imágenes más recientes y borra las demás, para no pasar de 0,5 GB.
- **Presupuesto con alertas** de USD 1 en la cuenta de facturación (ver la guía, paso 3).

### 4.3 Políticas de facturación

- Google Cloud exige una cuenta de facturación incluso para la capa gratuita. Se usa la **prueba gratuita** (crédito de USD 300 por 90 días): durante la prueba no se cobra nada, y al terminar los recursos se detienen si no se activa la cuenta pagada, así que **no hay cobros sorpresa**.
- Firebase y Google Cloud comparten el proyecto. Al tener facturación vinculada, Firebase lo muestra en el plan **Blaze** (pago por uso). Las cuotas gratuitas de Hosting son las mismas que en el plan Spark (10 GB de almacenamiento y 10 GB/mes de transferencia), y el uso esperado queda muy por debajo.
- MongoDB Atlas M0 es gratis de forma permanente y no pide tarjeta.

### 4.4 Viabilidad

La solución es viable para el alcance académico y para una cancha de barrio real: el uso estimado no llega ni al 1 % de casi ningún límite, y el único recurso con uso relevante (Artifact Registry, ~42 %) está controlado por la política de limpieza. Si el proyecto creciera, el primer límite en alcanzarse sería la capacidad de Atlas M0 (100 operaciones/s). La migración sería pasar a un clúster Flex o M10 de pago sin cambiar el código, solo la variable `MONGODB_URI`.

## 5. Configuración de red

| Tramo | Protocolo y puerto | Control |
|---|---|---|
| Navegador → Firebase Hosting | HTTPS 443 (TLS administrado por Google, HTTP/2) | Firebase redirige HTTP a HTTPS automáticamente. |
| Navegador → Cloud Run | HTTPS 443 | Cloud Run solo publica HTTPS en `*.run.app`. Ingreso `all` (pública), porque la llama el navegador. |
| Contenedor | HTTP 8080 interno | Cloud Run termina TLS y reenvía al puerto 8080 del contenedor (`PORT`). `trust proxy` activado en Express. |
| Cloud Run → MongoDB Atlas | `mongodb+srv`, TLS, puerto 27017 | Usuario y contraseña de base de datos; lista de acceso IP de Atlas. |
| GitHub Actions → Google Cloud | HTTPS a las API de Google | Token OIDC de corta duración intercambiado por credenciales temporales (Workload Identity Federation). |

**Reglas de firewall / grupos de seguridad.** Cloud Run y Firebase Hosting no exponen máquinas virtuales, así que no hay reglas de firewall de VPC que abrir: el único puerto público es el 443 administrado por Google. El equivalente al "grupo de seguridad" está en dos lugares:

1. **Lista de acceso IP de Atlas** (*Network Access*). Cloud Run no tiene una IP de salida fija en la capa gratuita (fijarla exige Cloud NAT, que es de pago), así que se permite `0.0.0.0/0`. Se compensa con usuario dedicado, contraseña larga aleatoria y TLS obligatorio (ver sección 11).
2. **CORS** en la API: solo los orígenes `https://<PROYECTO>.web.app` y `https://<PROYECTO>.firebaseapp.com` pueden llamarla desde un navegador. Cualquier otro origen recibe `403 CORS_NO_PERMITIDO`.

## 6. Seguridad básica

| Control | Dónde | Detalle |
|---|---|---|
| HTTPS en todo el recorrido | Firebase, Cloud Run, Atlas | Certificados administrados; `Strict-Transport-Security` enviado por `helmet`. |
| Mínimo privilegio en IAM | `infra/gcp/01-preparar-proyecto.sh` | `canchaya-api-run` solo tiene `secretmanager.secretAccessor` sobre sus dos secretos. `github-deployer` tiene `run.admin`, `artifactregistry.writer` (solo en el repositorio `canchaya`), `iam.serviceAccountUser` (solo sobre `canchaya-api-run`) y `firebasehosting.admin`. |
| Despliegue sin llaves | Workload Identity Federation | No existe ninguna llave JSON de cuenta de servicio. El proveedor OIDC solo acepta tokens cuyo `repository_id` sea el de este repositorio (`1496460098`). |
| Secretos fuera del código | Secret Manager | `MONGODB_URI` y `JWT_SECRET` nunca están en Git, en GitHub ni en los registros. El script pide la URI sin mostrarla y genera el JWT con `openssl rand`. |
| Contenedor endurecido | `backend/Dockerfile` | Imagen `node:22-alpine`, solo dependencias de producción, ejecución como usuario `node` (no root). |
| Cabeceras HTTP de seguridad | `helmet` en la API, `firebase.json` en Hosting | `X-Content-Type-Options: nosniff`, `Referrer-Policy`, CSP en la API, sin `X-Powered-By`. |
| Autenticación de administración | API | JWT con expiración de 8 h; contraseñas con bcrypt. |
| Usuario de base de datos dedicado | Atlas | `canchaya-app` con rol `readWrite` solo sobre la base `canchaya` (no es administrador del clúster). |
| Control de gasto | Facturación | Presupuesto de USD 1 con alertas; `max-instances = 2`. |

## 7. Variables de entorno y secretos

Variables del servicio de Cloud Run (las define `infra/gcp/03-desplegar-backend.sh`):

| Variable | Origen | Valor en producción |
|---|---|---|
| `NODE_ENV` | Variable de entorno | `production` |
| `PORT` | La inyecta Cloud Run | `8080` |
| `CORS_ORIGIN` | Variable de entorno | `https://<PROYECTO>.web.app,https://<PROYECTO>.firebaseapp.com` |
| `TZ_NEGOCIO` | Variable de entorno | `America/Bogota` |
| `JWT_EXPIRES_IN` | Variable de entorno | `8h` |
| `OTP_MODO_DEMO` | Variable de entorno | `true`: no hay proveedor de SMS y el código de verificación se muestra en pantalla (simulación académica) |
| `MONGODB_URI` | **Secret Manager** `mongodb-uri:latest` | `mongodb+srv://canchaya-app:***@….mongodb.net/canchaya?...` |
| `JWT_SECRET` | **Secret Manager** `jwt-secret:latest` | 96 caracteres hexadecimales aleatorios |

Frontend (se fija en el momento del build):

| Variable | Valor |
|---|---|
| `VITE_API_URL` | `https://canchaya-api-…run.app/api` (el script la obtiene de Cloud Run automáticamente) |

Variables de GitHub Actions (*Settings > Secrets and variables > Actions > Variables*). Ninguna es secreta:

| Variable | Ejemplo |
|---|---|
| `GCP_PROJECT_ID` | `canchaya-cun` |
| `GCP_REGION` | `us-central1` |
| `GCP_WIF_PROVIDER` | `projects/123456789/locations/global/workloadIdentityPools/github/providers/reservas-canchas-cun` |
| `GCP_DEPLOYER_SA` | `github-deployer@canchaya-cun.iam.gserviceaccount.com` |

## 8. Despliegue paso a paso y despliegue continuo

El aprovisionamiento está automatizado en scripts idempotentes (se pueden ejecutar varias veces sin duplicar recursos), que se corren desde Google Cloud Shell:

| Paso | Script | Qué hace |
|---|---|---|
| 1 | `infra/gcp/01-preparar-proyecto.sh` | Verifica la facturación, activa las API, crea Artifact Registry con limpieza, las cuentas de servicio, los permisos y la federación con GitHub. |
| 2 | `infra/gcp/02-secretos.sh` | Crea los secretos, pide la URI de Atlas de forma oculta y genera el JWT. |
| 3 | `infra/gcp/03-desplegar-backend.sh` | Construye la imagen, la sube a Artifact Registry, despliega Cloud Run y prueba `/api/health`. |
| 4 | `infra/gcp/04-sembrar-datos.sh` | Carga el administrador, 5 canchas y reservas de ejemplo en Atlas. |
| 5 | `infra/gcp/05-desplegar-frontend.sh` | Compila React con la URL de la API y publica en Firebase Hosting. |
| ✓ | `infra/gcp/verificar.sh` | 17 comprobaciones de conectividad, seguridad y CORS (sección 9). |

**Despliegue continuo.** El flujo [`deploy-gcp.yml`](https://github.com/VIPER1890/reservas-canchas-cun/blob/develop/.github/workflows/deploy-gcp.yml) se ejecuta al unir cambios en `main` (o a mano desde la pestaña *Actions*). Se autentica con OIDC, reutiliza los scripts 3 y 5 y termina con `verificar.sh`, cuyo resultado queda en el resumen de la ejecución. Así el código que se entrega (`main`) es siempre el que está desplegado.

El detalle con capturas a tomar está en la [guía de despliegue](https://github.com/VIPER1890/reservas-canchas-cun/blob/develop/docs/guia-despliegue-gcp.md).

## 9. Evidencia funcional de conectividad

`infra/gcp/verificar.sh` comprueba de forma automática que los tres componentes se comunican en la nube:

| # | Comprobación | Resultado esperado |
|---|---|---|
| 1 | `GET /api/health` | `200` |
| 2 | Estado de la base de datos en `/api/health` | `"baseDeDatos":"conectada"` (Cloud Run → Atlas) |
| 3 | `GET /api/canchas` | `200` con las canchas sembradas |
| 4 | `GET /api/docs` | `200` (Swagger UI) |
| 5 | Petición por `http://` | No responde `200` (solo HTTPS) |
| 6–8 | Cabeceras | `Strict-Transport-Security`, `nosniff`, sin `X-Powered-By` |
| 9 | Ruta inexistente | `404` |
| 10 | `POST /api/reservas` con `{}` | `400` |
| 11 | `POST /api/canchas` sin token | `401` |
| 12 | *Preflight* CORS desde el sitio de Firebase | `Access-Control-Allow-Origin` igual al sitio |
| 13 | Origen desconocido | `403` |
| 14–15 | `GET /` y `GET /canchas` en Firebase | `200` (rewrite de la SPA) |
| 16 | Build del frontend | Contiene la URL de Cloud Run |

Resultado de la ejecución contra el despliegue real (14 de diciembre de 2026): **16 correctas, 0 fallidas** ([`evidencias/actividad-4-nube/act4-verificacion.txt`](evidencias/actividad-4-nube/act4-verificacion.txt)). La misma verificación corre al final de cada despliegue de GitHub Actions y queda en el resumen de la ejecución (captura `act4-09-github-actions.png`).

## 10. Evidencias de aprovisionamiento en consola

Capturas tomadas el 14 de diciembre de 2026 y guardadas en [`docs/evidencias/actividad-4-nube/`](evidencias/actividad-4-nube/):

| Archivo | Muestra |
|---|---|
| [`act4-01-facturacion-presupuesto.png`](evidencias/actividad-4-nube/act4-01-facturacion-presupuesto.png) | Presupuesto de USD 1 con alertas |
| [`act4-02-atlas-cluster.png`](evidencias/actividad-4-nube/act4-02-atlas-cluster.png) | Clúster M0 gratuito en GCP Iowa |
| [`act4-03-atlas-red-usuario.png`](evidencias/actividad-4-nube/act4-03-atlas-red-usuario.png) | Usuario `canchaya-app` con `readWrite@canchaya` (permisos mínimos) |
| [`act4-04-secret-manager.png`](evidencias/actividad-4-nube/act4-04-secret-manager.png) | Secretos `mongodb-uri` y `jwt-secret` (sin mostrar valores) |
| [`act4-05-cloud-run-servicio.png`](evidencias/actividad-4-nube/act4-05-cloud-run-servicio.png) | Servicio `canchaya-api` con URL, región y escalado 0–2 |
| [`act4-06-cloud-run-variables.png`](evidencias/actividad-4-nube/act4-06-cloud-run-variables.png) | Pestaña de variables y secretos de la revisión |
| [`act4-07-artifact-registry.png`](evidencias/actividad-4-nube/act4-07-artifact-registry.png) | Imágenes en el repositorio `canchaya` |
| [`act4-09-github-actions.png`](evidencias/actividad-4-nube/act4-09-github-actions.png) | Ejecución exitosa de "Despliegue · Google Cloud" |
| [`act4-11-swagger-produccion.png`](evidencias/actividad-4-nube/act4-11-swagger-produccion.png) | Swagger UI en la URL de Cloud Run |

## 11. Riesgos y decisiones

| Riesgo | Impacto | Mitigación |
|---|---|---|
| Atlas abierto a `0.0.0.0/0` porque Cloud Run no tiene IP de salida fija gratis | Medio | Usuario con permisos solo sobre `canchaya`, contraseña aleatoria de 24+ caracteres, TLS obligatorio y URI solo en Secret Manager. Alternativa de pago: conector VPC + Cloud NAT con IP estática. |
| Arranque en frío de Cloud Run (1–3 s) | Bajo | Abrir `/api/health` un minuto antes de la demo o del video. |
| Atlas pausa el clúster gratuito tras 30 días sin conexiones | Medio | Uso continuo durante el semestre; `04-sembrar-datos.sh` recrea los datos. |
| Fin de la prueba gratuita de GCP (90 días) | Medio | Los servicios usados están dentro de la capa gratuita permanente; antes de que termine se puede activar la cuenta pagada manteniendo el presupuesto y las alertas, y el costo sigue siendo USD 0. |
| Abuso de la API pública | Bajo | `max-instances = 2`, límite de cuerpo de 100 KB, validación de entradas, JWT para operaciones de administración. |

## 12. Referencias

- Google Cloud, funciones gratuitas y prueba: <https://cloud.google.com/free/docs/free-cloud-features>
- Cloud Run, precios: <https://cloud.google.com/run/pricing>
- Firebase Hosting, cuotas y precios: <https://firebase.google.com/docs/hosting/usage-quotas-pricing>
- MongoDB Atlas, límites del clúster gratuito: <https://www.mongodb.com/docs/atlas/reference/free-shared-limitations/>
- Workload Identity Federation con GitHub Actions: <https://github.com/google-github-actions/auth>
- Artifact Registry, políticas de limpieza: <https://cloud.google.com/artifact-registry/docs/repositories/cleanup-policy>
