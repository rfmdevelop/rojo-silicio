# Prototipado visual — Tienda de Computadoras Personalizadas

**Proyecto:** Ejercicio 2 — Aplicación web de comercio electrónico
**Etapa del proceso:** 4. Prototipado visual
**Documentos relacionados:** [REQUERIMIENTOS.md](REQUERIMIENTOS.md) · [IDENTIDAD_VISUAL.md](IDENTIDAD_VISUAL.md) · [ARQUITECTURA.md](ARQUITECTURA.md) · [PROCESO.md](PROCESO.md)

Este documento define **distribución, navegación, componentes y experiencia de usuario** de cada vista. Los colores, la tipografía, las formas y los tokens **no se redefinen aquí**: se toman de [IDENTIDAD_VISUAL.md](IDENTIDAD_VISUAL.md) y se citan por nombre de token (`--rojo-600`, `--pino-600`, etc.). Toda solicitud de generación de código de la etapa 5 debe respetar este documento.

---

## 1. Ajustes a los documentos previos

Al cruzar requerimientos, arquitectura e identidad se encontraron huecos e inconsistencias. Se resuelven aquí; los documentos origen deben actualizarse para coincidir.

### 1.1 Inconsistencias

| # | Hallazgo | Decisión |
| - | -------- | -------- |
| A-01 | IDENTIDAD §5 dice «La cotización es válida por **15 días**»; RF-26 y `settings.json` fijan **7 días**. | Prevalece RF-26. El texto de ejemplo debe leer «7 días». En la interfaz el valor siempre se lee de `settings.json`. |
| A-02 | IDENTIDAD §5 (barra de presupuesto) usa `$X` y cita RF-20. La moneda es **Bs** y el requerimiento es **RF-23**. | Mensajes con `Bs 1.234,50`. |
| A-03 | La barra de presupuesto cambia a oro en 80 %, pero RF-23 exige el aviso al **90 %**. | Prevalece RF-23: verde 0–89 %, **oro 90–100 %**, rojo > 100 %. |
| A-04 | REQUERIMIENTOS §6 pide «Carrito y pago» en **dos columnas**, pero RT-07 define `#/carrito` y `#/checkout` como rutas separadas. | `#/carrito` = revisión del carrito y código promocional. `#/checkout` = **dos columnas**: izquierda, resumen de líneas; derecha, entrega y pago (§7.7). |
| A-05 | IDENTIDAD §5 usa ✔ y ✖ como íconos de estado. | Se sustituyen por íconos Lucide `check`, `x-circle`, `alert-triangle`, `info` para mantener un solo estilo de trazo (IDENTIDAD §8). |

### 1.2 Requerimientos de interfaz complementarios

Faltaban en REQUERIMIENTOS §6. Se numeran **RUI** (requerimiento de interfaz) y se agregan a los criterios de aceptación.

| ID | Requerimiento | Origen |
| -- | ------------- | ------ |
| RUI-01 | **Selector de vista** en el catálogo: cuadrícula y lista. Se recuerda en `?vista=lista`. | §6 lo menciona, ningún RF lo define. |
| RUI-02 | Ruta y vista de **lista de deseos** `#/deseos` (si se implementa RF-OP-02). | RF-OP-02 no tiene ruta en RT-07 ni en ARQUITECTURA §5.4. |
| RUI-03 | Si el método de pago es **PayPal o QR**, los campos de tarjeta se ocultan y se muestra una instrucción simulada. Si es **Visa o Mastercard**, los campos de tarjeta son obligatorios. | RF-37 y RF-39 no dicen qué pasa con PayPal/QR. |
| RUI-04 | El **presupuesto es opcional**. Sin presupuesto, la barra se reemplaza por el botón «Definir presupuesto». | RF-23 no indica el estado inicial. |
| RUI-05 | **Estados de carga, vacío y error** definidos para cada vista (§9). | RT-08 y RF-13 solo cubren dos casos. |
| RUI-06 | **Navegación inferior fija** en móvil (≤ 640 px) con los cuatro destinos principales. | RNF-01 no define la navegación móvil. |
| RUI-07 | El configurador muestra el **orden de pasos** con los opcionales marcados y un botón «Omitir» solo cuando el procesador lo permite. | RF-18 define la regla, no su representación. |
| RUI-08 | La cotización impresa siempre usa el **tema claro**, aunque la app esté en modo oscuro. | RF-26 + RF-OP-03. |
| RUI-09 | Un componente **agotado o incompatible** nunca se oculta en el configurador: se muestra deshabilitado con su causa (ya exigido por RF-19; aquí se fija que no hay «ocultar»). | RF-19. |

---

## 2. Principios de experiencia

| Principio | Traducción en pantalla |
| --------- | ---------------------- |
| **Una acción principal por pantalla** | Un solo botón rojo relleno por vista: «Agregar» (tarjeta), «Agregar al carrito» (detalle), «Continuar al pago» (carrito), «Comprar ahora» (checkout). |
| **El configurador explica, no castiga** | Nunca se bloquea sin decir por qué. Cada opción deshabilitada lleva su causa en una línea («GPU de 336 mm; el gabinete admite 310 mm»). |
| **Feedback inmediato** | Toda acción confirma en menos de 250 ms: toast, «pop» del contador, borde que cambia de color. |
| **Recuperable** | Cualquier eliminación grande (vaciar carrito, borrar configuración) ofrece «Deshacer» durante 6 s en lugar de un diálogo de confirmación. |
| **Densidad de ficha técnica** | Especificaciones en JetBrains Mono, alineadas en dos columnas etiqueta/valor. |
| **Móvil primero en los flujos de compra** | Carrito y checkout se diseñan primero en una columna; escritorio añade la segunda. |

---

## 3. Sistema de distribución (layout)

### 3.1 Puntos de quiebre

| Nombre | Ancho | Columnas | Margen lateral | Comportamiento clave |
| ------ | ----- | -------- | -------------- | -------------------- |
| **Móvil** | ≤ 640 px | 4 | 16 px | Una columna, filtros en `<dialog>` a pantalla completa, navegación inferior. |
| **Tablet** | 641–1023 px | 8 | 24 px | Catálogo 2–3 tarjetas por fila; filtros en panel lateral plegable. |
| **Escritorio** | ≥ 1024 px | 12 | 32 px | Filtros fijos a la izquierda; contenido máximo **1280 px** centrado. |

Se usan *container queries* en las tarjetas y en el resumen del configurador para que se adapten al ancho disponible y no al de la ventana.

### 3.2 Estructura general (app shell)

