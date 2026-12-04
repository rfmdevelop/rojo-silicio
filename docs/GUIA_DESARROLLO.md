# Guía de desarrollo: recetas de cambios frecuentes

Cada receta lista los archivos que se tocan, **en orden**, y la prueba que se agrega. Antes de empezar, lee las reglas de [CONTRIBUIR.md](CONTRIBUIR.md) y el mapa de capas de [ARQUITECTURA.md](ARQUITECTURA.md).

Comandos de verificación al terminar cualquier receta: `npm test` y `npm run lint`.

---

## Receta 1. Agregar un producto

Solo se edita `data/products.json`. No hace falta tocar código.

1. Agrega un objeto con estos campos (todos obligatorios):

   | Campo | Regla |
   | ----- | ----- |
   | `id` | Texto único, por ejemplo `cpu-009` |
   | `name`, `brand`, `description`, `image` | Texto no vacío. `image` es una URL o una ruta local |
   | `category` | Un `id` de `data/categories.json` (`cpu`, `motherboard`, `ram`, `gpu`, `storage`, `psu`, `case`, `cooler`, `peripherals`) |
   | `price` | Número mayor que 0, **en Bs** (el código lo pasa a céntimos) |
   | `discount` | Porcentaje de 0 a 100 |
   | `stock` | Entero mayor o igual a 0 |
   | `tag` | `null`, `new`, `sale` o `bestseller` (los de `settings.tags`) |
   | `createdAt` | `AAAA-MM-DD` |
   | `specs` | Objeto con las especificaciones que se muestran en el detalle |
   | `compat` | Objeto con los campos que exige la categoría (ver más abajo) |

2. Campos de `compat` por categoría (definidos en `REQUIRED_COMPAT`, `src/domain/catalog-validation.js`):

   | Categoría | Campos |
   | --------- | ------ |
   | `cpu` | `socket`, `tdpW`, `integratedGraphics`, `coolerIncluded` |
   | `motherboard` | `socket`, `memoryType`, `ramSlots`, `maxRamGb`, `formFactor`, `m2Slots`, `sataPorts` |
   | `ram` | `memoryType`, `modules`, `totalGb` |
   | `gpu` | `lengthMm`, `tdpW` |
   | `storage` | `interface` |
   | `psu` | `watts`, `formFactor` |
   | `case` | `supportedFormFactors`, `psuFormFactors`, `maxGpuLengthMm`, `maxCoolerHeightMm` |
   | `cooler` | `sockets`, `maxTdpW`, `heightMm` |
   | `peripherals` | ninguno |

3. Los valores de `socket`, `memoryType` y `formFactor` deben escribirse **igual** que en los productos existentes; las reglas comparan texto exacto.

**Qué pasa si te equivocas:** un producto inválido se **omite** y la consola muestra una advertencia en inglés (`Product #N … skipped: …`). Si falla el archivo entero, la app muestra un error en español con «Reintentar». Abre la consola del navegador después de editar.

**Prueba:** no hace falta una nueva. `npm test` ya valida los JSON reales (`tests/data/data-files.test.js`, `tests/domain/catalog-validation.test.js`). Si tu producto entra en una plantilla, ver receta 4.

---

## Receta 2. Agregar una categoría

1. `data/categories.json`: agrega `id`, `name`, `step` (número de paso del configurador, o `null` si no es un paso), `required`, `multiple` y, si aplica, `optionalWhen`.
2. Si la categoría es un paso del configurador, define sus campos de compatibilidad en `REQUIRED_COMPAT` (`src/domain/catalog-validation.js`) y agrega productos (mínimo 3 por paso, `MIN_PER_STEP`).
3. Si participa en reglas, ver receta 3.
4. Actualiza las pruebas que cuentan pasos o categorías y `MODELADO_DATOS.md` §4.
5. Revisa la interfaz del configurador: hoy está pensada para 8 pasos (barra de pasos, medidor, plantillas).

Esta receta toca más que las demás; conviene acordarla antes con el equipo.

---

## Receta 3. Agregar o cambiar una regla de compatibilidad

Las reglas viven en `data/compatibility.json` y las evalúa `src/domain/compatibility/rules.js`. Una regla es:

```json
{
  "id": "cpu-socket",
  "type": "equals",
  "left": "cpu.socket",
  "right": "motherboard.socket",
  "message": "El procesador usa socket {left} y la placa madre es {right}."
}
```

- `type` puede ser `equals`, `lte`, `includes`, `countLte` o `power`.
- `left` y `right` son rutas `categoria.campo` (de `compat`) o valores de `settings.`.
- `message` está en español y usa `{left}` y `{right}`.

**Para una regla con un tipo ya existente**

