# Spec Delta

## Purpose

Ayudar a encontrar auditorías publicadas a partir de los términos que el lector reconoce, aunque utilice una ortografía sin tildes.

## ADDED Requirements

### Requirement: Búsqueda textual tolerante a diacríticos

El historial SHALL buscar en el título, el identificador y el resumen ciudadano e ignorar mayúsculas y marcas diacríticas en las coincidencias.

#### Scenario: Consulta con o sin tilde

- **GIVEN** un informe cuyo título contiene «Agencia Espacial Española»
- **WHEN** el visitante busca «AGENCIA ESPACIAL ESPANOLA»
- **THEN** el informe aparece si cumple los filtros activos

#### Scenario: Término presente en el resumen

- **WHEN** el visitante busca una cadena que solo figura en el resumen ciudadano de un informe
- **THEN** el informe aparece si cumple los filtros activos

### Requirement: Recuperación de la consulta compartida

El historial SHALL conservar en la URL el texto de búsqueda y aplicar sus filtros al abrir un enlace compartido.

#### Scenario: Apertura de un enlace con búsqueda y filtros

- **GIVEN** un enlace compartido que incluye una consulta, etiquetas y un intervalo de puntuación
- **WHEN** otro visitante abre el enlace
- **THEN** el buscador muestra el texto original y los resultados respetan los tres criterios