```
ESCRITORIO ≥ 1024 px
┌────────────────────────────────────────────────────────────────────┐
│ ▣ ROJO SILICIO   Catálogo  Configurador  Comparar  Pedidos         │ ← header 64 px
│                  [🔍 Buscar componentes…]     ♡  ☾  🛒(3)          │   sticky
├────────────────────────────────────────────────────────────────────┤
│  Inicio › Catálogo › Procesadores                                  │ ← migas, 40 px
├────────────────────────────────────────────────────────────────────┤
│                                                                    │
│                      <main id="app">                               │
│                      (vista de la ruta)                            │
│                                                                    │
├────────────────────────────────────────────────────────────────────┤
│ footer  (rojo-950)  enlaces · aviso «Tienda simulada» · © 2026     │
└────────────────────────────────────────────────────────────────────┘

MÓVIL ≤ 640 px
┌──────────────────────────┐
│ ▣ Rojo Silicio   🔍  ☾ 🛒3│ ← header 56 px
├──────────────────────────┤
│                          │
│        <main>            │
│                          │
├──────────────────────────┤
│ 🏠     🧩      ⚖     📦  │ ← barra inferior 64 px, fija
│ Tienda Armar  Comparar Pedidos │
└──────────────────────────┘
```

| Zona | Especificación |
| ---- | -------------- |
| Header | Fondo `--nieve-0`, borde inferior `--nieve-200`, sticky. Logo a la izquierda, enlaces centrados, acciones a la derecha. |
| Enlace activo | Texto `--rojo-700` + subrayado de 2 px `--rojo-600`. En móvil, ícono y etiqueta en `--rojo-700` sobre pastilla `--rojo-50`. |
| Contador del carrito | Círculo `--oro-300`, número `--nieve-950`; animación «pop» al agregar (IDENTIDAD §6). |
| Footer | Combinación **Nochebuena** (`--rojo-950` / `--nieve-50`). Contiene el aviso «Tienda simulada: no se procesan pagos reales». |
| Región viva | `<div aria-live="polite" class="sr-only">` para anunciar resultados y toasts (RNF-03). |
| Enlace «Saltar al contenido» | Primer elemento enfocable de la página. |

### 3.3 Cuadrícula y espaciado

- Escala de 4 px de IDENTIDAD §8: 4, 8, 12, 16, 24, 32, 48, 64.
- Separación entre tarjetas: 16 px (móvil) y 24 px (resto).
- Separación entre secciones de una vista: 48 px (escritorio) y 32 px (móvil).
- Área táctil mínima de cualquier control: **44 × 44 px**.

---

## 4. Navegación

### 4.1 Mapa del sitio

```mermaid
flowchart TD
    home["#/ → #/catalogo"] --> cat["Catálogo<br/>#/catalogo"]
    cat --> prod["Detalle<br/>#/producto/:id"]
    cat --> wish["Deseos<br/>#/deseos"]
    prod --> cart
    cat --> cart["Carrito<br/>#/carrito"]
    cart --> chk["Checkout<br/>#/checkout"]
    chk --> conf["Confirmación<br/>#/pedido/:orderNumber"]
    conf --> ord["Pedidos<br/>#/pedidos"]
    cfg["Configurador<br/>#/configurador"] --> cart
    cfg --> quote["Cotización<br/>#/cotizacion/:quoteNumber"]
    cfg --> cmp["Comparar<br/>#/comparar?ids=a,b,c"]
    cfg --> cfgid["Configurador<br/>#/configurador/:buildId"]
    cmp --> cfgid
    any["Cualquier otra ruta"] --> nf["No encontrada"]
    err["Fallo de JSON"] --> ev["Vista de error + Reintentar"]
```

### 4.2 Navegación principal

| Destino | Escritorio | Móvil (barra inferior) | Ícono Lucide | Rutas que lo activan |
| ------- | :--------: | :--------------------: | ------------ | -------------------- |
| Catálogo | Enlace | **Tienda** | `store` | `#/catalogo`, `#/producto/*`, `#/deseos` |
| Configurador | Enlace | **Armar** | `cpu` | `#/configurador*`, `#/cotizacion/*` |
| Comparar | Enlace | **Comparar** | `columns-3` | `#/comparar` |
| Pedidos | Enlace | **Pedidos** | `package` | `#/pedidos`, `#/pedido/*` |
| Carrito | Ícono con contador | Ícono con contador en el header | `shopping-cart` | `#/carrito`, `#/checkout` |
| Deseos | Ícono (si RF-OP-02) | Dentro del menú del header | `heart` | `#/deseos` |
| Tema | Ícono (si RF-OP-03) | Header | `moon` / `sun` | — |

### 4.3 Reglas de navegación

1. **Cada vista tiene URL propia** y «Atrás» siempre vuelve a la vista anterior con su estado (RT-07). Los filtros del catálogo viven en la *query* (`?cat=gpu&q=rtx&min=…`).
2. Al cambiar de ruta el foco se mueve al `<h1>` y la página sube al inicio; si se vuelve con «Atrás», se **restaura el scroll**.
3. **Migas de pan** en detalle de producto, cotización y confirmación. En móvil se reducen a un enlace «‹ Volver».
4. El botón «Continuar comprando» (RF-36) lleva a `#/catalogo` conservando los últimos filtros.
5. Salir del configurador con cambios sin guardar muestra un aviso no bloqueante en la barra inferior: «Tienes cambios sin guardar · Guardar · Descartar».
6. `#/checkout` con carrito vacío redirige a `#/carrito` con el estado vacío.
7. `#/pedido/:orderNumber` inexistente muestra «No encontrada», no una pantalla en blanco.

### 4.4 Flujos principales

```mermaid
flowchart LR
    subgraph Comprar piezas sueltas
        a1[Catálogo] --> a2[Filtrar o buscar] --> a3[Detalle] --> a4[Agregar] --> a5[Carrito] --> a6[Checkout] --> a7[Confirmación]
    end
    subgraph Armar computadora
        b1[Configurador] --> b2[8 pasos] --> b3{Completa y compatible}
        b3 -->|Guardar| b4[Mis configuraciones]
        b3 -->|Cotizar| b5[Cotización]
        b3 -->|Agregar| a5
        b4 --> b6[Comparar 2-3]
    end
```

---

## 5. Componentes

Cada componente corresponde a un archivo de `src/presentation/components/` y a una hoja de `css/components/` (ARQUITECTURA §4). Los colores de estado salen de IDENTIDAD §5 y §6.

### 5.1 Inventario

