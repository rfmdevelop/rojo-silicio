# Identidad visual — Tienda de Computadoras Personalizadas

**Proyecto:** Ejercicio 2 — Aplicación web de comercio electrónico
**Etapa del proceso:** 4. Prototipado visual
**Concepto:** _Silicio navideño_. El rojo de la temporada se lleva a un ambiente de hardware: superficies claras como la nieve, detalles técnicos en tipografía monoespaciada y acentos dorados como luces de árbol.

![Logotipo](../assets/identidad/logo.svg)

> **Nombre de trabajo:** «Rojo Silicio». Es provisional y se puede cambiar sin afectar la paleta ni los componentes.

---

## 1. Principios

| Principio                     | Qué significa en la interfaz                                                                                                  |
| ----------------------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| **El rojo manda, no grita**   | El rojo base se reserva para la acción principal, el precio en oferta y la marca. El resto de la pantalla es nieve y carbón. |
| **Precisión de taller**       | Precios, especificaciones, folios y vatios van en tipografía monoespaciada, alineados como una ficha técnica.                |
| **La Navidad es un acento**   | Verde pino y oro aparecen en etiquetas, estados y momentos especiales (configuración completa, compra exitosa).              |
| **Legible antes que festivo** | Toda combinación de texto cumple WCAG AA (4.5:1). Las que no lo cumplen están marcadas como solo decorativas.                |

---

## 2. Color base

|              | Valor                 |
| ------------ | --------------------- |
| **Nombre**   | Rojo Nochebuena       |
| **HEX**      | `#C8102E`             |
| **RGB**      | `200, 16, 46`         |
| **Token**    | `--rojo-600`          |
| **Contraste**| 5.88:1 con blanco (AA) |

Es un rojo carmesí con ligera inclinación azul, el mismo de la flor de nochebuena y de los listones de regalo. Se ubica en el paso **600** de su escala para dejar espacio a tonos más claros (fondos, estados) y más oscuros (hover, texto sobre claro, modo oscuro).

---

## 3. Paletas derivadas

Cada número debajo de la muestra indica el contraste del texto que se lee sobre ella (blanco o carbón, el que contraste más).

### 3.1 Rojo Nochebuena — primario

![Paleta rojo](../assets/identidad/paleta-rojo.svg)

| Paso | HEX       | Uso principal                                    |
| ---- | --------- | ------------------------------------------------ |
| 50   | `#FDF2F3` | Fondo de alerta suave, fila resaltada            |
| 100  | `#FBE3E5` | Fondo de etiqueta «Oferta» en variante suave     |
| 200  | `#F6C4C9` | Bordes de campos con error                       |
| 300  | `#EE97A0` | Texto de enlace en modo oscuro                   |
| 400  | `#E2606E` | **Primario en modo oscuro**                      |
| 500  | `#D42F43` | Estados intermedios, gráficos                    |
| 600  | `#C8102E` | **Base: botón principal, marca, badge «Oferta»** |
| 700  | `#A50D26` | Hover del botón, precio en oferta sobre claro    |
| 800  | `#850B20` | Botón presionado (active)                        |
| 900  | `#6B0B1C` | Encabezados sobre fondos rojos claros            |
| 950  | `#3D0410` | Fondo del footer y de la sección hero oscura     |

### 3.2 Verde Pino — complementario

El complementario natural del rojo navideño. Se usa para **éxito y compatibilidad**: «En stock», «Compatible», «Pedido confirmado».

![Paleta pino](../assets/identidad/paleta-pino.svg)

| Paso | HEX       | Uso principal                                       |
| ---- | --------- | --------------------------------------------------- |
| 50   | `#EFF7F2` | Fondo de mensaje de éxito                           |
| 100  | `#D8EDE0` | Fondo del paso completado en el configurador        |
| 400  | `#4C9F72` | Éxito en modo oscuro                                |
| 600  | `#1E6A45` | **Badge «Nuevo», texto «En stock», ícono ✔**        |
| 700  | `#175438` | Texto de éxito sobre `pino-100`                     |
| 800  | `#13432E` | Fondo de la sección del configurador                |
| 950  | `#071E15` | Fondo profundo (alternativa al carbón)              |

### 3.3 Oro Estrella — acento

Las luces del árbol. Se usa para **destacar y advertir**: «Más vendido», «Pocas unidades», presupuesto cerca del límite.

