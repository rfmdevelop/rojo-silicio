# Arquitectura — Tienda de Computadoras Personalizadas

**Proyecto:** Ejercicio 2 — Aplicación web de comercio electrónico
**Etapa del proceso:** 2. Diseño de arquitectura
**Documentos relacionados:** [REQUERIMIENTOS.md](REQUERIMIENTOS.md) · [IDENTIDAD_VISUAL.md](IDENTIDAD_VISUAL.md) · [PROCESO.md](PROCESO.md)

Este documento define las tecnologías, la estructura de archivos, los componentes y sus responsabilidades **antes de generar código**. Toda solicitud de implementación a la IA debe respetar lo que aquí se establece.

---

## 1. Resumen

La aplicación es una **SPA (Single Page Application) sin backend**, escrita en JavaScript nativo con módulos ES, que se sirve con un servidor estático. Se organiza en **cuatro capas** siguiendo los principios de arquitectura limpia:

```
┌──────────────────────────────────────────────────────────┐
│  Presentación    vistas, componentes, router, estado UI  │
├──────────────────────────────────────────────────────────┤
│  Aplicación      casos de uso (agregar al carrito, ...)  │
├──────────────────────────────────────────────────────────┤
│  Dominio         reglas de negocio puras (precios,       │
│                  compatibilidad, stock, validaciones)    │
└──────────────────────────────────────────────────────────┘
          ▲ implementa los puertos
┌──────────────────────────────────────────────────────────┐
│  Infraestructura JSON (fetch), LocalStorage, reloj,      │
│                  exportación HTML                        │
└──────────────────────────────────────────────────────────┘
```

**Regla de dependencia:** las dependencias apuntan siempre hacia el dominio. El dominio no conoce el DOM, `fetch` ni `localStorage`; por eso se puede probar sin navegador.

---

## 2. Tecnologías

| Aspecto | Elección | Motivo |
| ------- | -------- | ------ |
| Lenguaje | **JavaScript ES2022** (módulos ES nativos) | Lo soportan todos los navegadores de RNF-04 sin compilar. |
| Tipado | **JSDoc** con `// @ts-check` | Autocompletado y detección de errores en VS Code sin paso de compilación. |
| Marcado | **HTML5** semántico | Accesibilidad (RNF-03): `<nav>`, `<main>`, `<form>`, `<label>`. |
| Estilos | **CSS nativo** con variables (tokens de IDENTIDAD_VISUAL §10), `@layer` y *container queries* | Sin preprocesador; modo oscuro por `data-theme`. |
| Framework | **Ninguno** | El alcance cabe en ~10 vistas; evita dependencias y paso de build (RT-06). |
| Alertas y mensajes | **SweetAlert2** (archivos locales en `vendor/`) | RT-09, RUI-10: toasts, avisos de validación y confirmaciones accesibles y traducibles. |
| Arrastrar y soltar | **SortableJS** (archivo local en `vendor/`) | RT-09, RUI-11: soporte táctil, sin dependencias, funciona con JS nativo. |
| Enrutamiento | Router propio basado en `hashchange` | RT-07: rutas `#/...` y botón "Atrás". |
| Persistencia | `localStorage` envuelto en un adaptador con versión de esquema | RT-03, RNF-05. |
| Datos | Archivos JSON en `data/` leídos con `fetch` | RT-02. |
| Íconos | Lucide (SVG en línea) | IDENTIDAD_VISUAL §8. |
| Fuentes | Google Fonts: Bricolage Grotesque, Figtree, JetBrains Mono | IDENTIDAD_VISUAL §7. |
| Pruebas | **`node --test`** (ejecutor nativo de Node ≥ 20) | Prueba la capa de dominio sin instalar dependencias. |
| Servidor local | Live Server de VS Code o `npx serve` | RT-06. |
| Calidad (opcional) | ESLint + Prettier | Estilo uniforme del código generado por IA. |

> **No se usa `npm install` para ejecutar la aplicación.** `package.json` existe solo para los scripts de prueba y formato. Las dos librerías de RT-09 se descargan una vez, se guardan en `vendor/` con su licencia y versión fija, y se cargan con `<script>` locales; no hay CDN ni paso de build.

---

## 3. Principios de diseño

1. **Separación por capas** con la regla de dependencia de la sección 1.
2. **Dominio puro:** funciones sin efectos secundarios que reciben datos y devuelven datos. Nada de `Date.now()`, `fetch` ni DOM dentro del dominio; la fecha llega como parámetro.
3. **Puertos y adaptadores:** la capa de aplicación define *qué necesita* (un repositorio de catálogo, un almacén, un reloj) y la infraestructura lo implementa. Cambiar LocalStorage por una API en el futuro solo toca la infraestructura.
4. **Raíz de composición única:** `src/main.js` es el único archivo que crea las instancias concretas y las conecta.
5. **Dinero en centavos enteros:** todos los cálculos se hacen en enteros (`Bs 1.234,50` → `123450`) para evitar errores de coma flotante. Solo la presentación formatea.
6. **Fuente única de verdad:** precios y stock se leen siempre del catálogo; el carrito guarda solo ids y cantidades (RF-33).
7. **Un archivo, una responsabilidad:** archivos de menos de ~250 líneas; si crecen, se dividen.

---

## 4. Estructura de archivos

