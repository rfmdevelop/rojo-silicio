# Operación y publicación

Cómo se publica el sitio, cómo comprobar que funciona y qué hacer cuando algo falla. No hay servidor propio: el sitio es estático y lo sirve GitHub Pages.

- Sitio: https://rfmdevelop.github.io/rojo-silicio/
- Repositorio: `rfmdevelop/rojo-silicio`, rama `main`
- Flujo: [.github/workflows/pages.yml](../.github/workflows/pages.yml)

## 1. Cómo se publica

Cada push a `main` (o un lanzamiento manual desde la pestaña *Actions*, con `workflow_dispatch`) ejecuta dos trabajos:

1. **`test`**: instala con `npm ci` y corre `npm run lint` y `npm test`. Si algo falla, **no se publica**.
2. **`deploy`** (solo si `test` pasó): copia `index.html`, `src/`, `css/`, `data/`, `vendor/` y `assets/` a una carpeta `site/`, la sube como artefacto y la despliega con `actions/deploy-pages`.

Lo que **no** se publica: `docs/`, `tests/`, `package.json`, `node_modules/`, `prototipo/` y los archivos de configuración. Si agregas una carpeta que la app necesita en producción, agrégala a la línea `cp -r …` del paso *Copy the static site*; si no, el sitio publicado dará 404 en esos archivos aunque funcione en local.

Un push a `main` es, en la práctica, un despliegue. Mientras no haya protección de rama (ver [ESTADO.md](ESTADO.md) §5), conviene trabajar en ramas y fusionar con un pull request.

El sitio vive en una **subruta** (`/rojo-silicio/`). Por eso todas las rutas de archivos de la app son relativas (`css/main.css`, `data/products.json`); una ruta que empiece con `/` funcionaría en local y rompería en producción.

## 2. Preparar un repositorio nuevo (una sola vez)

GitHub Pages no se activa solo. Sin esto, el trabajo `deploy` falla con `404 … Ensure GitHub Pages has been enabled`.

Con la interfaz: *Settings → Pages → Build and deployment → Source: GitHub Actions*.

Con la línea de comandos (requiere `gh` con sesión iniciada y permisos de administrador del repositorio):

```bash
gh api -X POST repos/<usuario>/<repositorio>/pages -f build_type=workflow
```

Después, relanza el flujo: `gh workflow run pages.yml` o *Actions → Publicar en GitHub Pages → Run workflow*.

Gratuito mientras el repositorio sea **público**. En un repositorio privado hace falta un plan de pago de GitHub.

## 3. Comprobar una publicación

Tras un despliegue correcto, espera unos minutos (GitHub guarda copias en caché) y revisa:

1. `gh run list --workflow=pages.yml --limit 3`: el último debe estar en `completed / success`.
2. Abre el sitio en una ventana privada para evitar la caché del navegador.
3. El catálogo debe mostrar «Mostrando 12 de 40 productos».
4. Abre la consola del navegador: no debe haber errores 404 ni advertencias de productos omitidos (`… skipped: …`).
5. Navega a `#/configurador`, carga una plantilla y a `#/carrito`.

Si los datos de `data/` cambiaron y el navegador muestra los viejos, recarga con `Ctrl+Shift+R`.

## 4. Si algo falla

