# Tasks

## 1. Historial y guardado por archivos

- [x] 1.1 Sustituir `services/supabaseService.ts` por un cargador de archivos compatible con Vite y Bun. Retirar el historial persistido en el navegador y elegir un informe válido por identificador según su fecha. Verificar la selección con archivos duplicados y comprobar que historial, metadatos e índices usan el informe elegido.
- [x] 1.2 Adaptar la generación manual, la importación y el registro de tuits que llamaban a `saveAuditToDB`. Usar el flujo local para escribir informes e índices y conservar la descarga en la web pública. Probar con respuestas simuladas el guardado correcto, el aviso cuando falla y el tratamiento de los formatos de importación existentes, sin enviar tuits reales.
- [x] 1.3 Retirar la dependencia npm de Supabase, actualizar los archivos de bloqueo que correspondan, suprimir las referencias de Vite y CI y actualizar los textos y la documentación operativa. Confirmar que una instalación limpia y la compilación funcionan sin el cliente ni variables de Supabase.

## 2. Detalle de auditoría

- [x] 2.1 En `App.tsx` y `components/AuditTrigger.tsx`, resolver el informe guardado desde el identificador de la ruta y asociar a ese identificador la petición de generación. Probar que abrir un informe guardado no invoca Gemini y que una respuesta tardía del documento anterior no modifica el detalle activo.
- [x] 2.2 Añadir el estado de informe ausente y sus acciones en español e inglés, reutilizar el formulario de credenciales y conservar el indicador de generación y el reintento. Probar que cerrar el formulario mantiene el aviso, que guardar la clave dispara como máximo una petición y que se puede descargar el análisis generado en producción sin anunciarlo como publicado. Simular Gemini en estas pruebas.

## 3. Auditorías destacadas en portada

- [x] 3.1 Sustituir en `App.tsx` la selección de menor transparencia de todo el archivo por la selección de destacados del diseño. Probar la inclusión del informe más reciente, la prioridad de alertas dentro del período y el relleno por fecha cuando hay pocos informes críticos. Verificar que se devuelven hasta tres identificadores distintos.
- [x] 3.2 Adaptar las tarjetas y los textos de portada en español e inglés. Verificar que cada tarjeta abre su informe guardado, que el bloque sigue visible si falla la consulta del radar del BOE y que un archivo vacío muestra el aviso correspondiente.

## 4. Verificación de producción

- [x] 4.1 Ejecutar `bun test`, `npm run sitemap` y `npm run build` con Node 22 para los comandos de npm. Servir `dist` con `npm run preview` y, en un navegador sin almacenamiento previo ni clave, buscar `BOE-A-2026-9976` en el historial y abrirlo desde ambas rutas de detalle. Comprobar que aparece el texto de `report.analisis_critico` y que no hay peticiones a Supabase ni a Gemini.
- [x] 4.2 En esa misma compilación, abrir un identificador que solo tenga una copia en el historial antiguo del navegador. Verificar que aparece el aviso con el enlace al BOE y que cerrar el formulario deja el aviso visible. Navegar después a un informe incluido y confirmar que se muestra su propio análisis.
- [x] 4.3 Abrir la portada de la compilación con la consulta del radar del BOE bloqueada. Comprobar que los destacados proceden de informes incluidos y que al abrir una tarjeta aparece su análisis crítico.
