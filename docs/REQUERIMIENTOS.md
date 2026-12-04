# Requerimientos — Tienda de Computadoras Personalizadas

**Proyecto:** Ejercicio 2 — Aplicación web de comercio electrónico
**Opción elegida:** 3. Tienda de computadoras personalizadas

## 1. Objetivo

Desarrollar una aplicación web de comercio electrónico para la venta de componentes de computadora y el armado de computadoras personalizadas

## 2. Restricciones y alcance técnico

| ID    | Restricción |
| ----- | ----------- |
| RT-01 | La aplicación funciona completamente del lado del cliente (frontend). No hay backend. |
| RT-02 | Los datos (productos, categorías, compatibilidades, promociones y configuración) se leen desde archivos **JSON** en la carpeta `data/`. |
| RT-03 | **LocalStorage** es el mecanismo de persistencia local (carrito, configuraciones, cotizaciones, pedidos y stock vendido). |
| RT-04 | El código de la aplicación es generado íntegramente con IA generativa (las librerías de terceros de RT-09 se incluyen tal cual, sin modificar). |
| RT-05 | Diseño responsive para computadoras de escritorio y dispositivos móviles. |
| RT-06 | La aplicación se ejecuta con un servidor estático local (por ejemplo Live Server de VS Code o `npx serve`), porque el navegador bloquea la lectura de JSON con `fetch` al abrir el HTML como archivo (`file://`). |
| RT-07 | La navegación usa rutas con hash (`#/catalogo`, `#/producto/:id`, `#/configurador`, `#/comparar`, `#/carrito`, `#/checkout`, `#/pedidos`, y `#/deseos` si se implementa RF-OP-02). Cada vista tiene URL propia y el botón "Atrás" del navegador funciona. |
| RT-08 | Si un archivo JSON no carga o está mal formado, se muestra un mensaje de error en español con la opción de reintentar, en lugar de una pantalla en blanco. |
| RT-09 | Se usan **librerías de terceros adecuadas** para dos necesidades: **alertas, mensajes y confirmaciones** (SweetAlert2) y **arrastrar y soltar** (SortableJS). Se incluyen como archivos locales en `vendor/` (sin CDN, sin `npm install` ni paso de build) para que la aplicación funcione sin internet con un servidor estático. No se escriben a mano alertas, modales ni lógica de arrastre propias. El resto de la aplicación sigue en JavaScript nativo. |

**Fuera de alcance:** pasarela de pago real, autenticación de usuarios, servidor o base de datos, envío real de correos, generación de PDF.

## 3. Requerimientos funcionales

### 3.1 Catálogo de productos

| ID    | Requerimiento |
| ----- | ------------- |
| RF-01 | El catálogo contiene **al menos 30 productos** cargados desde JSON (el enunciado pide 20; se amplía para tener al menos 3 opciones por paso del configurador). |
| RF-02 | Cada producto tiene: id, nombre, marca, categoría, precio en Bs, descuento en % (opcional), URL de imagen, descripción, especificaciones técnicas, datos de compatibilidad, stock y etiqueta (Nuevo, Oferta, Más vendido). |
| RF-03 | Los productos se clasifican por categorías: Procesador, Placa madre, Memoria RAM, Tarjeta gráfica, Almacenamiento, Fuente de poder, Gabinete, Refrigeración y Periféricos. |
| RF-04 | El listado se muestra en cuadrícula con tarjetas (imagen, nombre, precio, precio anterior tachado, etiqueta y botón "Agregar"). |
| RF-05 | Se muestra el contador de resultados ("Mostrando X de N productos") y se puede ordenar por: más recientes, precio ascendente, precio descendente y nombre. |
| RF-06 | Se muestra la disponibilidad según el **stock efectivo** (sección 4.4): en stock, pocas unidades o agotado. Un producto agotado no se puede agregar al carrito. |
| RF-07 | Si la imagen de un producto no carga, se muestra una imagen de respaldo. |

### 3.2 Búsqueda y filtros

| ID    | Requerimiento |
| ----- | ------------- |
| RF-08 | Buscador de productos por nombre, marca o especificación, con resultados en tiempo real. |
| RF-09 | Filtro por categoría, con conteo de productos por categoría. |
| RF-10 | Filtro por rango de precio (control deslizante y campos mínimo/máximo). |
| RF-11 | Filtro por marca (con búsqueda dentro del filtro) y por disponibilidad. |
| RF-12 | Los filtros son combinables entre sí con la búsqueda. Hay un botón para limpiar filtros. |
| RF-13 | Si no hay resultados, se muestra un mensaje de estado vacío. |