| Síntoma | Causa probable | Qué hacer |
| ------- | -------------- | --------- |
| El trabajo `deploy` falla con 404 «Ensure GitHub Pages has been enabled» | Pages no está activado | Sección 2 y relanzar el flujo |
| Falla `test` en el paso de lint | Un error de ESLint | `npm run lint` en local, corregir y volver a subir |
| Falla `test` en el paso de pruebas | Una prueba rota | `npm test` en local; el nombre de la prueba aparece en el registro |
| Falla `npm ci` | `package-lock.json` desactualizado o ausente del repositorio | Correr `npm install` en local y subir el `package-lock.json` |
| El flujo termina bien pero el sitio muestra la versión vieja | Caché de GitHub o del navegador | Esperar unos minutos y recargar con `Ctrl+Shift+R` |
| El sitio abre pero el catálogo muestra «No pudimos cargar el catálogo» | Un JSON de `data/` no se publicó o está mal formado | Abrir `…/data/<archivo>.json` en el navegador; revisar el paso *Copy the static site* y el JSON |
| Hojas de estilo o scripts dan 404 solo en producción | Ruta con `/` inicial, o carpeta no copiada al `site/` | Sección 1 |
| Productos sin imagen | Wikimedia limitó o bloqueó la imagen | La app muestra `assets/img/fallback-product.svg`; si es general, descargar las imágenes a `assets/` y cambiar `image` en `products.json` |
| Tipografías distintas a las del diseño | Google Fonts no cargó | La app cae a una tipografía del sistema; no es un fallo funcional |

Para ver el motivo exacto de un fallo del flujo:

```bash
gh run list --workflow=pages.yml --limit 5
gh run view <id> --log-failed
```

## 5. Volver a una versión anterior

No hay botón de «revertir» en Pages. Opciones, de la más segura a la más rápida:

1. **Revertir el cambio en Git:** `git revert <commit>` y push a `main`. El flujo vuelve a probar y a publicar. Es lo recomendado: deja historial.
2. **Relanzar un despliegue anterior:** en *Actions*, abre una ejecución correcta antigua y usa *Re-run all jobs*. Publica **ese** código, pero el siguiente push a `main` volverá a publicar lo nuevo.

## 6. Datos de las personas usuarias

Todo lo que genera una persona (carrito, configuraciones, cotizaciones, pedidos, stock vendido, deseos, tema) está en el **LocalStorage de su navegador**. No hay servidor, así que:

- No hay copias de seguridad ni forma de verlos o recuperarlos desde afuera.
- Un pedido es una simulación: no mueve inventario real ni dinero. El «stock vendido» es solo local; otra persona u otro navegador ven el stock original.
- Cambiar `data/products.json` (por ejemplo, el stock) no borra lo guardado: se recalcula el stock efectivo.

**Reiniciar los datos de una persona** (si la app se comporta raro por datos guardados):

1. Abre las herramientas de desarrollo (`F12`) → *Application* (Chrome) o *Storage* (Firefox) → *Local Storage* → el sitio.
2. Borra las claves `cart`, `builds`, `quotes`, `orders`, `stock`, `wishlist` y `theme` (o solo la que sospeches).
3. Recarga.

O desde la consola del navegador: `localStorage.clear()` (borra todo lo del sitio).

La app ya hace esto sola con una clave **dañada** o de otra versión: la reinicia y muestra «Reiniciamos tus datos guardados». Los datos válidos nunca se borran solos.

> Si cambias la forma de un dato guardado, quienes ya lo tienen lo perderán salvo que escribas una migración. Ver [GUIA_DESARROLLO.md](GUIA_DESARROLLO.md), receta 7.

## 7. Dependencias externas en producción

| Recurso | De dónde | Si falla |
| ------- | -------- | -------- |
| Fotos de productos | Wikimedia (`thumb.wikimedia.org`) | Imagen local de respaldo |
| Tipografías | Google Fonts | Tipografía del sistema |
| SweetAlert2 y SortableJS | `vendor/` (locales) | No dependen de la red |

La app en sí (HTML, CSS, JS y datos) se sirve entera desde el mismo sitio.

## 8. Otros servidores estáticos

La app funciona en cualquier servidor estático sin configuración, porque el router usa `#` y no necesita reglas de reescritura. Para publicar en otro lado (Netlify, un servidor propio, un bucket), sube los mismos archivos que copia el flujo: `index.html`, `src/`, `css/`, `data/`, `vendor/` y `assets/`. Si el destino usa una subruta, mantén las rutas relativas.