```
ejercicio2/
├── index.html                      # App shell: header, <main id="app">, footer
├── package.json                    # Test and lint scripts only
├── README.md                       # How to run
├── REQUERIMIENTOS.md
├── ARQUITECTURA.md
├── IDENTIDAD_VISUAL.md
├── PROMPTS.md                      # Prompt log (deliverable 4)
│
├── data/                           # Read-only data (RT-02)
│   ├── products.json
│   ├── categories.json
│   ├── compatibility.json
│   ├── promotions.json
│   ├── settings.json
│   └── presets.json                # Optional (RF-OP-01)
│
├── vendor/                         # Third-party libraries, committed as local files (RT-09)
│   ├── sweetalert2/                # sweetalert2.all.min.js + LICENSE
│   └── sortablejs/                 # Sortable.min.js + LICENSE
│
├── assets/
│   ├── identidad/                  # Logo and palettes
│   └── img/
│       └── fallback-product.svg    # Fallback image (RF-07)
│
├── css/
│   ├── main.css                    # Declares @layer order and imports the rest
│   ├── tokens.css                  # Design tokens (colors, type, radii, shadows)
│   ├── base.css                    # Reset, typography, focus ring
│   ├── layout.css                  # Header, grid, two-column layouts, breakpoints
│   ├── components/                 # One file per UI component
│   │   ├── button.css
│   │   ├── product-card.css
│   │   ├── filter-panel.css
│   │   ├── badge.css
│   │   ├── stepper.css
│   │   ├── budget-bar.css
│   │   ├── toast.css
│   │   └── form.css
│   └── views/                      # View-specific rules
│       ├── catalog.css
│       ├── configurator.css
│       ├── cart-checkout.css
│       └── print-quote.css         # @media print for quotes
│
├── src/
│   ├── main.js                     # Composition root: wires adapters, use cases, router
│   │
│   ├── domain/                     # Pure business rules — no I/O
│   │   ├── money.js                # Cents arithmetic, percentages, clamping
│   │   ├── pricing.js              # Product discount, cart totals, shipping (§4.2, §4.3)
│   │   ├── promotion.js            # Promo code eligibility and reason (RF-32)
│   │   ├── stock.js                # Effective stock, low-stock status (§4.4)
│   │   ├── catalog-query.js        # Search, filters, sorting, facet counts (RF-08..13)
│   │   ├── cart.js                 # Cart lines, bundles, quantity limits (RF-28..34)
│   │   ├── build.js                # Build model, required slots, wattage, budget (RF-17..23)
│   │   ├── saved-build.js          # Name rules (3–40), id bld-AAAAMMDD-xxxx, saved record (RF-24)
│   │   ├── build-comparison.js     # Comparison matrix with differences (RF-25)
│   │   ├── dates.js                # dateKey, isoDay, addDays
│   │   ├── document-number.js      # PREFIX-AAAAMMDD-NNN (quotes and orders)
│   │   ├── checkout-validation.js  # Form rules RF-38, card fields only for Visa/Mastercard
│   │   ├── order.js                # Order snapshot, sold units with bundles expanded
│   │   ├── quote.js                # Quote snapshot, validity, price-change check (RF-26)
│   │   ├── compatibility/
│   │   │   ├── rules.js            # One function per rule in §5
│   │   │   └── engine.js           # Runs rules, returns issues per slot
│   │   ├── build-comparison.js     # Side-by-side diff (RF-25)
│   │   ├── quote.js                # Quote model and validity (RF-26)
│   │   ├── order.js                # Order model (RF-41)
│   │   ├── document-number.js      # COT-/ORD-AAAAMMDD-NNN generator (quoteNumber / orderNumber)
│   │   ├── checkout-validation.js  # Field validators (RF-38)
│   │   ├── catalog-validation.js   # Product rules, minimum sizes, per-category compat fields (MODELADO §4.7)
│   │   ├── data-shape.js           # Shape checks for categories, rules, promotions, presets, settings
│   │   └── errors.js               # DomainError, ValidationError, DataLoadError, StorageError (Spanish messages)
│   │
│   ├── application/                # Use cases — orchestrate domain + ports
│   │   ├── ports.js                # JSDoc typedefs of every port
│   │   ├── restore-saved-state.js  # Reads every stored key at start-up to detect corrupt data (RNF-05)
│   │   ├── catalog/
│   │   │   ├── load-catalog.js
│   │   │   ├── search-products.js
│   │   │   └── get-product-detail.js
│   │   ├── builder/                # Use cases of the configurator
│   │   │   ├── builder-context.js  # Catalog, rules, settings and sold stock loaded once per operation
│   │   │   ├── get-step-options.js
│   │   │   ├── select-component.js
│   │   │   ├── get-build-overview.js
│   │   │   ├── check-buildable.js  # Why a build cannot be saved, quoted or carted (RF-18)
│   │   │   └── presets.js          # List and load presets through the manual checks (RF-OP-01)
│   │   ├── wishlist/
│   │   │   └── wishlist.js         # ids, toggle, restore, list (RF-OP-02)
│   │   ├── builds/                 # Saved configurations (RF-24, RF-25)
│   │   │   ├── save-build.js
│   │   │   ├── list-builds.js
│   │   │   ├── open-build.js
│   │   │   ├── delete-build.js     # Also restore-build, for "Deshacer"
│   │   │   └── compare-builds.js
│   │   ├── orders/                 # Checkout and order history (RF-41, RF-42)
│   │   │   ├── place-order.js      # §10.7 steps, undoes partial writes
│   │   │   └── list-orders.js      # Also get-order
│   │   ├── quotes/                 # Quotes (RF-26)
│   │   │   ├── generate-quote.js
│   │   │   └── get-quote.js        # Stored quote + expired / prices-changed flags
│   │   ├── cart/
│   │   │   ├── get-cart-count.js
│   │   │   ├── add-build.js        # Adds a configuration as a bundle line (RF-27, RF-28)
│   │   │   ├── cart-context.js     # Catalog + sold stock lookups shared by the cart use cases
│   │   │   ├── get-cart.js         # Cart as the view shows it (current prices and stock)
│   │   │   ├── add-product.js
│   │   │   ├── add-build.js
│   │   │   ├── change-quantity.js
│   │   │   ├── remove-line.js
│   │   │   ├── apply-promo-code.js
│   │   │   └── get-cart-summary.js
│   │   ├── checkout/
│   │   │   └── place-order.js
│   │   └── orders/
│   │       └── list-orders.js
│   │
│   ├── infrastructure/             # Adapters that implement the ports
│   │   ├── http/
│   │   │   └── json-catalog-repository.js   # fetch + cache + schema check (RT-08)
│   │   ├── storage/
│   │   │   ├── versioned-storage.js         # localStorage wrapper with {version, data}
│   │   │   ├── make-repository.js           # Shared helper: typed load/save per key, daily sequence
│   │   │   ├── cart-repository.js
│   │   │   ├── build-repository.js
│   │   │   ├── quote-repository.js
│   │   │   ├── order-repository.js
│   │   │   ├── sold-stock-repository.js
│   │   │   └── preferences-repository.js    # theme, wishlist (optional)
│   │   ├── system-clock.js
│   │   └── export/
│   │       └── quote-html-exporter.js       # Blob download (RF-26)
│   │
│   ├── presentation/               # Everything that touches the DOM
│   │   ├── app.js                  # Mounts shell, header cart counter, theme
│   │   ├── theme.js                # Theme controller: saved choice / system, data-theme, toggle label
│   │   ├── router.js               # Hash router: lifecycle, focus, scroll restore, one .view-root per render
│   │   ├── route-matcher.js        # Pure path/query parsing and matching (unit-tested)
│   │   ├── catalog-url.js          # Catalog filters <-> URL query (pure, unit-tested)
│   │   ├── store.js                # Observable UI state (pub/sub)
│   │   ├── views/                  # One per route; render(params) + destroy()
│   │   │   ├── catalog-view.js
│   │   │   ├── catalog-markup.js   # Templates of the catalog page
│   │   │   ├── product-view.js
│   │   │   ├── configurator-view.js
│   │   │   ├── configurator-markup.js
│   │   │   ├── configurator-flows.js   # Load, new, preset, save and delete flows of the configurator
│   │   │   ├── compare-view.js
│   │   │   ├── cart-view.js
│   │   │   ├── checkout-view.js
│   │   │   ├── order-confirmation-view.js
│   │   │   ├── orders-view.js
│   │   │   ├── wishlist-view.js    # Optional (RF-OP-02, RUI-02)
│   │   │   ├── quote-view.js
│   │   │   ├── error-view.js       # Load failure with "Reintentar" (RT-08)
│   │   │   ├── product-markup.js   # Template of the product detail page
│   │   │   ├── product-view.js     # Detail: quantity, tabs, add to cart
│   │   │   └── not-found-view.js
│   │   ├── components/             # Reusable, stateless render functions
│   │   │   ├── product-card.js
│   │   │   ├── product-summary.js  # One-line key specs per category
│   │   │   ├── filter-panel.js
│   │   │   ├── sort-select.js
│   │   │   ├── price-range.js
│   │   │   ├── quantity-input.js
│   │   │   ├── stock-badge.js
│   │   │   ├── tag-badge.js
│   │   │   ├── config-stepper.js
│   │   │   ├── component-option.js
│   │   │   ├── build-summary.js
│   │   │   ├── budget-bar.js
│   │   │   ├── power-meter.js
│   │   │   ├── cart-line.js
│   │   │   ├── totals-box.js
│   │   │   ├── promo-form.js
│   │   │   ├── empty-state.js
│   │   │   ├── saved-builds.js     # "Mis configuraciones": load, delete, pick to compare
│   │   │   ├── presets-picker.js   # Preset buttons at the top of the configurator
│   │   │   ├── wish-button.js      # Heart toggle + syncWishButtons (no redraw)
│   │   │   ├── comparison-table.js
│   │   │   ├── quote-sheet.js      # The quote document (screen and downloaded file)
│   │   │   ├── build-dropzone.js   # SortableJS wiring for drag and drop (RUI-11)
│   │   │   └── toast.js            # Preset toasts (success, error, undo) built on notify.js; only notify.js calls Swal
│   │   └── lib/
│   │       ├── html.js             # Auto-escaping tagged template (XSS-safe)
│   │       ├── notify.js           # Single facade over SweetAlert2: toast, confirm, error (RUI-10)
│   │       ├── dom.js              # qs, delegate events, focus management
│   │       └── format.js           # Bs currency, dates, watts
│   │
│   └── shared/
│       ├── routes.js               # Route paths as constants
│       └── storage-keys.js         # cart, builds, quotes, orders, stock, wishlist, theme
│
└── tests/
    └── domain/                     # node --test
        ├── pricing.test.js
        ├── promotion.test.js
        ├── stock.test.js
        ├── cart.test.js
        ├── catalog-query.test.js
        ├── compatibility.test.js
        ├── build.test.js
        ├── document-number.test.js
        └── checkout-validation.test.js
```

