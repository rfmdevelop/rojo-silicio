# Rojo Silicio — tienda de computadoras personalizadas

Tienda en línea simulada para comprar componentes y armar una PC a la medida, con compatibilidad verificada. Es una aplicación de **una sola página, solo frontend**: sin backend, sin base de datos y sin paso de compilación. Precios en bolivianos (Bs), sin impuestos.

Proyecto de un diplomado: **todo el código fue generado con IA** y el registro de las solicitudes está en [docs/PROMPTS.md](docs/PROMPTS.md).

## Qué permite hacer

- **Catálogo** de 40 productos con búsqueda, filtros combinables (categoría, marca, precio, disponibilidad), orden, vista de cuadrícula o lista y detalle con URL propia.
- **Configurador** de 8 pasos con reglas de compatibilidad (socket, memoria, ranuras, gabinete, GPU, fuente, almacenamiento, refrigeración), medidor de potencia, presupuesto, arrastrar y soltar con alternativa por clic y teclado, y plantillas Gamer, Oficina y Diseño.
- **Configuraciones guardadas**, comparación de 2 a 3 y **cotizaciones** con folio y vigencia, imprimibles y descargables en HTML.
- **Carrito** con productos sueltos y paquetes, control de stock, código promocional y envío.
- **Checkout simulado** con validación de entrega y pago (nunca se guardan datos de tarjeta), confirmación e historial de pedidos.
- **Lista de deseos**, modo claro/oscuro (sigue al sistema y recuerda la elección) y diseño responsive con barra inferior en móvil.

## Cómo ejecutarla

**Antes de empezar** instala [Git](https://git-scm.com/) y [Node.js](https://nodejs.org/) 22 o superior (incluye `npm` y `npx`), y usa un navegador actual. No hace falta base de datos, Docker ni variables de entorno. Detalle completo en [docs/CONTRIBUIR.md](docs/CONTRIBUIR.md#1-requisitos-del-equipo-y-puesta-en-marcha).

```bash
git clone git@github.com:rfmdevelop/rojo-silicio.git   # o con HTTPS: https://github.com/rfmdevelop/rojo-silicio.git
cd rojo-silicio
```

Necesita un servidor estático; no funciona abriendo `index.html` con `file://` porque lee los datos con `fetch`.

```bash
npm start
```

`npm start` es un atajo de `npx serve .` (está en `package.json`); no necesita `npm install`. Luego abre la dirección que muestre (por defecto `http://localhost:3000`). Cualquier otro servidor estático sirve, por ejemplo Live Server de VS Code o `python3 -m http.server`.

La aplicación no tiene dependencias de ejecución. Los únicos paquetes de npm son de desarrollo (pruebas y lint):

```bash
npm install        # solo para lint
npm test           # pruebas con node --test (sin instalar nada)
npm run lint       # ESLint sobre src y tests
```

## Estructura

```
index.html            página única y barra de navegación
src/domain/           reglas puras: precios, compatibilidad, stock, validaciones
src/application/      casos de uso (carrito, configurador, pedidos, cotizaciones…)
src/infrastructure/   lectura de JSON, LocalStorage, reloj, exportación HTML
src/presentation/     vistas, componentes y router por hash
src/main.js           raíz de composición: único lugar donde se conectan las capas
css/  data/  assets/  estilos, datos JSON de solo lectura e imágenes locales
vendor/               SweetAlert2 y SortableJS como archivos locales (sin modificar)
tests/                pruebas unitarias y de arquitectura
docs/                 documentación del proyecto
```

Los datos del catálogo viven en `data/*.json` (solo lectura). Lo que genera la persona (carrito, configuraciones, cotizaciones, pedidos, stock vendido, deseos y tema) se guarda en **LocalStorage** con el formato `{ "version": N, "data": … }`; si está dañado se reinicia sin romper la app.

## Rutas

`#/catalogo` · `#/producto/:id` · `#/configurador` · `#/configurador/:buildId` · `#/comparar` · `#/cotizacion/:folio` · `#/carrito` · `#/checkout` · `#/pedido/:folio` · `#/pedidos` · `#/deseos`

## Documentación

| Documento | Contenido |
| --------- | --------- |
| [REQUERIMIENTOS](docs/REQUERIMIENTOS.md) | Fuente de verdad funcional y criterios de aceptación |
| [ARQUITECTURA](docs/ARQUITECTURA.md) | Capas, estructura de archivos y decisiones (D-01 a D-30) |
| [MODELADO_DATOS](docs/MODELADO_DATOS.md) | Formato de los JSON y de LocalStorage |
| [IDENTIDAD_VISUAL](docs/IDENTIDAD_VISUAL.md) y [PROTOTIPADO_VISUAL](docs/PROTOTIPADO_VISUAL.md) | Colores, componentes y pantallas |
| [PLAN_IMPLEMENTACION](docs/PLAN_IMPLEMENTACION.md) y [PROCESO](docs/PROCESO.md) | Fases de construcción y proceso seguido |
| [PROMPTS](docs/PROMPTS.md) | Registro de solicitudes a la IA |
| [CONTRIBUIR](docs/CONTRIBUIR.md) y [GUIA_DESARROLLO](docs/GUIA_DESARROLLO.md) | Entorno, reglas y recetas para cambiar el código |
| [DATOS](docs/DATOS.md), [PRUEBAS](docs/PRUEBAS.md) y [OPERACION](docs/OPERACION.md) | Contrato de datos, estrategia de pruebas y manual de publicación |
| [REFERENCIA](docs/REFERENCIA.md) | Qué hace cada módulo: casos de uso, dominio, vistas y componentes |
| [ESTADO](docs/ESTADO.md) | Qué está hecho, verificado y pendiente; decisiones abiertas |

Empieza por el [índice y glosario de la documentación](docs/README.md).

## Publicación

Es un sitio estático: basta publicar la raíz del proyecto (`index.html`, `src/`, `css/`, `data/`, `vendor/`, `assets/`). El router usa hash, así que no necesita reglas de reescritura. El flujo [.github/workflows/pages.yml](.github/workflows/pages.yml) corre las pruebas y publica en GitHub Pages al subir cambios a `main` (Pages usa la fuente «GitHub Actions»). Sitio: https://rfmdevelop.github.io/rojo-silicio/

## Navegadores

Pensada para las versiones actuales de Chrome, Firefox, Edge y Safari. Las imágenes de productos vienen de Wikimedia: si alguna falla o se limita, se muestra una imagen local de respaldo.
