# Spec Delta

## Purpose

Indicar a qué edición oficial pertenecen las disposiciones recientes que muestra el radar de la portada.

## ADDED Requirements

### Requirement: Identificación de la última edición válida

El radar SHALL mostrar la fecha de publicación del sumario y la fecha y hora en que se obtuvo correctamente.

#### Scenario: Consulta correcta de una edición del BOE

- **WHEN** la consulta devuelve un sumario válido
- **THEN** el radar muestra las disposiciones y las dos fechas

### Requirement: Continuidad ante fallos de consulta

El radar SHALL conservar el último sumario válido y mostrar su estado cuando la consulta no pueda actualizarlo. Si no hay un sumario válido para mostrar, SHALL indicar la indisponibilidad y ofrecer un reintento.

#### Scenario: Falla una actualización con datos guardados

- **WHEN** el BOE no responde y el navegador conserva un sumario válido
- **THEN** el radar muestra ese sumario, mantiene su fecha e indica que se está consultando la copia guardada

#### Scenario: Falla la primera consulta

- **WHEN** falla la consulta y no existe un sumario válido guardado
- **THEN** el radar muestra el estado de indisponibilidad y la acción para volver a consultar
