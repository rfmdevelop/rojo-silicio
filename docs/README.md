# Documentación de Rojo Silicio

Punto de entrada a la documentación. Si es tu primer día, sigue el orden de la sección 1.

## 1. Por dónde empezar

| Si quieres… | Lee, en este orden |
| ----------- | ------------------ |
| **Entender qué hace la app** | [README de la raíz](../README.md) → [REQUERIMIENTOS](REQUERIMIENTOS.md) (§1 a §4) |
| **Entender cómo está construida** | [ARQUITECTURA](ARQUITECTURA.md) §1 a §6 → este glosario |
| **Instalar lo necesario y levantar el proyecto en local** | [CONTRIBUIR](CONTRIBUIR.md) §1 (requisitos del equipo) |
| **Empezar a trabajar en el código** | [CONTRIBUIR](CONTRIBUIR.md) → [GUIA_DESARROLLO](GUIA_DESARROLLO.md) → [REFERENCIA](REFERENCIA.md) |
| **Saber en qué punto está el proyecto** | [ESTADO](ESTADO.md) |
| **Escribir o entender las pruebas** | [PRUEBAS](PRUEBAS.md) |
| **Cambiar datos (productos, reglas, códigos)** | [GUIA_DESARROLLO](GUIA_DESARROLLO.md) recetas 1 a 4 → [DATOS](DATOS.md) → [MODELADO_DATOS](MODELADO_DATOS.md) |
| **Cambiar el aspecto** | [IDENTIDAD_VISUAL](IDENTIDAD_VISUAL.md) → [PROTOTIPADO_VISUAL](PROTOTIPADO_VISUAL.md) |
| **Publicar o resolver un despliegue** | [OPERACION](OPERACION.md) |
| **Saber cómo se hizo con IA** | [PROCESO](PROCESO.md) → [PLAN_IMPLEMENTACION](PLAN_IMPLEMENTACION.md) → [PROMPTS](PROMPTS.md) |

## 2. Mapa de documentos

| Documento | Tipo | Contenido | Cuándo se actualiza |
| --------- | ---- | --------- | ------------------- |
| [REQUERIMIENTOS](REQUERIMIENTOS.md) | Fuente de verdad | Requisitos funcionales (RF), técnicos (RT), no funcionales (RNF), reglas de negocio y criterios de aceptación | Primero, antes de cambiar el comportamiento |
| [ARQUITECTURA](ARQUITECTURA.md) | Diseño | Capas, estructura de archivos, flujos, convenciones y decisiones D-01 a D-30 | Al cambiar la estructura o tomar una decisión |
| [MODELADO_DATOS](MODELADO_DATOS.md) | Diseño | Formato de los JSON de `data/` y de LocalStorage | Al cambiar un formato |
| [IDENTIDAD_VISUAL](IDENTIDAD_VISUAL.md) | Diseño | Colores, tipografía, componentes, modo oscuro | Al cambiar el sistema visual |
| [PROTOTIPADO_VISUAL](PROTOTIPADO_VISUAL.md) | Diseño | Pantallas, navegación y comportamiento de la interfaz | Al cambiar una pantalla |
| [CONTRIBUIR](CONTRIBUIR.md) | Guía práctica | Entorno, reglas, convenciones, pruebas, flujo de trabajo | Al cambiar el modo de trabajar |
| [GUIA_DESARROLLO](GUIA_DESARROLLO.md) | Guía práctica | Recetas paso a paso para los cambios más comunes | Al cambiar la estructura del código |
| [DATOS](DATOS.md) | Guía práctica | Campos, tipos, unidades y validación de los JSON y de LocalStorage | Al cambiar un dato |
| [PRUEBAS](PRUEBAS.md) | Guía práctica | Estrategia de pruebas y lo que no cubre la automatización | Al cambiar cómo se prueba |
| [OPERACION](OPERACION.md) | Guía práctica | Publicación, fallos frecuentes, reversión y datos de las personas usuarias | Al cambiar el despliegue |
| [REFERENCIA](REFERENCIA.md) | Guía práctica | Qué hace cada caso de uso, regla de dominio, adaptador, vista y componente | Al agregar o cambiar un módulo |
| [ESTADO](ESTADO.md) | Seguimiento | Qué está hecho, verificado y pendiente; decisiones abiertas | Cada vez que algo cambie |
| [PLAN_IMPLEMENTACION](PLAN_IMPLEMENTACION.md) | Historial | Las 16 fases de construcción y la matriz de verificación | Solo si se retoma el plan |
| [PROCESO](PROCESO.md) | Historial | Las 8 etapas del proceso con IA | Rara vez |
| [PROMPTS](PROMPTS.md) | Entregable | Registro de solicitudes a la IA | Al trabajar con IA |

