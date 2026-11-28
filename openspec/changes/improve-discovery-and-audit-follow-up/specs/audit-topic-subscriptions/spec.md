# Spec Delta

## Purpose

Permitir seguir las auditorías de un ámbito concreto desde la web o mediante un lector RSS.

## ADDED Requirements

### Requirement: Canales por tema

Radar BOE SHALL ofrecer páginas públicas para contratación, subvenciones, vivienda y sanidad. Cada página SHALL enlazar a su RSS y mostrar las auditorías del tema en orden descendente por fecha de auditoría.

#### Scenario: Suscripción a contratación

- **WHEN** el visitante abre la página de contratación y consulta el RSS
- **THEN** ve la misma selección de auditorías recientes en la página y en el canal
- **AND** las entradas enlazan a la ficha pública de cada auditoría

#### Scenario: Consulta del canal general

- **WHEN** un lector solicita el RSS general existente
- **THEN** sigue recibiendo auditorías de todos los temas
