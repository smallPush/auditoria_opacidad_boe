# Design

## Context

Vite transforma las llamadas literales a `import.meta.glob` en mapas de módulos. El código compilado conserva la comprobación de la propiedad `import.meta.glob`, que el navegador no proporciona. Bun ejecuta los tests del servicio fuera de la transformación de Vite. Las rutas `/audit/:boeId` y `/a/:boeId` comparten `AuditTrigger`, mientras que `searchId` también sirve como valor del campo de búsqueda en la portada.

El auditor programado y el puente de desarrollo ya escriben archivos JSON en `audited_reports/`. La generación manual, la importación desde el historial y el registro de un tuit manual llaman hoy a `saveAuditToDB`. GitHub Pages sirve la compilación estática y el puente de escritura solo existe en desarrollo.

La portada toma los tres informes de menor transparencia de todo el historial. Las puntuaciones bajas de informes antiguos pueden ocupar todas las plazas, aunque se publiquen informes nuevos. El radar de publicaciones del BOE se carga por separado.

## Goals / Non-Goals

**Goals**

- Corregir la carga en la compilación de producción y conservar la ejecución de los tests de Bun.
- Usar el repositorio de informes como origen del historial y separar la consulta pública del guardado local.
- Dar al detalle una fuente clara para cada estado y una acción útil cuando falte el informe.
- Mantener una selección útil de auditorías publicadas en portada aunque falle el radar del BOE o se interrumpan las publicaciones.

**Non-Goals**

- Cambiar los formatos de informe, el modelo de Gemini, las rutas públicas o la publicación programada.
- Rediseñar la descarga o división del historial incluido en la compilación.

## Decisions

1. **Leer el historial de los archivos publicados.** Sustituir el servicio de Supabase por un cargador de informes. Mantener los patrones literales de Vite y distinguir la ejecución de Bun mediante una marca de entorno que Vite sustituya en desarrollo y producción. Seleccionar el archivo válido más reciente por identificador, con un desempate estable. Usar esa selección para el historial y para los metadatos de las rutas generadas. Los índices y el sitemap se derivan de los informes. Retirar la lectura y escritura de auditorías en `localStorage`; las preferencias y credenciales del usuario siguen su flujo actual.
2. **Separar el guardado local de la descarga pública.** Reutilizar el escritor del auditor programado y el puente de desarrollo para incorporar informes y actualizar sus índices. Adaptar la importación para convertir los formatos JSON existentes al formato de archivo y confirmar el guardado solo cuando se complete. En GitHub Pages, dejar el análisis manual en memoria y ofrecer la descarga de su JSON para incorporarlo por el flujo local. La importación que escribe archivos queda disponible en las herramientas locales. Adaptar el registro de un tuit manual al guardado en archivo cuando el puente esté disponible.
3. **Resolver el detalle a partir del identificador de la ruta.** Buscar en los informes publicados y entregar el informe al panel y a sus metadatos. Separar el identificador de la petición de generación del campo `searchId`. Asociar a ese identificador el estado pendiente, el resultado y el error. Al navegar, impedir que una respuesta anterior sustituya el estado de la ruta activa. Si hay guardado local, escribir el resultado bajo el identificador original.
4. **Mostrar una opción visible si falta la clave.** Después de consultar el historial, si falta el informe y el visitante carece de clave, mostrar un aviso en el detalle con acceso al formulario existente y al BOE oficial. Volver al aviso al cerrar el formulario. Al guardar la clave, iniciar una sola generación para el documento activo si sigue sin informe. Con una clave ya configurada, conservar el inicio automático para documentos sin auditoría. Mantener el indicador de generación y el reintento del documento activo.
5. **Seleccionar destacados a partir del historial de archivos.** Reutilizar el bloque de tarjetas de portada bajo el título «Auditorías destacadas». Reservar la primera plaza para el informe más reciente por fecha de auditoría. Para las otras dos, elegir entre los informes del período de 30 días que termina en esa fecha con puntuación de transparencia de hasta el 33 %. Ordenar esas alertas por menor puntuación y resolver empates por fecha más reciente e identificador. Si quedan plazas, llenarlas por fecha con los informes restantes. Calcular el período a partir del archivo mantiene una selección estable durante pausas en la publicación. Mostrar en cada tarjeta la fecha real y una bandera roja o un extracto del resumen ciudadano. Enlazar al informe guardado y ofrecer acceso al historial completo desde el bloque.

## Risks / Trade-offs

- Los tests de Bun pasan sin transformar los glob → comprobar que una compilación de producción muestra el texto de un informe real solo incluido en el paquete.
- GitHub Pages sirve una compilación estática → comprobar que el resultado manual se puede descargar y que el historial público incorpora el archivo al publicar una nueva compilación.
- Cambiar de ruta o guardar la clave puede disparar dos peticiones o dejar visible una respuesta anterior → cubrir una sola generación por intento y una respuesta tardía con servicios simulados.
- Una selección de alertas basada solo en la puntuación puede quedarse fija → comprobar que un informe más reciente aparece en portada y que otro informe antiguo con peor puntuación queda fuera si existen suficientes candidatos dentro del período.

## Release Plan

El cambio se puede publicar mediante el flujo habitual de GitHub Pages. La compilación usa los JSON de `audited_reports/` y genera el sitemap a partir de esos archivos. Cualquier informe que solo exista en Supabase queda fuera del historial publicado.
