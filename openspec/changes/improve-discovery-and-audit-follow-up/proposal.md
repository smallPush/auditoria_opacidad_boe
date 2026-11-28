# Proposal

## Why

La primera entrega añadió citas verificadas y búsqueda sin tildes. Quedan por mejorar el acceso desde portada, el peso de la primera visita y el seguimiento de las publicaciones y sus correcciones.

## What Changes

- Buscar desde la portada con palabras clave, identificadores o enlaces oficiales del BOE. Filtrar el historial por fecha oficial de publicación y organismo cuando se dispone de esos datos.
- Servir un índice independiente y cargar cada informe completo y las visualizaciones bajo demanda.
- Mostrar la fecha y la última actualización del sumario. Mantener el último válido cuando falle la consulta.
- Permitir señalar un error con la ficha y el apartado ya indicados. Mostrar cambios fechados cuando existan revisiones publicadas comparables.
- Publicar páginas y canales RSS de contratación, subvenciones, vivienda y sanidad.

## Capabilities

### New Capabilities

- `audit-discovery` — Búsqueda de portada, filtros oficiales y acceso a los informes por separado.
- `boe-radar-edition` — Identificación y conservación del sumario consultado.
- `audit-corrections` — Comunicación de errores y registro de revisiones públicas.
- `audit-topic-subscriptions` — Páginas y canales de seguimiento por tema.

### Modified Capabilities

## Impact

El cambio afecta al cliente Vite, a los archivos generados para GitHub Pages y a los metadatos de los informes futuros. El BOE sigue siendo la fuente de los datos oficiales. La comunicación de errores utiliza el repositorio público de Radar BOE en GitHub.
