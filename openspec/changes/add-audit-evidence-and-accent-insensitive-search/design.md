# Design

## Context

El catálogo selecciona la revisión publicada más reciente por identificador BOE. Los hallazgos de esa revisión son una lista de textos. El historial combina la búsqueda textual con los filtros de puntuación y etiquetas que guarda en la URL.

## Goals / Non-Goals

**Goals**

- Añadir referencias comprobables a informes que ya se distribuyen con la web estática.
- Mantener la compatibilidad con los archivos históricos y con las búsquedas compartidas.

**Non-Goals**

- Recalcular las puntuaciones, auditar otras publicaciones o ampliar el piloto automáticamente.

## Decisions

- Guardar las citas del piloto en un catálogo versionado aparte. Cada cita se asocia al identificador BOE, la fecha exacta de la revisión y el texto del hallazgo. Esta combinación evita aplicar referencias a otro informe y permite incorporar el piloto sin reescribir los informes. Incluir las citas en los archivos de auditoría implicaría modificar tanto el catálogo publicado como el proceso de generación.
- Seleccionar 20 informes recientes con al menos un hallazgo que se pueda vincular a un pasaje. Comprobar el fragmento en el XML oficial del mismo identificador y localizar el artículo o apartado. Presentar el fragmento como cita y el hallazgo como interpretación. Usar el enlace canónico del BOE, igual que el enlace a la fuente de la ficha.
- Normalizar a minúsculas y eliminar las marcas Unicode que acompañan a las letras para comparar la consulta con los tres campos. Preparar los textos de búsqueda cuando cambia el historial. Mantener el texto original en la URL y aplicar el mismo filtro de etiquetas y puntuación a los resultados.

## Risks / Trade-offs

- Una nueva revisión puede cambiar el sentido de un hallazgo. Las citas del piloto se muestran en la revisión a la que fueron asignadas.
- Una cita breve aporta contexto parcial. Su etiqueta y su ubicación permiten consultar el pasaje completo y distinguirlo de la interpretación.
- Buscar en el resumen amplía el conjunto de coincidencias. La búsqueda conserva la coincidencia por fragmento y los filtros ya disponibles.

## Migration Plan

Incluir el código y el catálogo de citas en la compilación habitual. La reversión puede retirar este cambio sin transformar los archivos de auditoría ni las búsquedas guardadas.