| Componente | Archivo | Variantes | Estados a prototipar |
| ---------- | ------- | --------- | -------------------- |
| **Botón** | `button.css` | Primario, secundario, terciario (texto), «Comprar ahora», ícono solamente | Reposo, hover, foco, presionado, deshabilitado, **cargando** (spinner, texto «Procesando…») |
| **Tarjeta de producto** | `product-card.js` | Cuadrícula, lista (RUI-01) | Normal, oferta, agotada (imagen en escala de grises), en deseos, **sin imagen** (respaldo) |
| **Etiqueta de producto** | `tag-badge.js` | Nuevo, Oferta, Más vendido | Una por tarjeta (prioridad: Oferta > Más vendido > Nuevo) |
| **Indicador de stock** | `stock-badge.js` | En stock, Pocas unidades («Quedan 3»), Agotado | Siempre con ● / ○ + texto, nunca solo color |
| **Panel de filtros** | `filter-panel.js` | Lateral (escritorio), `<dialog>` (móvil) | Secciones plegables, con conteos, con filtros activos |
| **Rango de precio** | `price-range.js` | Deslizante doble + dos campos | Valores inválidos (mín > máx) |
| **Ordenar** | `sort-select.js` | `<select>` nativo estilizado | — |
| **Cantidad** | `quantity-input.js` | − [n] + | Mínimo 1, máximo = stock efectivo (el + se deshabilita y aparece «Máximo disponible») |
| **Paso del configurador** | `config-stepper.js` | Horizontal (≥ 1024), compacto con «Paso 3 de 8» (móvil) | Pendiente, **activo** (`--oro-300`), completo (`--pino-600` + check), **inválido** (`--rojo-600` + alerta), opcional/omitido |
| **Opción de componente** | `component-option.js` | Seleccionable, seleccionada, deshabilitada | Con causa de incompatibilidad, agotada, recomendada |
| **Resumen de configuración** | `build-summary.js` | Lateral fijo (escritorio), hoja inferior (móvil) | Vacío, parcial, completo, con incompatibilidades |
| **Barra de presupuesto** | `budget-bar.js` | Con presupuesto, sin presupuesto (RUI-04) | Normal, ≥ 90 %, excedido |
| **Medidor de potencia** | dentro de `build-summary` | Barra «Consumo estimado 410 W / Fuente 650 W» | Suficiente, margen insuficiente |
| **Línea de carrito** | `cart-line.js` | Producto, paquete (expandible) | Normal, no disponible (RF-34), cantidad en máximo |
| **Cuadro de totales** | `totals-box.js` | Carrito, checkout, cotización | Con descuento, con cupón, envío gratis |
| **Formulario de cupón** | `promo-form.js` | — | Vacío, aplicado (chip con ×), rechazado (con causa) |
| **Campo de formulario** | `form.css` | Texto, teléfono, correo, tarjeta (con máscara), fecha MM/AA, CVV | Reposo, foco, error, deshabilitado |
| **Selector de método de pago** | dentro de `checkout-view` | 4 opciones tipo *radio card*: Visa, Mastercard, PayPal, QR | Seleccionada, con foco |
| **Estado vacío** | `empty-state.js` | Con ilustración de copo/chip y acción | Catálogo sin resultados, carrito vacío, sin pedidos, sin configuraciones |
| **Toast** | `toast.js` | Éxito, advertencia, error, información | Con acción «Deshacer», autocierre 5 s (6 s con acción) |
| **Esqueleto de carga** | — | Tarjeta, línea, tabla | Pulso suave; sin animación con `prefers-reduced-motion` |

### 5.2 Especificaciones de los componentes críticos

#### Tarjeta de producto (RF-04)

```
┌──────────────────────────┐
│ [OFERTA]               ♡ │  ← etiqueta arriba-izq., deseos arriba-der.
│                          │
│        (imagen)          │  ← 4:3, fondo --nieve-100, object-fit: contain
│                          │
├──────────────────────────┤
│ PROCESADOR · AMD         │  ← etiqueta técnica 11 px mono, --nieve-600
│ Ryzen 5 7600X            │  ← Bricolage 700 18/24, máx. 2 líneas
│ 6 N · 12 H · AM5 · 105 W │  ← spec clave, mono 12 px
│                          │
│ Bs 1.890,00  ~~2.100,00~~│  ← precio mono 700 20 px; tachado --nieve-500
│ ● En stock               │
│ [ 🛒 Agregar ]           │  ← botón primario, 100 % ancho
└──────────────────────────┘
```

- Toda la tarjeta (imagen y nombre) es un enlace a `#/producto/:id`; el botón «Agregar» y el corazón son controles independientes.
- Radio 14 px, sombra de tarjeta. Hover: sube 2 px y la sombra se intensifica (150 ms).
- Agotada: botón deshabilitado con texto «Agotado», imagen al 55 % de opacidad.
- Precio en oferta en `--rojo-700`; el precio anterior tachado en `--nieve-500` (solo texto, permitido para tachado).
- Imagen con `width`/`height` fijos y `onerror` → `assets/img/fallback-product.svg` (RF-07).

#### Opción de componente en el configurador (RF-19, RUI-09)

```
Seleccionable                         Deshabilitada
┌───────────────────────────────┐    ┌───────────────────────────────┐
│ (img) Ryzen 7 7700X     ○     │    │ (img) Intel Core i5-13400  ⊘  │
│       AM5 · 8 N · 105 W       │    │       LGA1700 · 10 N · 65 W   │
│       Bs 2.450,00             │    │       Bs 1.980,00             │
│       ✓ Socket compatible     │    │ ┌───────────────────────────┐ │
└───────────────────────────────┘    │ │ ⚠ Socket LGA1700; tu placa│ │
                                     │ │   usa AM5.                │ │
                                     │ └───────────────────────────┘ │
                                     └───────────────────────────────┘
```

- Seleccionada: borde 2 px `--pino-600`, fondo `--pino-50`, check en esquina.
- Deshabilitada: opacidad 70 %, **sin** `pointer-events` para el texto de la causa (debe poder leerse y copiarse), `aria-disabled="true"` y la causa enlazada con `aria-describedby`.
- Causa: bloque «Incompatible» de IDENTIDAD §5 (fondo `--rojo-50`, borde `--rojo-600`, texto `--rojo-800`, ícono `x-circle`).
- Agotada: «Agotado» en `--nieve-500` con ○; misma presentación deshabilitada.

#### Paso del configurador

```
ESCRITORIO
 (✓)━━━(✓)━━━(③)━━━( 4 )┄┄( 5 )━━━( 6 )━━━( 7 )┄┄( 8 )
 CPU   Placa  RAM   GPU*   Almac. Fuente Gabin. Refrig.*
 * opcional

MÓVIL
 Paso 3 de 8 · Memoria RAM       ▓▓▓░░░░░  (barra de progreso)
```

| Estado | Visual | Accesibilidad |
| ------ | ------ | ------------- |
| Pendiente | Círculo borde `--nieve-300`, número `--nieve-600` | `aria-current` ausente |
| Activo | Círculo `--oro-300`, número `--nieve-950` | `aria-current="step"` |
| Completo | Círculo `--pino-600` con check blanco | Texto oculto «completado» |
| Inválido | Círculo `--rojo-50` con borde `--rojo-600` e ícono `alert-triangle` | Texto oculto «requiere reemplazo» |
| Opcional | Línea punteada hacia el siguiente + asterisco | «opcional» en la etiqueta |

Todos los pasos son clicables (navegación libre hacia atrás y hacia adelante); los pasos posteriores a uno inválido muestran un aviso, no se bloquean.

#### Barra de presupuesto (RF-23, ajustada por A-02/A-03)

| Uso | Barra | Mensaje | Ícono |
| --- | ----- | ------- | ----- |
| Sin presupuesto (RUI-04) | Vacía, punteada | «Define un presupuesto para controlar tu gasto» + botón | `wallet` |
| 0 – 89 % | `--pino-600` | «Te quedan **Bs 1.250,00**» | `wallet` |
| 90 – 100 % | `--oro-500`, fondo `--oro-50` | «Te acercas al límite: quedan **Bs 180,00**» | `alert-triangle` |
| > 100 % | `--rojo-600`, fondo `--rojo-50` | «Excedes tu presupuesto por **Bs 320,00**» | `x-circle` |

