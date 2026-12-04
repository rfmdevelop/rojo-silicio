# Contrato de datos

Qué forma tiene cada dato que usa la app, en qué unidad está y quién lo valida. Es la versión corta y práctica de [MODELADO_DATOS.md](MODELADO_DATOS.md), que explica el porqué del modelo. Si este documento y el código se contradicen, **gana el código**: la validación vive en `src/domain/data-shape.js`, `src/domain/catalog-validation.js` y los repositorios de `src/infrastructure/storage/`.

## 1. Dos orígenes de datos

| Origen | Quién lo escribe | Dónde se lee | Si está mal |
| ------ | ---------------- | ------------ | ----------- |
| `data/*.json` | El equipo, a mano, en el repositorio | `fetch` al arrancar (`json-catalog-repository.js`) | Un producto inválido se omite con una advertencia en consola. Un archivo inválido o ausente muestra un error en español con «Reintentar» |
| LocalStorage | La app, según lo que haga la persona | Repositorios de `src/infrastructure/storage/` | La clave dañada se reinicia, se avisa con «Reiniciamos tus datos guardados» y la app sigue |

Los JSON de `data/` son de **solo lectura**: la app nunca los modifica. Todo lo que cambia (carrito, pedidos, stock vendido) va a LocalStorage.

## 2. Unidades

| Dato | Unidad |
| ---- | ------ |
| Precios y montos en `data/*.json` | **Bs** (número, por ejemplo `1590` o `34.5`) |
| Cálculos dentro del dominio y de los casos de uso | **Céntimos** enteros (nombres terminan en `Cents`) |
| Montos guardados en **pedidos**, **cotizaciones** y **presupuesto** de configuraciones | **Bs decimales**. Se convierten al leer y al guardar con `/ 100` y `Math.round(x * 100)` |
| Porcentajes (`discount`, `value` de un código `percent`) | Número de 0 a 100 |
| Fechas de los JSON | `AAAA-MM-DD` |
| Fechas de LocalStorage (`createdAt`, `updatedAt`) | ISO 8601 con hora (`toISOString()`) |
| Vigencias de cotización y de códigos | Días calendario, comparados por fecha local `AAAA-MM-DD` |
| Potencia | Vatios (`W`); longitudes en milímetros (`Mm`) |

> **Decisión abierta:** pedidos y cotizaciones guardan Bs decimales mientras que el cálculo usa céntimos. Funciona, pero hay dos representaciones. Ver [ESTADO.md](ESTADO.md) §4.

## 3. Archivos de `data/`

Seis archivos. Todos deben ser JSON válido y, salvo `settings`, una lista no vacía.

### 3.1 `products.json` (lista de productos)

Hay 40. Mínimos exigidos: 30 productos y 3 por cada paso del configurador.

| Campo | Tipo | Regla |
| ----- | ---- | ----- |
| `id` | texto | Único. Formato usado: `cpu-001`, `mb-004`, `ram-001`… |
| `name`, `brand`, `description` | texto | No vacíos |
| `category` | texto | Un `id` de `categories.json` |
| `price` | número | Mayor que 0, en Bs, **antes** del descuento |
| `discount` | número | De 0 a 100 |
| `stock` | entero | Mayor o igual a 0. El stock efectivo resta lo vendido en LocalStorage |
| `tag` | texto o `null` | Una clave de `settings.tags` (`new`, `sale`, `bestseller`) |
| `image` | texto | URL o ruta local, no vacía. Si falla al cargar, se usa `settings.fallbackImage` |
| `createdAt` | texto | `AAAA-MM-DD` (alimenta el orden «Recientes») |
| `specs` | objeto | Pares nombre → valor que se muestran en el detalle |
| `compat` | objeto | Campos obligatorios según la categoría (tabla 3.1.1) |

**3.1.1 Campos de `compat` por categoría** (de `REQUIRED_COMPAT`):

