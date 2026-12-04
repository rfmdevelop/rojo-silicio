# Plan de implementación — Tienda de Computadoras Personalizadas

**Etapa del proceso:** 5. Generación incremental (ver [PROCESO.md](PROCESO.md))
**Documentos de referencia:** [REQUERIMIENTOS.md](REQUERIMIENTOS.md) (prevalece) · [ARQUITECTURA.md](ARQUITECTURA.md) · [MODELADO_DATOS.md](MODELADO_DATOS.md) · [PROTOTIPADO_VISUAL.md](PROTOTIPADO_VISUAL.md) · [IDENTIDAD_VISUAL.md](IDENTIDAD_VISUAL.md)

## 1. Cómo se ejecuta este plan

- **Una fase = una solicitud a la IA.** Cada fase termina con la app funcionando y las pruebas de dominio en verde (`npm test`). No se empieza otra fase con la anterior en rojo.
- **Todo el código lo genera la IA** (RT-04). Cada solicitud se registra en `PROMPTS.md` (entregable 4): fecha, fase, prompt y resultado.
- **Plantilla de prompt por fase:**
  > Implementa la **Fase N** de PLAN_IMPLEMENTACION.md. Respeta ARQUITECTURA.md (capas, convenciones, idioma del código en inglés y mensajes al usuario en español) y MODELADO_DATOS.md (nombres de campos). Genera solo lo listado en «Entregables» de la fase, con las pruebas indicadas. No toques archivos fuera de la fase.
- **Fuente de verdad ante dudas:** REQUERIMIENTOS → MODELADO_DATOS (nombres y formas) → ARQUITECTURA (estructura) → PROTOTIPADO (pantallas) → IDENTIDAD (estilos).
- **Datos:** `data/*.json` ya existen y no se modifican salvo corrección de errores.

## 2. Resumen de fases

| Fase | Contenido | Req. principales | Depende de |
| ---- | --------- | ---------------- | ---------- |
| 0 | Preparación: `vendor/`, `package.json`, fallback, `PROMPTS.md` | RT-09 | — |
| 1 | Esqueleto, tokens CSS, router, vistas vacías, error de carga | RT-06..08, RUI-05 | 0 |
| 2 | Infraestructura de datos y almacenamiento versionado | RT-02, RT-03, RNF-05 | 1 |
| 3 | Catálogo: dinero, precios, stock, búsqueda y filtros | RF-01..13, RUI-01 | 2 |
| 4 | Detalle de producto | RF-14..16 | 3 |
| 5 | Carrito de productos sueltos y contador | RF-28..30, RF-33..36 | 4 |
| 6 | Promociones y envío | RF-31, RF-32, §4 | 5 |
| 7 | Motor de compatibilidad y configurador | RF-17..23, RUI-04, 07, 09, 11 | 3 |
| 8 | Guardar, cargar y comparar configuraciones | RF-24, RF-25 | 7 |
| 9 | Cotizaciones | RF-26, RUI-08 | 8 |
| 10 | Paquetes en el carrito | RF-27, RF-28, RF-29, RF-34 | 6, 7 |
| 11 | Checkout, compra simulada e historial | RF-37..42, RUI-03 | 10 |
| 12 | Responsive, accesibilidad y modo oscuro | RNF-01..04, RUI-06, RF-OP-03 | 11 |
| 13 | Mejoras opcionales: presets y lista de deseos | RF-OP-01, RF-OP-02, RUI-02 | 11 |
| 14 | Pruebas, auditoría y optimización | Etapas 6 y 7 | 13 |
| 15 | Documentación y despliegue | Etapa 8, entregables 3 y 4 | 14 |

Las fases 7 a 9 solo dependen del catálogo y pueden hacerse antes de 5 y 6 si se prefiere llegar antes al configurador; el orden mostrado sigue ARQUITECTURA §14.

## 3. Fases

### Fase 0 — Preparación

**Entregables**
- `vendor/sweetalert2/` y `vendor/sortablejs/`: archivo minificado, licencia y versión fija (RT-09). Es la única fase con descargas manuales.
- `package.json` con `"type": "module"` y los scripts `start`, `test` y `lint` (ARQUITECTURA §12).
- `assets/img/fallback-product.svg` (RF-07).
- `PROMPTS.md` con la plantilla de registro.