1. Agrega la regla a `data/compatibility.json`.
2. Si usa un campo de `compat` nuevo, agrégalo a `REQUIRED_COMPAT` y a todos los productos de esa categoría.
3. Prueba en `tests/domain/compatibility.test.js`: un caso que cumple y uno que falla, con su mensaje.

`tests/data/data-files.test.js` comprueba que la regla solo nombre categorías que existen.

**Para un tipo de regla nuevo**

1. Agrega el evaluador al objeto `EVALUATORS` en `src/domain/compatibility/rules.js`.
2. Acepta el tipo en `shapeProblems.compatibility` (`src/domain/data-shape.js`).
3. Prueba el evaluador en `tests/domain/compatibility.test.js`.
4. Documenta el tipo en `MODELADO_DATOS.md` y las reglas en `REQUERIMIENTOS.md` §5.

---

## Receta 4. Cambiar plantillas (presets), códigos promocionales o envío

Son solo datos:

| Qué | Archivo | Notas |
| --- | ------- | ----- |
| Plantilla | `data/presets.json` | `components` usa un id de producto por categoría (`storage` es una lista). Una prueba exige que existan los productos |
| Código promocional | `data/promotions.json` | `code`, `description`, `type` (`percent` o `fixed`), `value`, `minSubtotal`, `validFrom`, `validUntil` |
| Envío, umbral de stock bajo, potencia, vigencia de cotización, prefijos | `data/settings.json` | Bloques `shipping`, `stock`, `power`, `budget`, `quote`, `order`, `tags` |

Al agregar un código promocional, escribe su prueba en `tests/domain/promotion-pricing.test.js` si cambia el cálculo. Un código nuevo con tipo ya conocido no necesita código.

Una plantilla pasa por las mismas reglas que una elección manual (`makePresets` usa `select-component`). Si un componente de la plantilla es incompatible, se omite y se avisa; revisa el resultado con la app corriendo.

---

## Receta 5. Agregar un caso de uso (de dominio a pantalla)

Ejemplo: una función nueva «X». Este es el orden que sigue el resto del proyecto.

1. **Dominio** (`src/domain/x.js`): funciones puras, sin DOM ni `localStorage`. Dinero en céntimos. Devuelve objetos nuevos. Prueba en `tests/domain/x.test.js`.
2. **Puerto** (`src/application/ports.js`): si necesitas leer o guardar algo nuevo, agrega su `typedef`.
3. **Caso de uso** (`src/application/<área>/x.js`): una fábrica `makeX({ deps })` que devuelve la función. Recibe repositorios y reloj por parámetro; nunca importa de `infrastructure` ni de `presentation`. Prueba en `tests/infrastructure/` con repositorios en memoria (mira `cart-use-cases.test.js`).
4. **Infraestructura**: solo si hay un adaptador nuevo (ver receta 7).
5. **Presentación**:
   - Componente o marcado nuevo en `src/presentation/components/` (devuelve `html\`…\``, sin lógica de negocio). Prueba como cadena HTML.
   - Vista o cambio de vista (ver receta 6).
6. **Composición** (`src/main.js`): crea la función con sus dependencias y pásala a la vista. Es el único lugar donde se conectan las capas.
7. **Documentación**: tabla de trazabilidad en `ARQUITECTURA.md` §13 y, si es una decisión, `D-NN` en §15.

Regla práctica: si necesitas `if (reason === …)` para decidir un mensaje, devuelve un `reason` desde el caso de uso y traduce el mensaje en `main.js` o en la vista, como hacen `addToCart` y `addBuildToCart`.

---

## Receta 6. Agregar una vista y una ruta

1. **Ruta**: agrégala a `ROUTES` en `src/shared/routes.js` (`'/ejemplo/:id'`). Para construir enlaces usa `buildHref(ROUTES.ejemplo, { id })`; no concatenes cadenas.
2. **Vista**: crea `src/presentation/views/ejemplo-view.js` con `createEjemploView(deps)` que devuelve `{ render(ctx), destroy() }`. Mira `wishlist-view.js` como modelo pequeño. Reglas:
   - Pinta con `render(root, html\`…\`)` y la plantilla `html`.
   - Define los **tres estados**: carga, vacío y error.
   - Usa `delegate` para eventos y devuelve la función de limpieza en `destroy()`.
   - Si hay `await` antes de pintar, revisa una bandera `destroyed` después: la persona puede haber salido de la página.
   - El `h1` recibe el foco al entrar (lo hace el router con `focusHeading`).
   - Si el archivo pasa de unas 250 líneas, separa el marcado en `ejemplo-markup.js` y los flujos en `ejemplo-flows.js`.
