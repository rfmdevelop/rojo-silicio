# Referencia de módulos

Qué hace cada pieza de `src/`, qué recibe y qué devuelve. Sirve para encontrar rápido lo que ya existe antes de escribir algo nuevo. La fuente es el código (JSDoc de cada archivo); si una fila no coincide con él, **gana el código** y hay que corregir esta tabla.

Para saber cómo se conectan las capas, ver [ARQUITECTURA.md](ARQUITECTURA.md). Para los pasos de un cambio, ver [GUIA_DESARROLLO.md](GUIA_DESARROLLO.md).

Notas generales:

- Un **caso de uso** se crea con `makeNombre({ dependencias })` y devuelve la función que se llama. Todos se crean en `src/main.js`.
- Los resultados con `ok` usan `reason` para decir por qué falló. La interfaz traduce `reason` a un mensaje; los textos en español salen de `main.js`, de las vistas o, en algunos casos, de `message`.
- Importes: en **céntimos** (`...Cents`). Los JSON traen Bs.
- Los puertos (`Product`, `CartRepository`, …) están descritos en `src/application/ports.js`.

---

## 1. Casos de uso (`src/application/`)

### Catálogo

| Fábrica | Función | Recibe | Devuelve |
| ------- | ------- | ------ | -------- |
| `makeLoadCatalog` | `loadCatalog()` | — | `{ products, categories, compatibilityRules, promotions, settings, presets }`. Rechaza con `DataLoadError` que nombra el archivo (RT-08) |
| `makeSearchProducts` | `searchProducts(params)` | `{ query, category, brands, minBs, maxBs, onlyAvailable, sort }` (todo opcional) | `{ items, matched, total, category, categories[], brands[], bounds, tags }`; `categories` y `brands` traen conteos que respetan los demás filtros |
| `makeGetProductDetail` | `getProductDetail(id)` | `id` | `{ item, tags }` o `null` si no existe |

### Configurador

| Fábrica | Función | Recibe | Devuelve |
| ------- | ------- | ------ | -------- |
| `makeBuilderContext` | `loadBuilderContext()` | — | Contexto con catálogo, reglas, ajustes y stock vendido. Lo comparten los demás casos del configurador |
| `makeGetStepOptions` | `getStepOptions(build, slot, { sort })` | Configuración, paso, orden (`precio-asc` por defecto) | `{ category, tags, constraints, optional, options[] }`. Cada opción: `{ item, state: 'selectable' \| 'selected' \| 'disabled', reasons[] }`. Nunca oculta una opción incompatible o agotada |
| `makeSelectComponent` | `selectComponent(build, slot, productId)` | Configuración, paso, producto | `{ ok: true, build }` o `{ ok: false, reasons[] }`. Rechaza otra categoría, agotado o incompatible. Clic y arrastre pasan por aquí |
| `makeGetBuildOverview` | `getBuildOverview(build, { budgetCents })` | Configuración y presupuesto | `{ rows[], totalCents, missing[], invalid[], issues[], power, budget, complete, anyChosen }`. `complete` indica si se puede guardar, cotizar o agregar al carrito |
| `makePresets` | `list()`, `apply(id)` | — / id de plantilla | `list` devuelve las plantillas. `apply` devuelve `{ ok: false }` o `{ ok: true, name, build, skipped[] }`; `skipped` lista los componentes rechazados con su motivo |
| — | `buildBlocker(context, build)` | Contexto y configuración | Mensaje en español de por qué no se puede guardar, cotizar ni comprar, o `null` |

### Configuraciones guardadas