Excederlo **no bloquea** guardar ni agregar al carrito (RF-23 solo exige aviso); sí cambia el botón principal a una variante con ícono de advertencia. El mensaje se anuncia por `aria-live` solo al **cruzar** un umbral, no en cada cambio.

#### Línea de paquete en el carrito (RF-28)

```
┌──────────────────────────────────────────────────────────────┐
│ (img)  🧩 PC Gamer Aurora                       [− 1 +]  🗑  │
│        8 componentes                  Bs 9.420,00           │
│        ▸ Ver componentes                                     │
│   ─ ─ ─ ─ (expandido) ─ ─ ─ ─                                │
│        Procesador   Ryzen 5 7600X            Bs 1.890,00     │
│        Placa madre  ASUS B650M               Bs 1.250,00     │
│        …                                                     │
└──────────────────────────────────────────────────────────────┘
```

Si un componente del paquete se agota (RF-34): la línea se enmarca con el bloque de error «El **Ryzen 5 7600X** ya no está disponible. Quita el paquete o reemplázalo en el configurador.» con enlace «Editar configuración». El botón de continuar queda deshabilitado con su causa.

---

## 6. Color aplicado por zona

La paleta ya está definida; esta tabla decide **qué combinación aprobada** (IDENTIDAD §4.1) usa cada zona.

| Zona / vista | Combinación | Acentos permitidos (máx. uno de temporada) |
| ------------ | ----------- | ------------------------------------------ |
| Catálogo, detalle, carrito, pedidos | **Nieve** | Rojo (acción), oro (contador) |
| Hero del catálogo / banner de promoción | **Navidad clásica** | Oro solo en títulos ≥ 24 px (3.81:1) |
| Configurador (fondo de la sección) | **Pino y oro** | Oro = paso activo |
| Tabla de especificaciones y comparador | **Carbón tech** | `--rojo-400` para diferencias |
| Footer, encabezado de cotización | **Nochebuena** | `--rojo-400` |
| Confirmación de pedido | **Pino y oro** | Copos dorados |
| Precio en oferta, cupón aplicado | **Bastón de caramelo** | `--rojo-700` |
| Modo oscuro (toda la app) | **Carbón tech** + tabla de IDENTIDAD §9 | Primario `--rojo-400` |

Reglas que se verifican en revisión (IDENTIDAD §4.3): no hay texto rojo sobre verde ni al revés; no hay texto blanco sobre oro; no hay `--rojo-600` sobre fondo oscuro; una tarjeta lleva un solo color de temporada.

**Uso de rojo por pantalla:** a lo sumo **un** botón relleno rojo visible a la vez. Los demás botones son secundarios (borde) o terciarios, para que «el rojo mande sin gritar».

---

## 7. Diseño de cada vista

> Wireframes de baja fidelidad. Los números `(n)` remiten a la tabla de notas de cada vista.

### 7.1 Catálogo — `#/catalogo` (RF-01..13)

```
ESCRITORIO
┌─────────────────────────────────────────────────────────────────────┐
│ HERO (Navidad clásica, 220 px)                                      │
│ «Arma tu PC para estas fiestas»   [ Ir al configurador ]            │
├───────────────┬─────────────────────────────────────────────────────┤
│ FILTROS (1)   │ Componentes                    [▦][☰]  Ordenar ▾    │ (2)
│               │ Mostrando 12 de 34 productos                        │ (3)
│ Categoría     │ Filtros activos: [AMD ×] [Bs 500–2.000 ×] Limpiar   │ (4)
│  ○ Todas (34) │ ┌──────┐ ┌──────┐ ┌──────┐ ┌──────┐                 │
│  ○ Procesad.(5)│ │ card │ │ card │ │ card │ │ card │                 │
│  ○ Placa (4)  │ └──────┘ └──────┘ └──────┘ └──────┘                 │
│  …            │ ┌──────┐ ┌──────┐ ┌──────┐ ┌──────┐                 │
│ Disponibilidad│ │ card │ │ card │ │ card │ │ card │                 │
│  ☑ En stock   │ └──────┘ └──────┘ └──────┘ └──────┘                 │
│ Precio        │                                                     │
│  ──●────●──   │            [ Cargar más ]  (o paginación)           │ (5)
│  [min] [max]  │                                                     │
│ Marca         │                                                     │
│  [buscar…]    │                                                     │
│  ☐ AMD (7)    │                                                     │
│ [Limpiar]     │                                                     │
└───────────────┴─────────────────────────────────────────────────────┘

MÓVIL
┌──────────────────────────┐
│ [🔍 Buscar…]             │
│ [⚙ Filtros (2)] [Ordenar▾]│  ← sticky bajo el header
│ Mostrando 12 de 34       │
│ ┌───────┐ ┌───────┐      │  ← 2 columnas
│ │ card  │ │ card  │      │
│ └───────┘ └───────┘      │
└──────────────────────────┘
```

| N.º | Detalle |
| --- | ------- |
| (1) | Panel de 280 px. Categoría con conteo (RF-09), disponibilidad, rango de precio con deslizante doble + campos (RF-10) y marca con búsqueda interna (RF-11). En móvil se abre como `<dialog>` a pantalla completa con botón fijo «Ver 12 resultados». |
| (2) | Selector de vista cuadrícula/lista (RUI-01) y orden: Más recientes, Precio ↑, Precio ↓, Nombre (RF-05). |
| (3) | Contador «Mostrando X de N productos», anunciado en la región viva. |
| (4) | Chips de filtros activos, cada uno quitable; «Limpiar filtros» (RF-12). |
| (5) | **Decisión:** «Cargar más» de 12 en 12 (el filtrado es en memoria y el catálogo cabe en una página; evita paginación que rompa «Atrás»). |
| — | **Búsqueda:** en el header, con *debounce* de 150 ms (ARQUITECTURA §11). Resultados en tiempo real; `Esc` limpia. |
| — | **Sin resultados (RF-13):** estado vacío «No encontramos componentes con esos filtros» + botón «Limpiar filtros» + sugerencia de categorías populares. |
| — | **Cuadrícula:** 4 columnas (≥ 1280), 3 (≥ 1024 con filtros), 2–3 (tablet), 2 (móvil). |

### 7.2 Detalle de producto — `#/producto/:id` (RF-14..16)

