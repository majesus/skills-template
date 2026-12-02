# Taller de Skills

Aplicación web estática para diseñar una **Agent Skill** de Claude en cuatro módulos: identidad, test de decisión, redacción del `SKILL.md` y empaquetado en ZIP. Acompaña al módulo docente «Skills para los negocios».

Todo se ejecuta en el navegador. Ningún texto ni archivo se envía a un servidor: el borrador se guarda en `localStorage` y los archivos de apoyo, en IndexedDB del propio navegador.

## Módulos

1. **Identidad.** Nombre de la carpeta (minúsculas, números y guiones; hasta 64 caracteres; sin las palabras reservadas «anthropic» ni «claude») y descripción (hasta 1024 caracteres; sin `<` ni `>`). La descripción es lo único que Claude lee para decidir si activa la skill.
2. **Test de decisión.** Seis preguntas con una pregunta filtro (¿se repite la tarea?) y un requisito (confidencialidad, decisiones sobre personas, revisión humana). El veredicto distingue entre skill, acotar primero, prompt convencional y no automatizar.
3. **Redacción.** Editor visual o Markdown con los seis apartados del método: Tarea, Cuándo se usa, Qué necesita, Qué hace, Qué entrega y Qué no debe hacer. Incluye guía y ejemplo por apartado.
4. **Archivos y ZIP.** Archivos de apoyo en `references/`, `assets/` y `scripts/`; vista previa del `SKILL.md` con su encabezado YAML; copia, descarga del `SKILL.md` y descarga del ZIP con la carpeta de la skill, que solo incluye las subcarpetas con archivos.
5. **Buenas prácticas.** Guía básica de nueve pautas para diseñar una skill, adaptada de la documentación oficial de Anthropic (véase «Fuente»), con indicaciones para aplicarlas en el taller.

## Funciones añadidas en la versión 2

- **Panel de revisión** con diez criterios que se actualizan al escribir: nombre válido, descripción con uso y exclusión y sin primera ni segunda persona, veredicto del test, seis apartados redactados, pasos numerados, límites, coherencia entre archivos citados y archivos subidos, y extensión inferior a 500 líneas. Cada criterio enlaza con el módulo que lo resuelve; las pestañas marcan los módulos completados.
- **Ejemplo del seminario** (`lectura-kpi-ventas`): carga la skill de lectura de indicadores comerciales con sus dos archivos de apoyo (`references/definiciones-kpi.md` y `assets/plantilla-lectura.md`). Los datos corresponden a una empresa ficticia.
- **Importación** de un ZIP de skill o de un `SKILL.md`, para revisar o modificar una skill existente.
- **Empezar de nuevo**, con confirmación, y **Añadir los apartados que falten** en el editor.
- **Guía de prueba en Claude**: instalación por *Customize › Skills › «+» › Upload a skill* y prueba sin instalar pegando el `SKILL.md` en un chat nuevo.
- Validación más explicativa del nombre, enlace para saltar al taller, textos de estado para lectores de pantalla.

## Estructura

```
index.html        página única
styles.css        estilos
criteria.js       preguntas del test, veredictos y apartados del método
ejemplo.js        skill de ejemplo lectura-kpi-ventas
app.js            lógica de la aplicación
img/              capturas de la guía «Cómo probarla en Claude»
vendor/           marked, DOMPurify, Turndown (+ GFM) y JSZip, con sus licencias en vendor/licenses/
.nojekyll         evita el procesado Jekyll en GitHub Pages
```

## Uso local

Basta con abrir `index.html` en el navegador. Si el navegador restringe IndexedDB en `file://`, sirve la carpeta con un servidor estático, por ejemplo `python -m http.server`, y abre `http://localhost:8000`.

## Fuente de la guía de buenas prácticas

Anthropic. (s. f.). *Skill authoring best practices*. Claude Platform Docs. https://platform.claude.com/docs/en/agents-and-tools/agent-skills/best-practices. Consultado el 2 de diciembre de 2026.

El módulo 05 es una selección y adaptación libre al español, no una traducción oficial; ante cualquier discrepancia, prevalece la documentación original.

## Licencias de terceros

Las bibliotecas de `vendor/` conservan sus licencias originales, incluidas en `vendor/licenses/`: marked y Turndown (MIT), DOMPurify (Apache 2.0 o MPL 2.0) y JSZip (MIT o GPLv3).