---

## 5. Capas y responsabilidades

### 5.1 Dominio (`src/domain/`)

Contiene **todas las reglas de negocio** de REQUERIMIENTOS §4 y §5. Solo importa otros módulos del dominio.

| Módulo | Responsabilidad | Requerimientos |
| ------ | --------------- | -------------- |
| `money.js` | Suma, porcentaje y redondeo en centavos; nunca negativo. | §4.1, §4.2.5 |
| `pricing.js` | Precio con descuento, precio de paquete, subtotal, envío (gratis si subtotal − código ≥ `shipping.freeFrom`), total. | RF-31, §4.2, §4.3 |
| `promotion.js` | ¿El código existe, está vigente y cumple el mínimo? Devuelve el descuento o la causa del rechazo. | RF-32 |
| `stock.js` | Stock efectivo = JSON − vendido; estado *en stock / pocas / agotado*. | RF-06, §4.4 |
| `catalog-query.js` | Búsqueda por texto, filtros combinables, orden y conteos por faceta. | RF-05, RF-08..13 |
| `cart.js` | Agregar, cambiar cantidad, eliminar; unidades totales por producto (sueltas + paquetes) ≤ stock; líneas no disponibles. | RF-28..30, RF-34 |
| `build.js` | Ranuras del configurador (`storage` admite varias unidades, el resto una), obligatorias vs. opcionales (`optionalWhen`), consumo estimado, estado del presupuesto (normal / ≥ 90 % / excedido). | RF-17, RF-18, RF-22, RF-23 |
| `compatibility/rules.js` | Una función por regla de §5. Cada una devuelve `null` o `{ ruleId, slots, message }`. | §5 |
| `compatibility/engine.js` | Aplica todas las reglas a una configuración; filtra opciones de un paso; marca componentes invalidados al cambiar uno previo. | RF-19..21 |
| `build-comparison.js` | Matriz de comparación de 2–3 configuraciones con diferencias marcadas. | RF-25 |
| `quote.js` / `order.js` | Construyen los objetos inmutables de cotización y pedido. | RF-26, RF-41 |
| `document-number.js` | Genera `quoteNumber` (`COT-…`) y `orderNumber` (`ORD-…`) con el formato `PREFIJO-AAAAMMDD-NNN`, a partir de la fecha y del último consecutivo usado ese día. Los prefijos vienen de `settings.quote.prefix` y `settings.order.prefix`. | RF-26, RF-41 |
| `checkout-validation.js` | Valida correo, teléfono (8 dígitos), tarjeta (16), expiración futura, CVV (3–4). Devuelve errores por campo. | RF-38 |
| `errors.js` | `DomainError` (con `code`), `ValidationError`, `DataLoadError` (con `fileName`) y `StorageError`; todos con `message` en español para el usuario. | — |
| `catalog-validation.js` | Valida cada producto, descarta los inválidos con aviso en consola y exige ≥ 30 productos y ≥ 3 por paso. | RF-01, MODELADO §4.7 |
| `data-shape.js` | Forma mínima de categorías, reglas, promociones, presets y configuración. | RT-08 |

