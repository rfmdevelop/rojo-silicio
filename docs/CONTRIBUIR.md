# Guía de contribución

Cómo preparar el entorno, trabajar en el código y entregar un cambio. Para saber **qué archivos tocar** en cada tipo de cambio, ve a [GUIA_DESARROLLO.md](GUIA_DESARROLLO.md). Para saber **en qué estado está el proyecto**, ve a [ESTADO.md](ESTADO.md).

## 1. Requisitos del equipo y puesta en marcha

### 1.1 Qué instalar antes de empezar

| Herramienta | Versión | Para qué | Cómo comprobarla |
| ----------- | ------- | -------- | ---------------- |
| **Git** | Cualquier versión reciente | Clonar y traer cambios (`git clone`, `git pull`) | `git --version` |
| **Node.js** (incluye **npm** y **npx**) | **22 o superior** (la que usa el CI y con la que se probó, 22.14). `node --test` con patrones de archivos exige Node 21 o más, según la documentación de Node; no se probó con una anterior | Servir el sitio (`npx serve`), correr las pruebas y el lint | `node -v` y `npm -v` |
| **Navegador actual** | Chrome, Firefox, Edge o Safari recientes (solo Chrome está verificado, ver [ESTADO.md](ESTADO.md)) | Abrir la app | — |
| **Acceso a Internet** | — | La primera vez que se corre `npx serve` (descarga el paquete), `npm install`, y para ver las imágenes de productos (Wikimedia) y las tipografías (Google Fonts) | — |

Opcionales:

- Un editor con soporte de ESLint (por ejemplo VS Code con la extensión ESLint). Los archivos de `.vscode/` están ignorados por Git.
- La extensión **Live Server** de VS Code o `python3 -m http.server`, como alternativas a `npx serve`.
- La CLI de GitHub (`gh`), solo para revisar los despliegues y activar Pages (ver [OPERACION.md](OPERACION.md)).

**No** necesitas: una base de datos, Docker, un backend, un empaquetador ni variables de entorno. La app no tiene dependencias de ejecución ni paso de compilación.

### 1.2 Acceso al repositorio

El repositorio es `rfmdevelop/rojo-silicio` en GitHub. Hay dos formas de clonarlo:

| Forma | Comando | Requiere |
| ----- | ------- | -------- |
| SSH | `git clone git@github.com:rfmdevelop/rojo-silicio.git` | Una clave SSH agregada a tu cuenta de GitHub |
| HTTPS | `git clone https://github.com/rfmdevelop/rojo-silicio.git` | Un token de acceso personal o el gestor de credenciales de Git, si vas a subir cambios |

Si el repositorio es público, clonarlo por HTTPS y traer cambios (`git pull`) no pide cuenta. Para **subir** cambios necesitas permiso de escritura en el repositorio o trabajar desde un *fork*.

### 1.3 Levantar el proyecto en local

```bash
git clone git@github.com:rfmdevelop/rojo-silicio.git
cd rojo-silicio
npm test        # opcional, comprueba que todo funciona; no necesita npm install
npm start       # servidor estático (npx serve .); muestra la dirección, por defecto http://localhost:3000
```

Para traer los cambios más recientes en un clon que ya tienes: `git pull origin main`. Si cambió `package.json` o `package-lock.json`, vuelve a correr `npm install`.

Notas:

- `npm install` **solo es necesario para el lint** (instala ESLint y `globals`). Para servir el sitio y correr las pruebas no hace falta. La primera vez que corras `npm start`, `npx` puede preguntar si instala el paquete `serve`: responde que sí.
- La app **no funciona abriendo `index.html` con `file://`**, porque lee los datos con `fetch`. Necesita un servidor estático.
- Si el puerto 3000 está ocupado, `serve` elige otro y lo muestra en la consola.
- Si ves «No pudimos cargar el catálogo», casi siempre es que abriste el archivo directo o que el servidor se sirve desde otra carpeta: debe servirse la **raíz** del proyecto.

| Comando | Para qué | ¿Necesita `npm install`? |
| ------- | -------- | ------------------------ |
| `npm start` | Servir el sitio en local | No |
| `npm test` | Todas las pruebas (`node --test`) | No |
| `npm run lint` | ESLint sobre `src` y `tests` | **Sí** |

Antes de entregar un cambio, corre **`npm test` y `npm run lint`**. El CI corre `npm ci`, `npm run lint` y `npm test`, y un fallo en cualquiera frena la publicación; conviene detectarlo antes en local.

## 2. Restricciones que no se negocian

Están completas en [CLAUDE.md](../CLAUDE.md) y en REQUERIMIENTOS (RT-01 a RT-09). Lo esencial:

- **Solo frontend**: sin backend, sin base de datos, sin paso de compilación y sin dependencias de ejecución.
- JavaScript nativo (módulos ES), HTML y CSS. Terceros permitidos: solo **SweetAlert2** y **SortableJS**, como archivos locales en `vendor/`, sin modificar. No escribas alertas, modales ni arrastre propios.
- Datos del catálogo: solo lectura desde `data/*.json`. Datos de la persona: solo **LocalStorage** con el sobre `{ "version": N, "data": … }`.
- Rutas con hash (`#/catalogo`, …). Nunca se guardan datos de tarjeta.
- **Política de seguridad de contenido (CSP)**: nada de estilos en línea, `onclick=` ni scripts en línea. Todo el HTML se escribe con la plantilla `html` (escapa cada valor). Una prueba vigila el HTML escrito fuera de los lugares revisados y los manejadores en línea; los estilos en línea no tienen prueba y se revisan a mano.
- Cada vista define sus estados de **carga, vacío y error**, y cumple accesibilidad básica: etiquetas, teclado y `alt`.

