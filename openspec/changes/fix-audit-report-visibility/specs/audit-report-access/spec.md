# Spec Delta

## Purpose

Permitir que cualquier visitante encuentre análisis del BOE publicados, consulte su detalle y pueda seguir usando la pantalla mientras un informe se carga, se genera o todavía no está disponible.

## ADDED Requirements

### Requirement: Consulta de informes guardados

La web SHALL construir el historial público a partir de los informes JSON publicados con la web y mostrar el análisis del documento solicitado sin exigir inicio de sesión ni clave de Gemini.

#### Scenario: Informe distribuido con la web

- **GIVEN** un informe incluido en la compilación de producción y un navegador sin datos guardados
- **WHEN** un visitante abre el historial, el enlace `/audit/:boeId` o su alias `/a/:boeId`
- **THEN** puede encontrar el documento en el historial y leer su análisis crítico en el detalle
- **AND** la consulta no solicita credenciales ni inicia una generación

#### Scenario: Un documento tiene varios archivos de informe

- **WHEN** varios archivos válidos publicados corresponden al mismo identificador
- **THEN** se muestra una única entrada con el informe publicado de fecha más reciente

#### Scenario: Una copia anterior solo existe en el navegador

- **WHEN** un navegador conserva una auditoría de una versión anterior de la web que carece de archivo publicado
- **THEN** el documento no aparece en el historial público ni se presenta como auditoría publicada

### Requirement: Auditorías destacadas en la portada

La portada SHALL mostrar hasta tres informes publicados de documentos distintos cuando haya alguno disponible. La selección incluye el más reciente y da prioridad a alertas recientes de baja transparencia para las plazas restantes. Cada destacado enlaza al detalle del informe.

#### Scenario: Hay auditorías recientes de baja transparencia

- **GIVEN** un archivo con un informe reciente y varios informes críticos publicados
- **WHEN** un visitante abre la portada
- **THEN** ve el informe más reciente y hasta dos alertas del período de 30 días que termina en la fecha del informe más reciente, dando prioridad a la menor transparencia
- **AND** puede leer el título, la fecha de auditoría, su nivel de transparencia y una bandera roja o un extracto del resumen

#### Scenario: Faltan alertas recientes o hay pocos informes

- **WHEN** hay informes publicados pero faltan alertas recientes para completar la selección
- **THEN** las plazas disponibles se completan con los demás informes más recientes, hasta el máximo de tres o el número de informes disponibles
- **AND** que falle la consulta de las últimas publicaciones del BOE no impide ver esos destacados

#### Scenario: Todavía no hay informes publicados

- **WHEN** termina la carga sin informes publicados disponibles
- **THEN** la sección indica que aún no hay auditorías publicadas y no incluye artículos sin auditar entre los destacados

### Requirement: Incorporación de informes por archivo

El historial público SHALL incorporar las auditorías nuevas e importadas al publicar sus archivos JSON junto con la web.

#### Scenario: Guardado mediante el flujo local

- **WHEN** se guarda o importa un informe válido mediante las herramientas locales
- **THEN** el proceso crea o actualiza el archivo JSON correspondiente y lo incluye en el índice del siguiente despliegue

#### Scenario: Generación manual en la web estática

- **WHEN** Gemini genera un análisis manual en la web pública
- **THEN** el visitante puede leerlo y descargar el JSON mientras está visible
- **AND** el detalle indica que el informe se incorporará al historial público cuando se publique el archivo

### Requirement: Retirada de la dependencia de Supabase

La web SHALL cargar y mostrar el historial público sin requerir un servicio de base de datos remoto.

#### Scenario: Compilación y consulta sin Supabase

- **WHEN** se compila la web sin credenciales de Supabase y se abre el historial publicado
- **THEN** aparecen los informes del paquete y la aplicación no intenta realizar peticiones a Supabase

### Requirement: Estado visible del documento sin auditoría

La pantalla de detalle SHALL mostrar un estado comprensible hasta que haya un informe disponible para el documento solicitado.

#### Scenario: El historial se está cargando

- **WHEN** la web todavía está comprobando si existe un informe guardado
- **THEN** el detalle indica que se está consultando el historial

#### Scenario: Falta una credencial para generar el análisis

- **WHEN** termina la consulta, no hay informe guardado y falta la clave de Gemini
- **THEN** el detalle explica que el documento todavía no tiene auditoría y ofrece configurar la clave o abrir el documento oficial
- **AND** si el visitante cierra el formulario de credenciales, el estado y sus acciones siguen visibles

#### Scenario: Generación iniciada y fallo recuperable

- **WHEN** se genera el informe para el documento solicitado y la petición falla
- **THEN** el detalle pasa del indicador de generación a un mensaje de error con una acción para reintentar el mismo documento

### Requirement: Correspondencia con el documento abierto

La pantalla SHALL aplicar cada resultado, error o estado de generación al identificador del documento al que pertenece.

#### Scenario: Cambio de documento con una petición pendiente

- **GIVEN** una generación pendiente para el documento A
- **WHEN** el visitante abre el documento B antes de que termine la petición de A
- **THEN** el detalle presenta el informe o estado de B incluso si la petición de A termina después
