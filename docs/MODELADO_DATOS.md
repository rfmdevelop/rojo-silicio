# Modelado de datos — Tienda de Computadoras Personalizadas

**Proyecto:** Ejercicio 2 — Aplicación web de comercio electrónico (opción 3)
**Paso del proceso:** 3. Modelado de datos (ver [PROCESO.md](PROCESO.md))
**Documento base:** [REQUERIMIENTOS.md](REQUERIMIENTOS.md) — prevalece sobre este documento ante cualquier diferencia.

## 1. Alcance y principios

Este documento define la estructura de los archivos JSON de `data/` (que **ya existen** y son la referencia de nombres) y de las claves de LocalStorage (productos, categorías, pedidos, carrito, configuraciones, cotizaciones y stock vendido).

| Principio | Origen |
| --------- | ------ |
| No hay backend: los datos de catálogo viven en `data/*.json` y son **de solo lectura**. | RT-01, RT-02 |
| Lo que cambia (carrito, pedidos, stock vendido) vive en **LocalStorage**, con versión de esquema. | RT-03, RNF-05 |
| El carrito guarda **solo ids y cantidades**. Precio y stock se leen siempre del catálogo. | RF-33 |
| El stock mostrado es el **stock efectivo** = `stock` del JSON − unidades vendidas (clave `stock`). | §4.4 |
| Los pedidos y cotizaciones guardan una **copia (snapshot)** de nombres y precios: son documentos históricos. | RF-26, RF-42 |
| Precios en **bolivianos (Bs)**, sin impuestos. En JSON son números (`1234.5`); en el código se convierten a centavos enteros y el formato `Bs 1.234,50` se aplica solo al mostrarlos. | §4.1, ARQUITECTURA §3 |
| Ids en minúsculas con guiones y número (`cpu-001`). Las claves técnicas están en inglés; los textos visibles, en español. | RT-07, §6 |
| Los datos son ficticios; las imágenes son enlaces a internet con imagen de respaldo local. | §8, RF-07 |

**Nomenclatura oficial:** la de los archivos JSON actuales (`cpu`, `motherboard`, `tdpW`, `totalGb`, `watts`, `optionalWhen`, `minSubtotal`, `flatCost`…). Si un documento difiere, se corrige el documento, no el JSON.

## 2. Mapa de archivos

### 2.1 Archivos JSON (carpeta `data/`)

Todos son **arrays** en la raíz, salvo `settings.json`, que es un objeto con `schemaVersion`.

| Archivo | Raíz | Contenido | Sección |
| ------- | ---- | --------- | ------- |
| `data/categories.json` | array | Categorías, paso del configurador, obligatoriedad y multiplicidad. | 3 |
| `data/products.json` | array | Catálogo (40 productos) con especificaciones y compatibilidad. | 4 |
| `data/compatibility.json` | array | Reglas de compatibilidad y sus mensajes. | 5 |
| `data/promotions.json` | array | Códigos promocionales. | 6 |
| `data/settings.json` | objeto | Moneda, envío, vigencias, umbrales y consumo base. | 7 |
| `data/presets.json` | array | Configuraciones predefinidas (RF-OP-01). | 8 |

### 2.2 Claves de LocalStorage

| Clave | Contenido | Sección |
| ----- | --------- | ------- |
| `cart` | Líneas del carrito y código promocional. | 9.1 |
| `builds` | Configuraciones guardadas. | 9.2 |
| `quotes` | Cotizaciones generadas (`quoteNumber`). | 9.3 |
| `orders` | **Historial de pedidos (`orderNumber`).** | 10 |
| `stock` | Unidades vendidas por producto. | 9.4 |
| `wishlist` | Lista de deseos (opcional, RF-OP-02). | 9.5 |
| `theme` | Tema claro/oscuro (opcional, RF-OP-03). | 9.5 |

### 2.3 Relaciones entre entidades

```mermaid
erDiagram
    CATEGORY ||--o{ PRODUCT : "clasifica"
    PRODUCT ||--o{ CART_LINE : "se agrega como"
    BUILD ||--o{ CART_LINE : "se copia como paquete"
    BUILD }o--o{ PRODUCT : "contiene (1 por categoría; N en storage)"
    BUILD ||--o{ QUOTE : "genera"
    CART_LINE }o--|| ORDER : "se convierte en (snapshot)"
    PROMOTION ||--o{ ORDER : "se aplica a (máx. 1)"
    PRODUCT ||--o{ STOCK_SOLD : "descuenta"
    ORDER ||--o{ STOCK_SOLD : "registra"
```