| Fábrica | Función | Recibe | Devuelve |
| ------- | ------- | ------ | -------- |
| `makeSaveBuild` | `saveBuild({ name, build, budgetCents, id })` | Nombre, configuración, presupuesto; `id` para actualizar | `{ ok: true, id, name, created }` o `{ ok: false, reason: 'name' \| 'incomplete', message }` |
| `makeListBuilds` | `listBuilds()` | — | Lista (más reciente primero) de `{ id, name, updatedAt, totalCents, unavailable }`. Usa precios de hoy |
| `makeOpenBuild` | `openBuild(id)` | `id` | `{ id, name, build, budgetCents, removed }`; los productos que ya no existen se quitan y `removed` los cuenta |
| `makeDeleteBuild` | `deleteBuild(id)` | `id` | El registro borrado, para «Deshacer» |
| `makeRestoreBuild` | `restoreBuild(record)` | Registro devuelto por `deleteBuild` | — |
| `makeCompareBuilds` | `compareSavedBuilds(ids)` | De 2 a 3 ids | `{ ok: false, reason: 'few', missingIds }` o `{ ok: true, columns, missingIds, … }` con la tabla de diferencias |

### Cotizaciones

| Fábrica | Función | Recibe | Devuelve |
| ------- | ------- | ------ | -------- |
| `makeGenerateQuote` | `generateQuote({ build, buildId, buildName })` | Configuración completa y compatible (no hace falta que esté guardada) | `{ ok: true, quoteNumber }` o `{ ok: false, message }` |
| `makeGetQuote` | `getQuote(quoteNumber)` | Folio | `{ quote, expired, pricesChanged }` o `null`. Nunca modifica la cotización |

### Carrito

| Fábrica | Función | Recibe | Devuelve |
| ------- | ------- | ------ | -------- |
| `makeCartContext` | `loadCartContext()` | — | Catálogo y stock vendido, con búsqueda por id |
| `makeAddProduct` | `addProductToCart(productId, qty)` | Producto y cantidad (1 por defecto) | `{ ok, added, reason: 'unknown' \| 'out' \| 'limit' \| null, name, inCart, count }`. Limita por stock efectivo |
| `makeAddBuild` | `addBuildToCart({ build, name, qty })` | Configuración | `{ ok, reason: 'blocked' \| 'out' \| 'limit' \| null, message, productName, added, name, count }`. Agrega un paquete (una línea con copia de los ids) |
| `makeChangeQuantity` | `changeQuantity(key, qty)` | Clave de línea (id de producto o de paquete) y cantidad | Nada. Ajusta al máximo que permite el stock contando las demás líneas |
| `makeRemoveLine` | `removeCartLine(productId)` | `productId` | `{ previous }` (líneas anteriores, para «Deshacer») |
| `makeClearCart` | `clearCart()` | — | `{ previous }` |
| `makeRestoreLines` | `restoreLines(lines)` | Líneas devueltas por los dos anteriores | — |
| `makeGetCart` | `getCart()` | — | `{ items[], count, subtotalCents, tags, canCheckout, blockedReason }`. Usa precios y stock actuales del catálogo, nunca del almacenamiento |
| `makeGetCartSummary` | `getCartSummary()` | — | Lo de `getCart` más `promo`, `totals` y `freeFromCents`. Un código guardado que ya no aplica se reporta con su causa y no da descuento |
| `makeApplyPromoCode` | `applyPromoCode(code)` | Código | `{ ok: true, promotion, replaced }` o `{ ok: false, reason: 'empty' \| 'unknown' \| 'expired' \| 'not-yet' \| 'minimum', … }`. Un código rechazado no se guarda |
| `makeRemovePromoCode` | `removePromoCode()` | — | — |
| `makeGetCartCount` | `getCartCount()` | — | Suma de cantidades (número del icono del carrito) |

### Pedidos

| Fábrica | Función | Recibe | Devuelve |
| ------- | ------- | ------ | -------- |
| `makePlaceOrder` | `placeOrder(form)` | Formulario de entrega y pago | `{ ok: true, orderNumber }` o `{ ok: false, reason: 'empty' \| 'cart' \| 'invalid' \| 'storage', message, errors }`. Revisa el carrito, valida, numera, guarda, descuenta stock y vacía el carrito; si una escritura falla, deshace las anteriores. Descarta los datos de tarjeta |
| `makeListOrders` | `listOrders()` | — | Pedidos, el más reciente primero |
| `makeGetOrder` | `getOrder(orderNumber)` | Folio | Pedido o `null` |