3. **Registro** en el arreglo `routes` de `src/main.js`: `{ path, name, nav, title, load: () => createEjemploView({ … }) }`. `nav` marca el elemento activo de la navegación.
4. **Navegación**: si debe aparecer en el encabezado o en la barra inferior móvil, edita `index.html` y `src/presentation/app.js`. La barra inferior hoy tiene 5 columnas (`css/layout.css`).
5. **Estilos**: crea `css/views/ejemplo.css` y regístralo en `css/main.css` con `@import url("views/ejemplo.css") layer(views);`. Las capas se declaran en ese archivo (`vendor`, `tokens`, `base`, `layout`, `components`, `views`, `utilities`, `print`). Sin estilos en línea.
6. **Pruebas**: `tests/shared/routes.test.js` para la ruta y pruebas de los componentes.
7. **Documentación**: ruta en el README y en `CLAUDE.md`; pantalla en `PROTOTIPADO_VISUAL.md`.

Verifica a mano en un navegador: ancho de escritorio y de móvil (≤640 px), modo claro y oscuro, teclado y estado vacío.

---

## Receta 7. Agregar o cambiar lo que se guarda en LocalStorage

Todo lo que se guarda lleva el sobre `{ "version": N, "data": … }` (RNF-05). Hay un repositorio por tipo de dato en `src/infrastructure/storage/`.

**Clave nueva**

1. Agrega la clave a `STORAGE_KEYS` en `src/shared/storage-keys.js`.
2. Crea `src/infrastructure/storage/x-repository.js` con `makeKeyAccess(storage, STORAGE_KEYS.x, { fallback, validate })`. `validate` debe rechazar cualquier forma inesperada: si falla, la clave se reinicia sin romper la app.
3. Agrega el `typedef` del repositorio en `ports.js`.
4. Crea el repositorio en `main.js` y agrégalo a `restoreSavedState` (`src/application/restore-saved-state.js`), que lee cada clave al arrancar para detectar y reiniciar datos dañados antes de que estorben en una compra.
5. Prueba en `tests/infrastructure/storage-repositories.test.js`: lectura vacía, guardado, dato corrupto.
6. Documenta la clave en `MODELADO_DATOS.md` y en `CLAUDE.md`.

**Cambiar la forma de un dato existente**

1. Sube `STORAGE_VERSION` (`src/shared/storage-keys.js`; es una sola versión para todas las claves).
2. `storage.read` acepta una función `migrate(fromVersion, data)` que devuelve el dato convertido, pero **hoy ningún repositorio la usa**: `makeKeyAccess` (`make-repository.js`) no la pasa. Habrá que agregarle esa opción. Sin ella, una versión distinta reinicia la clave y la persona pierde sus datos.
3. Prueba la migración en `tests/infrastructure/versioned-storage.test.js` (ya hay un caso de ejemplo) y en la prueba del repositorio afectado.

> Nota: el carrito guarda solo `id` y cantidad; el stock efectivo se calcula (stock del JSON menos lo vendido). No guardes precios en el carrito.

---

## Receta 8. Agregar un componente de interfaz

1. `src/presentation/components/nombre.js`: una función que recibe datos y devuelve `html\`…\``.
2. Usa clases del sistema de diseño (`IDENTIDAD_VISUAL.md`) y variables de color; el modo oscuro funciona con `data-theme`, no uses colores fijos.
3. Estilo en `css/components/nombre.css`, registrado en `css/main.css` con `layer(components)`. Si es pequeño, puede ir en el CSS del componente que lo contiene (el botón de deseos vive en `product-card.css`).
4. Accesibilidad: etiqueta visible o `aria-label`, funciona con teclado y tiene foco visible. Un interruptor usa `aria-pressed` (mira `wish-button.js`).
5. Prueba en `tests/presentation/` como cadena HTML: estados, escape de texto y atributos ARIA. `contrast.test.js` vigila el contraste de la paleta.

---

## Trampas conocidas

- **Escapado**: nunca armes HTML con plantillas de texto normales. Solo `html\`…\``; `raw()` es solo para HTML ya seguro.
- **Vistas que terminan tarde**: una vista puede resolver una petición cuando la persona ya navegó. El router crea un contenedor por render (`.view-root`) y las vistas deben revisar `destroyed`.
- **Doble clic**: acciones que cambian el carrito se encolan en `cart-view.js`; si agregas otra, piensa en el doble clic.
- **Cantidad cero**: el campo de cantidad del carrito nunca muestra menos de 1 (`cart-line.js`); un producto agotado no muestra el campo.
- **Subruta de publicación**: el sitio vive en `/rojo-silicio/`, así que usa rutas relativas (`css/…`, `data/…`), nunca `/css/…`.
- **Imágenes**: vienen de Wikimedia. Si una falla, `installImageFallback` pone la imagen local de `settings.fallbackImage`.