## 3. Categorías — `data/categories.json`

### 3.1 Estructura

```json
[
  { "id": "cpu", "name": "Procesador", "step": 1, "required": true, "multiple": false },
  {
    "id": "gpu", "name": "Tarjeta gráfica", "step": 4, "required": true, "multiple": false,
    "optionalWhen": "cpu.integratedGraphics",
    "note": "Opcional si el procesador tiene gráficos integrados."
  }
]
```

### 3.2 Campos

| Campo | Tipo | Obligatorio | Descripción |
| ----- | ---- | ----------- | ----------- |
| `id` | string | Sí | Identificador único. Es la referencia `category` de los productos. |
| `name` | string | Sí | Nombre visible (español). |
| `step` | number \| null | Sí | Paso en el configurador (1–8). `null` si no participa (Periféricos). También define el orden en filtros y menús. |
| `required` | boolean | Sí | `true` si el componente es obligatorio en el configurador. |
| `multiple` | boolean | Sí | `true` si se admiten varias unidades (almacenamiento, periféricos). |
| `optionalWhen` | string | No | Condición `<categoría>.<campo de compat>` que vuelve opcional un componente obligatorio. Si el componente elegido en esa categoría cumple el campo (`true`), el paso se puede omitir. Hoy: `cpu.integratedGraphics` (GPU) y `cpu.coolerIncluded` (refrigeración). |
| `note` | string | No | Texto de ayuda para la interfaz. |

### 3.3 Contenido completo

| `id` | `name` | `step` | `required` | `multiple` | `optionalWhen` |
| ---- | ------ | :----: | :--------: | :--------: | -------------- |
| `cpu` | Procesador | 1 | Sí | No | — |
| `motherboard` | Placa madre | 2 | Sí | No | — |
| `ram` | Memoria RAM | 3 | Sí | No | — |
| `gpu` | Tarjeta gráfica | 4 | Sí | No | `cpu.integratedGraphics` |
| `storage` | Almacenamiento | 5 | Sí (≥ 1 unidad) | **Sí** | — |
| `psu` | Fuente de poder | 6 | Sí | No | — |
| `case` | Gabinete | 7 | Sí | No | — |
| `cooler` | Refrigeración | 8 | Sí | No | `cpu.coolerIncluded` |
| `peripherals` | Periféricos | `null` | No | Sí | — |

> `required: true` con `optionalWhen` representa lo que RF-18 llama «opcional condicionado»: la regla vive en el dato y no en el código.
> **Periféricos** se venden como productos sueltos (catálogo y carrito); no participan en el configurador ni en los paquetes.

## 4. Productos — `data/products.json`

### 4.1 Estructura

```json
{
  "id": "cpu-001",
  "name": "AMD Ryzen 5 7600",
  "brand": "AMD",
  "category": "cpu",
  "price": 1590,
  "discount": 0,
  "stock": 14,
  "tag": null,
  "image": "https://thumb.wikimedia.org/…/960px-AMD_Ryzen_5_7600_bottom_IMGP6779_smial_wp.jpg",
  "description": "Procesador de 6 núcleos y 12 hilos con arquitectura Zen 4…",
  "createdAt": "2026-03-02",
  "specs": {
    "Núcleos / hilos": "6 / 12",
    "Socket": "AM5",
    "TDP": "65 W"
  },
  "compat": {
    "socket": "AM5",
    "tdpW": 65,
    "integratedGraphics": true,
    "coolerIncluded": true
  }
}
```

### 4.2 Campos comunes

| Campo | Tipo | Obligatorio | Descripción | Requerimiento |
| ----- | ---- | ----------- | ----------- | ------------- |
| `id` | string | Sí | Identificador único y estable (`cpu-001`). Se usa en rutas (`#/producto/:id`), carrito y pedidos. | RF-02, RT-07 |
| `name` | string | Sí | Nombre comercial. Entra en la búsqueda. | RF-02, RF-08 |
| `brand` | string | Sí | Marca. Alimenta el filtro por marca. | RF-11 |
| `category` | string | Sí | Referencia a `categories[].id`. | RF-03 |
| `price` | number | Sí | Precio de lista en Bs, **antes** del descuento. Mayor que 0. | RF-02, §4.1 |
| `discount` | number | Sí | Descuento propio en %, de 0 a 100. `0` = sin descuento. | RF-02, §4.2 |
| `stock` | integer | Sí | Unidades en el JSON (≥ 0). El stock efectivo resta lo vendido. | RF-06, §4.4 |
| `tag` | string \| null | Sí | `"new"`, `"sale"`, `"bestseller"` o `null`. El texto visible («Nuevo», «Oferta», «Más vendido») sale de `settings.tags`. | RF-02, RF-04 |
| `image` | string (URL) | Sí | Imagen. Si falla, se usa `settings.fallbackImage`. | RF-07 |
| `description` | string | Sí | Descripción corta. | RF-14 |
| `createdAt` | string (`AAAA-MM-DD`) | Sí | Fecha de alta; permite ordenar por «más recientes». | RF-05 |
| `specs` | object | Sí | Especificaciones **para mostrar** (etiqueta → texto, en español). | RF-14 |
| `compat` | object | Sí | Datos **para validar** compatibilidad (valores tipados). `{}` en periféricos. | RF-16, RF-20 |