### 3.3 Detalle de producto

| ID    | Requerimiento |
| ----- | ------------- |
| RF-14 | Vista de detalle con imagen, descripción, tabla de especificaciones, precio, descuento y stock. |
| RF-15 | Desde el detalle se puede seleccionar la cantidad (limitada por el stock) y agregar al carrito. |
| RF-16 | El detalle muestra los datos de compatibilidad del componente (socket, tipo de memoria, consumo, tamaño). |

### 3.4 Configurador de computadoras

| ID    | Requerimiento |
| ----- | ------------- |
| RF-17 | Asistente paso a paso para armar una computadora en este orden: procesador, placa madre, memoria RAM, tarjeta gráfica, almacenamiento, fuente de poder, gabinete y refrigeración. El paso de **almacenamiento admite una o más unidades** (por ejemplo un NVMe y un SATA); el resto de pasos admite un solo componente. |
| RF-18 | **Componentes obligatorios:** procesador, placa madre, RAM, al menos una unidad de almacenamiento, fuente y gabinete. **Opcionales:** la tarjeta gráfica, si el procesador tiene gráficos integrados, y la refrigeración, si el procesador incluye cooler de fábrica. La configuración no se puede guardar ni agregar al carrito si falta un obligatorio. |
| RF-19 | En cada paso se muestran como seleccionables solo los componentes compatibles con las selecciones previas y con stock. Los incompatibles aparecen deshabilitados con la causa. |
| RF-20 | **Validación de compatibilidad** entre componentes según la sección 5. Las incompatibilidades se muestran con un mensaje claro y la causa. |
| RF-21 | Si el usuario cambia un componente ya elegido (por ejemplo, el procesador), los componentes que dejan de ser compatibles se marcan como inválidos y se pide reemplazarlos. |
| RF-22 | Resumen en vivo de la configuración: componentes elegidos, precio por componente, total y consumo estimado en vatios frente a la potencia de la fuente. |
| RF-23 | **Control de presupuesto:** el usuario define un presupuesto máximo en Bs. Se muestra el saldo restante y un aviso visual al llegar al 90 % y al exceder el presupuesto. |
| RF-24 | Se puede guardar la configuración con un nombre y cargarla, editarla o eliminarla después (LocalStorage). |
| RF-25 | **Comparación de configuraciones:** se pueden comparar de 2 a 3 configuraciones guardadas lado a lado (componentes, especificaciones clave, consumo, precio total y diferencias resaltadas). |
| RF-26 | **Generación de cotizaciones:** a partir de una configuración válida se genera una cotización con número (folio) `COT-AAAAMMDD-NNN` (`quoteNumber`), fecha, vigencia (7 días), detalle por componente, subtotales, descuentos y total. Se puede imprimir desde el navegador o descargar como archivo HTML. Las cotizaciones se guardan en LocalStorage. |
| RF-27 | Se puede agregar al carrito la configuración completa con un solo clic. |

### 3.5 Carrito de compras

| ID    | Requerimiento |
| ----- | ------------- |
| RF-28 | Agregar productos individuales y configuraciones completas al carrito. Una configuración se agrega como un **paquete**: una línea con su nombre y precio total, que se expande para ver los componentes. |
| RF-29 | Modificar la cantidad de cada línea. La cantidad total de un producto (suelto más dentro de paquetes) no puede superar su stock efectivo. |
| RF-30 | Eliminar líneas del carrito y vaciar el carrito completo. |
| RF-31 | Cálculo automático de **subtotal, descuentos, costo de envío y total**, según la sección 4. |
| RF-32 | Campo de **código promocional** (códigos definidos en JSON). Se valida vigencia y monto mínimo, y se muestra por qué un código no aplica. |
| RF-33 | El carrito se **persiste en LocalStorage** y se restaura al recargar la página. Se guarda solo el id y la cantidad: precios y stock se leen siempre del catálogo. |
| RF-34 | Si un producto del carrito o un componente de un paquete se agota, la línea se marca como no disponible y no se puede pagar hasta quitarla. |
| RF-35 | El ícono del carrito en la barra superior muestra la cantidad de artículos. |
| RF-36 | Botón "Continuar comprando" que vuelve al catálogo. |