```
ESCRITORIO
 Inicio › Catálogo › Procesadores › Ryzen 5 7600X
┌─────────────────────────┬───────────────────────────────────────────┐
│                         │ [MÁS VENDIDO]  AMD · SKU R5-7600X         │
│       (imagen           │ Ryzen 5 7600X                             │ H1
│        grande)          │ ● En stock · 14 disponibles               │
│                         │                                           │
│                         │ Bs 1.890,00   ~~Bs 2.100,00~~  −10 %      │
│                         │                                           │
│                         │ Cantidad [− 1 +]   [ 🛒 Agregar al carrito]│
│                         │ [♡ Guardar]   [🧩 Usar en el configurador]│
├─────────────────────────┴───────────────────────────────────────────┤
│ [Descripción] [Especificaciones] [Compatibilidad]      ← pestañas   │
│ ┌─────────────────────────────────────────────────────────────────┐ │
│ │ Fondo carbón tech                                               │ │
│ │ NÚCLEOS ......... 6          SOCKET ........ AM5                │ │
│ │ HILOS ........... 12         MEMORIA ....... DDR5               │ │
│ │ FRECUENCIA ...... 4,7 GHz    CONSUMO (TDP) . 105 W              │ │
│ │ Incluye cooler .. No         GRÁFICOS INT .. Sí                 │ │
│ └─────────────────────────────────────────────────────────────────┘ │
├─────────────────────────────────────────────────────────────────────┤
│ Compatible con: placas AM5 · memoria DDR5      (enlace al catálogo) │
└─────────────────────────────────────────────────────────────────────┘
```

- En móvil, las pestañas pasan a **acordeón** y el botón «Agregar al carrito» se vuelve barra fija inferior sobre la navegación (con el precio a la izquierda).
- La cantidad se limita al stock efectivo; con stock de 3, el «+» se deshabilita en 3 y aparece «Máximo disponible».
- Pestaña **Compatibilidad** (RF-16): lista socket, tipo de memoria, consumo y tamaño con íconos y valores en mono.
- «Usar en el configurador» (mejora opcional) abre `#/configurador` con el componente preseleccionado.
- Producto inexistente: vista «No encontrada» con enlace al catálogo.

### 7.3 Configurador — `#/configurador` y `#/configurador/:buildId` (RF-17..27)

Es la vista central. Fondo de sección **Pino y oro** (`--pino-800`), con las opciones sobre superficies claras para mantener contraste.

```
ESCRITORIO
┌─────────────────────────────────────────────────────────────────────┐
│ Armar mi PC · «Sin título» ✎         [Cargar ▾] [Guardar] [Cotizar] │
│ (✓)━(✓)━(③)━(4)┄(5)━(6)━(7)┄(8)                                    │ (1)
├───────────────────────────────────────────┬─────────────────────────┤
│ Paso 3 de 8 · Memoria RAM                 │ RESUMEN EN VIVO     (4) │
│ Compatible con: AM5 · DDR5 · 4 ranuras    │ ┌─────────────────────┐ │
│                                           │ │ Presupuesto  Bs 8.000│ │ (5)
│ Filtrar: [Todas ▾] Ordenar: [Precio ↑ ▾]  │ │ ▓▓▓▓▓▓░░░░ 62 %      │ │
│ ┌───────────────────────────────────────┐ │ │ Te quedan Bs 3.040   │ │
│ │ opción seleccionable                  │ │ └─────────────────────┘ │
│ ├───────────────────────────────────────┤ │ ✓ CPU   Ryzen 5   1.890 │
│ │ opción seleccionada ✓                 │ │ ✓ Placa B650M     1.250 │
│ ├───────────────────────────────────────┤ │ ✓ RAM   —             — │
│ │ opción deshabilitada + causa          │ │ · GPU  (opcional)     — │
│ └───────────────────────────────────────┘ │ …                       │
│                                           │ Consumo 285 W / 650 W   │ (6)
│ [‹ Anterior]                [Siguiente ›] │ ▓▓▓▓░░░░░░  OK          │
│                                           │ ─────────────────────── │
│                                           │ TOTAL    Bs 4.960,00    │
│                                           │ [🛒 Agregar al carrito] │ (7)
└───────────────────────────────────────────┴─────────────────────────┘

MÓVIL
┌──────────────────────────┐
│ Paso 3 de 8 · RAM  ▓▓▓░░ │
│ (lista de opciones)      │
│                          │
│ [‹]   [Siguiente ›]      │
├──────────────────────────┤  ← hoja inferior colapsada, fija
│ Total Bs 4.960 · 62 % ⌃  │   toca para expandir el resumen completo
└──────────────────────────┘
```

| N.º | Detalle |
| --- | ------- |
| (1) | Paso a paso en el orden de RF-17. GPU y refrigeración llevan «Omitir» **solo** si el procesador tiene gráficos integrados / cooler incluido (RF-18); en ese caso la opción «Usar gráficos integrados» aparece como primera tarjeta del paso. |
| (2) | **Encabezado del paso:** nombre, y una línea con las restricciones heredadas («Compatible con: AM5 · DDR5 · 4 ranuras»). Explica por qué algunas opciones están deshabilitadas. |
| (3) | **Cambio de componente previo (RF-21):** al reemplazar el procesador, los pasos afectados pasan a estado *inválido* y aparece un banner en la parte superior del paso: «Cambiaste el procesador. **2 componentes** ya no son compatibles: Placa madre, RAM. [Revisar]». El botón lleva al primer paso inválido. |
| (4) | **Resumen en vivo** (RF-22), sticky a la derecha. Lista cada ranura con ✓ (completa), ⚠ (inválida), · (vacía/opcional) y precio en mono. Clic en una fila → salta a ese paso. |
| (5) | Barra de presupuesto (§5.2). Botón de edición para cambiar el monto. |
| (6) | Medidor de potencia: «Consumo estimado 285 W · Fuente 650 W». Tres estados: suficiente (pino), margen justo (oro), insuficiente (rojo; mensaje de la regla «Consumo ↔ Fuente»). |
| (7) | **Acciones (RF-18, RF-24, RF-26, RF-27):** «Guardar», «Cotizar» y «Agregar al carrito» se **habilitan solo** si la configuración está completa y sin incompatibilidades. Deshabilitados muestran bajo el botón la causa: «Falta: Fuente de poder, Gabinete». |
| — | **Almacenamiento (RF-17):** es el único paso multiselección: las opciones son casillas, se pueden elegir varias unidades y el paso se da por completo con al menos una. Cada unidad elegida aparece como fila propia en el resumen. Las reglas de ranuras M.2 y puertos SATA se evalúan sobre el total de unidades. |
| — | **Arrastrar y soltar (RUI-11):** cada tarjeta de opción tiene un asa «⠿» y se arrastra hacia su ranura en el resumen en vivo; la ranura válida se resalta en `--pino-600` y las inválidas en `--rojo-600` con la causa. Arrastrar un componente fuera de su ranura lo quita (con «Deshacer»). En almacenamiento las unidades se reordenan arrastrando. En móvil se inicia con pulsación larga. La alternativa por clic y teclado (Enter/Espacio para elegir) siempre está disponible y suelta con las mismas validaciones. |
| — | **Guardado (RF-24):** diálogo con campo «Nombre de la configuración» (obligatorio, 3–40 caracteres). Menú «Cargar» lista las guardadas con editar y eliminar (con «Deshacer»). |
| — | **Configuración completa:** el panel de resumen muestra una cinta dorada «¡Configuración lista!» y una animación breve de copo (se omite con `prefers-reduced-motion`). |
| — | **Presets (RF-OP-01):** al entrar en una configuración vacía se ofrecen tres tarjetas «Gamer · Oficina · Diseño» antes del paso 1. Cargarlas rellena los pasos; el usuario las edita. |
| — | **Móvil:** las opciones ocupan el ancho completo, el resumen vive en una hoja inferior colapsable (`<dialog>` no modal con `aria-expanded`). |