### 4.3 `specs` frente a `compat`

- **`specs`** es texto para la tabla del detalle (RF-14). Se renderiza tal cual y la búsqueda lo recorre (RF-08).
- **`compat`** son valores tipados que consume el validador de compatibilidad. Nunca se interpretan desde texto. El detalle los muestra de forma legible (socket, tipo de memoria, consumo, tamaño) para cumplir RF-16.

### 4.4 Campos de `compat` por categoría

| Categoría | Campo | Tipo | Valores / ejemplo | Regla que lo usa |
| --------- | ----- | ---- | ----------------- | ---------------- |
| `cpu` | `socket` | string | `AM4`, `AM5`, `LGA1700` | `cpu-socket`, `cooler-socket` |
| `cpu` | `tdpW` | number (W) | `65` | `psu-power`, `cooler-tdp` |
| `cpu` | `integratedGraphics` | boolean | `true` | `optionalWhen` de GPU |
| `cpu` | `coolerIncluded` | boolean | `false` | `optionalWhen` de refrigeración |
| `motherboard` | `socket` | string | `AM5` | `cpu-socket` |
| `motherboard` | `memoryType` | string | `DDR4`, `DDR5` | `ram-type` |
| `motherboard` | `ramSlots` | integer | `4` | `ram-slots` |
| `motherboard` | `maxRamGb` | integer | `128` | `ram-capacity` |
| `motherboard` | `formFactor` | string | `ATX`, `mATX`, `ITX` | `motherboard-case` |
| `motherboard` | `m2Slots` | integer | `2` | `storage-m2` |
| `motherboard` | `sataPorts` | integer | `4` | `storage-sata` |
| `ram` | `memoryType` | string | `DDR4`, `DDR5` | `ram-type` |
| `ram` | `totalGb` | integer | `32` (capacidad **total del kit**) | `ram-capacity` |
| `ram` | `modules` | integer | `2` (módulos del kit) | `ram-slots` |
| `ram` | `speedMhz` | integer | `5600` | Informativo |
| `gpu` | `lengthMm` | integer | `285` | `gpu-length` |
| `gpu` | `tdpW` | number (W) | `170` | `psu-power` |
| `storage` | `interface` | string | `NVMe`, `SATA` | `storage-m2`, `storage-sata` |
| `storage` | `formFactor` | string | `M.2`, `2.5`, `3.5` | Informativo |
| `psu` | `watts` | integer (W) | `650` | `psu-power` |
| `psu` | `formFactor` | string | `ATX`, `SFX` | `psu-case` |
| `case` | `supportedFormFactors` | string[] | `["ATX","mATX","ITX"]` | `motherboard-case` |
| `case` | `psuFormFactors` | string[] | `["ATX"]` | `psu-case` |
| `case` | `maxGpuLengthMm` | integer | `330` | `gpu-length` |
| `case` | `maxCoolerHeightMm` | integer | `165` | `cooler-height` |
| `cooler` | `sockets` | string[] | `["AM4","AM5","LGA1700"]` | `cooler-socket` |
| `cooler` | `maxTdpW` | number (W) | `180` | `cooler-tdp` |
| `cooler` | `heightMm` | integer | `158` | `cooler-height` |
| `peripherals` | — | — | `{}` | — |

### 4.5 Precio efectivo (derivado, no se guarda)

```
precioFinal = price × (1 − discount / 100)
```

Se calcula en tiempo de ejecución (en centavos enteros). **No se guarda `finalPrice` en el catálogo**, para no duplicar datos.

### 4.6 Stock efectivo (derivado, no se guarda)

