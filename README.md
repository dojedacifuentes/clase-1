# IA generativa y prompt básico · Taller 1 · Presentación web

Presentación del taller 1 del curso *Inteligencia artificial (IA) generativa para entornos laborales* (Módulo 1,
aprendizajes esperados 1 a 4, Empoderatech): 4 horas y 86 láminas, con reloj de clase, salas con cuenta regresiva y las
cuatro prácticas evaluadas del aula. Es un sitio estático: se publica en Vercel sin paso de compilación.

Estado: **borrador con láminas interactivas**, en la rama `interactivos` hasta que se revise (la versión publicada
sigue en `main`). Las imágenes son las definitivas, hechas con Flow para esta clase, y la portada es un video en loop.

## Recorrido

| Hora | Bloque | Min | Láminas |
|---|---|---|---|
| 18:00 | Apertura: bienvenida, aula, dinámica, reglas, normas y Gemini | 15 | 1–12 |
| 18:15 | Tema 1 · Fundamentos de IA generativa | 20 | 13–27 |
| 18:35 | Tema 2 · Prompts efectivos | 20 | 28–36 |
| 18:55 | Salas 1 · Entregas 1 (15 min) y 2 (25 min) | 40 | 37–44 |
| 19:35 | Plenaria 1 | 10 | 45–46 |
| 19:45 | Receso | 20 | 47 |
| 20:05 | Tema 3 · Parámetros de generación | 20 | 48–59 |
| 20:25 | Tema 4 · Validación de resultados | 20 | 60–71 |
| 20:45 | Salas 2 · Entregas 3 (20 min) y 4 (25 min) | 45 | 72–77 |
| 21:30 | Plenaria 2 | 15 | 78–79 |
| 21:45 | Cierre: síntesis, lo que queda del módulo, próxima clase y ticket | 15 | 80–86 |