### Otros

| Fábrica | Función | Qué hace |
| ------- | ------- | -------- |
| `makeWishlist` | `ids()`, `toggle(id)`, `restore(id)`, `list()` | Lista de deseos. `toggle` devuelve `{ saved, ids }`. `list` quita los ids que ya no existen y devuelve `{ items, tags }`, el más reciente primero |
| `makeRestoreSavedState` | `restoreSavedState()` | Lee cada clave de LocalStorage al arrancar para detectar y reiniciar datos dañados |

---

## 2. Dominio (`src/domain/`)

Funciones puras. Cada archivo tiene su prueba en `tests/domain/`.

| Archivo | Responsabilidad |
| ------- | --------------- |
| `money.js` | `toCents`, `percentOf`, `sumCents`, `nonNegative` |
| `pricing.js` | Precio final con descuento, totales del carrito y envío |
| `promotion.js` | `checkPromotion`: valida un código (vigencia, mínimo) |
| `stock.js` | Stock efectivo (stock del JSON menos vendido) y estado de disponibilidad |
| `cart.js` | Líneas del carrito: agregar, quitar, cambiar cantidad, paquetes |
| `build.js` | Configuración: componentes por paso, faltantes, total, estimación de potencia y estado del presupuesto |
| `compatibility/rules.js`, `engine.js` | Evaluadores por tipo de regla y motor que aplica `data/compatibility.json` |
| `build-comparison.js` | Diferencias entre 2 y 3 configuraciones |
| `saved-build.js` | Registro guardado de una configuración y validación del nombre |
| `quote.js` | Cotización, vigencia, cambio de precios y conversión de una cotización a configuración |
| `order.js` | Instantánea del pedido y unidades vendidas |
| `checkout-validation.js` | Validación de entrega y pago |
| `catalog-query.js` | Búsqueda, filtros, orden y facetas |
| `catalog-validation.js` | Validación de productos y campos `compat` por categoría |
| `data-shape.js` | Forma esperada de los JSON de `data/` |
| `document-number.js`, `dates.js` | Folios `COT-` y `ORD-`, y fechas |
| `errors.js` | `DataLoadError`, `StorageError` |

---

## 3. Infraestructura (`src/infrastructure/`)

| Archivo | Implementa |
| ------- | ---------- |
| `http/json-catalog-repository.js` | `CatalogRepository`: lee `data/*.json` con `fetch` y los valida; error en español con el archivo que falló |
| `storage/versioned-storage.js` | Sobre `{ version, data }`, reinicio de claves dañadas, memoria si LocalStorage está bloqueado |
| `storage/make-repository.js` | `makeKeyAccess`: par `load`/`save` por clave; también `lastSequenceOf` para folios |
| `storage/cart-repository.js`, `build-repository.js`, `quote-repository.js`, `order-repository.js`, `sold-stock-repository.js`, `preferences-repository.js` | Un repositorio por tipo de dato |
| `system-clock.js` | `Clock` con la hora del sistema |
| `export/quote-html-exporter.js` | Descarga la cotización como HTML |

---

## 4. Presentación (`src/presentation/`)

### Infraestructura de la interfaz