![Paleta oro](../assets/identidad/paleta-oro.svg)

| Paso | HEX       | Uso principal                                              |
| ---- | --------- | ---------------------------------------------------------- |
| 50   | `#FFF9EB` | Fondo de aviso de presupuesto                              |
| 100  | `#FDF0C8` | Fondo de advertencia                                       |
| 300  | `#F6CB52` | **Badge «Más vendido», estrella del logo, acento oscuro** |
| 500  | `#D9A21B` | Barra de presupuesto al 90–100 %                           |
| 700  | `#926310` | **Texto «Pocas unidades» sobre blanco**                    |
| 800  | `#784F14` | Texto de advertencia sobre `oro-100`                       |

> El oro **nunca** lleva texto blanco encima: los pasos 50–600 usan texto carbón.

### 3.4 Nieve y Carbón — neutros cálidos

Grises con un toque cálido para que convivan con el rojo sin verse fríos ni sucios.

![Paleta nieve](../assets/identidad/paleta-nieve.svg)

| Paso | HEX       | Uso principal                                           |
| ---- | --------- | ------------------------------------------------------- |
| 0    | `#FFFFFF` | Tarjetas, modales, formulario de pago                   |
| 50   | `#FAF8F6` | **Fondo general de la aplicación**                      |
| 100  | `#F3F0EC` | Fondo de la imagen de producto, filas alternas          |
| 200  | `#E6E1DB` | Bordes, separadores, botón deshabilitado                |
| 300  | `#D2CBC3` | Bordes de campos de formulario                          |
| 500  | `#7D756C` | Precio tachado, «Agotado» (solo texto ≥ 14 px)          |
| 600  | `#5E5750` | **Texto secundario** (marca, categoría, ayudas)         |
| 800  | `#2F2B28` | Superficies elevadas en modo oscuro                     |
| 900  | `#1E1B19` | **Texto principal**                                     |
| 950  | `#121010` | Fondo modo oscuro, texto sobre oro                      |

---

## 4. Combinaciones

### 4.1 Combinaciones aprobadas

| | |
|---|---|
| ![Navidad clásica](../assets/identidad/combo-navidad-clasica.svg) | ![Nochebuena](../assets/identidad/combo-noche-buena.svg) |
| ![Pino y oro](../assets/identidad/combo-pino-y-oro.svg) | ![Nieve](../assets/identidad/combo-nieve.svg) |
| ![Carbón tech](../assets/identidad/combo-carbon.svg) | ![Bastón de caramelo](../assets/identidad/combo-baston.svg) |

| Combinación            | Fondo     | Texto     | Acento    | Contraste texto | Dónde usarla                                     |
| ---------------------- | --------- | --------- | --------- | --------------- | ------------------------------------------------ |
| **Nieve** (por defecto)| `#FAF8F6` | `#1E1B19` | `#C8102E` | 16.2:1          | Catálogo, carrito, historial                     |
| **Navidad clásica**    | `#C8102E` | `#FFFFFF` | `#F6CB52` | 5.9:1           | Hero de temporada, banner de promoción           |
| **Nochebuena**         | `#3D0410` | `#FAF8F6` | `#E2606E` | 16.2:1          | Footer, encabezado de cotización                 |
| **Pino y oro**         | `#13432E` | `#FFF9EB` | `#F6CB52` | 10.7:1          | Configurador, pantalla de pedido confirmado      |
| **Carbón tech**        | `#121010` | `#F3F0EC` | `#E2606E` | 16.7:1          | Modo oscuro, tabla de especificaciones, comparador |
| **Bastón de caramelo** | `#FFFFFF` | `#A50D26` | `#C8102E` | 7.8:1           | Precio en oferta, cupón aplicado                 |

### 4.2 Pares de texto verificados (WCAG 2.1)