```
stockEfectivo = product.stock − (localStorage.stock.data[product.id] ?? 0)
```

| Estado | Condición |
| ------ | --------- |
| Agotado | `stockEfectivo ≤ 0` (no se puede agregar al carrito) |
| Pocas unidades | `0 < stockEfectivo ≤ settings.stock.lowStockThreshold` |
| En stock | `stockEfectivo > settings.stock.lowStockThreshold` |

### 4.7 Validaciones del catálogo

Se aplican al cargar `products.json`. Un producto inválido se omite y se registra en consola (en inglés). Si el archivo no es JSON válido, se muestra el error con «Reintentar» (RT-08).

- `id` único en todo el archivo.
- `category` existe en `categories.json`.
- `price > 0`; `discount` entre 0 y 100; `stock` entero ≥ 0.
- `tag` es `null` o una clave de `settings.tags`.
- `compat` contiene todos los campos de su categoría (sección 4.4).
- Los 8 pasos del configurador tienen al menos **3 productos** (RF-01).
- El catálogo tiene **al menos 30 productos** (RF-01).

## 5. Compatibilidad — `data/compatibility.json`

Cada regla declara su `id`, un `type` (cómo se compara), los operandos `left` y `right` (rutas `categoría.campo`) y el mensaje en español con los marcadores `{left}` y `{right}`. La lógica de cada `type` vive en el código (`compatibility/rules.js`); el JSON aporta los campos que se cruzan y los textos (RF-19, RF-20).

```json
{
  "id": "cpu-socket",
  "type": "equals",
  "left": "cpu.socket",
  "right": "motherboard.socket",
  "message": "El procesador usa socket {left} y la placa madre es {right}."
}
```

| `type` | Comparación |
| ------ | ----------- |
| `equals` | `left === right` |
| `lte` | `left ≤ right` |
| `includes` | la lista `left` contiene el valor `right` |
| `countLte` | cantidad de unidades de `storage` con ese filtro `≤ right` |
| `power` | consumo con margen (abajo) `≤ right` |

| `id` de regla | Tipo | Cruza (`left` → `right`) |
| ------------- | ---- | ------------------------ |
| `cpu-socket` | `equals` | `cpu.socket` = `motherboard.socket` |
| `ram-type` | `equals` | `ram.memoryType` = `motherboard.memoryType` |
| `ram-capacity` | `lte` | `ram.totalGb` ≤ `motherboard.maxRamGb` |
| `ram-slots` | `lte` | `ram.modules` ≤ `motherboard.ramSlots` |
| `motherboard-case` | `includes` | `case.supportedFormFactors` ∋ `motherboard.formFactor` |
| `gpu-length` | `lte` | `gpu.lengthMm` ≤ `case.maxGpuLengthMm` |
| `psu-power` | `power` | `cpu.tdpW + gpu.tdpW + settings.power.basePowerW` (con margen) ≤ `psu.watts` |
| `psu-case` | `includes` | `case.psuFormFactors` ∋ `psu.formFactor` |
| `storage-m2` | `countLte` | unidades `storage[interface=NVMe]` ≤ `motherboard.m2Slots` |
| `storage-sata` | `countLte` | unidades `storage[interface=SATA]` ≤ `motherboard.sataPorts` |
| `cooler-socket` | `includes` | `cooler.sockets` ∋ `cpu.socket` |
| `cooler-tdp` | `lte` | `cpu.tdpW` ≤ `cooler.maxTdpW` |
| `cooler-height` | `lte` | `cooler.heightMm` ≤ `case.maxCoolerHeightMm` |

**Consumo estimado** (regla `psu-power`):

```
consumo   = cpu.tdpW + (gpu?.tdpW ?? 0) + settings.power.basePowerW
requerido = consumo × (1 + settings.power.marginPercent / 100)
válida si psu.watts ≥ requerido
```

En el mensaje de `psu-power`, `{left}` es el valor **requerido** (ya con margen).

## 6. Promociones — `data/promotions.json`

```json
{
  "code": "ARMATUPC",
  "description": "Bs 300 de descuento en compras desde Bs 8.000",
  "type": "fixed",
  "value": 300,
  "minSubtotal": 8000,
  "validFrom": "2026-06-01",
  "validUntil": "2027-06-30"
}
```

