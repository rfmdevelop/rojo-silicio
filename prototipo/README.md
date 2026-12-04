# Prototipo navegable — Rojo Silicio

Prototipo de la etapa 4 (ver [PROTOTIPADO_VISUAL.md](../PROTOTIPADO_VISUAL.md)). **No es el código final**: sirve para validar distribución, navegación y flujos antes de la generación incremental.

## Cómo abrirlo

- Doble clic en `index.html` (funciona con `file://`; los datos van empaquetados en `data.js`).
- O con servidor estático: `npx serve .` dentro de esta carpeta.

Las fuentes (Google Fonts) y las fotos de producto requieren internet; sin conexión se usan fuentes del sistema y la imagen de respaldo.

## Datos

`data.js` se genera desde `../data/*.json`. Si cambias los JSON: `node build-data.mjs`.

## Qué incluye

Catálogo (búsqueda, filtros, orden, vista lista/cuadrícula, URL con filtros) · detalle · lista de deseos · configurador de 8 pasos con motor de compatibilidad, presupuesto, consumo, plantillas, guardar/cargar · comparador · cotización (imprimir y descargar HTML) · carrito con cupones y envío · checkout con validación · confirmación · historial · modo oscuro · estados de error, vacío y 404 · navegación inferior en móvil.

## Herramientas del pie de página

- **Cargar datos de ejemplo:** guarda las 3 plantillas como configuraciones (para probar el comparador).
- **Simular error de carga:** muestra la vista de error con «Reintentar» (RT-08).
- **Reiniciar prototipo:** borra el LocalStorage del prototipo (claves `proto_*`).

Cupones para probar: `BIENVENIDO10` (válido), `ARMATUPC` (mínimo Bs 8.000), `BLACKFRIDAY` (vencido), `NAVIDAD2027` (aún no vigente).

## Diferencias con la app final

Sin versión de esquema en LocalStorage, sin `@layer`/módulos por capas, sin pruebas de dominio, paginación simplificada y un solo archivo CSS.