Ejemplo de regla (los comentarios del código van en inglés):

```js
// src/domain/compatibility/rules.js
/** CPU socket must match the motherboard socket. */
export function cpuMotherboardSocket({ cpu, motherboard }) {
  if (!cpu || !motherboard) return null;
  if (cpu.compat.socket === motherboard.compat.socket) return null;
  return {
    ruleId: 'cpu-motherboard-socket',
    slots: ['cpu', 'motherboard'],
    message: `El procesador usa socket ${cpu.compat.socket} y la placa ${motherboard.compat.socket}.`,
  };
}
```

> Los mensajes de error al usuario se escriben en español; los textos de las reglas pueden venir de `data/compatibility.json` para no tenerlos fijos en el código.

### 5.2 Aplicación (`src/application/`)

Cada **caso de uso** es una función fábrica que recibe sus dependencias (puertos) y devuelve una función ejecutable. No toca el DOM.

```js
// src/application/cart/add-product.js
/**
 * @param {{ catalog: CatalogRepository, cartRepo: CartRepository, soldStock: SoldStockRepository }} deps
 */
export function makeAddProduct({ catalog, cartRepo, soldStock }) {
  return async function addProduct(productId, quantity = 1) {
    const products = await catalog.getProducts();
    const cart = cartRepo.load();
    const updated = addProductToCart(cart, productId, quantity, products, soldStock.load()); // domain
    cartRepo.save(updated);
    return updated;
  };
}
```

**Puertos** (definidos en `ports.js` como `@typedef`):

| Puerto | Métodos | Implementación |
| ------ | ------- | -------------- |
| `CatalogRepository` | `getProducts()`, `getCategories()`, `getCompatibilityRules()`, `getPromotions()`, `getSettings()`, `getPresets()` | `json-catalog-repository.js` |
| `CartRepository` | `load()`, `save(cart)`, `clear()` | `cart-repository.js` |
| `BuildRepository` | `list()`, `get(id)`, `save(build)`, `remove(id)` | `build-repository.js` |
| `QuoteRepository` | `list()`, `get(quoteNumber)`, `save(quote)`, `lastSequence(date)` | `quote-repository.js` |
| `OrderRepository` | `list()`, `get(orderNumber)`, `save(order)`, `remove(orderNumber)` (only to undo a failed purchase), `lastSequence(date)` | `order-repository.js` |
| `SoldStockRepository` | `load()`, `add(items)` | `sold-stock-repository.js` |
| `Clock` | `now()` | `system-clock.js` |
| `QuoteExporter` | `download(quote)` | `quote-html-exporter.js` |