**Hecho cuando:** los archivos de `vendor/` abren desde un servidor estático y `npm test` corre (aunque sin pruebas).

### Fase 1 — Esqueleto

**Entregables**
- `index.html` (shell, CSP, carga de `vendor/` y `src/main.js`), CSS de tokens y base según IDENTIDAD §10.
- `src/main.js`, `shared/routes.js`, `shared/storage-keys.js`.
- `presentation/router.js` (hash, parámetros, foco al `<h1>`, scroll), `app.js`, `store.js`.
- Vistas vacías de las 11 rutas, `not-found-view` y `error-view` con «Reintentar».
- `lib/html.js` (escape automático), `lib/dom.js`, `lib/format.js` (`Bs 1.234,50`), `lib/notify.js` y `components/toast.js` sobre SweetAlert2 (RUI-10).

**Pruebas:** `format` (moneda y fechas) en dominio o `shared`.
**Hecho cuando:** cada ruta de RT-07 carga su vista vacía, «Atrás» funciona y una ruta desconocida muestra «No encontrada».

### Fase 2 — Infraestructura de datos

**Entregables**
- `json-catalog-repository.js`: carga en paralelo los 6 JSON, valida la forma mínima (MODELADO §4.7) y lanza `DataLoadError` con el nombre del archivo (RT-08).
- `versioned-storage.js` con sobre `{ version, data }`, reinicio ante datos corruptos y manejo de `QuotaExceededError` (RNF-05).
- Repositorios de `cart`, `builds`, `quotes`, `orders`, `stock` y preferencias; `system-clock.js`.
- `application/ports.js` y `load-catalog.js`; arranque completo en `main.js` (ARQUITECTURA §7.1).

**Pruebas:** almacenamiento versionado (corrupto, versión distinta, vacío); validación del catálogo (id duplicado, categoría inexistente, < 30 productos).
**Hecho cuando:** renombrar un JSON provoca el mensaje de error con «Reintentar» y al corregirlo la app carga.

### Fase 3 — Catálogo

**Entregables**
- Dominio: `money.js` (centavos), `pricing.js` (precio con descuento), `stock.js`, `catalog-query.js`.
- Casos de uso `search-products.js`.
- `catalog-view`, `product-card`, `filter-panel`, `sort-select`, `price-range`, `stock-badge`, `tag-badge`, `empty-state`.
- Búsqueda con *debounce* de 150 ms, filtros en la URL (`?cat=gpu&q=rtx`), contador «Mostrando X de N», selector cuadrícula/lista (`?vista=lista`), imagen de respaldo.

**Pruebas:** `pricing` (descuento y redondeo), `stock` (efectivo y estados), `catalog-query` (búsqueda, combinación de filtros, orden y conteos por faceta).
**Hecho cuando:** se cumplen RF-01 a RF-13 y los dos productos agotados no se pueden agregar.

### Fase 4 — Detalle de producto

**Entregables:** `get-product-detail.js`, `product-view`, `quantity-input`; tabla de `specs`, datos de `compat` legibles (RF-16), cantidad limitada por el stock efectivo.
**Hecho cuando:** `#/producto/:id` tiene URL propia, un id inexistente da «No encontrada» y el botón agregar respeta el stock.

### Fase 5 — Carrito de productos sueltos

**Entregables**
- Dominio `cart.js` (agregar, cambiar cantidad, quitar, líneas no disponibles) y casos de uso `add-product`, `change-quantity`, `remove-line`.
- `cart-view`, `cart-line`, contador del encabezado con animación, «Deshacer» al quitar o vaciar (6 s), «Continuar comprando».
- Persistencia en `cart` con ids y cantidades únicamente (RF-33).

**Pruebas:** `cart` (límite de stock, agregar repetido, línea sin stock).
**Hecho cuando:** el carrito sobrevive a recargar y refleja precios y stock vigentes del catálogo.

### Fase 6 — Promociones y envío