### 7.4 Mis configuraciones y comparador — `#/comparar?ids=a,b,c` (RF-24, RF-25)

Combinación **Carbón tech**.

```
ESCRITORIO
┌─────────────────────────────────────────────────────────────────────┐
│ Comparar configuraciones                      [ + Agregar (2 de 3) ]│
├────────────────┬──────────────────┬──────────────────┬──────────────┤
│                │ Aurora        ×  │ Oficina       ×  │ (vacía)      │
│                │ Bs 9.420,00      │ Bs 4.180,00      │ + Elegir     │
├────────────────┼──────────────────┼──────────────────┼──────────────┤
│ Procesador     │ Ryzen 5 7600X    │ Ryzen 5 5600G    │              │
│ Placa madre    │ B650M            │ B550M            │              │
│ Memoria RAM    │ 32 GB DDR5   ◀   │ 16 GB DDR4       │              │ ◀ = mejor
│ Tarjeta gráf.  │ RTX 4060         │ Integrada        │              │
│ Almacenamiento │ 1 TB NVMe        │ 500 GB NVMe      │              │
│ Fuente         │ 650 W            │ 450 W            │              │
│ Consumo        │ 285 W            │ 140 W            │              │
│ TOTAL          │ Bs 9.420,00      │ Bs 4.180,00 ▼    │              │ ▼ = menor
├────────────────┴──────────────────┴──────────────────┴──────────────┤
│ [☑ Solo diferencias]      [Cotizar]  [Agregar al carrito]  por col. │
└─────────────────────────────────────────────────────────────────────┘
```

- Las **diferencias** se resaltan con fondo `--rojo-950` + texto `--rojo-300`, y se acompañan de un marcador (▲ ▼ ≠), nunca solo color.
- Interruptor «Solo diferencias» oculta las filas idénticas.
- Cabecera de columna fija (`position: sticky`) al desplazarse.
- **Móvil:** se muestra una configuración por vez con pestañas y un selector «Comparar con…»; la columna activa fija a la izquierda mantiene las etiquetas.
- Con menos de 2 configuraciones guardadas: estado vacío «Guarda al menos dos configuraciones para compararlas» + enlace al configurador.
- Selector de configuraciones: lista con casillas, máximo 3 (la cuarta casilla se deshabilita con la causa).

### 7.5 Cotización — `#/cotizacion/:quoteNumber` (RF-26)

```
┌─────────────────────────────────────────────────────────────────────┐
│ ▣ ROJO SILICIO                       COTIZACIÓN  COT-20261203-001   │ ← Nochebuena
│                                      Fecha 03/12/2026               │
│                                      Válida hasta 10/12/2026 (7 días)│
├─────────────────────────────────────────────────────────────────────┤
│ Configuración: PC Gamer Aurora                                      │
│ ┌──────────────┬──────────────────────┬───┬───────────┬────────────┐│
│ │ Componente   │ Descripción          │Cant│ P. unit. │ Subtotal   ││
│ │ Procesador   │ AMD Ryzen 5 7600X    │ 1 │ 1.890,00  │ 1.890,00   ││
│ │ …            │                      │   │           │            ││
│ └──────────────┴──────────────────────┴───┴───────────┴────────────┘│
│                              Subtotal       Bs 9.800,00            │
│                              Descuentos    −Bs   380,00            │
│                              TOTAL          Bs 9.420,00            │
│ Precios en bolivianos, sin impuestos. Sujetos a disponibilidad.     │
├─────────────────────────────────────────────────────────────────────┤
│ [🖨 Imprimir]  [⬇ Descargar HTML]  [🛒 Agregar al carrito]          │ ← no se imprimen
└─────────────────────────────────────────────────────────────────────┘
```

- Los precios están **congelados** al momento de cotizar (ARQUITECTURA §8); si cambian en el catálogo se muestra una nota «Los precios actuales difieren».
- Si la cotización venció, aparece la etiqueta «Vencida» (oro) y «Agregar al carrito» recalcula con precios vigentes tras un aviso.
- **Impresión (RUI-08):** `@media print` oculta header, footer, botones y navegación; fondo blanco, texto negro, A4 con márgenes de 15 mm, evitando cortar filas de la tabla entre páginas. El HTML descargable lleva los estilos en línea.

### 7.6 Carrito — `#/carrito` (RF-28..36)

```
ESCRITORIO
┌──────────────────────────────────────────┬──────────────────────────┐
│ Tu carrito (3)                  [Vaciar] │ RESUMEN                  │
│ ┌──────────────────────────────────────┐ │ Subtotal     Bs 9.800,00 │
│ │ (img) Ryzen 5 7600X     [− 1 +]  🗑  │ │ Descuentos  −Bs   380,00 │
│ │       Bs 1.890,00                    │ │ Cupón ARMATUPC  ×  −Bs 94│
│ ├──────────────────────────────────────┤ │ Envío        Bs    35,00 │
│ │ paquete «PC Gamer Aurora» ▸          │ │ ──────────────────────── │
│ ├──────────────────────────────────────┤ │ TOTAL       Bs 9.356,00  │
│ │ línea NO DISPONIBLE (borde de error) │ │                          │
│ └──────────────────────────────────────┘ │ Código promocional       │
│ [‹ Continuar comprando]                  │ [__________] [Aplicar]   │
│                                          │ Gratis desde Bs 2.000   │
│                                          │ [ Continuar al pago ]    │
└──────────────────────────────────────────┴──────────────────────────┘
```

| Elemento | Comportamiento |
| -------- | -------------- |
| Cambio de cantidad | Actualiza totales al instante; el «+» se deshabilita al llegar al stock efectivo contando sueltos + paquetes (RF-29), con el texto «Solo quedan 2 unidades (1 está en un paquete)». |
| Eliminar / vaciar | Sin diálogo; toast «Producto quitado · **Deshacer**» (6 s). Vaciar muestra «Carrito vaciado · Deshacer». |
| Código promocional | Estados: vacío, aplicado (chip `--pino-100` con el código en mono y ×), **rechazado** con causa en español: «El código VENCIÓ el 31/12», «Requiere una compra mínima de Bs 1.000,00; te faltan Bs 140,00». Solo un código por orden: aplicar otro reemplaza al anterior con aviso. |
| Barra de envío gratis | «Te faltan Bs 120 para envío gratis» con barra fina; al lograrlo, «¡Envío gratis!» en `--pino-700`. Los umbrales vienen de `settings.json`. |
| Línea no disponible (RF-34) | Borde `--rojo-600`, texto de error, botón «Quitar». «Continuar al pago» queda deshabilitado con la causa. |
| Precio | Cada precio con descuento muestra el original tachado; el total del carrito no puede ser negativo (§4.2.5). |
| Móvil | Resumen en una **barra fija inferior** con el total y «Continuar al pago»; el detalle del resumen se abre al tocarla. |

### 7.7 Checkout — `#/checkout` (RF-37..40, RUI-03)

