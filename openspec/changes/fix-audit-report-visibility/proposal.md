# Proposal

## Why

La compilación de Vite incorpora los informes de `audited_reports/`, pero una comprobación en tiempo de ejecución hace que el navegador los descarte. Un informe publicado puede acabar en una pantalla vacía, y las copias en Supabase o en el navegador hacen que el historial dependa de dónde se consulte.

## What Changes

- Recuperar los informes incluidos en la web para consultarlos desde el historial y los enlaces directos, sin pedir credenciales de Gemini.
- Usar los archivos JSON de `audited_reports/` como única fuente del historial publicado. Retirar la integración con Supabase y el historial persistido en el navegador.
- Guardar en archivos los informes nuevos e importados mediante el proceso programado o las herramientas locales. En GitHub Pages, permitir visualizar y descargar como JSON los análisis manuales e indicar cómo incorporarlos al historial.
- Mostrar un estado visible y una acción pertinente cuando el documento todavía no tenga auditoría. Mantener el mensaje y la opción de reintento si falla la generación.
- Asociar cada resultado al identificador de la ruta para que al cambiar de documento se muestre el informe correspondiente.
- Mostrar en la portada hasta tres auditorías publicadas, combinando el informe más reciente con alertas recientes de baja transparencia. Completar la selección con los informes más recientes disponibles cuando falten alertas.
- Verificar la carga en una compilación de producción sin configuración de Supabase y con un navegador sin datos guardados.

## Capabilities

### New Capabilities

- `audit-report-access` cubre la publicación, el descubrimiento en portada y la consulta de informes guardados como archivos, además del detalle cuando faltan o se están generando.

### Modified Capabilities

## Impact

El cambio afecta al servicio de historial, los destacados de portada, la generación y el guardado manual, la importación y exportación de JSON, y los textos en español e inglés. La retirada incluye el cliente npm de Supabase, las variables de Vite y las referencias del despliegue. Los informes publicados seguirán disponibles mediante las rutas de detalle actuales.