### 5.3 Infraestructura (`src/infrastructure/`)

| Componente | Responsabilidad |
| ---------- | --------------- |
| `json-catalog-repository.js` | Carga los JSON con `fetch` en paralelo, los guarda en memoria (una sola carga por sesión), valida la forma mínima y lanza `DataLoadError` con el nombre del archivo si falla (RT-08). |
| `versioned-storage.js` | Guarda cada clave como `{ "version": N, "data": ... }`. Si el JSON está corrupto o la versión no coincide, devuelve el valor por defecto y registra un aviso en consola (RNF-05). Captura `QuotaExceededError`. |
| `*-repository.js` (storage) | Traducen entre el modelo de dominio y la forma guardada. El de pedidos **elimina cualquier dato de tarjeta** antes de guardar (RF-39). |
| `system-clock.js` | `now()` → `new Date()`. En pruebas se reemplaza por un reloj fijo. |
| `quote-html-exporter.js` | Genera un HTML autónomo de la cotización (estilos en línea) y lo descarga con `Blob` + `URL.createObjectURL`. |

### 5.4 Presentación (`src/presentation/`)

| Componente | Responsabilidad |
| ---------- | --------------- |
| `router.js` | Escucha `hashchange`, resuelve rutas con parámetros, llama a `destroy()` de la vista anterior y `render(params)` de la nueva, mueve el foco al `<h1>` (accesibilidad) y hace *scroll* arriba. Ofrece `ctx.router.setUrl()` para que una vista cambie la URL (filtros) sin volver a renderizarse; «Atrás» sigue funcionando. |
| `store.js` | Estado de UI observable (`subscribe`, `setState`): filtros activos, configuración en edición, contador del carrito. No contiene reglas de negocio. |
| `views/*` | Una por ruta. Llaman casos de uso, renderizan componentes y conectan eventos con **delegación** sobre el contenedor de la vista. |
| `components/*` | Funciones `(props) => string HTML` sin estado. Ejemplo: `productCard(product, stockStatus)`. |
| `lib/html.js` | *Tagged template* `html\`...\`` que **escapa automáticamente** los valores interpolados; evita XSS con datos de JSON. |
| `lib/format.js` | `formatBs(cents)` → `Bs 1.234,50` con `Intl.NumberFormat('es-BO')`; fechas `dd/mm/aaaa`. |

**Rutas** (RT-07):

| Ruta | Vista |
| ---- | ----- |
| `#/` → redirige a `#/catalogo` | — |
| `#/catalogo` (con filtros en *query*: `?cat=gpu&q=rtx`) | `catalog-view` |
| `#/producto/:id` | `product-view` |
| `#/configurador` y `#/configurador/:buildId` | `configurator-view` |
| `#/comparar?ids=a,b,c` | `compare-view` |
| `#/cotizacion/:quoteNumber` | `quote-view` |
| `#/carrito` | `cart-view` |
| `#/checkout` | `checkout-view` |
| `#/pedido/:orderNumber` | `order-confirmation-view` |
| `#/pedidos` | `orders-view` |
| `#/deseos` (opcional) | `wishlist-view` |
| cualquier otra | `not-found-view` |

Guardar los filtros en la URL permite que "Atrás" restaure el catálogo filtrado.

---

## 6. Diagrama de dependencias

```mermaid
flowchart TD
    main[main.js<br/>raíz de composición]
    subgraph P[Presentación]
        router --> views
        views --> components
        views --> store
        components --> lib[lib: html, format, dom]
    end
    subgraph A[Aplicación]
        usecases[casos de uso]
        ports[ports.js]
    end
    subgraph D[Dominio]
        domain[pricing, cart, build,<br/>compatibility, stock, ...]
    end
    subgraph I[Infraestructura]
        json[json-catalog-repository]
        storage[storage repositories]
        clock[system-clock]
        exporter[quote-html-exporter]
    end

    main --> router
    main --> usecases
    main --> I
    views --> usecases
    usecases --> domain
    usecases --> ports
    I -. implementa .-> ports
    json --> fetch[(data/*.json)]
    storage --> ls[(localStorage)]
```

**Importaciones permitidas:**

| Desde ↓ / Hacia → | domain | application | infrastructure | presentation | shared |
| ----------------- | :----: | :---------: | :------------: | :----------: | :----: |
| domain | ✅ | ❌ | ❌ | ❌ | ✅ |
| application | ✅ | ✅ | ❌ | ❌ | ✅ |
| infrastructure | ✅ | ✅ (solo `ports`) | ✅ | ❌ | ✅ |
| presentation | ✅ (solo tipos y funciones puras de lectura) | ✅ | ❌ | ✅ | ✅ |
| main.js | ✅ | ✅ | ✅ | ✅ | ✅ |

---

## 7. Flujos principales

### 7.1 Arranque

1. `index.html` carga `src/main.js` como `type="module"`.
2. `main.js` crea adaptadores → casos de uso → `app` → `router`.
3. `loadCatalog()` lee los JSON. Mientras tanto se muestra un esqueleto de carga.
4. Si falla, `error-view` muestra «No pudimos cargar el catálogo (products.json)» con botón **Reintentar** (RT-08).
5. Si carga bien, se aplica el tema guardado, se actualiza el contador del carrito y el router renderiza la ruta actual.

### 7.2 Agregar al carrito