```
ESCRITORIO (dos columnas, REQUERIMIENTOS §6)
┌──────────────────────────────────────────┬──────────────────────────┐
│ 1 Resumen de tu pedido                   │ 2 Datos de entrega       │
│ (img) Ryzen 5 7600X  × 1    Bs 1.890,00  │ Nombre completo *        │
│ (img) PC Gamer Aurora × 1   Bs 7.510,00  │ [____________________]   │
│        ▸ ver componentes                 │ Teléfono *   Correo *    │
│ ──────────────────────────────────────── │ [________]   [________]  │
│ Subtotal              Bs 9.400,00        │ Ciudad *    Dirección *  │
│ Descuentos           −Bs   380,00        │ [________]  [_________]  │
│ Cupón                −Bs    94,00        │                          │
│ Envío                 Bs    35,00        │ 3 Pago (simulado)        │
│ TOTAL                 Bs 8.956,00        │ ┌────┐┌────┐┌────┐┌────┐ │
│                                          │ │VISA││ MC ││PayP││ QR │ │
│ [‹ Volver al carrito]                    │ └────┘└────┘└────┘└────┘ │
│                                          │ Número de tarjeta *      │
│                                          │ [#### #### #### ####]    │
│                                          │ Expira [MM/AA]  CVV [###]│
│                                          │ ℹ No guardamos datos de  │
│                                          │   tarjeta.               │
│                                          │ [   COMPRAR AHORA   ]    │
└──────────────────────────────────────────┴──────────────────────────┘

MÓVIL: una columna en este orden → Resumen (colapsado) · Entrega · Pago · Comprar ahora (fijo).
```

- **Izquierda:** líneas del carrito de solo lectura (editar → «Volver al carrito»), con el cuadro de totales de RF-40.
- **Método de pago (RUI-03):** *radio cards*. Visa/Mastercard muestran los campos de tarjeta; PayPal muestra «Serás redirigido a PayPal (simulado)»; QR muestra un código QR ilustrativo con «Escanea para pagar (simulado)». Los campos de tarjeta ocultos **no se validan**.
- **Validación (RF-38):** al salir de cada campo (`blur`) y al enviar. Los errores usan el bloque «Error» (ícono + texto, `aria-invalid`, `aria-describedby`). Al enviar con errores, el foco va al primer campo inválido y un resumen en la parte superior dice «Corrige 3 campos para continuar».
- **Mensajes en español (ejemplos):**

| Campo | Mensaje |
| ----- | ------- |
| Correo | «Ingresa un correo válido, por ejemplo nombre@dominio.com.» |
| Teléfono | «El teléfono debe tener 8 dígitos.» |
| Tarjeta | «La tarjeta debe tener 16 dígitos.» |
| Expiración | «La fecha de expiración debe ser futura.» |
| CVV | «El CVV debe tener 3 o 4 dígitos.» |
| Obligatorio | «Este campo es obligatorio.» |

- **Máscaras:** tarjeta en grupos de 4; expiración `MM/AA`; CVV oculto (`type="password"`, `inputmode="numeric"`, `autocomplete="cc-csc"`).
- **Botón «Comprar ahora»:** variante CTA con sombra roja. Al pulsar pasa a «Procesando…» ~1,2 s (simulación) y se deshabilita para evitar doble envío. Antes de confirmar se revalida el stock; si algo se agotó, se vuelve al carrito con el aviso.
- Aviso permanente: «Compra simulada: no se realiza ningún cobro.»

### 7.8 Confirmación — `#/pedido/:orderNumber` (RF-41)

Combinación **Pino y oro**.

```
┌─────────────────────────────────────────────────────────────────────┐
│                         ✓  (círculo pino, animación)                │
│                  ¡Gracias por tu compra, Ana!                       │ H1
│                  Pedido  ORD-20261203-001                           │ mono
│                                                                     │
│  Entrega: Av. Arce 1234, La Paz · 7xxxxxxx                          │
│  ┌ productos ┐   Total pagado: Bs 8.956,00 (Visa · simulado)        │
│                                                                     │
│          [ Ver mis pedidos ]     [ Seguir comprando ]               │
└─────────────────────────────────────────────────────────────────────┘
```

- Animación de copos dorados una sola vez (se omite con `prefers-reduced-motion`).
- Recargar la página conserva la confirmación porque se lee de `orders`.
- «Seguir comprando» es el botón principal; «Ver mis pedidos», secundario.

### 7.9 Historial de pedidos — `#/pedidos` (RF-42)

```
┌─────────────────────────────────────────────────────────────────────┐
│ Mis pedidos (4)                                                     │
│ ┌─────────────────────────────────────────────────────────────────┐ │
│ │ ORD-20261203-001   03/12/2026   3 artículos      Bs 8.956,00  ▾ │ │
│ │ ── (expandido) productos · datos de entrega · método de pago ── │ │
│ └─────────────────────────────────────────────────────────────────┘ │
│ ┌ ORD-20261128-002   28/11/2026   1 artículo       Bs   420,00  ▸ ┐ │
└─────────────────────────────────────────────────────────────────────┘
```

- Orden descendente por fecha; cada fila se expande (acordeón con `aria-expanded`).
- En escritorio se muestra como tabla (número, fecha, artículos, total); en móvil, como tarjetas.
- Vacío: «Aún no tienes pedidos» + «Ir al catálogo».
- «Volver a comprar» (opcional) agrega las líneas disponibles al carrito.

### 7.10 Lista de deseos — `#/deseos` (RUI-02, RF-OP-02)

Reutiliza la cuadrícula del catálogo con el corazón relleno (`--rojo-600`); el contador de deseos se muestra en el ícono del header. Vacía: «Marca ♡ los productos que te interesen».

### 7.11 Vistas de sistema

| Vista | Contenido |
| ----- | --------- |
| **Carga inicial** | Header real + esqueletos de tarjetas (nunca pantalla en blanco). |
| **Error de datos (RT-08)** | Ícono `wifi-off`, título «No pudimos cargar el catálogo», detalle «No se pudo leer `products.json`.», botón primario **Reintentar** y secundario «Ver detalles». Si hubiera datos en caché, se ofrece continuar. |
| **No encontrada** | «No encontramos esa página», ilustración de cable desconectado, enlaces al catálogo y al configurador. |
| **Error inesperado** | Toast genérico «Algo salió mal. Intenta de nuevo.»; el detalle técnico solo en consola. |

---

## 8. Retroalimentación y microinteracciones

| Evento | Respuesta visual | Respuesta accesible |
| ------ | ---------------- | ------------------- |
| Agregar al carrito | Toast «Agregado: Ryzen 5 7600X · [Ver carrito]»; contador hace «pop» y cae un copo dorado | Anuncio `aria-live` «Ryzen 5 7600X agregado al carrito. 4 artículos.» |
| Agregar más del stock | Toast de error «Solo quedan 2 unidades»; el control se sacude 2 px una vez | `aria-live="assertive"` |
| Elegir componente | Tarjeta pasa a «seleccionada»; el paso se completa (check pino) y el resumen resalta 600 ms la fila nueva | «Memoria RAM seleccionada. Total Bs 4.960,00.» |
| Incompatibilidad nueva | Banner de error en el resumen + paso en estado inválido | `role="alert"` |
| Presupuesto cruza 90 % / 100 % | Cambia el color de la barra y aparece el mensaje | `aria-live="polite"` solo al cruzar |
| Cupón aplicado / rechazado | Chip verde / mensaje de error bajo el campo | `aria-describedby` en el campo |
| Guardar configuración | Toast «Configuración "Aurora" guardada» | Foco regresa al botón |
| Compra | «Procesando…» → transición a confirmación con copos | Foco al `<h1>` de la confirmación |