### 3.6 Checkout y simulación de orden

| ID    | Requerimiento |
| ----- | ------------- |
| RF-37 | Formulario de checkout con **datos de entrega** (nombre completo, teléfono, correo electrónico, ciudad y dirección) y **datos de pago simulados** (número de tarjeta, fecha de expiración y CVV). |
| RF-38 | Validación de campos (correo válido, teléfono de 8 dígitos, tarjeta de 16 dígitos, fecha futura, CVV de 3 o 4 dígitos) con mensajes de error en español. |
| RF-39 | Selección de método de pago simulado (Visa, Mastercard, PayPal, QR). **Ningún dato de tarjeta se guarda.** |
| RF-40 | El resumen de la orden muestra los productos, subtotal, descuentos, envío y total. |
| RF-41 | Al pulsar "Comprar ahora" se simula la orden: se genera un número de pedido (`orderNumber`) `ORD-AAAAMMDD-NNN`, se muestra una pantalla de confirmación, se registra el stock vendido y se vacía el carrito. |
| RF-42 | El historial de pedidos se guarda en LocalStorage y se puede consultar (número, fecha, productos, total y datos de entrega). |

## 4. Reglas de negocio

### 4.1 Moneda

- Todos los precios están en **bolivianos (Bs)**, con el formato `Bs 1.234,50`.
- Los precios **no incluyen impuestos** y no se calculan impuestos.

### 4.2 Descuentos

1. Primero se aplica el descuento propio de cada producto (precio con descuento = precio × (1 − descuento %)).
2. Luego se aplica el código promocional sobre el subtotal ya rebajado. Puede ser porcentual o un monto fijo.
3. Solo se acepta **un código promocional** por orden, que debe estar vigente y cumplir su monto mínimo.
4. El precio de un paquete es la suma de los precios con descuento de sus componentes.
5. El total nunca puede ser negativo.

### 4.3 Envío

- El costo de envío es fijo y es **gratis** desde un monto mínimo de compra. Ambos valores están en `data/settings.json`.
- El monto mínimo se mide **después** de aplicar el descuento de producto y el código promocional: envío gratis si (subtotal con descuentos de producto − descuento del código) ≥ monto mínimo.
- Total = subtotal con descuentos de producto − descuento del código + envío.

### 4.4 Stock

- El JSON es de solo lectura, por lo que el **stock efectivo** = stock del JSON − unidades vendidas, que se guardan en LocalStorage (clave `stock`).
- "Pocas unidades" significa un stock efectivo igual o menor al umbral definido en `data/settings.json`.

## 5. Reglas de compatibilidad

| Regla | Descripción |
| ----- | ----------- |
| Procesador ↔ Placa madre | El socket del procesador debe coincidir con el de la placa (AM4, AM5, LGA1700). |
| Placa madre ↔ RAM | El tipo de memoria (DDR4/DDR5) debe ser el que soporta la placa. La capacidad total no puede superar el máximo de la placa. |
| RAM ↔ Ranuras | La cantidad de módulos de RAM no puede superar las ranuras de la placa. |
| Placa madre ↔ Gabinete | El factor de forma de la placa (ATX, mATX, ITX) debe caber en el gabinete. |
| GPU ↔ Gabinete | La longitud de la GPU no puede exceder el espacio disponible del gabinete. |
| Consumo ↔ Fuente | La potencia de la fuente debe cubrir el consumo estimado (procesador + GPU + consumo base del resto) más un margen de seguridad. El consumo base y el margen están en `data/settings.json`. |
| Fuente ↔ Gabinete | El formato de la fuente (ATX o SFX) debe ser compatible con el gabinete. |
| Almacenamiento ↔ Placa madre | La interfaz (SATA o NVMe M.2) debe estar disponible en la placa. Las unidades NVMe no pueden superar las ranuras M.2 de la placa, ni las unidades SATA los puertos SATA. |
| Refrigeración ↔ Procesador | El cooler debe soportar el socket y el TDP del procesador. |
| Refrigeración ↔ Gabinete | La altura del cooler no puede superar la altura máxima que admite el gabinete. |