| Categoría | Campos y tipos |
| --------- | -------------- |
| `cpu` | `socket` texto, `tdpW` número, `integratedGraphics` booleano, `coolerIncluded` booleano |
| `motherboard` | `socket`, `memoryType`, `formFactor` texto; `ramSlots`, `maxRamGb`, `m2Slots`, `sataPorts` enteros |
| `ram` | `memoryType` texto; `modules`, `totalGb` enteros |
| `gpu` | `lengthMm` entero, `tdpW` número |
| `storage` | `interface` texto |
| `psu` | `watts` entero, `formFactor` texto |
| `case` | `supportedFormFactors` y `psuFormFactors` listas de texto; `maxGpuLengthMm`, `maxCoolerHeightMm` enteros |
| `cooler` | `sockets` lista de texto; `maxTdpW` número; `heightMm` entero |
| `peripherals` | ninguno |

Los textos (`socket`, `memoryType`, `formFactor`, `interface`) se comparan **tal cual**: `AM5` y `am5` son distintos.

### 3.2 `categories.json`

| Campo | Tipo | Regla |
| ----- | ---- | ----- |
| `id` | texto | Es el «slot» del configurador y el valor de `product.category` |
| `name` | texto | Nombre visible |
| `step` | entero o `null` | Número de paso del configurador; `null` si no es un paso (periféricos) |
| `required` | booleano | Si el paso es obligatorio |
| `multiple` | booleano | Si admite varios productos (almacenamiento) |
| `optionalWhen` | texto, opcional | Condición que vuelve opcional el paso (GPU y cooler cuando el procesador los cubre) |

Pasos actuales: `cpu` 1, `motherboard` 2, `ram` 3, `gpu` 4, `storage` 5, `psu` 6, `case` 7, `cooler` 8; `peripherals` sin paso.

### 3.3 `compatibility.json`

| Campo | Tipo | Regla |
| ----- | ---- | ----- |
| `id` | texto | Único, por ejemplo `cpu-socket` |
| `type` | texto | `equals`, `lte`, `includes`, `countLte` o `power` |
| `left`, `right` | texto | Rutas `categoria.campo` (de `compat`) o valores `settings.…`. Una prueba exige que las categorías existan |
| `message` | texto | Español, con `{left}` y `{right}` |

### 3.4 `promotions.json`

| Campo | Tipo | Regla |
| ----- | ---- | ----- |
| `code` | texto | Se compara sin distinguir mayúsculas y sin espacios en los extremos |
| `description` | texto | Lo que ve la persona |
| `type` | texto | `percent` o `fixed` |
| `value` | número | Porcentaje o monto en Bs |
| `minSubtotal` | número | Mínimo en Bs, medido **después** de los descuentos de producto |
| `validFrom`, `validUntil` | texto | `AAAA-MM-DD`; el último día es válido |

Hoy hay 5 códigos; MODELADO_DATOS dice 6 (ver ESTADO §4).

### 3.5 `presets.json`

| Campo | Tipo | Regla |
| ----- | ---- | ----- |
| `id`, `name`, `description` | texto | `id` con formato `preset-…` |
| `components` | objeto | Un `id` de producto por categoría (`storage` es una lista; `null` omite el paso). Una prueba exige que existan |

### 3.6 `settings.json` (un solo objeto)

| Bloque | Campos | Uso |
| ------ | ------ | --- |
| `schemaVersion` | entero | Versión del archivo |
| `currency` | `code`, `symbol`, `locale`, `decimals` | Formato `Bs 1.234,50` |
| `shipping` | `flatCost`, `freeFrom` (Bs) | Envío fijo y monto desde el cual es gratis |
| `stock` | `lowStockThreshold` | Umbral de «pocas unidades» |
| `power` | `basePowerW`, `marginPercent` | Estimación de potencia del configurador |
| `budget` | `warningPercent` | Aviso de presupuesto (90) |
| `quote` | `prefix`, `validityDays` | Folio `COT` y vigencia (7 días) |
| `order` | `prefix` | Folio `ORD` |
| `tags` | clave → texto | Etiquetas de producto |
| `fallbackImage` | texto | Imagen local de respaldo |