| Campo | Tipo | Descripción |
| ----- | ---- | ----------- |
| `code` | string | Código en mayúsculas. La comparación no distingue mayúsculas/minúsculas. |
| `description` | string | Texto para mostrar al usuario. |
| `type` | `"percent"` \| `"fixed"` | Porcentual o monto fijo en Bs. |
| `value` | number | Porcentaje (0–100) o monto en Bs, según `type`. |
| `minSubtotal` | number | Subtotal mínimo (ya con descuentos de producto) para que aplique. `0` = sin mínimo. |
| `validFrom`, `validUntil` | `AAAA-MM-DD` | Vigencia inclusiva. |

El archivo incluye a propósito un código vencido (`BLACKFRIDAY`) y uno aún no vigente (`NAVIDAD2027`) para probar los rechazos.

Motivos de rechazo mostrados en español (RF-32): código inexistente, aún no vigente, vencido, o subtotal menor al mínimo (indicando cuánto falta).

## 7. Configuración — `data/settings.json`

```json
{
  "schemaVersion": 1,
  "currency": { "code": "BOB", "symbol": "Bs", "locale": "es-BO", "decimals": 2 },
  "shipping": { "flatCost": 35, "freeFrom": 2000 },
  "stock": { "lowStockThreshold": 5 },
  "power": { "basePowerW": 75, "marginPercent": 20 },
  "budget": { "warningPercent": 90 },
  "quote": { "prefix": "COT", "validityDays": 7 },
  "order": { "prefix": "ORD" },
  "tags": { "new": "Nuevo", "sale": "Oferta", "bestseller": "Más vendido" },
  "fallbackImage": "assets/img/fallback-product.svg"
}
```

| Campo | Descripción | Requerimiento |
| ----- | ----------- | ------------- |
| `currency` | Moneda y formato (`Bs 1.234,50`). | §4.1 |
| `shipping.flatCost` / `shipping.freeFrom` | Envío fijo y monto desde el cual es gratis. | §4.3 |
| `stock.lowStockThreshold` | Umbral de «pocas unidades». | §4.4 |
| `power.basePowerW` / `power.marginPercent` | Consumo base del resto de componentes y margen de seguridad. | §5 |
| `budget.warningPercent` | Porcentaje de presupuesto que dispara el aviso (90 %). | RF-23 |
| `quote.prefix` / `quote.validityDays` | Prefijo del folio y vigencia (7 días). | RF-26 |
| `order.prefix` | Prefijo del número de pedido. | RF-41 |
| `tags` | Texto visible de cada etiqueta de producto. | RF-02 |
| `fallbackImage` | Imagen de respaldo **local** (`assets/img/fallback-product.svg`, se crea al implementar), para que funcione sin internet. | RF-07 |

## 8. Configuraciones predefinidas — `data/presets.json` (opcional)

Mejora RF-OP-01. Un preset tiene la forma de `components` de una configuración guardada (sección 9.2), sin fechas ni presupuesto.

```json
{
  "id": "preset-design",
  "name": "Diseño",
  "description": "Estación de trabajo para edición de video, 3D y diseño gráfico.",
  "components": {
    "cpu": "cpu-004",
    "motherboard": "mb-001",
    "ram": "ram-003",
    "gpu": "gpu-003",
    "storage": ["sto-002", "sto-004"],
    "psu": "psu-003",
    "case": "case-003",
    "cooler": "cool-003"
  }
}
```

Los valores son ids de producto existentes, `null` si el paso opcional se omite, y un **array** en `storage`. Al cargarlo se validan igual que una selección manual. Los tres presets actuales (Gamer, Oficina, Diseño) cumplen todas las reglas de la sección 5.

## 9. Estructuras en LocalStorage

Todas las claves usan el mismo sobre:

```json
{ "version": 1, "data": [] }
```

Si falta, está corrupto o la versión no coincide y no hay migración, la clave se reinicia a su valor vacío sin romper la aplicación (RNF-05).

### 9.1 `cart`

Solo **referencias y cantidades** (RF-33), más el código promocional aplicado.

```json
{
  "version": 1,
  "data": {
    "lines": [
      { "type": "product", "refId": "cpu-001", "qty": 1 },
      { "type": "product", "refId": "per-001", "qty": 2 },
      {
        "type": "build",
        "lineId": "bld-20261203-a1b2",
        "name": "PC para oficina",
        "components": {
          "cpu": "cpu-005", "motherboard": "mb-002", "ram": "ram-002", "gpu": null,
          "storage": ["sto-003"], "psu": "psu-002", "case": "case-001", "cooler": null
        },
        "qty": 1
      }
    ],
    "promoCode": "BIENVENIDO10"
  }
}
```

