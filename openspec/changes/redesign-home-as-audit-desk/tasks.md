# Tasks

## 1. Cabecera y apertura

- [x] 1.1 Aplicar la paleta de papel y tinta, las jerarquías tipográficas y la firma Radar BOE a la ruta `/` y a su cabecera. Comprobar que los enlaces de navegación, idioma y sesión funcionan con teclado y desde el menú móvil.
- [x] 1.2 Situar el propósito, el buscador con etiqueta visible y «Explorar el archivo» en el primer bloque. Comprobar en castellano e inglés que palabras clave, identificadores y enlaces oficiales siguen los destinos existentes. Ejecutar `bun test services/__tests__/auditSearch.test.ts`.

## 2. Destacados y caminos de exploración

- [x] 2.1 Dar a la auditoría más reciente el espacio contiguo en escritorio y el siguiente bloque en móvil. Mostrar el resto de destacados en filas con extracto, referencia, fecha de auditoría, puntuación orientativa y acceso público. Comprobar el orden y la ausencia de duplicados con uno y varios informes, y ejecutar `bun test services/__tests__/auditReportService.test.ts`.
- [x] 2.2 Incorporar los estados de carga, catálogo vacío, fallo y reintento de los destacados. Comprobar que la búsqueda sigue operativa ante un fallo y que el sumario muestra su estado de forma independiente.
- [x] 2.3 Reunir los enlaces temáticos y los tres tramos de transparencia, omitiendo los recuentos mientras el catálogo esté indisponible. Abrir cada tema y comprobar su acceso al RSS. Abrir cada tramo y verificar los límites en el archivo y su URL.

## 3. Sumario y metodología

- [x] 3.1 Presentar el sumario con filas, dos fechas claramente rotuladas, filtro propio y paginación. Comprobar que cada fila permite abrir el documento oficial y la ruta de Radar BOE correspondiente. Verificar edición guardada, indisponibilidad inicial, reintento y búsqueda sin coincidencias. Ejecutar `bun test services/__tests__/boeService.test.ts components/Pagination.test.tsx`.
- [x] 3.2 Integrar la explicación del análisis asistido por IA y las acciones secundarias de compartir y seguir por RSS. Comprobar que el significado de la puntuación y el origen de los documentos se entienden en las dos versiones de la portada.

## 4. Integración

- [ ] 4.1 Recorrer la portada con teclado y en ventanas de 320 y 1440 píxeles. Comprobar orden de lectura, contraste, foco visible, títulos largos y acceso a una ficha y a un historial filtrado sin credenciales.
- [ ] 4.2 Ejecutar `bun test` y `npm run build`. Comprobar en la previsualización del build los enlaces directos al archivo y a una ficha publicada, y verificar en la red que la portada solicita el catálogo sin descargar el archivo de informes completos ni las visualizaciones.
