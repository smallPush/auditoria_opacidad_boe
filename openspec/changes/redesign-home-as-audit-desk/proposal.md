# Proposal

## Why

La portada de Radar BOE dedica sus primeros bloques a una identidad de agente, a compartir la web y a presentar un buscador antes de enseñar qué se puede leer. Quien llega por curiosidad necesita encontrar enseguida una disposición concreta y entender si está viendo una auditoría de Radar BOE o una publicación oficial del BOE.

## What Changes

- Dar a la portada el carácter de un boletín de investigación cívica, con titulares en serif, texto en tinta sobre papel y anotaciones en rojo de corrección. La cabecera firma como Radar BOE y abre con «Leer la letra pequeña del BOE».
- Reunir en el primer bloque el propósito del proyecto, la búsqueda y el acceso directo al archivo. Dar a la auditoría más reciente un titular, un extracto y una acción visibles al comienzo del recorrido.
- Ofrecer accesos para seguir leyendo por tema o nivel de transparencia. Presentar las otras auditorías destacadas y el sumario oficial como listas que se puedan recorrer con la vista.
- Distinguir la fecha de publicación oficial, la fecha de la auditoría y la última consulta del sumario cuando corresponda. Identificar las puntuaciones como estimaciones del análisis de Radar BOE, con una explicación de su método asistido por IA.

## Capabilities

### New Capabilities

- `audit-homepage` — Jerarquía de la portada, entradas de exploración y distinción entre auditorías publicadas y sumario oficial.

### Modified Capabilities

## Impact

El alcance comprende la ruta `/`, la presentación de su navegación y los textos en castellano e inglés. `App.tsx`, `components/Navbar.tsx`, `translations.ts` e `index.css` concentran el trabajo. La portada utiliza el catálogo, la selección de destacados, las rutas públicas y el sumario que ya están disponibles.