| Fondo                | Texto                | Contraste | Resultado                         |
| -------------------- | -------------------- | --------- | --------------------------------- |
| `nieve-50` #FAF8F6   | `nieve-900` #1E1B19  | 16.17:1   | ✅ AAA                            |
| `nieve-50` #FAF8F6   | `nieve-600` #5E5750  | 6.71:1    | ✅ AA                             |
| `nieve-50` #FAF8F6   | `rojo-600` #C8102E   | 5.55:1    | ✅ AA                             |
| `nieve-50` #FAF8F6   | `rojo-700` #A50D26   | 7.38:1    | ✅ AAA                            |
| `rojo-600` #C8102E   | `#FFFFFF`            | 5.88:1    | ✅ AA                             |
| `rojo-950` #3D0410   | `oro-300` #F6CB52    | 11.10:1   | ✅ AAA                            |
| `pino-800` #13432E   | `oro-300` #F6CB52    | 7.26:1    | ✅ AAA                            |
| `#FFFFFF`            | `pino-600` #1E6A45   | 6.56:1    | ✅ AA                             |
| `#FFFFFF`            | `oro-700` #926310    | 5.23:1    | ✅ AA                             |
| `oro-300` #F6CB52    | `nieve-950` #121010  | 12.27:1   | ✅ AAA                            |
| `nieve-950` #121010  | `rojo-400` #E2606E   | 5.54:1    | ✅ AA                             |
| `nieve-50` #FAF8F6   | `nieve-500` #7D756C  | 4.28:1    | ⚠️ Solo texto grande o tachado    |
| `rojo-600` #C8102E   | `oro-300` #F6CB52    | 3.81:1    | ⚠️ Solo títulos ≥ 24 px o adornos |
| `#FFFFFF`            | `rojo-400` #E2606E   | 3.42:1    | ❌ No usar para texto             |
| `nieve-950` #121010  | `rojo-600` #C8102E   | 3.22:1    | ❌ No usar: en oscuro, `rojo-400` |

### 4.3 Combinaciones prohibidas

- **Rojo sobre verde o verde sobre rojo** en texto: vibra visualmente y es ilegible para personas con daltonismo rojo-verde.
- **Texto blanco sobre oro.**
- **Rojo base sobre fondo oscuro** (`rojo-600` sobre `nieve-950`). En modo oscuro el primario pasa a `rojo-400`.
- **Más de dos colores de temporada en un mismo componente.** Una tarjeta lleva rojo _o_ verde _o_ oro, más neutros.

---

## 5. Colores semánticos

El rojo de marca y el rojo de error son el mismo color de familia. Para que un error no se confunda con un botón, el error **siempre** se acompaña de ícono y texto, y usa la variante suave (fondo `rojo-50`, borde `rojo-200`, texto `rojo-800`).

| Estado          | Fondo     | Borde     | Texto / ícono | Ejemplo                                     |
| --------------- | --------- | --------- | ------------- | ------------------------------------------- |
| Éxito           | `pino-50` | `pino-200`| `pino-700`    | «Producto agregado al carrito»              |
| Compatible      | `pino-100`| —         | `pino-700`    | «✔ Socket AM5 compatible»                   |
| Advertencia     | `oro-100` | `oro-300` | `oro-800`     | «Estás al 92 % de tu presupuesto»           |
| Error           | `rojo-50` | `rojo-200`| `rojo-800`    | «✖ La tarjeta debe tener 16 dígitos»        |
| Incompatible    | `rojo-50` | `rojo-600`| `rojo-800`    | «✖ La GPU mide 336 mm; el gabinete admite 310 mm» |
| Información     | `nieve-100`| `nieve-300`| `nieve-700` | «La cotización es válida por 7 días»        |

> Los íconos de estado son Lucide (`check`, `x-circle`, `alert-triangle`, `info`), no caracteres ✔ / ✖. Los de las tablas son solo ilustrativos.

### Etiquetas de producto (RF-02, RF-04)

| Etiqueta        | Fondo      | Texto       | Contraste |
| --------------- | ---------- | ----------- | --------- |
| **Oferta**      | `rojo-600` | `#FFFFFF`   | 5.88:1    |
| **Nuevo**       | `pino-600` | `#FFFFFF`   | 6.56:1    |
| **Más vendido** | `oro-300`  | `nieve-950` | 12.27:1   |

### Disponibilidad (RF-06)

| Estado           | Color         | Marcador |
| ---------------- | ------------- | -------- |
| En stock         | `pino-600`    | ●        |
| Pocas unidades   | `oro-700`     | ●        |
| Agotado          | `nieve-500`   | ○ + botón deshabilitado |

### Barra de presupuesto (RF-23)

| Uso del presupuesto | Color de la barra | Mensaje                                  |
| ------------------- | ----------------- | ---------------------------------------- |
| 0 – 89 %            | `pino-600`        | «Te quedan Bs X»                         |
| 90 – 100 %          | `oro-500`         | «Te acercas al límite: quedan Bs X»      |
| > 100 %             | `rojo-600`        | «Excedes tu presupuesto por Bs X»        |

