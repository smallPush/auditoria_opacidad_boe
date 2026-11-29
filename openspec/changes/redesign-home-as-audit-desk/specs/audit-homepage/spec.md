# Spec Delta

## Purpose

Permitir que una primera visita a Radar BOE lleve rápidamente a una auditoría, a un tema del archivo o a la edición oficial del BOE, con el origen de cada contenido a la vista.

## ADDED Requirements

### Requirement: Entrada a la lectura desde portada

La portada SHALL explicar para qué sirve Radar BOE y ofrecer en su bloque inicial una búsqueda por palabras, identificador o enlace oficial y un acceso directo al archivo de auditorías.

#### Scenario: Primera visita

- **WHEN** un visitante abre la portada en castellano o en inglés
- **THEN** puede identificar qué se audita y localizar la búsqueda y el enlace al archivo antes de recorrer el resto de secciones
- **AND** puede accionar ambos controles con teclado y reconocer el foco

#### Scenario: Fallo al cargar el catálogo

- **WHEN** el catálogo de auditorías no se puede cargar
- **THEN** la portada identifica el fallo y ofrece un reintento en el área de auditorías publicadas
- **AND** la búsqueda y el enlace al archivo siguen disponibles y el sumario muestra su propio estado

### Requirement: Auditoría principal y destacadas

La portada SHALL dar prioridad a la publicación más reciente del catálogo ordenado por fecha de auditoría, seguida por las demás auditorías destacadas disponibles.

#### Scenario: Hay publicaciones destacadas

- **WHEN** el catálogo contiene una o más auditorías
- **THEN** la más reciente aparece inmediatamente después del bloque de entrada en el orden de lectura y las restantes destacadas aparecen una sola vez
- **AND** cada una muestra el título, el identificador BOE, un extracto disponible, la fecha de auditoría si consta, la estimación de transparencia y un enlace a la ficha pública

#### Scenario: El catálogo está vacío

- **WHEN** el catálogo se carga correctamente y no contiene publicaciones
- **THEN** la portada indica que aún no hay auditorías publicadas y ofrece las vías de exploración disponibles

### Requirement: Accesos para seguir explorando

La portada SHALL ofrecer enlaces agrupados por tema y por tramo de transparencia para iniciar la exploración sin escribir una consulta.

#### Scenario: Paso al archivo por tramo

- **WHEN** un visitante elige uno de los tramos 0–33, 34–66 o 67–100
- **THEN** se abre el archivo con los límites del tramo aplicados en su URL

#### Scenario: Paso del tema a su página

- **WHEN** un visitante elige contratación, subvenciones, vivienda o sanidad
- **THEN** se abre la página pública del tema, desde la que se accede a sus auditorías y su canal RSS

### Requirement: Procedencia de cada contenido

La portada SHALL diferenciar con encabezados y etiquetas las auditorías de Radar BOE del sumario oficial. SHALL explicar en la metodología que las puntuaciones son estimaciones de un análisis asistido por IA.

#### Scenario: Fechas de dos fuentes

- **WHEN** la portada muestra auditorías publicadas y una edición válida del sumario
- **THEN** etiqueta la fecha de la auditoría como tal y muestra por separado la fecha de edición oficial y la última consulta correcta del sumario
- **AND** los accesos al texto oficial se distinguen de los accesos a las fichas de Radar BOE

#### Scenario: Edición guardada

- **WHEN** el sumario se muestra desde una copia guardada tras fallar una actualización
- **THEN** la portada indica que se trata de una copia y mantiene visibles la fecha de edición y la última consulta correcta