## 3. Reglas de arquitectura

Las dependencias apuntan siempre hacia el dominio:

```
presentation ─┐
infrastructure ┼─► application ─► domain
shared ◄───────┘ (importable por todas)
```

- `domain/`: reglas puras. No conoce DOM, `fetch` ni `localStorage`.
- `application/`: casos de uso. Reciben sus dependencias por parámetro (`makeXxx({ ... })`) y usan los **puertos** definidos en `src/application/ports.js`.
- `infrastructure/`: implementa los puertos (JSON por `fetch`, LocalStorage, reloj, exportación).
- `presentation/`: vistas, componentes y router.
- `src/main.js` es la **raíz de composición**: el único lugar donde se crean instancias concretas y se conectan las capas.

`tests/architecture.test.js` hace cumplir esto: falla si una capa importa de otra que no debe, si el dominio toca una API del navegador o si se escribe HTML fuera de los lugares revisados. Si falla, arregla el código; no amplíes la lista de excepciones sin discutirlo.

## 4. Convenciones de código

| Tema | Convención |
| ---- | ---------- |
| Archivos | `kebab-case.js` |
| Funciones y variables | `camelCase`; las fábricas de casos de uso llevan prefijo `make` (`makeAddProduct`) |
| Constantes | `UPPER_SNAKE_CASE` |
| Exportaciones | Solo con nombre; sin `export default` |
| Tamaño | Unas 250 líneas por archivo como guía; si crece, divídelo por responsabilidad (ejemplo: `configurator-flows.js`) |
| Inmutabilidad | El dominio devuelve objetos nuevos y no muta sus argumentos |
| Dinero | Enteros en **céntimos** dentro del dominio; los JSON traen Bs y se convierten con `toCents` (`src/domain/money.js`) |
| ESLint | `eqeqeq` (se permite `!= null`), `no-var`, `prefer-const`, `no-unused-vars` |

**Idioma**

- En **inglés**: identificadores, comentarios, JSDoc, descripciones de pruebas (`describe`/`it`) y mensajes de log para desarrolladores.
- En **español**: textos de la interfaz, mensajes de error y de validación, y toda la documentación.
- No reescribas comentarios preexistentes que estén fuera de tu cambio: ensucia el diff.

Detalle y decisiones (D-01 a D-30): [ARQUITECTURA.md](ARQUITECTURA.md), secciones 12 y 15.

## 5. Pruebas

- Estrategia completa, dobles y lo que no se cubre: [PRUEBAS.md](PRUEBAS.md).
- Corren con `node --test` sobre `tests/**/*.test.js`, sin navegador. Los componentes se prueban como cadenas HTML; no hay prueba de extremo a extremo en navegador.
- La carpeta `tests/` refleja las capas: `domain/`, `infrastructure/` (casos de uso con repositorios en memoria y los repositorios de LocalStorage), `presentation/`, `shared/` y `data/` (valida los JSON reales).
- `tests/helpers/fakes.js` ofrece dobles listos: `readData(nombre)` lee un JSON real, `fakeStorage()` simula LocalStorage, `fakeFetch()` simula `fetch` con errores, `fakeLogger()`.
- Toda regla de negocio nueva lleva su prueba en `domain`. Todo caso de uso nuevo lleva una prueba que use el puerto con un doble.
- Una vista nueva no se prueba entera; extrae su marcado a un componente o a un `*-markup.js` y prueba eso.

## 6. Flujo de trabajo propuesto

> El repositorio todavía no tiene reglas de rama ni de revisión configuradas. Lo siguiente es una propuesta; ajústala al equipo.

1. Parte de `main` actualizado y crea una rama corta: `feat/…`, `fix/…`, `docs/…`.
2. Haz commits pequeños, con mensaje en imperativo que diga el porqué (por ejemplo `Fix cart quantity when stock is 0`).
3. Corre `npm test` y `npm run lint`.
4. Abre un pull request hacia `main` y describe qué cambia, cómo lo probaste y qué no pudiste verificar.
5. Al fusionar en `main`, el flujo de GitHub Actions corre las pruebas y **publica en GitHub Pages**. Un push a `main` es, en la práctica, un despliegue.

## 7. Documentación al cambiar

| Si cambias… | Actualiza… |
| ----------- | ---------- |
| Un requisito o regla de negocio | `REQUERIMIENTOS.md` primero (es la fuente de verdad); después `ARQUITECTURA.md` y `CLAUDE.md` si aplica |
| Una decisión de diseño | Agrega `D-NN` en `ARQUITECTURA.md` §15 |
| El formato de un JSON o de LocalStorage | `MODELADO_DATOS.md` y, en LocalStorage, sube `STORAGE_VERSION` con su migración |
| Una pantalla o un componente visual | `PROTOTIPADO_VISUAL.md` / `IDENTIDAD_VISUAL.md` |
| El estado del proyecto (algo verificado, una decisión abierta) | `ESTADO.md` |
| Cómo se hizo un cambio con IA | `PROMPTS.md` |

No cambies los requerimientos para «hacer calzar» el código: si hay una contradicción, se discute y se decide primero.

## 8. Trabajar con IA

Todo el código de este proyecto se generó con IA (RT-04) y el registro de solicitudes es un entregable: [PROMPTS.md](PROMPTS.md). Si sigues trabajando así:

- Pide una funcionalidad a la vez y deja que corran las pruebas.
- Pasa al asistente `CLAUDE.md` y los documentos relevantes como contexto.
- Anota en `PROMPTS.md` qué pediste y qué corregiste.
- Revisa el resultado: la IA puede dejar código que pasa las pruebas pero rompe una regla de arquitectura o de accesibilidad.