**Entregables:** `promotion.js` (existe, vigente, mínimo, con la causa del rechazo), totales en `pricing.js` (subtotal, descuentos de producto, código, envío, total ≥ 0), `apply-promo-code.js`, `get-cart-summary.js`, `totals-box`, `promo-form`, barra de envío gratis.
**Regla de envío:** gratis si (subtotal con descuentos de producto − código) ≥ `shipping.freeFrom` (REQUERIMIENTOS §4.3).

**Pruebas:** `promotion` (los 5 códigos: vigente, `BLACKFRIDAY` vencido, `NAVIDAD2027` no vigente, mínimo no alcanzado, mayúsculas/minúsculas) y `pricing` (porcentual, fijo, total nunca negativo, umbral de envío antes y después del código).
**Hecho cuando:** cada rechazo muestra su causa y los totales coinciden con las fórmulas de MODELADO §10.4.

### Fase 7 — Compatibilidad y configurador

**Entregables**
- Dominio: `compatibility/rules.js` (13 reglas, una función por `type`: `equals`, `lte`, `includes`, `countLte`, `power`), `compatibility/engine.js`, `build.js` (ranuras, `optionalWhen`, `storage` múltiple, consumo, presupuesto 90 %).
- Casos de uso: `get-step-options`, `select-component`.
- `configurator-view`, `config-stepper`, `component-option`, `build-summary`, `budget-bar`, medidor de potencia.
- **Arrastrar y soltar (RUI-11):** `build-dropzone.js` con SortableJS; alternativa por clic y teclado; mismas validaciones.
- Cambio de un componente previo marca los dependientes como inválidos (RF-21); opciones deshabilitadas con causa, nunca ocultas (RUI-09); presupuesto opcional (RUI-04); «Omitir» solo si el procesador lo permite (RUI-07).

**Pruebas:** `compatibility` (cada regla con caso válido e inválido, `psu-power` con margen del 20 %), `build` (obligatorios, opcionales por GPU integrada o cooler incluido, varias unidades de almacenamiento, estados del presupuesto).
**Hecho cuando:** se pueden armar los 3 presets sin errores y se bloquean combinaciones inválidas por clic **y** por arrastre.

### Fase 8 — Guardar, cargar y comparar

**Entregables:** `save-build`, `delete-build`, `compare-builds`, `build-comparison.js` (matriz con diferencias), menú «Cargar» con editar/eliminar y «Deshacer», `compare-view` para 2 a 3 configuraciones.
**Pruebas:** `build-comparison`.
**Hecho cuando:** guardar exige obligatorios, el nombre tiene 3–40 caracteres y `#/comparar?ids=a,b,c` resalta las diferencias.

### Fase 9 — Cotizaciones

**Entregables:** `quote.js`, `document-number.js` (`COT-AAAAMMDD-NNN`), `generate-quote.js`, `quote-view`, `print-quote.css` (siempre tema claro, RUI-08), `quote-html-exporter.js` (descarga HTML autónomo).
**Pruebas:** `document-number` (consecutivo por día), `quote` (vigencia de 7 días, precios congelados).
**Hecho cuando:** la cotización se imprime y se descarga, y no cambia si cambia el catálogo.

### Fase 10 — Paquetes en el carrito

**Entregables:** `add-build.js`, soporte de línea `build` en `cart.js` (copia de ids, RF-28), línea expandible, límite de stock sumando sueltos y paquetes (RF-29), línea no disponible si un componente se agota (RF-34).
**Pruebas:** `cart` con paquetes (mismo producto suelto y dentro de un paquete, `storage` con varias unidades, paquete con componente agotado).
**Hecho cuando:** «Agregar al carrito» del configurador crea un paquete cuyo precio es la suma de los precios con descuento.

### Fase 11 — Checkout y pedidos

**Entregables:** `checkout-validation.js` (RF-38), `order.js`, `place-order.js` (orden de MODELADO §10.7), `checkout-view` en dos columnas, `order-confirmation-view`, `orders-view`, `list-orders.js`, expansión de paquetes al descontar stock.
**Reglas:** con PayPal o QR no se piden datos de tarjeta (RUI-03); nada de tarjeta llega a LocalStorage (RF-39); «Comprar ahora» se deshabilita durante la simulación.
**Pruebas:** `checkout-validation` (correo, teléfono de 8 dígitos, tarjeta de 16, fecha futura, CVV de 3 o 4), `order` (snapshot y totales), stock tras la compra.
**Hecho cuando:** el flujo catálogo → carrito → checkout → confirmación descuenta stock y deja el pedido en el historial.