```mermaid
sequenceDiagram
    actor U as Usuario
    participant V as catalog-view
    participant UC as addProduct
    participant D as domain/cart
    participant R as CartRepository
    U->>V: clic en "Agregar"
    V->>UC: addProduct(id, 1)
    UC->>D: addProductToCart(cart, id, 1, products, sold)
    alt supera stock efectivo
        D-->>UC: DomainError("Solo quedan 2 unidades")
        UC-->>V: error
        V-->>U: toast de error
    else ok
        D-->>UC: nuevo carrito
        UC->>R: save(cart)
        UC-->>V: carrito
        V->>V: store.setState({ cartCount })
        V-->>U: toast «Agregado» + animación del contador
    end
```

### 7.3 Configurador

1. `getStepOptions(build, slot)` devuelve todas las opciones del paso con `{ product, selectable, reasons[] }`.
2. Al elegir, `selectComponent` actualiza la configuración y el motor de compatibilidad vuelve a evaluar **todas** las ranuras; las que quedaron inválidas se marcan para reemplazo (RF-21).
3. El resumen recalcula precio, consumo frente a la fuente y estado del presupuesto en cada cambio.
4. «Guardar», «Cotizar» y «Agregar al carrito» se habilitan solo si `isBuildComplete(build)` y no hay incompatibilidades.

### 7.4 Compra simulada

`placeOrder(form)` → valida el formulario (dominio) → revalida stock del carrito → genera `orderNumber` (`ORD-...`) → guarda el pedido **sin datos de tarjeta** → suma lo vendido a `stock` → vacía el carrito → navega a `#/pedido/:orderNumber`.

---

## 8. Persistencia en LocalStorage

Todas las claves usan el sobre `{ "version": 1, "data": ... }`.

| Clave | Forma de `data` | Notas |
| ----- | --------------- | ----- |
| `cart` | `{ lines: [{ type: "product", refId, qty } \| { type: "build", lineId, name, components, qty }], promoCode }` | Sin precios (RF-33). Un paquete guarda el nombre y una **copia de los ids** de sus componentes (`storage` es un array), de modo que editar o borrar la configuración guardada no altera el carrito. |
| `builds` | `[{ id, name, components: { cpu: id, ..., storage: [id] }, budget, createdAt, updatedAt }]` | `budget` es `null` si no se definió (RUI-04). |
| `quotes` | `[{ quoteNumber, createdAt, validUntil, buildName, items, totals, estimatedPowerW }]` | Precios **congelados** al momento de cotizar. |
| `orders` | `[{ orderNumber, createdAt, status, items, totals, promo, delivery, payment }]` | `payment.method` es solo la marca (visa, mastercard, paypal, qr). Nunca datos de tarjeta. |
| `stock` | `{ [productId]: unidadesVendidas }` | |
| `wishlist` | `[productId]` | Opcional. |
| `theme` | `"light" \| "dark" \| "system"` | Opcional. |

**Migraciones:** si en el futuro cambia la forma de una clave, se sube `version` y se agrega una función `migrate(fromVersion, data)` en el repositorio correspondiente. Sin migración disponible, se reinicia la clave.

---

## 9. Manejo de errores

| Tipo | Origen | Tratamiento en la UI |
| ---- | ------ | -------------------- |
| `DataLoadError` | Infraestructura (JSON) | Vista de error con «Reintentar». |
| `DomainError` | Dominio (stock, promo, compatibilidad) | Mensaje en español junto al control o *toast*. |
| `ValidationError` | Dominio (checkout) | Error por campo, `aria-invalid` y `aria-describedby`. |
| Error inesperado | Cualquiera | Manejador global (`window.onerror`, `unhandledrejection`): *toast* genérico y registro en consola en inglés. |

---

## 10. Seguridad y privacidad

- Todo texto proveniente de JSON o del usuario se inserta mediante `html\`\`` (escapado) o `textContent`; **nunca** con `innerHTML` sin escapar.
- Los datos de tarjeta viven solo en el formulario y se descartan tras la simulación (RF-39).
- URLs de imágenes externas con `loading="lazy"`, `referrerpolicy="no-referrer"` y `onerror` hacia la imagen de respaldo (RF-07).
- `index.html` incluye una *Content Security Policy* básica vía `<meta>` (scripts solo del propio origen, fuentes de Google, imágenes de cualquier `https:`). Las librerías de `vendor/` cumplen la política por ser del mismo origen.
- Los mensajes de SweetAlert2 se construyen con `text` o con HTML escapado con `html\`\``; nunca se pasa HTML sin escapar con datos del usuario o del JSON.

---

## 11. Rendimiento y accesibilidad

- El catálogo se carga una vez y se filtra en memoria (RNF-02); la búsqueda usa *debounce* de 150 ms.
- Listas con `DocumentFragment` / un único `innerHTML` por render, no inserciones nodo a nodo.
- Imágenes con `width`/`height` fijos para evitar saltos de diseño.
- Navegación por teclado: todos los controles son `<button>`, `<a>` o `<input>` reales; el panel de filtros móvil usa `<dialog>`.
- Anuncios con región `aria-live="polite"` para *toasts* y resultados de búsqueda.
- `prefers-reduced-motion` y `prefers-color-scheme` respetados.

---

## 12. Convenciones de código