| Campo | Descripción |
| ----- | ----------- |
| `type` | `"product"` o `"build"` (paquete, RF-28). |
| `refId` | (`product`) id de producto. |
| `lineId`, `name`, `components` | (`build`) identificador de la línea, nombre y **copia de los ids** de componentes: editar o borrar la configuración guardada no altera el carrito. Puede agregarse una configuración sin guardarla (RF-27). |
| `qty` | Entero ≥ 1. |
| `promoCode` | Código aplicado o `null`. Se revalida al calcular totales. |

**Regla de stock (RF-29):** para cada producto, `cantidadSuelta + Σ(qty de cada paquete que lo contiene) ≤ stockEfectivo`.

**Línea no disponible (RF-34):** se calcula al renderizar, no se guarda. Es no disponible si algún producto involucrado tiene `stockEfectivo` insuficiente o dejó de existir en el catálogo.

### 9.2 `builds` — configuraciones guardadas

```json
{
  "version": 1,
  "data": [
    {
      "id": "bld-20261203-a1b2",
      "name": "PC para oficina",
      "createdAt": "2026-12-03T14:22:10-04:00",
      "updatedAt": "2026-12-03T14:22:10-04:00",
      "budget": 6000,
      "components": {
        "cpu": "cpu-005",
        "motherboard": "mb-002",
        "ram": "ram-002",
        "gpu": null,
        "storage": ["sto-003"],
        "psu": "psu-002",
        "case": "case-001",
        "cooler": null
      }
    }
  ]
}
```

| Campo | Descripción |
| ----- | ----------- |
| `id` | `bld-AAAAMMDD-xxxx` (sufijo aleatorio corto). |
| `name` | Nombre dado por el usuario, 3–40 caracteres (RF-24). |
| `budget` | Presupuesto máximo en Bs, o `null` si no se definió (RF-23, RUI-04). |
| `components` | Una entrada por categoría del configurador (pasos 1–8): id de producto, `null` (paso opcional omitido o vacío) y, en `storage`, un **array** de ids (≥ 1 para estar completa). |

No guarda precios ni totales: se recalculan con el catálogo vigente. Solo se puede guardar si están los componentes obligatorios (RF-18). Si un id ya no existe, ese componente se marca inválido (RF-21).

### 9.3 `quotes` — cotizaciones

Documento histórico **con snapshot**: debe poder reimprimirse tal como se generó (RF-26).

```json
{
  "version": 1,
  "data": [
    {
      "quoteNumber": "COT-20261203-001",
      "createdAt": "2026-12-03T14:30:00-04:00",
      "validUntil": "2026-12-10",
      "buildId": "bld-20261203-a1b2",
      "buildName": "PC para oficina",
      "items": [
        {
          "productId": "cpu-005",
          "name": "AMD Ryzen 5 5600G",
          "category": "cpu",
          "unitPrice": 1250.0,
          "discount": 10,
          "finalPrice": 1125.0
        }
      ],
      "subtotal": 1250.0,
      "productDiscounts": 125.0,
      "total": 1125.0,
      "estimatedPowerW": 165
    }
  ]
}
```

- `quoteNumber` sigue `COT-AAAAMMDD-NNN` (prefijo en `settings.quote.prefix`). `NNN` es el consecutivo del día, desde `001`, calculado con las cotizaciones existentes de esa fecha. La ruta es `#/cotizacion/:quoteNumber`.
- `validUntil` = fecha de creación + `settings.quote.validityDays`.
- `items` incluye una fila por unidad de producto; en `storage` pueden ser varias.
- `subtotal` = Σ `unitPrice`; `productDiscounts` = Σ (`unitPrice` − `finalPrice`); `total` = `subtotal` − `productDiscounts`.
- La cotización **no incluye** envío ni código promocional: eso ocurre solo en la orden.

### 9.4 `stock` — unidades vendidas

```json
{ "version": 1, "data": { "cpu-001": 3, "per-001": 2 } }
```

Mapa `productId → unidades vendidas`. Se incrementa al confirmar una orden (RF-41). Los paquetes se **expanden**: comprar un paquete suma 1 por cada componente (por cada unidad de `storage`). Si falta el `productId`, se asume 0.

### 9.5 `wishlist` y `theme` (opcionales)

```json
{ "version": 1, "data": ["cpu-001", "gpu-002"] }
```

```json
{ "version": 1, "data": "dark" }
```

`theme` admite `"light"` o `"dark"`. Si la clave no existe, se usa la preferencia del sistema operativo (RF-OP-03).

## 10. Órdenes de compra — clave `orders`