### Fase 12 — Responsive, accesibilidad y modo oscuro

**Entregables:** tres puntos de quiebre, filtros móviles en `<dialog>`, barra inferior móvil (RUI-06), modo oscuro con `data-theme` y preferencia guardada, foco visible, `aria-live`, `prefers-reduced-motion`, textos alternativos.
**Hecho cuando:** no hay scroll horizontal en móvil, todo se opera con teclado y el contraste cumple la tabla de IDENTIDAD §4.2.

### Fase 13 — Mejoras opcionales

**Entregables:** presets Gamer/Oficina/Diseño en el configurador (RF-OP-01), lista de deseos y `wishlist-view` (RF-OP-02, RUI-02).
**Hecho cuando:** cargar un preset rellena los pasos y se puede editar; el corazón de las tarjetas persiste favoritos.

### Fase 14 — Pruebas, auditoría y optimización

Corresponde a las etapas 6 y 7 de PROCESO.md.

- **Pruebas manuales:** recorrer los criterios de aceptación de REQUERIMIENTOS §10 y la matriz de §4.
- **Revisión de código** con el agente `code-reviewer`; revisión de seguridad (XSS por `innerHTML`, datos de tarjeta, CSP).
- **Rendimiento:** carga inicial < 3 s y filtrado instantáneo (RNF-02); revisar el peso de imágenes externas y el tamaño de archivos (< ~250 líneas por archivo).
- **Cobertura:** al menos una prueba por regla de §4, §5 y RF-38.

### Fase 15 — Documentación y despliegue

**Entregables:** `README.md` (cómo ejecutar con `npx serve`), `PROMPTS.md` completo, publicación en un hosting estático, verificación en Chrome, Firefox, Edge y Safari (RNF-04).

## 4. Matriz de pruebas manuales por flujo

| Flujo | Qué se verifica |
| ----- | --------------- |
| Compra simple | Agregar → cambiar cantidad → código `BIENVENIDO10` → checkout → pedido → historial. |
| Stock | Producto agotado (`mb-005`, `per-004`) no se agrega; no se supera el stock sumando sueltos y paquetes. |
| Promociones | `BLACKFRIDAY` (vencido), `NAVIDAD2027` (no vigente), `ARMATUPC` sin mínimo. |
| Envío | Total cerca de Bs 2.000 antes y después del código. |
| Configurador | Incompatibilidad por socket, RAM, GPU larga, fuente corta; cambio de procesador con dependientes; GPU y cooler omitidos; 2 unidades de almacenamiento. |
| Arrastrar y soltar | Opción válida, inválida y agotada; quitar arrastrando; alternativa por teclado; táctil. |
| Persistencia | Recargar con carrito, configuraciones y pedidos; LocalStorage corrupto. |
| Errores | JSON ausente o mal formado; imagen rota. |

## 5. Riesgos y mitigaciones

| Riesgo | Mitigación |
| ------ | ---------- |
| Imágenes de Wikimedia pueden limitar peticiones (429) | `onerror` hacia `fallback-product.svg`, `loading="lazy"` y `referrerpolicy="no-referrer"`. |
| La IA mezcla capas o modifica archivos de otras fases | Prompt acotado por fase, revisión del diff y regla de dependencias de ARQUITECTURA §6. |
| Redondeo de dinero | Todo en centavos enteros; pruebas de `money` y `pricing`. |
| Arrastrar y soltar poco accesible o no funcional en táctil | SortableJS con alternativa por clic y teclado (RUI-11). |
| Archivos grandes generados de golpe | Límite de ~250 líneas por archivo; dividir ante cualquier exceso. |
| Datos de pago expuestos | Prueba que verifica que `orders` no contiene datos de tarjeta. |

## 6. Definición de terminado

- Todos los criterios de aceptación de REQUERIMIENTOS §10 marcados.
- `npm test` en verde y `npm run lint` sin errores.
- `PROMPTS.md` con un registro por fase.
- Ejecutable con `npx serve` sin pasos adicionales.