**Tiempos (IDENTIDAD §8):** 150 ms para hover, 250 ms para paneles; toasts 5 s. Con `prefers-reduced-motion: reduce` se eliminan «pop», copos, sacudidas y esqueletos animados; quedan los cambios de color.

**Implementación de avisos (RUI-10):** los toasts, avisos de error y confirmaciones se muestran con SweetAlert2 a través de `notify.js`, con tema propio (tokens de IDENTIDAD) y textos en español. El toast con «Deshacer» usa el botón de acción del toast.

**Toasts:** esquina inferior derecha (escritorio) o sobre la barra inferior (móvil); máximo 3 apilados; los de error no se cierran solos si llevan acción.

---

## 9. Estados transversales

| Situación | Dónde ocurre | Tratamiento |
| --------- | ------------ | ----------- |
| Cargando | Toda ruta al arrancar | Esqueletos del layout final (sin saltos). |
| Vacío | Catálogo filtrado, carrito, pedidos, comparador, deseos, configuraciones | `empty-state` con mensaje, causa y **una acción**. |
| Error de datos | Arranque o recarga | `error-view` con Reintentar (RT-08). |
| Error de validación | Checkout, guardar configuración, cupón | Bloque de error con ícono; foco al primer campo. |
| Sin conexión de imágenes | Cualquier imagen externa | Imagen de respaldo con la silueta de un chip (RF-07). |
| LocalStorage corrupto | Arranque | Se reinicia en silencio; toast informativo «Reiniciamos tus datos guardados» solo si se perdió algo (RNF-05). |
| LocalStorage lleno | Guardar | Toast de error «No hay espacio para guardar. Elimina configuraciones antiguas.» |

---

## 10. Contenido y tono

- **Español neutro, tuteo**, frases cortas y verbos de acción: «Agregar», «Guardar», «Cotizar», «Comprar ahora».
- Sin tecnicismos de programación en mensajes; las razones de incompatibilidad sí usan términos de hardware (socket, DDR5, vatios).
- Precios: `Bs 1.234,50` (separador de miles con punto, decimales con coma). Fechas `dd/mm/aaaa`. Potencia `285 W`. Longitudes `336 mm`.
- Los mensajes de error dicen **qué pasó y cómo corregirlo**: «La tarjeta debe tener 16 dígitos» y no «Valor inválido».
- Etiquetas técnicas (categoría, SKU, folios) en MAYÚSCULAS mono de 11 px (IDENTIDAD §7).
- Copy de temporada con moderación (hero, confirmación, footer); el resto es neutro.

---

## 11. Accesibilidad aplicada al diseño (RNF-03)

| Criterio | Cómo se cumple en el prototipo |
| -------- | ------------------------------ |
| Contraste | Solo pares aprobados de IDENTIDAD §4.2; los marcados ⚠ se limitan a texto grande o adornos. |
| Información no solo por color | Estados de stock, compatibilidad y presupuesto llevan ícono y texto. |
| Teclado | Orden de foco lógico; `Tab`, `Shift+Tab`, `Enter`, `Space`, `Esc` (cierra filtros, diálogos, limpia búsqueda); sin trampas de foco salvo en `<dialog>` modal. |
| Foco visible | Anillo de 2 px `--rojo-600` con separación blanca (`--oro-300` en oscuro). |
| Formularios | `<label>` visible en cada campo, `aria-invalid`, `aria-describedby`, `autocomplete` correcto. |
| Imágenes | `alt` con nombre y marca del producto; decorativas con `alt=""`. |
| Anuncios | Región `aria-live` para contadores, toasts y resultados. |
| Zoom y texto | Funciona al 200 % sin scroll horizontal; tamaños en `rem`. |
| Movimiento | Respeta `prefers-reduced-motion`. |
| Tema | Respeta `prefers-color-scheme`; el interruptor guarda la preferencia (`theme`). |
| Tablas | `<th scope>` y `<caption>` en especificaciones, comparador y cotización. |

---

## 12. Trazabilidad con requerimientos

| Requerimientos | Sección de este documento |
| -------------- | ------------------------- |
| RF-01..07, RF-08..13 | §5.1 (tarjeta, filtros), §7.1 |
| RF-14..16 | §7.2 |
| RF-17..23 | §5.2 (paso, opción, presupuesto), §7.3 |
| RF-24, RF-25 | §7.3, §7.4 |
| RF-26 | §7.5 |
| RF-27..36 | §5.2 (línea de paquete), §7.6 |
| RF-37..42 | §7.7, §7.8, §7.9 |
| RT-05, RNF-01 | §3 |
| RT-07 | §4 |
| RT-08 | §7.11, §9 |
| RNF-03 | §11 |
| RF-OP-01..03 | §7.3 (presets), §7.10, §6 (modo oscuro) |

---

## 13. Criterios de aceptación del prototipo

- [ ] Cada una de las 11 rutas de §4.1 tiene wireframe de escritorio y móvil.
- [ ] Todos los componentes de §5.1 tienen sus estados dibujados con tokens de IDENTIDAD_VISUAL.
- [ ] Ninguna pantalla muestra más de un botón relleno rojo a la vez.
- [ ] Todas las combinaciones de texto y fondo usadas están en la tabla de pares verificados (§4.2 de la identidad).
- [ ] Los estados de carga, vacío y error de §9 están diseñados para cada vista.
- [ ] El flujo «catálogo → carrito → checkout → confirmación» se recorre en 4 pantallas y en móvil sin scroll horizontal.
- [ ] El flujo «configurador → incompatibilidad → corrección → cotización» se puede explicar solo con las pantallas del prototipo.
- [ ] Las inconsistencias A-01..A-05 están corregidas en los documentos origen.
- [ ] Los RUI-01..11 están incorporados a REQUERIMIENTOS.md.

---

## 14. Siguientes pasos

1. Actualizar [IDENTIDAD_VISUAL.md](IDENTIDAD_VISUAL.md) (A-01, A-02, A-03, A-05) y [REQUERIMIENTOS.md](REQUERIMIENTOS.md) (RUI-01..11; ruta `#/deseos` en RT-07).
2. Agregar `deseos` a las rutas de [ARQUITECTURA.md](ARQUITECTURA.md) §5.4 y `wishlist-view.js` a la estructura.
3. Convertir los wireframes de §7 en un prototipo navegable de alta fidelidad (HTML estático con los tokens) para validar la distribución antes de la etapa 5.
4. Iniciar la **generación incremental** según el orden de ARQUITECTURA §14, usando este documento como referencia de cada vista.
