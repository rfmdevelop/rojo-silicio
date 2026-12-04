# Estrategia de pruebas

Qué se prueba, dónde, cómo se escriben las pruebas y qué **no** cubre la automatización. Las reglas de uso diario están en [CONTRIBUIR.md](CONTRIBUIR.md) §5; aquí está el detalle.

## 1. Cómo se ejecutan

```bash
npm test         # node --test "tests/**/*.test.js": no necesita npm install
npm run lint     # ESLint sobre src y tests (necesita npm install)
```

- Se usa el ejecutor de pruebas que trae Node (`node:test` y `node:assert/strict`). No hay navegador, ni jsdom, ni framework de pruebas.
- Estado al 4 de diciembre de 2026: **485 pruebas, todas correctas**. Una parte se genera por cada archivo de `src/` (la prueba de arquitectura), así que el total crece solo al agregar archivos.
- El CI (`.github/workflows/pages.yml`) corre `npm ci`, `npm run lint` y `npm test` antes de desplegar.

## 2. Qué hay en cada carpeta

| Carpeta | Qué prueba | Cómo |
| ------- | ---------- | ---- |
| `tests/domain/` | Reglas de negocio puras: dinero, precios, descuentos, stock, carrito, compatibilidad, cotizaciones, comparación, validación de catálogo y de checkout | Funciones con datos de entrada y salidas esperadas; sin dobles. Muchas usan los JSON reales de `data/` |
| `tests/infrastructure/` | Casos de uso de `application/` y adaptadores de `infrastructure/` | Casos de uso con **repositorios en memoria**; repositorios de LocalStorage con `fakeStorage()`; el catálogo con `fakeFetch()` |
| `tests/presentation/` | Componentes, utilidades de la interfaz, el router por hash, el tema y el contraste | Los componentes devuelven HTML y se verifican como **cadenas** (con `String(...)` y expresiones regulares). No hay DOM |
| `tests/shared/` | `buildHref` y `ROUTES` | Funciones puras |
| `tests/data/` | La forma y las referencias de los JSON reales de `data/` | Lee los archivos con `readData()` |
| `tests/architecture.test.js` | Reglas de capas y seguridad de la página | Lee el código fuente como texto (ver 4) |
| `tests/smoke.test.js` | Que existan `vendor/` y la imagen de respaldo, y que los JSON sean válidos | Lee archivos |
| `tests/helpers/fakes.js` | Dobles compartidos | Ver 3 |

La carpeta `infrastructure/` mezcla a propósito casos de uso y adaptadores (casi todos los archivos prueban un caso de uso completo contra un repositorio simulado). Si buscas la prueba de un caso de uso, mira ahí.

## 3. Dobles y datos de prueba (`tests/helpers/fakes.js`)

| Ayuda | Para qué |
| ----- | -------- |
| `readData(nombre)` | Lee un JSON real de `data/` (`readData('products')`). Es la forma preferida: las pruebas se rompen si se rompen los datos |
| `fakeStorage({ failOnSet })` | Simula `localStorage`. Con `failOnSet` hace fallar las escrituras (cuota llena, bloqueo) |
| `fakeLogger()` | Registra `warn` y `error` en lugar de imprimirlos |
| `fakeFetch(overrides)` | Simula `fetch` sirviendo los JSON reales. `overrides` cambia un archivo: un número es un estado HTTP, `'malformed'` un JSON roto, `'network'` un fallo de red, y un objeto se sirve tal cual |

Para el reloj, los casos de uso reciben un objeto `{ now: () => new Date(...) }`; no hace falta ayuda aparte. Los generadores aleatorios (`random`) también se pasan por parámetro.

## 4. Pruebas que cuidan el diseño

`tests/architecture.test.js` falla si:

- una capa importa de otra que no debe (por ejemplo, el dominio importa de `presentation/`);
- un archivo de `domain/` usa `document`, `window`, `localStorage` o `fetch`;
- se escribe HTML (`innerHTML =`, `insertAdjacentHTML`, `document.write`, `eval`) fuera de los lugares revisados;
- aparecen manejadores en línea (`onclick=`, `onchange=`, `oninput=`, `onsubmit=`, `onerror=`, `onload=`) en el código.

Los **estilos en línea** (`style=`) están prohibidos por la CSP, pero ninguna prueba los vigila: se detectan en revisión.

Otras que protegen decisiones: `tests/presentation/contrast.test.js` calcula el contraste WCAG de los pares de color reales de `css/tokens.css` en claro y en oscuro; `tests/data/data-files.test.js` valida los datos.

## 5. Qué probar al agregar algo

| Cambio | Prueba mínima |
| ------ | ------------- |
| Regla de dominio | Archivo en `tests/domain/` con un caso que cumple, uno que falla y los bordes (cero, tope, vacío) |
| Caso de uso | En `tests/infrastructure/`, con repositorios en memoria: el camino correcto, cada `reason` posible y que **no** se escriba nada cuando falla |
| Repositorio de LocalStorage | Lectura vacía, guardado, dato corrupto (se reinicia), versión distinta |
| Componente | Cadena HTML: estados, atributos ARIA, escape del texto de usuario |
| Dato nuevo en `data/` | Normalmente nada nuevo: las pruebas de datos ya lo cubren |
| Regla de compatibilidad nueva | Caso que cumple y caso que falla con su mensaje (`tests/domain/compatibility.test.js`) |
| Error corregido | Una prueba que falle sin la corrección |

Las pruebas se escriben con `describe` / `it` y **descripciones en inglés**. Cada una debe ser independiente: crea sus propios dobles, no comparte estado.

## 6. Qué NO cubre la automatización

La estrategia es de pruebas unitarias y de integración sin navegador. Queda **sin prueba automática**:

| Sin cubrir | Cómo se verificó hasta ahora |
| ---------- | ---------------------------- |
| Las vistas completas y sus eventos (clic, teclado, arrastre) | A mano y con scripts de Chrome sin interfaz, no repetibles |
| El router en un navegador real (Atrás, scroll, foco) | Verificado en Chrome; el emparejador de rutas sí tiene pruebas |
| CSS: desbordes, responsive, modo oscuro | Auditoría con Chrome sin interfaz en 8 anchos (el contraste sí tiene prueba) |
| Firefox, Edge y Safari | No se verificó |
| Accesibilidad con lector de pantalla y teclado real | No se verificó |
| Impresión de cotizaciones | No se verificó |
| Rendimiento con red real | Solo medido en local |
| Despliegue en GitHub Pages | Se comprobó a mano al publicar |

Si el proyecto crece, el siguiente paso con mejor relación esfuerzo-beneficio es una prueba de extremo a extremo (por ejemplo con Playwright) de dos recorridos: «agregar al carrito y comprar» y «armar una PC, guardarla y cotizarla». Hoy no existe y habría que agregar una dependencia de desarrollo.

## 7. Verificación manual

Antes de dar por buena una versión, la lista de comprobación de [REQUERIMIENTOS.md](REQUERIMIENTOS.md) §10 y la matriz de [PLAN_IMPLEMENTACION.md](PLAN_IMPLEMENTACION.md) §4 describen lo que hay que recorrer a mano. A la fecha no se han recorrido ni marcado (ver [ESTADO.md](ESTADO.md)).