---

## 6. Aplicación en componentes

![Tarjetas de producto](../assets/identidad/ui-tarjeta.svg)

| Componente                  | Reposo                         | Hover                        | Presionado / activo   | Deshabilitado               |
| --------------------------- | ------------------------------ | ---------------------------- | --------------------- | --------------------------- |
| Botón primario              | `rojo-600` / texto blanco      | `rojo-700`                   | `rojo-800`            | `nieve-200` / `nieve-600`   |
| Botón secundario            | borde `rojo-600`, texto `rojo-700` | fondo `rojo-50`          | fondo `rojo-100`      | borde `nieve-300`           |
| Botón «Comprar ahora»       | `rojo-600` + sombra roja suave | `rojo-700`                   | `rojo-800`            | —                           |
| Enlace                      | `rojo-700` subrayado           | `rojo-800`                   | —                     | —                           |
| Campo de formulario         | fondo blanco, borde `nieve-300`| borde `nieve-400`            | foco: anillo `rojo-600` 2 px | fondo `nieve-100`    |
| Paso activo (configurador)  | `oro-300` con número carbón    | —                            | —                     | —                           |
| Paso completo               | `pino-600` con ✔ blanco        | —                            | —                     | —                           |
| Contador del carrito        | círculo `oro-300`, número carbón | —                          | animación «pop» al agregar | —                     |

**Indicador de foco (RNF-03):** anillo de 2 px `rojo-600` con 2 px de separación blanca. En modo oscuro, `oro-300`.

---

## 7. Tipografía

| Rol           | Familia                 | Pesos       | Uso                                                   |
| ------------- | ----------------------- | ----------- | ----------------------------------------------------- |
| **Display**   | Bricolage Grotesque     | 700, 800    | Logo, títulos, nombre de producto, hero               |
| **Texto**     | Figtree                 | 400, 500, 600 | Párrafos, formularios, botones, navegación          |
| **Técnica**   | JetBrains Mono          | 400, 700    | Precios, especificaciones, folios, vatios, SKU, cupones |

Las tres están en Google Fonts. Bricolage aporta carácter (trazos con contraste óptico, aire artesanal) y JetBrains Mono da el tono de taller de hardware.

| Nivel        | Tamaño / interlínea | Familia y peso       |
| ------------ | ------------------- | -------------------- |
| Hero         | 56 / 60 px          | Bricolage 800, −2 % de espaciado |
| H1           | 36 / 44 px          | Bricolage 800        |
| H2           | 26 / 32 px          | Bricolage 700        |
| H3           | 20 / 28 px          | Bricolage 700        |
| Cuerpo       | 16 / 24 px          | Figtree 400          |
| Pequeño      | 14 / 20 px          | Figtree 500          |
| Precio       | 20 / 24 px          | JetBrains Mono 700   |
| Etiqueta técnica | 11 / 16 px, MAYÚSCULAS, +12 % de espaciado | JetBrains Mono 400 |

---

## 8. Forma, espacio y textura

| Elemento       | Valor                                                               |
| -------------- | ------------------------------------------------------------------- |
| Radio          | 6 px (campos), 14 px (tarjetas), 999 px (botones y etiquetas)        |
| Espaciado base | 4 px. Escala: 4, 8, 12, 16, 24, 32, 48, 64                           |
| Sombra tarjeta | `0 1px 2px rgb(18 16 16 / .06), 0 8px 24px rgb(18 16 16 / .06)`      |
| Sombra CTA     | `0 6px 20px rgb(200 16 46 / .28)`                                   |
| Textura        | Puntos de «nieve» `nieve-200` cada 24 px sobre `nieve-50`, solo en hero y fondos vacíos |
| Íconos         | Trazo de 1.75 px, esquinas redondeadas (Lucide o Phosphor)           |
| Movimiento     | 150 ms para hover, 250 ms para paneles; al agregar al carrito, el contador hace un «pop» y cae un copo dorado. Se desactiva con `prefers-reduced-motion`. |

---

## 9. Modo oscuro