## 6. Requerimientos de interfaz (UI/UX)

Referencia visual: las capturas del enunciado.

- **Listado de productos:**
  - Encabezado con título, selector de vista y orden.
  - Panel lateral de filtros (categoría, disponibilidad, precio, marca).
  - Cuadrícula de tarjetas con etiquetas de color (Nuevo, Oferta, Más vendido).
- **Carrito y pago:**
  - Pantalla en dos columnas: a la izquierda el carrito (imagen, nombre, precio, cantidad, eliminar) y a la derecha el formulario de entrega y pago.
  - Resumen de totales y botón principal "Comprar ahora".
- Navegación clara entre catálogo, configurador, comparador, carrito e historial de pedidos.
- Retroalimentación visual en las acciones (agregado al carrito, error de validación, compatibilidad).
- Textos de la interfaz en español.

### 6.1 Requerimientos de interfaz complementarios

Detalle en [PROTOTIPADO_VISUAL.md](PROTOTIPADO_VISUAL.md).

| ID     | Requerimiento |
| ------ | ------------- |
| RUI-01 | Selector de vista del catálogo: cuadrícula y lista (`?vista=lista`). |
| RUI-02 | Ruta y vista `#/deseos` para la lista de deseos (RF-OP-02). |
| RUI-03 | Con método de pago PayPal o QR se ocultan los campos de tarjeta y se muestra una instrucción simulada; con Visa o Mastercard los campos de tarjeta son obligatorios. |
| RUI-04 | El presupuesto del configurador es opcional; sin él, se ofrece el botón «Definir presupuesto». |
| RUI-05 | Cada vista define estados de carga, vacío y error. |
| RUI-06 | En móvil (≤ 640 px) hay una barra de navegación inferior fija con los destinos principales. |
| RUI-07 | El configurador marca los pasos opcionales y muestra «Omitir» solo cuando el procesador lo permite (RF-18). |
| RUI-08 | La cotización impresa usa siempre el tema claro. |
| RUI-09 | En el configurador los componentes agotados o incompatibles se muestran deshabilitados con su causa, nunca ocultos. |
| RUI-10 | Todos los avisos al usuario (éxito, advertencia, error, información, «Deshacer») y las confirmaciones se muestran con SweetAlert2, en español y con los colores de la identidad visual. Los toasts no bloquean la pantalla; las confirmaciones solo se usan en acciones destructivas que no admiten «Deshacer». |
| RUI-11 | **Arrastrar y soltar en el configurador** (SortableJS): el usuario arrastra la tarjeta de un componente al resumen para elegirlo en su ranura, y puede quitarlo arrastrándolo fuera de ella; en almacenamiento puede reordenar las unidades. Un componente incompatible o agotado no se puede soltar y se explica la causa. Siempre hay una alternativa por clic y teclado, y funciona con pantalla táctil. Soltar aplica las mismas validaciones de compatibilidad que elegir por clic (RF-19 a RF-21). |

## 7. Requerimientos no funcionales

| ID     | Requerimiento |
| ------ | ------------- |
| RNF-01 | **Responsive:** la aplicación se adapta a escritorio (≥1024 px), tablet y móvil (≤640 px). Los filtros pasan a un panel desplegable en móvil. |
| RNF-02 | **Rendimiento:** carga inicial menor a 3 s y filtrado instantáneo sobre el catálogo. |
| RNF-03 | **Accesibilidad:** contraste adecuado, etiquetas en formularios, navegación por teclado y texto alternativo en imágenes. |
| RNF-04 | **Compatibilidad:** navegadores modernos (Chrome, Firefox, Edge, Safari). |
| RNF-05 | **Persistencia:** los datos en LocalStorage tienen versión de esquema. Si están corruptos o ausentes, se reinician sin romper la aplicación. |
| RNF-06 | **Mantenibilidad:** el código está modularizado y los datos están separados en archivos JSON. |

## 8. Modelo de datos

Los datos de los archivos JSON son **ficticios** (precios y stock aleatorios). Las imágenes son enlaces a internet.