Los temas 1 y 2 son las láminas de la clase de muestra «IA generativa y prompts efectivos» (17-11-2026), con sus
imágenes y notas. Los temas 3 y 4 siguen la misma estructura con el contenido del aula. La actividad 2 usa la
[planilla de prompts](https://taller-clase2-self.vercel.app/).

## Cómo se presenta

| Acción | Teclado | Pantalla táctil |
|---|---|---|
| Lámina (o paso) siguiente o anterior | → ← (también espacio, Av Pág, Re Pág o la rueda del mouse) | Deslizar a la izquierda o a la derecha |
| Primera o última lámina | Inicio, Fin | — |
| Todas las láminas | O | Botón de cuadrícula |
| Notas del relator | N | Botón de libreta |
| Pantalla completa | F | Botón de pantalla completa |
| Temporizador de la lámina (contra el reloj o cuenta regresiva) | T | Clic en el reloj |
| Reloj de la clase: pausar o reanudar, ajustar un minuto | P, + y − | Botones del reloj |

- **Reloj de la clase** (arriba al centro, solo en la web): un único reloj continuo de 4 horas que no se reinicia al
  cambiar de lámina. Muestra cuánto queda del bloque en pantalla, contado desde que se entró a ese bloque. Parte al
  avanzar desde la portada; se ajusta con −1 / +1, se pausa con P y se reinicia con ↺. Sigue contando aunque se recargue
  la página.
- **Salas:** cada ronda tiene dos cuentas regresivas, una por entrega (15 y 25 minutos; luego 20 y 25). La cuenta sigue
  corriendo aunque se cambie de lámina.
- **Ventana del relator:** abre la misma dirección con `?notas` en otra ventana. Las dos se mueven juntas y comparten
  el reloj; en la videollamada se comparte solo la ventana principal.
- La dirección guarda la lámina (`#12`), así que se puede retomar o compartir una lámina exacta.

## Láminas interactivas

Cada lámina interactiva conserva su versión original: es la que sale en el PPTX, el PDF y el celular, y en la web se ve
con el botón «Ver lámina original» (abajo a la izquierda). Las teclas de cada una funcionan solo en esa lámina.

| Lámina | Qué hace | Teclas |
|---|---|---|
| 1 · Portada | Video del logo en loop, sin sonido. El logo de arriba late; al llegar se enciende, y con un clic en él o en el del video el interruptor se apaga y se vuelve a encender, junto con el video (versión una tinta blanco del kit de logo animado, `datos/logo-blanco.py`). En el PPTX van el primer cuadro del video y el logo fijo. | E enciende |
| 2 · ¿Qué le pedí a la IA? | Después de «Ver qué le pedí», un clic en la foto la transforma: la cámara empuja hacia el taco mexicano, pasa un destello y se abre sobre el taco vehicular de la Alameda de Santiago (imagen de Flow editada desde la misma foto). Otro clic vuelve. | C cambia |
| 3 · ¿Dónde estamos? | El curso en un vistazo: los seis módulos, cada uno con un cuadrito por entrega, la regla «1 aprendizaje esperado = 1 entrega en el aula» y los totales (6 módulos, 22 aprendizajes esperados, 22 entregas), que se cuentan al llegar. Un clic en un módulo abre su banner del aula, la pregunta de su reto y sus aprendizajes esperados, cada uno unido con una flecha a su entrega (el nombre de su práctica evaluada en el aula); un clic en un aprendizaje muestra su enunciado completo. Datos del aula al 06-11-2026 (repo `curso-ia-generativa-laboral`). | 1 a 6 abren un módulo · Enter pasa al siguiente |
| 8 · El aula: dónde está cada entrega | Cada paso abre una captura real del aula (formacion.empoderatech.com, vista de estudiante, 27-11-2026) en una ventana de navegador: módulo 1, tema 1, práctica evaluada, entrega y la nota con su comentario (de una entrega de prueba). | 1 a 5 abren · ← → cambian de paso · Esc cierra |
| 13 · Portadilla del tema 1 | «El despertar»: una chispa que, con un clic, se convierte en una red neuronal en 3D (Three.js) y termina en la portadilla. Dura unos 12 s; es un esquema, no un modelo. | Enter despierta y envía señales · S salta · A repite |
| 16 · Machine learning | «Entrena tu filtro»: un clasificador real (Bayes ingenuo) aprende de las etiquetas del grupo y clasifica correos nuevos; con sesgo, cambia de opinión. | S sesgo · R reinicia |
| 24 · ¿Cómo funciona? | «Viaje al interior»: un modelo de lenguaje real y diminuto (7.232 parámetros, entrenado con una lista de 1.357 nombres) predice la letra que sigue; el curso adivina antes, y luego genera nombres y dice si estaban en la lista o los inventó. | Enter revela · L una letra · G genera · R vuelve al comienzo |
| 28 · Portadilla del tema 2 | «Del caos al significado»: letras y fragmentos sueltos en 3D (el cursor los atrae) se ordenan en los cinco bloques de un prompt del curso (rol, contexto, tarea, formato y restricciones), un pulso lo recorre y entra el título. Unos 10 s. | Enter ordena (ya armada, repasa el pulso) · S salta · A repite |
| 30 · ¿Qué es un prompt? | «El espacio de posibilidades»: «Agéndame con ellos la próxima semana» deja 1.620 maneras de entenderlo (ejemplo ilustrativo: 6 personas o grupos × 5 días × 9 horas × 3 formatos × 2 duraciones). Con cada detalle que propone el curso, los puntos que no calzan se van, hasta que queda la reunión que querías. | 1 a 5 ponen o quitan un detalle · Enter agrega el siguiente · R vuelve |
| 35 · Batalla de prompts | Dos respuestas reales de Gemini tapadas para votar antes de verlas; E marca lo que inventó la versión 1. | 1 y 2 destapan · E explica · R reinicia |
| 37 · Portadilla de salas 1 | «La obra»: sobre una cuadrícula vacía se construyen dos estaciones de trabajo, la ficha de la entrega 1 y la plantilla de la entrega 2; los pulsos las encienden y entra el título. Unos 9 s. | Enter empieza (ya armada, recorre las estaciones) · 1 y 2 acercan cada una · Esc vuelve · S salta · A repite |
| 48 · Portadilla del tema 3 | «La misma materia»: una esfera de 18.000 partículas vibra, se dispersa, cambia de forma y se reagrupa junto al título; después quedan tres ajustes (temperatura, longitud e iteración). Es una metáfora visual y la lámina lo dice. Unos 9 s. | Enter activa (ya armada, itera) · 1 temperatura · 2 longitud · 3 iteración · S salta · A repite |
| 52 · Temperatura | Laboratorio: la misma frase con temperatura de 0,1 a 2, con sorteo real sobre probabilidades de ejemplo. | G genera · V veinte veces · 1 2 3 ajustes · R reinicia |
| 54 · Longitud | La respuesta larga real de Gemini cortada según el límite de tokens, frente a la de 50 palabras. | Q W ajustan · R reinicia |
| 55 · Iteración | Tres respuestas reales al mismo pedido, sus diferencias y la versión ajustada. | G regenera · D diferencias · A ajusta · R reinicia |
| 60 · Portadilla del tema 4 | «La apariencia de verdad»: un cubo de cristal perfecto; el escáner revela su estructura y cuatro defectos, los cuatro errores del tema (alucinación, sesgo, desactualización y no sigue el texto). El cursor funciona como visor de rayos X. Unos 10 s. | Enter escanea · S salta · A repite |
| 64 · Encuentra los errores | «Departamento de investigaciones de IA»: el curso clasifica cada fragmento del informe de Camila (caso ficticio) con ayuda de evidencias y al final se decide si el informe sale; autorizarlo sin corregir muestra las consecuencias (ficticias). | 1 a 5 clasifican · H revela el siguiente · T tres minutos · R reinicia · Esc vuelve |

**Qué es real y qué es ilustrativo.** Las respuestas de Gemini son reales y se copiaron tal cual (Gemini, «Ayuda en
tu día a día · 4 Hydrogen», 27-11-2026, cada una en una conversación nueva): están en `datos/gemini-respuestas.json`
con su pedido y su enlace. Calculan de verdad el clasificador de la lámina 16 y el mini-GPT de la lámina 24 (el modelo
de `simulador-red-neuronal`, en `js/vendor/minigpt/`). Son ilustrativos, y lo dicen la lámina o sus notas: la red 3D de la lámina 13, las portadillas 28, 37, 48 y 60,
las cajas y flechas del interior de la 24, las probabilidades del laboratorio de temperatura (el sorteo sí es real) y el
caso de Camila de la lámina 64, con sus evidencias y consecuencias.

## Verla en local

```bash
npx http-server . -p 3112 -c-1
```

Luego abre `http://localhost:3112`.

## Publicarla en Vercel

1. En Vercel, **Add New → Project** e importa este repositorio.
2. **Framework Preset:** `Other`. **Build Command:** vacío. **Output Directory:** `.` (la raíz).
3. **Deploy.**

`.vercelignore` deja fuera de la publicación este README, la lista de imágenes, `datos/` y `pruebas/`.

## Exportar a PPTX y PDF

Con las herramientas de la skill `presentacion-web-clase`:

```bash
python ~/.claude/skills/presentacion-web-clase/scripts/exportar.py .
```

Deja en `salida/` (fuera del repositorio) el PPTX, el PDF, las capturas y una hoja de contactos.

## Archivos

| Archivo | Qué contiene |
|---|---|
| `index.html` | Las láminas, las ventanas emergentes y la configuración de la clase (título, pie y plan de tiempos). |
| `css/marca.css` | Colores, letras y arcos de la marca. |
| `css/motor.css` y `js/motor.js` | El motor de la presentación: no se editan por clase. |
| `css/clase.css` | Estilos propios de esta clase: láminas de entrega, hojas de ejemplo y portada en video. |
| `js/experiencias.js` y `css/experiencias.css` | La base de las láminas interactivas: las monta al llegar a su lámina y deja la original para exportar. |
| `js/exp-*.js` y `css/exp-*.css` | Una experiencia por lámina. |
| `js/datos-gemini.js` | Las respuestas reales de Gemini; se genera con `python datos/a-js.py` desde `datos/gemini-respuestas.json`. |
| `js/vendor/` | Three.js r187 (licencia MIT) y el mini-GPT de la lámina 24: modelo, pesos y lista de nombres. |
| `video/` | La portada en WebM y MP4. |
| `plantillas/` | Las cuatro plantillas de entrega en Word y su página de descarga (`plantillas/hacer_plantillas.py` las rehace). |
| `datos/` y `pruebas/` | Respuestas de Gemini, scripts y páginas de prueba; no se publican. |
| `img/` | Imágenes de la clase, logos y QR. |
| `IMAGENES.md` | El pedido con que se hizo cada imagen, para rehacerla. |
| `fonts/` | Varela Round y Montserrat (licencia SIL OFL, ver `OFL-*.txt`). |

## Créditos

- Imágenes: generadas con Google Flow (Nano Banana) para esta clase y para la clase de muestra, salvo el logo de
  Empoderatech y la captura del artículo de Vaswani y otros (2017). El video de la portada se generó con Gemini. Los
  banners de los módulos (lámina 3) son los del aula del curso, sacados de los clips de Flow de los videos de módulo.
- Íconos de [Lucide](https://lucide.dev) (licencia ISC).
- Marca Empoderatech: noche `#00060F`, frambuesa `#BE3455`, celeste `#3D9BE9` y grafito `#40444B`; títulos en Varela
  Round y texto en Montserrat.