| Token        | Claro       | Oscuro      |
| ------------ | ----------- | ----------- |
| Fondo        | `nieve-50`  | `nieve-950` |
| Superficie   | `#FFFFFF`   | `nieve-800` |
| Borde        | `nieve-200` | `nieve-700` |
| Texto        | `nieve-900` | `nieve-100` |
| Texto 2.º    | `nieve-600` | `nieve-400` |
| Primario     | `rojo-600`  | `rojo-400` (texto carbón) |
| Éxito        | `pino-600`  | `pino-400`  |
| Acento       | `oro-300`   | `oro-300`   |

---

## 10. Tokens CSS

```css
:root {
  /* Rojo Nochebuena — primary */
  --rojo-50: #FDF2F3;  --rojo-100: #FBE3E5; --rojo-200: #F6C4C9;
  --rojo-300: #EE97A0; --rojo-400: #E2606E; --rojo-500: #D42F43;
  --rojo-600: #C8102E; --rojo-700: #A50D26; --rojo-800: #850B20;
  --rojo-900: #6B0B1C; --rojo-950: #3D0410;

  /* Verde Pino — success / compatible */
  --pino-50: #EFF7F2;  --pino-100: #D8EDE0; --pino-200: #B2DAC2;
  --pino-300: #7FBF9A; --pino-400: #4C9F72; --pino-500: #2B8256;
  --pino-600: #1E6A45; --pino-700: #175438; --pino-800: #13432E;
  --pino-900: #0F3626; --pino-950: #071E15;

  /* Oro Estrella — accent / warning */
  --oro-50: #FFF9EB;  --oro-100: #FDF0C8; --oro-200: #FAE08D;
  --oro-300: #F6CB52; --oro-400: #EFB42A; --oro-500: #D9A21B;
  --oro-600: #B8820F; --oro-700: #926310; --oro-800: #784F14;
  --oro-900: #654216; --oro-950: #3A2308;

  /* Nieve y Carbón — warm neutrals */
  --nieve-0: #FFFFFF;   --nieve-50: #FAF8F6;  --nieve-100: #F3F0EC;
  --nieve-200: #E6E1DB; --nieve-300: #D2CBC3; --nieve-400: #A8A097;
  --nieve-500: #7D756C; --nieve-600: #5E5750; --nieve-700: #47413C;
  --nieve-800: #2F2B28; --nieve-900: #1E1B19; --nieve-950: #121010;

  /* Semantic aliases */
  --color-bg: var(--nieve-50);
  --color-surface: var(--nieve-0);
  --color-border: var(--nieve-200);
  --color-text: var(--nieve-900);
  --color-text-muted: var(--nieve-600);
  --color-primary: var(--rojo-600);
  --color-primary-hover: var(--rojo-700);
  --color-primary-active: var(--rojo-800);
  --color-on-primary: #FFFFFF;
  --color-accent: var(--oro-300);
  --color-on-accent: var(--nieve-950);
  --color-success: var(--pino-600);
  --color-warning: var(--oro-700);
  --color-danger: var(--rojo-800);
  --color-focus: var(--rojo-600);

  /* Typography */
  --font-display: "Bricolage Grotesque", "Segoe UI", sans-serif;
  --font-body: "Figtree", "Segoe UI", sans-serif;
  --font-mono: "JetBrains Mono", Consolas, monospace;

  /* Shape */
  --radius-field: 6px;
  --radius-card: 14px;
  --radius-pill: 999px;
  --shadow-card: 0 1px 2px rgb(18 16 16 / .06), 0 8px 24px rgb(18 16 16 / .06);
  --shadow-cta: 0 6px 20px rgb(200 16 46 / .28);
}

[data-theme="dark"] {
  --color-bg: var(--nieve-950);
  --color-surface: var(--nieve-800);
  --color-border: var(--nieve-700);
  --color-text: var(--nieve-100);
  --color-text-muted: var(--nieve-400);
  --color-primary: var(--rojo-400);
  --color-primary-hover: var(--rojo-300);
  --color-on-primary: var(--nieve-950);
  --color-success: var(--pino-400);
  --color-focus: var(--oro-300);
}
```

---

## 11. Archivos de la identidad

| Archivo                                   | Contenido                          |
| ----------------------------------------- | ---------------------------------- |
| `assets/identidad/logo.svg`               | Logotipo con chip y estrella       |
| `assets/identidad/paleta-*.svg`           | Escalas de las cuatro familias     |
| `assets/identidad/combo-*.svg`            | Seis combinaciones aprobadas       |
| `assets/identidad/ui-tarjeta.svg`         | Tarjetas de producto de referencia |