### 3.7 Relaciones entre archivos

```
products.category ──► categories.id
products.tag ──────► settings.tags (clave)
compatibility.left/right ──► categories.id y products.compat.*
presets.components.* ──► products.id
```

Las referencias a categorías y a productos de `presets` se comprueban en `tests/data/data-files.test.js`. Las de `products` con `categories` y `tags` se comprueban al cargar (`validateCatalog`).

## 4. LocalStorage

Cada clave guarda un sobre `{ "version": 1, "data": … }`. La versión está en `STORAGE_VERSION` (una para todas). Una versión distinta, un JSON roto o una forma inválida **reinician esa clave**. Si el navegador bloquea LocalStorage, la app usa memoria (los datos se pierden al cerrar).

| Clave | `data` | Qué contiene | Validación mínima |
| ----- | ------ | ------------ | ----------------- |
| `cart` | objeto | `{ lines, promoCode }`. Línea de producto: `{ type: 'product', refId, qty }`. Línea de paquete: `{ type: 'build', lineId, name, components, qty }` con una copia de los ids. **Nunca precios** | `qty` entero ≥ 1; `refId` o `lineId` presentes; `promoCode` texto o `null` |
| `builds` | lista | `{ id, name, createdAt, updatedAt, budget, components }`. `budget` en Bs o `null`. **Nunca precios de productos** | `id` y `name` texto, `components` objeto |
| `quotes` | lista | Instantánea de una cotización: `quoteNumber`, `createdAt`, `validUntil`, `validityDays`, `buildId`, `buildName`, `items[]` (con `unitPrice`, `discount`, `finalPrice`), `subtotal`, `productDiscounts`, `total`, `estimatedPowerW`. Montos en Bs. No cambia aunque cambien los precios | `quoteNumber` texto e `items` lista |
| `orders` | lista | Instantánea de un pedido: `orderNumber`, `createdAt`, `status`, `items[]`, `totals`, `promo`, `delivery` (5 campos), `payment: { method }`. Montos en Bs | `orderNumber` texto e `items` lista |
| `stock` | objeto | `{ [productId]: unidadesVendidas }` | Enteros ≥ 0 |
| `wishlist` | lista | Ids de producto, el último agregado al final | Todos texto |
| `theme` | texto o `null` | `'light'` o `'dark'`; sin valor, se sigue al sistema | Solo esos dos valores |

**Reglas que no se rompen:**

- **Nunca se guardan datos de tarjeta.** `order-repository.js` (`sanitizeOrder`) deja solo el método de pago y los 5 campos de entrega, aunque quien llame envíe más.
- **El carrito y las configuraciones guardan ids, no precios.** Los precios y el stock se leen del catálogo cada vez (RF-33).
- **Los pedidos y las cotizaciones son instantáneas.** No se recalculan; el pedido de hace un mes muestra lo que se pagó.
- **Folios:** `COT-AAAAMMDD-NNN` y `ORD-AAAAMMDD-NNN`. `NNN` es el siguiente número del día, calculado con el mayor ya usado (`lastSequence`).
- **Stock efectivo** = `product.stock` − `stock[productId]`. Un paquete descuenta cada uno de sus componentes.

## 5. Cómo se comprueba

| Qué | Dónde |
| --- | ----- |
| Forma de `categories`, `compatibility`, `promotions`, `presets`, `settings` | `tests/data/data-files.test.js` con `shapeProblems` |
| Productos y campos `compat` | `tests/domain/catalog-validation.test.js` y `validateCatalog` al cargar |
| Referencias de plantillas y reglas | `tests/data/data-files.test.js` |
| Lectura de los JSON y errores de red o formato | `tests/infrastructure/json-catalog-repository.test.js` |
| Claves de LocalStorage, sobre y reinicio | `tests/infrastructure/storage-repositories.test.js` y `versioned-storage.test.js` |