Cada orden es un **documento inmutable** con copia completa de lo comprado: si cambia el catálogo, el historial (RF-42) sigue mostrando lo que se pagó.

### 10.1 Estructura

```json
{
  "version": 1,
  "data": [
    {
      "orderNumber": "ORD-20261203-001",
      "createdAt": "2026-12-03T15:05:42-04:00",
      "status": "confirmed",
      "items": [
        {
          "type": "product",
          "refId": "per-001",
          "name": "Logitech G703 Lightspeed",
          "qty": 2,
          "unitPrice": 300.0,
          "discount": 0,
          "finalUnitPrice": 300.0,
          "lineTotal": 600.0
        },
        {
          "type": "build",
          "refId": "bld-20261203-a1b2",
          "name": "PC para oficina",
          "qty": 1,
          "unitPrice": 5000.0,
          "discount": 0,
          "finalUnitPrice": 4780.0,
          "lineTotal": 4780.0,
          "components": [
            {
              "productId": "cpu-005",
              "name": "AMD Ryzen 5 5600G",
              "category": "cpu",
              "unitPrice": 1250.0,
              "discount": 10,
              "finalPrice": 1125.0
            }
          ]
        }
      ],
      "totals": {
        "subtotal": 5600.0,
        "productDiscounts": 220.0,
        "subtotalAfterProductDiscounts": 5380.0,
        "promoDiscount": 538.0,
        "shipping": 0.0,
        "total": 4842.0
      },
      "promo": { "code": "BIENVENIDO10", "type": "percent", "value": 10, "discountApplied": 538.0 },
      "delivery": {
        "fullName": "Juan Pérez Mamani",
        "phone": "70123456",
        "email": "juan@ejemplo.com",
        "city": "La Paz",
        "address": "Av. Arce 1234, Sopocachi"
      },
      "payment": { "method": "visa" }
    }
  ]
}
```

> Los valores del ejemplo ilustran la forma; no son un cálculo exacto del catálogo.

### 10.2 Campos de la orden

| Campo | Tipo | Descripción | Requerimiento |
| ----- | ---- | ----------- | ------------- |
| `orderNumber` | string | `ORD-AAAAMMDD-NNN` (prefijo en `settings.order.prefix`). `NNN` es el consecutivo del día, desde `001`. Ruta: `#/pedido/:orderNumber`. | RF-41 |
| `createdAt` | string (ISO 8601) | Fecha y hora de la compra simulada. | RF-42 |
| `status` | string | Siempre `"confirmed"`; el campo queda para ampliaciones futuras. | RF-41 |
| `items` | array | Líneas compradas (snapshot). Ver 10.3. | RF-40, RF-42 |
| `totals` | object | Totales calculados. Ver 10.4. | RF-31, RF-40 |
| `promo` | object \| null | Código aplicado o `null`. Solo uno por orden. | RF-32, §4.2 |
| `delivery` | object | Datos de entrega. Ver 10.5. | RF-37, RF-42 |
| `payment` | object | Método de pago simulado. Ver 10.6. | RF-39 |

### 10.3 Líneas (`items[]`)

| Campo | Tipo | Aplica a | Descripción |
| ----- | ---- | -------- | ----------- |
| `type` | `"product"` \| `"build"` | Ambos | Tipo de línea. |
| `refId` | string | Ambos | Id de producto o `lineId` del paquete (solo referencia histórica). |
| `name` | string | Ambos | Nombre en el momento de la compra. |
| `qty` | integer | Ambos | Unidades compradas. |
| `unitPrice` | number | Ambos | Precio de lista unitario (producto) o suma de precios de lista de los componentes (paquete). |
| `discount` | number | Ambos | Descuento % del producto. En un paquete es `0`: sus descuentos están en cada componente. |
| `finalUnitPrice` | number | Ambos | Precio unitario con descuento. En un paquete, suma de los `finalPrice` de sus componentes (§4.2.4). |
| `lineTotal` | number | Ambos | `finalUnitPrice × qty`. |
| `components` | array | `build` | Componentes con su snapshot (misma forma que `items` de la cotización, sección 9.3). |

### 10.4 Totales (`totals`)

Siguen el orden de REQUERIMIENTOS §4.2 y §4.3:

| Campo | Fórmula |
| ----- | ------- |
| `subtotal` | Σ `unitPrice × qty` (precio de lista). |
| `productDiscounts` | Σ (`unitPrice − finalUnitPrice`) × `qty`. |
| `subtotalAfterProductDiscounts` | `subtotal − productDiscounts`. Base para validar el mínimo del código. |
| `promoDiscount` | `percent`: `subtotalAfterProductDiscounts × value / 100`; `fixed`: `value`. Nunca mayor que `subtotalAfterProductDiscounts`. |
| `shipping` | `0` si `subtotalAfterProductDiscounts − promoDiscount ≥ shipping.freeFrom`; si no, `shipping.flatCost`. **El mínimo se mide después del código promocional** (decisión confirmada, REQUERIMIENTOS §4.3). |
| `total` | `max(0, subtotalAfterProductDiscounts − promoDiscount + shipping)`. |

### 10.5 Datos de entrega (`delivery`)

| Campo | Validación (RF-38) |
| ----- | ------------------ |
| `fullName` | Obligatorio, texto no vacío. |
| `phone` | 8 dígitos; se guarda como **string**. |
| `email` | Formato de correo válido. |
| `city` | Obligatorio. |
| `address` | Obligatorio. |

### 10.6 Pago (`payment`) y datos que **no** se guardan

| Campo | Descripción |
| ----- | ----------- |
| `method` | `"visa"`, `"mastercard"`, `"paypal"` o `"qr"` (RF-39). |

El número de tarjeta, la fecha de expiración y el CVV se validan en el formulario y se descartan: **nada de la tarjeta llega a LocalStorage**, ni siquiera parcialmente. Con PayPal o QR no se piden datos de tarjeta (RUI-03).

### 10.7 Qué ocurre al confirmar una orden (RF-41)

Si algún paso falla, no se persiste nada:

1. Revalidar el carrito contra el stock efectivo actual (RF-34).
2. Validar el formulario de checkout (RF-38).
3. Construir la orden con el snapshot de precios y totales.
4. Generar `orderNumber` (consecutivo del día según las órdenes existentes).
5. Agregar la orden a `orders`.
6. Incrementar `stock` por cada producto comprado (expandiendo paquetes).
7. Vaciar `cart`.
8. Navegar a `#/pedido/:orderNumber`.

## 11. Reglas de integridad

| Regla | Cómo se garantiza |
| ----- | ----------------- |
| Un producto no se vende por encima de su stock efectivo. | Validación al agregar, al cambiar cantidad y de nuevo al confirmar. |
| El historial no cambia si cambia el catálogo. | Órdenes y cotizaciones guardan snapshot. |
| Los precios del carrito siempre son los vigentes. | El carrito guarda solo ids y `qty`. |
| Ningún dato de pago persiste. | Solo se guarda `payment.method`. |
| Los datos corruptos no rompen la app. | Sobre `{ version, data }` + reinicio de la clave afectada. |
| Un JSON ausente o malformado no deja pantalla en blanco. | Mensaje en español con «Reintentar» (RT-08). |
| Consecutivos sin colisión. | `NNN` se calcula con las cotizaciones u órdenes del mismo día ya guardadas. |

## 12. Trazabilidad con los requerimientos

| Requerimiento | Dónde se cubre |
| ------------- | -------------- |
| RF-01, RF-02, RF-03 | Secciones 3 y 4 |
| RF-05 (más recientes) | `createdAt`, sección 4.2 |
| RF-06, §4.4 (stock efectivo) | Secciones 4.6 y 9.4 |
| RF-07 | `image` y `settings.fallbackImage` |
| RF-16, RF-19, RF-20, §5 | Secciones 4.4 y 5 |
| RF-17, RF-18 (multiplicidad, obligatorios y opcionales) | `categories.multiple`, `required`, `optionalWhen` |
| RF-23 | `budget` en 9.2 y `budget.warningPercent` en 7 |
| RF-24, RF-25 | `builds`, sección 9.2 |
| RF-26 | `quotes`, sección 9.3 |
| RF-28, RF-29, RF-33, RF-34 | `cart`, sección 9.1 |
| RF-31, RF-32, §4.2, §4.3 | Secciones 6, 7 y 10.4 |
| RF-37 a RF-42 | Sección 10 |
| RNF-05 | Sobre `{ version, data }`, sección 9 |
| RF-OP-01, RF-OP-02, RF-OP-03 | Secciones 8 y 9.5 |

## 13. Siguiente paso

Con este modelo alineado, la generación incremental (paso 5) sigue el orden de [ARQUITECTURA.md](ARQUITECTURA.md) §14, empezando por el esqueleto y la infraestructura de datos. Al implementar hay que crear `assets/img/fallback-product.svg`.
