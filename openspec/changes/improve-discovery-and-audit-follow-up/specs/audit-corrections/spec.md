# Spec Delta

## Purpose

Permitir comunicar errores de un informe público y conocer cuándo se modificó el análisis y qué apartados cambiaron.

## ADDED Requirements

### Requirement: Incidencia contextual

La ficha publicada SHALL ofrecer un enlace para señalar errores. El borrador SHALL identificar el documento, la revisión, el enlace público y el apartado elegido.

#### Scenario: Se señala un problema en un apartado

- **WHEN** el visitante elige un apartado y abre el borrador de incidencia
- **THEN** GitHub muestra el borrador con el contexto para que el visitante lo revise antes de publicarlo

### Requirement: Cambios entre revisiones

La ficha SHALL mostrar la fecha y los apartados que cambiaron entre revisiones publicadas. Si cambia la puntuación, SHALL indicar el valor anterior y el nuevo.

#### Scenario: Se actualizan el resumen y la puntuación

- **WHEN** existen dos revisiones publicadas que difieren en el resumen y la puntuación
- **THEN** el historial de cambios indica ambos apartados, la fecha y los dos valores de puntuación

#### Scenario: Solo cambia el estado de difusión

- **WHEN** cambia únicamente el estado de publicación en redes sociales
- **THEN** ese cambio administrativo queda fuera de las revisiones del análisis que ve el lector
