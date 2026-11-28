# Spec Delta

## Purpose

Facilitar que un visitante encuentre y abra una auditoría sin tener que conocer el formato del catálogo ni descargar todos los informes.

## ADDED Requirements

### Requirement: Búsqueda desde la portada

La búsqueda de portada SHALL aceptar un identificador, un enlace oficial que identifique el documento o una consulta textual.

#### Scenario: Documento concreto

- **WHEN** el visitante introduce un identificador BOE o pega un enlace oficial con su identificador
- **THEN** se abre la ficha correspondiente y, si falta informe, se ofrece el acceso al BOE según el flujo existente

#### Scenario: Consulta por palabras

- **WHEN** el visitante escribe palabras clave
- **THEN** se abre el historial con el texto de búsqueda aplicado

### Requirement: Filtros con datos de publicación

El historial SHALL ofrecer filtros compartibles por organismo y por intervalo de fecha de publicación oficial. Los informes sin metadatos para el criterio aplicado siguen accesibles en el historial general.

#### Scenario: Apertura de un filtro compartido

- **WHEN** el visitante abre una búsqueda con filtros de fecha y organismo
- **THEN** el historial muestra las disposiciones con metadatos oficiales que encajan en ambos criterios

### Requirement: Carga bajo demanda

La portada SHALL solicitar los datos del catálogo aparte del código de la aplicación. Los informes completos y las visualizaciones SHALL cargarse cuando se usan sus rutas o sus operaciones explícitas de exportación.

#### Scenario: Primera visita y apertura de informe

- **WHEN** un visitante abre la portada y después navega a una ficha publicada
- **THEN** la portada puede mostrar destacados sin descargar el análisis completo de todos los registros
- **AND** la ficha carga el informe seleccionado y mantiene el acceso público sin credenciales
