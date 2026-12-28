# Actividad 4. Implementación en la nube

**Responsable:** Camilo Zuluaga (según la [matriz de roles](../../matriz-roles.md)).

La propuesta y el despliegue se explican en [`docs/nube.md`](../../nube.md). Las capturas son de la instancia principal, del 14 de diciembre de 2026. El resultado de la verificación de ese día está en [`act4-verificacion.txt`](act4-verificacion.txt).

## Presupuesto de USD 1 con alertas

![Presupuesto de USD 1 con alertas](act4-01-facturacion-presupuesto.png)

## Clúster M0 gratuito en GCP Iowa

![Clúster M0 gratuito en GCP Iowa](act4-02-atlas-cluster.png)

## Usuario `canchaya-app` con `readWrite@canchaya` (permisos mínimos)

![Usuario canchaya-app con readWrite@canchaya (permisos mínimos)](act4-03-atlas-red-usuario.png)

## Secretos `mongodb-uri` y `jwt-secret` (sin mostrar valores)

![Secretos mongodb-uri y jwt-secret (sin mostrar valores)](act4-04-secret-manager.png)

## Servicio `canchaya-api` con URL, región y escalado 0–2

![Servicio canchaya-api con URL, región y escalado 0–2](act4-05-cloud-run-servicio.png)

## Pestaña de variables y secretos de la revisión

![Pestaña de variables y secretos de la revisión](act4-06-cloud-run-variables.png)

## Imágenes en el repositorio `canchaya`

![Imágenes en el repositorio canchaya](act4-07-artifact-registry.png)

## Ejecución exitosa de "Despliegue · Google Cloud"

![Ejecución exitosa de "Despliegue · Google Cloud"](act4-09-github-actions.png)

## Swagger UI en la URL de Cloud Run

![Swagger UI en la URL de Cloud Run](act4-11-swagger-produccion.png)