| Archivo | Contenido |
| ------- | --------- |
| `data/products.json` | Catálogo de productos con especificaciones y datos de compatibilidad. |
| `data/categories.json` | Categorías, su orden en el configurador y si son obligatorias. |
| `data/compatibility.json` | Reglas de compatibilidad y sus mensajes. |
| `data/promotions.json` | Códigos promocionales: tipo, valor, monto mínimo y vigencia. |
| `data/settings.json` | Moneda, envío, vigencia de cotizaciones, umbral de pocas unidades, consumo base, margen de potencia e imagen de respaldo. |
| `data/presets.json` | Configuraciones predefinidas (mejora opcional, sección 9). |

**Claves en LocalStorage:** cada clave guarda el sobre `{ "version": N, "data": ... }` (RNF-05). El detalle de campos está en [MODELADO_DATOS.md](MODELADO_DATOS.md).


| Clave | Contenido |
| ----- | --------- |
| `cart` | Líneas del carrito (id de producto o de configuración y cantidad) y código promocional aplicado. |
| `builds` | Configuraciones guardadas. |
| `quotes` | Cotizaciones generadas (identificadas por `quoteNumber`). |
| `orders` | Historial de pedidos (identificados por `orderNumber`). |
| `stock` | Unidades vendidas por producto. |
| `wishlist` | Productos de la lista de deseos (mejora opcional). |
| `theme` | Tema claro u oscuro (mejora opcional). |

## 9. Mejoras opcionales

No son parte del alcance mínimo del enunciado. Se implementan si el tiempo lo permite.

| ID | Mejora |
| -- | ------ |
| RF-OP-01 | **Configuraciones predefinidas:** plantillas Gamer, Oficina y Diseño (`data/presets.json`) que se cargan en el configurador y el usuario puede editar. |
| RF-OP-02 | **Lista de deseos:** marcador en las tarjetas de producto (como en la captura de referencia) para guardar favoritos, con su propia vista. |
| RF-OP-03 | **Modo oscuro:** alternar entre tema claro y oscuro. Por defecto se usa el tema del sistema operativo y la preferencia se guarda. |

## 10. Criterios de aceptación

- [ ] El catálogo muestra al menos 30 productos cargados desde JSON, con imágenes y una imagen de respaldo si alguna falla.
- [ ] La búsqueda y los filtros por categoría, precio, marca y disponibilidad funcionan de forma combinada.
- [ ] La vista de detalle tiene URL propia, muestra las especificaciones y permite agregar al carrito.
- [ ] El configurador exige los componentes obligatorios y permite omitir GPU o cooler solo cuando el procesador los cubre.
- [ ] El configurador bloquea o advierte sobre cada regla de compatibilidad de la sección 5, también al cambiar un componente ya elegido.
- [ ] El control de presupuesto avisa al llegar al 90 % y al exceder el límite.
- [ ] Se pueden comparar al menos dos configuraciones guardadas.
- [ ] Se genera una cotización con folio y vigencia, imprimible y descargable en HTML.
- [ ] El carrito calcula subtotal, descuentos, envío y total en Bs según la sección 4, y permite cambiar cantidades y eliminar productos.
- [ ] No se pueden agregar más unidades que el stock efectivo, sumando productos sueltos y paquetes.
- [ ] Un código promocional vencido o sin el monto mínimo se rechaza con un mensaje que explica la causa.
- [ ] El carrito y las configuraciones sobreviven a recargar la página.
- [ ] El checkout valida los datos de entrega y pago, y no guarda datos de tarjeta.
- [ ] El flujo de compra simulada termina con una pantalla de confirmación, descuenta el stock y deja un registro en el historial.
- [ ] Si falla la carga de un JSON, se muestra un mensaje de error en español.
- [ ] Los avisos y confirmaciones usan SweetAlert2 y el configurador permite arrastrar y soltar componentes con SortableJS (RT-09, RUI-10, RUI-11), con alternativa por clic y teclado.
- [ ] La interfaz se usa correctamente en escritorio y en móvil.
- [ ] Cada vista tiene estados de carga, vacío y error, y se cumplen los RUI-01 a RUI-11.
- [ ] No se escribió código manualmente: todo el código proviene de herramientas de IA generativa.

## 11. Entregables

1. Aplicación web funcional (HTML, CSS y JavaScript, o un framework frontend) con sus archivos JSON.
2. Este documento de requerimientos.
3. Instrucciones para ejecutarla con un servidor estático local.
4. Registro de los _prompts_ usados con la IA generativa (evidencia de que no se escribió código manualmente).
