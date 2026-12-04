# CLAUDE.md — Tienda de Computadoras Personalizadas (rojo-silicio)

Aplicación web de comercio electrónico para venta de componentes y armado de computadoras personalizadas. La fuente de verdad funcional es [REQUERIMIENTOS.md](docs/REQUERIMIENTOS.md).

## Restricciones técnicas (no negociables)

- Solo frontend: **sin backend, sin base de datos, sin `npm install`, sin paso de build** (RT-01, RT-09).
- JavaScript nativo (ES modules), HTML y CSS. El resto de la app no usa frameworks.
- Datos de solo lectura desde JSON en `data/` (`products`, `categories`, `compatibility`, `promotions`, `settings`, `presets`). Se leen con `fetch`.
- Persistencia solo en **LocalStorage**, con sobre `{ "version": N, "data": ... }`. Claves: `cart`, `builds`, `quotes`, `orders`, `stock`, `wishlist`, `theme`. Si los datos están corruptos, se reinician sin romper la app.
- Librerías de terceros únicamente **SweetAlert2** (alertas, toasts, confirmaciones) y **SortableJS** (drag & drop), como archivos locales en `vendor/`, sin modificar. No escribir alertas, modales ni lógica de arrastre propias.
- Navegación con rutas hash: `#/catalogo`, `#/producto/:id`, `#/configurador`, `#/comparar`, `#/carrito`, `#/checkout`, `#/pedidos`, `#/deseos`.
- Si un JSON falla, mostrar error en español con opción de reintentar.
- Se ejecuta con servidor estático (`npx serve` o Live Server), no con `file://`.

## Reglas de negocio clave

- Moneda Bs, formato `Bs 1.234,50`, sin impuestos.
- Descuento de producto primero, luego un solo código promocional; total nunca negativo.
- Envío gratis según monto mínimo medido tras descuentos (valores en `data/settings.json`).
- Stock efectivo = stock del JSON − vendido (LocalStorage). El carrito guarda solo id y cantidad.
- Folios: `COT-AAAAMMDD-NNN` y `ORD-AAAAMMDD-NNN`. Nunca guardar datos de tarjeta.
- Reglas de compatibilidad: sección 5 de docs/REQUERIMIENTOS.md.

## Estructura

Arquitectura en capas (detalle en [ARQUITECTURA.md](docs/ARQUITECTURA.md)); las dependencias apuntan siempre al dominio, que no conoce DOM, `fetch` ni `localStorage`.

```
index.html
src/domain/          reglas puras (precios, compatibilidad, stock, validaciones)
src/application/     casos de uso
src/infrastructure/  fetch JSON, LocalStorage, reloj, exportación HTML
src/presentation/    vistas, componentes, router
src/shared/ main.js theme-init.js
css/  data/  vendor/  assets/  prototipo/  tests/
```

Documentos (índice y glosario en docs/README.md; guías en docs/CONTRIBUIR.md, docs/GUIA_DESARROLLO.md, docs/REFERENCIA.md, docs/DATOS.md, docs/PRUEBAS.md y docs/OPERACION.md; estado en docs/ESTADO.md): docs/PLAN_IMPLEMENTACION.md, docs/IDENTIDAD_VISUAL.md, docs/MODELADO_DATOS.md, docs/PROTOTIPADO_VISUAL.md, docs/PROCESO.md, docs/PROMPTS.md (registro de prompts).

## Comandos

- `npm start` — servidor estático (`npx serve .`)
- `npm test` — `node --test` (incluye `tests/architecture.test.js`)
- `npm run lint` — ESLint sobre `src` y `tests`
- `npm` solo se usa para test/lint; la app en sí no tiene dependencias ni build.

## Convenciones

- Comentarios, descripciones de tests y logs de desarrollador en **inglés**.
- Textos de interfaz, mensajes de error/validación y documentación en **español**.
- Todo el código se genera con IA (RT-04): mantener un registro de prompts como entregable.
- Responsive: escritorio ≥1024 px, móvil ≤640 px con barra inferior. Accesibilidad: etiquetas, teclado, `alt`.
- Cada vista define estados de carga, vacío y error.