| Archivo | Responsabilidad |
| ------- | --------------- |
| `router.js`, `route-matcher.js` | Router por hash: destruye la vista anterior, crea un `.view-root` por render, enfoca el `h1`, restaura el scroll |
| `app.js` | Encabezado, contadores (carrito y deseos), buscador y navegación activa |
| `store.js` | Estado mínimo (`cartCount`, `wishCount`) con suscripciones |
| `theme.js` | Modo claro/oscuro: respeta el sistema y recuerda la elección |
| `builder-draft.js` | Borrador del configurador que sobrevive al cambio de pantalla |
| `catalog-url.js` | Pasa entre el estado de filtros y la URL del catálogo |
| `lib/html.js` | Plantilla `html` (escapa), `raw`, `escapeHtml` |
| `lib/dom.js` | `render`, `delegate`, `focusHeading`, `announce`, `installImageFallback`, `debounce` |
| `lib/format.js` | `formatBs` (`Bs 1.234,50`), fechas, vatios y milímetros |
| `lib/notify.js` | Envoltura de SweetAlert2: `toast`, `confirm`, `errorDialog`, `askName`, `askAmount` |
| `lib/icons.js` | Iconos en línea |
| `lib/payment-labels.js`, `lib/quote-document.js` | Etiquetas de pago y documento HTML de la cotización |

### Vistas (`views/`)

| Vista | Ruta | Notas |
| ----- | ---- | ----- |
| `catalog-view.js` (+ `catalog-markup.js`) | `#/catalogo` | Búsqueda, filtros, orden, cuadrícula o lista; carga de 12 en 12 (`PAGE_SIZE`) |
| `product-view.js` (+ `product-markup.js`) | `#/producto/:id` | Detalle, especificaciones, agregar al carrito |
| `configurator-view.js` (+ `configurator-markup.js`, `configurator-flows.js`) | `#/configurador`, `#/configurador/:buildId` | `-flows` agrupa guardar, abrir, borrar, plantillas y nueva |
| `compare-view.js` | `#/comparar` | De 2 a 3 configuraciones |
| `quote-view.js` | `#/cotizacion/:quoteNumber` | Imprimir, descargar, agregar al carrito |
| `cart-view.js` | `#/carrito` | Cola de promesas para los botones + y − |
| `checkout-view.js` | `#/checkout` | Formulario y simulación de pago |
| `order-confirmation-view.js` | `#/pedido/:orderNumber` | Confirmación |
| `orders-view.js` | `#/pedidos` | Historial |
| `wishlist-view.js` | `#/deseos` | Lista con «Deshacer» y manejo del foco |
| `error-view.js`, `not-found-view.js` | — | Error con «Reintentar» y página no encontrada |

### Componentes (`components/`)

Casi todos son funciones que devuelven HTML seguro (`html\`…\``) y no tienen lógica de negocio. Las excepciones son `build-dropzone` (monta arrastrar y soltar) y `toast`.

| Grupo | Componentes |
| ----- | ----------- |
| Catálogo | `product-card`, `filter-panel`, `price-range`, `sort-select`, `stock-badge`, `tag-badge`, `product-summary` (`keySpecs`), `wish-button` |
| Configurador | `config-stepper`, `component-option` (y `skipOption`), `build-summary`, `build-dropzone` (arrastrar y soltar con SortableJS), `power-meter`, `budget-bar`, `presets-picker`, `saved-builds`, `compat-facts` |
| Comparación y cotización | `comparison-table`, `quote-sheet` |
| Carrito y compra | `cart-line`, `quantity-input`, `promo-form` (`promoMessage`), `totals-box`, `checkout-form`, `order-items` (y `orderTotals`) |
| Comunes | `breadcrumbs`, `empty-state`, `toast` (atajos `toastSuccess`, `toastInfo`, `toastWarning`, `toastError` y `toastUndo` sobre `lib/notify.js`; este no devuelve HTML) |

---

## 5. Compartido (`src/shared/`)

| Archivo | Contenido |
| ------- | --------- |
| `routes.js` | `ROUTES` (patrones) y `buildHref(patrón, params, query)`; siempre úsalo para armar enlaces |
| `storage-keys.js` | `STORAGE_KEYS` y `STORAGE_VERSION` |

`src/theme-init.js` es un script clásico (no módulo) que aplica el tema antes del primer pintado para evitar el parpadeo.
