# Spec Delta

## Purpose

Permitir que el lector localice en el BOE los pasajes que dan contexto a los hallazgos citados en una auditoría publicada.

## ADDED Requirements

### Requirement: Citas junto al hallazgo

La ficha SHALL mostrar cada cita verificada junto al hallazgo de la revisión publicada a la que corresponde. Cada cita SHALL incluir un fragmento literal breve, su artículo o apartado y un enlace al documento oficial.

#### Scenario: Informe incluido en el piloto

- **GIVEN** una de las 20 revisiones publicadas seleccionadas para el piloto
- **WHEN** un visitante abre su ficha
- **THEN** al menos un hallazgo muestra su cita y referencia al BOE
- **AND** la ficha distingue el texto oficial de la interpretación del hallazgo

#### Scenario: Informe sin citas o con una revisión posterior

- **WHEN** se lee una auditoría sin citas verificadas para esa revisión
- **THEN** la ficha presenta los hallazgos disponibles y utiliza únicamente las citas asignadas a la revisión que se está leyendo

### Requirement: Lectura de la puntuación

La ficha SHALL identificar la puntuación de transparencia como una estimación de la auditoría e indicar que considera la claridad del texto y, cuando corresponde, el detalle presupuestario.

#### Scenario: Consulta de la puntuación

- **WHEN** un visitante lee la puntuación de una auditoría
- **THEN** puede consultar su significado junto a la cifra
