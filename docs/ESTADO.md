# Estado del proyecto

Foto del proyecto al **4 de diciembre de 2026**: qué está hecho, qué se verificó, qué no, y qué decisiones siguen abiertas. Quien reciba el proyecto debe leer esto antes de decidir qué tocar. Actualízalo cuando algo cambie.

Sitio publicado: https://rfmdevelop.github.io/rojo-silicio/ · Repositorio: `rfmdevelop/rojo-silicio` (rama `main`).

## 1. Qué está hecho

Las fases 0 a 15 de [PLAN_IMPLEMENTACION.md](PLAN_IMPLEMENTACION.md) están terminadas: catálogo, detalle, configurador con compatibilidad, configuraciones guardadas y comparación, cotizaciones, carrito (productos y paquetes), código promocional, checkout simulado, pedidos, lista de deseos, plantillas, modo oscuro y publicación.

Estado de las comprobaciones automáticas al escribir este documento:

| Comprobación | Resultado |
| ------------ | --------- |
| `npm test` | 485 pruebas, 485 correctas |
| `npm run lint` | Sin errores |
| Despliegue en GitHub Pages | Correcto; el sitio responde 200 y muestra 12 de 40 productos en la primera página |

## 2. Qué se verificó y cómo

- **Navegador**: solo **Chrome** (modo sin interfaz, con capturas y scripts). Se revisaron las 11 rutas en 8 anchos de pantalla, en modo claro y oscuro, sin desbordes.
- **Flujos probados por script**: corazones de deseos y su persistencia, lista de deseos con deshacer, plantillas que llenan los 8 pasos, guardar/abrir/borrar configuraciones, carreras entre vistas (navegar mientras una vista carga).
- **Rendimiento**: primer pintado del catálogo en unos 90 ms en local; 162 peticiones y 3,3 MB en la primera carga (la mayor parte son imágenes).
- **Sitio publicado**: los recursos de `data/`, `vendor/`, `css/`, `src/` y `assets/` responden bien bajo la subruta `/rojo-silicio/`.

## 3. Qué NO se verificó

| Pendiente | Detalle |
| --------- | ------- |
| Firefox, Edge y Safari | RNF-04 los exige. Solo se probó Chrome. Puntos a mirar primero: `@layer` y `@import … layer()` en versiones antiguas, y arrastrar y soltar en Safari |
| Dispositivos y teclado reales | No se probó en un teléfono ni con lector de pantalla. La prueba de teclado fue por script |
| Impresión de cotizaciones | La hoja de impresión (`css/print-quote.css`) no se revisó en papel ni en «Guardar como PDF» |
| Lista de comprobación de REQUERIMIENTOS §10 | Ningún punto está marcado. No se recorrió a mano |
| Matriz manual de PLAN §4 | No se recorrió |
| Carga con red real | Las medidas fueron en local. Las imágenes de Wikimedia y las fuentes de Google dependen de la red |
| Datos corruptos en un navegador real | La reinicialización está cubierta por pruebas unitarias; no consta que se haya forzado en un navegador |

## 4. Decisiones abiertas

Cada una necesita una decisión de una persona antes de cambiar el código o los documentos.

1. **Importes de pedidos en Bs decimales o en céntimos.** `src/domain/order.js` guarda los importes en Bs decimales. REQUERIMIENTOS pide trabajar en céntimos para calcular, y MODELADO_DATOS permite Bs. Hoy funciona, pero mezcla dos representaciones. Si se cambia a céntimos hay que migrar los pedidos ya guardados (ver [GUIA_DESARROLLO.md](GUIA_DESARROLLO.md), receta 7, que además explica por qué hoy no hay migración).
2. **Tamaño de archivos.** `src/main.js` (331 líneas, raíz de composición) y `src/presentation/views/catalog-view.js` (250) están en o sobre la guía de unas 250 líneas. Opciones: dejarlos, o dividir `main.js` en módulos de composición por área.
3. **Códigos promocionales.** MODELADO_DATOS §1 dice 6 códigos; `data/promotions.json` tiene 5. Hay que decidir si se agrega el sexto o se corrige el documento. No se tocó ninguno de los dos.

## 5. Deuda técnica y límites conocidos

- **Lint en el CI.** `.github/workflows/pages.yml` corre `npm ci`, `npm run lint` y `npm test` antes de desplegar. Un error de lint frena la publicación.
- **No hay reglas de rama ni de pull request.** Un push a `main` publica el sitio de inmediato.
- **No hay pruebas en navegador.** Las vistas se verifican por componentes y a mano; no hay pruebas de extremo a extremo.
- **Sin migraciones de LocalStorage.** El soporte existe en `versioned-storage.js`, pero los repositorios no lo usan; un cambio de versión reinicia los datos (ver receta 7).
- **Dependencias externas en tiempo de ejecución.** Las fuentes vienen de Google Fonts y las fotos de productos de Wikimedia. Si fallan, la fuente cae a una del sistema y la foto a `assets/img/fallback-product.svg`.
- **Sin licencia** (`LICENSE`) en el repositorio.
- **`vendor/`**: SweetAlert2 y SortableJS están copiados a mano. No hay registro de la versión exacta ni de dónde se descargaron.
- **Herramientas del repositorio**: faltan `.editorconfig`, formateador y bot de actualizaciones.

## 6. Documentación pendiente

- [PROMPTS.md](PROMPTS.md) empieza en la fase 0. De las etapas 1 a 4 de [PROCESO.md](PROCESO.md) solo se recuperaron tres mensajes del historial de la herramienta (sección «registro parcial»); el resto de los prompts de análisis, arquitectura y modelado no se conserva.
- Los contratos de [DATOS.md](DATOS.md) y las tablas de [REFERENCIA.md](REFERENCIA.md) se escribieron a mano leyendo el código; no hay prueba que avise si se desactualizan. No hay esquemas JSON formales.

## 7. Incidentes que conviene recordar

- **Primer despliegue fallido (404).** GitHub Pages no estaba activado en el repositorio. Se activó con `gh api -X POST repos/rfmdevelop/rojo-silicio/pages -f build_type=workflow` y se relanzó el flujo. Si se crea un repositorio nuevo, hay que repetirlo (o activar Pages en *Settings → Pages → Source: GitHub Actions*).
- **El encabezado se desbordaba entre 641 y 800 px** al agregar el corazón de deseos. Se arregló reduciendo el logo y el ancho mínimo del buscador en ese rango. Si agregas más elementos al encabezado, vuelve a revisar esos anchos.
- **Vistas que terminaban después de salir de la página.** Provocaba textos en la vista equivocada y compras confirmadas tras abandonar el checkout. Se arregló con un contenedor por render y una bandera `destroyed`. Es la trampa más fácil de repetir al escribir una vista nueva.
