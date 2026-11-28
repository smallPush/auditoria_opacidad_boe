# Design

## Context

GitHub Pages sirve la aplicación y las rutas generadas por Vite. Los JSON versionados son la fuente de verdad. Actualmente el navegador descarga todos los informes como parte del JavaScript inicial y el radar sustituye una consulta fallida por ejemplos.

## Goals / Non-Goals

**Goals**

- Conservar los enlaces públicos, las citas vinculadas a una revisión y los flujos locales de importación y exportación.
- Distinguir el metadato oficial de los datos de auditoría y los cambios editoriales de los cambios de difusión.

**Non-Goals**

- Introducir un servidor de producción, cuentas propias, un sistema de correo o una clasificación automática con IA.

## Decisions

- Generar el catálogo de búsqueda, el archivo de exportación y un JSON por informe a partir del mismo catálogo normalizado que produce las rutas estáticas. Vite dev ofrece los mismos recursos a partir de los archivos locales. Las rutas de conceptos, la ficha con gráficos y Gemini se importan al usarlos. La ficha consulta su informe aunque el catálogo de búsqueda siga cargando.
- Guardar la fecha oficial y el organismo de los informes históricos encontrados en sumarios de la AEBOE. Los informes nuevos obtienen los campos del XML oficial durante la auditoría. Conservar la fecha de auditoría por separado y aplicar los nuevos filtros sobre metadatos presentes.
- Reutilizar el acceso al sumario y guardar en el navegador la última edición válida con el momento de consulta. La portada ofrece un estado explícito cuando utiliza esos datos o cuando debe reintentarlo tras su primera consulta fallida.
- Abrir un borrador contextual en GitHub Issues desde la ficha. Calcular cambios de contenido comparando las revisiones versionadas, incluyendo el valor anterior y nuevo cuando cambia la puntuación.
- Usar reglas temáticas compartidas por el navegador y el generador de RSS. La selección toma el título, el tipo y el resumen, y admite que una auditoría corresponda a más de un tema.

## Risks / Trade-offs

- Los informes antiguos pueden carecer de datos de publicación. Su título, identificador, resumen y filtros de auditoría siguen disponibles.
- El catálogo conserva resúmenes y etiquetas para que la búsqueda sin tildes y las visualizaciones sigan funcionando sobre el histórico completo.
- Los avisos de error se publican únicamente cuando la persona los confirma en GitHub.

## Migration Plan

Desplegar la compilación de Vite con sus JSON, páginas y RSS generados en la misma entrega. La reversión vuelve a servir la compilación anterior. Los metadatos son opcionales en los archivos de auditoría.