Si dos documentos se contradicen, **gana REQUERIMIENTOS**. La contradicción se reporta y se decide; no se «arregla» en silencio.

## 3. Glosario

| Término | Significado |
| ------- | ----------- |
| **Configurador** | Pantalla en la que se arma una PC eligiendo un componente por paso (8 pasos) |
| **Paso** | Cada categoría del configurador: procesador, placa madre, memoria, GPU, almacenamiento, fuente, gabinete y refrigeración |
| **Plantilla (preset)** | Configuración prearmada (Gamer, Oficina, Diseño) de `data/presets.json`. Se carga con las mismas validaciones que una elección manual |
| **Configuración guardada (build)** | Una PC armada y guardada por la persona con nombre. Se puede abrir, comparar o borrar |
| **Cotización** | Documento de una configuración con folio `COT-AAAAMMDD-NNN` y vigencia de 7 días; se imprime o se descarga en HTML |
| **Paquete (bundle)** | Una configuración dentro del carrito, que se compra y descuenta stock como un conjunto |
| **Pedido (order)** | Compra confirmada con folio `ORD-AAAAMMDD-NNN`. El pago es simulado y no se guardan datos de tarjeta |
| **Folio** | Número de documento: prefijo, fecha y secuencia del día |
| **Stock efectivo** | Stock del JSON menos lo vendido en este navegador (LocalStorage). El carrito guarda solo `id` y cantidad |
| **Código promocional** | Un solo código por compra, que se aplica después del descuento del producto. El total nunca es negativo |
| **Envío gratis** | Se decide por el monto mínimo medido **después** de los descuentos |
| **Céntimos** | Los importes se calculan como enteros en céntimos para evitar errores de redondeo. Los JSON traen Bs |
| **Sobre (envelope)** | Formato `{ "version": N, "data": … }` de cada clave de LocalStorage |
| **Reinicio de datos** | Si una clave guardada está dañada o es de otra versión, se borra y se avisa, sin romper la app |
| **Raíz de composición** | `src/main.js`: el único archivo que crea instancias y conecta las capas |
| **Puerto** | Descripción (en `src/application/ports.js`) de lo que un caso de uso necesita de afuera |
| **Adaptador / repositorio** | Implementación de un puerto en `infrastructure/` (por ejemplo, leer JSON o guardar en LocalStorage) |
| **Caso de uso** | Función de `application/` que orquesta una acción, como agregar al carrito o confirmar un pedido |
| **Vista** | Módulo de `presentation/views/` que pinta una ruta y gestiona sus eventos |
| **Componente** | Función de `presentation/components/` que devuelve un fragmento HTML seguro |
| **`html` (plantilla)** | Helper que escapa cada valor interpolado; es la única vía para armar HTML |
| **Deshacer** | Aviso con botón para revertir una eliminación (carrito, deseos, configuración) |
| **RF / RT / RNF / RUI** | Requisitos funcionales, técnicos, no funcionales y de interfaz de REQUERIMIENTOS |
| **D-NN** | Decisión de arquitectura numerada en ARQUITECTURA §15 |