| Tema | Convención |
| ---- | ---------- |
| Archivos | `kebab-case.js` |
| Funciones y variables | `camelCase`; casos de uso con prefijo `make` para la fábrica (`makeAddProduct`). |
| Constantes | `UPPER_SNAKE_CASE` |
| Exportaciones | Solo con nombre (`export function`), sin `export default`. |
| Idioma | Identificadores, comentarios, JSDoc, descripciones de pruebas y logs de consola en **inglés**. Textos visibles por el usuario y mensajes de error en **español**. |
| Inmutabilidad | El dominio devuelve objetos nuevos; no muta sus argumentos. |
| Pruebas | Un archivo `*.test.js` por módulo de dominio; los casos de §4, §5 y RF-38 tienen al menos una prueba cada uno. |

Scripts de `package.json`:

```json
{
  "type": "module",
  "scripts": {
    "start": "npx serve .",
    "test": "node --test \"tests/**/*.test.js\"",
    "lint": "eslint src tests"
  }
}
```

---

## 13. Trazabilidad

| Requerimientos | Dominio | Caso de uso | Vista |
| -------------- | ------- | ----------- | ----- |
| RF-01..07 | `stock`, `pricing` | `load-catalog`, `search-products` | `catalog-view` |
| RF-08..13 | `catalog-query` | `search-products` | `catalog-view` + `filter-panel` |
| RF-14..16 | `stock`, `pricing` | `get-product-detail`, `add-product` | `product-view` |
| RF-17..23 | `build`, `compatibility/*` | `get-step-options`, `select-component` | `configurator-view` |
| RF-24 | `build` | `save-build`, `delete-build` | `configurator-view` |
| RF-25 | `build-comparison` | `compare-builds` | `compare-view` |
| RF-26 | `quote`, `document-number` | `generate-quote` | `quote-view` |
| RF-27, RF-28 | `cart` | `add-build` | `configurator-view`, `cart-view` |
| RF-29..36 | `cart`, `pricing`, `promotion` | `change-quantity`, `remove-line`, `apply-promo-code`, `get-cart-summary` | `cart-view` |
| RF-37..40 | `checkout-validation`, `pricing` | `get-cart-summary` | `checkout-view` |
| RF-41, RF-42 | `order`, `document-number`, `stock` | `place-order`, `list-orders` | `order-confirmation-view`, `orders-view` |
| RT-07 | — | — | `router` |
| RT-08 | — | `load-catalog` | `error-view` |
| RNF-05 | — | — | `versioned-storage` |

---

## 14. Orden sugerido de generación

Alineado con la etapa 5 de [PROCESO.md](PROCESO.md) (una funcionalidad a la vez). Cada paso termina con sus pruebas de dominio en verde y la app funcionando.

1. Esqueleto: `index.html`, CSS de tokens y base, `main.js`, router con vistas vacías, `error-view`.
2. Infraestructura de datos: `json-catalog-repository` y `versioned-storage`.
3. Catálogo: `money`, `pricing`, `stock`, `catalog-query` + `catalog-view`.
4. Detalle de producto.
5. Carrito de productos sueltos y contador en el encabezado.
6. Promociones y envío en el resumen del carrito.
7. Motor de compatibilidad + configurador (pasos, resumen, presupuesto) con arrastrar y soltar (RUI-11).
   Antes, en el paso 1, dejar listos `vendor/` y las fachadas `notify.js` y `toast.js`, que usan los pasos 5 a 11.
8. Guardar, cargar y comparar configuraciones.
9. Cotizaciones (vista, impresión y descarga HTML).
10. Paquetes en el carrito.
11. Checkout, compra simulada e historial.
12. Responsive, accesibilidad y modo oscuro.
13. Mejoras opcionales (presets, lista de deseos).

---

## 15. Decisiones de arquitectura

