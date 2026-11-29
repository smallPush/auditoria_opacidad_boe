# Design

## Context

La ruta `/` vive en `App.tsx` y utiliza los estados del catálogo y del sumario. El catálogo aporta los extractos necesarios para los destacados. `getFeaturedAudits` elige la auditoría más reciente, prioriza hasta dos alertas recientes de baja transparencia y completa la selección con informes recientes si quedan huecos. El sumario tiene su propia consulta, fecha de edición y copia guardada.

## Goals / Non-Goals

**Goals**

- Usar el lenguaje visual de una publicación cívica independiente y dar la primera jerarquía a acciones y documentos.
- Conservar el acceso al archivo, a las fichas, a los temas, a los documentos oficiales y a las funciones existentes de la cabecera.

**Non-Goals**

- El rediseño de fichas, archivo, páginas temáticas y visualizaciones.
- Los cambios al método de análisis, al catálogo generado, al sumario o al proceso de publicación.

## Decisions

### Una portada de lectura

1. **Cabecera.** Firma tipográfica «Radar BOE», navegación en texto y acceso de sesión secundario. En la portada desaparece la identidad «Agent #0412». El acceso de idioma y el menú móvil siguen en la cabecera.
2. **Apertura.** Un titular, «Leer la letra pequeña del BOE», seguido de una frase que explica qué se encuentra en el sitio. Debajo van el buscador y el enlace «Explorar el archivo». El campo tiene una etiqueta visible que menciona palabras clave, identificador y enlace del BOE.
3. **Primera lectura.** El primer elemento de `getFeaturedAudits` ocupa la columna contigua a la apertura en escritorio. En móvil es el bloque inmediatamente siguiente. Muestra «Última auditoría publicada», el título de la disposición y un extracto del resumen ciudadano. Los otros destacados van en filas bajo la apertura y pueden usar la primera bandera roja como extracto, con el resumen como alternativa. Cada informe tiene un solo enlace principal a la ficha.
4. **Exploración.** Una franja «Explorar por tema» enlaza a las páginas de contratación, subvenciones, vivienda y sanidad. Los tres tramos de transparencia aparecen juntos bajo un rótulo común, con sus límites y recuentos cuando haya catálogo. El tramo inferior absorbe su acceso rápido duplicado. «Decretos» puede seguir como enlace textual al filtro existente, con una etiqueta localizada.
5. **Sumario y método.** «Último sumario oficial» encabeza una lista de disposiciones con organismo, título y referencia. El filtro de esa lista tiene un nombre distinto del buscador inicial. La paginación y el desplazamiento de la página permiten recorrer las entradas. Cada fila distingue «Ver en el BOE» de «Leer auditoría» o «Consultar disposición en Radar BOE», según la existencia de un informe. Al pie, «Cómo se analiza» reúne el método asistido por IA y las preguntas frecuentes pertinentes, con las acciones de compartir y RSS en posición secundaria.

### El gesto editorial nace de los documentos

Usar papel cálido (`#F6F1E7`), tinta (`#211D19`), filetes finos y rojo de corrección (`#9A2A25`) para subrayar «letra pequeña» y señalar resultados en el tramo inferior. Probar Georgia para titulares, la pila sans del sistema para lectura y controles y monospace para referencias BOE. Los títulos largos deben envolver. Aplicar color y texto a los avisos, con bordes, espacio y jerarquía tipográfica para distinguir secciones. Retirar de la portada las superficies de cristal, los degradados luminosos y las insignias decorativas.

### Reutilizar los recorridos y los datos

Mantener en `App.tsx` la carga del catálogo y del sumario. La portada reutiliza `resolveAuditSearch`, `getFeaturedAudits`, `topicPagePath` y `Pagination`. El orden de lectura se refleja en el DOM, con los estilos editoriales acotados a la portada y a su variante de cabecera. Los textos de interfaz se alojan en `translations.ts`; los títulos y extractos conservan su idioma de origen.

Mostrar la fecha de auditoría a partir de `timestamp` y la publicación oficial a partir de `publicationDate` si se decide mostrar ambos datos en un destacado. Omitir los metadatos opcionales ausentes. En el sumario, rotular por separado `publicationDate` y `fetchedAt`. Mantener independientes los estados de carga, vacío y error del catálogo y los del sumario. Sin un catálogo cargado, ofrecer enlaces a los tramos sin recuentos y usar una acción neutra hacia la ficha de cada disposición.

## Risks / Trade-offs

- El diseño asimétrico puede alterar el orden de lectura al estrechar la pantalla → Mantener un único orden en el DOM y comprobar teclado y móvil. Una columna en móvil, dos en escritorio.
- Los títulos oficiales y las traducciones largas pueden desbordar la apertura → Permitir ajuste de línea y revisar disposiciones con títulos extensos en ambos idiomas.
- El rojo puede sugerir una condena o una alerta oficial → Acompañar la puntuación con «Transparencia estimada» y aplicar el rojo semántico al tramo inferior en los resultados. Identificar los extractos de posibles alertas como parte del análisis de Radar BOE.
- El catálogo y el sumario pueden llegar en distinto orden → Mostrar los datos disponibles de cada fuente y su estado, sin presentar valores provisionales como recuentos.

## Migration Plan

El cambio puede salir con el despliegue habitual de Vite en GitHub Pages. Comprobar en el build los enlaces directos al archivo y a una ficha. Para revertir el rediseño basta con volver a desplegar la versión anterior del cliente.