| # | Decisión | Alternativa descartada | Motivo |
| - | -------- | ---------------------- | ------ |
| D-01 | JavaScript nativo sin framework | React / Vue con Vite | Sin paso de build, cumple RT-06 directamente y el código generado es más fácil de revisar. |
| D-02 | Arquitectura limpia en 4 capas | Archivos por vista con lógica mezclada | Las reglas de compatibilidad y precios son el núcleo del proyecto y deben probarse aisladas. |
| D-03 | Dinero en centavos enteros | `Number` decimal | Evita errores como `0.1 + 0.2`. |
| D-04 | Router por hash | History API | Funciona con cualquier servidor estático sin reescritura de rutas. |
| D-05 | Plantillas con escape automático | `innerHTML` directo | Previene XSS con datos externos. |
| D-06 | `node --test` | Jest / Vitest | Cero dependencias para probar el dominio. |
| D-08 | SweetAlert2 para alertas, toasts y confirmaciones, tras una sola fachada (`notify.js`) | Toasts y modales propios | RUI-10: accesibilidad y comportamiento probados; la fachada permite cambiar de librería tocando un archivo. |
| D-09 | SortableJS para arrastrar y soltar, con alternativa por clic y teclado | API nativa HTML5 Drag and Drop | RUI-11: la API nativa no funciona en pantallas táctiles y es poco accesible. |
| D-10 | Librerías en `vendor/`, sin CDN ni build | CDN o npm + Vite | RT-06 y RT-09: funciona sin internet y sin paso de compilación. |
| D-11 | Las opciones de un paso solo se validan contra los **pasos anteriores**; los posteriores quedan *inválidos* y se reemplazan | Validar contra toda la configuración | RF-19 pide compatibilidad con las selecciones previas y RF-21 permite cambiar un componente anterior sin bloquearlo. El dependiente de una regla es el de paso más alto. |
| D-12 | Arrastrar y soltar con `forceFallback` de SortableJS; soltar y clic usan el mismo caso de uso | Arrastre nativo HTML5 | Funciona igual con ratón, pantalla táctil (pulsación larga) y navegadores automatizados; las validaciones no se duplican. |
| D-13 | La configuración en curso vive en memoria (`builder-draft.js`) hasta guardarla | Guardarla en LocalStorage al editar | RF-24 pide guardado explícito con nombre; evita persistir borradores. |
| D-14 | Al cargar una configuración guardada, los ids que ya no existen en el catálogo se quitan y su paso queda vacío con un aviso | Mantener el id y mostrarlo como inválido | La configuración ya no puede resolver ese producto; el paso vacío obliga a elegir otro (RF-21) y evita guardar ids huérfanos. En el comparador sí se avisa cuántos componentes faltan. |
| D-15 | `budget` se guarda en Bs enteros (como en MODELADO §9.2) y el editor lo usa en centavos | Guardar centavos | Respeta el documento de modelado; la conversión vive en `saved-build.js`. |
| D-16 | La cotización se guarda con importes en Bs congelados y no incluye envío ni código; vencida o con precios distintos solo se avisa, nunca se recalcula | Recalcular al abrir | RF-26 y PROTOTIPADO §7.5: debe poder reimprimirse tal como se generó. |
| D-17 | El HTML descargable lleva sus estilos en línea, siempre en tema claro, sin scripts ni recursos externos; la impresión usa `print-quote.css` en su propia capa | Descargar con la hoja de la app | Funciona offline y fuera de la app (RUI-08). |
| D-18 | Una línea de paquete guarda la copia de los ids y su nombre; el stock se cuenta por producto sumando sueltos y paquetes (`unitsInCart`, `maxQuantity`, `lineAvailability`) | Contar cada línea por separado | RF-29: un mismo producto no puede superar su stock entre todas las líneas. Los precios del paquete se calculan al mostrar (suma de precios con descuento). |
| D-19 | Dos configuraciones idénticas (mismo nombre y componentes) se fusionan en una línea con cantidad 2; si difieren, son líneas distintas | Una línea por cada clic | Evita líneas duplicadas sin perder las ediciones. |
| D-20 | Si falla una escritura al confirmar la compra, se deshacen las ya hechas (pedido, stock vendido, carrito) y no queda nada a medias | Confirmar sin deshacer | MODELADO §10.7: «si algún paso falla, no se persiste nada»; LocalStorage no tiene transacciones. |
| D-21 | Los datos de tarjeta se validan y se descartan: se borran del formulario al terminar el intento y `sanitizeOrder` solo conserva el método de pago | Guardarlos de forma parcial | RF-39. |
| D-22 | Modo oscuro por `data-theme="dark"` con las escalas de la paleta invertidas (no se redefine cada token semántico); acento, sólidos y banda nocturna usan tokens fijos que no cambian | Paleta oscura independiente | Un solo lugar por modo; los contrastes de IDENTIDAD §4.2 se comprueban con `tests/presentation/contrast.test.js` en ambos temas. |
| D-23 | `theme-init.js` es un script clásico (no módulo) que aplica el tema guardado antes de cargar el CSS; la impresión queda siempre clara porque el modo oscuro vive en `@media screen` | Aplicar el tema desde `main.js` | Evita el parpadeo del tema equivocado al cargar; `script-src 'self'` permite el archivo externo. |
| D-24 | El botón de tema vive en el encabezado y su `aria-label` nombra la acción («Cambiar a modo oscuro») | Solo en el pie | Visible en cualquier vista y con nombre accesible. |
| D-25 | Cargar una plantilla pasa cada componente por `select-component` (los mismos controles que una elección manual); lo que está agotado o ya no es compatible queda vacío y se avisa | Copiar los ids sin validar | MODELADO §8: «se validan igual que una selección manual». Funciona aunque cambien el stock o el catálogo. |
| D-26 | Cargar una plantilla reemplaza la configuración en edición con «Deshacer» (sin diálogo de confirmación) y no hereda nombre ni id | Preguntar antes de reemplazar | Mismo patrón que «Nueva configuración» y «Cargar». |
| D-27 | El corazón es un botón de alternancia con nombre fijo y `aria-pressed`; al pulsarlo se actualizan solo los corazones (no se redibuja la lista) y quitar uno ofrece «Deshacer». La lista descarta ids que ya no existen en el catálogo | Cambiar el `aria-label` según el estado | Conserva el foco del teclado y es el patrón ARIA de botón de alternancia. |
| D-28 | El enlace a `#/deseos` está en el encabezado desde tablet y en la barra inferior en móvil (quinto elemento) | Solo en el encabezado | En 360 px el encabezado no tiene espacio para otro botón. |
| D-29 | El router crea un `div.view-root` (`display: contents`) por cada render y se lo pasa a la vista como `container` | Que todas las vistas escriban en `#app` | Una vista cuyo `await` termina después de que la persona se fue escribe en un nodo descartado y sus listeners se van con él; antes pintaba sobre la vista nueva o dejaba manejadores huérfanos (revisión de la fase 14). |
| D-30 | `npm run lint` usa ESLint 9 (`eslint.config.js`, reglas recomendadas + `eqeqeq` con `null` permitido, `no-var`, `prefer-const`); `tests/architecture.test.js` comprueba la regla de dependencias y los únicos lugares que escriben HTML | Solo convención | La regla de capas y el uso de `innerHTML` se verifican en cada `npm test`. |
| D-07 | Sobre `{ version, data }` en LocalStorage | Guardar datos directos | Permite migrar o reiniciar sin romper la app (RNF-05). |
